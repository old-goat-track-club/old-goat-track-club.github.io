# AGENTS.md

Static club website for the Old Goat Track Club, built with **Astro** and served
from `dist/` by GitHub Pages at `ogtc.net`. The custom domain is configured in
the repository's Pages settings; `public/CNAME` is included in the artifact but
does not itself configure the domain. There is no runtime server and no
browser-side Google Sheets fetching.

## Requirements

- Node.js `>=22.23.4` (see `.nvmrc` and `package.json` `engines`)
- npm

## Commands

- `npm ci` — install from the committed lockfile.
- `npm run dev` — Astro dev server on `http://localhost:8000` (`--host`).
- `npm run build` — build the static site to `dist/`.
- `npm run preview` — serve `dist/` on port 8000.
- `npm run check` — `astro check` (types + content validation).
- `npm run check:sheet` — fetch and validate the Google Sheet data; reports
  roster photo coverage.
- `npm run format` — Prettier write over the repo, including `.astro`.
- `npm run format:check` — Prettier check. CI runs this.
- `npm run format-watch` — Prettier watcher.

`docker compose up -d` runs `ogtc-dev` (Astro on :8000) and `ogtc-watch`
(formatter watcher). Starting Docker runs `npm run format`, so it can rewrite
files under you. Stop with `docker compose down`.

## Work tracking

Backlog and status live in GitHub Issues. Run `gh auth status` first.

- Backlog: `gh issue list --label backlog`
- Ideas: `gh issue list --label backlog --label idea`
- In progress: `gh issue list --label in-progress`
- Done: `gh issue list --state closed`

Labels: type `bug`, `feature`, `tech-debt`; state `backlog`, `in-progress`;
marker `idea`. Every open issue has exactly one state label. `idea` means not
approved and still sits in backlog; remove it when approved.

Start work by swapping `backlog` for `in-progress` and running
`gh issue develop N --checkout`. PRs use `Part of #N` or `Fixes #N`; close
manually with `--reason completed` when appropriate.

## Project structure

- `src/pages/*.astro` — clean URLs (`/`, `/about/`, `/roster/`, `/records/`,
  `/news/`, `/meet/`, `/contact/`, `/404.html`).
- `src/layouts/BaseLayout.astro` — shared document shell.
- `src/components/` — header, nav, footer, social links, SEO, roster card,
  records table, Instagram embed.
- `src/assets/` — imported images. Astro processes and hashes these.
- `public/` — copied verbatim: `CNAME`, `robots.txt`, `favicon.ico`, and the
  temporary legacy redirect stubs in `public/src/`.
- `src/styles/global.css` — global stylesheet imported by the layout.
- `src/content.config.ts` — roster and records content collections.
- `src/lib/sheets.ts` — sheet fetching, parsing, slug generation, validation.
- `src/lib/roster-photos.ts` — slug-based photo resolution and goat-head
  fallback.
- `scripts/check-sheet.ts` — data/photo coverage check.

Legacy `/src/*.html` URLs redirect to clean URLs via temporary meta-refresh
stubs in `public/src/`. Follow-up #58 removes those redirects after indexing.

## Content and data

Roster and records live in a public Google Sheet and are read **at build time**
using the gviz JSON endpoint with `headers=0`. The `headers=0` parameter is
required; without it gviz mis-handles the men's roster header.

- Roster tabs: `women_roster`, `men_roster`.
- Records tabs: `records-xc`, `records-road_trail`, `records-outdoor`,
  `records-indoor`.
- Sheet must remain “anyone with the link can view.”
- Last successful sheet responses are cached in `.cache/sheets/` (gitignored)
  for offline development.
- `npm run check:sheet` is the quick validation path.

Roster photos:

```text
src/assets/roster-photos/<team>/<first-last-slug>.<ext>
```

- Photo filename is derived from the athlete name, not the sheet.
- The sheet `FrontPhoto` column is ignored. Follow-up #60 removes it.
- Missing photos fall back to `goat-head.png`.
- Unused roster photos are deleted; keep copies elsewhere.

Do not reintroduce runtime sheet fetches. If the sheet is unavailable, the build
fails and the previous Pages deployment stays live.

## Images

- Import images from `src/assets/` and render with Astro `<Image>`/`<Picture>`.
- Astro/Sharp generates responsive WebP variants at build time.
- Do not commit `dist/`.
- The `image-optimizer` Compose profile is legacy; roster image selection/cropping
  will move to the Python site-tools workflow.
- Gallery image sizing will be revisited once the new photos land.

## Deployment

- `.github/workflows/ci.yaml` runs on PRs to `astro` and `main`: format check,
  sheet validation, `astro check`, build.
- `.github/workflows/deploy.yaml` runs on pushes to `main`, hourly on a schedule,
  and via `workflow_dispatch`.
- GitHub Pages source must be **GitHub Actions**, not “Deploy from a branch.”
- The `ogtc.net` custom domain is a Pages setting. `public/CNAME` is included in
  the artifact but does not restore the domain if the setting is cleared.
- The hourly schedule picks up sheet edits without any Google Apps Script.
  GitHub disables scheduled workflows after 60 days without repository activity;
  if that happens, run the deploy workflow manually.
- The `legacy-site` branch points at the last branch-published legacy commit.
  Switch Pages to that branch for an immediate rollback if the Actions cutover
  fails.

## Gotchas

- The repo root is not the published site; `dist/` is.
- Keep `headers=0` on the gviz URL.
- Keep asset paths relative to the new clean URLs; do not reintroduce `/src/...`
  asset paths.
- `.astro/`, `.cache/`, and `dist/` are gitignored.
- Prettier needs `prettier-plugin-astro` for `.astro` files.
- Node 22.23.4+ is required by Astro 7.
- `src/schedule.html` and `src/results.html` were removed at cutover.
