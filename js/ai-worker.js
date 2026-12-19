/**
 * Atelier Tag — Local Neural Vision Worker (@huggingface/transformers v3 CLIP)
 *
 * Pre-computes normalized text embeddings for all 6 fashion axes ONCE sequentially
 * (avoiding ONNX Runtime Web "Session already started" concurrency errors), frees
 * the text encoder to save mobile RAM, then classifies any garment photo in a single
 * serialized vision forward pass (~200ms).
 */

import {
  env,
  AutoTokenizer,
  AutoProcessor,
  CLIPTextModelWithProjection,
  CLIPVisionModelWithProjection,
  RawImage,
} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/dist/transformers.min.js';

import { GARMENT_TYPES, MATERIALS, PATTERNS, SEASONS, STYLES, CUTS } from './taxonomy.js';

env.allowLocalModels = false;
env.useBrowserCache = true;
// Keep WASM single-threaded to stay rock-solid across GitHub Pages (no COOP/COEP headers) & iOS Safari
if (env.backends?.onnx?.wasm) {
  env.backends.onnx.wasm.numThreads = 1;
}

const MODEL_ID = 'Xenova/clip-vit-base-patch32';

let processor = null;
let visionModel = null;
let cachedTextAxes = null;
let loadPromise = null;

// Serialize all vision inferences so ONNX Runtime never gets overlapping session.run() calls
let inferenceChain = Promise.resolve();

function l2Normalize(vec) {
  let sum = 0;
  for (let i = 0; i < vec.length; i++) sum += vec[i] * vec[i];
  const norm = Math.sqrt(sum) || 1;
  const out = new Float32Array(vec.length);
  for (let i = 0; i < vec.length; i++) out[i] = vec[i] / norm;
  return out;
}

function dotProduct(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function softmax(logits) {
  let max = -Infinity;
  for (let i = 0; i < logits.length; i++) {
    if (logits[i] > max) max = logits[i];
  }
  const exps = new Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    exps[i] = Math.exp(logits[i] - max);
    sum += exps[i];
  }
  return exps.map((e) => e / (sum || 1));
}

async function encodeAxis(tokenizer, textModel, items) {
  const prompts = items.map((item) => item.prompt);
  const textInputs = tokenizer(prompts, { padding: true, truncation: true });
  const { text_embeds } = await textModel(textInputs);

  const dim = text_embeds.dims[1];
  const data = text_embeds.data;

  return items.map((item, i) => {
    const slice = data.subarray(i * dim, (i + 1) * dim);
    return {
      ...item,
      embed: l2Normalize(slice),
    };
  });
}

function scoreAxis(imageEmbed, axisEntries, temperature = 45) {
  const logits = axisEntries.map((entry) => dotProduct(imageEmbed, entry.embed) * temperature);
  const probs = softmax(logits);
  return axisEntries
    .map((entry, idx) => ({
      label: entry.label,
      category: entry.category,
      applicableTo: entry.applicableTo,
      score: probs[idx],
      rawSim: logits[idx] / temperature,
    }))
    .sort((a, b) => b.score - a.score);
}

async function ensureModelLoaded() {
  if (visionModel && processor && cachedTextAxes) return;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const fileProgress = new Map();

    const makeProgressCallback = (label, basePct, spanPct) => (info) => {
      if (info.status === 'progress' && info.file) {
        fileProgress.set(info.file, { loaded: info.loaded || 0, total: info.total || 1 });
        let loaded = 0;
        let total = 0;
        for (const v of fileProgress.values()) {
          loaded += v.loaded;
          total += v.total;
        }
        const ratio = total > 0 ? Math.min(1, loaded / total) : 0;
        const percent = Math.min(95, Math.round(basePct + ratio * spanPct));
        self.postMessage({
          type: 'progress',
          stage: 'download',
          percent,
          message: `${label} (${percent}%) — mis en cache après le 1er chargement`,
        });
      }
    };

    self.postMessage({
      type: 'progress',
      stage: 'init',
      percent: 10,
      message: 'Chargement du modèle IA local (CLIP)…',
    });

    const tok = await AutoTokenizer.from_pretrained(MODEL_ID);
    const proc = await AutoProcessor.from_pretrained(MODEL_ID);

    // Load text & vision models sequentially to prevent ONNX WASM init races
    const textMod = await CLIPTextModelWithProjection.from_pretrained(MODEL_ID, {
      dtype: 'q8',
      progress_callback: makeProgressCallback('Chargement du vocabulaire IA', 12, 35),
    });

    self.postMessage({
      type: 'progress',
      stage: 'index',
      percent: 50,
      message: 'Indexation du vocabulaire mode…',
    });

    // Encode all 6 axes SEQUENTIALLY (ONNX Runtime Web does not support concurrent runs on one session)
    const types = await encodeAxis(tok, textMod, GARMENT_TYPES);
    const materials = await encodeAxis(tok, textMod, MATERIALS);
    const patterns = await encodeAxis(tok, textMod, PATTERNS);
    const seasons = await encodeAxis(tok, textMod, SEASONS);
    const styles = await encodeAxis(tok, textMod, STYLES);
    const cuts = await encodeAxis(tok, textMod, CUTS);

    // Release text model from mobile RAM now that all embeddings are cached
    if (typeof textMod.dispose === 'function') {
      try {
        await textMod.dispose();
      } catch {
        // ignore dispose errors
      }
    }

    const visMod = await CLIPVisionModelWithProjection.from_pretrained(MODEL_ID, {
      dtype: 'q8',
      progress_callback: makeProgressCallback('Chargement de la vision IA', 55, 38),
    });

    processor = proc;
    visionModel = visMod;
    cachedTextAxes = { types, materials, patterns, seasons, styles, cuts };

    self.postMessage({ type: 'ready' });
  })();

  try {
    await loadPromise;
  } catch (err) {
    loadPromise = null;
    throw err;
  }
}

async function runClassification(id, imageDataUrl) {
  await ensureModelLoaded();

  self.postMessage({
    id,
    type: 'progress',
    stage: 'infer',
    percent: 96,
    message: 'Analyse visuelle du vêtement…',
  });

  const rawImg = await RawImage.fromURL(imageDataUrl);
  const imageInputs = await processor(rawImg);
  const { image_embeds } = await visionModel(imageInputs);
  const imageEmbed = l2Normalize(image_embeds.data);

  const typeScores = scoreAxis(imageEmbed, cachedTextAxes.types, 75);
  const materialScores = scoreAxis(imageEmbed, cachedTextAxes.materials, 45);
  const patternScores = scoreAxis(imageEmbed, cachedTextAxes.patterns, 45);
  const seasonScores = scoreAxis(imageEmbed, cachedTextAxes.seasons, 40);
  const styleScores = scoreAxis(imageEmbed, cachedTextAxes.styles, 40);
  const cutScores = scoreAxis(imageEmbed, cachedTextAxes.cuts, 40);

  const topType = typeScores[0];
  const applicableCuts = cutScores.filter(
    (c) => !c.applicableTo || c.applicableTo.includes(topType.category),
  );
  const sleeveCuts = applicableCuts.filter(
    (c) => c.label.includes('manche') || c.label.includes('Manche'),
  );
  const fitCuts = applicableCuts.filter((c) => c.label.startsWith('Coupe'));

  return {
    engine: 'local-clip',
    garmentType: topType.label,
    category: topType.category,
    confidence: Math.round(topType.score * 100),
    alternatives: typeScores.slice(1, 4).map((t) => ({
      label: t.label,
      category: t.category,
      confidence: Math.round(t.score * 100),
    })),
    material: materialScores[0].label,
    materialConfidence: Math.round(materialScores[0].score * 100),
    pattern: patternScores[0].label,
    patternConfidence: Math.round(patternScores[0].score * 100),
    season: seasonScores[0].label,
    style: styleScores[0].label,
    cut: (sleeveCuts[0] && sleeveCuts[0].score > 0.25 ? sleeveCuts[0].label : fitCuts[0]?.label) || '',
  };
}

self.addEventListener('message', (event) => {
  const { id, type, imageDataUrl } = event.data || {};

  if (type === 'warmup') {
    inferenceChain = inferenceChain
      .then(() => ensureModelLoaded())
      .then(() => self.postMessage({ id, type: 'warmup_done' }))
      .catch((err) => self.postMessage({ id, type: 'error', error: err?.message || String(err) }));
    return;
  }

  if (type === 'classify') {
    inferenceChain = inferenceChain
      .then(() => runClassification(id, imageDataUrl))
      .then((result) => self.postMessage({ id, type: 'result', result }))
      .catch((err) =>
        self.postMessage({
          id,
          type: 'error',
          error: err?.message || "Erreur lors de l'analyse locale.",
        }),
      );
  }
});
