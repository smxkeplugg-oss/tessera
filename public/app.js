import {
  PATTERNS,
  PALETTES,
  renderWallpaper,
  resolveSpec,
  normalizeWord,
  clampDensity,
  clampVariation
} from '/generator.js';
import { API_BASE } from '/config.js';

const $ = (id) => document.getElementById(id);

const canvas = $('preview');
const wordInput = $('word');
const patternWrap = $('pattern-chips');
const paletteWrap = $('palette-chips');
const densityInput = $('density');
const densityOut = $('density-out');
const seedEl = $('seed-value');
const statusEl = $('status');
const variationBtn = $('variation');
const downloadBtn = $('download');
const shareBtn = $('share');

const state = {
  word: 'aurora',
  pattern: 'auto',
  palette: 'auto',
  density: 3,
  variation: 0
};

let current = null; // resolved spec of the last render
let syncTimer = 0;
let statusTimer = 0;
let lastSync = 'idle'; // idle | saving | saved | exists | offline

/* ---------- read state from the URL (share links) ---------- */
(function readUrl() {
  const q = new URLSearchParams(location.search);
  if (q.has('w')) state.word = normalizeWord(q.get('w')) || 'aurora';
  if (q.has('p')) state.pattern = q.get('p');
  if (q.has('pa')) state.palette = q.get('pa');
  if (q.has('d')) state.density = clampDensity(q.get('d'));
  if (q.has('v')) state.variation = clampVariation(q.get('v'));
  if (!PATTERNS.some((p) => p.id === state.pattern)) state.pattern = 'auto';
  if (!PALETTES.some((p) => p.id === state.palette)) state.palette = 'auto';
})();

/* ---------- build the pickers ---------- */
function buildPatternChips() {
  const items = [{ id: 'auto', name: 'Auto' }, ...PATTERNS];
  patternWrap.innerHTML = '';
  for (const item of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.id = item.id;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', state.pattern === item.id ? 'true' : 'false');
    b.tabIndex = state.pattern === item.id ? 0 : -1;
    b.textContent = item.name;
    b.addEventListener('click', () => {
      state.pattern = item.id;
      updateChips();
      render('Pattern: ' + item.name + '.');
    });
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const btns = [...patternWrap.querySelectorAll('.chip')];
      const i = btns.indexOf(b);
      const next = btns[(i + (e.key === 'ArrowRight' ? 1 : btns.length - 1)) % btns.length];
      next.focus();
      next.click();
    });
    patternWrap.appendChild(b);
  }
}

function buildPaletteChips() {
  const items = [{ id: 'auto', name: 'Auto', colors: ['#fbbf24', '#ec4899', '#8b5cf6', '#2dd4bf'] }, ...PALETTES];
  paletteWrap.innerHTML = '';
  for (const item of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch';
    b.dataset.id = item.id;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', state.palette === item.id ? 'true' : 'false');
    b.tabIndex = state.palette === item.id ? 0 : -1;
    const sw = document.createElement('i');
    sw.style.background = 'linear-gradient(135deg,' + item.colors.join(',') + ')';
    const label = document.createElement('span');
    label.textContent = item.name;
    b.append(sw, label);
    b.addEventListener('click', () => {
      state.palette = item.id;
      updateChips();
      render('Palette: ' + item.name + '.');
    });
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const btns = [...paletteWrap.querySelectorAll('.swatch')];
      const i = btns.indexOf(b);
      const next = btns[(i + (e.key === 'ArrowRight' ? 1 : btns.length - 1)) % btns.length];
      next.focus();
      next.click();
    });
    paletteWrap.appendChild(b);
  }
}

function updateChips() {
  for (const b of patternWrap.querySelectorAll('.chip')) {
    const on = b.dataset.id === state.pattern;
    b.setAttribute('aria-checked', on ? 'true' : 'false');
    b.tabIndex = on ? 0 : -1;
  }
  for (const b of paletteWrap.querySelectorAll('.swatch')) {
    const on = b.dataset.id === state.palette;
    b.setAttribute('aria-checked', on ? 'true' : 'false');
    b.tabIndex = on ? 0 : -1;
  }
}

/* ---------- status ---------- */
function setStatus(text, tone = '') {
  clearTimeout(statusTimer);
  statusEl.textContent = text;
  statusEl.className = 'status' + (tone ? ' ' + tone : '');
}

function syncMessage() {
  if (lastSync === 'saved') return 'Saved to the public gallery.';
  if (lastSync === 'exists') return 'Already in the gallery. Same seed, same wallpaper.';
  if (lastSync === 'offline') return 'Gallery is offline right now. The wallpaper still works.';
  return '';
}

/* ---------- URL + registry ---------- */
function writeUrl(spec) {
  const q = new URLSearchParams();
  q.set('w', spec.word);
  q.set('p', spec.pattern);
  q.set('pa', spec.palette);
  q.set('d', String(spec.density));
  if (spec.variation) q.set('v', String(spec.variation));
  history.replaceState(null, '', location.pathname + '?' + q.toString());
}

function scheduleSync(spec, delay = 450) {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => syncSeed(spec), delay);
}

async function syncSeed(spec) {
  if (lastSync === 'saving') {
    scheduleSync(spec, 600);
    return;
  }
  lastSync = 'saving';
  try {
    const res = await fetch(API_BASE + '/api/seeds', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        seed: spec.seed,
        word: spec.word,
        pattern: spec.pattern,
        palette: spec.palette,
        density: spec.density,
        variation: spec.variation
      })
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    lastSync = data.created ? 'saved' : 'exists';
  } catch (err) {
    lastSync = 'offline';
  }
  if (current && current.seed === spec.seed) {
    const msg = syncMessage();
    if (msg && !statusEl.dataset.pinned) setStatus(msg, lastSync === 'offline' ? 'warn' : 'ok');
  }
}

/* ---------- render ---------- */
function render(note) {
  const speculative = resolveSpec(state.word, state);
  const resolved = renderWallpaper(canvas, speculative, 1);
  current = resolved;

  wordInput.value = state.word;
  densityInput.value = String(state.density);
  densityOut.textContent = String(state.density);
  seedEl.textContent = resolved.seed;
  canvas.setAttribute(
    'aria-label',
    'Wallpaper for "' + resolved.word + '": ' + resolved.pattern + ' pattern, ' + resolved.palette + ' palette'
  );
  writeUrl(resolved);

  const base = note ? note + ' ' : '';
  setStatus(base + 'Seed ' + resolved.seed + '.');
  scheduleSync(resolved, 450);
  return resolved;
}

/* ---------- actions ---------- */
variationBtn.addEventListener('click', () => {
  state.variation = clampVariation(state.variation + 1);
  render('New variation.');
});

downloadBtn.addEventListener('click', () => {
  if (!current) return;
  downloadBtn.disabled = true;
  setStatus('Making the PNG…');
  canvas.toBlob(async (blob) => {
    if (!blob) {
      downloadBtn.disabled = false;
      setStatus('Could not make the PNG. Try again.', 'warn');
      return;
    }
    const slug = current.word.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'wallpaper';
    const name = 'tessera-' + slug + '-' + current.seed + '.png';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    downloadBtn.disabled = false;

    const info = name + ' · ' + canvas.width + ' × ' + canvas.height + ' · ' + Math.max(1, Math.round(blob.size / 1024)) + ' KB';
    try {
      if (lastSync === 'idle' || lastSync === 'offline') await syncSeed(current);
      const res = await fetch(API_BASE + '/api/seeds/' + encodeURIComponent(current.seed) + '/download', { method: 'POST' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      setStatus('Downloaded ' + info + '. Download count: ' + data.downloads + '.', 'ok');
    } catch (err) {
      setStatus('Downloaded ' + info + '.', 'ok');
    }
  }, 'image/png');
});

shareBtn.addEventListener('click', async () => {
  const link = location.href;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(link);
    } else {
      const ta = document.createElement('textarea');
      ta.value = link;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setStatus('Share link copied. It opens this exact wallpaper.', 'ok');
  } catch (err) {
    setStatus('Could not copy. The address bar holds the share link.', 'warn');
  }
});

let wordTimer = 0;
wordInput.addEventListener('input', () => {
  const next = normalizeWord(wordInput.value);
  clearTimeout(wordTimer);
  wordTimer = setTimeout(() => {
    state.word = next || 'tessera';
    state.variation = 0;
    render(next ? '' : 'No word yet, showing "tessera".');
  }, 160);
});
wordInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    wordInput.blur();
    variationBtn.click();
  }
});

densityInput.addEventListener('input', () => {
  state.density = clampDensity(densityInput.value);
  densityOut.textContent = String(state.density);
  render('Density ' + state.density + '.');
});

/* ---------- start ---------- */
buildPatternChips();
buildPaletteChips();
updateChips();
render();
