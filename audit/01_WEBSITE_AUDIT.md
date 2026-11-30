# 01 — Website audit

**IN-ARCH — In-Arch Architects & Interior Designer** · audit of 30 November 2026 · branch `claude/clever-knuth-10p60v`, starting from `f23c2b2` (the merged result of the 20-prompt build).

This report lists what was inspected, what was found and what was recommended. What was then changed is in [`02_FIXES_IMPLEMENTED.md`](02_FIXES_IMPLEMENTED.md), how it was tested in [`03_TESTING_REPORT.md`](03_TESTING_REPORT.md), and the go-live verdict in [`04_PRODUCTION_READINESS.md`](04_PRODUCTION_READINESS.md). Screenshots are in [`screenshots/`](screenshots/).

---

## 1. Scope and method

- **Read first:** the whole repository — `src/` (8 pages, 45 page sections, the shell, 35 UI-kit components, data modules, motion, SEO), `public/` (index.html, `.htaccess`, the PHP lead API, sitemap, robots, manifest, images), `scripts/` (image pipeline and QA), the owner decisions and the previous final report in `prompts/`.
- **Ran it as in production:** `npm ci`, `npm run build`, then the build served with the PHP lead API through `scripts/dev-router.php` (PHP 8.3), driven by Playwright 1.63 with Chromium. The untouched baseline build was kept and served alongside (port 8081) for before/after comparisons.
- **Viewports:** 320 × 568, 375 × 667, 390 × 844, 430 × 932, 768 × 1024, 1024 × 768, 1280 × 800, 1440 × 900, 1920 × 1080, 2560 × 1440 (phones and tablets with touch emulation, laptops and desktops with a classic scrollbar), plus reduced motion at 390 and 1440.
- **Looked, not only measured:** every route's full page and first screen at the widths above was reviewed by eye (screenshots sliced into readable segments), plus targeted captures of states (accordion items open, sticky panels mid-scroll, the lead sheet, separators at 320 px with 200 % text).
- **Automated:** the project's own QA suite (public check, public walk, lead flow, API check, admin walk), plus new checks written for this audit (concurrent writes, text contrast over photographs), unit tests, ESLint, `npm audit`, a spelling pass (aspell, en_GB) over all rendered text, and an SEO metadata sweep.
- **Rules followed:** the brand, the design direction and the owner decisions in `prompts/00_INDEX.md` §12 were kept. The admin's screens were not changed. No real email, payment or production data was touched; every test lead was created on a local store and deleted.

## 2. Inventory

### 2.1 Routes

| Route | Page | Checked |
|---|---|---|
| `/` | Home: hero, the practice, selected work, belief, services ledger, how we work, principal, invitation | ✓ all widths |
| `/about` | Studio: hero + band, about, philosophy (sticky), vision & mission, principal (`#principal`), visit / talk | ✓ |
| `/expertise` | Expertise: hero, seven-service ledger (`#e01`–`#e07`), why, process (sticky), FAQ, chooser | ✓ incl. every deep link |
| `/interior-design` | Interior Design: arch hero, scope, room stories (sticky), material board, process, projects, FAQ, closing | ✓ |
| `/portfolio`, `?category=…` | Portfolio grid, URL-synced filter, empty state, invitation tile | ✓ all categories + nonsense |
| `/portfolio/<slug>` × 7 | Case studies: cover, facts, gallery + lightbox, details, enquiry, next project | ✓ all seven |
| `/contact` (`#enquiry`, `#find-us`) | Contact: header, quick contact, form, next steps, map facade | ✓ |
| `/industries` | Forwards to `/portfolio` with query and hash | ✓ |
| `*`, unknown slug | 404 (`noindex`) | ✓ |
| `/admin/*` | Login, dashboard, leads, lead detail, guidelines | ✓ via the admin walk (frozen code) |
| `/api/leads.php` | create / list / update / delete / health | ✓ direct requests, sequential and parallel |

### 2.2 Interactions inventoried

Masthead (logo, call), the Index Dock (phone and desktop variants, tone-following, step-down beside in-page primaries, hiding for overlay / sheet / keyboard / footer), the index overlay (focus trap, Escape, scroll lock), page curtains and route announcements, skip link, the lead sheet from 14 call-to-action families with context, the inline form on Contact (validation, duplicate, failure, retry, draft, honeypot), WhatsApp / call / directions links, the portfolio filter, the case-study lightbox (keyboard, swipe), accordions (services, FAQs), the Home selected-work carousel (phones), sticky reading panels (Studio, Expertise, Interior Design), the map facade, back-to-top, deep links and smooth scrolling, back / forward, refresh and direct URL access.

### 2.3 Image placements

50 derivative keys are cut from the client's 13 photographs (`scripts/image-specs.js`). Each placement was judged **in place**, at every width:

| Placement | Area | Photograph (before) | Verdict in place |
|---|---|---|---|
| Home hero (`home-hero-wide/tall`) | editorial | ph08, living hall | **Weak.** Muddy under its veil; wall sockets, a switch plate and a hanging cable visible at 1920–2560; on phones a switch plate shows through the scrim behind the word "together", like a text highlight; at 2560 capped to a vignetted 1920 rectangle |
| Home, the practice (`home-intro`) | editorial | ph06 | **Weak.** An empty room corner under a ceiling fan |
| Studio band (`studio-band-wide/tall`) | editorial | ph07 | **Weak.** Strong wide-angle distortion, a dark fan blade across the top; inset (not edge to edge) at 2560 |
| Studio philosophy (`studio-detail`) | editorial | ph05 crop | **Weak.** A close-up of a ceiling fan |
| Contact panel (`contact-nook`) | editorial | ph11 | **Weak.** A dim grey corner; sharp only to 1080 px |
| Expertise, Interior Design service (`expertise-interiors`) | editorial | ph03 | Good — sharp, symmetrical, professional |
| Interior Design hero + inset | editorial (the studio's interiors) | ph01, ph10 | Good — vivid in its arch; the small inset is fine at its size |
| Home selected work, portfolio tiles, case-study covers and galleries, room stories, material board, next-project band | **works** | ph01–ph14 | The client's own work — **kept by rule**. Covers at ≥ 2560 px stay capped at 1920 (the sources are only sharp to 1920) |
| Share image (`og-image.png`) | editorial | ph08 | **Weak.** The ivory lockup sits over a white veined panel, its lowest-contrast spot |

Rule applied (the owner's instruction for this audit): where an editorial image did not hold up, an open-licence photograph replaces it; **no open-licence photograph is used anywhere the studio's work is shown.**

## 3. Baseline (before any change)

| Check | Result |
|---|---|
| `npm run build` | Compiled successfully, no warnings (only Browserslist's "caniuse-lite is outdated" notice) |
| Unit tests | 45 suites, 531 tests, all pass |
| ESLint (application code) | 0 problems. Test files: 454 findings of Testing Library / Jest style rules (`no-node-access`, `no-container`, …), no defects |
| Type check | Not applicable — plain JavaScript (`jsconfig.json`, `checkJs: false`); no TypeScript |
| `public-check.js`, 15 routes × 10 viewports + reduced motion | 180 / 180 clean (no console error, failed request, overflow, serious axe violation, small text or small target) |
| `public-walk.js` | 134 / 134 |
| `lead-flow.js` at 390 and 1440 | 37 / 37 each |
| `api-check.js` | 14 / 14 |
| `admin-walk.js` | 62 / 62 |
| `npm audit` | 73 advisories: 69 in Create React App's build toolchain; **4 in packages that ship to the browser** (React Router, `@babel/runtime`, `cookie`) |

The automated suite was already green, so the audit concentrated on what it does not see: image quality, alignment at uncommon widths, behaviour under parallel requests, older browser engines, supply-chain advisories and data-handling risks.

## 4. Findings

Severity: **P0** critical (data loss, security, broken core function) · **P1** high · **P2** medium · **P3** low. "Fixed" items are detailed in `02_FIXES_IMPLEMENTED.md`.

| ID | Sev. | Area | Finding | Evidence | Files | Recommendation | Status |
|---|---|---|---|---|---|---|---|
| A-01 | **P0** | Data | **The lead store silently loses enquiries when requests overlap.** It read without a lock and rewrote the file in place; each action read, changed and saved with no lock across the three. A parse failure was treated as an empty store (the next write wiped everything), and a failed JSON encode wrote an empty file. | On an 8-worker PHP server: 20 simultaneous enquiries all answered `success`, **2–4 were stored**; 17–19 of 20 simultaneous status updates failed or were lost; 3–4 of 30 leads survived creates racing updates (3 rounds). Affects the admin's bulk status change and its CSV import (both send all requests at once) and any burst of enquiries | `public/api/leads.php` | One exclusive lock from read to save for every write, a shared lock for `list`; atomic save (temp file + rename); never overwrite an unreadable store; bound `create` | Fixed |
| A-02 | **P1** | Images | **The Home hero photograph does not hold up** (see §2.3): murky, defects visible on large screens, a switch plate reading as a highlight behind the lede on phones, vignetted at 2560 | Screenshots `screenshots/comparisons/home-hero-*` | `scripts/image-specs.js`, `HeroSection.*`, `public/index.html` | A licensed architecture photograph; re-tune the veil by measurement; files up to 2560 px | Fixed |
| A-03 | **P1** | Security | **React Router 7.12.0 ships with high-severity advisories**, including open redirects via backslash paths in `<Link>` / `useNavigate` and protocol-relative redirects (most others concern SSR / RSC modes this SPA does not use) | `npm audit` (GHSA-wrjc-x8rr-h8h6, GHSA-2j2x-hqr9-3h42, …) | `package.json`, lockfile | Patch within 7.x (fixed from 7.18.2) | Fixed (7.18.7) |
| A-04 | **P1** | Security | **CSV formula injection in the admin's export.** Cells are not neutralised; exported fields include visitor-controlled values (the name, and `utm_*` taken from the page URL). A crafted link such as `?utm_campaign==HYPERLINK(…)` lands a live formula in the file staff open in Excel | Code review of `exportLeadsCSV` | `src/admin/utils/leadService.js` | Prefix cells starting with `= + - @`, tab or CR with an apostrophe; strip it on import | Fixed |
| A-05 | P2 | Images | Four more editorial photographs do not hold up in place (§2.3): Home's practice image, the Studio band, the Studio philosophy panel, the Contact panel | Screenshots | `scripts/image-specs.js` | Licensed photographs of architecture, light and materials; never in a works area | Fixed |
| A-06 | P2 | Layout | **The masthead is not aligned with the page column past ~1800 px.** It is padded by the gutter only, while the column is capped at 1680 px | Logo at x 73 vs content at x 193 at **1920 px** (120 px off); 80 vs 520 at 2560. The footer is aligned | `Masthead.module.css` | Pad by the column's own geometry | Fixed |
| A-07 | P2 | Browsers | **`svh` fallbacks that never apply.** A declaration holding `var()` passes parsing even where `svh` is unknown, wins over the earlier `vh` line and then fails at use (*unset*). On Chrome < 108 / Safari < 15.4: the lead sheet has **no height cap**; the lightbox image box is uncapped; on short landscape screens the display headings fall to body size | Code review (`max-height: 92vh; max-height: min(92svh, …var()…)`) | `LeadModal.module.css`, `Lightbox.module.css`, `styles/inarch/type.css` | `vh` values first, `svh` under `@supports (height: 1svh)` | Fixed |
| A-08 | P2 | Browsers | **The dock turns transparent on Safari 15.4–16.1.** Its tinted glass is behind `@supports (backdrop-filter)` only; those versions blur but have no `color-mix()`, so the background fails at use | Code review | `Dock.module.css` | Require both features | Fixed |
| A-09 | P2 | Security | No security headers: no `nosniff`, no referrer policy, no protection against framing (the admin and the form can be clickjacked), no permissions policy | `public/.htaccess` | `public/.htaccess` | Add the conservative set; CSP and HSTS on the live host after testing (inline boot scripts; HTTPS not yet confirmed) | Fixed (CSP / HSTS: owner, documented) |
| A-10 | P2 | Security | The public `create` accepts any body size (store bloat); the store's generated `data/.htaccess` used a 2.2-only directive bare, a 500 for the folder on Apache 2.4 without `mod_access_compat` | Code review | `public/api/leads.php` | 64 KB limit (413); `<IfModule>`-guarded deny for both Apache versions | Fixed |
| A-11 | P2 | Layout | The Studio band at 2560 is inset (capped at its 1920 file) rather than edge to edge | Screenshot | `StudioHero.module.css`, image spec | 2560 file; cap only beyond 2560 | Fixed |
| A-12 | P2 | Images | The share image's lockup sits on its weakest-contrast spot (white panel) and shows the replaced hero photograph | `public/og-image.png` | `scripts/generate-og.js` | Regenerate from the new hero; read the file name from the manifest | Fixed |
| A-13 | P3 | Layout | At 320 px the dock's and the overlay's "Start a project" break onto two lines | Screenshot | `Dock.module.css`, `IndexOverlay.module.css` | Tighter tracking / padding below 360 px | Fixed |
| A-14 | P3 | Typography | At ≤ 375 px a separator dot leads the wrapped line: Home hero meta ("· Patna, Bihar"), Studio experience rows ("· December 2020 – Present") | Screenshots | `HeroSection.module.css`, `PrincipalSection.module.css` | Clip the line-leading separator; keep wrapped text unclipped | Fixed |
| A-15 | P3 | Content | `.htaccess` and `leads.php` headers still named the previous client; the `mod_expires` fallback lacked AVIF | `grep` | `public/.htaccess`, `public/api/leads.php` | Correct | Fixed (`config.example.php`'s comment left: frozen example file, never served) |
| A-16 | P3 | SEO | Case-study titles are 57–76 characters and Home's description 198 (the client's wording, PDF §12): search results will truncate them | SEO sweep | `src/config/seo.js` | Owner's call: shorten the title suffix ("— IN-ARCH, Patna") and the description to ~155 characters | Recommendation |
| A-17 | P3 | Code quality | 454 Testing Library / Jest style findings in test files (direct DOM access in tests) | ESLint | `src/**/__tests__` | Refactor tests to `screen` queries over time | Not fixed (no runtime impact) |
| A-18 | P3 | Security | No rate limiting on `create`. It cannot be added inside `leads.php` without breaking the admin's CSV import, which calls `create` once per row, all at once and without the key | Code review | — | Host-level limit (mod_evasive / mod_security / CDN) on `/api/leads.php` if spam appears | Owner action |
| A-19 | P3 | Security | 69–71 advisories in Create React App 5's build toolchain (dev server, Babel, PostCSS, …). They never reach the browser | `npm audit` | — | Only fixable by leaving CRA (a stack change, out of scope) | Documented |
| A-20 | P3 | PWA | The web app manifest locks an installed app to `portrait-primary`, although every page is designed and tested in landscape (844 × 390, 1024 × 768): a tablet user who installs it cannot rotate | `public/manifest.json` | `public/manifest.json` | `"orientation": "any"` | Fixed |

### Go-live items carried over (not defects of the code; facts only the owner holds)

| ID | Item | Why it is open |
|---|---|---|
| B-01 | **The domain** — canonical, Open Graph, sitemap and robots carry `SITE-URL-NOT-SET.invalid` | Unknown (D-05); `npm run set-site-url -- https://<domain>` |
| B-02 | **Rotate the committed credentials** (`.env`: admin user, password, leads API key, compiled into the admin bundle) | Needs the new key on the server (`config.php`) at the same time |
| B-03 | Email address, full postal address and PIN, opening days | Not supplied (D-03, D-04, D-14) |
| B-04 | Apache checks on the live host (rewrites, `/api/data/` denied, caching, gzip, the new headers) | The PHP development server reads no `.htaccess` |
| B-05 | Real-device and Firefox / Safari checks | Only Chromium is available in this environment (static compatibility review done: A-07, A-08) |
| B-06 | Sharper originals of the client's photographs | Case-study covers on 2560 screens stay at their 1920 limit |

## 5. Areas reviewed and found sound

- **Forms:** phone required and validated as an Indian mobile (pasted `+91` / `0` forgiven); optional email validated when filled; name allows every script; first invalid field focused; double submit prevented; success, duplicate (with a WhatsApp hand-off) and failure (with call / WhatsApp and a working retry) states; honeypot; the draft survives closing the sheet.
- **Accessibility:** one `h1` per page, no skipped levels, landmarks, alt text on every image (decorative ones empty), focus trap and focus return in the sheet and overlay, a skip link, live route announcements, reduced motion honoured (no curtain, no transforms), targets ≥ 44 px on touch, text ≥ 12 px; axe clean at every width.
- **SEO:** unique titles and descriptions on all 14 routes, canonical, Open Graph / Twitter tags, JSON-LD (organisation, website, page, breadcrumbs, services, FAQ, project), a static fallback for crawlers without JavaScript, sitemap and robots consistent with the route table, `noindex` on the 404.
- **Content:** no placeholder or lorem ipsum; spelling clean (every flag a proper noun or Indian-English usage: "Upgradation", "lakh", "crore" — the client's wording); every fact traces to the client's document or an owner decision.
- **Sticky panels:** the Studio numerals, the Expertise step counter and the Interior Design story images follow the scroll correctly (an early suspicion came from full-page captures, which resize the viewport).
- **Security basics:** React escapes all rendered lead data; admin actions need the key (compared in constant time); no secrets in the public bundle (the admin's key is in the admin's lazy chunks only, as documented); external links carry `rel="noopener"`; the map loads nothing from Google until asked.
