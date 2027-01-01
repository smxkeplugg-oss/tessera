# SHARED_STATE

## What is live

- Site: https://tessera-458.pages.dev (Cloudflare Pages, project `tessera`, Direct Upload, branch `main`)
- Gallery: https://tessera-458.pages.dev/gallery.html
- API: https://tessera-api.smokemixlab.workers.dev (Cloudflare Worker `tessera-api`, D1 `tessera-registry`, binding `DB`)
- Repo: https://github.com/smxkeplugg-oss/tessera
- Last verified commit: abcf2ee54f9d8c8f0a831fe033bc05e293d8200f (code and site at this commit are checked live; this file is updated in the commit right after it)
- Last verified on: 2027-01-01

## Live checks (2027-01-01)

- `GET /` and `GET /gallery.html`: HTTP 200.
- All 12 site files: HTTP 200 and byte-identical (md5) to the deployed build.
- Studio at 390 px wide: no sideways scroll (scrollW == clientW), no text under 17 px, no tap target under 48 px, canvas 1080 × 2400.
- Word, pattern (ripple), palette (moss), density 4 and New variation each changed the seed and the URL.
- Download PNG: real file `tessera-tide-pool-0urhrue17y8g.png`, PNG 1080 × 2400, 1,340,178 bytes, and the download counter went up by 1.
- Gallery: 10 cards rendered from the API, each card links back to the studio with the same seed; footer showed totals.
- API: `GET /api/seeds?limit=5` returned 200 with totals.

## Open bugs / limits

- None known on the live site.
- The deploy pipeline is manual: the live site is Direct Upload via MCP tools. The repo has no CI deploy.
- The live site serves minified modules; `public/` in the repo holds the readable sources with the same logic.
- The KV namespace `tessera-registry` exists in Cloudflare but is unused.

## NEXT UP

- Connect the Pages project to the GitHub repo for auto-deploy on push (Pages Direct Upload projects cannot switch to Git source in place; this needs a new Pages project).
- Optional: add a "Download PNG" button on gallery cards.
- Optional: cap or prune the gallery list beyond the newest 48 seeds (API already supports `limit` up to 60).
