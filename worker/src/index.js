// Tessera API. Runs as a Cloudflare Worker with a D1 database (binding DB).
// Routes:
//   GET  /api/health
//   GET  /api/seeds?limit=24           recent wallpapers + totals
//   GET  /api/seeds/:seed              one wallpaper
//   POST /api/seeds                    register a seed (never stored twice)
//   POST /api/seeds/:seed/download     add one to the download counter

const SEED_RE = /^[a-z0-9]{4,16}$/;
const ID_RE = /^[a-z0-9-]{1,24}$/;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Max-Age': '86400'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS,
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }
  });
}

function cleanSeed(body) {
  if (!body || typeof body !== 'object') return null;
  const seed = String(body.seed || '').toLowerCase();
  const word = String(body.word || '').trim().toLowerCase().slice(0, 40);
  const pattern = String(body.pattern || '');
  const palette = String(body.palette || '');
  const density = Math.round(Number(body.density));
  const variation = Math.floor(Number(body.variation));
  if (!SEED_RE.test(seed)) return null;
  if (!word) return null;
  if (!ID_RE.test(pattern) || !ID_RE.test(palette)) return null;
  if (!Number.isFinite(density) || density < 1 || density > 5) return null;
  if (!Number.isFinite(variation) || variation < 0 || variation > 999999) return null;
  return { seed, word, pattern, palette, density, variation };
}

function mapRow(r) {
  return {
    seed: r.seed,
    word: r.word,
    pattern: r.pattern,
    palette: r.palette,
    density: r.density,
    variation: r.variation,
    downloads: r.downloads,
    createdAt: r.created_at
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    try {
      if (path === '/api/health' && request.method === 'GET') {
        return json({ ok: true, service: 'tessera-api' });
      }

      if (path === '/api/seeds' && request.method === 'GET') {
        const raw = parseInt(url.searchParams.get('limit') || '24', 10);
        const limit = Math.min(60, Math.max(1, Number.isFinite(raw) ? raw : 24));
        const { results } = await env.DB
          .prepare('SELECT * FROM wallpapers ORDER BY created_at DESC, rowid DESC LIMIT ?')
          .bind(limit)
          .all();
        const totals = await env.DB
          .prepare('SELECT COUNT(*) AS seeds, COALESCE(SUM(downloads), 0) AS downloads FROM wallpapers')
          .first();
        return json({
          seeds: (results || []).map(mapRow),
          totalSeeds: totals ? totals.seeds : 0,
          totalDownloads: totals ? totals.downloads : 0
        });
      }

      if (path === '/api/seeds' && request.method === 'POST') {
        let body = null;
        try { body = await request.json(); } catch (e) { body = null; }
        const clean = cleanSeed(body);
        if (!clean) return json({ error: 'invalid seed payload' }, 400);

        // Never store one seed twice: the primary key is seed, and an existing
        // row is returned as-is instead of being written again.
        const existing = await env.DB
          .prepare('SELECT * FROM wallpapers WHERE seed = ?')
          .bind(clean.seed)
          .first();
        if (existing) {
          return json({ created: false, downloads: existing.downloads, record: mapRow(existing) });
        }

        const createdAt = new Date().toISOString();
        const res = await env.DB
          .prepare('INSERT OR IGNORE INTO wallpapers (seed, word, pattern, palette, density, variation, downloads, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)')
          .bind(clean.seed, clean.word, clean.pattern, clean.palette, clean.density, clean.variation, createdAt)
          .run();
        const row = await env.DB
          .prepare('SELECT * FROM wallpapers WHERE seed = ?')
          .bind(clean.seed)
          .first();
        if (!row) return json({ error: 'could not store seed' }, 500);
        return json({ created: res.meta && res.meta.changes > 0, downloads: row.downloads, record: mapRow(row) }, 201);
      }

      const parts = path.split('/').filter(Boolean);
      if (parts.length >= 3 && parts[0] === 'api' && parts[1] === 'seeds') {
        const seed = parts[2].toLowerCase();
        if (!SEED_RE.test(seed)) return json({ error: 'invalid seed' }, 400);

        if (parts.length === 3 && request.method === 'GET') {
          const row = await env.DB.prepare('SELECT * FROM wallpapers WHERE seed = ?').bind(seed).first();
          if (!row) return json({ error: 'seed not found' }, 404);
          return json(mapRow(row));
        }

        if (parts.length === 4 && parts[3] === 'download' && request.method === 'POST') {
          const res = await env.DB
            .prepare('UPDATE wallpapers SET downloads = downloads + 1 WHERE seed = ?')
            .bind(seed)
            .run();
          if (!res.meta || res.meta.changes === 0) return json({ error: 'seed not found' }, 404);
          const row = await env.DB.prepare('SELECT downloads FROM wallpapers WHERE seed = ?').bind(seed).first();
          return json({ seed, downloads: row ? row.downloads : 0 });
        }
      }

      return json({ error: 'not found' }, 404);
    } catch (err) {
      return json({ error: 'server error', detail: String((err && err.message) || err) }, 500);
    }
  }
};
