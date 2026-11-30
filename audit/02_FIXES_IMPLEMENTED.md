# 02 — Fixes implemented

Every fix below was made on branch `claude/clever-knuth-10p60v` and verified as described (full results in [`03_TESTING_REPORT.md`](03_TESTING_REPORT.md)). IDs refer to the findings in [`01_WEBSITE_AUDIT.md`](01_WEBSITE_AUDIT.md). Before/after screenshots are in [`screenshots/comparisons/`](screenshots/comparisons/).

---

## A-01 (P0) — The lead store keeps every enquiry under parallel requests

**File:** `public/api/leads.php`

**Before.** The store (`api/data/leads.json`) was read without a lock and saved by truncating and rewriting the file; `create`, `update` and `delete` each read, changed and saved with no lock across the three steps. On Apache or PHP-FPM, which run requests in parallel, overlapping writes overwrote each other. Two latent paths made it worse: a store that could not be parsed was treated as empty (so the next write saved only its own lead over everything), and a failed `json_encode` wrote an empty file.

**After.**

- Every write action takes one **exclusive lock** on `api/data/.leads.lock` before it reads and releases it after it has saved; `list` takes a **shared** lock while it reads.
- **Atomic save:** the new store is written to a temporary file beside it and renamed over it, so a reader sees the old file or the new one, never half of either (with an in-place fallback for hosts that refuse the rename).
- A store that exists but **cannot be read or parsed is never overwritten**: the action answers 500 and the file is left byte-for-byte as it was.
- `create` bodies over **64 KB** are refused (413); `lead_id` must be a scalar of at most 128 characters; non-string ids in `delete` are ignored.
- The generated `data/.htaccess` now denies access on Apache 2.4 and 2.2, each inside its own `<IfModule>` (a bare `Deny from all` is an unknown directive on 2.4 without `mod_access_compat`).
- The header comment names IN-ARCH instead of the previous client.

**Unchanged:** every request and response shape, the admin key resolution, the duplicate rules (same `lead_id` or same mobile → `{ success: true, duplicate: true }`, nothing stored), the merge of `notes` / `activity`, CORS and caching headers.

**Measured** with the new `scripts/qa/api-concurrency.js` on an 8-worker PHP server (`PHP_CLI_SERVER_WORKERS=8`):

| Each round | Before | After |
|---|---|---|
| 20 simultaneous enquiries → stored | **2, 4, 3** of 20 (all 20 answered "success") | **20 / 20** (5 of 5 rounds) |
| 20 simultaneous status updates → answered 200 / kept | 1–3 / 1–3 | **20 / 20** |
| 10 enquiries racing 10 updates → leads kept | **4, 4, 3** of 30 | **30 / 30** |
| Two simultaneous delete batches | none left | none left |

Edge cases, by direct request: oversized body → 413; array or 200-character `lead_id` → 400; duplicate mobile → `duplicate: true`; corrupted store → `list` 500 "Lead store unreadable", `update` / `delete` / `create` 500 and the file's checksum unchanged; no temporary file left behind.

## A-02, A-05, A-11, A-12 (P1 / P2) — Editorial photographs replaced; works areas untouched

**Files:** `scripts/image-specs.js`, `scripts/build-images.js`, `scripts/fetch-stock-images.js` (new), `stock images/` (new, five sources), `public/images/inarch/*-v2-*` (new derivatives), `src/data/imageManifest.json`, `src/lab/imageReport.json`, `src/data/images.js` (alt text), `src/data/credits.js`, `public/images/inarch/CREDITS.md`, `public/index.html` (hero preload), `scripts/generate-og.js`, `public/og-image.png`, `package.json` (`fetch:stock`).

The five weak editorial placements now use **licensed Unsplash photographs** — architecture, light and material studies chosen so that none reads as a project of the studio's. Chosen by eye from about 135 free candidates (Unsplash+ premium images excluded), then checked at full resolution for people, brands and signage:

| Placement | Before (client photograph) | After | Photographer |
|---|---|---|---|
| Home hero (16:9 and phones' 4:5) | ph08, living hall — murky, sockets / cable visible, "highlight" behind the lede | Timber-clad curves above a spiral stair, its handrail traced by a line of light | Declan Sun |
| Home, the practice (4:5) | ph06 — empty corner under a ceiling fan | Sunlit plastered arcade, arches casting curved shadows | MohammadHosein Mohebbi |
| Studio band (21:9 and phones' 4:3) | ph07 — wide-angle distortion, fan blade | A long white vaulted gallery of arches (render), warmed toward the page ivory | Sebastian Svenson |
| Studio philosophy (4:5) | ph05 — ceiling-fan close-up | A plastered stair rising to a landing with a clay pot | Alesia Kazantceva |
| Contact panel (4:5) | ph11 — dim corner | A hand fanning colour samples over drawings | Karolina Grabowska |
| Share image (1200 × 630) | ph08 under the lockup's weakest spot | The hero photograph; lockup on an even mid-tone | Declan Sun |

How:

- **Pipeline, not hand edits.** `fetch-stock-images.js` downloads each photograph from the Unsplash CDN (provenance — CDN id, photographer, page, licence — recorded in `image-specs.js`), applies listed retouches (a small printed safety sign on the hero's wall was refilled from the wall's own gradient), scales to ≤ 4800 px and writes `stock images/`. `build-images.js` reads a source's `dir` and an optional `tint` (used to warm the neutral render), then cuts the derivatives with **the same grade as the client's photographs** (saturation × 0.94, sharpen σ 0.5, AVIF / WebP / JPEG).
- **New file names** (`rev: 2` → `<key>-v2-<w>`), because `/images/**` is cached immutable for a year. 78 superseded files were removed; nothing else re-encoded.
- **Wider files:** the hero and the Studio band now reach **2560 px**, so the caps that made them small, vignetted pictures on 2560 screens now start only beyond 2560 (`HeroSection.module.css`, `StudioHero.module.css`). The philosophy panel's photograph is cut 4:5, its frame's own ratio, so its offset rule and oversized `sizes` were corrected (`PhilosophySection.*`).
- **Alt text** describes each scene neutrally and never attributes it to the studio; credits are in `credits.js` (marked pure, so production still drops the list — only `footerCredits` ships) and `CREDITS.md`. The Unsplash Licence asks for no attribution, so no footer credit is shown.
- **The rule is enforced by a test** (`content.test.js`): every image of the studio's work — portfolio and selected-work covers, case-study galleries and details, room stories, the material board — must come from the client's own files; and every licensed photograph must be credited in both credit files.
- The Home **hero preload** in `index.html` carries the new sets (a test compares them with the manifest), and the share image was regenerated (`generate-og.js` now reads the current file name from the manifest).

**The hero's veil, re-tuned by measurement.** The old alphas were set for a bright photograph and crushed the new mid-tone one nearly to black. A new check, `scripts/qa/photo-contrast.js`, hides the text, captures what is behind each text box and compares the **lightest pixel** with the text colour. Candidate settings were measured at seven widths; the chosen one is the lightest that keeps every text box at WCAG AA everywhere with at least 13 % to spare:

| Layer | Before | After |
|---|---|---|
| Copy scrim (fade → 62 % → bottom) | 0.74 → 0.84 → 0.92 | 0.58 → 0.78 → 0.88 |
| Top veil, desktop (top → 104 px → 38 % → bottom) | 0.80 → 0.72 → 0.16 → 0.12 | 0.66 → 0.56 → 0.08 → 0.06 |
| Top veil, tablet / phone | 0.66 → 0.50 → 0.16 / 0.62 → 0.18 | 0.56 → 0.42 → 0.08 / 0.52 → 0.08 |

Tightest results after: the meta stack 5.09 : 1 at 1920 (needs 4.5), the italic accent 3.67 : 1 at 2560 (needs 3). The phones' crop was moved (focal x 62 → 55 %) so the S-curve of the timber shows in the open top of the screen.

**Measured on a throttled phone** (`03_TESTING_REPORT.md` §5): LCP unchanged within noise (Home 2,084 → 2,028 ms) and CLS 0; Home's first-screen image 100.5 → 52.5 KB, Studio's 52.7 → 23.7 KB.

**Weight (measured on the build):** hero AVIF files are 40–48 % lighter at the same widths — the phones' LCP image (4:5, 1440 w) 103 KB → 54 KB, the 16:9 1920 w file 79 KB → 46 KB; the new 2560 w file is 73 KB. `og-image.png` 188 KB → 132 KB. All photograph derivatives: 33.3 MB → 31.6 MB.

## A-03 (P1) — React Router patched

**Files:** `package.json`, `package-lock.json`. `react-router-dom` `^7.12.0` → `^7.18.7` (React Router 7.18.7; the advisories are fixed from 7.18.2), and the transitive `@babel/runtime` 7.24.4 → 7.29.16 within its range. React Router now uses `cookie` 1.1.1. **After:** no advisory left in any package that ships to the browser (the remaining `cookie` 0.6.0 belongs to CRA's development server). The upgrade is patch-level within 7.x; the app uses only the declarative `BrowserRouter` API. Verified by the unit tests, the build, the public walk (every route, deep link, redirect, back / forward) and the lead flow. Main bundle +1.1 KB gzip.

## A-04 (P1) — CSV formula injection in the admin export

**File:** `src/admin/utils/leadService.js` (the one admin file changed; nothing on screen changes). `exportLeadsCSV` prefixes any cell starting with `=`, `+`, `-`, `@`, a tab or a carriage return with an apostrophe, so Excel, Sheets and LibreOffice show it as text instead of running it; `importLeadsCSV` removes that apostrophe again, so an export / import round trip is lossless. Ordinary values (names, ten-digit mobiles, emails, URLs) are exported exactly as before. A side benefit: imported `+91…` numbers no longer open as `#NAME?` in Excel. **Test:** `src/admin/utils/__tests__/leadServiceCsv.test.js` (new).

## A-06 (P2) — Masthead aligned with the page column

**File:** `src/components/shell/Masthead/Masthead.module.css`. `padding-inline: max(var(--ia-gutter), calc((100% - var(--ia-max)) / 2 + var(--ia-gutter)))` mirrors `.ia-container`. **Before / after at 1920:** logo x 73 → 193, content 193; phone number right edge 1847 → 1727, content edge 1727. At 2560: 80 → 520. Unchanged below about 1800 px.

## A-07 (P2) — `svh` fallbacks that actually apply

**Files:** `LeadModal.module.css` (the sheet's `max-height`: `vh` version first, `svh` version under `@supports (height: 1svh)`), `Lightbox.module.css` (`--lb-img-h` likewise), `src/styles/inarch/type.css` (the short-landscape display caps: `vh` first, `svh` under `@supports`). Modern engines behave exactly as before; Chrome < 108 / Safari < 15.4 now get a capped sheet, a capped lightbox image and proper heading sizes.

## A-08 (P2) — Dock ground on Safari 15.4–16.1

**File:** `Dock.module.css`. The translucent tinted ground now requires both `backdrop-filter` and `color-mix()`; engines with only the first keep the solid ground instead of a transparent bar.

## A-09, A-15 (P2 / P3) — `.htaccess`

**File:** `public/.htaccess`. New section 5: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN` plus `Content-Security-Policy: frame-ancestors 'self'`, `Permissions-Policy` denying camera, microphone, geolocation, payment and USB — none of which the site uses. A full CSP and HSTS are documented for the live host (inline boot scripts need hashes; HTTPS must be confirmed first). AVIF added to the `mod_expires` fallback; the header comment names IN-ARCH. **To verify on the live host** — the PHP development server does not read `.htaccess`.

## A-13 (P3) — 320 px dock

**Files:** `Dock.module.css`, `IndexOverlay.module.css`. Below 360 px the label's tracking tightens from 0.14em to 0.08em and its side padding to 8 px: "Start a project" (about 110 px) now fits the 121 px left at 320 on one line, in both bars. Wrapping is kept as a fallback for anything narrower.

## A-14 (P3) — Separator dots that led wrapped lines

**Files:** `HeroSection.module.css` (the Home hero's meta, phones), `PrincipalSection.module.css` (the Studio experience rows below 1280 px). Each item carries its dot in a start gutter (padding plus an absolutely positioned dot) and the line is pulled that far left inside a parent that clips sideways (`overflow-x: clip`): the dot that would start a line is clipped, dots between items on one line are unchanged, and an item's own wrapped lines are never clipped (checked at 320 px with 200 % text). Engines without `overflow-x: clip` keep the previous rendering.

## A-20 (P3) — Installed app may rotate

**File:** `public/manifest.json`. `"orientation": "portrait-primary"` → `"any"`: an installed copy of the site (home-screen app) follows the device, as the website itself does; every page is designed and tested in landscape.

## Documentation and QA

- New QA scripts: `scripts/qa/api-concurrency.js`, `scripts/qa/photo-contrast.js` (the latter now part of `final-check.js`). `final-check.js`'s frozen-file guard leaves out the two deliberately changed files (`leads.php`, `leadService.js`); everything else frozen still shows no diff against the pre-build baseline.
- Updated: `README.md` (scripts, structure, the store's concurrency now fixed, the host-level rate-limit note), `CUSTOMIZATION_GUIDE.md` (how to swap a licensed photograph, the rule), `SEO_GUIDE.md` (the share image), `scripts/qa/README.md`, `CHANGELOG.md` (3.1.0), a dated note at the top of `prompts/FINAL_REPORT.md`.

## Not changed, deliberately

- **The client's photographs in every works area** (by the owner's rule), including case-study covers that stay capped at 1920 on 2560 screens (their sources are only sharp to 1920).
- **The principal's typographic plate** — a stock portrait would misrepresent a real person (owner decision D-11).
- **Business facts and copy**, including the long Home description and title (PDF §12) and the service name "Upgradation" (the client's wording).
- **The admin's screens and remaining code**, the committed `.env` (rotation is an owner action with a matching server change), CRA itself (its toolchain advisories need a stack change).
