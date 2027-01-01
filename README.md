# Tessera

Type a word. Get a phone wallpaper. Tessera turns a word or short phrase into a seamless 1080 × 2400 PNG.

- Live site: https://tessera-458.pages.dev
- Public gallery: https://tessera-458.pages.dev/gallery.html
- API: https://tessera-api.smokemixlab.workers.dev

Free. No signup. No upload. The generator runs in the browser.

## What it does

- 8 pattern families: topographic, woven grid, soft mesh, halftone, ripple, letter tiles, contour rings, dot lattice.
- 9 palettes: dusk, citrus, tide, ember, moss, iris, paper, mist, mono.
- 5 density steps and a "New variation" button.
- The word drives the seed, the layout and the palette. The same word, pattern, palette, density and variation always give the same image.
- Share links carry `w` (word), `p` (pattern), `pa` (palette), `d` (density) and `v` (variation).
- Each seed is stored once in the public gallery, with a download counter.
- Core generation works offline after the page loads. Only the gallery save and the download counter call the API.

## Layout

- `public/` — the site. Static HTML, CSS and ES modules. No build step to serve it.
  - `index.html` — landing page and studio.
  - `gallery.html` — public gallery.
  - `core-gen.js` — palette and pattern lists, hashing, seed derivation.
  - `pa.js`, `pb.js` — the 8 pattern renderers.
  - `render.js` — the renderer entry point.
  - `generator.js` — module facade.
  - `app.js` — studio logic (state, pickers, download, share, gallery save).
  - `gallery.js` — gallery rendering.
  - `config.js` — API base URL.
  - `styles.css`, `gallery.css` — styles.
- `worker/` — the API. Cloudflare Worker `tessera-api` with a D1 database (binding `DB`, database `tessera-registry`).
  - `GET /api/health`
  - `GET /api/seeds?limit=24` — recent seeds and totals
  - `GET /api/seeds/:seed`
  - `POST /api/seeds` — register a seed (a seed is never stored twice)
  - `POST /api/seeds/:seed/download` — add one to the download counter
- `worker/wrangler.toml` — Worker config and the D1 binding.

## D1 schema

```sql
CREATE TABLE IF NOT EXISTS wallpapers (
  seed TEXT PRIMARY KEY,
  word TEXT NOT NULL,
  pattern TEXT NOT NULL,
  palette TEXT NOT NULL,
  density INTEGER NOT NULL,
  variation INTEGER NOT NULL,
  downloads INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
```

## Run the API locally

```sh
cd worker
npx wrangler dev
```

## Notes

- The site is served by Cloudflare Pages (Direct Upload, project `tessera`). The files in `public/` are the readable sources; the live site serves minified copies of the same modules.
- The gallery and the download counter use the Worker API. If the API is down, the studio still makes and downloads wallpapers.
- `SHARED_STATE.md` records what is live, what was checked, and what is next.
