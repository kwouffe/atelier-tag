/**
 * Atelier Tag — Main Application Controller
 * Coordinates camera capture, live viewfinder, instant CIELAB colorimetry,
 * local CLIP Web Worker, optional Gemini Vision, editable garment sheet, and wardrobe.
 */

import { analyzeGarmentColors } from './color-analyzer.js';
import { ALL_CATEGORIES, generateTagsFromMetadata, slugifyTag } from './taxonomy.js';
import { analyzeWithGemini } from './gemini-vision.js';
import {
  getAllGarments,
  saveGarment,
  deleteGarment,
  createThumbnailDataUrl,
  loadSettings,
  saveSettings,
  buildCleanMetadataExport,
  downloadFile,
  exportWardrobeToCsv,
} from './storage.js';

// ============================================================================
// State
// ============================================================================

const state = {
  view: 'scanner',
  settings: loadSettings(),
  wardrobe: [],
  activeCategoryFilter: 'Tous',
  searchQuery: '',
  currentGarment: null,
  isEditingSaved: false,
  analysisRunId: 0,
  cameraStream: null,
  cameraFacingMode: 'environment',
};

// Dedicated CLIP Web Worker (lazy-initialized on first local analysis)
let aiWorker = null;
const pendingWorkerJobs = new Map();
let workerJobSeq = 1;

function getAiWorker() {
  if (!aiWorker) {
    aiWorker = new Worker('./js/ai-worker.js', { type: 'module' });
    aiWorker.addEventListener('message', (event) => {
      const msg = event.data || {};
      if (msg.type === 'progress') {
        updateStatusBar(msg.message, msg.percent);
      } else if (msg.type === 'result') {
        const job = pendingWorkerJobs.get(msg.id);
        if (job) {
          pendingWorkerJobs.delete(msg.id);
          job.resolve(msg.result);
        }
      } else if (msg.type === 'error') {
        const job = pendingWorkerJobs.get(msg.id);
        if (job) {
          pendingWorkerJobs.delete(msg.id);
          job.reject(new Error(msg.error));
        }
      }
    });
    aiWorker.addEventListener('error', (err) => {
      const failedWorker = aiWorker;
      aiWorker = null;
      try {
        failedWorker?.terminate();
      } catch {
        // ignore terminate error
      }
      for (const job of pendingWorkerJobs.values()) {
        job.reject(new Error(err.message || 'Erreur du worker IA.'));
      }
      pendingWorkerJobs.clear();
    });
  }
  return aiWorker;
}

function classifyWithLocalClip(imageDataUrl) {
  return new Promise((resolve, reject) => {
    const id = workerJobSeq++;
    pendingWorkerJobs.set(id, { resolve, reject });
    getAiWorker().postMessage({ id, type: 'classify', imageDataUrl });
  });
}

// ============================================================================
// DOM References
// ============================================================================

const $ = (id) => document.getElementById(id);

const els = {
  brandHomeBtn: $('brandHomeBtn'),
  openSettingsBtn: $('openSettingsBtn'),
  headerEngineDot: $('headerEngineDot'),
  headerEngineLabel: $('headerEngineLabel'),

  scannerView: $('scannerView'),
  wardrobeView: $('wardrobeView'),
  navScannerBtn: $('navScannerBtn'),
  navWardrobeBtn: $('navWardrobeBtn'),
  navWardrobeBadge: $('navWardrobeBadge'),

  captureEmptyState: $('captureEmptyState'),
  resultWorkspace: $('resultWorkspace'),
  dropZone: $('dropZone'),
  takePhotoBtn: $('takePhotoBtn'),
  pickGalleryBtn: $('pickGalleryBtn'),
  liveCameraBtn: $('liveCameraBtn'),
  cameraInput: $('cameraInput'),
  galleryInput: $('galleryInput'),

  resultImage: $('resultImage'),
  newPhotoBtn: $('newPhotoBtn'),
  colorRibbon: $('colorRibbon'),
  paletteToneMeta: $('paletteToneMeta'),
  swatchList: $('swatchList'),

  analysisStatus: $('analysisStatus'),
  statusMessage: $('statusMessage'),
  statusProgressFill: $('statusProgressFill'),

  resultCategoryBadge: $('resultCategoryBadge'),
  resultConfidenceBadge: $('resultConfidenceBadge'),
  resultEngineBadge: $('resultEngineBadge'),
  alternativesRow: $('alternativesRow'),

  fieldGarmentType: $('fieldGarmentType'),
  fieldCategory: $('fieldCategory'),
  fieldPrimaryColor: $('fieldPrimaryColor'),
  fieldMaterial: $('fieldMaterial'),
  fieldPattern: $('fieldPattern'),
  fieldSeason: $('fieldSeason'),
  fieldStyle: $('fieldStyle'),
  fieldCut: $('fieldCut'),
  fieldBrand: $('fieldBrand'),
  fieldNotes: $('fieldNotes'),

  geminiInsightsBox: $('geminiInsightsBox'),
  insightCare: $('insightCare'),
  insightStyling: $('insightStyling'),

  tagsList: $('tagsList'),
  addTagForm: $('addTagForm'),
  newTagInput: $('newTagInput'),
  regenerateTagsBtn: $('regenerateTagsBtn'),

  saveGarmentBtn: $('saveGarmentBtn'),
  copyJsonBtn: $('copyJsonBtn'),
  shareGarmentBtn: $('shareGarmentBtn'),
  deleteGarmentBtn: $('deleteGarmentBtn'),

  wardrobeCountLabel: $('wardrobeCountLabel'),
  wardrobeSearch: $('wardrobeSearch'),
  categoryFilterStrip: $('categoryFilterStrip'),
  wardrobeGrid: $('wardrobeGrid'),
  exportCsvBtn: $('exportCsvBtn'),
  exportJsonBtn: $('exportJsonBtn'),

  settingsModal: $('settingsModal'),
  closeSettingsBtn: $('closeSettingsBtn'),
  optionLocalCard: $('optionLocalCard'),
  optionGeminiCard: $('optionGeminiCard'),
  engineLocalRadio: $('engineLocalRadio'),
  engineGeminiRadio: $('engineGeminiRadio'),
  geminiKeyGroup: $('geminiKeyGroup'),
  geminiApiKeyInput: $('geminiApiKeyInput'),
  saveSettingsBtn: $('saveSettingsBtn'),

  cameraModal: $('cameraModal'),
  cameraVideo: $('cameraVideo'),
  closeCameraBtn: $('closeCameraBtn'),
  shutterBtn: $('shutterBtn'),
  flipCameraBtn: $('flipCameraBtn'),

  toast: $('toast'),
};

// ============================================================================
// Toast Helper
// ============================================================================

let toastTimer = null;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove('show');
  }, 2600);
}

// ============================================================================
// View Navigation & Header Engine State
// ============================================================================

function switchView(viewName) {
  state.view = viewName;
  els.scannerView.classList.toggle('active', viewName === 'scanner');
  els.wardrobeView.classList.toggle('active', viewName === 'wardrobe');
  els.navScannerBtn.classList.toggle('active', viewName === 'scanner');
  els.navWardrobeBtn.classList.toggle('active', viewName === 'wardrobe');

  if (viewName === 'wardrobe') {
    renderWardrobe();
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateHeaderEngineUi() {
  const isGemini = state.settings.engine === 'gemini' && Boolean(state.settings.geminiApiKey?.trim());
  els.headerEngineLabel.textContent = isGemini ? 'Gemini Vision' : 'IA Locale';
  els.headerEngineDot.classList.toggle('gemini', isGemini);
}

// ============================================================================
// Image Loading & Full Analysis Pipeline
// ============================================================================

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      try {
        const parsed = new URL(src, window.location.href);
        if (parsed.origin !== window.location.origin) {
          img.crossOrigin = 'anonymous';
        }
      } catch {
        // ignore URL parse error
      }
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Impossible de charger l'image."));
    img.src = src;
  });
}

function showStatusBar(message, percent = 12) {
  els.analysisStatus.classList.add('visible');
  els.statusMessage.textContent = message;
  els.statusProgressFill.style.width = `${Math.max(6, Math.min(100, percent))}%`;
}

function updateStatusBar(message, percent) {
  if (!els.analysisStatus.classList.contains('visible')) return;
  els.statusMessage.textContent = message;
  if (typeof percent === 'number') {
    els.statusProgressFill.style.width = `${Math.max(6, Math.min(100, percent))}%`;
  }
}

function hideStatusBar() {
  els.analysisStatus.classList.remove('visible');
}

async function processImageSource(srcOrImg) {
  const runId = ++state.analysisRunId;
  state.isEditingSaved = false;

  try {
    const img =
      srcOrImg instanceof HTMLImageElement && srcOrImg.complete && srcOrImg.naturalWidth > 0
        ? srcOrImg
        : await loadImageElement(srcOrImg);
    const thumbnail = createThumbnailDataUrl(img, 640);

    // 1. Instant perceptual color analysis (< 60ms)
    const colorData = analyzeGarmentColors(img);

    // Initialize garment draft immediately with instant colorimetry
    state.currentGarment = {
      id: null,
      thumbnail,
      garmentType: 'Analyse en cours…',
      category: 'Haut',
      confidence: null,
      alternatives: [],
      colors: colorData.colors,
      primaryColor: colorData.primaryColor,
      colorFamily: colorData.colorFamily,
      tone: colorData.tone,
      temperature: colorData.temperature,
      colorHarmony: colorData.colorHarmony,
      material: '…',
      pattern: colorData.colorHarmony === 'Monochrome' ? 'Uni' : '…',
      season: 'Toutes saisons',
      style: 'Décontracté',
      cut: '',
      brand: '',
      notes: '',
      careAdvice: '',
      stylingTip: '',
      tags: [colorData.primaryColor],
      engine: 'color-only',
      createdAt: Date.now(),
    };

    showResultWorkspace();
    renderCurrentGarment();

    // 2. Run neural vision classification (Gemini Vision if configured, otherwise Local CLIP)
    const useGemini =
      state.settings.engine === 'gemini' && Boolean(state.settings.geminiApiKey?.trim());

    if (useGemini) {
      showStatusBar('Analyse détaillée avec Gemini Vision…', 45);
      try {
        const ai = await analyzeWithGemini(img, state.settings.geminiApiKey);
        if (runId !== state.analysisRunId) return;

        applyAiResultToCurrentGarment(ai);
        hideStatusBar();
        renderCurrentGarment();
        showToast('Fiche générée avec Gemini Vision');
        return;
      } catch (err) {
        if (runId !== state.analysisRunId) return;
        showToast(`${err.message} — bascule sur l'IA locale`);
      }
    }

    // Local CLIP Web Worker path
    showStatusBar('Initialisation de l’IA locale (CLIP)…', 15);
    const ai = await classifyWithLocalClip(thumbnail);
    if (runId !== state.analysisRunId) return;

    applyAiResultToCurrentGarment(ai);
    hideStatusBar();
    renderCurrentGarment();
  } catch (err) {
    if (runId !== state.analysisRunId) return;
    hideStatusBar();
    console.error(err);
    if (state.currentGarment) {
      state.currentGarment.garmentType = 'Vêtement';
      state.currentGarment.material = 'Coton';
      state.currentGarment.pattern =
        state.currentGarment.colorHarmony === 'Monochrome' ? 'Uni' : 'À motifs';
      state.currentGarment.tags = generateTagsFromMetadata(state.currentGarment);
      renderCurrentGarment();
      showToast("Analyse IA indisponible — palette de couleurs extraite, vous pouvez éditer la fiche.");
    } else {
      showToast(err?.message || "Impossible de charger l'image.");
    }
  }
}

function applyAiResultToCurrentGarment(ai) {
  const g = state.currentGarment;
  if (!g) return;

  g.engine = ai.engine;
  g.garmentType = ai.garmentType;
  g.category = ai.category;
  g.confidence = ai.confidence;
  g.alternatives = ai.alternatives || [];
  g.material = ai.material;
  // Combine CLIP pattern prediction with colorimetry & garment priors
  if (ai.engine === 'local-clip') {
    const lowContrastMono =
      g.colors &&
      g.colors.length > 0 &&
      (g.colors.length === 1 || g.colors[0].percentage >= 76) &&
      g.colors.every((c) => c.family === g.colors[0].family || c.family === 'Gris' || c.family === 'Noir');

    if (ai.garmentType === 'Pull marinière') {
      g.pattern = 'Rayures';
    } else if (ai.garmentType === 'Chemise à carreaux') {
      g.pattern = 'Carreaux';
    } else if (lowContrastMono && (ai.patternConfidence || 0) < 60 && ai.pattern !== 'Uni') {
      g.pattern = 'Uni';
    } else {
      g.pattern = ai.pattern;
    }
  } else {
    g.pattern = ai.pattern;
  }
  g.season = ai.season;
  g.style = ai.style;
  g.cut = ai.cut || '';
  if (ai.primaryColorHint) g.primaryColor = ai.primaryColorHint;
  if (ai.brand) g.brand = ai.brand;
  g.careAdvice = ai.careAdvice || '';
  g.stylingTip = ai.stylingTip || '';

  if (Array.isArray(ai.tags) && ai.tags.length > 0) {
    g.tags = ai.tags;
  } else {
    g.tags = generateTagsFromMetadata(g);
  }
}

// ============================================================================
// Rendering the Garment Result Sheet
// ============================================================================

function showResultWorkspace() {
  els.captureEmptyState.style.display = 'none';
  els.resultWorkspace.classList.add('visible');
}

function resetToCapture() {
  state.analysisRunId++;
  state.currentGarment = null;
  state.isEditingSaved = false;
  hideStatusBar();
  els.resultWorkspace.classList.remove('visible');
  els.captureEmptyState.style.display = 'block';
  els.cameraInput.value = '';
  els.galleryInput.value = '';
}

function renderCurrentGarment() {
  const g = state.currentGarment;
  if (!g) return;

  els.resultImage.src = g.thumbnail;

  // Color Ribbon & Swatches
  els.colorRibbon.innerHTML = '';
  els.swatchList.innerHTML = '';
  (g.colors || []).forEach((col) => {
    const seg = document.createElement('div');
    seg.className = 'color-ribbon-segment';
    seg.style.width = `${col.percentage}%`;
    seg.style.backgroundColor = col.hex;
    seg.title = `${col.name} (${col.percentage}%)`;
    els.colorRibbon.appendChild(seg);

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'swatch-chip';
    chip.title = `Copier ${col.hex}`;
    chip.innerHTML = `
      <span class="swatch-dot" style="background:${col.hex}"></span>
      <span class="swatch-name">${escapeHtml(col.name)}</span>
      <span class="swatch-hex">${col.hex} · ${col.percentage}%</span>
    `;
    chip.addEventListener('click', () => {
      navigator.clipboard?.writeText(col.hex);
      showToast(`Couleur ${col.name} (${col.hex}) copiée`);
    });
    els.swatchList.appendChild(chip);
  });

  els.paletteToneMeta.textContent = [g.tone, g.temperature, g.colorHarmony]
    .filter(Boolean)
    .join(' · ');

  // Badges
  els.resultCategoryBadge.textContent = g.category || 'Vêtement';
  if (typeof g.confidence === 'number') {
    els.resultConfidenceBadge.style.display = 'inline-flex';
    els.resultConfidenceBadge.textContent = `${g.confidence}%`;
  } else {
    els.resultConfidenceBadge.style.display = 'none';
  }

  const engineLabels = {
    'local-clip': 'CLIP Local',
    'gemini-vision': 'Gemini Vision',
    'color-only': 'Colorimétrie',
  };
  els.resultEngineBadge.textContent = engineLabels[g.engine] || 'IA Locale';

  // Form fields
  els.fieldGarmentType.value = g.garmentType || '';
  els.fieldCategory.value = ALL_CATEGORIES.includes(g.category) ? g.category : 'Haut';
  els.fieldPrimaryColor.value = g.primaryColor || '';
  els.fieldMaterial.value = g.material || '';
  els.fieldPattern.value = g.pattern || '';
  els.fieldSeason.value = g.season || 'Toutes saisons';
  els.fieldStyle.value = g.style || '';
  els.fieldCut.value = g.cut || '';
  els.fieldBrand.value = g.brand || '';
  els.fieldNotes.value = g.notes || '';

  // Alternative CLIP type chips
  els.alternativesRow.innerHTML = '';
  if (g.alternatives && g.alternatives.length > 0) {
    const label = document.createElement('span');
    label.className = 'alt-label';
    label.textContent = 'Ou plutôt :';
    els.alternativesRow.appendChild(label);

    g.alternatives.forEach((alt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'alt-chip';
      btn.textContent = `${alt.label} (${alt.confidence}%)`;
      btn.addEventListener('click', () => {
        g.garmentType = alt.label;
        g.category = alt.category;
        g.confidence = alt.confidence;
        g.tags = generateTagsFromMetadata(g);
        renderCurrentGarment();
      });
      els.alternativesRow.appendChild(btn);
    });
  }

  // Gemini extra insights
  if (g.careAdvice || g.stylingTip) {
    els.geminiInsightsBox.classList.add('visible');
    els.insightCare.innerHTML = g.careAdvice
      ? `<strong>Entretien :</strong> ${escapeHtml(g.careAdvice)}`
      : '';
    els.insightStyling.innerHTML = g.stylingTip
      ? `<strong>Idée tenue :</strong> ${escapeHtml(g.stylingTip)}`
      : '';
  } else {
    els.geminiInsightsBox.classList.remove('visible');
  }

  // Tags
  renderTags();

  // Save / Delete button states
  els.saveGarmentBtn.textContent = state.isEditingSaved
    ? 'Mettre à jour la fiche'
    : 'Enregistrer dans mon dressing';
  els.deleteGarmentBtn.style.display = state.isEditingSaved ? 'inline-flex' : 'none';
}

function renderTags() {
  const g = state.currentGarment;
  if (!g) return;
  els.tagsList.innerHTML = '';

  (g.tags || []).forEach((tag, idx) => {
    const chip = document.createElement('span');
    chip.className = 'tag-chip';
    chip.innerHTML = `<span class="tag-chip-hash">#</span>${escapeHtml(tag)}`;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'tag-remove';
    removeBtn.setAttribute('aria-label', `Supprimer le tag ${tag}`);
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      g.tags.splice(idx, 1);
      renderTags();
    });

    chip.appendChild(removeBtn);
    els.tagsList.appendChild(chip);
  });
}

function syncFormToCurrentGarment() {
  const g = state.currentGarment;
  if (!g) return;
  g.garmentType = els.fieldGarmentType.value.trim() || 'Vêtement';
  g.category = els.fieldCategory.value;
  g.primaryColor = els.fieldPrimaryColor.value.trim();
  g.material = els.fieldMaterial.value.trim();
  g.pattern = els.fieldPattern.value.trim();
  g.season = els.fieldSeason.value;
  g.style = els.fieldStyle.value.trim();
  g.cut = els.fieldCut.value.trim();
  g.brand = els.fieldBrand.value.trim();
  g.notes = els.fieldNotes.value.trim();
  els.resultCategoryBadge.textContent = g.category;
}

// ============================================================================
// Wardrobe View
// ============================================================================

async function refreshWardrobeData() {
  state.wardrobe = await getAllGarments();
  els.navWardrobeBadge.textContent = String(state.wardrobe.length);
  renderWardrobe();
}

function renderCategoryFilters() {
  const filters = ['Tous', ...ALL_CATEGORIES];
  els.categoryFilterStrip.innerHTML = '';
  filters.forEach((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-pill${state.activeCategoryFilter === cat ? ' active' : ''}`;
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      state.activeCategoryFilter = cat;
      renderCategoryFilters();
      renderWardrobe();
    });
    els.categoryFilterStrip.appendChild(btn);
  });
}

function renderWardrobe() {
  const q = state.searchQuery.trim().toLowerCase();
  const filtered = state.wardrobe.filter((item) => {
    if (state.activeCategoryFilter !== 'Tous' && item.category !== state.activeCategoryFilter) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      item.garmentType,
      item.category,
      item.primaryColor,
      item.material,
      item.pattern,
      item.style,
      item.season,
      item.brand,
      item.notes,
      ...(item.tags || []),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  const total = state.wardrobe.length;
  els.wardrobeCountLabel.textContent =
    total === 0
      ? '0 pièce enregistrée'
      : total === 1
        ? '1 pièce enregistrée'
        : `${total} pièces enregistrées`;

  els.wardrobeGrid.innerHTML = '';

  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'wardrobe-empty';
    empty.style.gridColumn = '1 / -1';
    empty.innerHTML =
      total === 0
        ? `
          <h3>Votre dressing est encore vide</h3>
          <p>Scannez votre premier vêtement pour générer automatiquement sa fiche et ses tags.</p>
          <button type="button" class="btn btn-accent btn-sm" id="emptyGoScanBtn">Scanner un vêtement</button>
        `
        : `
          <h3>Aucun vêtement trouvé</h3>
          <p>Essayez un autre mot-clé ou réinitialisez le filtre de catégorie.</p>
        `;
    els.wardrobeGrid.appendChild(empty);
    const goBtn = $('emptyGoScanBtn');
    if (goBtn) goBtn.addEventListener('click', () => switchView('scanner'));
    return;
  }

  filtered.forEach((item) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'wardrobe-card';

    const dotsHtml = (item.colors || [])
      .slice(0, 3)
      .map((c) => `<span class="wardrobe-dot" style="background:${c.hex}"></span>`)
      .join('');

    card.innerHTML = `
      <div class="wardrobe-card-media">
        <img src="${item.thumbnail}" alt="${escapeHtml(item.garmentType)}" loading="lazy" />
        ${dotsHtml ? `<div class="wardrobe-dots">${dotsHtml}</div>` : ''}
      </div>
      <div class="wardrobe-card-body">
        <div class="wardrobe-card-cat">${escapeHtml(item.category || '')}</div>
        <div class="wardrobe-card-title">${escapeHtml(item.garmentType || 'Vêtement')}</div>
        <div class="wardrobe-card-meta">${escapeHtml(
          [item.primaryColor, item.material].filter(Boolean).join(' · '),
        )}</div>
      </div>
    `;

    card.addEventListener('click', () => {
      state.currentGarment = structuredClone(item);
      state.isEditingSaved = true;
      hideStatusBar();
      showResultWorkspace();
      renderCurrentGarment();
      switchView('scanner');
    });

    els.wardrobeGrid.appendChild(card);
  });
}

// ============================================================================
// Live Camera Modal (getUserMedia)
// ============================================================================

async function openLiveCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast("Caméra en direct indisponible — utilisez « Prendre une photo ».");
    els.cameraInput.click();
    return;
  }

  els.cameraModal.classList.add('open');
  await startCameraStream();
}

async function startCameraStream() {
  stopCameraStream();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: state.cameraFacingMode },
        width: { ideal: 1280 },
        height: { ideal: 1600 },
      },
      audio: false,
    });
    state.cameraStream = stream;
    els.cameraVideo.srcObject = stream;
  } catch (err) {
    closeLiveCamera();
    showToast("Accès caméra refusé ou indisponible. Utilisez « Prendre une photo ».");
  }
}

function stopCameraStream() {
  if (state.cameraStream) {
    state.cameraStream.getTracks().forEach((t) => t.stop());
    state.cameraStream = null;
  }
  els.cameraVideo.srcObject = null;
}

function closeLiveCamera() {
  stopCameraStream();
  els.cameraModal.classList.remove('open');
}

function captureFromLiveCamera() {
  const video = els.cameraVideo;
  if (!video.videoWidth || !video.videoHeight) return;

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);

  closeLiveCamera();
  processImageSource(dataUrl);
}

// ============================================================================
// Settings Modal
// ============================================================================

function openSettingsModal() {
  const isGemini = state.settings.engine === 'gemini';
  els.engineLocalRadio.checked = !isGemini;
  els.engineGeminiRadio.checked = isGemini;
  els.geminiApiKeyInput.value = state.settings.geminiApiKey || '';
  syncSettingsModalCards();
  els.settingsModal.classList.add('open');
}

function syncSettingsModalCards() {
  const isGemini = els.engineGeminiRadio.checked;
  els.optionLocalCard.classList.toggle('selected', !isGemini);
  els.optionGeminiCard.classList.toggle('selected', isGemini);
  els.geminiKeyGroup.style.display = isGemini ? 'block' : 'none';
}

function closeSettingsModal() {
  els.settingsModal.classList.remove('open');
}

// ============================================================================
// Utilities
// ============================================================================

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function handleFileSelection(file) {
  if (!file || !file.type.startsWith('image/')) {
    showToast('Veuillez sélectionner un fichier image valide.');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      processImageSource(reader.result);
    }
  };
  reader.readAsDataURL(file);
}

// ============================================================================
// Event Bindings & Bootstrap
// ============================================================================

function bindEvents() {
  // Navigation
  els.navScannerBtn.addEventListener('click', () => switchView('scanner'));
  els.navWardrobeBtn.addEventListener('click', () => switchView('wardrobe'));
  els.brandHomeBtn.addEventListener('click', (e) => {
    e.preventDefault();
    switchView('scanner');
  });

  // Capture triggers
  els.takePhotoBtn.addEventListener('click', () => els.cameraInput.click());
  els.pickGalleryBtn.addEventListener('click', () => els.galleryInput.click());
  els.liveCameraBtn.addEventListener('click', openLiveCamera);

  els.cameraInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelection(file);
  });
  els.galleryInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelection(file);
  });

  // Drag & Drop + Clipboard paste
  ['dragenter', 'dragover'].forEach((evt) => {
    els.dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      els.dropZone.classList.add('drag-over');
    });
  });
  ['dragleave', 'drop'].forEach((evt) => {
    els.dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      els.dropZone.classList.remove('drag-over');
    });
  });
  els.dropZone.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileSelection(file);
  });
  window.addEventListener('paste', (e) => {
    if (state.view !== 'scanner') return;
    const item = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith('image/'));
    if (item) {
      const file = item.getAsFile();
      if (file) handleFileSelection(file);
    }
  });

  // Sample clothing buttons
  document.querySelectorAll('[data-sample]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sampleImg = btn.querySelector('img');
      if (sampleImg && sampleImg.complete && sampleImg.naturalWidth > 0) {
        processImageSource(sampleImg);
        return;
      }
      const sampleUrl = btn.getAttribute('data-sample');
      if (sampleUrl) processImageSource(sampleUrl);
    });
  });

  // Result Sheet editing
  els.newPhotoBtn.addEventListener('click', resetToCapture);

  [
    els.fieldGarmentType,
    els.fieldCategory,
    els.fieldPrimaryColor,
    els.fieldMaterial,
    els.fieldPattern,
    els.fieldSeason,
    els.fieldStyle,
    els.fieldCut,
    els.fieldBrand,
    els.fieldNotes,
  ].forEach((input) => {
    input.addEventListener('input', syncFormToCurrentGarment);
    input.addEventListener('change', syncFormToCurrentGarment);
  });

  els.addTagForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = els.newTagInput.value.trim().replace(/^#+/, '');
    if (!val || !state.currentGarment) return;
    const exists = state.currentGarment.tags.some((t) => slugifyTag(t) === slugifyTag(val));
    if (!exists) {
      state.currentGarment.tags.push(val);
      renderTags();
    }
    els.newTagInput.value = '';
  });

  els.regenerateTagsBtn.addEventListener('click', () => {
    if (!state.currentGarment) return;
    syncFormToCurrentGarment();
    state.currentGarment.tags = generateTagsFromMetadata(state.currentGarment);
    renderTags();
    showToast('Tags mis à jour depuis la fiche');
  });

  // Save / Copy / Share / Delete
  els.saveGarmentBtn.addEventListener('click', async () => {
    if (!state.currentGarment) return;
    syncFormToCurrentGarment();
    const saved = await saveGarment(state.currentGarment);
    state.currentGarment = saved;
    state.isEditingSaved = true;
    await refreshWardrobeData();
    renderCurrentGarment();
    showToast('Pièce enregistrée dans votre dressing');
  });

  els.copyJsonBtn.addEventListener('click', async () => {
    if (!state.currentGarment) return;
    syncFormToCurrentGarment();
    const json = JSON.stringify(buildCleanMetadataExport(state.currentGarment), null, 2);
    try {
      await navigator.clipboard.writeText(json);
      showToast('Métadonnées JSON copiées');
    } catch {
      downloadFile(`${slugifyTag(state.currentGarment.garmentType) || 'vetement'}.json`, json, 'application/json');
      showToast('Fichier JSON téléchargé');
    }
  });

  els.shareGarmentBtn.addEventListener('click', async () => {
    if (!state.currentGarment) return;
    syncFormToCurrentGarment();
    const clean = buildCleanMetadataExport(state.currentGarment);
    const summary = [
      `${clean.type} (${clean.categorie})`,
      `Couleur : ${clean.couleur_principale}`,
      `Matière : ${clean.matiere} · Motif : ${clean.motif}`,
      `Saison : ${clean.saison} · Style : ${clean.style}`,
      `Tags : ${clean.tags.map((t) => `#${t}`).join(' ')}`,
    ].join('\n');

    if (navigator.share) {
      try {
        await navigator.share({ title: clean.type, text: summary });
        return;
      } catch {
        // User cancelled share; fall through quietly
        return;
      }
    }
    downloadFile(
      `${slugifyTag(clean.type) || 'vetement'}-metadata.json`,
      JSON.stringify(clean, null, 2),
      'application/json',
    );
    showToast('Fiche JSON téléchargée');
  });

  els.deleteGarmentBtn.addEventListener('click', async () => {
    if (!state.currentGarment?.id) return;
    await deleteGarment(state.currentGarment.id);
    await refreshWardrobeData();
    resetToCapture();
    showToast('Pièce supprimée du dressing');
  });

  // Wardrobe Search & Export
  els.wardrobeSearch.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderWardrobe();
  });

  els.exportCsvBtn.addEventListener('click', () => {
    if (state.wardrobe.length === 0) {
      showToast('Aucune pièce à exporter.');
      return;
    }
    exportWardrobeToCsv(state.wardrobe);
    showToast('Dressing exporté en CSV');
  });

  els.exportJsonBtn.addEventListener('click', () => {
    if (state.wardrobe.length === 0) {
      showToast('Aucune pièce à exporter.');
      return;
    }
    const data = state.wardrobe.map(buildCleanMetadataExport);
    downloadFile('mon-dressing-atelier-tag.json', JSON.stringify(data, null, 2), 'application/json');
    showToast('Dressing exporté en JSON');
  });

  // Settings modal
  els.openSettingsBtn.addEventListener('click', openSettingsModal);
  els.closeSettingsBtn.addEventListener('click', closeSettingsModal);
  els.settingsModal.addEventListener('click', (e) => {
    if (e.target === els.settingsModal) closeSettingsModal();
  });
  els.engineLocalRadio.addEventListener('change', syncSettingsModalCards);
  els.engineGeminiRadio.addEventListener('change', syncSettingsModalCards);

  els.saveSettingsBtn.addEventListener('click', () => {
    const engine = els.engineGeminiRadio.checked ? 'gemini' : 'local';
    const geminiApiKey = els.geminiApiKeyInput.value.trim();
    if (engine === 'gemini' && !geminiApiKey) {
      showToast('Ajoutez une clé API Gemini ou sélectionnez IA Locale.');
      return;
    }
    state.settings = { engine, geminiApiKey };
    saveSettings(state.settings);
    updateHeaderEngineUi();
    closeSettingsModal();
    showToast(engine === 'gemini' ? 'Mode Gemini Vision activé' : 'Mode IA Locale activé');
  });

  // Live Camera modal
  els.closeCameraBtn.addEventListener('click', closeLiveCamera);
  els.shutterBtn.addEventListener('click', captureFromLiveCamera);
  els.flipCameraBtn.addEventListener('click', () => {
    state.cameraFacingMode = state.cameraFacingMode === 'environment' ? 'user' : 'environment';
    startCameraStream();
  });
}

async function init() {
  updateHeaderEngineUi();
  renderCategoryFilters();
  bindEvents();
  await refreshWardrobeData();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
