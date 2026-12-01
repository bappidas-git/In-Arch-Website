# IN-ARCH — In-Arch Architects & Interior Designer

The public website of **In-Arch Architects & Interior Designer**, Boring Road, Patna, Bihar — the practice of Principal Architect Ar. Mohammad Hassanuddin. Six pages and seven case studies present the studio, its seven services, its interior work and its portfolio, and take enquiries through one lead form. Enquiries are stored by a small PHP endpoint and worked in an admin panel at `/admin`.

Built and maintained by **Assam Digital**.

## Stack

- **React 18** on Create React App (`react-scripts` 5, plain JavaScript). Imports are relative (CRA does not honour the `paths` in `jsconfig.json`).
- **React Router 7** in `BrowserRouter` mode. Home is eager; every other route is a lazy chunk behind an error boundary and a loading state.
- **CSS Modules** plus the IN-ARCH design system in `src/styles/inarch/` (`--ia-*` tokens, scoped to elements inside `.ia`).
- **GSAP 3.15** with ScrollTrigger and SplitText (`@gsap/react`), driven through `src/motion/`. Under `prefers-reduced-motion: reduce` nothing moves.
- **Self-hosted fonts:** Fraunces (display) and Manrope (text), three WOFF2 files in `public/fonts/` with their SIL OFL licences.
- **PHP** lead store: `public/api/leads.php` (any PHP 7.4+).
- **Admin panel:** built on the same IN-ARCH design system as the public site (redesigned 30 November 2026): the `--ia-*` tokens, Fraunces and Manrope, the component kit and its line icons, with Material UI 5 + Emotion — themed in IN-ARCH (`src/theme/muiTheme.js`) — for its tables, selects, menus, dialogs and snackbars. It is a separate *surface*: its stylesheet (`src/admin/styles/admin.css`) and MUI load only on `/admin` URLs (`src/surfaces/AdminSurface.jsx`). It requests no third-party font or icon.
- **Hosting:** Apache. `public/.htaccess` carries the SPA rewrite (with the `/api/` exclusion), caching and compression.

## Run it

Install exactly what the lockfile pins:

```bash
npm ci
```

### The production build, with the API and the admin (recommended)

```bash
npm run build
```

```bash
php -S 127.0.0.1:8080 -t build scripts/dev-router.php
```

Open <http://127.0.0.1:8080>. The site, `/api/leads.php` and `/admin` share one origin, as in production. `scripts/dev-router.php` serves real files, hands `/api/*.php` to PHP and falls back to `index.html` for every other path, mirroring `public/.htaccess`. Leads are written to `build/api/data/leads.json` (git-ignored). `npm run build` empties `build/`, so a rebuild starts with an empty store.

### Hot reload

```bash
npm start
```

The development server on port 3000 answers `/api/leads.php` itself, so the enquiry form and the admin work with no PHP installed: `src/setupProxy.js` mounts `scripts/dev-leads-api.js`, which takes the same requests and gives the same answers as `leads.php` (`scripts/qa/api-check.js` passes against both). Development leads go to `dev-data/leads.json` (git-ignored, and outside `public/`, so a build never copies them). Before this, `npm start` served `leads.php` as a plain file: the admin showed "Couldn't load the enquiries. Unexpected token '<', "<?php /* ="... is not valid JSON" and every enquiry failed ("Your enquiry has not been sent"). An `npm start` that was already running needs a restart to pick this up.

To work against the real PHP endpoint instead, start it from `public/`:

```bash
php -S 127.0.0.1:8080 -t public
```

and create a git-ignored `.env.development.local` containing one line — never edit the committed `.env`:

```
REACT_APP_LEADS_API_URL=http://127.0.0.1:8080/api/leads.php
```

then restart `npm start`. `leads.php` sends permissive CORS headers, so the cross-origin call works. Those leads go to `public/api/data/leads.json` (git-ignored): delete that folder before building for upload, or `npm run build` copies it into `build/`.

The Design Lab — tokens, type, grid, motion, primitives and assets — is at <http://localhost:3000/__lab>, in development only; a production build contains no Lab code.

### The admin

Open `/admin` (it redirects to `/admin/login`). The username and password are `REACT_APP_ADMIN_USERNAME` / `REACT_APP_ADMIN_PASSWORD` in `.env`; a session lasts 24 hours in `localStorage`, or 30 days when "Remember me" is ticked, and signing out in one tab signs out the others. The Guidelines tab (`/admin/guideline`) has its own password, a constant in `src/admin/pages/Guideline.jsx`. Its design — login, top bar, dashboard, leads, lead detail, Guidelines — is described in [CUSTOMIZATION_GUIDE.md §9](CUSTOMIZATION_GUIDE.md#9-the-admin-panel).

### Scripts

| Script | What it does |
|---|---|
| `npm start` | Development server on port 3000 (with the Design Lab at `/__lab`); it answers `/api/leads.php` itself, storing in `dev-data/` |
| `npm run build` | Production build into `build/` (`scripts/build.js`: first prints the admin login it compiles in and stops if it is missing, then stamps the build's date and commit under the admin login; it ends by saying where `build/` must be served — somewhere PHP runs, not `serve -s build`) |
| `npm test` | Unit tests (Jest via CRA); `npm test -- --watchAll=false` runs them once |
| `npm run build:images` | Re-cut the photographs from `in-arch images/` and `stock images/` into `public/images/inarch/` and rewrite `src/data/imageManifest.json` |
| `npm run fetch:stock` | Re-fetch the five licensed (Unsplash) editorial photographs into `stock images/` (network needed; the files are committed) |
| `npm run build:brand` | Re-cut the logo files from `logos/` into `public/images/brand/` |
| `npm run build:icons` | Redraw the line icons (`public/images/inarch/icons/`) and their animated versions (`…/lottie/`) |
| `npm run generate:icons` | Favicons and PWA icons from the "IA" monogram |
| `npm run generate:og` | The 1200 × 630 share image `public/og-image.png` |
| `npm run set-site-url -- https://<domain>` | Write the site's domain into `siteConfig.js`, `index.html`, `sitemap.xml` and `robots.txt` |
| `npm run qa:final` | The whole QA suite in order (below) |
| `npm run qa:public` · `qa:leads` · `qa:perf` · `qa:parity` | One QA script each (below) |

The `build:*` and `generate:*` scripts use the `sharp` and `png-to-ico` dev dependencies and work offline; their outputs are committed, so they are re-run only when a source photograph, logo or icon changes.

## Routes

| Route | Page | Notes |
|---|---|---|
| `/` | Home | Eager (its hero is the first paint) |
| `/about` | Studio | Practice, philosophy, vision and mission, principal (`#principal`), visit and talk |
| `/expertise` | Expertise | Seven services with deep links `#e01`–`#e07`; `#services`, `#process`, `#faq` |
| `/interior-design` | Interior Design | Its own page for the interiors practice |
| `/portfolio` | Portfolio | Filter synced to `?category=<id>`; empty and unknown categories show an empty state |
| `/portfolio/:slug` | Case study | Seven projects from `src/data/projects.js`; an unknown slug shows the 404 |
| `/contact` | Contact | Quick contact, the enquiry form (`#enquiry`), the map on demand (`#find-us`) |
| `/industries` | → `/portfolio` | Forwards, keeping the query and hash (old links and UTM campaigns) |
| `*` | Not found | `noindex`, inside the public shell |
| `/admin/login` | Admin login | Admin surface |
| `/admin` → `/admin/dashboard` | Dashboard | Protected |
| `/admin/lms` | Lead management | Protected |
| `/admin/lms/lead/:leadId` | Lead detail | Protected |
| `/admin/guideline` | Guidelines | Protected, plus its own password |

Static files served alongside: `/api/leads.php`, `/sitemap.xml`, `/robots.txt`, `/manifest.json`, `/og-image.png`, the icons.

## Project structure

```
├── details of in-arch.pdf     # The client's content document: the source of every fact
├── in-arch images/            # The client's photographs (source only; never served)
├── stock images/              # Five licensed Unsplash photographs for editorial placements only (source only; never served)
├── logos/                     # The client's logo files (source only; never served)
├── prompts/                   # The build record: index, prompts, BUILD_LOG.md, FINAL_REPORT.md, evidence/
├── public/
│   ├── api/                   # leads.php (the lead store) + config.example.php
│   ├── fonts/                 # Fraunces and Manrope WOFF2 + licences
│   ├── images/brand/          # Logo cuts: lockup, wordmark and monogram, for light and dark backgrounds
│   ├── images/inarch/         # Photograph derivatives (AVIF/WebP/JPEG), icons/, lottie/, illustrations/, CREDITS.md
│   ├── index.html             # Boot document: surface script, splash, static SEO fallback for /
│   ├── .htaccess              # Apache: SPA rewrite, /api/ exclusion, caching, compression
│   └── manifest.json · robots.txt · sitemap.xml · og-image.png · favicons
├── scripts/
│   ├── build-images.js · image-specs.js     # Photograph pipeline and its crop table
│   ├── build-brand-assets.js · build-icons.js · recolour-illustrations.js
│   ├── build.js               # npm run build: checks the admin login, stamps the build, runs react-scripts build
│   ├── generate-icons.js · generate-og.js · set-site-url.js
│   ├── dev-router.php         # PHP built-in-server router (never deployed)
│   ├── dev-leads-api.js       # the lead API that `npm start` answers with (never built or deployed)
│   └── qa/                    # QA scripts (below)
└── src/
    ├── App.jsx                # Route table, lazy routes, ScrollManager, the two surfaces
    ├── index.js               # Entry: IN-ARCH styles, first render, web-vitals
    ├── admin/                 # Admin panel on IN-ARCH: components, pages, utils, styles/admin.css (CUSTOMIZATION_GUIDE.md §9)
    ├── components/
    │   ├── common/            # LeadModal, UnifiedLeadForm, SEO/SEOHead
    │   ├── layout/            # PublicLayout (the public shell)
    │   ├── shell/             # Masthead, Dock, IndexOverlay, Footer, Curtain, transitions, states
    │   └── ui/                # The component kit (Button, Picture, Frame, Accordion, …)
    ├── config/seo.js          # Every page's title, description and schema inputs
    ├── context/               # ModalContext (the lead sheet)
    ├── data/                  # siteConfig (studio facts), services, projects, process, faqs, …
    ├── hooks/                 # useFocusTrap, useScrollLock, useMediaQuery (admin)
    ├── lab/                   # The Design Lab (development only)
    ├── motion/                # GSAP setup, useMotionScope, motion tokens, reduced motion
    ├── pages/                 # Home, Studio, Expertise, Interiors, Portfolio, Project, Contact, NotFound
    ├── styles/inarch/         # Tokens, fonts, base, type, layout (the design system of both surfaces)
    ├── theme/muiTheme.js      # MUI dressed in IN-ARCH (admin only)
    ├── surfaces/              # SurfaceManager, AdminSurface (loads the admin's CSS and MUI)
    ├── setupProxy.js          # `npm start` only: mounts scripts/dev-leads-api.js at /api/leads.php
    └── utils/                 # webhookSubmit, leadsApiAnswer, leadPayload, validators, seo, hashScroll, track, …
```

Every business fact — name, principal, phone, WhatsApp, address, hours, the map query, the logos — comes from `studio` in `src/data/siteConfig.js`; the services, projects, process and FAQs from their own modules in `src/data/`. No component hard-codes one. See [CUSTOMIZATION_GUIDE.md](CUSTOMIZATION_GUIDE.md).

## Lead storage

- The one form (`UnifiedLeadForm`), inline on `/contact` and in the global lead sheet that every "Start a project" button opens through `openLeadModal(source, extras)`, posts each enquiry with `submitLeadToWebhook` (`src/utils/webhookSubmit.js`) to `POST /api/leads.php?action=create` as `{ "lead": { … } }`.
- Every lead carries these keys: `lead_id, name, mobile, email, organization, service_interest, state, message, source, status, submitted_at, updated_at, page_url, user_agent, utm_source, utm_medium, utm_campaign, utm_term, utm_content, notes, activity`. `service_interest` holds the visible service title; `source` names the button the enquiry came from (`home-hero`, `dock-cta`, `contact-page`, `expertise-e03`, `project-<slug>`, …); `state` is always empty; new leads have `status: "new"`. Extra keys (`context_label`, `project_location`, `project_area`, `budget_range`) are additive.
- The form thanks the visitor only when `leads.php` answers with its own JSON and `success: true` (`src/utils/leadsApiAnswer.js`). Any other answer — the file's PHP source from a server that does not run PHP, a web page, an empty reply — is a failure: the visitor is offered "Try again", WhatsApp and Call, and the reason goes to the browser console. Until 1 December 2026 any 2xx counted as stored, so a host answering 200 with the file's source showed "Thank you" for an enquiry that was never saved.
- The phone number is required and the email optional. The server treats a lead whose `lead_id` or non-empty `mobile` it already holds as a duplicate: it answers `{ success: true, duplicate: true }` and **stores nothing**, so a returning client's second enquiry is not saved — the form then offers to send the whole brief on WhatsApp.
- The admin reads and writes only the server (`list`, `update`, `delete`, each with the admin key), polls every 15 seconds while the tab is visible and tells other tabs of the same browser over a `BroadcastChannel`. There is no copy of leads in the browser. Every write's answer is checked: a change the server refuses (or never receives) is reported on screen and the lead is read back from the server; until the first `list` has answered the admin shows a loader, and a `list` that fails shows its reason with "Try again" — never an empty inbox. When the answer is not the API's JSON, the reason names the cause and the fix ("The server sent back the code of api/leads.php instead of running it: PHP is not running for the lead API. …") instead of the browser's parse error.
- The CSV export (Dashboard: every lead; Leads page: the selection or the filtered list) carries the message and the notes, and starts with a UTF-8 byte-order mark for Excel. The import reads quoted cells (commas, quotes, line breaks), turns the notes back into notes and counts what the server answered (duplicates, refusals).
- The store is a JSON file the endpoint creates on first use, `api/data/leads.json`, with a generated `.htaccess` that denies web access on Apache. `public/api/data/` and any real `public/api/config.php` are git-ignored.
- `GET /api/leads.php?action=health` is a public diagnostic: where the server's key comes from, a short fingerprint, whether the caller's key matched, and whether the store is writable. It exposes no lead data.

**Know before going live.** `create` is public and unauthenticated by design; the only bot measures are a honeypot field and the 64 KB body limit, and there is no rate limiting — it cannot be added inside `leads.php` without breaking the admin's CSV import, which calls `create` (without the key) once per row, all at once. If spam appears, rate-limit `/api/leads.php` at the host (mod_evasive, mod_security, or a CDN rule). The admin key, username and password are compiled into the admin's JavaScript chunks, which anyone can download, and the admin sends its key in the `list` request's query string, so it can appear in server logs. Rotate the credentials before deployment (CUSTOMIZATION_GUIDE.md §8) and treat the admin as protecting low-value data from casual access, not from a determined attacker.

**Concurrent writes — fixed (website audit, 30 November 2026).** `leads.php` used to read the store without a lock and rewrite it in place, so on a server that runs requests in parallel (Apache, PHP-FPM) overlapping writes overwrote each other: measured on an 8-worker server, 20 simultaneous enquiries all answered "success" and only 2–4 were stored, and the admin's bulk status change and CSV import lost most of their writes. Every write action now holds one exclusive lock (`api/data/.leads.lock`) from before it reads until after it saves, `list` takes a shared lock, saves are atomic (a temporary file renamed over the store), and a store that exists but cannot be parsed is never overwritten (the action answers 500 instead). `create` bodies over 64 KB are refused (413). Request and response shapes are unchanged. `node scripts/qa/api-concurrency.js` proves it against a parallel server (see `scripts/qa/README.md`). Exporting a CSV backup from the dashboard now and then is still good practice.

## Environment variables

`.env` is committed (the agency's existing workflow), so treat every value in it as published. CRA compiles them in at build time: a change needs a rebuild (and a restart of `npm start`, which reads them only when it starts). Use a git-ignored `.env.development.local` for local overrides.

`npm run build` prints the admin username it compiles in and where each login value comes from (never the password). It stops when either is missing or empty — such an admin refuses every login — or when a `$` in it would be expanded (write a literal `$` as `\$`), and it warns when the shell, `.env.local`, `.env.production` or `.env.production.local` overrides `.env`. Typed logins are compared without the spaces around them.

| Variable | Purpose |
|---|---|
| `REACT_APP_ADMIN_USERNAME` | Admin login username |
| `REACT_APP_ADMIN_PASSWORD` | Admin login password |
| `REACT_APP_LEADS_API_URL` | The lead endpoint (`/api/leads.php` in production) |
| `REACT_APP_LEADS_ADMIN_KEY` | The admin's key for `list` / `update` / `delete`; must equal the server's key |
| `REACT_APP_BUILD_TIME` · `REACT_APP_BUILD_COMMIT` | Set by `npm run build`, not in `.env`: the build's date and commit, shown under the admin login (`src/admin/utils/buildInfo.js`) |

The server resolves its key in this order: `ADMIN_API_KEY` in `public/api/config.php` → a `LEADS_ADMIN_KEY` / `ADMIN_API_KEY` environment variable → the fallback inside `leads.php`, which matches the committed `.env`. Creating a `config.php` (or setting the variable) overrides the fallback: rebuild the site with the same value, or every admin call returns 401 while public enquiries keep saving. The procedure is in [CUSTOMIZATION_GUIDE.md §8](CUSTOMIZATION_GUIDE.md#8-rotating-the-admin-credentials-and-the-leads-api-key).

## Quality checks

The QA scripts use the Playwright already installed in the session (`require('playwright')`); it is deliberately not a project dependency. They run against the production build served as above and write to `qa-artifacts/` (git-ignored). Details and options: [`scripts/qa/README.md`](scripts/qa/README.md).

| Script | Checks |
|---|---|
| `node scripts/qa/final-check.js` | Runs everything below in order and prints one summary (`npm run qa:final`) |
| `npm test -- --watchAll=false` | Unit tests: tokens, data, components, pages, SEO, sitemap, static fallback |
| `node scripts/qa/api-check.js` | The lead API by direct requests: health, 401 without the key, create (extra keys kept), duplicates, update, delete |
| `node scripts/qa/api-concurrency.js` | The lead store under parallel writes (creates, updates and deletes at once); run against `PHP_CLI_SERVER_WORKERS=8 php -S …` |
| `node scripts/qa/photo-contrast.js` | Text over the Home hero and case-study covers meets WCAG AA on its lightest pixel, at ten widths |
| `node scripts/qa/public-check.js` | Every route × seven widths (+ reduced motion): console errors, failed requests, overflow, axe, text size, targets. `--matrix full` runs the 16-viewport device matrix |
| `node scripts/qa/public-walk.js` | The functional inventory: routes (direct, refresh, navigation), deep links, filter, shell, the lead sheet from every CTA, states, SEO |
| `node scripts/qa/lead-flow.js` | A real enquiry through the sheet and `/contact`, the 21 frozen keys, duplicate, failure, then the admin |
| `node scripts/qa/admin-walk.js` | The admin, screen by screen: login rules, dashboard, filters, sorting, bulk actions, CSV, detail, Guidelines, cross-tab, polling |
| `node scripts/qa/perf-check.js` | Core Web Vitals and byte budgets on a throttled phone |
| `node scripts/qa/parity.js` | Pixel and computed-style comparison of two builds |

The scripts read the admin credentials and key from `.env` at run time and never print them, and every lead they create is deleted. `parity.js` resets the store of both servers it compares and accepts only local servers.

## Deployment

`npm run build` on a clean checkout, then upload the contents of `build/` to the web root, dotfiles included (`.htaccess`; many FTP clients hide dotfiles). Never upload a local `api/data/` folder: the live store is created on the server, with its own `.htaccess`, by the first enquiry. The host needs PHP 7.4+, `mod_rewrite`, and ideally `mod_headers`, `mod_expires` and `mod_deflate`; a host that ignores `.htaccess` needs the same rules in its virtual-host configuration. Before the first deployment: set the domain (`npm run set-site-url -- https://<domain>`), rotate the credentials, and after it run the checks listed in [`prompts/FINAL_REPORT.md`](prompts/FINAL_REPORT.md) under "Go-live blockers and owner actions".

**Keep the host's PHP lines.** Uploading `build/.htaccess` replaces the one already in the web root. On cPanel that file can hold the block that makes the server run PHP (`# php -- BEGIN cPanel-generated handler, do not edit` … `# php -- END …`); without it the server sends out `leads.php`'s code instead of running it. Copy that block to the top of the new `.htaccess` before uploading, or choose the domain's PHP version again in cPanel → MultiPHP Manager afterwards, which writes it back.

**Check the lead API after every upload.** Open `https://<domain>/api/leads.php?action=health`. "Your enquiry has not been sent" on the form and "Couldn't load the enquiries" in the admin both mean the request did not reach a running `leads.php`; the admin's notice says which case it is, and this page tells them apart:

| What the health page shows | Cause | Fix |
|---|---|---|
| One line of JSON, `{"success":true,…}` | PHP runs the API | Nothing — unless `"storeWritable": false`: then PHP cannot write `api/data/`; make `api/` writable by PHP |
| PHP code (`<?php /* ====…`), or a file download | The server does not run PHP for `.php` files | Host on Apache or LiteSpeed with PHP 7.4+. On cPanel: MultiPHP Manager → choose a PHP version for the domain (see "Keep the host's PHP lines"). Static hosts — Netlify, Vercel, GitHub Pages, `serve -s build` — cannot run PHP |
| The website's own page | `api/leads.php` is missing, or `.htaccess` (which keeps `/api/` out of the page fallback) was not uploaded | Upload `build/api/` and `build/.htaccess` (FTP clients often hide dotfiles) |
| 404 Not Found | `api/leads.php` was not uploaded | Upload `build/api/` |
| A PHP error (`Parse error: syntax error, unexpected '?'`, …) | PHP older than 7.4 | Choose PHP 7.4 or newer for the domain |

**Check what is live after every upload.** Open `/admin/login` and read the line under the copyright: "Built 30 Nov 2026, 09:38 pm · 5d57bc0" — the date and commit of the build the site is running. If it is not the build just made (or there is no such line), the site still serves an older build, and the admin still expects the login that build was made with: upload `build/` again — `index.html` included — and reload the page.

## Documentation

- [CUSTOMIZATION_GUIDE.md](CUSTOMIZATION_GUIDE.md) — where things live and how to change them
- [SEO_GUIDE.md](SEO_GUIDE.md) — titles, descriptions, structured data, sitemap, post-launch checklist
- [CHANGELOG.md](CHANGELOG.md) — release history
- [prompts/00_INDEX.md](prompts/00_INDEX.md) — the plan, the design direction and the owner decisions
- [prompts/BUILD_LOG.md](prompts/BUILD_LOG.md) — what each build session did
- [prompts/FINAL_REPORT.md](prompts/FINAL_REPORT.md) — the final QA evidence and the go-live list

## Licence

Proprietary — `UNLICENSED`. © In-Arch Architects & Interior Designer. All rights reserved. The fonts are SIL Open Font License 1.1 (`public/fonts/*-OFL.txt`); the illustrations are from unDraw under its licence; five editorial photographs are from Unsplash under the Unsplash Licence, credited in `src/data/credits.js` and `public/images/inarch/CREDITS.md` (every photograph of the studio's work is the client's own).
