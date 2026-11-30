# 03 — Testing report

All results below come from commands actually run in this session against production builds served the way they run live (the build + the PHP lead API on one origin, `scripts/dev-router.php`). "Before" is the untouched build of `f23c2b2`; "after" is the final build of this branch.

## 1. Environment

| | |
|---|---|
| Runtime | Node 22.23, npm 10.9, PHP 8.3.6 (built-in server; `PHP_CLI_SERVER_WORKERS=8` for the parallel tests) |
| Browser automation | Playwright 1.63 with **Chromium 1243** (the browser engine of Chrome and Edge). Firefox and WebKit are not installed in this environment, and installing them was not permitted |
| Servers | `:8081` baseline build · `:8080` final build · `:8091` / `:8090` the old / new `leads.php` on 8 workers · `:8092` / `:8093` final / baseline copies for comparisons |
| Data | Local stores only; every test lead (`qa-…`) deleted afterwards. No email, payment or production system touched |

## 2. Pages and viewports

**Pages (15 routes):** `/`, `/about`, `/expertise`, `/interior-design`, `/portfolio`, `/portfolio?category=modular-kitchens`, the seven case studies (`walnut-and-marble-living-hall`, `arched-niche-living-room`, `panelled-living-hall`, `graphite-gloss-kitchen`, `black-and-veined-stone-kitchen`, `ivory-kitchen`, `prayer-units`), `/contact`, an unknown URL (404). Plus every deep link (`#e01`–`#e07`, `#services`, `#process`, `#faq`, `#enquiry`, `#find-us`, `#principal`), `/industries`, an unknown case-study slug, and the admin (login, dashboard, leads, lead detail, guidelines).

**Viewports (10, at real heights):** 320 × 568 · 375 × 667 · 390 × 844 · 430 × 932 · 768 × 1024 · 1024 × 768 · 1280 × 800 · 1440 × 900 · 1920 × 1080 · 2560 × 1440. Touch emulated up to 1024; a classic 15 px scrollbar from 1280. Reduced motion repeated at 390 × 844 and 1440 × 900. Keyboard focus walk at 390 × 844, 1440 × 900 and 844 × 390 (landscape phone).

**Browsers:** Chromium (Chrome / Edge engine) — tested live. Firefox and Safari — **static compatibility review only** (CSS features checked against their support: this found and fixed the `svh` and `color-mix()` fallbacks, A-07 and A-08); a live pass on real devices remains an owner check.

## 3. Results — before and after

| Suite (what it does) | Before | After |
|---|---|---|
| **Unit tests** — `npm test -- --watchAll=false` | 45 suites, 531 tests ✓ | **46 suites, 535 tests ✓** (new: works-area photographs are the client's own; licensed photographs credited; CSV export neutralises / import restores) |
| **Build** — `npm run build` | Compiled successfully, no warnings | **Compiled successfully, no warnings** |
| **ESLint**, application code (`src`, CRA config) | 0 problems | **0 problems** |
| ESLint, test files | 454 style findings (Testing Library / Jest rules) | 454 (unchanged; my edits added none) |
| **Type check** | n/a — plain JavaScript, `checkJs: false` | n/a |
| **`public-check.js`** — 15 routes × 10 viewports + reduced motion: console errors, failed requests, horizontal overflow, elements off-screen, axe (WCAG 2.0–2.2 A/AA, serious + critical), text < 12 px, touch targets < 44 px or crowded, text under the dock | 180 / 180 clean | **180 / 180 clean** |
| `public-check.js --focus` — tab through every page; fail if the dock covers a focused control | — | **55 / 55 clean** |
| `public-check.js --text-spacing` — WCAG 1.4.12 overrides at 390 and 1440 | — | **40 / 40 clean** |
| **`public-walk.js`** — every route direct / refreshed / navigated (metadata identical), deep links, filter values, skip link, masthead, curtains, rapid clicks, announcements, dock tone / step-down / hiding, overlay (focus trap, Escape, scroll lock), footer, the lead sheet from all 14 CTA families with source and context, Escape / close / backdrop, draft, honeypot, contact links, map facade, 404, unknown project, failed and slow route chunks, splash, no-JS message, static SEO, sitemap, robots, manifest, no admin CSS on public pages | 134 / 134 | **134 / 134** |
| **`lead-flow.js`** at 390 (bottom sheet) and 1440 (side panel) — open from the dock, focus and Escape, empty submit (three errors, focus on name), full submit (the 21 frozen keys + the 4 additive, status, source, composed message), success, duplicate on `/contact` with WhatsApp brief, forced network failure + retry, then the lead in the admin | 37 / 37 · 37 / 37 | **37 / 37 · 37 / 37** |
| **`api-check.js`** — health, 401 without / with a wrong key, create (extra keys kept), duplicate mobile and id, update, delete, unknown id 404 | 14 / 14 | **14 / 14** (new `leads.php`) |
| **`api-concurrency.js`** (new) — 8-worker server; per round 20 simultaneous creates, 20 simultaneous updates, 10 creates racing 10 updates, two simultaneous deletes | **12 of 18 checks failed** (3 rounds): 2–4 of 20 enquiries stored, 1–3 of 20 updates kept, 3–4 of 30 leads kept | **30 / 30 checks** (5 rounds), on the new file and again on the final build |
| API edge cases (direct requests) | — | 413 for a > 64 KB body; 400 for an array or 200-char `lead_id`; corrupted store left untouched (checksum) with 500s; no temp files left |
| **`admin-walk.js`** — login rules, persistence, logout, dashboard stats / trend / breakdown / export, search, every filter, sorting, pagination, selection, bulk status, bulk delete, inline status, **CSV export → re-import**, delete, lead detail (fields, note, status, timeline, delete, not found) at 1440 and 390, Guidelines gate and tabs, cross-tab update, 15-second poll | 62 / 62 | **62 / 62** (final build, with the CSV change) |
| **`parity.js --suite admin`** — pixel and computed-style comparison of every admin screen, baseline vs final, at 390 / 768 / 1440 | — | **34 / 34 identical** (0 differing pixels, 0 digest differences) |
| **`photo-contrast.js`** (new) — lightest pixel behind every text box over a photograph | Home hero (old photograph, old veil): every box ≥ AA; tightest 4.95 : 1 (meta, 1920), accent 4.27 : 1 (390) | **Every box ≥ AA** at all 10 widths on `/` and two case studies; tightest 5.09 : 1 (needs 4.5), accent 3.67 : 1 (needs 3) |
| **SEO sweep** — 14 routes | — | Titles and descriptions unique; one `h1` each; no image without `alt`; JSON-LD on every indexable page; 404 `noindex, nofollow` |
| **Spelling** (aspell en_GB over all rendered text, the sheet and alt text, 6,847 words) | — | No errors (flags are proper nouns and Indian-English terms) |
| **`npm audit`** | 73 advisories; 4 in browser-shipped packages | 71; **0 in browser-shipped packages** (the rest are CRA's build toolchain) |
| Links opening a new tab | — | 45 on 7 routes, all `rel="noopener noreferrer"` |
| Admin key exposure | — | Not in the public main bundle; only in one lazy admin chunk (as documented) |
| Frozen-file guard (`final-check.js`) | — | No diff against the pre-build baseline for the admin, its styles, theme, `.env` and API config, except the two deliberate changes (`leads.php`, `leadService.js`) |

## 4. Visual checks (by eye)

Every route was reviewed at the ten widths, full page and first screen, before and after. Specific checks that automated rules do not cover:

| Check | Result |
|---|---|
| Image quality in place, every placement (§2.3 of the audit) | Five editorial photographs replaced; works areas unchanged; all new crops reviewed at 390, 1440, 1920, 2560 |
| Masthead vs content column, 1280–2560 | Aligned at every width after the fix (logo 193 px = content 193 px at 1920; 520 = 520 at 2560) |
| 320 px | Dock and overlay CTA on one line; no line-leading separator in the hero meta or the experience rows; 200 % text: wrapped lines unclipped |
| Sticky panels mid-scroll (Studio numerals, Expertise steps, Interior Design stories) | Follow the scroll correctly (measured: 01 → 04 on Studio; story image swaps per story) |
| Before / after composites | `screenshots/comparisons/` (11 images) |

## 5. Performance

Measured with `scripts/qa/perf-check.js`: a 390 × 844 phone at 3×, Chrome's "Fast 4G" (165 ms, 8.1 / 1.35 Mbit/s) and 4× CPU, gzip like Apache, three cold loads per route, medians.

| Route | LCP ms (before → after) | First photo ms | CLS | TBT ms | First-screen image KB | Main JS KB gzip |
|---|---|---|---|---|---|---|
| `/` | 2084 → **2028** | 1800 → 1776 | 0.000 → 0.000 | 545 → 603 | 100.5 → 52.5 | 166.3 → 167.8 |
| `/about` | 1984 → **2028** | 1984 → 2028 | 0.000 → 0.000 | 425 → 483 | 52.7 → 23.7 | 166.3 → 167.8 |
| `/expertise` | 2084 → **2076** | – → – | 0.002 → 0.000 | 551 → 463 | 23.7 → 23.7 | 166.3 → 167.8 |
| `/interior-design` | 1960 → **1900** | 1960 → 1900 | 0.000 → 0.000 | 777 → 686 | 46.6 → 46.6 | 166.3 → 167.8 |
| `/portfolio` | 1532 → **1496** | 1532 → 1496 | 0.000 → 0.000 | 271 → 238 | 62.8 → 62.8 | 166.3 → 167.8 |
| `/portfolio/walnut-and-marble-living-hall` | 1616 → **1668** | 1616 → 1668 | 0.000 → 0.000 | 259 → 284 | 100.5 → 100.5 | 166.3 → 167.8 |
| `/contact` | 2016 → **1932** | – → – | 0.000 → 0.000 | 402 → 296 | 23.7 → 23.7 | 166.3 → 167.8 |

Budgets (prompt 18): LCP ≤ 2,500 ms, CLS ≤ 0.05, TBT ≤ 200 ms, main JS ≤ 120 KB gzip, first-screen image ≤ 140 KB.

- **Within budget on every route, before and after:** LCP (1.5–2.1 s), CLS (0), first-screen image, route chunks, CSS, no third-party request.
- **Lighter first screens:** Home's first photograph 100.5 → 52.5 KB, Studio's 52.7 → 23.7 KB. LCP moves within run-to-run noise (± 60 ms); on Home and Expertise the LCP element is the lede text, not the photograph.
- **Over budget, before and after (pre-existing, structural):** Total Blocking Time on every route in this environment (238–686 ms after, 259–777 ms before — the differences are run-to-run noise in both directions, not an effect of these changes), the main bundle (166.3 → 167.8 KB gzip, the +1.5 KB being the React Router patch and the larger image manifest), and a third preloaded font on Home and the case studies (a deliberate trade against layout shift, prompt 18). The levers are architectural — fewer split headlines and scroll triggers at mount, GSAP loaded after first paint, a per-route image manifest — and change how motion is set up, so they were left as recommendations rather than made in an audit.
- Interaction timings (INP) were not re-measured in this run (the like-for-like comparison ran without them); the code paths they cover — overlay, sheet, accordion, filter chip — did not change, and prompt 20 measured them all within budget (40–152 ms).
- Lighthouse itself is not installed here (and is not a project dependency), so no Lighthouse score is reported; the lab metrics above are the ones its performance score weighs most.

Weights (measured on the builds, gzip as served): main JavaScript 166.3 → 167.8 KB (+1.1 KB the React Router patch, +0.4 KB the larger image manifest); main CSS 13.6 → 13.8 KB; Home hero AVIF 40–48 % smaller per width (phones' first image 103 → 54 KB); `og-image.png` 188 → 132 KB; all photograph files 33.3 → 31.6 MB.

## 6. Failed tests and remaining issues

No test fails on the final build. Remaining items and the limits of this testing:

- **Not tested live:** Firefox, Safari / WebKit, real iOS and Android devices, screen readers (VoiceOver, NVDA). Chromium covers Chrome and Edge.
- **Not testable here:** Apache behaviour (`.htaccess` rewrites, the new security headers, caching, gzip, `/api/data/` denied) — the PHP development server ignores `.htaccess`. Check on the live host.
- **Owner items:** the domain (D-05), credential rotation, email / full address / opening days, a host-level rate limit if spam appears, higher-resolution originals for 2560-px case-study covers. See `04_PRODUCTION_READINESS.md`.
- **Known, accepted:** performance budgets for blocking time and the main bundle (structural, see §5); CRA's toolchain advisories (build-time only); 454 test-file lint style findings.
