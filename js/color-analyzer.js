/**
 * Atelier Tag — Perceptual Color & Visual Analyzer (CIELAB + 4-Corner Foreground Segmentation)
 * Runs 100% locally on Canvas in < 60ms with zero external dependencies.
 */

// Curated French Fashion Color Palette (60 authentic wardrobe shades)
const FASHION_COLORS = [
  // Blancs, Écrus & Beiges
  { name: 'Blanc pur', family: 'Blanc', hex: '#F7F7F5', temp: 'Neutre' },
  { name: 'Blanc cassé', family: 'Blanc', hex: '#F1EEE6', temp: 'Neutre' },
  { name: 'Écru', family: 'Beige', hex: '#E8DFCE', temp: 'Chaud' },
  { name: 'Ivoire', family: 'Beige', hex: '#EFE6D2', temp: 'Chaud' },
  { name: 'Crème', family: 'Beige', hex: '#F3E5C8', temp: 'Chaud' },
  { name: 'Beige sable', family: 'Beige', hex: '#D8C5A8', temp: 'Chaud' },
  { name: 'Beige grège', family: 'Beige', hex: '#C6B9A6', temp: 'Neutre' },
  { name: 'Lin naturel', family: 'Beige', hex: '#CBB89D', temp: 'Chaud' },
  { name: 'Camel', family: 'Marron', hex: '#B98452', temp: 'Chaud' },
  { name: 'Taupe', family: 'Marron', hex: '#8B7B6B', temp: 'Neutre' },

  // Gris & Noirs
  { name: 'Gris perle', family: 'Gris', hex: '#D3D5D4', temp: 'Froid' },
  { name: 'Gris clair', family: 'Gris', hex: '#B4B7BA', temp: 'Neutre' },
  { name: 'Gris chiné', family: 'Gris', hex: '#8F9396', temp: 'Neutre' },
  { name: 'Gris souris', family: 'Gris', hex: '#6F7275', temp: 'Neutre' },
  { name: 'Anthracite', family: 'Gris', hex: '#3D4044', temp: 'Froid' },
  { name: 'Noir délavé', family: 'Noir', hex: '#28292B', temp: 'Neutre' },
  { name: 'Noir', family: 'Noir', hex: '#141415', temp: 'Neutre' },

  // Bleus
  { name: 'Bleu glacier', family: 'Bleu', hex: '#C8DCEB', temp: 'Froid' },
  { name: 'Bleu ciel', family: 'Bleu', hex: '#8BB8DC', temp: 'Froid' },
  { name: 'Bleu denim clair', family: 'Bleu', hex: '#768FA8', temp: 'Froid' },
  { name: 'Bleu denim', family: 'Bleu', hex: '#4B6480', temp: 'Froid' },
  { name: 'Bleu indigo', family: 'Bleu', hex: '#2D4263', temp: 'Froid' },
  { name: 'Bleu marine', family: 'Bleu', hex: '#1C263E', temp: 'Froid' },
  { name: 'Bleu nuit', family: 'Bleu', hex: '#141B2D', temp: 'Froid' },
  { name: 'Bleu cobalt', family: 'Bleu', hex: '#2454A6', temp: 'Froid' },
  { name: 'Bleu roi', family: 'Bleu', hex: '#1F408F', temp: 'Froid' },
  { name: 'Bleu pétrole', family: 'Bleu', hex: '#1B5D68', temp: 'Froid' },
  { name: 'Bleu canard', family: 'Bleu', hex: '#18707D', temp: 'Froid' },
  { name: 'Turquoise', family: 'Bleu', hex: '#43A6B0', temp: 'Froid' },

  // Verts
  { name: 'Vert menthe', family: 'Vert', hex: '#A5D2B8', temp: 'Froid' },
  { name: 'Vert sauge', family: 'Vert', hex: '#8FA38B', temp: 'Froid' },
  { name: 'Vert amande', family: 'Vert', hex: '#9FB892', temp: 'Neutre' },
  { name: 'Vert kaki', family: 'Vert', hex: '#6B6E4B', temp: 'Chaud' },
  { name: 'Vert olive', family: 'Vert', hex: '#5A6136', temp: 'Chaud' },
  { name: 'Vert sapin', family: 'Vert', hex: '#234436', temp: 'Froid' },
  { name: 'Vert émeraude', family: 'Vert', hex: '#1E7354', temp: 'Froid' },
  { name: 'Vert forêt', family: 'Vert', hex: '#2A4E33', temp: 'Froid' },

  // Rouges, Terracotta & Roses
  { name: 'Terracotta', family: 'Orange', hex: '#B85D3B', temp: 'Chaud' },
  { name: 'Rouille', family: 'Orange', hex: '#9E4629', temp: 'Chaud' },
  { name: 'Brique', family: 'Rouge', hex: '#8F392A', temp: 'Chaud' },
  { name: 'Corail', family: 'Orange', hex: '#DF6E58', temp: 'Chaud' },
  { name: 'Orange brûlé', family: 'Orange', hex: '#C95B24', temp: 'Chaud' },
  { name: 'Orange vif', family: 'Orange', hex: '#E3742B', temp: 'Chaud' },
  { name: 'Pêche', family: 'Orange', hex: '#EAB69A', temp: 'Chaud' },
  { name: 'Rouge carmin', family: 'Rouge', hex: '#A8222B', temp: 'Chaud' },
  { name: 'Rouge cerise', family: 'Rouge', hex: '#C92A35', temp: 'Chaud' },
  { name: 'Bordeaux', family: 'Rouge', hex: '#63212C', temp: 'Chaud' },
  { name: 'Lie-de-vin', family: 'Rouge', hex: '#7A2F42', temp: 'Chaud' },
  { name: 'Rose poudré', family: 'Rose', hex: '#E0B7B7', temp: 'Chaud' },
  { name: 'Vieux rose', family: 'Rose', hex: '#BC8289', temp: 'Neutre' },
  { name: 'Rose framboise', family: 'Rose', hex: '#C43A6B', temp: 'Froid' },
  { name: 'Fuchsia', family: 'Rose', hex: '#C92878', temp: 'Froid' },

  // Violets
  { name: 'Lilas', family: 'Violet', hex: '#B9A3CC', temp: 'Froid' },
  { name: 'Lavande', family: 'Violet', hex: '#9385B8', temp: 'Froid' },
  { name: 'Violet', family: 'Violet', hex: '#623B82', temp: 'Froid' },
  { name: 'Prune', family: 'Violet', hex: '#4F2847', temp: 'Froid' },

  // Jaunes & Marrons
  { name: 'Jaune pastel', family: 'Jaune', hex: '#EFE2A5', temp: 'Chaud' },
  { name: 'Jaune soleil', family: 'Jaune', hex: '#E6BD3B', temp: 'Chaud' },
  { name: 'Jaune moutarde', family: 'Jaune', hex: '#C4932B', temp: 'Chaud' },
  { name: 'Ocre', family: 'Jaune', hex: '#B77F2D', temp: 'Chaud' },
  { name: 'Cognac', family: 'Marron', hex: '#8F4F2B', temp: 'Chaud' },
  { name: 'Marron noisette', family: 'Marron', hex: '#7A543A', temp: 'Chaud' },
  { name: 'Marron chocolat', family: 'Marron', hex: '#4A3125', temp: 'Chaud' },
];

// Precompute CIELAB values for the curated palette
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const toH = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toH(r)}${toH(g)}${toH(b)}`.toUpperCase();
}

function rgbToLab(r, g, b) {
  let sr = r / 255;
  let sg = g / 255;
  let sb = b / 255;

  sr = sr > 0.04045 ? Math.pow((sr + 0.055) / 1.055, 2.4) : sr / 12.92;
  sg = sg > 0.04045 ? Math.pow((sg + 0.055) / 1.055, 2.4) : sg / 12.92;
  sb = sb > 0.04045 ? Math.pow((sb + 0.055) / 1.055, 2.4) : sb / 12.92;

  const x = (sr * 0.4124564 + sg * 0.3575761 + sb * 0.1804375) / 0.95047;
  const y = (sr * 0.2126729 + sg * 0.7151522 + sb * 0.0721750) / 1.0;
  const z = (sr * 0.0193339 + sg * 0.1191920 + sb * 0.9503041) / 1.08883;

  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function labToRgb(L, a, b) {
  let fy = (L + 16) / 116;
  let fx = a / 500 + fy;
  let fz = fy - b / 200;

  const inv = (t) => (t * t * t > 0.008856 ? t * t * t : (t - 16 / 116) / 7.787);
  const x = inv(fx) * 0.95047;
  const y = inv(fy) * 1.0;
  const z = inv(fz) * 1.08883;

  let sr = x * 3.2404542 + y * -1.5371385 + z * -0.4985314;
  let sg = x * -0.9692660 + y * 1.8760108 + z * 0.0415560;
  let sb = x * 0.0556434 + y * -0.2040259 + z * 1.0572252;

  const gamma = (c) => (c > 0.0031308 ? 1.055 * Math.pow(c, 1 / 2.4) - 0.055 : 12.92 * c);
  return [
    Math.max(0, Math.min(255, Math.round(gamma(sr) * 255))),
    Math.max(0, Math.min(255, Math.round(gamma(sg) * 255))),
    Math.max(0, Math.min(255, Math.round(gamma(sb) * 255))),
  ];
}

function deltaE(lab1, lab2) {
  const dL = lab1[0] - lab2[0];
  const da = lab1[1] - lab2[1];
  const db = lab1[2] - lab2[2];
  return Math.sqrt(dL * dL + da * da + db * db);
}

const PALETTE_LAB = FASHION_COLORS.map((c) => ({
  ...c,
  lab: rgbToLab(...hexToRgb(c.hex)),
}));

function matchFashionColor(lab) {
  let best = PALETTE_LAB[0];
  let minDist = Infinity;
  for (const entry of PALETTE_LAB) {
    const d = deltaE(lab, entry.lab);
    if (d < minDist) {
      minDist = d;
      best = entry;
    }
  }
  return { name: best.name, family: best.family, temp: best.temp, distance: minDist };
}

/**
 * 4-corner BFS background segmentation on downsampled image.
 * Removes connected outer backdrop while preserving interior garment details (including white/cream stripes).
 */
function segmentForegroundMask(labPixels, w, h) {
  const visited = new Uint8Array(w * h);
  const bgMask = new Uint8Array(w * h);

  // Sample average LAB in 4 small corners (5x5 patches)
  const cornerSeeds = [
    [1, 1],
    [w - 2, 1],
    [1, h - 2],
    [w - 2, h - 2],
    [Math.floor(w / 2), 1],
    [Math.floor(w / 2), h - 2],
    [1, Math.floor(h / 2)],
    [w - 2, Math.floor(h / 2)],
  ];

  // Estimate median/average border color from top/bottom/left/right 3px strips
  const borderLabs = [];
  for (let x = 0; x < w; x += 2) {
    borderLabs.push(labPixels[x]);
    borderLabs.push(labPixels[(h - 1) * w + x]);
  }
  for (let y = 0; y < h; y += 2) {
    borderLabs.push(labPixels[y * w]);
    borderLabs.push(labPixels[y * w + (w - 1)]);
  }

  // BFS from border seeds: flood fill pixels similar to their local seed & neighbor
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  // Seed along entire 1px perimeter
  for (let x = 0; x < w; x++) {
    const topIdx = x;
    const botIdx = (h - 1) * w + x;
    if (!visited[topIdx]) {
      visited[topIdx] = 1;
      bgMask[topIdx] = 1;
      queue[tail++] = topIdx;
    }
    if (!visited[botIdx]) {
      visited[botIdx] = 1;
      bgMask[botIdx] = 1;
      queue[tail++] = botIdx;
    }
  }
  for (let y = 1; y < h - 1; y++) {
    const leftIdx = y * w;
    const rightIdx = y * w + (w - 1);
    if (!visited[leftIdx]) {
      visited[leftIdx] = 1;
      bgMask[leftIdx] = 1;
      queue[tail++] = leftIdx;
    }
    if (!visited[rightIdx]) {
      visited[rightIdx] = 1;
      bgMask[rightIdx] = 1;
      queue[tail++] = rightIdx;
    }
  }

  // Compute mean border color for global anchor
  let bL = 0, ba = 0, bb = 0;
  for (const p of borderLabs) {
    bL += p[0];
    ba += p[1];
    bb += p[2];
  }
  const meanBorder = [bL / borderLabs.length, ba / borderLabs.length, bb / borderLabs.length];

  const NEIGHBOR_THRESHOLD = 9.5; // Sensitive to garment edges / drop shadows
  const GLOBAL_BORDER_THRESHOLD = 19.0;

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    const curLab = labPixels[idx];

    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x < w - 1 ? idx + 1 : -1,
      y > 0 ? idx - w : -1,
      y < h - 1 ? idx + w : -1,
    ];

    for (const nIdx of neighbors) {
      if (nIdx < 0 || visited[nIdx]) continue;
      const nLab = labPixels[nIdx];
      const stepDist = deltaE(curLab, nLab);
      const borderDist = deltaE(meanBorder, nLab);
      if (stepDist < NEIGHBOR_THRESHOLD && borderDist < GLOBAL_BORDER_THRESHOLD) {
        visited[nIdx] = 1;
        bgMask[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    }
  }

  let fgCount = 0;
  for (let i = 0; i < bgMask.length; i++) {
    if (!bgMask[i]) fgCount++;
  }

  // Fallback to center ellipse if flood fill ate almost everything or removed nothing
  const fgRatio = fgCount / (w * h);
  if (fgRatio < 0.08 || fgRatio > 0.94) {
    bgMask.fill(1);
    const cx = w / 2;
    const cy = h / 2;
    const rx = w * 0.34;
    const ry = h * 0.36;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const norm = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (norm <= 1) bgMask[y * w + x] = 0;
      }
    }
  }

  return bgMask;
}

/**
 * Deterministic K-Means++ clustering in CIELAB space.
 */
function kmeansLab(points, k = 5, maxIter = 14) {
  if (points.length === 0) return [];
  const actualK = Math.min(k, points.length);

  // Pick deterministic spread-out initial centers (deterministic k-means++)
  const centers = [points[Math.floor(points.length / 2)].slice()];
  const distSq = new Float64Array(points.length).fill(Infinity);

  for (let c = 1; c < actualK; c++) {
    const lastCenter = centers[c - 1];
    let maxD = -1;
    let bestIdx = 0;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const d = (p[0] - lastCenter[0]) ** 2 + (p[1] - lastCenter[1]) ** 2 + (p[2] - lastCenter[2]) ** 2;
      if (d < distSq[i]) distSq[i] = d;
      if (distSq[i] > maxD) {
        maxD = distSq[i];
        bestIdx = i;
      }
    }
    centers.push(points[bestIdx].slice());
  }

  const assignments = new Int32Array(points.length);
  const counts = new Int32Array(actualK);

  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;
    counts.fill(0);
    const sums = Array.from({ length: actualK }, () => [0, 0, 0]);

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < actualK; c++) {
        const ctr = centers[c];
        const d = (p[0] - ctr[0]) ** 2 + (p[1] - ctr[1]) ** 2 + (p[2] - ctr[2]) ** 2;
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }
      if (assignments[i] !== bestC) {
        assignments[i] = bestC;
        changed = true;
      }
      counts[bestC]++;
      sums[bestC][0] += p[0];
      sums[bestC][1] += p[1];
      sums[bestC][2] += p[2];
    }

    for (let c = 0; c < actualK; c++) {
      if (counts[c] > 0) {
        centers[c][0] = sums[c][0] / counts[c];
        centers[c][1] = sums[c][1] / counts[c];
        centers[c][2] = sums[c][2] / counts[c];
      }
    }
    if (!changed) break;
  }

  return centers
    .map((lab, idx) => ({ lab, count: counts[idx] }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);
}

/**
 * Analyze a garment image element (HTMLImageElement or ImageBitmap) for dominant colors,
 * tone, temperature, and color harmony.
 */
export function analyzeGarmentColors(img) {
  const MAX_DIM = 128;
  const scale = Math.min(1, MAX_DIM / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const w = Math.max(32, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(32, Math.round((img.naturalHeight || img.height) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);

  const { data } = ctx.getImageData(0, 0, w, h);
  const labPixels = new Array(w * h);

  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    labPixels[i] = rgbToLab(data[o], data[o + 1], data[o + 2]);
  }

  const bgMask = segmentForegroundMask(labPixels, w, h);

  // Collect foreground pixels
  const fgPoints = [];
  let sumL = 0;
  let sumChroma = 0;

  for (let i = 0; i < w * h; i++) {
    if (!bgMask[i]) {
      const lab = labPixels[i];
      fgPoints.push(lab);
      sumL += lab[0];
      sumChroma += Math.sqrt(lab[1] * lab[1] + lab[2] * lab[2]);
    }
  }

  const rawClusters = kmeansLab(fgPoints, 5, 14);

  // Merge perceptually close clusters (Delta-E < 14)
  const merged = [];
  for (const cl of rawClusters) {
    let absorbed = false;
    for (const m of merged) {
      if (deltaE(cl.lab, m.lab) < 14) {
        const total = m.count + cl.count;
        m.lab = [
          (m.lab[0] * m.count + cl.lab[0] * cl.count) / total,
          (m.lab[1] * m.count + cl.lab[1] * cl.count) / total,
          (m.lab[2] * m.count + cl.lab[2] * cl.count) / total,
        ];
        m.count = total;
        absorbed = true;
        break;
      }
    }
    if (!absorbed) merged.push({ lab: cl.lab.slice(), count: cl.count });
  }

  merged.sort((a, b) => b.count - a.count);
  const totalFg = fgPoints.length || 1;

  // Map clusters to French fashion color names & deduplicate identical names
  const colors = [];
  for (const cl of merged) {
    const share = cl.count / totalFg;
    if (colors.length > 0 && share < 0.085) continue;
    if (colors.length >= 4) break;

    const rgb = labToRgb(...cl.lab);
    const hex = rgbToHex(...rgb);
    const match = matchFashionColor(cl.lab);

    const existing = colors.find((c) => c.name === match.name);
    if (existing) {
      existing.percentage += Math.round(share * 100);
    } else {
      colors.push({
        name: match.name,
        family: match.family,
        temp: match.temp,
        hex,
        percentage: Math.max(1, Math.round(share * 100)),
      });
    }
  }

  // Normalize percentages to sum to 100%
  const pctSum = colors.reduce((acc, c) => acc + c.percentage, 0) || 1;
  colors.forEach((c) => {
    c.percentage = Math.max(1, Math.round((c.percentage / pctSum) * 100));
  });

  // Luminance & saturation summary
  const avgL = sumL / totalFg;
  const avgChroma = sumChroma / totalFg;

  let tone = 'Moyen';
  if (avgL < 34) tone = 'Foncé';
  else if (avgL > 72 && avgChroma < 24) tone = 'Clair';
  else if (avgL > 65 && avgChroma >= 24 && avgChroma < 45) tone = 'Pastel';
  else if (avgChroma >= 45) tone = 'Vif';
  else if (avgChroma < 12) tone = 'Neutre';

  const primary = colors[0] || { name: 'Neutre', family: 'Neutre', temp: 'Neutre', hex: '#888888', percentage: 100 };
  const colorCountLabel =
    colors.length === 1 || (colors[0] && colors[0].percentage >= 82)
      ? 'Monochrome'
      : colors.length === 2
        ? 'Bicolore'
        : 'Multicolore';

  return {
    colors,
    primaryColor: primary.name,
    colorFamily: primary.family,
    temperature: primary.temp,
    tone,
    colorHarmony: colorCountLabel,
  };
}
