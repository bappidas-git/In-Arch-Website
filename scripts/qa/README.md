# QA tools

Ten tools, a runner and a router for checking the site the way it runs in production: the built React app, the PHP lead API and the admin, all on one origin.

| Script | Checks |
|---|---|
| `final-check.js` | Runs everything below in order (unit tests and the frozen-files diff included) and prints one summary |
| `api-check.js` | The lead API by direct requests |
| `api-concurrency.js` | The lead store keeps every write when requests overlap (a parallel server) |
| `photo-contrast.js` | Text over the Home hero and the case-study covers meets AA on its lightest pixel |
| `public-check.js` | Every route × width: errors, failed requests, overflow, axe, text size, targets |
| `public-walk.js` | The public functional inventory: routes, deep links, filter, shell, the lead sheet from every CTA, states, SEO |
| `lead-flow.js` | A real enquiry through the form, the API and the admin |
| `admin-walk.js` | The admin, screen by screen |
| `perf-check.js` | Core Web Vitals and byte budgets |
| `parity.js` | Two builds render the same (pixels and computed styles) |

The scripts use the Playwright already installed in the session (`require('playwright')`). It is deliberately **not** a project dependency. If it cannot be resolved, the scripts say so and stop. Output goes to `qa-artifacts/`, which git ignores.

## Serve a build with the lead API

`scripts/dev-router.php` is a router for PHP's built-in server. It serves real files, hands `/api/*.php` to PHP, and falls back to `index.html` for every other path, mirroring `public/.htaccess`. It lives outside `public/`, so it is never deployed.

```bash
npm run build
```

```bash
php -S 127.0.0.1:8080 -t build scripts/dev-router.php
```

Open `http://127.0.0.1:8080`. The admin is at `/admin`. Leads are written to `build/api/data/leads.json`, which git ignores.

For hot reload instead, run `npm start` (port 3000): it answers `/api/leads.php` itself with `scripts/dev-leads-api.js` (storing in `dev-data/`, git-ignored), so the form and the admin work without PHP; `api-check.js --base http://127.0.0.1:3000` checks it against the same contract. To hot-reload against the real PHP endpoint, run `php -S 127.0.0.1:8080 -t public` next to it and put `REACT_APP_LEADS_API_URL=http://127.0.0.1:8080/api/leads.php` in a git-ignored `.env.development.local`. Never edit `.env`.

## `public-check.js`: the public site

```bash
node scripts/qa/public-check.js
```

| Option | Default |
|---|---|
| `--base` | `http://127.0.0.1:8080` |
| `--routes` | every public path in the `<Route>` table of `src/App.jsx`; `/portfolio/:slug` is tested with the first slug in `src/data/projects.js`, and the `*` catch-all as `/__qa-not-found` |
| `--widths` | `360,390,768,1024,1280,1440,1920` (the seven reference widths, each 900 px tall) |
| `--matrix full` | the device matrix of prompt 17 instead of the reference widths (below) |
| `--viewports` | matrix viewports by size, e.g. `390x844,844x390` (implies the matrix) |
| `--concurrency` | `1`; how many pages run at once (`4` is comfortable for the matrix) |
| `--focus` | off; also tab through each page (up to 150 stops) and fail on a focused control the visible dock covers |
| `--text-spacing` | off; apply the WCAG 1.4.12 overrides (line height 1.5, paragraph spacing 2 em, letter spacing 0.12 em, word spacing 0.16 em) before checking |
| `--no-screenshots` | off; skip the screenshots |

**The device matrix** (`--matrix full`) runs 16 viewports at their real heights: 320 × 568, 360 × 640, 360 × 800, 390 × 844, 412 × 915, 430 × 932, 640 × 360, 844 × 390, 768 × 1024, 820 × 1180, 1024 × 768 (phones, landscape phones and tablets with touch emulated: coarse pointer, no hover), 1280 × 720, 1280 × 800, 1440 × 900, 1920 × 1080 and 2560 × 1440 (with a classic 15 px scrollbar, as on Windows). Its routes are every public route plus `/portfolio?category=<the last category>` and the three case studies with one, two and three photographs (from `src/data/projects.js`); `/__lab` and `/industries` are left out (in production they render the 404 and the portfolio). Reduced motion is repeated at 390 × 844 and 1440 × 900. A full-page screenshot and a first-screen one (`-fold.png`) per route × viewport go to `qa-artifacts/responsive/`.

For each run, the script loads the page, waits for network idle, fonts and the route's own content (lazy routes), then scrolls to the very bottom (re-measured until the scroll really is the last one) and back so lazy content mounts and every reveal has played. A run fails on any of these:

- any `console.error` or uncaught page error;
- any same-origin request that returns 400 or higher, or fails;
- horizontal overflow of the document (`scrollWidth > clientWidth + 1`);
- any element that extends past the viewport's left or right edge and is not contained by a scroller or a clipping box of its own. The public document clips overflow at `<html>` and `<main>`, so `scrollWidth` alone cannot see it;
- any serious or critical axe-core violation (tags `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`);
- visible text smaller than 12 px;
- a control's label that leaves the control, runs within 4 px of the control's own glyph, or overflows its label box (visually hidden parts of a name are skipped);
- with touch (≤ 768 px in the default run; phones, landscape phones and tablets in the matrix): any visible link, button or field inside `.ia` under 44 × 44 CSS px (fields: 44 px tall; links in running text are exempt, as WCAG allows), or two targets of the same layer less than 8 px apart — unless both measure at least 48 px across the gap (full-width rows, large buttons), whose 44 px cores are then 8 px apart even edge to edge. Controls the Design Lab shows in a forced press state (`data-force-active`) are skipped;
- at the end of the page, readable text under the visible dock.

The 390 and 1440 runs are repeated with `prefers-reduced-motion: reduce`. Full-page screenshots go to `qa-artifacts/public/` (`qa-artifacts/responsive/` for the matrix). The exit code is non-zero on any failure.

`npm run qa:public` runs the script with its defaults.

## `parity.js`: two builds render the same

The admin suite was the proof that the admin stayed frozen while the public site was rebuilt. Since the admin was redesigned on IN-ARCH (30 November 2026), compare it against a build of that commit or later: a build from before it differs on every screen by design, and `admin-walk.js` proves the behaviour did not change.

```bash
node scripts/qa/parity.js --a http://127.0.0.1:8081 --b http://127.0.0.1:8080 --suite admin
```

| Option | Meaning |
|---|---|
| `--a` | reference server (the baseline) |
| `--b` | candidate server (this branch) |
| `--suite` | `admin` or `public` |
| `--mask "<sel>,…"` | regions left out of the pixel and digest comparison |
| `--widths` | default `390,768,1440` |
| `--routes` | public suite only; default every public route |
| `--tolerance` | per-channel pixel tolerance in levels of 255; default `2`, and `0` makes the comparison exact |
| `--no-default-mask` | drop the calibrated default mask (the public suite masks `.glow`) |
| `--save` | keep every capture, not only the ones that differ |

Both servers get exactly the same treatment:

- **Time is frozen.** The browser clock is installed at `2026-01-15T10:30:00+05:30` and then paused. Every wait advances fake time by the same amount, so GSAP, React timers and MUI transitions land on identical frames. GSAP reads `Date.now`, so a clock that never moved would stop every reveal.
- **Network waits are tracked by the script.** It tracks in-flight requests itself, because `waitForLoadState('networkidle')` returns immediately after the first idle. On admin data pages it also waits until a seeded lead is on screen.
- **Chromium rasterises on the CPU,** with its compositor's timing shortcuts off.
- **Known raster noise is absorbed.** Even with CPU rasterisation, Skia repaints some composited layers differently from one run to the next, even comparing the baseline with itself:
  - The legacy pages' translucent radial-gradient glows (`.glow`, on a parallax layer) dither by up to ±7 levels. The public suite masks `.glow` by default; its layout and computed styles still go through the digest.
  - Tile seams across a fractionally translated photograph vary by ±1–2 levels. A pixel counts as differing only when a channel moves by more than `--tolerance`, which defaults to 2. Smaller changes are still counted and reported.
  - On very tall admin captures (the Guidelines tabs at 390 px, ~9,000 px high) the edge of a forest code block at a fractional position was once rounded to a neighbouring pixel row in one of two identical builds' captures — a one-row flip, high-contrast against paper — with an identical digest. The code blocks' line heights are whole pixels to make this rarer; if a single row of a code block's edge differs and the digest does not, re-run before trusting it.

  The computed-style digest stays exact, so a real colour change of any size is still caught.
- **Third-party fonts and icons are blocked.** Requests to `fonts.googleapis.com`, `fonts.gstatic.com` and the Iconify API (`api.iconify.design`, and `api.simplesvg.com` / `api.unisvg.com`, which Iconify falls back to) are blocked. Only builds from before the admin's redesign on IN-ARCH make such requests (its Archivo fonts and Iconify icons); since then both surfaces use the self-hosted IN-ARCH faces and the admin draws its own inline icons, so both **are** covered by the comparison. On an older build, web fonts and admin icons are not; the manual pass covers them there.
- **The lead store is reset.** It is reset to the same three seeded leads (`qa-parity-0001`…`0003`, fixed timestamps) through `/api/leads.php`, using the admin key from `.env`. This **deletes every lead in the store**, so the script only accepts `127.0.0.1` / `localhost` servers.

What each suite captures:

- **admin** (390, 768, 1440): login, dashboard, leads list, leads list with the "Interested In" menu open, a lead's detail, the delete-confirm dialog (always cancelled), the Guidelines password gate, each of the four Guidelines tabs, and the mobile menu at 390. The admin credentials are read from `.env` at run time, and the Guidelines password from `src/admin/pages/Guideline.jsx`. Neither is ever printed.
- **public**: every public route at the same widths, scrolled to the bottom and back so every reveal has played.

Each capture is compared in two ways:

1. The two full-page PNGs, pixel by pixel, using `sharp`. When they differ, `-a`, `-b` and `-diff` images are written to `qa-artifacts/parity/<suite>/`. Masked regions are left out of this comparison. A masked region is the union of the element's boxes in both captures, padded by 4 px so a transformed layer's anti-aliased edge is covered; it is shown pale blue in the diff image. Masked elements stay in the digest.
2. A digest of every element under `#root` and in body-level portals (MUI menus and dialogs). The exceptions are the two boot splashes of `public/index.html`: `#ia-initial-loader` (the IN-ARCH splash, on every surface since prompt 15) and `#initial-loader` (the previous client's, present only in builds before prompt 15). Each is skipped while it is `display: none`, as it is at every capture once the page has loaded, so a pre-15 reference and a later candidate digest the same elements; either is digested like everything else if it ever renders. It records the tag, class list, bounding box and these computed styles: `font-family`, `font-size`, `font-weight`, `line-height`, `color`, `background-color`, `border`, `padding`, `margin`, `display`, `position`. The first twenty differences are printed.

The script also fails if the two builds request a different number of `/fonts/*.woff2` files for a capture (a face newly loaded, or lost). Until the admin was redesigned on IN-ARCH (30 November 2026) it failed on any font request from the candidate, because the faces had to stay inert on the frozen admin; both surfaces use them now. The exit code is non-zero if any unmasked pixel or digest entry differs.

### Build the reference

Serve the baseline commit on port 8081 from a separate worktree:

```bash
git worktree add ../inarch-baseline cc2fc52d90987adcf62a5c286c4eb87d155fc3f3
```

```bash
(cd ../inarch-baseline && npm ci && npm run build && php -S 127.0.0.1:8081 -t build ../In-Arch-Website/scripts/dev-router.php)
```

Adjust the relative path to wherever the main checkout lives. The baseline predates `scripts/dev-router.php`, so the router is taken from this checkout. Serve this branch's build on 8080 as shown above, then run both suites:

```bash
node scripts/qa/parity.js --a http://127.0.0.1:8081 --b http://127.0.0.1:8080 --suite admin
```

```bash
node scripts/qa/parity.js --a http://127.0.0.1:8081 --b http://127.0.0.1:8080 --suite public
```

**Calibrate first.** Run the baseline against itself (`--a` and `--b` both on 8081). Any difference there means the harness is not deterministic. Fix the harness before trusting a red result.

When you are done, remove the worktree:

```bash
git worktree remove ../inarch-baseline
```

## `lead-flow.js`: form → API → admin

```bash
node scripts/qa/lead-flow.js
```

| Option | Default |
|---|---|
| `--base` | `http://127.0.0.1:8080` |
| `--width` | `390` (the bottom sheet); `1440` drives the side panel |
| `--keep` | off: the test leads are deleted at the end |

Run it against the production build served by PHP (above). Each run uses two fresh random mobile numbers. It opens the enquiry sheet from the dock, checks focus, Escape and the scroll lock, submits empty (three errors, focus on "Your name"), then fills every field and checks the intercepted `?action=create` request: the 21 frozen lead keys plus only the four additive ones, `status`, `notes`, `activity`, the empty `organization` and `state`, the service label, `source` and the composed message. It then checks the success state; the duplicate notice on `/contact` for the same number, with its WhatsApp brief and the values intact; a forced network failure and a working "Try again"; and, in the admin (credentials read from `.env`, never printed), the listed lead, its detail page and the "Interested In" option. The test leads are deleted through the API with `REACT_APP_LEADS_ADMIN_KEY`, also when a step fails. Exit code 1 on any failed check; failure screenshots go to `qa-artifacts/lead-flow/`.

`npm run qa:leads` runs it with its defaults.

## `perf-check.js`: Core Web Vitals and byte budgets (prompt 18)

```bash
node scripts/qa/perf-check.js
```

| Option | Default |
|---|---|
| `--base` | `http://127.0.0.1:8080` |
| `--routes` | `/`, `/about`, `/expertise`, `/interior-design`, `/portfolio`, the first case study, `/contact` |
| `--runs` | `3` cold loads per route; the table shows medians |
| `--dpr` | `3` (a 390 × 844 phone) |
| `--no-gzip` | off: measure PHP's uncompressed responses directly (see below) |
| `--no-throttle` | off: no network or CPU throttling |
| `--no-interactions` | off: skip the four timed interactions |
| `--lighthouse` | off: also run the `lighthouse` CLI's mobile preset, if it is installed (it is not a project dependency) |

Each run is a fresh browser context (cold cache) at 390 × 844 with touch, throttled through a CDP session to Chrome DevTools' "Fast 4G" (165 ms round trip, 8.1 / 1.35 Mbit/s) and 4× CPU. It reports LCP and its element, the first-screen photograph's render time (`elementtiming="priority-image"`, set by `Picture` on a priority image), CLS over a full scroll (web-vitals' session windows), TBT (long tasks between First Contentful Paint and the end of the load), the gzip size of the main bundle, of the largest other chunk and of all CSS the first render requested, the fonts (files, bytes, which were preloaded), the largest first-screen image and any third-party request; then it times the interactions — the index overlay and the lead sheet from the dock on every route, an accordion on `/expertise` and `/interior-design`, a filter chip on `/portfolio` — as the longest Event Timing entry of each (its INP contribution). Exit code 1 when a median is over budget; the budgets are prompt 18's table, at the top of the script. Results also go to `qa-artifacts/perf/perf-check.json`.

**Compression.** PHP's built-in server sends files uncompressed; the Apache host gzips text (`public/.htaccess`). By default the script puts a small gzip front between the browser and the PHP server — every request is forwarded unchanged and text responses are gzipped as mod_deflate would — so transfer times match production. `--no-gzip` measures the PHP server directly. Byte budgets are gzip sizes of the served files either way.

`npm run qa:perf` runs it with its defaults.

## `api-check.js`: the lead API

```bash
node scripts/qa/api-check.js
```

`--base` as above (local servers only: it writes to the store) — the PHP-served build, or `http://127.0.0.1:3000` for the development lead API that `npm start` answers with. Direct requests, no browser: `health` answers; `list` is 401 without the admin key and with a wrong one; `create` stores a lead carrying the 21 frozen keys and keeps two extra keys intact; a repeated mobile and a repeated `lead_id` are answered `{ duplicate: true }` and store nothing; `update` and `delete` are refused without the key and work with it; `update` of an unknown lead is 404. The key is read from `.env` and never printed; the test lead (`qa-api-…`) is deleted at the end, also when a check fails.

## `api-concurrency.js`: the lead store under parallel writes (audit, 30 November 2026)

```bash
PHP_CLI_SERVER_WORKERS=8 php -S 127.0.0.1:8090 -t build scripts/dev-router.php
```

```bash
node scripts/qa/api-concurrency.js --base http://127.0.0.1:8090 --rounds 5
```

PHP's development server runs one request at a time unless `PHP_CLI_SERVER_WORKERS` is set, which hides any race; Apache and PHP-FPM run requests in parallel, as the eight workers do here. Each round creates 20 leads at once (all 20 must be stored), changes all 20 statuses at once (the admin's bulk status change; all must hold), creates 10 more while 10 updates run (none of the 30 may be lost) and deletes them in two simultaneous batches. Leads carry the `qa-conc-` prefix and are always deleted; the key is read from `.env`, never printed; local servers only. Against the pre-audit `leads.php` it fails (2–4 of 20 creates stored); against the current one every check passes.

## `photo-contrast.js`: text over photographs (audit, 30 November 2026)

```bash
node scripts/qa/photo-contrast.js [--routes /,/portfolio/<slug>] [--viewports 390x844,1440x900]
```

For the first section of each route (the Home hero, a case-study cover) and the masthead above it, the text is made transparent, the page captured under reduced motion, and the lightest pixel behind each text box compared with the text's colour: 4.5 : 1 for normal text, 3 : 1 for large (≥ 24 px, or ≥ 18.66 px bold); `aria-hidden` decoration is exempt. Defaults: `/` and the first case study at the ten audit widths (320 × 568 to 2560 × 1440). Run it whenever a hero photograph, its crop or its veil changes.

## `public-walk.js`: the public functional inventory

```bash
node scripts/qa/public-walk.js
```

`--base` as above. Walks the rows of the functional inventory in `prompts/00_INDEX.md` that concern the public site: every route on a direct load, a refresh and a client-side navigation (title, description, robots, canonical and schema ids must match); `/industries`; the `#e01`–`#e07`, `#services`, `#process`, `#faq`, `#enquiry`, `#find-us` and `#principal` deep links and a malformed hash; every `?category=` value, an empty one and nonsense; the skip link, masthead, page curtain (none on back / forward or under reduced motion), rapid clicks, route announcement and focus, the dock's tone, step-down and hiding (footer, overlay, a focused field), the index overlay (focus trap, Escape, Close, scroll lock, closing on navigation and at 1024 px) and the footer; the lead sheet from every CTA family with its `source`, service and context, Escape / close / backdrop, focus back on the dock's Menu button when the sheet opened from the index overlay closes, the draft, the honeypot, the contact links and the map facade; the 404, an unknown project, a failed and a slow route chunk, the splash and the no-JavaScript message; the static SEO fallback, sitemap, robots and manifest; and that no chunk carrying the admin's legacy styling is requested on a public page. Enquiries are never stored: the create request is intercepted and answered `{ success: true }`.

## `admin-walk.js`: the admin, screen by screen

```bash
node scripts/qa/admin-walk.js
```

`--base` as above. Seeds `qa-walk-…` leads through the API (deleted at the end, also on failure), then checks the login and redirect rules, session persistence and logout; the dashboard's stats, trend, breakdown, recent table, refresh and export; the leads list's search, every filter (the seven service titles and "Something else", the sources the site produces, status, dates), sorting, pagination, selection, bulk status and bulk delete, inline status, CSV export and re-import and single delete; the lead detail page (fields, note, status, timeline, delete, not found) at 1440 and 390; the Guidelines gate and its four tabs; a status change reaching a second tab; and the 15-second poll picking up a new enquiry. Credentials are read from `.env` and `Guideline.jsx` at run time and never printed.

## `final-check.js`: everything, in order

```bash
node scripts/qa/final-check.js
```

| Option | Meaning |
|---|---|
| `--base` | the server under test (default `http://127.0.0.1:8080`) |
| `--parity-ref` | a reference server (a build to compare against, e.g. the admin redesign's commit): adds `parity.js --suite admin` |
| `--matrix` | run `public-check.js` on the device matrix instead of the seven widths |
| `--skip` | comma-separated step names: `tests, frozen, api, public, walk, leads-390, leads-1440, admin, perf, parity` |

`npm run qa:final` runs it with its defaults.

## Unit tests

```bash
npm test -- --watchAll=false
```

`src/styles/inarch/__tests__/tokens.test.js` checks every design token against the contract. It also checks that no selector in `src/styles/inarch/` can match outside `.ia`.
