/**
 * Atelier Tag — Wardrobe Local Storage (IndexedDB + localStorage fallback) & Exporters
 */

const DB_NAME = 'atelier-tag-db';
const DB_VERSION = 1;
const STORE_NAME = 'garments';
const FALLBACK_KEY = 'atelier_tag_wardrobe_v1';
const SETTINGS_KEY = 'atelier_tag_settings_v1';

function openDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllGarments() {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const items = req.result || [];
        items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}

export async function saveGarment(item) {
  const record = {
    ...item,
    id: item.id || `garment_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: item.createdAt || Date.now(),
    updatedAt: Date.now(),
  };

  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return record;
  } catch {
    const items = await getAllGarments();
    const idx = items.findIndex((x) => x.id === record.id);
    if (idx >= 0) items[idx] = record;
    else items.unshift(record);
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(items.slice(0, 60)));
    return record;
  }
}

export async function deleteGarment(id) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const items = await getAllGarments();
    const filtered = items.filter((x) => x.id !== id);
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(filtered));
  }
}

/**
 * Create a lightweight JPEG thumbnail (~45KB) so wardrobe stays fast on mobile devices.
 */
export function createThumbnailDataUrl(img, maxDim = 560) {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const w = Math.max(64, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(64, Math.round((img.naturalHeight || img.height) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.8);
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : { engine: 'local', geminiApiKey: '' };
  } catch {
    return { engine: 'local', geminiApiKey: '' };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function buildCleanMetadataExport(item) {
  return {
    type: item.garmentType,
    categorie: item.category,
    couleurs: (item.colors || []).map((c) => ({
      nom: c.name,
      hex: c.hex,
      part_pct: c.percentage,
    })),
    couleur_principale: item.primaryColor,
    tonalite: item.tone,
    temperature: item.temperature,
    matiere: item.material,
    motif: item.pattern,
    coupe: item.cut || undefined,
    saison: item.season,
    style: item.style,
    marque: item.brand || undefined,
    tags: item.tags || [],
    notes: item.notes || undefined,
    moteur: item.engine,
    date_scan: new Date(item.createdAt || Date.now()).toISOString(),
  };
}

export function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportWardrobeToCsv(items) {
  const headers = [
    'Date',
    'Type',
    'Catégorie',
    'Couleur principale',
    'Palette (HEX)',
    'Matière',
    'Motif',
    'Coupe',
    'Saison',
    'Style',
    'Marque',
    'Tags',
    'Notes',
  ];

  const escapeCsv = (val) => {
    const s = String(val ?? '');
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const rows = items.map((item) => [
    new Date(item.createdAt || Date.now()).toLocaleDateString('fr-FR'),
    item.garmentType,
    item.category,
    item.primaryColor,
    (item.colors || []).map((c) => `${c.name} (${c.hex})`).join(' · '),
    item.material,
    item.pattern,
    item.cut || '',
    item.season,
    item.style,
    item.brand || '',
    (item.tags || []).map((t) => `#${t}`).join(' '),
    item.notes || '',
  ]);

  const csv = [headers, ...rows].map((r) => r.map(escapeCsv).join(';')).join('\n');
  // UTF-8 BOM for clean Excel opening in French
  downloadFile(`mon-dressing-atelier-tag.csv`, '\uFEFF' + csv, 'text/csv;charset=utf-8');
}
