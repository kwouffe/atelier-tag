/**
 * Atelier Tag — Optional Gemini Vision Analyzer (BYOK)
 * Uses the Interactions API (v1) with gemini-4-hydrogen and strict structured JSON output.
 * The user's API key stays strictly in localStorage on their device and store: false is set for privacy.
 */

const INTERACTIONS_ENDPOINT = 'https://generativelanguage.googleapis.com/v1/interactions';
const DEFAULT_MODEL = 'gemini-4-hydrogen';

const GARMENT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    garmentType: {
      type: 'string',
      description: 'Type précis du vêtement en français (ex: Veste en jean, Pull marinière, Robe chemise)',
    },
    category: {
      type: 'string',
      enum: ['Haut', 'Manteau / Veste', 'Robe / Combi', 'Bas', 'Chaussures', 'Accessoire'],
    },
    primaryColor: {
      type: 'string',
      description: 'Nom nuancé de la couleur principale en français (ex: Bleu indigo, Terracotta, Écru)',
    },
    secondaryColors: {
      type: 'array',
      items: { type: 'string' },
      description: 'Autres couleurs visibles significatives',
    },
    material: {
      type: 'string',
      description: 'Matière principale probable (ex: Denim / Jean, Lin, Coton, Laine / Maille, Cuir)',
    },
    pattern: {
      type: 'string',
      description: 'Motif principal (ex: Uni, Rayures, Carreaux, Floral, Chiné, Imprimé graphique)',
    },
    cut: {
      type: 'string',
      description: 'Coupe et détails de manches/col (ex: Manches longues · Coupe droite, Manches courtes · Ceinturée)',
    },
    season: {
      type: 'string',
      enum: ['Été', 'Mi-saison (Printemps / Automne)', 'Hiver', 'Toutes saisons'],
    },
    style: {
      type: 'string',
      description: 'Style vestimentaire (ex: Décontracté, Chic / Minimaliste, Workwear, Bohème, Sportswear)',
    },
    brand: {
      type: 'string',
      description: 'Marque visible sur l\'étiquette ou le logo, sinon chaîne vide',
    },
    careAdvice: {
      type: 'string',
      description: 'Conseil d\'entretien court et pratique en 1 phrase en français',
    },
    stylingTip: {
      type: 'string',
      description: 'Courte idée d\'association de tenue en 1 phrase en français',
    },
    tags: {
      type: 'array',
      items: { type: 'string' },
      description: 'Liste de 6 à 9 tags pertinents en français (sans #)',
    },
    confidence: {
      type: 'integer',
      description: 'Score de confiance entre 70 et 99',
    },
  },
  required: [
    'garmentType',
    'category',
    'primaryColor',
    'material',
    'pattern',
    'cut',
    'season',
    'style',
    'tags',
    'confidence',
  ],
};

/**
 * Downscale and encode image to base64 JPEG (max 1024px) for fast mobile upload.
 */
function imageToBase64Jpeg(img, maxDim = 1024) {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const w = Math.max(64, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(64, Math.round((img.naturalHeight || img.height) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  return dataUrl.split(',')[1];
}

function extractTextFromInteraction(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text;
  }
  if (Array.isArray(data?.steps)) {
    for (let i = data.steps.length - 1; i >= 0; i--) {
      const step = data.steps[i];
      if (step.type === 'model_output' && Array.isArray(step.content)) {
        const texts = step.content
          .filter((item) => item.type === 'text' && typeof item.text === 'string')
          .map((item) => item.text);
        if (texts.length) return texts.join('\n');
      }
    }
  }
  if (Array.isArray(data?.outputs)) {
    for (let i = data.outputs.length - 1; i >= 0; i--) {
      if (typeof data.outputs[i]?.text === 'string') return data.outputs[i].text;
    }
  }
  return '';
}

export async function analyzeWithGemini(img, apiKey) {
  const cleanKey = (apiKey || '').trim();
  if (!cleanKey) {
    throw new Error('Clé API Gemini manquante.');
  }

  const base64Data = imageToBase64Jpeg(img, 1024);

  const response = await fetch(INTERACTIONS_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cleanKey,
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      store: false,
      input: [
        {
          type: 'text',
          text:
            'Tu es un expert styliste et catalogueur de mode francophone. Analyse ce vêtement sur la photo et renvoie ses métadonnées structurées en français précis et naturel (ignore l\'arrière-plan).',
        },
        {
          type: 'image',
          data: base64Data,
          mime_type: 'image/jpeg',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: GARMENT_RESPONSE_SCHEMA,
      },
    }),
  });

  if (!response.ok) {
    let errDetail = `HTTP ${response.status}`;
    try {
      const errJson = await response.json();
      errDetail = errJson?.error?.message || errDetail;
    } catch {
      // ignore parse failure
    }
    throw new Error(`Erreur Gemini Vision : ${errDetail}`);
  }

  const payload = await response.json();
  const rawText = extractTextFromInteraction(payload);
  if (!rawText) {
    throw new Error('Réponse vide de Gemini Vision.');
  }

  const parsed = JSON.parse(rawText);
  return {
    engine: 'gemini-vision',
    garmentType: parsed.garmentType || 'Vêtement',
    category: parsed.category || 'Haut',
    confidence: parsed.confidence || 92,
    alternatives: [],
    primaryColorHint: parsed.primaryColor || '',
    secondaryColorsHint: Array.isArray(parsed.secondaryColors) ? parsed.secondaryColors : [],
    material: parsed.material || 'Coton',
    pattern: parsed.pattern || 'Uni',
    cut: parsed.cut || '',
    season: parsed.season || 'Toutes saisons',
    style: parsed.style || 'Décontracté',
    brand: parsed.brand || '',
    careAdvice: parsed.careAdvice || '',
    stylingTip: parsed.stylingTip || '',
    tags: Array.isArray(parsed.tags) ? parsed.tags : [],
  };
}
