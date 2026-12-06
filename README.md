# old-goat-track-club.github.io

Official website for the Old Goat Track Club, built with Astro and served as a
static site at [ogtc.net](https://ogtc.net).

## Requirements

- Node.js `>=22.23.4`
- npm

## Development

```sh
npm ci
npm run dev
```

The site runs at `http://localhost:8000`.

### Docker method

Docker is optional. If you use it:

```sh
docker compose up -d
```

- `ogtc-dev` runs the Astro dev server on port 8000.
- `ogtc-watch` auto-formats changed files. It can conflict with editor saves.

Stop the containers with:

```sh
docker compose down
```

## Commands

```sh
npm run dev          # Astro dev server on :8000
npm run build        # Build static output to dist/
npm run preview      # Serve dist/ on :8000
npm run check        # astro check
npm run check:sheet  # Validate sheet data and roster photo coverage
npm run format       # Prettier write
npm run format:check # Prettier check
npm run format-watch # Prettier watcher
```

## Content

Roster and records content is pulled from the public Google Sheet at build time.
The site does not fetch the sheet in the browser.

- Roster tabs: `women_roster`, `men_roster`
- Records tabs: `records-xc`, `records-road_trail`, `records-outdoor`,
  `records-indoor`
- The sheet must remain readable by anyone with the link.
- `npm run check:sheet` prints row counts and which athletes fall back to the
  goat-head photo.

Roster photos live at:

```text
src/assets/roster-photos/<team>/<first-last-slug>.<ext>
```

Missing or blank photos fall back to `goat-head.png`. The sheet's `FrontPhoto`
column is ignored and scheduled for removal.

## Deployment

Pushes to `main` deploy through GitHub Actions. The site is also rebuilt hourly
to pick up sheet changes, and can be rebuilt manually from the Actions tab.

GitHub Pages must use **GitHub Actions** as its source. The deployed artifact is
`dist/`, and `public/CNAME` is included in the artifact. The `ogtc.net` custom
domain is a repository Pages setting; `public/CNAME` does not restore it if the
setting is cleared.

GitHub disables scheduled workflows after 60 days without repository activity.
If the hourly rebuild stops, run the deploy workflow manually from the Actions
tab.

## Contribution flow

1. Create a branch.
2. Make changes.
3. Run `npm run format:check`, `npm run check:sheet`, `npm run check`, and
   `npm run build`.
4. Push and open a PR.
5. Get review.
