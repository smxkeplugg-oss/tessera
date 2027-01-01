// Tessera wallpaper generator. Pure canvas 2D, no DOM and no network needed.
// Same word + pattern + palette + density + variation always gives the same image.

const W = 1080;
const H = 2400;

const PATTERNS = [
  { id: 'topographic', name: 'Topographic' },
  { id: 'woven', name: 'Woven grid' },
  { id: 'mesh', name: 'Soft mesh' },
  { id: 'halftone', name: 'Halftone' },
  { id: 'ripple', name: 'Ripple' },
  { id: 'glyphs', name: 'Letter tiles' },
  { id: 'rings', name: 'Contour rings' },
  { id: 'lattice', name: 'Dot lattice' }
];

const PALETTES = [
  { id: 'dusk', name: 'Dusk', bg: '#12112a', light: false, colors: ['#1e1b4b', '#4f46e5', '#8b5cf6', '#ec4899', '#fbbf24'] },
  { id: 'citrus', name: 'Citrus', bg: '#fff3d6', light: true, colors: ['#f59e0b', '#fb923c', '#fb7185', '#84cc16', '#0f766e'] },
  { id: 'tide', name: 'Tide', bg: '#04212b', light: false, colors: ['#0e5a6b', '#0ea5b7', '#2dd4bf', '#99f6e4', '#fef3c7'] },
  { id: 'ember', name: 'Ember', bg: '#1c0a07', light: false, colors: ['#7f1d1d', '#dc2626', '#f97316', '#fbbf24', '#fde68a'] },
  { id: 'moss', name: 'Moss', bg: '#0f1f14', light: false, colors: ['#14532d', '#2f855a', '#65a30d', '#bef264', '#fef9c3'] },
  { id: 'iris', name: 'Iris', bg: '#1b1035', light: false, colors: ['#3b0764', '#7e22ce', '#c084fc', '#f472b6', '#67e8f9'] },
  { id: 'paper', name: 'Paper', bg: '#f4efe6', light: true, colors: ['#1f2937', '#b91c1c', '#d97706', '#0f766e', '#6b7280'] },
  { id: 'mist', name: 'Mist', bg: '#eef2f7', light: true, colors: ['#0ea5e9', '#6366f1', '#14b8a6', '#64748b', '#1e293b'] },
  { id: 'mono', name: 'Mono', bg: '#0b0b0c', light: false, colors: ['#1c1c1f', '#3f3f46', '#71717a', '#d4d4d8', '#fafafa'] }
];

function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizeWord(word) {
  return String(word == null ? '' : word)
    .normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .slice(0, 40);
}

function clampDensity(d) {
  const n = Math.round(Number(d));
  if (!Number.isFinite(n)) return 3;
  return Math.min(5, Math.max(1, n));
}

function clampVariation(v) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(999999, n);
}

function getPalette(id) {
  return PALETTES.find((p) => p.id === id) || PALETTES[0];
}

function getPattern(id) {
  return PATTERNS.find((p) => p.id === id) || PATTERNS[0];
}

function seedFor(word, pattern, palette, density, variation) {
  const base = [word, pattern, palette, density, variation].join('|');
  const a = hash(base).toString(36).padStart(7, '0');
  const b = hash(base + '~2').toString(36).padStart(7, '0');
  const c = hash(base + '~3').toString(36).padStart(7, '0');
  return (a + b + c).slice(0, 12);
}

// Fill in "auto" choices from the word, then derive the seed.
function resolveSpec(word, opts = {}) {
  const clean = normalizeWord(word) || 'tessera';
  const density = clampDensity(opts.density);
  const variation = clampVariation(opts.variation);
  let pattern = String(opts.pattern || 'auto');
  if (!PATTERNS.some((p) => p.id === pattern)) {
    pattern = PATTERNS[hash(clean + '::pattern') % PATTERNS.length].id;
  }
  let palette = String(opts.palette || 'auto');
  if (!PALETTES.some((p) => p.id === palette)) {
    palette = PALETTES[hash(clean + '::palette') % PALETTES.length].id;
  }
  const seed = seedFor(clean, pattern, palette, density, variation);
  return { word: clean, pattern, palette, density, variation, seed };
}

function rgba(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function makeRng(seedNumber) {
  const rnd = mulberry32(seedNumber);
  return {
    rnd,
    range: (a, b) => a + (b - a) * rnd(),
    int: (a, b) => Math.floor(a + (b - a + 1) * rnd()),
    pick: (arr) => arr[Math.floor(rnd() * arr.length)],
    chance: (p) => rnd() < p
  };
}


export { W, H, PATTERNS, PALETTES, hash, normalizeWord, clampDensity, clampVariation, getPalette, getPattern, seedFor, resolveSpec, rgba, makeRng };
