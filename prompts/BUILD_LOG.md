# IN-ARCH build log

This file is append-only. Every build session reads it first and writes to it last. Each entry records:

- what the session did: the files it created, changed and deleted;
- the decisions it took;
- every deviation from its prompt, with the reason;
- the measurements and evidence that later prompts rely on;
- what is still open.

Owner decisions live in [`00_INDEX.md` §12](00_INDEX.md#12-owner-decisions). This log never overrides them. Newest entries go at the bottom.

---

## 2026-11-27 — Prompt 01: Design system, tokens and motion foundation

**Branch:** `claude/zealous-cannon-cucmlh`. **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`. It is reachable in this clone, and `../inarch-baseline` served it on port 8081 for parity.

**Starting state, confirmed:** `src/styles/inarch/`, `src/motion/`, `scripts/qa/` and this file did not exist. No owner decision in §12 touches prompt 01.

### Files

**Created**

| Area | Files |
|---|---|
| QA tooling | `scripts/dev-router.php` (verbatim from the prompt); `scripts/qa/public-check.js`; `scripts/qa/parity.js`; `scripts/qa/README.md`; `scripts/qa/_shared.js` |
| Fonts | `public/fonts/fraunces-v1-latin.woff2` (67,304 B); `public/fonts/fraunces-v1-latin-italic.woff2` (81,520 B); `public/fonts/manrope-v1-latin.woff2` (24,836 B); `public/fonts/fraunces-OFL.txt`; `public/fonts/manrope-OFL.txt` |
| Design system CSS | `src/styles/inarch/tokens.css`, `fonts.css`, `base.css`, `type.css`, `layout.css`, `index.css`, `__tests__/tokens.test.js` |
| Surfaces | `src/surfaces/surface.js`; `src/surfaces/SurfaceManager.jsx`; `src/surfaces/__tests__/surface.test.js` |
| Motion | `src/motion/tokens.js`, `useMotionScope.js`, `reducedMotion.js`, `index.js` |
| Design Lab | `src/lab/LabPage.jsx`, `LabPage.module.css`, `registry.js`, `labUtils.js`, `sections/ColourSection.jsx`, `TypeSection.jsx`, `FontsSection.jsx`, `SpaceSection.jsx`, `GridSection.jsx`, `MotionSection.jsx` |
| Tests and log | `src/setupTests.js`; `prompts/BUILD_LOG.md` |

**Changed**

- `package.json` / `package-lock.json`: six devDependencies and the scripts `qa:public` and `qa:parity`.
- `.gitignore`: `/qa-artifacts/`.
- `src/index.js`: one import, after `import App`.
- `src/App.jsx`: the `SurfaceManager` import and render, and the development-only `LabPage` route.
- `public/index.html`: one statement in the first inline script, and `<style id="ia-fonts">` before the critical `<style>`.
- `CHANGELOG.md`: the `[3.0.0]` heading and this prompt's entry.

**Deleted:** nothing.

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing.

### Decisions

1. **The scope root and the tones use `:where(.ia)`, zero specificity.** The prompt writes the root rule as `.ia { … }`, but its own policy says to use `:where(.ia)` unless a legacy or MUI rule of equal weight comes later, and none targets the `.ia` element. Later prompts also put `class="ia"` on components that set their own background from a CSS Module class, such as the form (05) and the dock (04), which is translucent and carries `data-tone`.
   - `src/index.js` emits this CSS after every eager component's CSS. A `.ia` rule at (0,1,0) would therefore beat those module classes and repaint them.
   - With `:where()`, any module class wins. The element resets still beat the legacy element rules: same weight (0,0,1), and they come later in the cascade.
   - Plain `.ia` is used only where the prompt asks for it: `::selection`, `:focus-visible`, `:focus:not(:focus-visible)` and `[id]`.
   - `.ia` and every `[data-tone]` inside it set all nine tone variables, so tones nest. An element that names a tone also paints it.
2. **The fallback faces are split by weight and style.** Fraunces changes width with optical size and weight, so one `size-adjust` cannot match both text (400 at about 16 px) and display (300 at 40 px and above). `"Fraunces Fallback"` therefore has four faces: weights 100–349 and 350–900, roman and italic. The browser's own face matching picks the right one. `"Manrope Fallback"` has a 100–549 face (Arial) and a 550–900 face (Arial Bold) for labels.
3. **Measured fallback overrides.** Ascent and descent are the web font's hhea values divided by `size-adjust` (Fraunces 1956 / 510, Manrope 2132 / 600, UPM 2000, line gap 0).

   | Face | size-adjust | ascent | descent | line gap |
   |---|---|---|---|---|
   | Fraunces Fallback, 100–349 normal (Georgia) | 97.44% | 100.37% | 26.17% | 0% |
   | Fraunces Fallback, 350–900 normal (Georgia) | 104.91% | 93.22% | 24.31% | 0% |
   | Fraunces Fallback, 100–349 italic (Georgia Italic) | 89.2% | 109.64% | 28.59% | 0% |
   | Fraunces Fallback, 350–900 italic (Georgia Italic) | 96.69% | 101.15% | 26.37% | 0% |
   | Manrope Fallback, 100–549 (Arial) | 102.34% | 104.16% | 29.31% | 0% |
   | Manrope Fallback, 550–900 (Arial Bold) | 98.37% | 108.37% | 30.5% | 0% |

   **Method.** This container has no Georgia or Arial, and installing the Microsoft core fonts was declined. I measured in Chromium against metric-compatible stand-ins instead: Gelasio, which was drawn to Georgia's metrics, and Liberation Sans, which has Arial's metrics.
   - `size-adjust` is the ratio of advance widths of a 60-word paragraph at 100 px. Fraunces was measured at `opsz` 16 / `wght` 400 and at `opsz` 48 / `wght` 300.
   - **Validation:** 25 paragraph × width cases at 16 px and 48 px, including italic. Every case had identical line breaks and block heights equal within 0.1 px. The requirement was within 1 px.
   - The Lab's Fonts section repeats the comparison live on any device that has Georgia and Arial. **Re-check it once on a Mac or Windows machine.**
4. **The rupee sign ₹ (U+20B9) is in neither web font.** Fontsource's Latin `unicode-range` excludes it, and neither Latin file contains the glyph.
   - Here, Chromium draws it from the system face fontconfig picks (Inter). `CSS.getPlatformFontsForNode` confirms this.
   - On Windows and macOS it falls through to "Manrope Fallback" / Arial, which has ₹, scaled by the fallback's `size-adjust`. The prompt accepts a system fallback for this one glyph.
5. **The licence files are named `fraunces-OFL.txt` and `manrope-OFL.txt`.** Two files called `OFL.txt` cannot share one folder.
6. **Display weight switches at the exact 40 px crossover.**
   - `display-lg` is 300 from a 600 px viewport (1.3rem + 3.2vw = 40 px) and 400 below.
   - `display-md` is 300 from 1177 px.
   - `2xl` and `xl` are always 300; `sm` is always 400.
7. **Line heights the contract leaves open:** body-lg 1.65, small 1.6, caption 1.5, label 1.4.
8. **`.ia-grid` exposes `--ia-grid-columns` and `--ia-grid-gap`** for prompt 03's `Col` and for the Lab overlay.
9. **`.ia-bleed` uses `width: 100vw; margin-inline: calc(50% - 50vw)`.** With a classic (non-overlay) scrollbar, 100vw is wider than the page. This relies on the document clipping horizontal overflow: legacy `body` does today, and prompt 04 adds `overflow-x: clip`. See Open item 2.
10. **Motion: how hidden states and cleanup work**
    - GSAP sets every hidden starting state. `rise` uses opacity, not `autoAlpha`, so content that has not been revealed yet stays focusable.
    - A shutter cover must rest **off** the image in CSS. The hook moves it over the image first, so no-JS and reduced-motion visitors still see the picture.
    - `ScrollTrigger.batch` callbacks are wrapped with the matchMedia context's `add()`, so tweens they create later are still reverted with the scope.
    - Scopes may nest: the hook marks its root with `data-m-scope`, and each element is wired only by its nearest scope.
11. **Motion: setup details**
    - `gsap.matchMedia()` only runs its function while at least one condition is true, so the setup includes an always-true `all` condition.
    - `useMotionScope(options)` accepts `dependencies`, `start` and `disabled`.
    - Extra exports: `DUR_NAMED` (rule 0.9 s, image settle 1.4 s), `PARALLAX` (caps 4 % and 7 %, scrub 0.6), and `useReducedMotion()`.
    - SplitText is registered once, at the top of `useMotionScope.js`. `gsapSetup.js` is untouched.
12. **`data-m="lines"` belongs on headings.** SplitText's `aria: 'auto'` puts an `aria-label` on the split element, and ARIA does not allow one on a `<p>`; axe flagged it as a serious violation in the Lab. The Lab demo now uses a heading, and the hook documents the rule. Prompt 03's `Heading` component is the intended user.
13. **QA harness determinism** (all found by calibrating baseline against baseline, as the prompt asks):
    - **Clock.** The browser clock is installed at the fixed time as specified, then *paused*, and the script advances fake time explicitly. GSAP reads `Date.now`, so a frozen clock that never advances would stop every reveal.
    - **Network waits.** `page.waitForLoadState('networkidle')` resolves at once after the first idle, so it missed the admin's lead fetch: one calibration run captured an empty leads table. Both scripts now track in-flight requests themselves (`trackNetwork` in `_shared.js`).
    - **Rasterization.** Chromium is launched with CPU-raster and compositor switches. These removed 1–7-level raster noise from the admin's blurred MUI backdrops.
    - **Default mask.** Even with CPU raster, Skia repaints two kinds of composited layer on legacy `/about` differently from run to run, baseline against baseline. The first is the translucent radial-gradient `.glow` on a parallax layer, which dithers by up to ±7 levels. The public suite therefore masks `.glow` by default (`--no-default-mask` turns this off).
      - The mask is the union of the element's boxes in both captures, padded by 4 px. The padding is needed because Playwright's own mask left the dithered edge row uncovered.
      - Masked elements stay in the style digest.
    - **Tolerance.** The second noisy layer is the tile seams across a fractionally translated photograph, which vary by ±1–2 levels. The pixel comparison therefore ignores channel changes of up to 2/255 (`--tolerance`, default 2; `0` makes it exact). Those pixels are still counted in the report.
      - The computed-style digest stays exact, so a real colour change of any size is still caught.
      - Larger raster tiles were tried as an alternative and did not help.
    - **Readiness wait.** The admin's lead loading has a rare race: two pages out of hundreds of captures settled with no data. On the dashboard, leads list and lead detail, the harness therefore advances fake time, up to 20 s, until a seeded lead's name is on screen. This was never needed in the final runs.
14. **Parity scope and safety**
    - The digest covers every element under `#root` **and** body-level portals, because MUI renders menus and dialogs outside `#root`.
    - Masked elements keep their digest entries; a mask removes only their pixels from the comparison.
    - Parity also fails if the candidate requests any `/fonts/*.woff2`, the inertness proof.
    - It resets the lead store only on loopback hosts.
    - Extra options: `--save`, `--routes` and `--widths`.
15. **`public-check` defaults**
    - The default route list includes `/__lab` (the 404 in a production build) and `/__qa-not-found` for the `*` route.
    - Widths of 768 px and below run with `hasTouch` and `isMobile`.
    - Same-origin `ERR_ABORTED` failures (aborted navigations) are not counted.

### Deviations from the prompt

- **Extra files.**
  - `scripts/qa/_shared.js` holds the argument parsing, the Playwright guard, route discovery from `App.jsx`, `.env` reading and network tracking that both scripts share.
  - `src/lab/registry.js`, `labUtils.js` and `sections/*.jsx`: the "simple section registry" asked for. Prompts 02 and 03 add a section with one import and one entry.
  - `src/surfaces/__tests__/surface.test.js`.
  - The leakage assertions live in `tokens.test.js`: every selector in `src/styles/inarch/` must start with `:root`, `.ia`, `:where(.ia)` or an `ia-` class, and `:root` may hold only custom properties.
- **The root and tone selectors use `:where(.ia)`** instead of `.ia`. See Decision 1.
- **"No `__lab` string in `build/static/js`"** holds for every `.js` file and chunk: there are 22 chunks, the same as the baseline, and `useMotionScope` and SplitText are not in the bundle either. `main.*.js.map` still contains the text `/__lab`, because a source map embeds `App.jsx`'s original source. No code or chunk ships.
- **`@testing-library/jest-dom` resolved to 8.0.0**, the current release. It ships a CommonJS build and runs under CRA's Jest 27; all 90 tests pass. npm notes peer ranges for `@testing-library/dom` ≥10 and an optional `vitest`; neither blocks anything.
- **The parity pixel comparison has a ±2/255 tolerance, and the public suite masks the legacy `.glow` by default.** Both are documented, switchable and justified by calibration. See Decision 13.

### Evidence

- **`npm test -- --watchAll=false`:** 2 suites, 90 tests, all passing.
- **`npm run build`:** "Compiled successfully.", no warnings. Main JS is 460,122 B against the baseline's 459,682 B. Main CSS gains the scoped IN-ARCH layer.
- **Calibration, baseline against baseline, final settings:** admin 34/34 identical; public 21/21 identical, twice. One run absorbed 172 pixels at Δ ≤ 2 on `/about` at 390; the last run had none.
- **Parity, baseline against this branch:**
  - Admin: **34/34 identical**, with 0 pixels differing at all and 0 digest differences across all 34 captures at 390, 768 and 1440 (login, dashboard, leads, the "Interested In" menu, lead detail, the delete dialog, the Guidelines gate and its four tabs, and the mobile menu). No `/fonts/` request.
  - Public: **21/21 identical**, with 0 pixels differing at all and 0 digest differences. That covers `/`, `/about`, `/expertise`, `/industries`, `/contact`, `/__lab` (the 404 in production) and a nonsense URL, at 390, 768 and 1440.
- **The harness catches real leaks.** Two copies of this build, each with one injected rule, were compared with the baseline:
  - `body { color: #0c0b0c }` is a 1/255 shift that nobody could see. The pixels stayed within the tolerance, but the digest flagged 98 differences on `/`, 38 on admin login and 199 on the dashboard. Both runs failed, and 0 of 12 admin captures passed.
  - `h1 { letter-spacing: .01em }` changed 8,554 pixels beyond the tolerance, and the digest recorded the box shifts. The run failed.
- **`public-check`** (this build, every route × 7 widths, plus reduced motion; 63 runs): 54 clean.
  - All 9 failures are one axe *serious* `color-contrast` violation on legacy `/contact`: `.cardKey` labels, 11 px in `--grey-4`.
  - The baseline fails identically, so it is pre-existing. Parity proves `/contact` is unchanged.
  - Fixing it here would break the rule that existing pages stay pixel-identical; prompt 13 replaces the page. See Open item 7.
  - Everything else is clean: no console errors, no failed same-origin requests, no horizontal overflow, and no other serious or critical axe violation on any route.
- **Clean install:** `npm ci` from the updated lockfile, then `npm test` (90/90) and `npm run build` ("Compiled successfully.", 22 chunks, no `__lab` in any `.js`).
- **Lab** (dev server; 360, 390, 768, 1024, 1280, 1440 and 1920 px, plus an 844 × 390 landscape phone):
  - Every type step equals its formula and the contract table within 0.05 px. For example, at 390 px: 47.28 / 41.88 / 33.28 / 26.63 / 22.32 / 17.16 / 16.07 px.
  - The grid has 4 columns and a 16 px gap, 8 and 24 px from 768, 12 and 32 px from 1024, and a 40 px gap from 1440.
  - All 36 text and control contrast claims pass on all four tones, for example terracotta-700 at 5.77:1 on ivory and 5.17:1 on sand, and ink-3 at 4.78:1 on sand.
  - No horizontal overflow; one `h1`.
- **Fonts:**
  - The Lab makes exactly three WOFF2 requests from `/fonts/`: 65.7, 79.6 and 24.3 KiB.
  - No `/fonts/` request on `/`, `/about`, `/expertise`, `/industries`, `/contact`, a 404 or any admin capture.
  - `document.fonts.check('16px Archivo')` is true on every legacy page.
- **`public-check` on `/__lab`:** 9/9 clean. That covers all seven widths plus reduced motion at 390 and 1440: no console errors, no failed requests, no overflow, zero serious or critical axe violations, and every tap target at least 44 × 44 at 768 px and below.
- **Motion:**
  - Before a demo enters the viewport: `rise` sits at opacity 0 and 24 px (40 px from 1024), the shutter cover sits over a 1.12× image, the rule is at `scaleX(0)`, and the lines are split into masked lines at 110 %.
  - After entering: everything reaches its final state, and replay works.
  - Under reduced motion: no inline styles, no split and no ScrollTriggers, and the shutter cover rests off the image.
  - Leaving the Lab for Home leaves exactly Home's own 19 ScrollTriggers, so none leak.
- **Keyboard:** all 14 focus stops in the Lab show the 2 px `#8F4A2B` ring at 3 px offset, and Enter and Space both toggle the grid overlay.
- **Accessibility tree:** one `h1`, no skipped heading levels, `main`, `nav` and `footer` present, every control named, and status text in a live region. No screen reader is available in this session (see Open item 4).
- **Regression pass** (this branch's production build on PHP, driven with Playwright; 52/52 checks):
  - The six routes, walked at 390 and 1440, have the right titles and robots, and `/expertise#e03` opens and scrolls.
  - The lead modal from `header-cta`, `home-hero` and `expertise-e01`: focus is trapped, it closes on Escape, the button, the backdrop and Back (the scroll lock is released), and focus returns to the opener.
  - An enquiry through the modal: the payload has exactly the 21 frozen keys, and the success state shows.
  - The same mobile number through `/contact`: the API returns `duplicate: true` and the "Already received" dialog shows. A fresh number through `/contact` succeeds.
  - Admin: redirect to login, dashboard counts, Iconify icons (29), search, all four filters, sorting, pagination, bulk select, CSV export, CSV import (a round trip, all duplicates skipped), inline status change, the delete dialog (cancelled), and the lead detail with every field. Adding a note and changing the status both work. The Guidelines gate opens its four tabs, and logout works.
  - The test leads were deleted afterwards.

### Open items

1. Re-check the fallback-font comparison in the Lab on a machine with real Georgia and Arial (Decision 3).
2. `.ia-bleed` relies on the public document clipping horizontal overflow (Decision 9). Prompt 04 adds `overflow-x: clip`; prompt 17 should confirm it with a classic scrollbar on Windows.
3. Prompt 04: the legacy fixed header still sits over the Lab's first line; the new shell replaces it.
4. No VoiceOver or NVDA was available in this session. Run a real screen-reader pass when the first public page ships (prompt 06 onwards).
5. `npm audit` reports advisories in CRA 5's dependency tree. They were there before this prompt, and none was addressed.
6. When you run parity, follow `scripts/qa/README.md`: calibrate first (baseline against baseline), then compare. The baseline worktree was removed after this session; recreate it with the README's commands.
7. **Prompt 13 (Contact):** the legacy `/contact` card labels fail WCAG contrast (axe serious `color-contrast`). This is pre-existing and left alone here because existing pages must stay identical. Until the page is rebuilt, `public-check` on the legacy `/contact` will report it.
8. Prompt 14 retires the legacy `.glow` elements. Once they are gone, the public suite's default `.glow` mask matches nothing; keep or drop it then.

---

## 2026-11-27 — Prompt 02: Brand assets, content model and image pipeline

**Branch:** `claude/epic-galileo-8w83en`, from `17b1a78` (prompt 01 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`, served from `../inarch-baseline` on port 8081 for parity.

**Starting state, confirmed:**
- Prompt 01's files all exist: `tokens.css`, `useMotionScope.js`, `LabPage.jsx`, `dev-router.php`, `public-check.js`, `parity.js` and this log.
- `src/data/` held only the four legacy modules.
- Owner decisions read from `00_INDEX.md` §12. None conflicts with this prompt's defaults, so no data needed reconciling first:
  - D-03, D-04 and D-05 are still open, so email, PIN code and site URL stay empty.
  - D-06 and D-07: the seven services and the seven projects, unverified.
  - D-10: the tagline.
  - D-12: no social links.
  - D-13: no Icons8 licence.
  - D-14: "From 10:00 AM".
  - D-16: name-based map search.
  - D-21: the dummy's project names are not used.
  - D-23: Zenith has no dates.

### Files

**Created**

| Area | Files |
|---|---|
| Brand | `scripts/build-brand-assets.js`; `public/images/brand/` (8 PNGs) |
| Photographs | `scripts/image-specs.js`, `scripts/build-images.js`; `public/images/inarch/<key>-<width>.{avif,webp,jpg}` (50 keys, 501 files, 27 MB); `src/data/imageManifest.json`; `src/lab/imageReport.json` (per-key hash, crop and byte sizes; Lab only) |
| Icons | `scripts/build-icons.js`; `public/images/inarch/icons/*.svg` (15); `public/images/inarch/lottie/*.json` (8) |
| Illustrations | `scripts/recolour-illustrations.js`; `public/images/inarch/illustrations/{not-found,enquiry-sent,nothing-here,something-broke}.svg` |
| Credits | `public/images/inarch/CREDITS.md`; `src/data/credits.js` |
| Content | `src/data/services.js`, `process.js`, `faqs.js`, `studioContent.js`, `interiors.js`, `projects.js`, `images.js` |
| Tests | `src/data/__tests__/content.test.js` (25 tests) |
| Lab | `src/lab/sections/AssetsSection.jsx`, `AssetsContent.jsx`, `AssetsSection.module.css` |

**Changed**

- `src/data/siteConfig.js`: additions only (115 lines, 0 removed). `studio`, `siteConfig.studio = studio`, and the helpers `studioTelHref`, `studioWhatsAppHref`, `studioMailHref`, `studioMapsHref`, `studioAddressLines`, `studioHoursLabel` and `studioUrl`.
- `src/lab/registry.js`: one import and one entry.
- `package.json` / `package-lock.json`: the scripts `build:brand`, `build:images` and `build:icons`, and the dependency `lottie-web` ^5.13.0.
- `CHANGELOG.md`: the prompt 02 entry.
- `prompts/00_INDEX.md` §13: two photographs that need a retake (see Open items).

**Deleted:** nothing.

### Decisions

1. **Brand files: only the alpha channel is resampled; the colour is the supplied ink.**
   - Measured with sharp, the geometry matches the brief: lockup x 226–4572, y 338–1219; wordmark band y 338–870, x 226–3910; descriptor band y 1090–1219 at alpha 209; monogram x 123–388, y 161–350. Column 4573 holds two pixels at alpha ≤ 6, so the 4347-px extract is correct.
   - Lanczos resampling through premultiplied alpha shifted opaque edge pixels by up to 53 levels (overshoot). For the lockups and wordmarks the script therefore resamples alpha alone and fills RGB with the logo's own ink. Every opaque pixel is now exactly `#231B15` or `#F4EFE7`.
   - Side effect: the source's descriptor line, stored one level off (`#221B15` / `#F4EFE8`), comes out as the exact ink. Nothing is redrawn or recoloured.
   - The monogram is a byte-for-byte extract. Its antialiased fringe (alpha < 255) keeps the source's own values.
2. **Brand verification: "corner alpha 0" cannot hold for a tight crop.**
   - The "I" and the descriptor's first "A" sit in the image corners; the corner alpha is 42–112 on the lockups and 81–95 on the monogram.
   - The script instead checks that every non-ink pixel is fully transparent, that at least 40 % of pixels have alpha 0 (actual 73–85 %), that all four edges carry artwork, and the size.
3. **The source photographs, checked:**
   - The repeats are not byte-identical (different MD5), but the mean grey difference is 0.0–1.6 / 255 against `.jpg2`, `.jpg6` and `.jpg3`, so they are visual repeats. Nothing derives from them (the content test checks this).
   - "No EXIF" is nearly true: each file carries an empty 22-byte EXIF header. The pipeline strips all metadata anyway.
   - `.jpg9` and `.jpg10` are 3840 × 2161.
4. **Exclusions the brief did not list, found at full resolution:**
   - **ph02:** the photographer's silhouette is reflected in the black wall unit at x 75–78.5 %, y 38–49 %. The loose hose reaches x 17 %, not 12 %. Every ph02 crop stays inside x 17.5–74.5 %.
   - **ph05:** the hanging cable is at x 44–45.6 % (from a socket at y 51 %), not x 34 %. There is also a remote on the console at x 37–40 %, y 69 %.
   - **ph06:** a coiled loose cable hangs under a switch plate at x 21.5–23 %, y 52–56 %.
   - **ph09:** a storage box sits on top of the unit (to y 15.9 %), as well as the air-conditioner (to y 14.2 %).
   - **ph10:** packaging sits on the open shelf (x ≤ 10 %, y 78–82 %), and the tap begins at x 66.5 %, not 70 %.
   - **ph04:** the carton carries a readable beverage brand.
5. **Crop changes, with their final numbers.** All are recorded in `scripts/image-specs.js` (`deviation` / `review` per key).
   - `studio-detail` / `g-ph05`: box 34, 0, 41.5, 50.5 (ceiling, fan and the upper media wall; no cable, no doorway).
   - `interiors-inset`: 4:5 inside x 0–66.
   - `interiors-kitchen`, `pr-black-cover-*`: inside x 17.5–74.5. `g-ph02` is a square inside the same window.
   - `interiors-detail-b`, `g-ph09`, `pr-pooja-cover-*`: from y ≥ 16.5. The tall cover is the inner unit (x 31.2–68.8), and the wide cover keeps both doors.
   - `pr-ivory-cover-tall`: focal 76 / 50, so the cover avoids the carton.
   - `pr-panelled-cover-wide` and `g-ph06`: from x ≥ 25.5 (`g-ph06` is 4:3).
   - `g-ph10`: box 10, 20, 56, 66.4.
   - `g-ph12b`: 4:5 below y 26.
   - Swatches:
     - `sw-fluted` comes from ph14 (the green fluted arch). The brief's ph08 box is mostly the veined panel, and no fluted strip in ph08 is wider than about 230 px.
     - `sw-stone`, `sw-lattice` and `sw-tufting` ship at 320 and 480 px instead of 640: the clean texture is only about 500 px square, and the script never upscales.
6. **Accepted residuals, listed so the owner can overrule them:**
   - The ph04 carton stays in the frontal 16:9 and 3:2 cuts (`interiors-detail-c`, `pr-ivory-cover-wide`, `g-ph04`), as the brief allows ("if the crop allows"). It is small; its label is unreadable below 1440 px.
   - The ph14 frames show, through the shelving, the next room's mirror with its power lead: about 25 px at 1440. Removing it would cut the arched partition in half.
   - No photograph was retouched.
7. **Pipeline mechanics:**
   - The cap is per output width. No width exceeds the source's "sharp to" value or the crop's own pixel width, and the script fails if a spec asks for one.
   - Every key is skipped when its hash is unchanged. The hash covers the source bytes, the crop, the widths and the pipeline settings, and lives in `src/lab/imageReport.json`. The manifest therefore stays exactly the schema the brief gives.
   - It refuses to overwrite an existing file with different bytes unless `--recut` is passed (`/images/**` is immutable). It supports `rev` for re-cuts after deployment, and it deletes orphan files.
   - The encoders are deterministic, which I checked by encoding the same image three times.
8. **Icons were drawn in-house.** icons8.com answered with a Cloudflare 403, so its licence was unreadable, and `img.icons8.com` refuses SVG (403; SVG is a paid format). Following the brief's fallback:
   - `scripts/build-icons.js` draws the 14 icons from one geometry source, plus `status-done`, the static fallback of the "sent / done" tick.
   - They are drawn on the 24-px grid in a 48 viewBox, with round caps and joins and `vector-effect: non-scaling-stroke`, so the stroke is 1.5 px at every size (measured 1.5 px at 24, 32 and 48).
   - Strokes are `currentColor`. The accent is `var(--ia-accent-display, currentColor)`, so the file holds no hard-coded colour, and as an `<img>` it degrades to one colour.
   - Measured in Chromium, `var()` in an SVG presentation attribute resolves per tone: terracotta-500 on light, terracotta-300 on dark.
9. **The animated icons are generated from the same geometry.**
   - Each is a draw-on with trim paths: ink first, accent last, about 1.1 s at 60 fps, 1.7–4.1 KB.
   - The JSON colours are espresso and terracotta-500. The layers carry `cl` classes (`ia-l-ink`, `ia-l-accent`), which lottie-web's SVG renderer writes onto the layer `<g>`, so CSS re-tints them per tone. This was measured on forest: ivory and terracotta-300.
   - They play once at half visibility. Under reduced motion the static SVG is shown and the Lottie never loads.
   - `lottie-web` 5.13.0 (MIT) is a dependency. Only the Lab imports it so far, through a dynamic import of `lottie_light`.
10. **unDraw licence, as read.** It allows free commercial use and modification without attribution. Its sentence about "automated and non-automated … download" extends the ban on compiling a competing service or redistributing packs, so it does not forbid fetching four illustrations for one site; it covers non-automated downloads too, so it cannot mean "no downloading". The four were fetched one by one.
11. **unDraw recolouring went beyond the brief's list:**
    - unDraw white becomes paper `#FAF7F2`, a brand colour.
    - Translucent black overlays (20 % and 10 %, no fill) become opaque stone, so only five brand colours remain.
    - The illustrations with no people were chosen, which avoids recolouring skin tones.
12. **The open-licence photographs (`expertise-atmosphere`, `expertise-drawing`) were skipped.** unsplash.com serves a bot challenge and pexels.com a Cloudflare 403, so neither the licence nor a search could be read. Both images were optional (index §10). They are listed under pending assets.
13. **`footerCredits` is empty.** No Icons8 asset ships, so the free licence's link is not owed. `ICONS8_CREDIT` is ready in `credits.js` if Icons8 icons are adopted without a paid licence (D-13).
14. **Data shape:**
    - `studio.logos` has six roles (`lockupOnLight`, `lockupOnDark`, `wordmarkOnLight`, `wordmarkOnDark`, `markOnLight`, `markOnDark`), each `{ src, width, height }`. The lockups also carry `variants` (800 and 1600) for `srcset`.
    - `studioContent.js` also holds, verbatim, the §1 positioning, the §6 lead, and the §9–§10 home, contact and CTA lines. The index (§11) assigns them to the data layer, and later prompts need them.
    - Project `scope` and `focus` keep the PDF's words without the trailing full stop (they are labels).
    - Each project `summary` is two sentences of what is visible.
    - Category ids are kebab-case titles.
15. **The main bundle grows by 1,781 B** (460,122 → 461,903 B). That is `studio` on `siteConfig`, which the main bundle already carries and which the brief requires to be attached. None of the new data modules, the manifest or lottie-web is in any production chunk. There are still 22 chunks, the same as the baseline, and none contains `__lab`.

### Deviations from the prompt

- **Extra files:**
  - `scripts/build-icons.js` (`npm run build:icons`) and `scripts/recolour-illustrations.js` make the icon and illustration work repeatable.
  - `src/lab/imageReport.json` holds the hashes and byte sizes outside the runtime manifest.
  - `src/lab/sections/AssetsContent.jsx` is the content dump.
  - A 15th static icon, `status-done`, exists because the "sent / done" Lottie needs a static fallback.
- **Icons are in-house and the open-licence photographs are skipped,** both because the source hosts were blocked (Decisions 8 and 12). Everything is listed under pending third-party assets below.
- **Crops differ from the brief's table** wherever the brief's numbers would have kept an exclusion in frame (Decisions 4–6). Three swatches ship at 480 px instead of 640.
- **Brand verification** replaces "corner alpha 0" with a stricter background test (Decision 2). The descriptor's one-level ink rounding is normalised (Decision 1).
- **The regression pass was driven with Playwright** rather than by hand, as in prompt 01. The script was kept in the session scratchpad, not committed; prompt 05 owns `scripts/qa/lead-flow.js`. I read the request bodies from the intercepted requests.
  - Test names must be letters only: the legacy name validator rejects digits.
  - The admin's MUI selects have no accessible name. This is pre-existing and frozen, so they were driven by position.

### Pending third-party assets

| Wanted | Why missing | Substitute |
|---|---|---|
| Icons8: 14 static icons, 8 animated | icons8.com: Cloudflare 403; SVG refused (403) | In-house icons (Decision 8) |
| `os-light` → `expertise-atmosphere` | unsplash.com: bot challenge; pexels.com: Cloudflare 403 | None (Expertise page is typographic there) |
| `os-drawing` → `expertise-drawing` | as above | None |

### Evidence

- **`npm test -- --watchAll=false`:** 3 suites, 115 tests, all passing (prompt 01's 90 plus 25 content tests).
- **`npm run build`:** "Compiled successfully.", no warnings.
  - Main JS is 461,903 B, against 460,122 B after prompt 01 (+1,781 B: `studio`).
  - Main CSS is 68,825 B, with nothing new in it.
  - There are 22 chunks, the same as the baseline. No production `.js` contains the new data modules, the manifest, lottie-web or `__lab`.
- **Brand files:** all 8 pass the script's own check: stated pixel size; every opaque pixel exactly the ink; 73–85 % fully transparent; artwork on all four edges. A second run writes nothing. They were looked at on ivory and forest, and in the Lab on all four tones at 24 / 32 / 44 / 96 px.
- **Photographs:**
  - There are 50 keys and 501 files (27 MB).
  - Largest AVIF at ≤ 1080 px: 95.3 KB (`interiors-detail-a-1080`; limit 140 KB). Largest file: `g-ph02-1920.jpg` at 402.1 KB (limit 420 KB).
  - Placeholders are 143–303 B.
  - The manifest's width and height match the largest file for every key.
  - A fresh build takes 10 min 34 s. A second run takes 0.14 s with 0 encodes, 0 writes, and the manifest and report byte-identical. `--check` passes.
  - Nothing derives from `.jpg13`, `.jpg15` or `.jpg16`, or from the PDF.
  - Reviewed by eye three times: 900-px previews of every crop, full-resolution zooms of every suspect region, and contact sheets of the real smallest JPEG derivatives. The Lab was also checked at 390 and 1440.
- **Icons and animations:**
  - The stroke measures 1.5 px at 24, 32 and 48.
  - Ink and accent per tone: light, sand and paper `#231B15` / `#B5653F`; dark `#F4EFE7` / `#DDA27F`. That holds for the inline SVGs (`var()` in a presentation attribute) and for the Lottie layers.
  - Each Lottie plays once and stops. Under emulated reduced motion all 16 Lab instances show the static SVG, no Lottie loads, and Replay is disabled.
  - The illustrations contain only the five brand colours.
- **Lab, "Assets & content":**
  - Checked at 360, 390, 768, 1024, 1280, 1440 and 1920 px, plus an 844 × 390 landscape phone: no horizontal overflow, 102 images all decoded, one `h1`, no console errors, no failed requests.
  - `public-check --base http://localhost:3000 --routes /__lab`: 9/9 clean. That covers the seven widths plus reduced motion at 390 and 1440: zero serious or critical axe violations, every target ≥ 44 × 44.
  - Keyboard: 28 focus stops in the section, each with the 2 px ring at 3 px offset in the tone's focus colour. Enter and Space activate Replay.
- **`public-check` (production build on PHP, every route × 7 widths, plus reduced motion):** 54/63 clean. The 9 failures are the pre-existing legacy `/contact` contrast issue (prompt 01, Open item 7), identical to before.
- **Parity:**
  - Calibration, baseline against baseline: admin 34/34, public 21/21 identical.
  - **Baseline against this branch: admin 34/34, public 21/21 identical**, with 0 pixels differing and 0 digest differences in every capture.
- **Regression pass** (production build on PHP, Playwright; 50/50 checks):
  - The six routes at 390 and 1440 have the right titles and robots (`noindex` on the 404), with no console errors. `/expertise#e03` opens and scrolls.
  - The modal opens from `header-cta`, `home-hero` and `expertise-e01`. Focus is trapped and scroll is locked; it closes on Escape, the button, the backdrop and Back, and focus returns to the opener.
  - An enquiry through the modal sends exactly the 21 frozen keys (`source: home-hero`, `state` empty, `status: new`), and the success state shows the first name.
  - The same mobile number through `/contact` returns `duplicate: true`, and the "Already received!" dialog shows.
  - Admin:
    - `/admin` redirects to login; the dashboard shows the new lead; the Iconify icons render.
    - Leads page: search, all four filters (the "Interested In" list still shows the old titles plus "Something else"), sorting and pagination work.
    - Inline status change, bulk select, CSV export and import (0 imported, 4 duplicates skipped), and the delete dialog (cancelled) all work.
    - The lead detail shows the name, mobile, email, interest, message, source and page URL; adding a note and changing the status both work.
    - The Guidelines gate opens its 4 tabs, and logout works.
  - All test leads, including the parity seeds, were deleted afterwards: both stores are empty.
- **Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme … .env .env.example` prints nothing.
  - `expertiseData.js`, `industriesData.js`, `navigation.js`, `public/index.html`, every page and component, `App.jsx`, `index.js`, `logos/`, `in-arch images/` and the PDF show no diff.
  - `siteConfig.js` is +115 / −0.

### Open items

1. **Retakes (index §13):**
   - `.jpg2`: the photographer is reflected in the wall units, which costs the kitchen its right quarter.
   - `.jpg4`: a branded carton sits in a glazed unit, still visible in the full-frame 16:9 and 3:2 cuts.
   - An owner-approved retouch would also do. Until then, prompts 10–12 should prefer `pr-ivory-cover-tall` over the full-frame ph04 cuts where they can.
2. **Prompt 03 / 16:**
   - The animated icons scale their stroke with their box: 1.5 px at 48, 2 px at 64. Render them at 48 px, or ask for a re-generation at the chosen size.
   - At 24 px the densest icons (`service-e04-commercial`, `service-e06-site`) are legible but busy. Prefer 32 px or more for those.
3. **Prompt 03 owns the `Picture` primitive.** The manifest gives `sources.{avif,webp,jpg}[{ w, src }]`, `width`, `height`, `ratio` and `placeholder`; `images.js` gives `image(key)` (with `alt`) and `srcSet(entry, format)`.
4. **Prompt 04:**
   - `og-source` (1200 × 630) is ready for the Open Graph composition.
   - `credits.footerCredits` is empty, so no Icons8 link is needed.
   - The brand files and their roles are in `studio.logos`.
5. **The illustrations are coloured for light surfaces** (espresso shapes). Place them on ivory, sand or paper.
6. **If the owner later supplies an Icons8 licence or wants Icons8,** download the family by hand, replace the in-house files under the same names, and add `ICONS8_CREDIT` to `footerCredits` unless the licence is paid.
7. No screen reader was available again; the accessibility-tree check is automated (axe, heading order, names).
8. **The admin's MUI filter and status selects have no accessible name.** This was found while driving them. It is pre-existing; the admin is frozen, so it goes on the final report's list (prompt 20), not into a fix.
9. The baseline worktree `../inarch-baseline` was removed after this session's parity runs. Recreate it with `scripts/qa/README.md`.

---

## 2026-11-27 — Prompt 03: Core UI primitives

**Branch:** `claude/amazing-keller-zolrno`, from `71ead18` (prompt 02 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`, served from `../inarch-baseline` on port 8081 for parity (removed afterwards).

**Starting state, confirmed:**
- Prompt 01's and prompt 02's files exist: `base.css`, `useMotionScope.js`, `LabPage.jsx`, `public-check.js`, the brand files, `imageManifest.json`, `images.js`, `services.js`, the icons.
- `src/components/ui/` did not exist.
- Owner decisions read from `00_INDEX.md` §12. None conflicts with this prompt, so no data needed reconciling. The kit honours them where it touches them:
  - D-22: `Logo` warns below 44 px for the lockup.
  - D-03 and D-04: `FactList` stays silent for the empty email and PIN code.
  - D-09: the budget ranges appear only as Lab demo text; prompt 05 owns them.

### Files

**Created**

| Area | Files |
|---|---|
| Layout | `src/components/ui/Container/`, `Grid/` (`Grid` + `Col`), `Section/`, `Stack/` |
| Type | `Eyebrow/`, `Heading/`, `Text/`, `Lede/`, `VisuallyHidden/` |
| Actions | `Button/`, `TextLink/`, `IconButton/`, `Icon/`, `LinkProvider/` |
| Forms | `Field/`, `TextInput/`, `TextArea/`, `SelectInput/`, `ChoiceChips/`, `Notice/` |
| Media and brand | `Logo/`, `Picture/`, `Frame/`, `Figure/`, `LottieIcon/`, `LineIcon/`, `Illustration/` |
| Content | `ProjectTile/`, `Accordion/` (+ `AccordionItem`), `FactList/`, `Rule/`, `Chip/`, `ScrollMarquee/`, `Skeleton/` |
| Overlays | `Portal/`; `src/hooks/useFocusTrap.js`, `src/hooks/useScrollLock.js` |
| Kit internals | `src/components/ui/_shared/` (`cx.js`, `dev.js`, `refs.js`, `tone.js`, `action.js`, `ArrowSwap.jsx` + `.module.css`, `Control.module.css`); `index.js` (barrel); `package.json` (`sideEffects`) |
| Tests | `Button.test.jsx`, `Field.test.jsx`, `Accordion.test.jsx`, `Picture.test.jsx`, `Logo.test.jsx`, `FactList.test.jsx` beside their primitives; `src/hooks/__tests__/overlayHooks.test.jsx` |
| Lab | `src/lab/sections/PrimitivesSection.jsx` + `.module.css`; `src/lab/sections/primitives/` (`LabBits`, `FramesBlock`, `LayoutTypeBlock`, `ActionsBlock`, `FormsBlock`, `MediaBlock`, `ContentBlock`, `OverlayBlock`, `KeyboardStrip`); `src/lab/forceStates.js` |

**Changed**

- `src/styles/inarch/base.css`: four tone variables in each tone block (Decision 1).
- `src/lab/LabPage.jsx`: the `?frame=<section>` view, used by the phone and desktop iframes. `src/lab/registry.js`: one import and one entry.
- `package.json`: `jest.moduleNameMapper` (Deviation 3). No dependency was added: `lottie-web` was already there from prompt 02.
- `src/setupTests.js`: the `TextEncoder` and `matchMedia` stubs, and the act wrappers (Deviation 3).
- `scripts/qa/public-check.js` and `scripts/qa/README.md`: the target check skips `[data-force-active]` (Deviation 4).
- `CHANGELOG.md`: the prompt 03 entry.

**Deleted:** nothing.

### Decisions

1. **Four new tone variables.** The prompt asks for colours that change with the tone but that the nine contract variables do not carry. Each tone block in `base.css` now also sets:
   - `--ia-field-bg`: paper on light, sand and paper; forest-2 on dark.
   - `--ia-placeholder`: stone on light tones; forest-3 on dark. It is used by disabled fills, `Skeleton` and image placeholders.
   - `--ia-feedback-error` and `--ia-feedback-success`: the light or the dark value.

   Every primitive still reads only tone variables. The token test still passes, and the change is inert because these are custom properties under `:where(.ia)`.
2. **`Icon` is a glyph map, not an injected `<symbol>` sprite.** One module holds every glyph on the 24 px grid, and each `<Icon>` renders its own small inline `<svg>`. Nothing is written into the document, which keeps "no global side effects". The stroke uses `vector-effect: non-scaling-stroke`, so it is 1.5 px at every size. There are 18 glyphs: the 16 asked for, plus `chevron-down` (for `SelectInput`) and `info` (for `Notice`).
3. **The wipe & swap mechanics**
   - Hover styles apply only under `(hover: hover) and (pointer: fine)`; `:focus-visible` always applies. A tap therefore never leaves a wipe stuck.
   - Press uses the individual `scale` property, and the magnet uses `translate` driven by `--ia-mx` / `--ia-my`. The two combine without fighting over `transform`.
   - The magnet is plain pointer events plus a CSS transition (150 ms while moving, 400 ms spring back); there is no tween. It only runs for a mouse on a fine pointer, without reduced motion, and only on `lg`.
   - The 1 px border is a `::after` drawn above the fill, so a wipe never leaves a seam.
   - Loading locks the width by stacking the label and the loading label in one grid cell; nothing is measured.
   - Disabled is `--ia-placeholder` with `--ia-fg-3`: stone with ink-3 on light tones, as specified, and forest-3 with mist-2 on dark. Disabled controls are exempt from the contrast rules.
   - The arrow swap is a shared internal (`_shared/ArrowSwap`) keyed on a `data-ia-swap` host. Each arrow leaves in its own direction: `arrow-up-right` to (100 %, −100 %), `arrow-right` to the right, and so on. Other glyphs do not travel.
   - Under reduced motion the fill fades in place (opacity) and the arrow does not move.
4. **One action helper** (`_shared/action.js`) is used by `Button`, `TextLink`, `IconButton` and `Chip`.
   - `to` renders the provider's link, `href` a plain `<a>`, and anything else a `<button type="button">`. New-tab links get `rel="noopener noreferrer"`.
   - `disabled` is native on a `<button>`. On a link, or when `aria-disabled` is passed, the control stays focusable and every activation is swallowed.
   - `loading` sets `aria-busy` and swallows activations, including a form's implicit submit.
5. **`Col` breakpoints are `md` 768, `lg` 1024 and `xl` 1280.**
   - Every level is written resolved, as `--ia-col`, `--ia-col-md`, `--ia-col-lg` and `--ia-col-xl`, even when it only repeats the level below. Custom properties inherit, so a `Col` nested in another `Col`'s grid must never pick up its parent's values.
   - `span="full"` (the default) means `1 / -1`.
6. **Forms**
   - `Field` passes the id, `aria-describedby`, `aria-invalid` and `aria-required` to its control through context. It uses `aria-required`, not the native attribute, so no browser bubble competes with the form's own validation.
   - The error slot is always in the DOM (`hidden` when empty), so its id always resolves.
   - `group` renders a `<fieldset>` and `<legend>`, with the description on the fieldset, for `ChoiceChips`.
   - The controls forward the ref and the remaining props to the control element itself. `SelectInput`'s `className` goes to the wrapper that holds the chevron.
   - `ChoiceChips` are real radios covering each chip, so the browser supplies the arrow-key behaviour. The chosen chip also shows a tick, so the state does not rely on colour.
   - The words "required" and "optional" can be replaced (`requiredText`, `optionalText`).
7. **`Picture`**
   - The image moves through three states: `idle` (rendered, not yet checked), `pending` (hidden over the placeholder, no transition) and `loaded` (fades in over 400 ms after `decode()`). A file that is already complete never fades.
   - The placeholder is the `<picture>` element's background.
   - `fetchpriority` is written in lowercase, because React 18.2 does not know `fetchPriority`.
   - The fallback `src` is the 1080 px JPEG.
   - Art-direction `<source>`s carry their own `width` and `height`. The placeholder is always the default key's: an inline style cannot carry a media query.
8. **`Frame` parallax is capped at 6 % of the image's height.**
   - The image is rendered 14 % taller, 7 % above and below. The motion hook's `yPercent` is relative to the image itself, so 7 % of 114 % would be 7.98 % of the frame and would show an edge. 6 × 1.14 = 6.84 % ≤ 7 %. Below 1024 px the hook caps it further, at 4 %.
   - GSAP moves the `[data-m-media]` wrapper, while `ProjectTile`'s hover zoom scales the `<img>` inside it, so the two never fight.
   - `arch` uses `border-radius: 9999px 9999px 0 0`, which gives an exact semicircle at any ratio up to 2:1.
9. **`Logo`** finds the nearest `[data-tone]` in a layout effect, before the first paint, and gives the `<img>` no `src` until the tone is known, so the wrong file is never requested. A `MutationObserver` on that one element follows later tone changes, which the dock needs.
10. **`LineIcon` (an extra primitive)** renders a content icon from `public/images/inarch/icons/` inline. A fetch per name is cached for the session, and anything that is not an `<svg>` is rejected. Inline rendering is required for the icon to follow the tone. It is `LottieIcon`'s static fallback, and prompts 09 and 10 need static icons too.
11. **`LottieIcon`**
    - lottie-web's light build is loaded through a dynamic import only when the icon comes within 200 px of the viewport; the JSON is loaded at the same time.
    - The animation plays once at ≥ 50 % visibility. The static SVG is swapped out at that moment, so the icon is never blank at frame 0.
    - It re-tints per tone through the layers' `cl` classes, as the Lab's prompt 02 version did.
12. **`Accordion`**
    - On mount, and on `hashchange`, it opens the item named by the hash. Scrolling stays with ScrollManager.
    - Items that are open on arrival do not animate; items opened later raise their content.
    - ↑ / ↓ / Home / End move focus between headers.
    - The index column is a modifier class rather than `:has()`, which older Firefox and Safari lack.
13. **`ScrollMarquee`** uses `useGSAP` directly. GSAP is still registered only in `gsapSetup.js`, and the scrub token is `PARALLAX.scrub`. `useMotionScope` has no marquee attribute to drive it.
    - Its band is `overflow: hidden`, not `clip`, because axe recognises only `hidden` as clipping. It also has `contain: inline-size`, so its several-viewport-wide `nowrap` row cannot stretch a grid or flex track it sits in.
14. **`Portal` renders its children into the container in the same commit.** The container is created with `class="ia"` and `data-tone` already set, and it is attached in a layout effect, so it is in the document before any passive effect runs.
    - The first version rendered the children only after attaching. A dialog's own `useFocusTrap` therefore ran with an empty ref and never moved focus in. The Lab found this, and a regression test now covers it.
15. **The overlay hooks**
    - `useScrollLock` is the lead modal's technique, unchanged: the body fixed at the offset, restored only if the route is unchanged, and `scheduleRefresh()` on both edges. Two additions:
      - locks are reference-counted across callers;
      - the offset is restored with `behavior: 'instant'`, so the document's `scroll-behavior: smooth` cannot animate the jump.
    - `useFocusTrap(ref, active, { initialFocus, returnFocus, onEscape })`:
      - focus that lands outside the container (`focusin`) is pulled back in;
      - focus returns to the opener with `preventScroll`, and only if the opener is still in the document and visible.
16. **Tree-shaking.** `src/components/ui/package.json` declares `"sideEffects": ["*.css"]`. This was verified with a temporary probe (since reverted): importing only `Rule` from the barrel into the 404 chunk brought `Rule`'s CSS and JS and nothing else from the kit; lottie-web, `imageManifest` and the other primitives stayed out.
17. **The Lab shows hover, focus and press states with `src/lab/forceStates.js`.**
    - At run time, in development only, it copies every stylesheet rule that uses `:hover`, `:focus-visible`, `:focus` or `:active` into an attribute-selector twin (`[data-force-hover]` and so on).
    - Each copy goes into the same stylesheet and `@media` group, after the original rules of that group.
    - Nothing in the kit knows about it: the primitives simply forward `data-force-*` to their root.
    - States that live on an inner element (a chip's hidden radio, an accordion header) are shown live only.

### Deviations from the prompt

1. **`LabPage.jsx` gains only the frame view.** The section itself is added through `registry.js`, as prompt 01 designed.
   - The phone (390 px) and desktop (1280 px, scaled) frames are iframes of `/__lab?frame=primitives`, loaded on demand by a button, so `public-check` and axe do not crawl two extra app instances.
   - Inside the frames the legacy fixed header still shows, as in the Lab itself, until prompt 04.
2. **Extra pieces beyond the listed primitives:**
   - the `LineIcon` primitive (Decision 10);
   - the `chevron-down` and `info` glyphs (Decision 2);
   - the `_shared/` internals and `package.json`, and the `forceStates.js` Lab helper.
3. **Test infrastructure (`package.json` "jest", `setupTests.js`).** The listed tests could not run without these changes:
   - `react-router-dom` 7.12's `main` points at a `dist/main.js` that does not exist, and Jest 27 ignores `exports`. So `^react-router-dom$` and `^react-router/dom$` are mapped to their `dist` files.
   - GSAP's `gsap/ScrollTrigger` and `gsap/SplitText` entry files are ESM, so they are mapped to `gsap/dist/*.js`.
   - jsdom lacks `TextEncoder` (react-router builds one at import) and `matchMedia` (ScrollTrigger calls it at registration).
   - `@testing-library/user-event` resolves the top-level `@testing-library/dom` 10 while RTL patches its nested 9. The top-level copy is configured with RTL's `act`. The whole suite now runs with zero console warnings.
4. **`public-check` skips controls in a forced press state** (`[data-force-active]`). A forced `scale(0.98)` makes a 44 px `md` button measure 43.1 px, but a real press is transient. No live page ever carries that attribute.
5. **Disabled and skeleton fills use `--ia-placeholder`,** which is stone on light tones as specified, rather than a fixed stone: a stone block on forest would break the tone rule. On dark they are forest-3.
6. **The regression pass was driven with Playwright,** as in prompts 01 and 02. The script was kept in the session scratchpad. Request bodies were read from the intercepted requests.

### Evidence

- **`npm test -- --watchAll=false`:** 10 suites, **158 tests, all passing** (115 before + 43 new), with zero console warnings.
- **`npm run build`:** "Compiled successfully.", no warnings.
  - `main.828ab5e9.js` is 461,903 B (156,148 B gzip): the same size prompt 02 logged.
  - A local build of `71ead18` differs only in webpack module ids and chunk hashes, an artifact of its worktree resolving the symlinked `node_modules` through another path. The code is the same after normalising numbers.
  - Main CSS grows by 65 B gzip (15,825 → 15,890 B): the four tone variables.
  - There are 23 JS files, the same as after prompt 02. No production chunk contains the kit, the Lab, `forceStates`, lottie-web or any `data-ia-swap` / `data-accordion` code.
- **Parity:**
  - Calibration, baseline against baseline: admin 34/34, public 21/21 identical.
  - **Baseline against this branch: admin 34/34, public 21/21 identical.** No `/fonts/` request.
- **`public-check`, production build on PHP** (every route × 7 widths, plus reduced motion): **54/63 clean.** The 9 failures are the pre-existing legacy `/contact` contrast issue (prompt 01, Open item 7), identical to prompts 01 and 02.
- **`public-check --base http://localhost:3000 --routes /__lab`:** **9/9 clean.** That covers seven widths plus reduced motion at 390 and 1440: zero serious or critical axe violations, no overflow, no console errors, and every resting target ≥ 44 × 44.
  - Before the fix, axe flagged clipped marquee words at ≥ 1280 px (Decision 13).
- **No overflow that the legacy clipping could hide.** The legacy `html { overflow-x: hidden }` masks overflow from `scrollWidth`, so every element of the section was also checked against the viewport at 360, 390, 768, 1024, 1280, 1440, 1920 and an 844 × 390 landscape phone. Nothing reaches past the edge.
  - This check found the marquee's intrinsic width stretching a grid track (Decision 13).
- **Contrast, measured in Chromium on all four tones: 76 pairs, all passing.**
  - Primary label at rest: 13.27–15.86:1. On the hover fill: 5.77 (ivory), 5.17 (sand), 6.18 (paper), 7.74 (dark).
  - Secondary label on its hover fill: ≥ 13.27:1. Secondary border against the surround: ≥ 13.27:1.
  - Field borders: 3.42 / 3.06 / 3.66 / 5.54:1 against the surround, and ≥ 3.66:1 against the field.
  - Error text: 5.81 / 5.21 / 6.22 / 8.21:1. Placeholder: ≥ 4.94:1.
  - Focus ring against the surround: 5.77 / 5.17 / 6.18 / 7.74:1, and ≥ 6.18:1 against a field.
  - IconButton and Chip borders: ≥ 3.06:1. Hints: ≥ 7.3:1.
  - The ring sits 3 px off the control, so the only colour it touches is the surround. Against the focused primary's own accent fill it is 1:1 by the contract's design (see Open item 3).
- **Sizes:** field text 16 px; the smallest visible text 12 px (labels); no resting target below 44 × 44.
- **Interaction in Chromium** (29 checks, all passing):
  - **Hover and touch:** real hover wipes the fill up and swaps the arrow; it retracts on leave. On iPhone 13 emulation a tap leaves no stuck hover.
  - **Magnet:** follows the pointer by 5.9 px and springs back to 0.
  - **Dialog** (a Portal with the trap and the lock):
    - focus moves in, and Tab and Shift+Tab cycle;
    - Escape, the close button and the backdrop all close it, and focus returns to the opener;
    - the body is fixed at −73,355 px while open and restored to exactly 73,355; the container is removed.
  - **Keyboard strip:** Tab order is 1 to 8, each stop with the ring.
  - **Accordion:** Space opens an item, single-open closes the other, ↓ moves to the next header.
  - **Live form:**
    - an empty submit puts errors on name, mobile and service, focuses name and shows `role="alert"`;
    - an invalid email errors on blur;
    - a valid submit shows `aria-busy`, then a `role="status"` success notice.
  - **Reduced motion:** hover changes colour only (no transform, no arrow travel, no twin arrow); shutter covers rest off the image; the marquee is still; no Lottie plays.
- **Motion:**
  - **ScrollMarquee:** its track x follows the scroll (one band left, one right) and does not move during 3 s without scrolling.
  - **Shutter:** its triggers fire when scrolled into view.
  - **LottieIcon:** no player or JSON request at the top of the page. Near the icons, the `lottie_light` chunk and the JSONs load and all 8 play once.
- **60 fps at 4× CPU throttling** (Chromium CDP), hovering Button primary, Button secondary, IconButton and ProjectTile: the median and p95 frame are 16.7–16.8 ms. There is one long frame (33–50 ms) at the instant the hover starts (the style recalculation); everything after it is on 16.7 ms.
- **Frames:** the iframes report `innerWidth` 390 and 1280, with no overflow in either.
- **Regression pass** (production build on PHP, Playwright; 44 checks plus 14 route checks, all passing):
  - **Routes:** `/`, `/about`, `/expertise`, `/industries`, `/contact` and a nonsense URL at 390 and 1440 have the right titles and robots (`noindex` on the 404). `/expertise#e03` opens and scrolls.
  - **Modal:**
    - it opens from `header-cta`, `home-hero` and `expertise-e01`;
    - focus is trapped and scroll is locked;
    - it closes on Escape, the button, the backdrop and Back, and focus returns to the opener.
  - **Enquiries:**
    - one enquiry through the modal sends exactly the 21 frozen keys (`source: home-hero`, `state` empty, `status: new`), and the success state shows the first name;
    - the same mobile number through `/contact` returns `duplicate: true`, and "Already received!" shows.
  - **Admin:**
    - login and the dashboard (the new lead, 4 stat cards);
    - the leads page: search, all four filters, sorting, pagination, bulk select ("Delete Selected"), CSV export (contains the lead), CSV import ("Imported 0 leads (1 duplicates skipped)"), inline status change (saved: `contacted`), and the delete dialog (cancelled, the lead kept);
    - the detail page shows the name, mobile, email, interest, message, source and page URL; a note is added and the status changed (`consultation_booked`);
    - the Guidelines gate opens 4 distinct tabs, and logout works.
  - No console errors. All test leads were deleted; the store ended empty.
- **Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme … .env .env.example` prints nothing.
  - `App.jsx`, `index.js`, `public/index.html`, every page, shell component, data module, config, util and context show no diff.
  - Nothing outside `src/components/ui/`, `src/lab/` and the tests imports the kit.

### Open items

1. **Admin dashboard race (pre-existing, frozen; for the final report, prompt 20).**
   - Right after login the dashboard sometimes logs "[Admin] Synced n lead(s) from server" and still renders 0 everywhere. It reproduces on the baseline build.
   - Rate: 5 of 20 logins in one batch, 0 of 10 in another (this branch: 11 of 20 and 0 of 10; the code is the same).
   - A reload shows the data. The regression script retries the dashboard to absorb it.
2. **The admin sends its key in the `list` request's query string** (`admin_key=…`), so it lands in server and proxy logs. Pre-existing; add it to the go-live key-rotation item.
3. **Prompt 18:** decide how to read "focus ring ≥ 3:1 against the control" for the primary button. By the contract, the focus fill and the ring are the same terracotta; they never touch, because 3 px of surround separates them.
4. **Prompt 04:**
   - Wrap the routes in `<LinkProvider component={TLink}>`.
   - `Logo` follows a tone change on its nearest `[data-tone]` element, so the dock should change its own `data-tone` attribute.
   - `Portal` and the two hooks are ready for the index overlay.
5. **Prompt 05:**
   - Rebuild `LeadModal` on `Portal`, `useFocusTrap` and `useScrollLock`.
   - `Button` with `loading` / `loadingLabel` gives "Sending…" with `aria-busy`.
   - `Field` with `group` and `ChoiceChips` gives the budget field. The D-09 ranges belong in the data layer.
6. **Once prompt 04 adds `overflow-x: clip`,** `public-check`'s `scrollWidth` test stops seeing overflow at all. The legacy `html` already masks it today. Prompt 17 should add an element-extent check, like the one run here, to `public-check`.
7. **`LineIcon` fetches its SVG on mount, not lazily** (about 1 KB each, cached). Prompt 16 may defer it if a page shows many.
8. **`react-router-dom`'s missing `dist/main.js`:** if the package is upgraded, check whether the Jest `moduleNameMapper` entries are still needed.
9. **No VoiceOver or NVDA was available.** Accessibility was checked through axe, the heading order, names and live regions.
10. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-28 — Prompt 04: Global shell — dock navigation, footer, page transitions, favicon and meta

**Branch:** `claude/zen-meitner-5fu5jx`, from `585706b` (prompt 03 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`, served from `../inarch-baseline` on port 8081 for parity (removed afterwards).

**Starting state, confirmed:**
- Prompts 01–03 are done: tokens, base layer, `src/motion`, `SurfaceManager`, the QA scripts; `studio`, `services.js`, `credits.js`, the image manifest and the brand files (the prompt says "six files": `studio.logos` has six roles; `public/images/brand/` holds eight PNGs, the two lockups also at 800 px); the kit (`Button`, `TextLink`, `IconButton`, `Icon`, `Logo`, `LinkProvider`, `Portal`) and both overlay hooks.
- Owner decisions read from `00_INDEX.md` §12. None conflicts with the data in `src/data/`, so nothing needed reconciling. Applied here: D-15 (developer credit kept), D-22 (wordmark below 44 px: masthead on phones and tablets, overlay), D-03 (no email row), D-13 (no Icons8 credit: none ships), D-04 / D-14 (address and "From 10:00 AM" as they stand), D-05 (static absolute URLs carry the placeholder domain), D-17 (`/industries` leaves the navigation; its URL still works).

### Files

**Created**

| Area | Files |
|---|---|
| Shell | `src/components/shell/Masthead/`, `Dock/`, `IndexOverlay/`, `Footer/`, `Curtain/`, `RouteAnnouncer/` (each `.jsx` + `.module.css`) |
| Transitions | `src/components/shell/transition/TransitionProvider.jsx`, `TLink.jsx`, `usePageReady.js` (also exports `RouteMounted`) |
| Shell helpers | `src/components/shell/useSurfaceTone.js`, `src/components/shell/useMatchMedia.js` |
| Interim page | `src/pages/Pending/PendingPage.jsx`, `PendingPage.module.css`, `index.js` |
| Motion | `src/motion/revealGate.js` |
| Document CSS | `src/styles/inarch/document.css` |
| Icons | `public/legacy-icons/favicon.ico`, `favicon.png`, `apple-touch-icon.png` (byte copies of the baseline's, made before regeneration; `cmp` against `cc2fc52` is identical) |
| Tests | `src/data/__tests__/navigation.test.js`; `src/components/shell/__tests__/TLink.test.jsx`, `Footer.test.jsx`, `seoRoutes.test.js`; `src/motion/__tests__/revealGate.test.js` |

**Rewritten:** `src/components/layout/PublicLayout/PublicLayout.jsx` + `.module.css`; `src/data/navigation.js`; `scripts/generate-icons.js`; `scripts/generate-og.js`. Regenerated: `public/favicon.ico`, `favicon.png`, `apple-touch-icon.png`, `logo192.png`, `logo512.png`, `maskable-192.png`, `maskable-512.png`, `og-image.png`.

**Changed**

- `src/App.jsx`: `lazyWithPreload` (every lazy route, admin included, has a memoised `preload()`); the routes `/interior-design`, `/portfolio`, `/portfolio/:slug` (PendingPage); the public layout route wrapped in `TransitionProvider` + `LinkProvider component={TLink}`; `RouteMounted` inside `lazyRoute` and after the eager Home; the splash hide site also hides `#ia-initial-loader`. `ErrorBoundary`, `SectionLoader`, `ScrollManager`, `LeadModalWrapper`, `SEOHead`, the `.app` wrapper, the provider order, `/industries` and both admin routes are as they were.
- `src/config/seo.js`: site-level values from `studio`; `pages.interiors`, `pages.portfolio`, `pages.project`, `pages.pending`. The old pages' entries and `pages.admin` are untouched.
- `src/components/common/SEO/SEOHead.jsx`: the new routes; pending routes → `pages.pending`.
- `src/utils/hashScroll.js`: `HEADER_OFFSET` 90 → 32 (and its comment).
- `src/context/ThemeContext.jsx`: the one guard.
- `src/motion/useMotionScope.js` (the `data-m-now` gate), `src/motion/tokens.js` (`DUR_NAMED.overlayIn / overlayOut / curtainLift`), `src/motion/index.js` (exports).
- `src/components/ui/Icon/Icon.jsx`: an `arrow-up` glyph (for "Back to top").
- `src/styles/inarch/index.css` (imports `document.css` last) and `__tests__/tokens.test.js` (Deviation 4).
- `public/index.html`, `public/manifest.json`.
- `scripts/qa/_shared.js` (route discovery), `scripts/qa/parity.js` and `scripts/qa/README.md` (Deviation 5).
- `CHANGELOG.md`.

**Deleted:** `src/components/common/Header/`, `MobileMenu/`, `Footer/`. A search found no importer other than `PublicLayout` (App.jsx only named `MobileMenu` in a comment, now rewritten).

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css … public/api .env .env.example` prints nothing. The admin-bound values (`brandName`, `legalName`, `logo`, `LOGO_SIZE`, `expertiseTitles`, `pages.admin`, `getConfig()`) are unchanged.

### Decisions

1. **When is the incoming page "ready"?** Pages that call `usePageReady(ready)` decide; it *claims* the decision in a layout effect and signals in a passive one. Pages that do not (the old bodies) are revealed when their route has committed: `RouteMounted`, rendered *inside* each route's Suspense boundary (and after the eager Home), reports it from a passive effect, by which time any claim in the same commit is known. Every signal carries its pathname and only counts for the path the router was sent to, so a late signal from the outgoing page cannot lift the curtain early. The cap is 1200 ms from the router navigation.
2. **The routed page is keyed by pathname** (`<Outlet key={pathname} />`), so `/portfolio/a` → `/portfolio/b` (one route) mounts a fresh page and the transition waits for it.
3. **The lift starts two animation frames after "ready".** Measured at 4× CPU throttling: with an immediate lift, the legacy Home's first layout and its queued ScrollTrigger refresh landed in the first lift frame (167 ms at curtain −8 %). With the double rAF, every long frame of a transition falls while the curtain fully covers the page (curtain 0 %), plus one 50 ms frame at the click with the curtain still off-screen. A navigation id guards the deferred lift.
4. **Hero motion waits for the curtain** (`src/motion/revealGate.js`). The provider holds the gate before covering and releases it as the lift starts; `useMotionScope` builds its `data-m-now` tweens paused while held (so hidden start states apply) and restarts them with their delays on release. The gate is open on first load, back / forward and under reduced motion.
5. **Robustness rules.** A click while covering retargets; a click once covered navigates again under the same cover; a click while lifting re-covers from where the curtain is; a back / forward gesture (or any navigation that did not come through the provider) aborts a transition in progress; a 4 s watchdog always ends one. The curtain intercepts pointer clicks while it covers, which is intended. Ten rapid keyboard activations (which do reach links under the curtain), three rounds, always land on the last target with the curtain lifted.
6. **Focus and announcement after every navigation** — curtain navigations as the curtain lifts, every other navigation (old pages' plain router links, back / forward) after its commit; not on the first load and not for a fragment-only POP. The skip link moves focus to `<main>` itself instead of changing the URL fragment, which the router would report as a POP.
7. **Dock details.**
   - Tone is sampled at x = 4 px, outside the bar at every width, looking through `[data-shell-float]` layers.
   - While slid out it is `inert`, so focus can never land off-screen; keyboard focus inside it keeps it in place (a mouse click's focus does not).
   - "Write to us" on `/contact` scrolls to `#enquiry`, else (the old page, until prompt 13) to the page's form, focusing its first field; with neither it opens the modal.
   - Menu (dock) and Close (overlay) share one fixed width (98 px), so the CTA and WhatsApp sit in exactly the same place in both bars (measured equal at 320, 360, 390, 768). The compact CTA uses 10 px padding and an 8 px arrow gap so "START A PROJECT" fits from 360 px; below 360 the arrow gives way and the label may wrap to two lines.
   - The overlay's CTA also uses `dock-cta` (the prompt names only `dock-cta` and `footer-cta` for the shell).
8. **Masthead tone** = the deepest `[data-tone]` whose top is the top of `<main>`. Old page bodies have none → light, with a ground (Deviation 1).
9. **Overlay.** Visibility follows `data-open` in CSS (the focus trap runs before the animation effect, and cannot focus inside a `visibility: hidden` panel); GSAP moves it only. Its scroll region ends above the bottom bar, so rows never pass behind it in landscape. When it closes because the viewport crossed 1024 px, focus goes to the desktop dock's first control (the Menu button no longer exists).
10. **Footer.** The Talk group is the "contact block" the dock yields to (`[data-footer-contact]`). The lockup is an image, not a link (Explore already has Home). "Back to top" scrolls and moves focus to the masthead's home link.
11. **`<main>` has `overflow-x: clip`** (with a `hidden` fallback). The legacy Home marquee strip is 30 px wider than the viewport and relied on the old `body` clip, which the public document no longer has; `public-check` caught it at ≥ 1024 px. `clip` creates no scroll container, so sticky still works.
12. **`seoConfig.siteUrl` is now `studioUrl('/')`** — the serving origin until D-05 — instead of the Dulcey domain, so canonicals, `og:image` and schema URLs on every route (old pages included) point at the site actually serving them. The old pages' titles and descriptions are untouched, so at run time `/`, `/about`, `/expertise`, `/industries`, `/contact` and the 404 still read "… — Dulcey Lead Services" until their prompts; only the static `index.html` (and the three pending routes) read IN-ARCH. Title template `%s | IN-ARCH`; the page titles come from PDF §12.
13. **Icons.** Ivory `#F4EFE7` ink with the source monogram's alpha (no colour drift), on an opaque espresso tile; all seven files are RGB without alpha. Mark width: 80 % (16–48), 60 % (apple-touch), 64 % (any), 52 % (maskable: the 1.4 : 1 mark's corners sit inside the 80 % circle, which allows ≤ 65 %). For 16–48 px the alpha is blurred (σ 0.55 px at 4× supersampling) and steepened (× 2.6 − 30); three settings were compared side by side at 1× and 6×.
14. **Open Graph image** is a 256-colour dithered PNG: 193 KB instead of 658 KB, under the ~300 KB some messengers accept for a preview; the overlay leaves few tones to band.
15. **The IN-ARCH splash shows only under `html[data-surface="public"]`** (the prompt asks for "hidden under admin"): without JavaScript no surface is set, and the legacy behaviour is unchanged. Its mark is `loading="lazy"`, so the hidden splash on `/admin` never requests it, and the surface script preloads it on the public surface.
16. **The shell imports `src/motion/tokens`, `reducedMotion` and `revealGate` directly**, not the barrel: the barrel re-exports `useMotionScope`, which registers SplitText as a side effect and pulled it into the main bundle. After the change no production chunk contains SplitText.
17. **`lazyWithPreload`** memoises the import, so a warmed chunk is never fetched twice, and forgets a failed import so the ErrorBoundary's retry can try again.

### Deviations from the prompt

1. **The masthead lays a translucent ivory ground over old page bodies** (`[data-legacy]`: `--ia-bg` at 86 % with a 16 px backdrop blur). The prompt says the masthead has no background and is "light for legacy pages", but the old heroes were drawn for the old glass header, and at 1440 the "Patna, Bihar · phone" line sat on the dark part of the old Home photograph. It disappears by itself on any page whose first section has a `[data-tone]`; prompt 14 can delete the rule.
2. **Static `keywords` and `author` in `index.html` now read IN-ARCH** (the PDF §12 keywords; the studio's name). They are not in the prompt's list, but they were the previous client's brand strings in the public document's default meta.
3. **Static `og:image` / `twitter:image` use `https://SITE-URL-NOT-SET.invalid/og-image.png`** (D-05) instead of the Dulcey domain; SEOHead replaces both with the serving origin at run time.
4. **`tokens.test.js`** now allows `html[data-surface="public"]` as the selector prefix in `document.css` only, and expects six layers in `index.css`.
5. **QA harness.** `_shared.js` tests parameterised routes with a concrete sample (`/portfolio/:slug` → the first slug in `projects.js`), so `public-check` covers all three new routes. `parity.js` skips `#ia-initial-loader` in the digest **only while it is `display: none`** (always, on the admin): without this the four hidden splash elements shifted every index of the body-level digest (0 pixels differed). If the splash ever rendered on the admin it would be digested and fail.
6. **Extra files:** `useMatchMedia.js`, `revealGate.js`, the `arrow-up` glyph, and the tests listed above.
7. **The regression pass was driven with Playwright** (as in prompts 01–03), with request bodies read from the intercepted requests; the scripts stayed in the session scratchpad.

### Evidence

- **`npm test -- --watchAll=false`:** 15 suites, **204 tests, all passing** (158 before), no console warnings.
- **`npm run build`:** "Compiled successfully.", no warnings. Main JS 501,272 B (169,379 B gzip), against 461,903 / 156,148 after prompt 03: the whole shell, the kit pieces it uses, the overlay hooks and the transition. 24 JS files (the baseline has 23; +1 is PendingPage). No `.js` contains `__lab` or SplitText.
- **Admin parity, baseline against this branch: 34/34 identical**, 0 pixels and 0 digest differences, no `/fonts/` request (twice, on the final build). Calibration, baseline against itself: 34/34 (one earlier calibration run showed 2/34, harness noise on the baseline alone — the known dashboard race, prompt 03 Open item 1).
- **`public-check` (production build on PHP, 10 routes × 7 widths + reduced motion): 81/90 clean.** The 9 failures are the pre-existing legacy `/contact` contrast issue (prompt 01 Open item 7), identical to prompts 01–03. Before the `<main>` clip, `/` failed overflow at 1024–1920 (Decision 11).
- **`public-check --base http://localhost:3000 --routes /__lab`** (dev server): 9/9 clean. Dev console on the shell's states (overlay, hidden dock, two transitions, 390 and 1440): no warning, no error.
- **Document brand, measured before React mounts** (main bundle blocked):
  - Public `/` and `/portfolio`: title "In-Arch Architects & Interior Designer | Architects in Patna, Bihar", icons `/favicon.*`, both `theme-color` `#161E19`, the two font preloads with `crossorigin`, the IN-ARCH splash shown and the old one hidden.
  - `/admin/login` and `/admin/dashboard`: icons `/legacy-icons/*`, both `theme-color` `#0B0B0C`, title "Dulcey Lead Services — Beyond Business Support", old splash shown, IN-ARCH splash hidden; **no request** for any `/fonts/` file or the IN-ARCH mark. After mount: "Admin Panel — Dulcey Lead Services", `theme-color` `#FFFFFF` / `#0B0B0C` and Archivo applied — exactly the baseline's values.
  - `manifest.json` parses; name, short name, description (= `studio.blurb`), colours as specified; icon list unchanged.
  - Icon sizes: `favicon.ico` 16 + 32 + 48; `favicon.png` 32; `apple-touch-icon.png` 180; `logo192` / `maskable-192` 192; `logo512` / `maskable-512` 512; all opaque RGB. `og-image.png` 1200 × 630, 193 KB.
- **Interaction suite (Playwright, 27/27):** Menu ≥ 88 × 54 (the bar's inner height); overlay opens with `aria-expanded`, focus on "01 Home", Tab stays inside, scroll locked, dock out; Escape closes, focus back on Menu, scroll restored to the same offset; a row link → curtain → `/contact` at the top, focus on `<main>`, title announced, overlay closed, curtain hidden; "Write to us" scrolls to the form and focuses a field; a focused field on touch slides the dock out; desktop dock centred and ≤ 960 px (892 at 1440); a dock link covers, navigates, focuses and marks `aria-current`; back and forward without a curtain; dock dark over the footer and light again at the top; out at the footer's Talk block; yields to an injected `[data-primary-cta]`; slides out for the modal and comes back with focus on its CTA; reduced motion has no curtain. No page errors.
- **Overlay:** resizing 900 → 1100 px closes it, releases the lock and puts focus on the dock's "IN-ARCH — home"; at 844 × 390 the rows scroll above the bar.
- **Transitions at 4× CPU:** frames median 16.7 ms, p90 16.7–16.8 ms; long frames only under full cover (Decision 3).
- **Keyboard:** Tab from the top at 390 and 1440 on four routes: skip link → masthead → dock → page → footer, every IN-ARCH stop with its 2 px ring, and no focused control ever under the visible dock.
- **Sizes:** no horizontal overflow at 320, 360, 390, 768, 1024, 1280, 1440, 1920 or 844 × 390; the dock CTA label fits from 360 px (wraps at 320). Every target ≥ 44 × 44 at ≤ 768 px (`public-check`).
- **Deep links:** `/expertise#e07` typed, the old Home index row to `#e03`, and the footer's service link to `#e05` (through the curtain) each open their item and land 32 px from the top, at 390 and 1440.
- **Regression pass** (production build on PHP; 29/29):
  - all nine routes at 390 and 1440: one `h1`, one primary `nav`, `main` and `footer`; `index, follow` with a canonical on the old pages; `noindex, nofollow` and no canonical on the three pending routes and the 404; no console errors;
  - the modal from `home-hero`, `dock-cta` and `footer-cta`: focus in and trapped, closes on Escape and the button, scroll lock released, focus back on the opener;
  - an enquiry through the modal sends exactly the 21 frozen keys (`source: dock-cta`, `state` empty, `status: new`, `page_url` set); success shows the first name;
  - the same mobile through `/contact` (`source: contact-page`) returns `duplicate: true` and "Already received!" shows;
  - admin: redirect to login, login, dashboard with the new lead and its unchanged title, search, all four selects operated, sorting, CSV export (contains the lead), CSV import ("Imported 0 leads (1 duplicates skipped)"), bulk select, the delete dialog (cancelled), the detail page with name, mobile, email, interest, message, `dock-cta` and the page URL, a note added and the status changed (both persisted in the store), the Guidelines gate and its 4 tabs, logout; no page errors. Pagination was not exercised: the store held a single lead.
  - Every test lead (and the parity seeds) deleted afterwards: both stores empty.

### Open items

1. **Prompt 05:** the dock, the overlay (`dock-cta`) and the footer (`footer-cta`) call `openLeadModal`; the dock slides out while `isModalOpen`. Rebuild the modal on `Portal`; mark its submit button `data-primary-cta` only if it should make the dock yield (the dock is out while the modal is open anyway).
2. **Pages from prompt 06 on:** put `class="ia"` on the page root and `data-tone` on each section (the first one sets the masthead's tone and removes its legacy ground); call `usePageReady()` (pass `false` until the hero image has decoded if wanted); mark in-page primary buttons `data-primary-cta`; hero motion with `data-m-now` already waits for the curtain.
3. **Prompt 13:** give the enquiry section `id="enquiry"`; until then the dock's "Write to us" targets the old page's form.
4. **Prompt 14:** hoist `ia` to the layout root; remove `.masthead[data-legacy]`; switch body background / colour / font; decide whether `<main>`'s `overflow-x: clip` stays; the old `.initial-loader` and its preload. Public parity against `cc2fc52` is no longer meaningful (the shell changed by design); prompt 14's split proof needs its own baseline.
5. **Prompt 15:** remove the admin branch of the end-of-`<head>` surface script, `public/legacy-icons/` and the static `dls-mark-860.png` preload (its `<img>` in the hidden old splash still downloads on public routes). The manifest is already IN-ARCH for the whole origin (visible on `/admin` only if someone installs the site as an app from an admin page).
6. **Prompt 17:** `env(safe-area-inset-bottom)` cannot be emulated in headless Chromium; check the dock and the overlay bar on a real iPhone with a home indicator. Check 320 px (the dock label wraps to two lines there).
7. **Prompt 18:** restore the static JSON-LD, canonical and `og:url` / `twitter:url` once the domain is known; replace the placeholder image URLs; the old pages' SEO entries still carry Dulcey titles at run time until their prompts.
8. The legacy `/contact` contrast failure (prompt 01 Open item 7) remains until prompt 13.
9. No VoiceOver or NVDA in this session: landmarks, names, heading order and the live region were checked through the accessibility tree and axe.
10. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-28 — Prompt 05: Unified lead form and modal

**Branch:** `claude/beautiful-babbage-1qty05`, from `4579023` (prompt 04 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`, served from `../inarch-baseline` on port 8081 for parity (removed afterwards).

**Starting state, confirmed:**
- Prompts 01–04 are done: tokens and motion, `studio` with `studioTelHref` / `studioWhatsAppHref` / `studioMailHref`, `serviceTitles` and `SOMETHING_ELSE`, the `enquiry-sent` illustration and the "done" Lottie, the kit (`Button`, `TextLink`, `IconButton`, `Field`, `TextInput`, `TextArea`, `SelectInput`, `Notice`, `Portal`, `useFocusTrap`, `useScrollLock`), and the shell whose dock, overlay and footer call `openLeadModal('dock-cta' | 'footer-cta')`.
- Owner decisions read from `00_INDEX.md` §12. None conflicts with the data in `src/data/`, so nothing needed reconciling. Applied here: D-08 (phone required, email optional), D-09 (the default budget ranges, optional), D-19 (duplicates stay unstored; the brief goes to WhatsApp), D-03 (no email address: the form's Email link stays hidden), D-06 (the seven services as listed).

### Files

**Created**

| Area | Files |
|---|---|
| Payload | `src/utils/leadPayload.js` |
| Data | `src/data/enquiry.js` (service options, budget ranges) |
| QA | `scripts/qa/lead-flow.js` |
| Tests | `src/utils/__tests__/leadPayload.test.js`, `src/utils/__tests__/validators.test.js`, `src/components/common/UnifiedLeadForm/__tests__/UnifiedLeadForm.test.jsx`, `src/components/common/LeadModal/__tests__/LeadModal.test.jsx` |

**Rewritten in place** (same paths, same default exports): `src/components/common/UnifiedLeadForm/UnifiedLeadForm.jsx` + `.module.css`; `src/components/common/LeadModal/LeadModal.jsx` + `.module.css`.

**Changed**

- `src/utils/validators.js`: the name pattern is `[\p{L}\p{M}\s.'-]` with the `u` flag; adds `getRequiredMobileErrorMessage`, `getOptionalEmailErrorMessage` and `normalizeMobile`. The four original exports keep their behaviour and messages.
- `src/utils/webhookSubmit.js`: `CONTACT_PHONE = studio.phoneDisplay` (the import and that line; nothing else).
- `src/context/ModalContext.jsx`: comments only (the context contract). `src/App.jsx`: `context={modalConfig.context}` on `LeadModal`.
- `package.json`: `"qa:leads"`. `scripts/qa/README.md`: the lead-flow section. `CHANGELOG.md`.

**Deleted:** nothing. `src/utils/swalHelper.js` stays for prompt 14; nothing imports it any more, so no chunk ships sweetalert2.

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme … public/api .env .env.example` prints nothing. The admin-bound values (`brandName`, `legalName`, `logo`, `LOGO_SIZE`, `expertiseTitles`, `pages.admin`, `getConfig()`) are unchanged; `siteConfig.js`, `expertiseData.js` and `seo.js` have no diff.

### Decisions

1. **The draft records what the visitor typed, not what a CTA prefilled.** It is written only after a change event. Without this, opening the sheet from "Discuss Interior Design" and closing it untouched made the next, unrelated CTA open with that service selected (the first form test caught it). A CTA's valid prefill wins over a draft's service.
2. **A blur error is held while a button or link in the form is pressed** (`pointerdown` in the capture phase, released after the click), then shown. Found by reading the accessibility tree: with an invalid phone focused, a mouse press on "Send enquiry" made the phone error appear on mousedown, which pushed the button down 28 px, and the release landed off it — the click was lost. The old form had the same flaw. Keyboard and touch never hit it; nothing else changes.
3. **Sending:** the fields sit in a `<fieldset disabled>` (parity: controls disabled while sending); the submit button is not disabled but `loading` (`aria-busy`, "Sending…", presses swallowed), so it keeps focus. If disabling the fields dropped focus (Enter pressed in a field), it is put back when the result arrives.
4. **Duplicate and failure notices sit above the fields** ("above the untouched form") and are scrolled into view with `block: 'nearest'`; focus stays on the control that was used. Each new result remounts the notice, so a repeated failure is announced again. "Try again" lives in the error notice and keeps the notice (busy) until the next result.
5. **Honeypot** (`company_website`, visually hidden, `tabindex="-1"`, `autocomplete="off"`, inside an `aria-hidden` wrapper, last in the form so the dock's "Write to us" still focuses "Your name"). One addition: a value the browser's own autofill put there (`:autofill`) is not treated as a bot, so a person whose autofill profile has a company is never silently dropped.
6. **"+91"** is a visual prefix inside the field (`aria-hidden`), and the label carries a visually hidden "(+91)": the field reads "Phone (+91), required". Putting the prefix in `aria-describedby` read it after the error.
7. **Budget** uses an enabled empty first option, "Select a range", so the optional choice can be undone; the kit's `placeholder` option is disabled by design (right for the required service select).
8. **The message has no `maxLength`**: a paste longer than 500 characters is not truncated silently; the counter (from 400, `aria-describedby`, "412 of 500 characters used" for assistive technology) turns to the error colour and validation says "Please keep your message under 500 characters". Location and area are capped at 120 characters, the name at 50.
9. **Name messages** come from the form ("Please enter your name", "Please enter at least 2 letters", …) on top of `getNameErrorMessage`, whose own strings are unchanged. `getRequiredMobileErrorMessage` forgives spaces, dashes, "+91" and a trunk "0"; another country code is refused.
10. **`composeMessage`** ends with one full stop: "Area: 2,500 sq. ft." is not doubled.
11. **One greeting:** the form imports `WHATSAPP_GREETING` from `Dock.jsx` rather than repeating the sentence. The WhatsApp brief (duplicate / failure) is the greeting, "Name: …", "Service: …" and the composed message, one per line.
12. **Modal mechanics.**
    - It stays mounted for the 350 ms exit (`present` state, derived during render so the opening render already contains the dialog — the focus trap needs it in that commit); each opening remounts the form (`key`), so a new CTA's source and prefill always apply.
    - The animation runs in a layout effect, so the sheet never flashes in place before rising. Reopening mid-exit resumes from where it is.
    - The header is a fixed band above a scrolling body rather than `position: sticky` inside it: it looks the same, and `scrollIntoView` of a notice or a focused field is then never hidden under it.
    - `visualViewport` sets `--ia-kb` (the keyboard's height, 0 when pinch-zoomed), which lifts the sheet above an on-screen keyboard and shortens it.
    - `data-shell-float` is on the modal root, so the dock's tone sampling looks through the backdrop while the sheet leaves.
    - Focus opens on the heading (`tabindex="-1"`); the trap returns focus to the opener; `useScrollLock` restores the offset only on the same route and calls `scheduleRefresh()` on both edges.
13. **Success** shows the `enquiry-sent` illustration (120 px, decorative), an `h3` "Thank you, {first name}." (the dialog's heading is the `h2`; the old Contact panel's is an `h2` too), the number in the studio's grouping kept on one line, "Message us on WhatsApp" and, in the sheet, "Close" (`onClose`).
14. **Bundle.** Main JS 518,611 B (174,763 B gzip), against 501,272 / 169,379 after prompt 04 (+17.3 KB raw / +5.4 KB gzip): the form, the sheet and the kit's form fields, notice, heading and illustration are in the main bundle because `LeadModal` is rendered at the root, as before. The lazy sweetalert2 chunk is gone (23 JS files, against 24). No chunk contains `__lab`, SplitText or lottie-web in main.

### Deviations from the prompt

1. **Extra files and exports.** `src/data/enquiry.js` holds the service options and the D-09 ranges (prompt 03's log put the ranges in the data layer). `leadPayload.js` also exports `composeWhatsAppBrief`, `formatMobile`, `firstName`, `EMPTY_VALUES` and the key lists; `validators.js` also exports `normalizeMobile` (the old form's private helper, now tested); the form exports `DRAFT_KEY` and `MESSAGE_MAX`. A `LeadModal` test was added.
2. **One extra prop, `onClose`,** on `UnifiedLeadForm`: it shows "Close" in the success state (the sheet passes it; the Contact page does not).
3. **The sheet's header is fixed above the scroll region, not sticky inside it** (Decision 12).
4. **`lead-flow.js` does a little more than specified:** it also checks Escape, focus return and the scroll lock; it uses a second fresh number for the failure, so "Try again" ends in a stored lead rather than a duplicate; it selects "Residential Architecture" so the "Interested In" assertion proves a title the old Dulcey list never had; it deletes the test leads through the API with the admin key from `.env` (also when a step fails) rather than through the admin's delete dialog — the regression pass exercises that dialog.
5. **The regression pass, the modal checks and the accessibility-tree read were driven with Playwright** (as in prompts 01–04); those scripts stayed in the session scratchpad.

### Evidence

- **`npm test -- --watchAll=false`:** 19 suites, **251 tests, all passing** (204 before), no console output.
- **`npm run build`:** "Compiled successfully.", no warnings (sizes in Decision 14).
- **`node scripts/qa/lead-flow.js`:** **37/37** at 390 px (bottom sheet) and **37/37** at 1440 px (side panel), on the final build. The intercepted `?action=create` body had exactly the 21 frozen keys plus `project_location`, `project_area`, `budget_range`; `status: "new"`, `notes: []`, `activity[0].action: "Lead created"`, `organization: ""`, `state: ""`, `source: "dock-cta"`, the message "A three-bedroom flat … monsoon. — Project details: Location: Boring Road, Patna; Area: 1,850 sq. ft.; Budget: ₹25 – 50 lakh". The admin listed it with name, mobile and source, its detail page showed the interested-in value and the composed message, and "Interested In" offered "Residential Architecture". Duplicate on `/contact`: the notice, the WhatsApp brief and every value intact. Forced failure (`internetdisconnected`): the error notice with "+91 72928 31128", values intact, "Try again" stored the lead (`contact-page`).
- **`public-check` (production build on PHP, 10 routes × 7 widths + reduced motion): 81/90 clean.** The 9 failures are the pre-existing legacy `/contact` card-label contrast issue (prompt 01 Open item 7), the same as prompts 01–04; nothing from the new form. Re-run on `/` and `/contact` after the last change: the same.
- **The sheet at 360, 390, 768, 1024, 1280, 1440, 1920 and 844 × 390** (details open): no horizontal overflow, every control ≥ 44 × 44, smallest text 12 px (labels), sheet 92 % tall on phones (718 / 776 px) and a 520 / 560 px full-height panel from 768 / 1280. **Axe (wcag2a/aa, 21aa, 22aa) on the dialog: zero serious or critical** at every size, idle and with errors, and in the duplicate, failure and success states (API mocked, nothing stored) at 390 and 1440.
- **States:** duplicate and failure keep focus on the button and bring the notice into view; success moves focus to its heading.
- **Keyboard** (390, 1440): from the heading, Tab runs Close → name → phone → service → message → "Add project details" → Send enquiry → WhatsApp → Call → back to Close; it never leaves the dialog; every stop shows the 2 px solid ring. Escape, the close button and a backdrop click all close it and return focus to "Start a project".
- **Scroll lock:** opened at 1800 px, the body is fixed at −1800 px and the page does not move under the wheel; closed, it is back at exactly 1800, at 390 and 1440.
- **Reduced motion:** the sheet appears untransformed with the backdrop at full opacity, and Escape removes it at once.
- **Short viewport (390 × 420, a keyboard that resizes the page):** each focused field and the submit button are scrolled into the sheet's visible area.
- **On `/contact` (old page, new form):** tabbing through every field at 390 (touch) and 1440, no focused control is under the visible dock (on touch the dock slides away for a text field).
- **Accessibility tree:** the dialog is named "Tell us about your space."; each field is named with "required" or "optional"; an invalid field is `invalid` and described by its error ("Mobile numbers start with 6, 7, 8 or 9"); the notices are `status` / `alert` regions. Chromium does not surface `aria-required` on a native `<select>` as a property, but its name includes "required" (the kit's visually hidden marker).
- **Context:** an enquiry from the old Expertise accordion was recorded as `expertise-e02` (the old Dulcey title it passes was ignored by the prefill, as designed) and the dock's as `dock-cta`; both were confirmed in the admin.
- **Regression pass** (production build on PHP, Playwright; **54/54**, run again on the final build):
  - nine routes at 390 and 1440: one `h1`, `main` / `nav` / `footer`, `index, follow` on the old pages, `noindex` on the pending routes and the 404, no overflow, no console errors;
  - the modal from `home-hero` (old Home), `footer-cta`, `dock-cta` and `expertise-e03` (old accordion) at both widths: opens, focus inside, Escape closes, focus back on the opener;
  - admin: redirect to login, login, dashboard (the new lead in the recent table, stat cards, the 14-day trend, CSV export), search, all four filters (Status, Interested In, Source, Date Range), sorting, pagination, inline status change (saved), bulk select ("Delete Selected"), CSV export (contains the lead) and import ("Imported … duplicates skipped"), the delete dialog (cancelled, lead kept), the detail page (name, mobile, email, interested-in, message, source, page URL), a note added and the status changed (both saved), the Guidelines gate and its four tabs, logout; no page errors.
- **Admin parity, baseline against this branch: 34/34 identical**, 0 pixels and 0 digest differences; calibration (baseline against itself) 34/34.
- Every test lead and the parity seeds were deleted: both stores ended empty.

### Open items

1. **Prompt 13 (Contact):** place the `full` form in the new page and give its section `id="enquiry"`. Until then the form paints its own paper ground inside the old grey panel.
2. **Prompt 14:** delete `src/utils/swalHelper.js` and the `sweetalert2` package (nothing imports them now).
3. **Prompt 15:** the admin's fixed "Interested In" list (D-02). The new titles already appear there as stored values.
4. **Prompt 17:** check the sheet with a real on-screen keyboard on iOS Safari and Android Chrome (the `visualViewport` lift cannot be emulated headless) and the safe-area padding on a phone with a home indicator.
5. **Prompts 06–14 and 19:** every new CTA calls `openLeadModal('<page>-<place>', { service_interest, context: { label } })` with the names in the prompt's contract; nothing passes a `context` yet. `context.ref` is accepted and not stored (left for the measurement hook, D-18).
6. **Prompt 18:** a real screen-reader pass (none was available; checked through the accessibility tree and axe). Decide whether the kit's controls should also carry the native `required` (harmless under `noValidate`) so `<select>` exposes the required state as a property. Consider lazy-loading the sheet's body if the main-bundle budget needs the 5.4 KB gzip back.
7. The honeypot is the only bot measure; the create endpoint has no rate limiting (index §13).
8. No VoiceOver or NVDA in this session. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-28 — Prompt 06: Home — hero and opening

**Branch:** `claude/hopeful-dijkstra-cthvq9`, from `e354cd4` (prompt 05 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`, served from `../inarch-baseline` on port 8081 for parity (removed afterwards). The pre-change build (`e354cd4`) was kept in the session scratchpad and served on port 8090 for the seam comparison.

**Starting state, confirmed:**
- Prompts 01–05 are done: tokens, base layer, `useMotionScope`, the QA scripts; the image keys `home-hero-wide`, `home-hero-tall`, `home-intro`; `studio`, `services`, `studioContent`; the kit; the shell (masthead tone from the first section, the dock's `data-primary-cta` yield, transitions, `usePageReady`); the lead modal and the `home-hero` source.
- Owner decisions read from `00_INDEX.md` §12. None conflicts with the data in `src/data/`, so nothing needed reconciling. Applied here: D-10 (the hero `h1` is `studio.tagline`, derived at run time, so a changed tagline changes the hero), D-04 (city and region as they stand), D-06 (the seven services in the schema). No new content gap was found, so `00_INDEX.md` is unchanged.

### Files

**Created**

| Area | Files |
|---|---|
| Sections | `src/pages/Home/sections/ManifestoSection.jsx` + `.module.css` |
| Tests | `src/pages/Home/__tests__/HomeOpening.test.jsx` (12 tests) |

**Rewritten** (same paths and default exports): `src/pages/Home/HomePage.jsx` (the `ia` opening, then a sibling wrapper without `ia` holding the four old sections in the old `styles.page` reset); `src/pages/Home/HomePage.module.css` (the same one rule, new comment); `src/pages/Home/sections/HeroSection.jsx` + `.module.css` (the old 700-line stylesheet is gone).

**Changed**

- `src/motion/useMotionScope.js`, `tokens.js`, `index.js`: `data-m="settle"`, `data-m="words"`, `data-m-rise`; `DUR_NAMED.heroSettle`, `SETTLE`, `WORDS` (Decision 5).
- `src/data/studioContent.js`: `heroDisciplines` (PDF §10 A) and `homeStatement` (PDF §2, the second About sentence without "The practice believes that"), both also on the default export. `src/data/siteConfig.js`: `studio.principal.title: 'Principal Architect'` (additive; no admin-bound value touched). `src/data/__tests__/content.test.js`: two tests that tie both to the PDF wording.
- `src/config/seo.js`: `pages.home` (title, description, keywords); `services.items` from `services.js` with `/expertise#e0N` URLs and the list renamed "Services"; `organization.knowsAbout` was already `serviceTitles` (prompt 04). Header comment updated.
- `public/index.html`: the `/`-only preload script now preloads the two art-directed AVIF sets and the italic Fraunces face (Deviation 4); the static `keywords` meta matches the new Home entry (Deviation 5).
- `scripts/qa/parity.js` + `scripts/qa/README.md`: the Iconify fallback hosts are blocked too (Deviation 9).
- `CHANGELOG.md`.

**Deleted:** `src/pages/Home/sections/MarqueeStrip.jsx`, `MarqueeStrip.module.css`, `WhoWeAreSection.jsx`. A search found no other importer. `marqueeItems` in `industriesData.js` is now read by nothing public (prompt 11 deletes that file).

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing. The four old sections and their stylesheets, `expertiseData.js`, `industriesData.js`, the shell, `App.jsx` and every admin-bound value show no diff.

### Decisions

1. **The hero `h1` is set at Fraunces's display optical size, `opsz` 144** (`font-variation-settings` on the `h1` only). With `font-optical-sizing: auto` the two lines cannot hold at the type table's sizes: measured with the shipped WOFF2 at weight 300 and −0.02em, "Shaping experiences." is 8.207 em at the auto optical size (368 px at 45.12 px, against 319.5 px of column at 360) and 6.701 em at `opsz` 144 (302 px). "Designing spaces." is 7.428 / 6.037 em. With 144 the `h1` is two lines from 340 px up, at exactly the table's sizes (Evidence). 144 is the master Fraunces draws for display, and from 1280 px auto would already pick 111–136, so the headline looks the same on every device.
2. **The scrim is anchored to the copy, not to the section's height.** The client's photograph is bright (white ceiling, white stone floor), and the copy's share of the screen varies from about 60 % (390 × 844) to 75 % (1440 × 900), so percentage stops alone cannot hold 4.5:1 everywhere. Two layers, both forest `#161E19`:
   - `.veil` over the photograph: the prompt's gradient with its lower stops relaxed (phones `.62 → .18` at 34 %, then `.18`); from 768 a denser top band for the masthead (`.66 → .50` at 88 px / `.80 → .72` at 104 px from 1024, where the masthead carries text).
   - `.copy::before`, full-bleed behind the copy block: transparent `--hero-fade` (140 / 180 / 200 px) above the eyebrow, then `.74` at the eyebrow, `.84` at 62 %, `.92` at the bottom.
   - The binding constraint is the terracotta-300 accent line: over a white pixel it needs ≥ .70 forest for 3:1. The photograph therefore reads dark at desktop (see Open item 3).
3. **"After the first line lands" = 0.65 s.** The lines start at 0.15 s and run 1.0 s on `expo.out`, which has covered 97 % of its travel 0.5 s in. The eyebrow, lede, actions and meta then rise in that order, 0.08 s apart (0.65, 0.73, 0.81, 0.89 s).
4. **The hero's rise is 24 px at every width** (`data-m-rise="24"`), as the prompt says, instead of the contract's 40 px from 1024.
5. **Three additions to `useMotionScope`**, so the sections stay one hook each, driven by attributes:
   - `data-m="settle"`: scale 1.08 → 1, `DUR_NAMED.heroSettle` 1.6 s, `power3.out` (the index's named "image settle 1.6 s in the Home hero"). Gated like every `data-m-now` effect, so after a curtain it starts as the curtain lifts.
   - `data-m="words"`: SplitText words (`aria: 'auto'`, headings only), opacity 0.25 → 1, staggered, scrubbed from `top 80%` to `top 35%`, **once** (Deviation 2). No `autoSplit`: word boxes do not change with the width.
   - `data-m-rise`: a per-element rise distance.
6. **Hero drift.** `data-m-parallax="7"` moves the `[data-m-media]` layer by `yPercent` of itself, so that layer is 17 % taller than the section (`inset: -8.5% 0`): 7 % of 117 % is 8.19 % of the section, no edge ever shows. The hook caps it at 4 below 1024. The settle scales an inner layer, so the two transforms never share an element.
7. **The statement's photograph uses `Frame` with `parallax` (6).** The kit expresses drift as a share of its 1.14× image: 6 % of the image is 6.84 % of the frame — the ±7 % asked for, the largest the kit allows without showing an edge.
8. **`usePageReady(heroReady)`**: the page is ready once the hero photograph has loaded (a layout-effect check catches a cached or preloaded file before React can hear its load event). The provider's 1200 ms cap still applies. Arriving from `/about` the curtain therefore lifts onto a finished photograph.
9. **The tagline is split and sentence-cased at run time** (`taglineLines`, exported and tested): one sentence per line, Title-cased words after the first lowered, acronyms kept. The last sentence is the one `<em>`. `studio.tagline` → "Designing spaces." / "Shaping experiences.".
10. **Meta, by width.** Phones: one caption line, principal · place (the role and the three words hidden). Tablet: a row of labels under a hairline. Desktop: a right-aligned stack in columns 10–12 with hairlines, bottom-aligned with the buttons. On desktop the three discipline words stack one per line, because a wrapped dot-separated row led its second line with a dot. Hairlines use `--ia-line-strong` (`#8E958D`): the dark tone's `#28342E` vanishes over the scrim.
11. **Statement layout.** Desktop rows are `auto 1fr`: the photograph spans both rows (starting 96 px below the eyebrow) and the second row absorbs its height. Without it both rows grew and the paragraph sat 128 px below the statement. The section is a light `Section` named "The practice" (its eyebrow; the `h2` is a 23-word sentence, too long as a landmark name).
12. **Both sections are named regions:** the hero by its `h1` (`aria-labelledby`), the statement by `aria-label`.
13. **No image is invented and no fact is hard-coded:** names, the role, the place and the three words come from `studio` / `studioContent`; the eyebrow's "Patna" is `studio.address.city`.

### Deviations from the prompt

1. **`opsz` 144 on the hero `h1`** instead of `font-optical-sizing: auto` (Decision 1). Without it the `h1` is three lines at 360 and 390 at the type table's size.
2. **The statement's words fill once.** A scrubbed tween runs backwards, so scrolling up faded the words to 25 % again. That is poor for someone scrolling back to re-read, and axe flagged it as a serious `color-contrast` failure on every width (`public-check` scrolls down and back). `once: true` keeps the scrub on the way down and retires the trigger at full opacity, like every other reveal ("ScrollTrigger … once").
3. **The LCP element is the hero's lede, not the photograph.** Chromium 158 (the session's browser) does not report an `<img>` that covers the whole viewport as an LCP candidate — Chrome documents this ("images that occupy the entire viewport are likely background"). Measured in a static probe: the same AVIF at 100 % of the viewport gives no entry; at 99 % height it is the LCP. A full-screen hero cannot be the reported LCP, and insetting it by a pixel to game the heuristic was rejected. What was verified instead: the photograph is fetched from the preload (initiator `link`) at ~205 ms and finished at ~680 ms, long before `main.js` finishes (~1300 ms), and it is on screen at mount (median 2.0 s at Fast 4G / 4× CPU, 390 px, DPR 3); the reported LCP (the lede, when it rises) has a median of 2.35 s, under 2.5 s. See Evidence and Open item 2.
4. **The italic Fraunces face is preloaded on `/`** in the same route-guarded script. The hero's accent line is italic; without the preload its face arrived after mount and the swap could reflow the headline.
5. **The static `keywords` meta in `index.html`** (the boot-time copy of the Home entry, written by prompt 04) loses "Best architects in Patna" and gains "Modern house elevation design", so it matches `pages.home` exactly.
6. **The service schema's `name` is "Services"** (was the Dulcey "Areas of Experience"), since its items are now the seven services. `/expertise` shares the entry and now lists the seven services too, as the prompt intends.
7. **From 1024 to 1279 px the two hero buttons run past column 5** into the empty columns 6–7 (one row, no shrinking). Columns 1–5 are 373 px wide at 1024 and the two buttons need 471 px; wrapped, the labels broke into three lines. From 1280 they fit in 1–5.
8. **Extra pieces:** the test file, `taglineLines`, `HERO_TITLE_ID`, `heroDisciplines`, `homeStatement`, `studio.principal.title`.
9. **`scripts/qa/parity.js` now also blocks `api.simplesvg.com` and `api.unisvg.com`.** Iconify falls back to them when `api.iconify.design` is refused; both answer from this container, so the first comparison run had the four Guidelines tabs at 768 showing tab icons on the baseline side only (4/34 differing, every difference the icon strip at y 171–201). With the hosts blocked, calibration and comparisons are clean (Evidence). The admin code has no diff.
10. **The regression pass and the measuring probes were driven with Playwright** (as in prompts 01–05); the scripts stayed in the session scratchpad.

### Evidence

- **`npm test -- --watchAll=false`:** 20 suites, **265 tests, all passing** (251 before + 12 Home + 2 content), no console output.
- **`npm run build`:** "Compiled successfully.", no warnings. Main JS 586,469 B (192,521 B gzip), against 518,611 / 175,178 after prompt 05 (+17.3 KB gzip): the image manifest that `Picture` reads (71.6 KB raw, ~8.9 KB gzip), SplitText (~3.7 KB gzip) and the motion hook, kit primitives and two sections (~4.7 KB). No new package. 23 JS files, as before; none contains `__lab`.
- **`h1`, measured** (font size / lines): 360 → 45.12 px / 2; 390 → 47.28 / 2; 768 → 74.50 / 2; 1024 → 92.93 / 2; 1280 → 111.36 / 2; 1440 → 122.88 / 2; 1920 → 136 / 2; 844 × 390 → 79.97 / 2; also 340 → 44 / 2. At 320 it is three lines (Open item 4).
- **Contrast over the photograph, worst pixel** (text hidden, each text run's box sampled, at scroll 0, 20 % and 40 % of the hero, 360 × 640 to 1920 × 1080 and 844 × 390; 110 runs): all pass. Ivory text ≥ 7.41:1 (eyebrow 7.41–10.45, first `h1` line 7.45–8.75, lede 9.02–9.79, ghost label 10.18–12.13); mist meta ≥ 5.83:1; the terracotta-300 accent line 4.21–4.46:1 (needs 3); the masthead line over the hero ≥ 4.94:1 ("Patna, Bihar" at 1920).
- **Performance** (production build on PHP, 390 px, DPR 3, Fast 4G, 4× CPU, cache off; 5 runs): LCP median **2352 ms** (2304–2360; the lede, Deviation 3); the photograph on screen median 2003 ms; CLS **0** in every run over a full wheel scroll; one hero file per load (`home-hero-tall-1080.avif`, 64 KB, initiator `link`, 202–228 → 667–689 ms; `main.js` 193–213 → 1296–1315 ms). `/about` and `/contact` request neither the hero nor the italic face; arriving at `/` from `/about` requests exactly one hero file.
- **Motion:** sampled every frame from mount (1440): the photograph 1.08 → 1 by ~1.4 s of wall time (the first ~150 ms of GSAP time pass during start-up work, under the splash); the lede's rise starts ~0.65 s in. All rises end at opacity 1 / 0 px; lines at 0. Resizing 1440 → 1024 → 390 at 350 ms: lines landed, masks intact, two lines. Reduced motion: no SplitText, no transform, nothing translucent except the buttons' resting hover fills. After a curtain (`/about` → dock "IN-ARCH — home"): the settle starts as the curtain lifts and finishes. The statement: 25 % at 85 % and 80 %, filling in order at 57 %, 100 % by 35 %, still 100 % at 20 % and when scrolled back.
- **60 fps at 4× CPU**, scrolling through both sections 12 px per frame: 390 px 161 frames, max 16.8 ms; 1440 px 154 frames, median 16.7 ms, 3 frames at 33 ms (the statement photograph's lazy decode).
- **The dock:** secondary (`data-yield`) while the hero's "Start a project" is visible at 768–1920; primary again once the hero has scrolled away; always primary below 768 (the hero has no primary there).
- **Hero actions:** at 1440 and 768, Enter and Space on "Start a project" open the sheet with "From: Home — hero"; Escape returns focus to it; the stored lead has `source: "home-hero"`, all 21 frozen keys plus `context_label`. At 390 "View selected work" goes through the curtain to `/portfolio`.
- **The seam:** the four old sections' `outerHTML` is byte-identical before and after at 390 and 1440, except the legacy glow's scroll-derived parallax offset (−2.8348 % vs −2.8308 %: the page above is a different height). Captured with the first old section snapped to a whole-pixel offset in both builds, 7 of 8 captures are identical within ±2 levels; the eighth (`WhoWeServe` at 1440) differs in 23 channel values (≤ 20 levels) on two card-corner edges.
- **`public-check` (production build on PHP, 10 routes × 7 widths + reduced motion): 81/90 clean.** The 9 failures are the pre-existing legacy `/contact` card-label contrast (prompt 01 Open item 7), the same as prompts 01–05. `/` is 9/9: no console errors, no failed requests, no overflow, zero serious or critical axe violations, every target ≥ 44 × 44 at ≤ 768 px.
- **`node scripts/qa/lead-flow.js`:** 37/37 at 390 and 37/37 at 1440.
- **Keyboard** (390 touch, 1440): skip link → masthead → dock → hero ("Start a project" from 768, "View selected work") → "Discover the studio" → old sections → footer; every stop has a 2 px ring (terracotta-300 on dark, ivory on the ghost button as the kit defines, terracotta-700 on light, the old pages' red on the old sections); no focused control is ever under the visible dock.
- **Accessibility tree:** one `h1` ("Designing spaces. Shaping experiences.", kept as one label by SplitText), then `h2`s in order; `header`, `main`, three `nav`s and `footer`; the two new sections are named regions; both photographs have their manifest alt text.
- **Admin parity, baseline against this branch:** calibration 34/34; with the fallback hosts blocked, three comparison runs: 34/34, 33/34, 34/34. The 33/34 run's one difference is `dashboard-768`, where the **baseline** "never showed the seeded leads" — the pre-existing dashboard race (prompt 03 Open item 1).
- **Regression pass** (production build on PHP, Playwright; **55/55**): nine routes at 390 and 1440 with the right titles and robots (Home "In-Arch Architects & Interior Designer | Architects in Patna, Bihar" with the 7-service schema; `index, follow` on the old pages; `noindex` on the pending routes and the 404), one `h1`, landmarks, no overflow, no console errors; `/expertise#e03` opens and lands; the old wrapper is outside `ia`; the expertise rows link to `#e01`…`#e10` and one lands on `#e03`; the sector cards link to `/industries`; the closing CTA dials the legacy number and opens the sheet (`home-cta`, an enquiry stored); the sheet from `home-hero`, `dock-cta`, `footer-cta` and `home-cta` traps focus, closes on Escape, returns focus and unlocks scroll; admin with 12 leads: redirect to login, login, dashboard counts and the new lead (title unchanged), dashboard CSV export, search, all four filters, sorting both ways, pagination (11–12 of 12), inline status (saved), bulk select and its cancelled dialog, CSV export and import ("Imported 0 leads (12 duplicates skipped)"), row delete (Cancel keeps, Delete removes), the detail page with every field, a note and a status change (both saved), the Guidelines gate and its four tabs, logout; no page errors.
- Every test lead and the parity seeds were deleted: all stores ended empty (`public/api/data/` was never created).

### Open items

1. **Prompt 07:** replace the four old sections and delete them with the wrapper and `HomePage.module.css`. The seam is visible until then, as expected. The old closing CTA still dials the Dulcey number from the legacy config.
2. **Prompt 18:** under Chrome's full-viewport heuristic the reported LCP on `/` is text (the hero's lede, when it rises), median 2.35 s at Fast 4G / 4× CPU — about 0.15 s inside the budget, and set mostly by the main bundle's execution (mount ≈ 2.0 s). Prompt 14's MUI split should move mount earlier. If the budget needs more: the image manifest (~8.9 KB gzip) now ships in the main bundle because Home is eager; a per-route manifest would remove it. `perf-check.js` should measure the hero photograph's paint as well (Element Timing needs `elementtiming` on the `<img>`, which `Picture` does not forward today).
3. **Prompt 16:** the hero photograph reads dark on desktop. The copy covers ~70 % of the hero's height and the accent line (terracotta-300 at ≥ 3:1) needs ≥ .70 forest over the white panel. Lighter is only possible with a darker or differently cropped photograph, or less copy over the bright panel.
4. **Prompt 17:** at 320 px the `h1` is three lines ("Shaping / experiences."). The 2xl step's floor is 44 px, where the accent line measures 295 px against 282 px of column. Two lines there would need a lower floor for the step below 360 px (a token change).
5. **Prompt 19:** at 1024–1279 the hero's two buttons extend past column 5 (Deviation 7); check it reads well in the CTA review.
6. No VoiceOver or NVDA in this session: the accessibility tree and axe were checked instead. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-28 — Prompt 07: Home — remaining sections

**Branch:** `claude/beautiful-keller-h7no39`, from `596b45c` (prompt 06 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`, served from `../inarch-baseline` on port 8081 for parity (removed afterwards). The prompt-06 build (`596b45c`) was built in a scratchpad worktree and served on port 8090 for the byte, LCP and frame comparisons.

**Starting state, confirmed:**
- Prompts 01–06 are done: `HomePage` rendered the hero and the statement inside `ia`, then the four old sections in a non-scoped wrapper; the kit (`Section`, `ProjectTile`, `FactList`, `IconButton`, `TextLink`, `LineIcon`, `Rule`), `useMotionScope`, the shell (dock yield on `[data-primary-cta]`, `TLink`, `usePageReady`), the lead modal with `context.label`, and the data (`projects`, `services`, `process` with `phases`, `studioContent`, `studio`).
- Owner decisions read from `00_INDEX.md` §12. None conflicts with the data in `src/data/`, so nothing needed reconciling. Applied here: D-11 (the principal block is typographic: no portrait, quotation, registration number or years), D-07 (tiles show no location, year, area or client), D-06 (the seven services as listed), D-03 (no email link in the closing), D-17 (`/industries` is no longer linked from Home and still resolves). No new content gap was found, so `00_INDEX.md` is unchanged.

### Files

**Created**

| Area | Files |
|---|---|
| Sections | `src/pages/Home/sections/SelectedWorkSection`, `StatementSection`, `ServicesIndexSection`, `HowWeWorkSection`, `PrincipalSection`, `ClosingSection` (each `.jsx` + `.module.css`) |
| Tests | `src/pages/Home/__tests__/HomeSections.test.jsx` (15 tests) |

**Rewritten:** `src/pages/Home/HomePage.jsx` (one `ia` root, eight sections).

**Changed**

- `src/data/studioContent.js`: `homeBelief` (PDF §10 B: "every space tells a story", and "Residential · Commercial · Interiors" from the second sentence), `homeCredentials` (PDF §3: the three lines, as label / value), `homeClosing` (PDF §10 E in sentence case); all on the default export. `src/data/__tests__/content.test.js`: three tests tying them to the PDF wording.
- `src/components/ui/Frame/Frame.jsx` + `.module.css`: `ratioLg` (Deviation 1). `src/components/ui/ProjectTile/ProjectTile.jsx`: `ratioLg`, `art`, `rise` (Deviation 1).
- `src/motion/useMotionScope.js` (`linesClass: 'ia-split-line'`, exported `SPLIT_LINE_CLASS`) and `src/styles/inarch/type.css` (`.ia-split-line-mask`) — Deviation 2.
- `src/config/seo.js`: a comment on the Home entry only (Decision 12).
- `CHANGELOG.md`.

**Deleted:** `src/pages/Home/sections/BeliefSection.jsx` + `.module.css`, `ExpertiseIndexSection.jsx` + `.module.css`, `WhoWeServeSection.jsx` + `.module.css`, `ClosingCtaSection.jsx` + `.module.css`; `src/pages/Home/HomePage.module.css`. A search found no other importer of them; nothing imports `marqueeItems` or `homeTaglineFor` any more (`expertiseData.js` and `industriesData.js` stay for the old Expertise and Who We Serve pages and the admin). `src/animations/` and `src/styles/layout.module.css` lose their Home consumers but are still used by the old About and Expertise pages (prompt 14 retires them).

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing. `siteConfig.js`, `expertiseData.js`, `industriesData.js`, `webhookSubmit.js`, the shell and `App.jsx` show no diff; every admin-bound value is unchanged.

### Decisions

1. **The tiles' index is the project's portfolio number** (02, 05, 07), not 1–3: it is the same number the portfolio listing and the case study will show. The row's counter counts positions ("1 / 3") separately.
2. **The swipe row.**
   - Full-bleed (`margin-inline: -gutter`, the leading gutter as padding, `scroll-padding-inline: gutter`), `scroll-snap-type: x mandatory`, `overflow-y: hidden`, `overscroll-behavior-x: contain` (no back-swipe at the ends; vertical gestures still reach the page), scrollbar hidden.
   - A trailing `::after` spacer (`100% − tile − gap` of the row's content box) lets every tile — the last one too — come to rest on the gutter, so each step is exactly one tile (320 px at 390, 362 px at 768). Without it the 768 px row had only two snap positions for three tiles.
   - The counter is computed from the scroll position (nearest tile start, rAF-throttled, also on resize), so finger, buttons and keyboard focus all update it. It is a polite, atomic live region whose visible text ("1 / 3") is `aria-hidden` and whose announced text is "Project 1 of 3".
   - Previous / next use `aria-disabled`, not `disabled`, at the ends: a native disabled button would drop keyboard focus to `<body>` the moment the last press disables it. Activation is swallowed by the kit.
   - The row has 8 px block padding so the tiles' focus rings (3 px offset) are not clipped by the scroll box.
   - Buttons scroll with `behavior: 'smooth'`, or `'auto'` under reduced motion.
3. **Desktop tiles:** B and C are 4:5 below 1024 (the row) and 3:2 from 1024, with the 3:2 cover (`cover.wide`) art-directed in at the same width, so the frame and the crop change together. C's "96 px below A's bottom edge" is a second grid row with `margin-top: 96px` and `row-gap: 0`: A (5 columns, 4:5) is always taller than B (6 columns, 3:2) plus its 128 px offset — 1.25·w₅ against 0.67·w₆ + 128 at every width from 1024.
4. **The ledger.** Phones: the number beside the title's first line, the tagline under the title, the arrow on the right; tablet the same, wider; desktop titles at display-md (weight 300 from 1177 px, as `type.css` does); from 1280 the tagline moves beside the title (`display: contents` on the text block, columns `4rem 1.7fr 1fr 20px`). The row is a kit link (`useLinkComponent`), so it gets the curtain and chunk preloading.
5. **The ledger preview** is rendered only while `(min-width: 1024px) and (hover: hover) and (pointer: fine)` matches (`useMatchMedia` from the shell), so on touch its seven icons are never requested. The slot (columns 10–12) is always reserved and `position: sticky` at mid-screen, the seven 160 px icons are stacked absolutely and cross-fade on `opacity` (240 ms). A row shows its icon on `pointerenter` and `focus`; leaving the ledger with the mouse, or focus leaving it, clears it. Measured: no row moves by a pixel.
6. **How we work.** The phase numerals are `display-md` in `--ia-accent-display` (terracotta-500 on sand, 3.36:1 — large text, ≥ 26 px at 360). Tablet (unspecified) is two by two with the second column 24 px lower. Each step title is `nowrap`, so "Design Development" never splits; the accent "detail-oriented" is `nowrap`, because without SplitText (reduced motion) the balanced headline broke at its hyphen. "See the full seven-step process" derives "seven" from `processSteps.length`; the services lede keeps the prompt's "Seven" verbatim, and a test ties it to `services.length`.
7. **The principal.** The `h2` is `studio.principal.name` split at its last word ("Ar. Mohammad *Hassanuddin.*"), the label `studio.principal.role`, the facts a `FactList` of `homeCredentials` (two pairs share the term "Registered Architect", so each carries a `key`). On desktop the facts column starts at the top of the name (the eyebrow's line plus its margin), so its first rule lines up with the name's cap line.
8. **The closing clears the dock.** Its bottom padding is `max(--ia-section-y, --ia-dock-clearance + 24 px + safe area)`. With the band's foot at the screen's foot the last link is 53 px above the dock at 390 (it would have been about 16 px with the standard 83 px padding) and 95 px at 1440. The section is otherwise sized by `min-height: 70svh`, with the copy at its foot (bottom-left on phones, columns 1–8 on desktop). WhatsApp uses `WHATSAPP_GREETING` from `Dock.jsx` (one greeting site-wide) and opens in a new tab; the call link reads "Call " + `studio.phoneDisplay`.
9. **The belief's 48 px rule uses `--ia-line-strong`** (mist-2, 5.54:1 on forest): the dark tone's own hairline (forest-3) all but disappears at that length. It draws from the left (`data-m="rule"`), `aria-hidden`.
10. **No business fact is typed into a component.** The project slugs are listed once (`FEATURED_SLUGS`) and every href, title, category and image comes from `projects.js`; `/expertise#e0N` comes from each service's `id`; the Interior Design link label from `NAV_LINKS`; the name, role, phone and WhatsApp from `studio`.
11. **One primary per viewport:** the closing's "Start a conversation" carries `data-primary-cta`; every other control in the six sections is a secondary button, an icon button or a text link. The dock is secondary while the closing button is ≥ 60 % visible and primary again over the ledger (measured at 390 and 1440).
12. **SEO:** `pages.home` (prompt 06: PDF §12 title and description, the seven-service schema) already describes the finished page, so only its comment changes; no route is new, so `ROUTE_MAP` is untouched.

### Deviations from the prompt

1. **Kit extension (not in the prompt's file list).** `Frame` takes `ratioLg`, a second ratio from 1024 px (`--frame-ratio-lg`); `ProjectTile` takes `ratioLg`, `art` (passed to `Picture`) and `rise` (`data-m="rise"` on its meta and title rows, for "titles `data-m="rise"`"). All additive: every existing call passes none of the new props and renders exactly as before (the Lab's demos were not re-checked in a dev server). Without them a tile could not be 4:5 on phones and 3:2 on desktop, nor its title rise.
2. **Headline masks no longer clip descenders** (`useMotionScope.js`, `type.css`). Found by eye: SplitText's line masks are `overflow: clip` at the line box, and at 1.02–1.08 Fraunces descenders reach ~0.10–0.13em below it, so "Every spa**c**e"'s *y* and *p* stayed cut after the reveal had finished (also, less visibly, in the hero and every `lines` heading). The lines now carry `ia-split-line`, so SplitText names each mask `ia-split-line-mask`, and `type.css` gives the mask `padding-bottom: 0.16em; margin-bottom: -0.16em` — no layout change. A line waiting at `yPercent: 110` still starts below the enlarged clip: measured at 390, the line sits 47.0 px down in a 49.4 px clip, i.e. only the empty top 2.4 px of its box (above the ascenders) is inside it.
3. **Extra data and tests:** `homeBelief`, `homeCredentials`, `homeClosing` in `studioContent.js` (the prompt's wording, held in the data layer as prompt 06 did for its lines) and their content tests; the section test file.
4. **Layouts the prompt leaves open:** the process at tablet (two by two, the second column 24 px lower) and the ledger's tagline beside the title from 1280 px.
5. **The closing's bottom padding grows on phones for the dock** (Decision 8). "Sections 4 and 8 use `minHeight` instead of extra padding" is kept for their height; the padding is dock clearance, which the QA list requires (≥ 24 px).
6. **`src/pages/Home` also holds `index.js`** (the route's re-export, unchanged) **and `__tests__/`** besides the page file and the eight sections.
7. **The regression pass and the measuring probes were driven with Playwright** (as in prompts 01–06); the scripts stayed in the session scratchpad.

### Evidence

- **`npm test -- --watchAll=false`:** 21 suites, **283 tests, all passing** (265 before + 15 Home + 3 content), no console output.
- **`npm run build`:** "Compiled successfully.", no warnings. Main JS 601,241 B raw (CRA: 197.45 kB gzip), against 586,469 B after prompt 06. 23 JS files, as before; none contains `__lab`.
- **JavaScript requested for `/`** (390 px, cache off; the files' gzip -9 sizes): **200,126 B against 195,486 B** for the prompt-06 build — **+4.6 KB**, within the 12 KB budget (main + the one route chunk, `/` requests no others).
- **`public-check` (production build on PHP, 10 routes × 7 widths + reduced motion): 81/90 clean.** The 9 failures are the pre-existing legacy `/contact` card-label contrast (prompt 01 Open item 7), the same as prompts 01–06. `/` is **9/9** (re-run on the final build): no console errors, no failed requests, no overflow, zero serious or critical axe violations, every target ≥ 44 × 44 at ≤ 768 px.
- **`node scripts/qa/lead-flow.js`:** 37/37 at 390 and 37/37 at 1440.
- **Admin parity:** calibration (baseline against itself) 34/34; **baseline against this branch 34/34 identical**, 0 pixels and 0 digest differences.
- **Interaction suite (Playwright, 82/82):**
  - *Row, 390 (touch):* tiles 304 px (78vw), the first on the gutter, the next peeking 48 px; next moves exactly one tile (320 px) twice; the counter reads 1 → 2 → 3 of 3; next is `aria-disabled` at the end and a forced press does nothing; the last tile rests on the gutter; Enter on previous goes back and focus stays on the now-disabled button, Space then does nothing; a 70 % programmatic scroll snaps to a tile; a horizontal touch drag snaps one tile without moving the page, the counter follows; a vertical touch drag on the row scrolls the page 235 px and leaves the row still; focusing the third tile by keyboard brings it fully into view and the counter follows.
  - *Row, 768:* the same with 338 px tiles (44vw) and 362 px steps.
  - *Ledger, 1440 (fine pointer):* seven rows, 134–165 px tall, hrefs `#e01`…`#e07`; hover on row 3 shows `service-e03-residential` at 160 px, in view, the other six at opacity 0, the title at `translateX(8px)`, no row moved; leaving hides it; focus on row 5 shows `service-e05-visualisation`; clicking row 3 lands on `/expertise#e03` with the old accordion item 32 px from the top. At 1024 on touch no preview icon exists.
  - *Closing, 390 and 1440:* the dock is secondary while "Start a conversation" is in view and primary again over the ledger; WhatsApp `https://wa.me/917292831128?text=Hello%20IN-ARCH…` with `target="_blank"` and `noopener`; `tel:+917292831128` "Call +91 72928 31128"; the sheet opens with "Home — closing", a submitted lead carries `source: "home-closing"` and `context_label: "Home — closing"` (request intercepted, nothing stored), Escape returns focus to the button. The last link clears the dock by 53 / 95 px (Decision 8).
  - `/about#principal` loads without errors (the old page has no `#principal` yet; Open item 1).
- **Layout, 360 / 390 / 768 / 1024 / 1280 / 1440 / 1920 and 844 × 390:** every section looked at in viewport frames after a real scroll; no console errors; no element of `main` extends past the viewport (the row's own off-screen tiles excepted); no text below 12 px (labels); tones dark → light → sand → dark → light → sand → light → dark; each section a different layout.
- **Keyboard** (390 touch, 1440): logical order hero → statement → work → ledger → process → principal → closing → footer; every stop has a 2 px solid ring (terracotta-700 at 3 px on light and sand, terracotta-300 on dark; 2 px offset on text links); the row's buttons are reachable on phones and absent on desktop; **no focused control under the visible dock**.
- **Accessibility tree:** one `h1`; seven `h2` in order, each naming its region (the statement keeps its `aria-label`); tiles, ledger rows and phases are `h3` inside lists; link names read with spaces ("02 Interior Design Living Room with Arched Niches"); the facts are term / definition pairs; the counter is a polite live region; the row buttons report `[disabled]` via `aria-disabled`.
- **Contrast** (none of the new text sits on a photograph): phase numerals terracotta-500 on sand 3.36:1 (display, ≥ 26 px); accents terracotta-500 on ivory 3.75:1 and on sand 3.36:1 (display); ledger numbers terracotta-700 on ivory 5.77:1; tile indexes on sand 5.17:1; taglines and step titles ink-2 7.30–8.15:1; the belief label mist on forest 8.93:1; the rule mist-2 5.54:1; the closing accent terracotta-300 7.74:1. Axe reports nothing on `/`.
- **Reduced motion** (390, 1440, without scrolling): every `[data-m]` element at opacity 1 with no transform and no inline motion style, shutter covers resting off the images, no SplitText; viewport frames checked.
- **Performance** (390 px, DPR 3, 9 Mbps / 150 ms, 4× CPU, cache off): **CLS 0.0000** in every run over a full scroll; every below-the-fold image `loading="lazy"` with `width` / `height` and a `sizes` (the hero alone eager); **LCP median 2352 ms against 2264 ms** for the prompt-06 build (5 alternating runs each; both have the same 2.7–2.8 s outliers; still the hero's lede, prompt 06 Deviation 3). No photograph appears twice: `home-hero` (ph08), `home-intro` (ph06), `pr-arches` (ph14), `pr-black` (ph02), `pr-pooja` (ph09).
- **60 fps at 4× CPU**, prompt 06's method (12 px per frame, the whole page): 390 px 688 frames, median and p95 16.7 / 16.8 ms, one 33 ms frame (prompt-06 build: 517 frames, one); 1440 px 743 frames, p95 16.8 ms, three long frames, the worst 50 ms as the work tiles open (prompt-06 build: 435 frames, four). A harsher wheel-driven run (120 px wheel steps) shows 20–36 single dropped frames on this build against 11 on the prompt-06 build; under reduced motion it shows 0–2, so they are the reveals starting (Open item 3).
- **Regression pass** (production build on PHP, Playwright; **53/53**): the nine routes at 390 and 1440 with one `h1`, `main` / `nav` / `footer`, no overflow, no console errors and the right robots (`index, follow` on the old pages; `noindex` on the pending routes and the 404; the old pages still carry their Dulcey titles until their prompts); the sheet from `home-hero`, `home-closing`, `dock-cta` and `footer-cta` (focus inside, scroll locked, Escape closes, focus and scroll restored); an enquiry through the sheet from the closing with all 21 frozen keys (+ `context_label`), `source: home-closing`, `status: new`, `state` empty, success shown; the same mobile through `/contact` → `duplicate: true` and the "already received" notice; a fresh mobile through `/contact` stored; admin with 13 leads: redirect to login, login, dashboard with the new lead in Recent Enquiries and the counts, dashboard CSV export, search (exactly one row), all four filters (Source, Interested In with "Residential Architecture", Status, Date Range) and Clear All, sorting by Name both ways, pagination ("11–13 of 13"), inline status (saved `contacted`), bulk select and its cancelled dialog, CSV export (contains the lead) and import ("Imported 0 leads (13 duplicates skipped)"), row delete (Cancel keeps, Delete removes), the detail page (name, mobile, email, interested-in, message, source, page URL), a note and a status change (both saved), the Guidelines gate and its four tabs, logout; no page errors.
- `grep -ri "dulcey\|beyond business\|pharma" src/pages/Home` returns nothing. Every test lead and the parity seeds were deleted: the stores ended empty (`public/api/data/` was never created).

### Open items

1. **Prompts 08 and 09 must supply the anchors Home now links to:** `/about#principal` (the Studio page's principal section) and `/expertise#process` (the seven-step process), plus `#e01`–`#e07` on the new Expertise page. Until then both URLs resolve and stay at the top, without an error.
2. **Prompts 11 and 12:** `ProjectTile` now has `ratioLg`, `art` and `rise`; the three Home tiles link to case-study URLs that still render the interim page.
3. **Prompt 16 (motion and imagery):**
   - Under fast wheel scrolling at 4× CPU the reveals (shutters with their 1.12 → 1 image scale, line splits, batched rises) cost single 33–50 ms frames as they start; prompt 06's 12 px-per-frame method stays at 60 fps.
   - `LineIcon` still fetches on mount (prompt 03 Open item 7): Home's four process icons are requested at ~1.9 s on Fast 4G, after the hero.
   - The swipe row's third photograph is lazy and clipped by the scroller, so Chrome fetches it only as it nears; it fades in over its placeholder when swiped to.
4. **Prompt 17:** check the swipe row's momentum and snapping on real iOS Safari and Android Chrome, and the ledger preview on an iPad with a trackpad (it reports `hover: hover` and `pointer: fine`, so it will show the preview from 1024 px).
5. **Prompt 19:** Home's in-page primaries are the hero's "Start a project" (from 768 px) and the closing's "Start a conversation"; the dock steps down for both.
6. No VoiceOver or NVDA in this session: the accessibility tree and axe were checked instead. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-28 — Prompt 08: Studio / About

**Branch:** `claude/peaceful-newton-qi7ig2`, from `117906f` (prompt 07 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`, built in a scratchpad worktree and served on port 8081 for parity (removed afterwards). The prompt-07 build (`117906f`) was built in place for the bundle comparison.

**Starting state, confirmed:**
- Prompts 01–07 are done: the kit (`Section`, `Grid` / `Col`, `Eyebrow`, `Heading`, `Lede`, `Frame`, `Picture`, `FactList`, `Logo`, `Rule`, `Button`, `TextLink`, `VisuallyHidden`), `useMotionScope` with `data-m-now` and the reveal gate, the shell (`usePageReady`, masthead tone from the first section, the dock's `data-primary-cta` yield), the lead modal with `context.label`, `studioContent` (about, vision, mission, philosophy, principal) and the image keys `studio-band-wide`, `studio-band-tall`, `studio-detail` (prompt 02 kept `studio-detail`, with a tighter box). Home's "About the principal" link already pointed at `/about#principal` (prompt 07 Open item 1).
- Owner decisions read from `00_INDEX.md` §12. None conflicts with the data in `src/data/`, so nothing needed reconciling. I compared `studioContent` with `pdftotext -layout` of the PDF: §2 and §3 match word for word. Applied here:
  - D-11: typographic plate, no portrait, no quotation;
  - D-23: Zenith without dates;
  - D-03: no email row;
  - D-04: the address as it stands;
  - D-14: "From 10:00 AM";
  - D-16: name-based directions.
- No new content gap was found, so `00_INDEX.md` is unchanged.

### Files

**Created**

| Area | Files |
|---|---|
| Page | `src/pages/Studio/StudioPage.jsx`, `StudioPage.module.css`, `index.js` |
| Sections | `src/pages/Studio/sections/StudioHero`, `AboutSection`, `PhilosophySection`, `VisionMissionSection`, `PrincipalSection`, `VisitSection` (each `.jsx` + `.module.css`) |
| Tests | `src/pages/Studio/__tests__/StudioPage.test.jsx` (17 tests) |

**Changed**

- `src/App.jsx`: `/about` lazy-loads `./pages/Studio/StudioPage` through the same `lazyWithPreload` / `lazyRoute`, and `ROUTE_PRELOADS` uses its `preload()`. The header comment names the page.
- `src/config/seo.js`: `pages.about` and the header comment. `ROUTE_MAP` in `SEOHead.jsx` is untouched (the route is not new).
- `src/components/ui/Frame/Frame.jsx` + `.module.css`: `ratioMd` and the `4/3` ratio (Deviation 1).
- `CHANGELOG.md`.

**Deleted:** `src/pages/About/` (`AboutPage.jsx`, `AboutPage.module.css`, `index.js`, and the six section pairs `HeroSection`, `IntersectionSection`, `PerspectiveSection`, `DifferenceSection`, `PrinciplesSection`, `CommitmentSection`). Before deleting, a search found no importer other than `App.jsx`.

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing. `siteConfig.js`, `studioContent.js`, `expertiseData.js` and `webhookSubmit.js` have no diff, so every admin-bound value is unchanged.

### Decisions

1. **The statement is the biography's last paragraph.** The prompt's statement ("He believes in continuously improving design skills…") is `principal.bio[4]` verbatim. It is therefore set apart once, in display-sm, and the prose shows `bio[0–3]`; repeating it would say it twice. It is a `<p>`, not a `<blockquote>` or `<q>`, with no quotation marks.
2. **The hero band opens with the page when it is on the first screen.** A layout effect, declared before the section's `useMotionScope` so it runs first, gives the band `data-m-now` if its top is inside the viewport at mount.
   - This holds on portrait phones, tablets and desktops (band top 431 px at 390 × 844, 534 at 1440 × 900). Its shutter then waits for the page curtain like the hero's lines, with a 0.55 s delay after the lede.
   - Where the band starts below the fold (844 × 390, top 524) it keeps its scroll trigger and opens as it enters.
   - Without this, a scroll-triggered shutter that is in view at load plays *under* the curtain after a transition (see Open item 2).
3. **`usePageReady()` with no argument.** The page is ready as soon as it mounts, as the prompt says. The first screen is type, and the band's shutter opens after the curtain lifts, so the curtain is not held for the photograph.
4. **The hero copy.**
   - The `h1` is "Design with `<br>` *purpose.*", always two lines. On desktop the lede beside it then never meets a long first line.
   - The lede names the place from `studio.address` (`heroLede()`), never typed.
   - From 1024 px the `h1` (columns 1–8) and the lede (8–12) share grid row 1. The `h1` needs an explicit `start: 1`: auto-placed, it could not share column 8 and was pushed into implicit columns, which the first desktop screenshot showed.
   - The lede's last baseline sits on the `h1`'s. A `calc()` margin covers the two faces' descent and half-leading (about 5 px).
5. **One sticky offset for the page.**
   - `StudioPage.module.css` defines `--studio-sticky-top: 120px` and `--studio-sticky-room` (`100svh` minus the offset and `--ia-dock-clearance`).
   - The philosophy panel's 4:5 frame is `min(100%, (room − numeral − 24 px) × 0.8)` wide. The principal's slot is `min(100%, room × 0.8)`.
   - Both therefore always fit between the offset and the dock. Measured: panel 552 / 504 / 684 / 864 px in a room of 552 / 504 / 684 / 864 px at 1024 × 768, 1280 × 720, 1440 × 900 and 1920 × 1080.
   - Each sticky element sits in a column that stretches to its grid area, so it is released where the content ends. It is CSS `position: sticky` only, from 1024 px; nothing is pinned.
6. **The numeral cross-fade.**
   - An `IntersectionObserver` with `rootMargin: '-50% 0px -50% 0px'` (a zero-height line across the middle of the viewport) marks the principle crossing the middle.
   - The four numerals share one grid cell, and only `[data-current]` is opaque, through a CSS opacity transition of 400 ms in-out. Under reduced motion there is no transition, so the numeral simply switches.
   - No tween and no scroll listener are involved. This follows Home's ledger preview (prompt 07), which also cross-fades with CSS on state.
   - The panel's numerals are `aria-hidden`. The list is an `<ol>` whose visible numbers are decorative too.
7. **The philosophy panel exists from 1024 px only** (`display: none` below). Its `studio-detail` image is lazy, so it is never requested on phones. From 1024 the list items' numerals step down to a label: the panel carries the large one.
8. **Vision.**
   - The `h2`'s one italic phrase is the sentence's own last clause, "meaningful built environments.", and the words are unchanged (`visionParts()`, tested).
   - "Max 22 words per measure" is read as a `22em` max-width: about columns 1–9 at 44 px.
   - The section is named "Vision and mission" by `aria-label`, because its `h2` is a 26-word sentence.
9. **Sub-headings are `h3`s set as labels:** "Mission", "Credentials", "Experience", "Education", "Talk", "Visit". The ending has no visible headline, so a visually hidden `h2`, "Visit and talk", names it and keeps the heading order.
10. **Credentials.** `credentialFacts()` splits each PDF line at its first comma ("Registered Architect" / "Council of Architecture, India") and drops the closing full stop, as prompt 02 did for labels. A test re-joins every pair to the PDF line.
11. **The experience table.**
    - It is a `<table>` with explicit `role`s on the table, rows and cells (the redundant `rowgroup` roles were removed after a lint warning). It keeps its semantics when `display` changes: 6 rows and 3 column headers in the accessibility tree at 360, 390, 1024 and 1440.
    - Below 1280 px it reflows to stacked rows: the organisation, then "role · period". The column there is too narrow for three columns (348 px at 390, 453 px at 1024).
    - The empty Zenith period cell is hidden in the stacked layout and stays an empty cell in the table.
    - The "·" separator is CSS content with an empty alternative text where supported.
    - No horizontal scroll at any width (`scrollWidth = clientWidth`).
12. **The principal's layout.**
    - Phones: eyebrow, then the slot, then the name. From 768 the slot spans two explicit grid rows beside the eyebrow and the text: columns 1–3 / 4–8 on tablets, 1–5 / 7–12 on desktop.
    - The plate is `data-tone="dark"` and `aria-hidden`: it is decorative, and the role follows the name in text. Its "IA" mark is the dark-tone `Logo` at 72 px with `alt=""`.
    - A portrait's alt text is the principal's name.
13. **Short phones keep the name above the dock on `/about#principal`.** At 360 × 640 and 375 × 667 the full-width 4:5 slot put the name under the dock (name bottom 667 / 688 against dock top 572 / 599).
    - Below 768 px the slot is now `min(100%, (100svh − section padding − dock clearance − 12rem) × 0.8)` wide. It narrows only on screens under about 790 px tall (218 px wide at 360 × 640) and stays full width at 360 × 800, 390 × 844 and 412 × 915.
14. **The ending.**
    - Talk comes first in the DOM, as on phones. From 768 px Visit is placed on the left (both on grid row 1). The two groups are independent, so the tab order (Talk, then Visit) does not change meaning.
    - "Talk to the studio" is a secondary `Button` without `data-primary-cta`, as the prompt asks, so the dock's "Start a project" stays the primary action on this page.
    - New-tab links carry a visually hidden " (opens in a new tab)"; the kit adds `rel="noopener noreferrer"`.
    - The bottom padding is `max(section rhythm, dock clearance + 24 px + safe area)`, as on Home's closing.
15. **SEO.** The title goes through the site template, giving "About In-Arch Architects, Patna | IN-ARCH" (as prompt 04 did for the other PDF §12 titles). The description is the prompt's, and the keywords are three PDF §12 terms the page supports. The breadcrumb is `navLabel('/about')`, "Studio".
16. **`nameParts` comes from Home's `PrincipalSection`.** Home is eager, so the import costs the Studio chunk nothing.
17. **Bundle.**
    - Main JS grows from 601,241 B (196,795 B gzip, the prompt-07 build in place) to 606,277 B (198,023 B gzip), **+1.2 KB gzip**.
    - The source maps list the same modules in both mains; only `Frame.jsx`, `seo.js` and `App.jsx` differ. No Studio module is in main.
    - The growth is webpack's module wrappers: `Section`, `Rule`, `FactList`, `Lede`, `Container`, `Frame` and the motion hook were scope-hoisted into main while only main used them. Now the Studio chunk imports them too, so each is emitted as a shared module. Every later page that uses the kit shares this cost.
    - The Studio chunk is 4,529 B JS + 2,855 B CSS gzip. There are 23 JS files, as before (the old About chunk is replaced). No chunk contains `__lab`.

### Deviations from the prompt

1. **Kit extension (not in the file list).** `Frame` takes `ratioMd` (another ratio from 768 px) and accepts `4/3`. Without them the band could not be 4:3 on phones and 21:9 from 768 in one frame. Both are additive: no existing call passes `ratioMd`, and the CSS falls back level by level.
2. **The SEO title carries the site template's suffix** ("… | IN-ARCH"), like every other IN-ARCH page title (Decision 15).
3. **The hero band's shutter plays with the page when the band is on the first screen** rather than strictly "as it enters" (Decision 2). Below the fold it does open as it enters.
4. **The statement is not repeated in the biography prose** (Decision 1).
5. **The vision `h2` gets one italic phrase** (Decision 8). The prompt gives no accent for it, but every headline carries one.
6. **The experience table stacks below 1280 px**, not only on phones (Decision 11).
7. **The portrait slot narrows on short phones** so the deep link shows the name (Decision 13). It is still full width on phones of usual height.
8. **Extra pieces:** the test file; the exports `heroLede`, `studioPlace`, `aboutProse`, `visionParts`, `biography`, `credentialFacts`, `educationLines`, `CLOSING_SOURCE` and the title ids.
9. **The QA passes were driven with Playwright** (as in prompts 01–07). The scripts stayed in the session scratchpad.

### Evidence

- **`npm test -- --watchAll=false`:** 22 suites, **300 tests, all passing** (283 before + 17 Studio).
- **`npm run build`:** "Compiled successfully.", no warnings (sizes in Decision 17).
- **Content against the PDF** (`pdftotext -layout`):
  - The tests tie every block to `studioContent`, verbatim: about[1–4], the four principles, the vision, the five mission points, bio[0–4], the five credentials, the experience in the PDF's order and the education.
  - Rendered page: of 68 text blocks, 45 are found in the PDF and 23 are the prompt's own wording or `studio` facts (eyebrows, headings, labels, the address, hours and phone). Nothing else appears.
  - No quotation marks, years of experience, founding year, team, client list, rating or email on the page.
- **`public-check`** (production build on PHP, 10 routes × 7 widths + reduced motion): **81/90 clean**, and `/about` is **9/9**.
  - The 9 failures are the pre-existing legacy `/contact` card-label contrast (prompt 01 Open item 7), the same as prompts 01–07.
  - `/about` was re-run after the last CSS change: 9/9.
- **Layout** at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900, 1920 × 1080 and 844 × 390:
  - The `h1` is two lines at every width (40.3 → 104 px).
  - No element of `main` reaches past the viewport, and there is no horizontal scroll.
  - The hero copy starts 120 / 152 / 192 px from the top, clear of the masthead.
  - The band is edge to edge, and the crops show none of prompt 02's listed blemishes.
- **Sticky** (Playwright, 72/72 interaction checks):
  - About heading, philosophy panel and principal slot sit at exactly 120 px at three scroll points at 1024, 1280, 1440 and 1920. Each is released with its column's end (bottoms equal ±1 px).
  - They are `static` at 768 and 390.
- **Cross-fade:** scrolling each principle to the middle at 1440 gives 01 → 02 → 03 → 04, one numeral opaque each time. The transition is 0.4 s, and under reduced motion it is effectively 0.
- **Deep link `/about#principal`:**
  - It works typed, from Home's "About the principal" (through the curtain) and set while already on `/about`.
  - The section lands 32 px from the top, with the name above the dock, at 390 × 844, 360 × 800, 1440 × 900 and 844 × 390.
  - After Decision 13 it also holds at 360 × 640, 375 × 667 and 412 × 915.
- **Portrait slot:** a temporary build with `studio.principal.portrait = 'studio-detail'`, served on port 8091, rendered the photograph (alt "Ar. Mohammad Hassanuddin", lazy). The slot box, the name's position and the section height were identical to the plate build at 390, 768 and 1440. The change was reverted (`git diff src/data/` is empty).
- **The ending** at 390 and 1440:
  - `tel:+917292831128`; WhatsApp `https://wa.me/917292831128?text=…` with `target="_blank"` and `noopener`; "Get directions" goes to `studioMapsHref` and opens Google Maps in a new tab. Both new-tab links read "(opens in a new tab)". There is no `mailto:`.
  - The button opens the sheet "From: Studio" and sends `source: "studio-closing"`, `context_label: "Studio"`. Escape returns focus to it.
- **Keyboard** (390 touch, 1440, 844 × 390):
  - `main`'s stops are the phone, WhatsApp, "Talk to the studio" and "Get directions", in that order; the rest of the page is reading.
  - Every stop has a 2 px solid terracotta-300 ring.
  - No focused control is ever under the visible dock.
  - Enter and Space open the sheet, and Escape returns focus.
- **Accessibility tree:**
  - One `h1`, then the `h2`s and `h3`s with no skipped level. Six named regions; `header`, `main`, `nav` and `footer`.
  - The band and the detail photograph have their manifest alt text. The plate's mark is hidden.
  - The experience is a table named "Experience" in both layouts.
- **Contrast** (computed, per colour pair, at 1440): every pair passes. Examples: terracotta-500 accents 3.75:1 on ivory and 3.36:1 on sand (display sizes only); terracotta-700 labels 5.77 / 5.17:1; ink-2 8.15:1; mist 8.93:1; terracotta-300 7.74:1 on forest. The smallest text is 12 px (labels). No text sits on a photograph.
- **Motion:**
  - After a curtain transition from `/` the band's cover stays at 0 until the curtain has lifted, then opens.
  - On first load it opens after the lede.
  - Under reduced motion: no SplitText, no transform or opacity change on any `data-m` element, and every shutter cover rests off its image.
- **`node scripts/qa/lead-flow.js`:** 37/37 at 390 and 37/37 at 1440.
- **Admin parity:** calibration (baseline against itself) 34/34; **baseline against this branch 34/34 identical**, with 0 pixels and 0 digest differences.
- **Regression pass** (production build on PHP, Playwright; **53/53**):
  - **Routes:** the nine routes at 390 and 1440, each with one `h1`, `main` / `nav` / `footer`, no overflow and no console errors, and the right robots. `/about` is "About In-Arch Architects, Patna | IN-ARCH", `index, follow`; the old pages keep their titles until their prompts.
  - **Sheet from four CTAs:** `studio-closing`, `dock-cta`, `home-hero` and `home-closing`. Each time focus is inside, scroll is locked, Escape closes it, and focus and scroll come back.
  - **Enquiries:**
    - a real enquiry from `/about` carries all 21 frozen keys (+ `context_label`), with `source: studio-closing`, `status: new`, `state` empty and `page_url …/about`, and the success state shows;
    - the same mobile through `/contact` gives `duplicate: true` and the notice.
  - **Admin**, with 15 leads (11 seeded for pagination):
    - redirect to login, login, and the dashboard (counts, trend, the new lead in Recent Enquiries, the heading unchanged, CSV export);
    - leads page: search (exactly one row); Status, Interested In ("Residential Architecture"), Source (`studio-closing`) and Date Range, then Clear All; sorting by Name both ways; pagination 1–10 → 11–15;
    - inline status (saved `contacted`); bulk select with its cancelled dialog; CSV export (contains the lead) and import ("Imported 0 leads (15 duplicates skipped)"); row delete (Cancel keeps it, Delete removes it);
    - detail page with every field; a note and a status change, both saved (`consultation_booked`);
    - the Guidelines gate and its four tabs, and logout. No page errors.
- `grep -ri "dulcey\|pharma\|trust. security" src/pages/Studio` prints nothing. `src/pages/About/` no longer exists, and nothing imports it.
- Every test lead and the parity seeds were deleted. `build/api/data/leads.json` is `[]`, and `public/api/data/` was never created.

### Open items

1. **Prompt 09:** Home still links to `/expertise#process` and `#e01`–`#e07` (prompt 07 Open item 1). `/about#principal` is now supplied.
2. **Prompt 16 (motion):**
   - A scroll-triggered reveal that is already in view when a page mounts plays under the page curtain. Studio's band works around it per element (Decision 2). Consider making the reveal gate hold scroll-triggered reveals created while it is held, site-wide.
   - `studio-detail` (a 1.46 : 1 crop) is centre-cropped by its 4:5 frame: the fan's left blade is cut. A dedicated 4:5 cut or an `object-position` would frame it better.
3. **Prompt 17:**
   - Check the sticky columns and the short-phone slot (Decision 13) with real mobile toolbars: `svh` is the small viewport.
   - Check the experience table at 200 % zoom and with text spacing.
4. **Prompt 18:**
   - `/about`'s LCP was not measured. It is probably the `h1` or the band. A route-guarded preload of the band in `public/index.html`, like Home's, is an option; `index.html` belongs to prompts 04 / 06 / 18.
   - A real screen-reader pass of the stacked table and the hidden headings.
5. **Prompt 19:** Studio has no in-page primary button, so the dock's "Start a project" is the primary action throughout and "Talk to the studio" is secondary, as specified. Confirm in the CTA review.
6. No VoiceOver or NVDA in this session: the accessibility tree and axe were checked instead. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-28 — Prompt 09: Expertise / Services

**Branch:** `claude/jolly-ptolemy-jzkani`, from `e3737ff` (prompt 08 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`, built in the worktree `../inarch-baseline` and served on port 8081 for parity (removed afterwards). For the bundle comparison, the prompt-08 state was built in place (stash) and then restored.

**Starting state, confirmed:**
- Prompts 01–08 are done:
  - the kit (`Accordion` controlled and uncontrolled, `LottieIcon`, `LineIcon`, `Chip`, `Frame`, `Picture`, `TextLink`, `Button`, `LinkProvider`);
  - `useMotionScope`, with `data-m-now` and the reveal gate;
  - the shell (`usePageReady`, the masthead tone from the first section, the dock's `data-primary-cta` yield, `TLink`);
  - the lead modal with `context.label`;
  - the data: `services.js` (`e01`–`e07`), `process.js`, `faqs.js`, and `studioContent.js` with the seven differentiators;
  - the image key `expertise-interiors`.
- Home's ledger links to `/expertise#e01`–`#e07` and its process link to `/expertise#process`. The footer's Services column links to `#e01`–`#e07`. Studio is finished.
- Owner decisions read from `00_INDEX.md` §12. None conflicts with the data in `src/data/`, so nothing needed reconciling. Applied here:
  - D-06: the seven services as listed;
  - D-03: no email link;
  - D-13: no Icons8 asset ships, so no credit is owed;
  - D-02: `expertiseTitles` is untouched (prompt 15).
- Prompt 02's build log says the open-licence photographs (`expertise-atmosphere`, `expertise-drawing`) were **not** obtained. The hero therefore uses the in-house line drawing.
- The §6 lead paragraph was already captured as `studioContent.differentiatorsIntro.text`, so no `whyIntro` was added.
- No new content gap was found, so `00_INDEX.md` is unchanged.

### Files

**Created**

| Area | Files |
|---|---|
| Sections | `src/pages/Expertise/sections/ExpertiseHero`, `ServiceLedger`, `WhySection`, `ProcessSection`, `FaqSection`, `ChooserSection` (each `.jsx` + `.module.css`) |
| Tests | `src/pages/Expertise/__tests__/ExpertisePage.test.jsx` (26 tests); `src/utils/__tests__/seo.test.js` (5); `src/utils/__tests__/hashScroll.test.js` (3) |

**Rewritten** (same paths and default export): `src/pages/Expertise/ExpertisePage.jsx`, `ExpertisePage.module.css`.

**Changed**

- `src/utils/seo.js`:
  - `generateFaqSchema(items)` (pure; `FAQPage`, with `Question` / `acceptedAnswer`);
  - `'schema-faq'` in `PUBLIC_SCHEMA_IDS`;
  - `injectPageSchemas()` injects it when the page config has `faq` (an array of ids, resolved through `faqsById`) and removes it otherwise.
- `src/config/seo.js`:
  - `pages.expertise`: title, description, keywords from `serviceTitles`, `services: true`, `faq` set to all eight ids, and the breadcrumb from the navigation ("Expertise");
  - the header comments;
  - the `expertiseData` import is removed. `industriesData` stays.
- `src/utils/hashScroll.js`: `hashToId` returns `''` when the hash cannot be decoded (Deviation 7).
- `src/motion/useMotionScope.js`: `data-m-origin` for `data-m="rule"` (Deviation 8).
- `src/data/services.js`: `shortTitle` on each service (Deviation 9). `src/data/__tests__/content.test.js`: one test for it.
- `CHANGELOG.md`.

**Deleted:** `src/pages/Expertise/sections/HeroSection.jsx` + `.module.css`, `ExpertiseAccordion.jsx` + `.module.css`, `CtaSection.jsx` + `.module.css`.
- Before deleting, a search found no importer other than the page.
- `src/data/expertiseData.js` is untouched. Only the admin's `LeadManagement.jsx` imports it now.
- `src/animations/` and `src/styles/layout.module.css` are now used only by the old Contact and Industries pages (prompts 11, 13 and 14).

**Not changed:** `src/App.jsx`. The route, the lazy import path and its `preload()` handle were already right.

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing.
- `expertiseData.js` shows no diff against the baseline.
- `siteConfig.js`, `webhookSubmit.js`, `App.jsx` and `SEOHead.jsx` show no diff against `e3737ff`.
- `pages.admin` is unchanged.

### Decisions

1. **The deep-link contract, as built.**
   - `ServiceLedger` owns the open item as state, the old accordion's way:
     - `e01` is open on arrival unless the hash names a service;
     - a hash effect keyed on `location.key` opens it;
     - `scheduleRefresh()` runs on every change of the open item;
     - single-open, and all closed is a legal state.
   - The kit `Accordion` is controlled (`openId`, `onToggle`) with `openOnHash={false}`. The router owns hashes, because a router navigation fires no `hashchange`.
   - The ledger is styled through `[data-accordion-header]` from its own module: the header is at least 72 px tall, and the number, title, tagline and plus stay the kit's. The kit itself is unchanged.
2. **Landing waits for ScrollTrigger.** This was found by the matrix: on-page links to `#e04` and `#e07` did not move the page.
   - Opening an item queues `ScrollTrigger.refresh()` for the next frame, and a refresh ends by putting back the scroll position it recorded (an instant scroll). That stopped the smooth scroll (ScrollManager's, and the ledger's) one frame after it started.
   - Arrivals only worked because ScrollManager's retries scroll again later.
   - The ledger now schedules a refresh, waits for ScrollTrigger's `refresh` event (with a 250 ms fallback), and lands one animation frame later.
   - Landing in the event handler itself was not enough. Instrumented, Chromium dropped a smooth scroll requested in the same task as the refresh's instant restore in 2 of 6 runs. With the extra frame it landed 14 of 14 times.
3. **A hash that names nothing** (`#e08`–`#e10`, `#nonsense`) is ignored: the ledger keeps `e01` open and nothing scrolls.
   - ScrollManager skips its top reset whenever the URL has a hash. Arriving through the curtain from a scrolled page with `#e09` therefore kept the old offset.
   - `ExpertisePage` jumps to the top **on arrival only** when the hash names no element on the page.
   - I read "the page stays at the top of the ledger" as: the page stays at its top, with the ledger in its default state. A hash change while on the page leaves the scroll position alone.
4. **The sticky index (from 1024 px)** is a `nav` named "Services index". It is rendered only while `(min-width: 1024px)` matches (`useMatchMedia`), so it is not in the DOM below that.
   - Its entries are router links to `#e0N`. Pressing one goes through the deep-link path: it opens the item, lands it 32 px from the top and updates the URL.
   - The open item carries `aria-current="true"` and a 6 px terracotta-500 dot.
   - It is sticky at `--expertise-sticky-top` (120 px) in a column stretched to the ledger.
5. **The ledger rows fade (opacity), they do not rise.** A transform on a row, or on any ancestor, changes `getBoundingClientRect` while the reveal runs, so a deep link measured during a rise would land 24–40 px off. The FAQ list fades for the same reason (`#faq-q3`).
6. **The Interior Design (`e02`) panel:**
   - `expertise-interiors` (4:5 only) sits beside the text from 1024 px. Below that it sits under the text, at most 20rem wide.
   - Every panel's 48 px icon is rendered only while its item is open, so the closed panels request nothing.
   - From 1024 to 1279 px that panel's scope list is one column, and every ledger header gives the title two thirds of the row (Deviation 12).
7. **Why IN-ARCH (desktop):** one `<ol>` in a column-flow grid of 4 rows. Items 05–07 are offset 96 px with `position: relative; top`.
   - A CSS `translate` was tried first and was silently reset: GSAP folds the individual transform properties into its own `transform` when it animates the rise.
   - The offset leaves the list's height alone, because row 04 is taller than 96 px.
8. **The process.**
   - **The active step** is the last step whose top has passed the middle of the viewport. An IntersectionObserver on the top half of the viewport (`rootMargin: 0 0 -50% 0`) calls back as a step's top crosses the middle, and the answer is recomputed from all seven steps.
     - Studio's zero-height middle-line observer missed step 07 after an instant jump (an 810 px scroll step in the frame capture).
     - It reports only items that are *crossing* the line.
   - **Desktop panel:** seven slides (numeral at display-2xl, "03 / 07", icon at 96 px) share one grid cell and cross-fade over 400 ms.
     - Each panel icon is a static `LineIcon` until its step first becomes active. It then becomes a `LottieIcon` and plays once.
     - The panel is centred on the middle line: `top: max(120px, 50svh − half its height)`.
   - **Phones:** each step's icon sits on a 1 px line. The line is drawn per step from below the icon to the next step (`data-m="rule"` from the top). The last step has none.
   - Lottie paths get `vector-effect: non-scaling-stroke`, so the 48 px canvases keep the static set's 1.5 px line at 32 and 96 px.
     - lottie-web trims by cutting geometry, not with dash arrays, so this is safe.
     - Without it the stroke would be 1 px and 3 px.
   - Hidden icons never load: the list's icons are `display: none` on desktop and the panel is `display: none` below 1024 px, and an IntersectionObserver never reports a box-less element.
9. **The FAQ:**
   - the items are `faq-q1`…`faq-q8`, so `#faq-q3` opens that question;
   - every toggle calls `scheduleRefresh()` through `onToggle`;
   - hyphenated words in the questions ("In-Arch") sit in a `nowrap` span. The balanced display heading broke "In-" / "Arch" at 390 px, and the words are unchanged.
10. **The headings, sources and context:**
    - the ledger has a visible eyebrow "01 — Services" (`aria-hidden`) and a visually hidden `h2` "Services", which names the region;
    - "Discuss this service" calls `openLeadModal('expertise-e0N', { service_interest: title, context: { label: 'Expertise — ' + title } })`;
    - the chips call `openLeadModal('expertise-closing', { service_interest: value, context: { label: 'Expertise — chooser' } })`;
    - nothing on the page carries `data-primary-cta`, so the dock is the primary action throughout.
11. **The hero:**
    - the drawing is 14 absolutely placed 1 px lines on a 36 × 24 unit 3:2 box (the accent is 2 px), each `data-m="rule"` + `data-m-origin` + `data-m-now`, staggered by 0.07 s after the lede;
    - the lede's place comes from `studio.address` (`heroLede()`);
    - the in-page links are kit `TextLink`s to `#services`, `#process` and `#faq`, in a `nav` named "On this page";
    - the hero is about 70 svh from 1024 px (`min-height: 70svh`, the content on its foot) and content-height on phones.
12. **The chooser:** a 2-column grid on phones, so long titles wrap inside equal chips at least 52 px tall; natural widths from 768 px. Its bottom padding clears the dock, as on Home's closing.
13. **Copy that names a number:** "Seven services" and "Seven steps" are the prompt's words. Tests tie them to `services.length` (7). The page shows no fee, timeline, team, guarantee or rating; a test scans the rendered text for them.
14. **Bundle:**
    - Main JS is 602,419 B (196,472 B gzip), against 606,277 / 198,023 B for the prompt-08 build: **1.5 KB gzip smaller**. `config/seo.js` no longer pulls the ten old expertise areas into main.
    - The Expertise chunk is 21.6 KB (7.5 KB gzip) of JS and 16.5 KB (3.9 KB gzip) of CSS.
    - There are 24 JS files (23 before). The extra file is lottie-web's player (46.7 KB gzip), which a production page imports for the first time; `LottieIcon` loads it only on demand.
    - No chunk contains `__lab`.

### Deviations from the prompt

1. **The SEO title goes through the site template:** "Architectural Design Services in Patna | IN-ARCH". The prompt writes "… — IN-ARCH". Every other IN-ARCH page uses `%s | IN-ARCH` (prompt 04's template; prompt 08 did the same), and the words are the PDF §12 title.
2. **The chooser headline has one italic phrase,** "Not sure which service *you need?*". The prompt gives the words without one, but the contract gives every headline one (as prompt 08 did for its vision). The words are unchanged.
3. **The h1 breaks after "Seven services."** At 1440 px, without the break the accent phrase began at the end of line one ("… services. *One* / *considered process.*"). The words are unchanged.
4. **The ledger has an eyebrow and a hidden `h2`** (Decision 10). The prompt gives the section no heading, but the rules require an `h2` and a name for every section; "01" completes the 02 / 03 / 04 numbering.
5. **The ledger rows and the FAQ list fade instead of rising** (Decision 5).
6. **An unknown hash sends an arrival to the top of the page** (Decision 3). This is a page-level guard; ScrollManager is unchanged.
7. **`src/utils/hashScroll.js` is changed** (it is not in the file list). A hash with a malformed escape (`/#%`, `/expertise#%E0%A4%A`) made `decodeURIComponent` throw inside ScrollManager's effect, and the whole app went blank on every route, the baseline included. `hashToId` now returns `''` for it. The QA list requires "unknown hashes do nothing harmful". The admin never has a hash, and parity is identical.
8. **`useMotionScope` gains `data-m-origin`** (left, right, top or bottom) so a rule can draw from either end and vertical lines can draw. The prompt asks for lines that draw from their ends with `scaleX` / `scaleY`, through `src/motion`. The change is additive: a rule without the attribute draws from the left as before.
9. **`services.js` gains `shortTitle`** (Decision 4). The prompt asks for short titles in the index, and no title may be typed into a component. Each one is its title's own leading words, and a content test checks that.
10. **The process panel's icons animate once each, on first activation** (Decision 8), instead of all at once as the panel enters. **Its stroke stays 1.5 px** (non-scaling).
11. **Below 1024 px the `e02` photograph is shown** under the panel text (at most 20rem). The prompt places it only "beside the text (from 1024)".
12. **From 1024 to 1279 px:** the ledger header's title takes 2fr against the tagline's 1fr (1.55fr from 1280 px), and the `e02` scope list is one column. At 1024 px the titles otherwise broke into three lines, and the two scope columns beside the photograph were about 170 px wide.
13. **Extra exports, for tests and later prompts:**
    - `ExpertiseHero`: `heroLede`, `JUMP_LINKS`, `PLAN`, `lineStyle`;
    - `ServiceLedger`: `DEFAULT_OPEN_ID`, `serviceIdFromHash`, `discussArgs`;
    - `WhySection`: `FIRST_COLUMN`;
    - `ProcessSection`: `stepCount`;
    - `FaqSection`: `faqItemId`, `keepHyphenated`;
    - `ChooserSection`: `CHOICES`, `CHOOSER_SOURCE`, `chooserArgs`;
    - the title ids.
14. **The QA passes were driven with Playwright** (as in prompts 01–08). The scripts stayed in the session scratchpad.

### Evidence

- **`npm test -- --watchAll=false`:** 25 suites, **335 tests, all passing** (300 before: 26 page, 5 SEO, 3 `hashToId`, 1 content), with no console output. The page test stubs `fetch`, because CRA's jsdom polyfills it with XHR.
- **`npm run build`:** "Compiled successfully.", no warnings (sizes in Decision 14).
- **Content against the PDF** (`pdftotext -layout`, whitespace and quote marks normalised): all **115** strings are found word for word. That covers 7 descriptions, 62 scope items, 7 differentiator titles and sentences, the §6 heading and paragraph, 7 step titles and descriptions, and 8 questions and answers. The counts are 7 / 7 / 7 / 8. The tests tie the rendered page to the same data.
- **Deep-link matrix, 390 × 844 and 1440 × 900:**
  - The hashes were `#e01`, `#e04`, `#e07`, `#services`, `#process`, `#faq`, `#e09` and `#nonsense`.
  - Each was tried four ways: typed directly; from `/about` scrolled to 2500 px, through the curtain (the transition context's own `navigate`); a router link while on the page, scrolled near the FAQ; and a native address-bar fragment change.
  - **128/128 pass, twice, on the final build.** Known targets land 32 px from the top, with the header above the dock. The service hashes open exactly their item. Unknown hashes leave `e01` open, with the arrival at the top and an on-page change not moving the page. No errors.
- **Malformed hashes** `/expertise#%E0%A4%A`, `/about#%E0%A4%A` and `/#%`: the page renders with one `h1` and no errors. Before the fix, and on the baseline, `main` was empty with a `URIError`.
- **Interactions (Playwright, 58/58), at 1440 and 390:**
  - no Lottie request on first load;
  - one `schema-services` (7 items, `/expertise#e0N`) and one `schema-faq` (8 questions);
  - the index is present at 1440 and absent at 390;
  - Enter opens `e03` (single-open, `aria-controls` = `e03-panel`), and Space closes it (all closed, no index entry current);
  - the index marks the open item and is sticky, and an index entry opens `e06` and lands it at 32 px;
  - after closing `e01` (the page is about 1000 px shorter), a Why item reveals when its top is at 80 % of the viewport, so the refresh ran;
  - "Discuss this service" on `e02` and `e06` and a chooser chip each open the sheet with the service selected and "From: Expertise — …"; Escape returns focus to the button;
  - the stored leads have `source` `expertise-e02`, `expertise-e06` and `expertise-closing`, the matching `service_interest` and `context_label`, and all 21 frozen keys;
  - "Something else" is pre-selected from its chip;
  - no Lottie request 2.5 screens above the process; scrolling through it requests each of the 7 JSON files once, and every visible icon plays;
  - after navigating to `/about` both schemas are gone; on `/` `schema-services` is present without `schema-faq`; `/admin/login` and the 404 carry no JSON-LD.
- **Layout** at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900, 1920 × 1080 and 844 × 390, with `e01`, `e04` and `e05` open in turn:
  - no horizontal overflow, and no element of `main` past the viewport;
  - every link and button in `main` is at least 44 × 44, and no text is below 12 px;
  - no clipped text: the long titles wrap in the ledger, the index (short titles) and the chips;
  - the sticky process panel is released before the FAQ (its bottom above the section's end) at 1024, 1280, 1440 and 1920;
  - the frames were looked at by eye at every size.
- **Keyboard** (390 touch, 1440): in `main`, 27 / 34 stops in a logical order (the in-page links, the index from 1024, the ledger headers, "Discuss this service", the FAQ headers, the chips). Every stop has a 2 px solid ring (terracotta-700 on light and sand, terracotta-300 on dark), and **no focused control is ever under the visible dock**.
- **Contrast, computed per text run at 390 and 1440:** all pass.
  - The lowest is terracotta-700 labels on sand, 5.17:1. Then ivory labels 5.77:1, ink-2 on sand 7.30:1, terracotta-300 on forest 7.74:1 and mist 8.93:1.
  - Control borders are 3.42:1 (accordion toggles on ivory) and 5.54:1 (chips on forest).
  - The italic accents are display size only: terracotta-500 at 3.36–3.75:1 on sand and ivory (≥ 26 px), terracotta-300 at 7.74:1 on forest.
  - No text sits on a photograph.
- **Reduced motion** (390, 1440): all 53 `data-m` elements are at opacity 1 with no transform before any scroll; there is no SplitText and **no Lottie request**; the panel switches with no transition.
- **Accessibility tree:**
  - one `h1`, then the `h2`s with `h3`s below them;
  - eight named regions;
  - the navs "Primary", "On this page", "Services index" and "Footer";
  - the photograph has its manifest alt text, is lazy, and has `width` / `height` and `sizes`;
  - no control without a name.
- **`public-check` (production build on PHP, 10 routes × 7 widths + reduced motion): 81/90 clean**, and **`/expertise` is 9/9**, re-run on the final build. The 9 failures are the pre-existing legacy `/contact` card-label contrast (prompt 01, Open item 7), the same as prompts 01–08.
- **`node scripts/qa/lead-flow.js`:** 37/37 at 390 and 37/37 at 1440, on the final build.
- **Admin parity:**
  - Calibration (baseline against itself): 32/34, then 34/34. The two misses were the dashboard race on the baseline.
  - **Baseline against this branch:** 33/34, 34/34, then on the final build 33/34 and **34/34**. Each miss was `dashboard-768`, noted by the harness as "at http://127.0.0.1:8081 never showed the seeded leads": the **baseline** side, the pre-existing race (prompt 03, Open item 1).
- **Regression pass** (production build on PHP, Playwright; **54/54** on the final build):
  - **Routes:** the nine routes at 390 and 1440 have one `h1`, `main` / `nav` / `footer` and no overflow.
    - `/expertise` is "Architectural Design Services in Patna | IN-ARCH", `index, follow`.
    - The pending routes and the 404 are `noindex`.
    - The old pages keep their titles.
  - **The sheet from three CTAs** at both widths (`expertise-e02`, the chooser's "Interior Design" chip and the dock's "Start a project"): focus inside, scroll locked, Escape closes it, scroll unlocked, focus back on the opener.
  - **Enquiries:**
    - a real enquiry from `e02`'s "Discuss this service" succeeds, stored as `expertise-e02` / Interior Design;
    - the same mobile through `/contact` gives `duplicate: true` and the notice.
  - **Admin**, with 12 leads:
    - `/admin` redirects to login; login works; the dashboard shows the lead in Recent Enquiries, the count and a CSV export;
    - the leads page: search (one row); Status, Interested In ("Interior Design"), Source (`expertise-e02`) and Date Range, then Clear All; sorting by Name both ways; pagination ("11–12 of 12");
    - inline status (saved `contacted`); bulk select with "Delete Selected" and its cancelled confirm (all 12 kept); CSV export (contains the lead) and import ("Imported 0 leads (12 duplicates skipped)"); row delete (Cancel keeps it, Delete removes it);
    - the detail page with name, mobile, email, interested-in, message, source and page URL; a note and a status change, both saved (`consultation_booked`, labelled "Proposal Sent");
    - the Guidelines gate and its four distinct tabs, and logout;
    - no page or console errors.
- Every test lead and the parity seeds were deleted. Both stores ended empty, and `public/api/data/` was never created.

### Open items

1. **Prompt 10:**
   - `e02`'s "See the Interior Design page" leads to the interim page until prompt 10 ships it.
   - `faqItemId` and `keepHyphenated` in `FaqSection` may be reused for its five FAQs.
   - **Do not** declare `faq` on `pages.interiors` for a different subset without checking that the schema mirrors the visible questions. `injectPageSchemas` emits whatever ids the entry lists.
2. **Prompts 11, 13 and 14:** `src/animations/` and `src/styles/layout.module.css` are used only by the old Contact and Industries pages now. `expertiseData.js` is imported only by the admin (prompt 15).
3. **Prompt 16 (motion):**
   - Any `ScrollTrigger.refresh()` cancels a smooth scroll already under way (Decision 2). ScrollManager's own hash scroll on other pages is exposed to the same thing if a page refreshes during it. The ledger works around it locally.
   - `LottieIcon` shows the complete static icon, then frame 0 of the draw-on when it starts playing. In the process panel this happens during the cross-fade.
   - If an open-licence `expertise-atmosphere` is ever obtained, it can replace the drawing in a 3:2 `Frame` with `reveal`.
4. **Prompt 17:**
   - Check the sticky index and the process panel with real mobile toolbars (`svh`).
   - Check the chips and the ledger at 200 % zoom.
   - At 320 px the hero `h1` is three lines at 40 px, with no overflow (measured); 320 px is outside this prompt's QA widths.
5. **Prompt 18:**
   - Validate `schema-faq` and `schema-services` with Google's Rich Results test once the domain is known (D-05). There is no static copy in `index.html`.
   - `/expertise`'s LCP was not measured; it is probably the `h1`.
   - The accordion headers' accessible names include the tagline ("01 Architectural Design & Consultancy Concept, planning…"). Decide whether the tagline should move out of the name.
   - A real screen-reader pass.
6. **Prompt 19:** Expertise has no in-page primary. The dock's "Start a project" is the primary throughout, and the chooser's chips are the page's ending action, as specified. The index entries push history entries (like anchors).
7. **The dashboard race** (prompt 03, Open item 1) showed on the baseline side in 3 of 8 parity runs here.
8. No VoiceOver or NVDA in this session; the accessibility tree and axe were checked instead. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-29 — Prompt 10: Interior Design (`/interior-design`)

**Branch:** `claude/ecstatic-hawking-ib86un`, from `db923f9` (prompt 09 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`, built in the worktree `../inarch-baseline` and served on port 8081 for parity. The prompt-09 state (`db923f9`) was built in the worktree `../inarch-p09` and served on port 8082, to tell new problems from old ones and to compare bundle sizes. Both worktrees were removed afterwards.

**Starting state, confirmed:**
- Prompts 01–05 and 09 are done:
  - the data: `interiors.js`, `services.js` (`e02`, `e07`), `process.js`, `faqs.js`, `projects.js`, `studioContent.js`;
  - the image keys: `interiors-hero-tall`, `interiors-inset`, `interiors-living`, `interiors-kitchen`, `interiors-detail-a/b/c`, the six `sw-*` swatches and the `pr-*-cover-tall` covers;
  - the kit: `Frame` with `arch`, `ProjectTile`, `Accordion`, `LineIcon`, `IconButton`;
  - the shell, where "Interior Design" is already the fourth navigation item;
  - the lead modal with its context line;
  - `generateFaqSchema` and the `faq` page key (prompt 09). The Expertise page's `e02` panel already links here.
- `/interior-design` rendered `PendingPage`, and `SEOHead` resolved it to `pages.pending` (noindex).
- Owner decisions read from `00_INDEX.md` §12. None conflicts with this prompt. Applied here: D-06 (the seven services as listed), D-07 (tiles show no location, year, area or client), D-03 (no email link), D-13 (no Icons8 asset ships, so no credit is owed).
- **Data brought into line first** (the prompt's wording overrides the data module, which prompt 02 had written before this prompt existed):
  - `interiors.js` room stories: titles and sentences replaced with the prompt's verbatim copy ("Made-to-measure details" → "Made to measure");
  - swatch captions: "Veined stone-look surfaces", "Lattice-cut screens", "High-gloss cabinetry", "Framed wall mouldings".
  - No admin-bound value is involved.
- No new content gap was found, so `00_INDEX.md` is unchanged.

### Files

**Created**

| Area | Files |
|---|---|
| Page | `src/pages/Interiors/InteriorsPage.jsx`, `InteriorsPage.module.css`, `index.js` |
| Sections | `src/pages/Interiors/sections/InteriorsHero`, `ScopeSection`, `RoomStories`, `MaterialBoard`, `InteriorProcess`, `InteriorProjects`, `InteriorFaq`, `InteriorClosing` (each `.jsx` + `.module.css`) |
| Tests | `src/pages/Interiors/__tests__/InteriorsPage.test.jsx` (14 tests) |
| Evidence | `prompts/evidence/prompt-10/first-screens-390.jpg`, `first-screens-1440.jpg` (the four first screens side by side, see Evidence) |

**Changed**

- `src/App.jsx`: `/interior-design` lazy-loads `./pages/Interiors/InteriorsPage` through `lazyWithPreload` / `lazyRoute`, and `ROUTE_PRELOADS` uses its `preload()`. The header comments are updated. `PendingPage` stays for `/portfolio` and `/portfolio/:slug`.
- `src/config/seo.js`: `pages.interiors`:
  - path `/interior-design`, breadcrumb `navLabel('/interior-design')` ("Interior Design");
  - title `titled('Interior Designers in Patna, Bihar')`;
  - the prompt's description, word for word;
  - the existing §12 keywords;
  - `index, follow`;
  - `faq: ['q3', 'q4', 'q6', 'q7', 'q8']`.
- `src/components/common/SEO/SEOHead.jsx`: `/interior-design` is removed from `PENDING_PATHS`, so `ROUTE_MAP['/interior-design']` (already `pages.interiors`) now resolves.
- `src/data/interiors.js`: the reconciled stories and captions, plus `processNotes` and `interiorProjectSlugs`. `src/data/__tests__/content.test.js`: one test ties the notes to FAQ q3 and q4, and the tiles plus stories to all seven projects.
- `src/components/ui/Frame/Frame.jsx`: `'3/4'` in `RATIOS` (Deviation 3).
- `src/hooks/useScrollLock.js` and `src/hooks/__tests__/overlayHooks.test.jsx`: the restored offset is handed to ScrollTrigger (Deviation 5).
- `public/index.html`: a route-guarded preload for this page's hero (Deviation 4).
- `src/components/shell/__tests__/seoRoutes.test.js`: `/interior-design` is no longer expected to be pending; a test for its entry.
- `CHANGELOG.md`.

**Deleted:** nothing. The page replaced the interim `PendingPage` only for this route; `PendingPage` still serves `/portfolio` and `/portfolio/:slug` until prompts 11 and 12.

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing. `siteConfig.js`, `expertiseData.js` and `webhookSubmit.js` have no diff, and `pages.admin` is unchanged, so every admin-bound value is unchanged.

### Decisions

1. **The tone rhythm is as specified:** paper → sand → paper → dark → sand → paper → sand → dark. Forest appears twice. Terracotta appears more often than elsewhere, but always small:
   - the scope numerals (terracotta-500, display size, 3.36:1 on sand);
   - the process numerals (terracotta-700 labels on the paper cards, 6.18:1);
   - the swatch captions (terracotta-300 on forest, 7.74:1);
   - the 1 px arch outline.
2. **The arch, and only here.** The hero, its inset and every room-story photograph sit in `Frame arch`. The closing arch is a CSS outline with the same radii. Nothing in the kit's defaults changed. `border-radius: 9999px 9999px 0 0` resolves to exactly half the width on every frame (Evidence: hit-tested).
3. **The hero at each width:**
   - **Phones:** the copy starts 112 px from the top (clear of the 72 px masthead), then the button, the link below it, and the arch at the full content width.
   - **Tablet:** the copy is placed in columns 1–5 and the arch in 5–8 on the same row; the arch is drawn over the shared column. The lede and actions are kept to four of the copy's five columns (`80% − 0.2 × gap`), so no text runs under the arch. The two words of the headline never reach column 5.
   - **Desktop:** an `88svh` band with 120 px top and 48 px bottom padding, and the copy vertically centred in columns 1–6. The arch is `min(5 columns, min(78svh, 88svh − 168px) × 0.8)` wide, so the band never has to grow on common screens (Deviation 1).
4. **The inset on desktop:**
   - its right edge sits one column inside the big arch (`right: calc(100% − 1 column)`), so it overlaps that arch's lower-left corner by exactly one column and stands over column 7;
   - it is `min(200px, 2 columns + gap)` wide, including a 6 px paper ring; the drawn photograph is 118 px at 1024, 158 at 1280, 176 at 1440 and 188 at 1920;
   - it never meets the copy, which ends at column 6;
   - it drifts as a whole: `data-m-parallax="7"` on the inset, whose own `[data-m-media]` layer moves, so no edge of the crop ever shows;
   - it rises 40 px (`data-m-rise="40"`), 0.2 s after the big arch's shutter starts (0.3 s → 0.5 s).
5. **The room stories:**
   - The section is titled with a visible `h2`, "Room by *room.*" (display-md), with no eyebrow number: the numbered eyebrows 01–05 belong to the other sections.
   - Each photograph is rendered where it is shown. The sticky frame's three layers exist from 1024 px only; the stories' first photographs exist below 1024 only (`display: none`, lazy). A hidden copy is never requested (checked at 390 and 1440).
   - The current story is the last one whose top has passed the middle of the viewport. It is read by an IntersectionObserver on the top half of the viewport and recomputed from every story, the approach of Expertise's process (prompt 09), which survives instant jumps.
   - The frame cross-fades on opacity (400 ms, in-out) and simply switches under reduced motion.
   - Crops in taller frames use `object-position`:
     - `interiors-living` at 77 %, centred on the green fluted arch;
     - `interiors-detail-c` at 100 %: the hob and wall units, clear of the glazed cabinets that hold the branded carton prompt 02 flagged.
   - A single-project story links "See this project", with a visually hidden ": {project title}" so the three links are distinguishable out of context. The kitchens story links both kitchens by title.
6. **The material board:** the sentence is the PDF §2 "Attention to Detail" principle (`studioContent.philosophy`, `id: 'detail'`). The PDF has two "Attention to Detail" sentences; this one speaks of material selection and construction detailing, which is what the board shows.
   - **Drift:** each whole swatch drifts, values 3, 6, 4, 7, 5, 3, so a 7 never shows an edge of a crop.
   - **Offsets:**
     - phones: the right-hand column 32 px lower;
     - tablet: three across, the middle 48 px lower;
     - desktop: six across, alternating 0 / 48 px.
7. **The stepper:**
   - **Below 1024 px:**
     - the cards are 78vw, and the row behaves like Home's: full-bleed, mandatory snap, a trailing spacer so every step is exactly one card, `overscroll-behavior-x: contain`;
     - the row itself is focusable (`role="group"`, named "Process steps — use the arrow keys to move one step"); ← / → move one step and Home / End go to the ends;
     - the counter is a polite, atomic live region: it shows "3 / 7" and announces "Step 3 of 7";
     - previous / next use `aria-disabled` at the ends.
   - **From 1024 px:** the row is a plain list, not a focus stop, and has no counter or buttons. Each column's hairline runs on into the column's trailing padding, so the seven read as one continuous line, drawn column by column (0.08 s apart). Titles step down to body-lg Fraunces so all seven fit one row at 1024 with no word overflowing (measured).
   - Each card is `data-tone="paper"`, a raised surface on sand; from 1024 the paper fill is removed.
8. **The two process notes** are the prompt's wording, kept in `interiors.js`:
   - the first is FAQ q3's answer without its "Yes.";
   - the second is FAQ q4's opening clause, ending "the proposed spaces" (§6, item 05's words).
   - A content test ties both to the FAQ data.
9. **Projects:** the three tiles come from `interiorProjectSlugs`; together with the stories they reach all seven projects (tested). Their index is the portfolio number (01, 03, 04), as on Home. "Open the portfolio — all seven projects" is the prompt's text, and a test ties "seven" to `projects.length`.
10. **Questions:**
    - the five FAQs come from `interiorFaqIds`; `pages.interiors.faq` lists the same ids literally, and a test checks the two match;
    - items are `faq-<id>`, so `#faq-q7` opens its question;
    - `keepHyphenated` and `faqItemId` are local copies (importing Expertise's section would pull its module and CSS into this chunk).
11. **Both enquiry CTAs** call `openLeadModal('interiors-hero' | 'interiors-closing', { service_interest: 'Interior Design', context: { label: 'Interior Design — hero' | '… — closing' } })`.
    - The service title is service e02's own `title`, and the eyebrow is the navigation label; nothing is typed.
    - Both carry `data-primary-cta`, so the dock steps down while either is in view (seen at 390 and 1440).
12. **`usePageReady(heroReady)`, as on Home.** The page is ready once the hero photograph has loaded; a layout-effect check catches a cached or preloaded file. With the preload the curtain lifts onto a finished first screen.
13. **Bundle:**
    - Main JS is 602,906 B (196,477 B gzip), against 602,423 B (196,514 B gzip) for `db923f9`.
    - The Interiors chunk is 25,099 B JS (8,395 B gzip) plus 18,660 B CSS (4,109 B gzip).
    - There are 25 JS files (24 before; +1 is this page). No chunk contains `__lab`.

### Deviations from the prompt

1. **The desktop arch is sized to fit the `88svh` band**, not a fixed 78svh: `min(78svh, 88svh − 168px)` tall, and never wider than columns 8–12 (× 1.25). At 1440 × 900 it is 499 × 624 px. A literal 78svh arch (702 px) plus the 104 px masthead cannot fit in an 88svh band (792 px) without the arch reaching under the masthead's phone number. On most screens the five columns are the limit anyway.
2. **The inset stands over column 7, not 6–7.** A 200 px frame in columns 6–7 could not reach the big arch in column 8: the gap is 2 columns plus 2 gaps, 228 px at 1440. Its right edge is therefore set one column inside the big arch, which also keeps it clear of the copy (columns 1–6) at every width.
3. **Kit extension:** `Frame` accepts `'3/4'` (one entry in `RATIOS`). The prompt asks for paired story photographs "at 3:4 each", and the kit had no 3:4. This is additive; no existing call changes.
4. **`public/index.html` gains a route-guarded preload** for `/interior-design`: the `interiors-hero-tall` AVIF set with the same `imagesizes` as `HERO_SIZES`, and the italic Fraunces face. It is not in the prompt's file list, but without it LCP failed the prompt's own budget:
   - without it: median **2,832 ms** (2,656–2,924); the hero is requested only at about 1.56 s, after the page chunk runs, then fades in;
   - with it: median **2,140 ms** (2,092–2,236), the hero being the LCP element, fetched once.
   - The guard keeps every other route from requesting it (checked).
5. **`src/hooks/useScrollLock.js` is changed** (it is not in the file list). This fixes a pre-existing bug the regression pass found: on `/expertise` the lead modal (and the index overlay) put the visitor back at the top of the page on close, not at their offset. It happened in production on every close, at 390 and 1440, and **it reproduces on the prompt-09 build** (`db923f9`), so it is not caused by this page.
   - **Cause:** the lock restores the offset with a native `scrollTo`, which ScrollTrigger does not see. ScrollTrigger's cached scroll value is still the 0 it read while the body was fixed.
   - The refresh the lock schedules then calls `_recordScrollPositions()`, which busts the cache with `++cacheID`. When exactly one scroll event has fired since, that lands back on the global cache counter, so the stale 0 is "recorded".
   - The refresh scrolls to 0 to measure, and never restores, because `rec` is 0.
   - Which pages hit it depends on timing. Only Expertise did, in production; it did not happen in the dev build.
   - **Fix:** after the instant restore, the offset is also set through `ScrollTrigger.getScrollFunc(window)`, which updates the cache. The page is already there, so nothing moves.
   - **After the fix:** 14/14 modal closes restore exactly on four pages and three Expertise CTAs, and the index overlay restores on `/expertise` and here. Admin parity is unchanged (34/34).
   - The overlay-hook test now counts instant restores rather than all `scrollTo` calls, and a new test checks the hand-off.
6. **The FAQ headline has one italic phrase**, "About interior *projects.*". The prompt gives the words without an accent, but the contract gives every headline one, as prompts 08 and 09 did. The words are unchanged.
7. **The room stories have a visible `h2`, "Room by *room.*"** (Decision 5). The prompt names the section but gives it no heading, and the rules require an `h2` and an accessible name for every section.
8. **The SEO title goes through the site template**: "Interior Designers in Patna, Bihar | IN-ARCH". The prompt writes "… — IN-ARCH"; every IN-ARCH page uses `%s | IN-ARCH` (prompts 04, 08 and 09 did the same), and the words are the PDF §12 title.
9. **The second process note is the prompt's sentence**, which shortens FAQ q4's answer ("…the proposed spaces" for "…the proposed architectural form, materials, finishes and spatial experience"). The FAQ itself is shown verbatim lower on the page.
10. **The unit test stubs `useMotionScope`.** In jsdom every box is 0 px, so ScrollTrigger's `end` is 0 (falsy), and its refresh re-enters itself while `once` triggers kill themselves. With this page's mix of immediate and scrolled motion that throws. It is a jsdom artifact; in Chromium every reveal was checked to complete.
11. **Extra exports, for the tests:**
    - `InteriorsHero`: `INTERIOR_SERVICE`, `PAGE_LABEL`, `leadArgs`;
    - `RoomStories`: `storyLinks`;
    - `MaterialBoard`: `DETAIL_SENTENCE`, `DRIFT`;
    - `InteriorProcess`: `stepCounter`;
    - `InteriorProjects`: `interiorTiles`;
    - `InteriorFaq`: `interiorFaqs`, `faqItemId`, `keepHyphenated`;
    - `ScopeSection`: `RENOVATION_HEADING`;
    - the title ids.
12. **The QA passes were driven with Playwright** (as in prompts 01–09). The scripts stayed in the session scratchpad. The first-screen comparison images are committed under `prompts/evidence/prompt-10/`, as the prompt asks them to be attached to this log.

### Evidence

- **`npm test -- --watchAll=false`:** 26 suites, **352 tests, all passing** (335 before: 14 page, 1 content, 1 SEO route, 1 scroll-lock).
- **`npm run build`:** "Compiled successfully.", no warnings (sizes in Decision 13).
- **First impression** ([390](evidence/prompt-10/first-screens-390.jpg), [1440](evidence/prompt-10/first-screens-1440.jpg); Home, Studio, Expertise, Interior Design, left to right):
  - Without scrolling, the page name ("Interior Design" eyebrow and "Interiors, *composed.*"), the arch-framed living room and "Plan your interior" are all visible at both widths. At 390 the arch's top curve is 307 px into view at 844 px tall, and 196 px at 360 × 800.
  - It is the only first screen on paper, the only one with an arch, and the only split hero with a photograph beside the copy.
- **Layout** at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900, 1920 × 1080 and 844 × 390:
  - No horizontal scroll, and no element of `main` past the viewport (outside the swipe row).
  - No link or button under 44 × 44; the smallest text is 12 px (labels).
  - No swatches overlap; the seven steps are in one row from 1024 with no title overflowing.
  - Hero band heights: 676 (1024 × 768), 656 (1280 × 720, grown by 22 px for the copy), 792 (1440 × 900) and 950 (1920 × 1080), so 88svh where the content fits.
  - The inset never overlaps any text box of the hero.
- **Arch geometry**, hit-tested on every arched frame at each width: a point 3 px inside the ideal semicircle hits the frame and a point 3 px outside does not, at 20°, 45°, 70°, 110°, 135° and 160°. This covered 7 frames at 360, 390 and 768 and 6 at 1024–1920, with no failures; an ellipse would fail at 45°.
- **Sticky frame** (1024 × 768, 1280 × 720, 1440 × 900, 1920 × 1080):
  - its top sits at exactly 120 px at three points of the stories;
  - it is released with its column (bottoms equal, 0 px);
  - it fits above the dock (552 / 504 / 684 / 864 px tall);
  - it is static below 1024.
- **Cross-fade:** with each story at the middle in turn (and back to the first), the layers read 1/–/–, –/1/–, –/–/1 and 1/–/– (opacity 0.4 s in-out). Under reduced motion the transition is effectively 0.
- **Images:**
  - **At 1440, 10 distinct photographs:** `interiors-hero-tall`, `interiors-inset`, `interiors-living`, `interiors-kitchen`, `interiors-detail-c`, `interiors-detail-a`, `interiors-detail-b`, `pr-walnut-cover-tall`, `pr-panelled-cover-tall`, `pr-graphite-cover-tall`; plus the six `sw-*` texture crops.
  - **At 390, nine:** the inset exists only from 1024.
  - None is visible twice. The hidden phone or desktop copies are never requested.
  - Only the hero is eager (`fetchpriority="high"`); every `<img>` has `width`, `height`, `sizes` and alt text.
  - `interiors-inset` is drawn at 176 px at 1440 and 188 at 1920, never above 200.
  - The crops show none of prompt 02's listed blemishes; the ivory kitchen's carton is outside its 3:4 crop.
- **LCP** (390 px, DPR 3, 9 Mbps / 150 ms, 4× CPU, cache off, 5 runs): the LCP element is the hero `<img>` (`interiors-hero-tall-1080.avif`) in every run, median **2,140 ms** (Deviation 4). The preloaded file is fetched once, at 0.18 → 0.53 s.
- **Interaction suite (Playwright, 47/47, run again on the final build: 47/47):**
  - **Stepper at 390:**
    - "Next step" moves exactly one card (320 px), and ← / → / End / Home on the focused row move as specified;
    - the counter announces "Step n of 7";
    - Next is `aria-disabled` at step 7;
    - a 60 px-short programmatic swipe snaps to step 2, and the counter follows;
    - a vertical wheel over the row scrolls the page by 300 px.
  - **Hash links:** `#process` lands 32 px from the top at 390; `#projects`, `#process` and `#faq` land at 32 px at 1440; "See interior projects" lands `#projects` at 32 px; `#faq-q7` opens its question.
  - **SEO:**
    - title "Interior Designers in Patna, Bihar | IN-ARCH", `index, follow`, canonical `/interior-design` and the prompt's description;
    - `schema-faq` holds exactly the five questions shown, in order, and is removed after navigating to `/about`;
    - the breadcrumb reads Home → Interior Design.
  - **Navigation:** "Interior Design" is `aria-current="page"` in the dock and the overlay. Expertise `e02`'s "See the Interior Design page" arrives through the curtain, and the footer's link arrives at the top.
  - **Lead context:** both CTAs at 390 and 1440 show "Interior Design — hero / closing" with Interior Design pre-selected. Four submitted leads carry `source: interiors-hero / interiors-closing` and `service_interest: Interior Design` (intercepted and stored), and focus returns to the opener. The leads were deleted.
- **Keyboard** (390 touch, 1440, 844 × 390): 20 / 17 / 20 stops in `main`, in reading order. The stepper row and its buttons are stops below 1024 only. Every stop has a 2 px solid ring, and at 390 and 1440 no focused control is ever under the visible dock. See Open item 2 for 844 × 390.
- **Contrast** (pairs on this page): espresso on paper 15.86:1; ink-2 on paper 8.73:1 and on sand 7.30:1; terracotta-700 on paper 6.18:1 and on sand 5.17:1; terracotta-500 accents 4.01:1 on paper and 3.36:1 on sand (display sizes only); terracotta-300 on forest 7.74:1; mist on forest 8.93:1; the strong rule and the card borders 3.06–3.66:1. No text sits on a photograph. Axe reports nothing.
- **Reduced motion** (390, 1440): all 96 motion elements are at opacity 1 with no transform; every shutter cover rests off its image; there is no SplitText, no Lottie request and no curtain; the story frame switches with no fade.
- **`public-check`** (production build on PHP, 10 routes × 7 widths + reduced motion):
  - **81/90 clean**, and **`/interior-design` is 9/9** (also run on its own): no console errors, no failed requests, no overflow, zero serious or critical axe violations, every target ≥ 44 × 44.
  - The 9 failures are the pre-existing legacy `/contact` card-label contrast (prompt 01, Open item 7), the same as prompts 01–09.
  - Run twice: before the scroll-lock fix, and again on the final build, with the same result.
- **`node scripts/qa/lead-flow.js`:** 37/37, before and after the scroll-lock fix.
- **Admin parity:**
  - Calibration (baseline against itself): 34/34.
  - Baseline against this branch before the scroll-lock fix: **34/34 identical**, with 0 pixels and 0 digest differences.
  - On the final build: 33/34, 33/34, then **34/34**. Both misses were `dashboard-*`, its status breakdown rendered without data on one side. The second miss was noted by the harness as "dashboard-390 at http://127.0.0.1:8081 never showed the seeded leads", the **baseline** side: the pre-existing dashboard race (prompt 03, Open item 1).
- **Regression pass** (production build on PHP, Playwright; **44/44** on the final build):
  - **Routes:** the nine routes at 390 and 1440 have one `h1`, `main` / `nav` / `footer`, no overflow and no console errors, with the right robots. `/interior-design` is now indexable; `/portfolio`, the case study and the 404 are `noindex`.
  - **The sheet** from "Plan your interior", Home's "Start a conversation" and Expertise's "Discuss this service": focus moves in and stays in after 14 Tabs, Escape closes it, focus returns to the opener, and the scroll offset is restored exactly. The Expertise case failed before the scroll-lock fix (Deviation 5).
  - **The index overlay** on `/expertise` and here: the offset is restored (2400 → 2400).
  - **Enquiries:**
    - a real enquiry from this page's closing succeeds and carries the 21 frozen keys (+ `context_label`);
    - the same mobile through `/contact` gives `duplicate: true` and the notice;
    - a fresh number through `/contact` is stored.
  - **Admin**, with 13 leads:
    - `/admin` redirects to login; login works; the dashboard shows the counts and the newest leads in Recent Enquiries;
    - the leads page: search (one row); Status, Interested In ("Interior Design"), Source (`interiors-closing`) and Date Range; sorting by Name both ways; pagination ("11–13 of 13");
    - inline status (saved `contacted`); bulk select with "Delete Selected" and its cancelled confirm (all kept); CSV export (contains the lead) and import ("Imported 0 leads (13 duplicates skipped)"); row delete (Cancel keeps it, Delete removes it);
    - the detail page with name, mobile, email, interested-in, message, source (`interiors-closing`) and page URL (`/interior-design`); a note and a status change, both saved (`consultation_booked`);
    - the Guidelines gate and its four tabs, and logout;
    - no page errors.
- Every test lead and the parity seeds were deleted: both stores ended empty, and `public/api/data/` was never created.

### Open items

1. **Prompts 11 and 12:** the tiles and story links point at `/portfolio/<slug>`, which still renders the interim page. "Open the portfolio — all seven projects" leads to the interim `/portfolio`.
2. **Prompt 17 (landscape):** at 844 × 390 a focused `ProjectTile` is taller than the space above the dock, so its lower part (the title row) sits under the dock while its image and the top of its ring stay visible. WCAG 2.4.11 (AA) is met, since the control is not entirely hidden, but the prompt's "the dock never hides a focused control" is not. **Home's tiles do exactly the same** (measured), so it is a shared tile-in-landscape issue: shorter covers in short landscape viewports, or scrolling a focused tile's title into view, would fix both.
3. **Prompt 16:**
   - `LineIcon` still fetches its SVG on mount (prompt 03, Open item 7). This page's seven process icons are requested at load.
   - The hero's shutter cover is paper over a paper band, so the arch "opens" from an empty shape; check that it reads as intended in the motion pass.
4. **Prompt 18:**
   - Validate `schema-faq` for this route with Google's Rich Results test once the domain is known (D-05).
   - The preload in `index.html` repeats `HERO_SIZES` and the manifest's AVIF set; keep them in step if either changes.
   - A real screen-reader pass of the stepper's group and its live counter.
5. **Prompt 19:** this page has two in-page primaries, the hero's "Plan your interior" and the closing's "Book an interior consultation". The dock steps down for both.
6. **ScrollTrigger and native scrolls:** any other code that moves the page with a native `scrollTo` and then refreshes ScrollTrigger can hit the same cache edge (Deviation 5). The lock now syncs; prompt 16 may want `hashScroll.js` to do the same.
7. No VoiceOver or NVDA in this session; the accessibility tree and axe were checked instead. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-29 — Prompt 11: Portfolio listing and filtering (`/portfolio`)

**Branch:** `claude/zealous-mccarthy-nlbu1t`, from `1073d89` (prompt 10 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`, built in the worktree `../inarch-baseline` and served on port 8081 for parity (removed afterwards). For the bundle comparison, the prompt-10 state was built in place (stash) and then restored.

**Starting state, confirmed:**
- Prompts 01–10 are done:
  - `src/data/projects.js` (six categories, seven projects) and the `pr-*-cover-tall` / `-wide` keys;
  - the `nothing-here` illustration;
  - the kit (`ProjectTile`, `Chip`, `Illustration`);
  - the shell, where "Portfolio" is the fifth navigation item and `/portfolio` rendered `PendingPage`;
  - the lead modal.
- Home, Studio, Expertise and Interior Design already link to `/portfolio` and `/portfolio/<slug>`.
- Owner decisions read from `00_INDEX.md` §12. **D-17 confirms the forward of `/industries` to `/portfolio`**, so `src/pages/Industries/` was deleted as the prompt says. Applied here: D-07 (tiles show only number, category and title), D-21 (no dummy names), D-03 (no email).
- **Data brought into line first:** the Landscape category's id was `landscape-outdoor`. Prompt 02's own rule is "category ids are kebab-case titles", and this prompt's QA names `?category=landscape-outdoor-spaces` as the empty category. The id is now `landscape-outdoor-spaces`. Nothing referenced the old id, and no admin-bound value is involved.
- No new content gap was found: §13 already lists the missing architecture work, so `00_INDEX.md` is unchanged.

### Files

**Created**

| Area | Files |
|---|---|
| Page | `src/pages/Portfolio/PortfolioPage.jsx`, `PortfolioPage.module.css`, `index.js` |
| Sections | `src/pages/Portfolio/sections/PortfolioHeader`, `FilterBar`, `ProjectGrid`, `InviteTile`, `EmptyState` (each `.jsx` + `.module.css`) |
| Filter | `src/pages/Portfolio/usePortfolioFilter.js` |
| Tests | `src/pages/Portfolio/__tests__/usePortfolioFilter.test.jsx` (12), `PortfolioPage.test.jsx` (12) |
| Evidence | `prompts/evidence/prompt-11/portfolio-390.jpg`, `portfolio-768.jpg`, `portfolio-1440.jpg` (full pages, reduced motion) |

**Changed**

- `src/App.jsx`:
  - `/portfolio` lazy-loads `./pages/Portfolio/PortfolioPage`; `ROUTE_PRELOADS` uses its `preload()` for `/portfolio` and `/industries`.
  - `/industries` is `<ForwardToPortfolio />`: a `<Navigate replace>` to `/portfolio` that keeps the query and fragment (Deviation 2).
  - `ScrollManager` gets the one guard (Deviation 3), using `Navigate` and `useNavigationType` from `react-router-dom`.
  - The header comments are updated.
- `src/components/shell/transition/TransitionProvider.jsx`: one guard in its location effect (Deviation 4).
- `src/config/seo.js`: `pages.portfolio` (Deviation 1 for the title); `pages.industries` and the `industriesData` import removed; header comments.
- `src/components/common/SEO/SEOHead.jsx`: `/industries` leaves `ROUTE_MAP`, and `/portfolio` leaves `PENDING_PATHS`. `/portfolio/<slug>` stays pending for prompt 12.
- `src/components/ui/ProjectTile/ProjectTile.jsx` (`ratioMd`, `loading`) and `src/components/ui/Picture/Picture.jsx` (`loading`): Deviation 6.
- `src/data/projects.js`: the category id (above) and a header note that ids are URL values.
- `src/data/navigation.js`: the `/industries` comment. `src/data/__tests__/navigation.test.js`: a test title. `src/components/shell/__tests__/seoRoutes.test.js`: `/portfolio` is no longer pending; tests for its entry and for `/industries` having none.
- `src/pages/Contact/ContactPage.module.css`: one comment reworded, so the cleanliness search finds no "Who We Serve" outside the admin. The CSS output is unchanged; comments are stripped.
- `package.json`: `jest.moduleNameMapper` also maps `gsap/Flip` (Deviation 7).
- `public/index.html`: a route-guarded preload of the first tile's photograph and the italic face, for `/portfolio` and `/industries` without a `category` (Deviation 12; added in a second commit).
- `CHANGELOG.md`.

**Deleted:** `src/pages/Industries/` (`IndustriesPage.jsx` + `.module.css`, `index.js`, and the `HeroSection`, `SectorsSection` and `CtaSection` pairs) and `src/data/industriesData.js`. Before deleting, a search found no importer other than `App.jsx` and `seo.js`.
- `src/animations/` and `src/styles/layout.module.css` are now used only by the old Contact page (prompts 13 and 14).

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing.
- `siteConfig.js`, `expertiseData.js` and `webhookSubmit.js` have no diff, and `pages.admin` is unchanged, so every admin-bound value is unchanged.

### Decisions

1. **All tiles are always rendered; the filter hides them.**
   - `ProjectGrid` renders every project once, in data order, as a list item carrying `hidden`. The same elements can then be measured before and after a change (GSAP Flip needs that), and keyboard focus is never lost to an unmount.
   - Each visible cell gets its place from its position among the **visible** tiles, as attributes: `data-phone` (tall · wide), `data-col` (left · right) and `data-slot` (a · b · c · d). `:nth-child` would count hidden tiles.
   - The desktop pattern is explicit `grid-column` placement with sparse auto-placement:
     - A `1 / span 7`;
     - B `9 / span 4`, `margin-top: 96px`;
     - C `1 / span 4`;
     - D `6 / span 7`, `margin-top: 64px`;
     - row gap 128 px.
   - The tablet's lower right column uses `position: relative; top: 96px`, and the grid gets 96 px of bottom padding when the last tile is on the right.
   - Offsets are margins or `top`, never transforms, because the re-flow animates transforms.
2. **The two shapes balance on desktop.** A 7-column 3:2 frame and a 4-column 4:5 frame are almost the same height (505 and 519 px at 1440), which lets the pattern read as one staggered spread.
   - **The invitation is always 4:5 and four columns wide**, at the slot's outer edge: columns 1–4 in A or C, 9–12 in B or D. In a 7-column slot at 4:5 it would be a 757 × 946 px forest block.
   - On phones it is never inset, because only "the 3:2 tiles" are.
3. **Each tile's crop follows its shape** at every breakpoint:
   - the phone image is the phone shape's cover;
   - the `art` sources are the desktop shape's cover from 1024 px and the tall cover from 768 px;
   - the frame gets `ratio`, `ratioMd` and `ratioLg`;
   - `sizes` is computed per tile: 7 columns ≈ 53vw (888 px at the cap), 4 columns ≈ 29vw (490 px), tablet 45vw, phones the column minus the inset.
   - No image is drawn wider than its largest file: the graphite kitchen's 960 px wide cover is drawn at most 878 px wide, at 1920.
4. **The filter is caught in two commits.**
   - The URL changes first (`filterKey`). A layout effect measures the old layout with `Flip.getState`, which also brings a running re-flow to its end after recording where the tiles are in flight.
   - The effect then sets the displayed state, and the next layout effect animates. Both commits happen before the browser paints.
   - So a chip, "Show all work" and any URL change re-flow the same way, and ten rapid switches always start from where the tiles are.
5. **The re-flow** (`ProjectGrid.jsx`, Flip registered in that module, so it ships only in the Portfolio route's chunks):
   - `Flip.from(state, { scale: true, simple: true, absoluteOnLeave: true, duration: 0.6, ease: 'power3.inOut' })`. Tiles that stay slide, leaving tiles fade out in place (absolute), and entering tiles fade in.
   - **A tile that stays but changes shape cross-fades instead of sliding.** Flip can only morph size through `scale`, which stretches photographs and text, or through `width` / `height`, which are layout properties. Such a tile is left out of the Flip targets. A clone of its old self is put into an inert, `aria-hidden` layer at its recorded place and fades out, while the tile itself fades in at its new place. On desktop and tablet no tile changes shape between today's filters; on phones some do, because shapes alternate.
   - The grid's `min-height` is held at its old height until the re-flow ends (Decision 6), then released. After that `scheduleRefresh()` lets pending reveals measure their new places.
   - Everything is created through `useGSAP`'s `contextSafe`, and one timeline holds the Flip, the cross-fades and the clean-up (`onComplete` and `onInterrupt`).
   - `simple: true` skips Flip's matrix walk: the tiles are never rotated or skewed. It cut the worst setup frame at 4× CPU from 150 to about 100 ms.
   - **Cells are memoised** (`GridCell`), so a change re-renders only the cells whose slot or visibility changes.
6. **Scroll on a change.**
   - At the top of the page nothing scrolls: the filter navigation keeps the offset (Deviation 3).
   - On desktop, when the bar is stuck (the visitor is inside the grid) and the results' top is above it, the page **glides up** to put the results just under the bar. It uses a rAF loop with the re-flow's own easing and duration, never scrolls down, and stops at once for any wheel, touch, key or pointer input. Under reduced motion it is one instant scroll. Without this, a visitor at the bottom of "All" who picks "Modular Kitchens" was left looking at empty space and then the footer, as the page clamped.
   - A rAF loop rather than a tween, so nothing is left to revert, and nothing scrolls, if the page unmounts mid-glide.
7. **Reveals are wired only on tiles that are shown** (`reveal={visible}`, `rise={visible}`, and the invitation's `motion`). This was found when the invitation's button had `data-m="fade"` and a direct load of `?category=modular-kitchens` crashed into the ErrorBoundary at every width. The cause is in ScrollTrigger 3.15:
   - creating an immediate trigger (`fade`, `rule`, `lines`) force-refreshes earlier triggers that have not initialised yet;
   - a hidden tile's `once` shutter trigger has `end` 0, so it kills itself inside that loop;
   - the loop then reads `.end` of a trigger that is gone, and throws.
   - With hidden tiles unwired, no zero-size trigger exists at setup, or at the scope's rebuild when the viewport crosses 1024 px (checked: 30/30 across five filter states, resized across both breakpoints).
   - A tile that appears later simply fades in with the re-flow.
8. **The invitation tile.**
   - An `h3` ("Your space, *next.*") and the kit `TextLink` as a real `<button>` ("Start a project"), whose `::after` is stretched over the tile, so the whole tile is the button while the heading stays a heading.
   - Nothing between the button and the tile may carry a transform: a transformed ancestor becomes the containing block of the `::after` and shrinks the hit area. The reveal therefore rises the tile as one block. Measured: six points from corner to corner all hit the button, at 390, 768 and 1440, with and without motion.
   - The focus ring is drawn on the `::after`, around the whole tile at 3 px, in the light surround's focus colour (terracotta-700 on ivory, 5.77:1). The dark tone's terracotta-300 would be 1.9:1 against the ivory surround.
   - It carries `data-primary-cta`, so the dock steps down while it is in view (seen at 390 and 1440).
9. **The filter bar.**
   - The chips never unmount, so focus stays on the pressed chip. Pressing the pressed chip does nothing.
   - The status region is a visually hidden `role="status"` paragraph: "Showing all 7 projects", "Showing 3 projects in Modular Kitchens", or "Nothing to show in this category yet.".
   - On phones the row is a full-bleed sideways scroller with the gutter as padding and scroll padding, so at rest it sits inside the gutter. It has 8 px of block padding so focus rings are not clipped. The pressed chip is brought into view by setting `scrollLeft` (instant on arrival, smooth afterwards); `scrollIntoView` would also have moved the page.
   - From 1024 px it is `position: sticky; top: 0` on `--ia-bg`, a direct child of the projects band, under a hairline. Its bottom hairline is always present, transparent until a sentinel says it is stuck, so nothing shifts.
   - It is 72 px tall (`--portfolio-bar-h`). Focused tiles get `scroll-margin-top` of that plus 24 px from 1024 px, so keyboard focus never lands under it.
10. **"Show all work"** unmounts with the empty state, so the page moves focus to the "All" chip after the change.
11. **The header's count is the total** ("07 projects"), derived and zero-padded. The status region and the chips carry the filtered counts.
12. **Headings and names.**
    - The projects band has a visually hidden `h2`, "Projects", which names the region; the header is named by its `h1`.
    - Tiles keep the kit's decorative photographs (`alt=""`), because the title names the link. The empty-state illustration's alt text is "Two blank clipboards".
    - The empty list is `hidden` in the empty state, so no empty list is announced.
13. **Ready and first screen.**
    - `usePageReady()` is called with no argument: the first screen is type and controls.
    - The first visible tile is `priority`, the second `loading="eager"`, and the rest are lazy; hidden tiles never load.
    - Tiles already in view at mount get `data-m-now` (with small delays) in a layout effect that runs before the band's `useMotionScope`, so they open as the curtain lifts rather than under it.
14. **Bundle.**
    - Main JS is 601,519 B, against 602,906 B after prompt 10: `seo.js` no longer pulls in `industriesData`.
    - The Portfolio chunk is 13,367 B JS (5,355 B gzip) plus 6,846 B CSS (2,004 B gzip). webpack splits GSAP Flip into its own chunk, 24,552 B (9,328 B gzip), which only this route loads.
    - There are 26 JS files (25 before: the Industries chunk became the Portfolio chunk, plus Flip). No chunk contains `__lab`.

### Deviations from the prompt

1. **The SEO title goes through the site template:** "Architecture & Interior Design Portfolio | IN-ARCH". The prompt writes "… — IN-ARCH". Every IN-ARCH page uses `%s | IN-ARCH`, as prompts 08–10 did. The description is the prompt's, word for word.
2. **`/industries` keeps its query and fragment** when it forwards: `<ForwardToPortfolio />` renders `<Navigate to={{ pathname: '/portfolio', search, hash }} replace />`, rather than the prompt's literal `<Navigate to="/portfolio" replace />`.
   - `webhookSubmit.js` reads `utm_*` from the current URL when a lead is sent. A campaign link to `/industries?utm_source=…` would otherwise lose its UTM values on a lead sent from the page it lands on, which the old sector page's own CTA kept.
   - `/industries?utm_source=test` therefore ends on `/portfolio?utm_source=test`. The pathname and canonical are `/portfolio`.
3. **The `ScrollManager` guard also checks the navigation type:** `if (location.state && location.state.preserveScroll && navigationType !== 'POP') return undefined;`.
   - A history entry keeps its `state`. Without the POP check, going back from a case study to `/portfolio?category=…` kept the case study's (clamped) offset instead of starting at the top, which the prompt forbids ("every other navigation … must still reset to the top").
   - It is still the only change to `ScrollManager`.
4. **`TransitionProvider` is changed** (it is not in the file list). Its location effect treats every new `location.key` with an unchanged path, other than a POP, as a new page: it moves focus to `<main>` and announces the title. That would have taken focus off the pressed chip on every filter change ("focus stays on the pressed chip").
   - It now returns early when the path is unchanged and `location.state.preserveScroll` is set.
   - Clicking the current page's link is unaffected (no state), and the curtain was never involved: the filter navigates through the router, not the provider.
5. **Data:** the category id `landscape-outdoor` became `landscape-outdoor-spaces` (see Starting state).
6. **Kit extensions (additive):**
   - `ProjectTile` forwards `ratioMd` to `Frame`, for the 4:5 tablet ratio between the phone and desktop shapes, and `loading` to `Picture`.
   - `Picture` takes `loading="eager"` (eager without `fetchpriority`), for "the first two tiles' images load eagerly (`priority` on the first only)".
   - No existing call passes either.
7. **`package.json` `jest.moduleNameMapper`** maps `gsap/Flip` to `gsap/dist/Flip.js`, as prompt 03 did for ScrollTrigger and SplitText (their entry files are ESM). The page test runs as a reduced-motion visitor: jsdom reports no 3D-transform support, which sends GSAP down `_renderNon3DTransforms`, and that throws when Flip calls `renderTransform(1)` without a cache. In Chromium the 3D path is used, and the re-flow is checked there.
8. **Shape-changing tiles cross-fade instead of sliding,** the grid's height is held during the re-flow, and the page glides when the bar is stuck (Decisions 5 and 6). The prompt's "tiles that stay slide" cannot hold for a tile that changes between 4:5 and 3:2 without stretching it.
9. **Layouts the prompt leaves open:**
   - the header starts 136 px from the top at tablet width;
   - the filter bar is sticky from 1024 px only, as the prompt's "Desktop" says (at 768 the three chips fit in one row);
   - tablet row gap 64 px.
10. **The cleanliness search is not empty.** `grep -ri "who we serve\|industriesData" src` still matches three admin-frozen files: `src/admin/pages/guidelineContent/SEOSetupGuide.jsx`, `DeveloperGuide.jsx` and `DeploymentGuide.jsx`. They are the Guidelines tab's documentation of the previous site (D-20: untouched). Outside `src/admin/` it returns nothing.
11. **The QA passes were driven with Playwright** (as in prompts 01–10). The scripts stayed in the session scratchpad. Full-page screenshots are committed under `prompts/evidence/prompt-11/`.
12. **`public/index.html` gains a route-guarded preload** (not in the file list), following prompts 06 and 10. It covers the first tile's two crops (`pr-walnut-cover-tall` below 1024 px, `-wide` from 1024) with the tile's own `sizes`, and the italic face for the headline's accent.
    - It runs only for `/portfolio` and `/industries` without a `category` parameter: a filtered link starts with another project, so it gets no preload rather than a wrong one.
    - A unit test ties `imagesizes` to `tileSizes(0)` and both sets to the manifest.
    - The first tile's photograph is the page's LCP element. Without the preload it was only discovered after the page's chunk had run.
    - **LCP at 390 px** (DPR 3, 9 Mbps / 150 ms, 4× CPU, cache off, 5 runs): median **2,476 → 2,048 ms**; range 2,344–3,060 → 1,888–2,232 ms. CLS 0.0003 → 0.

### Evidence

- **`npm test -- --watchAll=false`:** 28 suites, **378 tests, all passing** (352 before: 12 filter hook, 12 page and pattern, 2 SEO route); **380** after the preload commit (2 preload tests).
- **`npm run build`:** "Compiled successfully.", no warnings (sizes in Decision 14). `npm ci` from the lockfile succeeded.
- **Development server** (StrictMode), at 390, 1440 and 1440 with reduced motion: load `/portfolio`, `?category=nonsense` and `/industries`, switch four times, then "Show all work". No React warning, console error or page error.
- **Filter, every path (Playwright, 198/198)**, at 390 (touch), at 1440, and at 390 with reduced motion:
  - **Direct loads** of All, `interior-design`, `modular-kitchens`, `landscape-outdoor-spaces` and `nonsense` give the right tiles in order, the right status sentence, exactly one chip pressed (none in the two empty states), the empty state exactly when expected, the title "Architecture & Interior Design Portfolio | IN-ARCH" and the canonical `…/portfolio`.
  - **Clicking** each chip from 120 px down: the right tiles, sentence, pressed chip and URL; `history.length` unchanged; the scroll offset unchanged (±0 px); focus on the chip; the curtain never visible (sampled every frame for 900 ms).
  - **Keyboard:** Tab plus Space, then Tab plus Enter, both filter, and focus stays on the chip.
  - **Back and forward:** from a filtered list into a case study and back, the filter is restored and the page starts at the top (`scrollY` 0). Back again leaves the portfolio (no filter steps in history), and forward returns to the filtered list.
  - **"Show all work"** clears the parameter, shows all eight cells and puts focus on "All".
  - **Desktop:** the dock's "Portfolio" link while filtered and scrolled resets to the top and clears the filter.
  - **The redirect:** `/industries`, `/industries/` and `/industries?utm_source=test` all end on `/portfolio` (the last with its query) with the portfolio title, and the back button returns to the page before (`/about`), not to `/industries`. An in-app push to `/industries` lands on `/portfolio`.
- **Re-flow (Playwright, 66/66)**, at 390, 768 and 1440, with and without reduced motion:
  - one switch shows motion (and none under reduced motion), and the final tile boxes equal those of a fresh load of the same filter, to the pixel;
  - **ten switches 70 ms apart:** afterwards there is no inline style left on any tile, no hidden tile displayed, no tile below opacity 1, no grid `min-height`, no clone, and every box equals a fresh load. Focus is on the last chip pressed;
  - the grid's height never went below its starting height during the burst (1,934 / 1,216 / 1,496 px). Under reduced motion it changes directly to the new height.
- **Frames at 4× CPU** (CDP throttling, six switches per width, images decoded beforehand):
  - 390 px (DPR 3): 306 frames, median and p95 17.0 ms.
  - 1440 px: 305 frames, median and p95 17.0 ms.
  - **Each switch has one long frame, 33–117 ms**, at the click, before anything moves: React's two commits and Flip measuring the old and new layouts. A CPU profile attributes it mainly to GSAP's measuring (`CSSPlugin`, `getBoundingClientRect`, Flip) and about a fifth to React. The 600 ms of motion itself holds 60 fps. See Open item 3.
- **Layout (Playwright, 420/420)**, at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900, 1920 × 1080 and 844 × 390, for All, Interior Design and Modular Kitchens:
  - no horizontal scroll, and no element of `main` past the viewport (the chip scroller aside);
  - every link and button at least 44 × 44; no text below 12 px;
  - the invitation is always the last cell; no tile narrower than 280 px (narrowest: 291 px at 1024, and 300 px for a phone 3:2 tile at 360);
  - ratios: desktop 3:2 / 4:5 / 4:5 / 3:2 repeating; tablet 4:5 with the right column exactly 96 px lower; phones alternating 4:5 and 3:2, with each 3:2 tile exactly 20 px narrower;
  - no image drawn wider than its file's natural width.
  - Looked at by eye in full-page captures at 390, 768 and 1440. The crops show none of prompt 02's excluded blemishes.
  - One accepted residual remains: the ivory kitchen's 3:2 cover (`pr-ivory-cover-wide`) still holds the small carton prompt 02 accepted (its Decision 6; prompt 02, Open item 1). Prompt 02 asked later pages to prefer the 4:5 cover. Here the 3:2 cover appears only in a phone's 3:2 slot in "All" (sixth tile, about 330 px wide), where the alternating pattern requires a 3:2 crop. Every other slot the tile takes, at every width and filter, uses the 4:5 cover.
- **Sticky bar and focus (Playwright, 99/99)**, at 1440, at 1024 and at 1920 with reduced motion:
  - at rest it is not stuck and has no line beneath; scrolled, it is stuck at `top` 0 with the line beneath, on ivory, 72 px tall;
  - from the bottom of "All", "Modular Kitchens" glides from 2,854 to 491 (1440) over about 32 frames, putting the results 32 px under the bar; under reduced motion it is one jump;
  - Tab runs All → Interior Design → Modular Kitchens → 01 … 07 → "Start a project". No focused tile is under the bar or the dock, and every stop has a 2 px ring (the invitation's on the `::after`).
- **Resize across breakpoints (30/30):** for all five filter states, with and without motion: resize 1440 → 900 → 390 → 1280 → 768 → 1440, switch three times and scroll through. No error and no ErrorBoundary, and every revealed element ends at opacity 1 with its cover off.
- **`public-check`** (production build on PHP, 10 routes × 7 widths + reduced motion): **81/90 clean**, with **`/portfolio` 9/9** and **`/industries` 9/9**. The 9 failures are the pre-existing legacy `/contact` card-label contrast (prompt 01, Open item 7), the same as prompts 01–10. A separate run over `?category=modular-kitchens`, `?category=nonsense` and `?category=landscape-outdoor-spaces`: **27/27 clean**.
- **Accessibility tree (50/50)**, at 390 and 1440, for All and the empty state:
  - one `h1`, then the hidden `h2` and the tiles' `h3`s, with no skipped level; `header`, `main`, three `nav`s and `footer`;
  - regions named "Selected work." and "Projects", a group named "Filter projects by category", toggle buttons "All 7" [pressed] …, and a `status`;
  - every link named "01 Interior Design Living Hall with a Backlit Feature Wall" and so on;
  - the empty state's image is "Two blank clipboards", and it has no empty list;
  - under reduced motion every `data-m` element is at opacity 1 with no transform at load.
- **Contrast**, computed on the rendered page: eyebrow, h1, lede and chips 14.81:1; count, chip counts and tile categories (ink-2) 8.15:1; tile numbers (terracotta-700, 12 px) 5.77:1; the h1 accent (terracotta-500, 96 px) 3.75:1, display only; on the forest tile, the label (mist) 8.93:1, the title 14.87:1, its accent (terracotta-300) 7.74:1 and the button text 14.87:1. No text sits on a photograph.
- **Lead context (20/20):** at 390 and 1440, a press away from the words on the invitation tile opens the sheet with "Portfolio" as its context. The sent lead carries `source: "portfolio-invite"`, `context_label: "Portfolio"`, all 21 frozen keys, `utm_source` from the URL and `page_url` `…/portfolio?category=modular-kitchens`. Success shows, and Escape returns focus to the tile's button.
- **`node scripts/qa/lead-flow.js`:** 37/37 at 390 and 37/37 at 1440, on the final build.
- **Admin parity:**
  - Calibration (baseline against itself): 34/34.
  - **Baseline against this branch:** 34/34, 34/34, and one run of 33/34, whose miss was the dashboard's status breakdown rendered without data: the pre-existing dashboard race (prompt 03, Open item 1).
  - One earlier run stopped when the leads page "never showed the seeded leads", the same race.
- **Regression pass** (production build on PHP, Playwright; **130/130**):
  - **Routes:** the nine routes at 390 and 1440 have one `h1`, `main` / `nav` / `footer`, no overflow and no ErrorBoundary, with the right robots. `/portfolio` is `index`; the case study and the 404 are `noindex`; `/industries` lands on `/portfolio`. `/expertise#e03` lands 32 px from the top.
  - **The sheet** from the invitation tile, Home's "Start a conversation" and the dock's "Start a project", at both widths: focus inside and trapped after 12 Tabs; Escape closes it; focus returns to the opener; the scroll offset restored exactly.
  - **Enquiries:**
    - a real enquiry from the invitation tile (filtered to Interior Design) succeeds, stored as `portfolio-invite`;
    - the same mobile through `/contact` gives `duplicate: true` and the "already received" notice.
  - **Admin**, with 12 leads:
    - `/admin` redirects to login; login works; the dashboard shows the new lead in Recent Enquiries, the count, and the unchanged admin-bound heading;
    - the leads page: search (one row); Source (`portfolio-invite`: 6 rows), Interested In, Status and Date Range, then Clear All; sorting by Name both ways; pagination ("1–10 of 12", then "11–12 of 12");
    - inline status (saved `contacted`); select all with "Delete Selected" and its cancelled confirm (all kept); CSV export (contains the lead) and import ("Imported 0 leads (12 duplicates skipped)"); row delete (Cancel keeps it, Delete removes it);
    - the detail page shows name, mobile, email, interested-in, message, source and page URL (`/portfolio?category=interior-design`); a note and a status change are both saved (`consultation_booked`);
    - the Guidelines gate and its four distinct tabs, and logout;
    - no page errors.
  - Finding a test artifact: Playwright's `locator.click()` scrolled the page by 372 px before clicking the invitation's button. A real mouse click at the same point restores the offset exactly (3201 → 3201, instrumented), so the pass uses mouse clicks.
- Every test lead and the parity seeds were deleted: `build/api/data/leads.json` is `[]`, and `public/api/data/` was never created.
- **After the preload commit** (production build on PHP):
  - LCP as in Deviation 12;
  - one walnut cover per load, the right crop per width (4:5 at 390 and 768, 3:2 at 1440); none on a filtered URL, `/`, `/about` or `/interior-design`;
  - `/admin/login`, `/admin/dashboard` and `/admin/lms` request no IN-ARCH image or font and carry none of the route preloads;
  - `public-check` on `/portfolio`, `/industries`, `/` and `/interior-design`: 36/36 clean;
  - the filter suite again 198/198; unit tests 380/380.

### Open items

1. **Prompt 12 (case study):**
   - `/portfolio/:slug` still renders `PendingPage`, and `SEOHead` still resolves `/portfolio/` paths through `PENDING_PREFIXES`.
   - A visitor who goes back from a case study lands on the filtered list at the top (verified). The tiles' index is the project's position in the data, the same number the case study eyebrow will show.
2. **Prompt 17:**
   - **At 844 × 390 a tile is about 573 px tall** (tablet layout, 4:5), so a focused tile cannot fit above the dock: its image or title is cut by the viewport or the dock. It is never entirely hidden, so WCAG 2.4.11 is met. This is the shared tile-in-landscape issue already logged for Home and Interior Design (prompt 10, Open item 2).
   - Check the chip scroller and the sticky bar on real phones and tablets (momentum, `svh`, toolbars).
3. **Prompt 16 (motion):**
   - The click frame of a filter change costs 33–117 ms at 4× CPU (about 10–30 ms unthrottled): Flip has to read the old and new layouts in the same frame. It was looked at again after the PR went up. GSAP's measuring dominates the profile, and React accounts for about a fifth. Memoising the header would save only a few milliseconds, so nothing more was changed.
   - Tiles that appear through a filter fade in but do not run their shutter (Decision 7).
   - **Site-wide rule worth adopting:** never wire `useMotionScope` reveals on `display: none` elements, or any immediate trigger after them in the same scope (ScrollTrigger 3.15, Decision 7).
4. **Prompt 18:**
   - `public/sitemap.xml` still lists `https://www.dulceyleadservices.com/industries` (and the old domain); it should list `/portfolio` and the case studies instead.
   - Validate that every `?category=` state canonicalises to `/portfolio` once the domain is known (it does at run time).
   - `/portfolio`'s LCP is the first tile's photograph, median 2,048 ms with the preload (Deviation 12). A filtered link (`?category=`) has no preload; its LCP was not measured.
   - `public/.htaccess` line 82 names `/industries` in a comment only.
5. **Prompt 14:** the legacy `public/images/hero-industries-v2*` and `public/images/icons/` files; `scripts/generate-images.js` still describes the "Who We Serve" photograph.
6. **Prompt 20:** the admin Guidelines documentation still describes the "Who We Serve" page and `industriesData.js` (frozen, D-20; Deviation 10).
7. **An in-app link to `/industries`** (none exists any more) would go through the curtain to `/industries`, which then forwards. The provider sees the forward as a navigation it did not make and drops the curtain at once instead of lifting it. Link to `/portfolio` directly.
8. No VoiceOver or NVDA in this session: the accessibility tree and axe were checked instead. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-29 — Prompt 12: Case studies (`/portfolio/:slug`)

**Branch:** `claude/modest-goodall-9b1d6w`, from `59a227b` (prompt 11 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`, built in the worktree `../inarch-baseline` and served on port 8081 for parity (removed afterwards). For the bundle comparison, the prompt-11 state was built in place (stash) and then restored.

**Starting state, confirmed:**
- Prompts 01–05 and 11 are done:
  - `src/data/projects.js` (seven projects with `slug`, `title`, `category`, `type`, `scope`, `focus`, `summary`, `images`, `cover.tall` / `cover.wide`, empty `location` / `area` / `year` / `client`, `verified: false`) and its `nextProject()` helper;
  - the `pr-*-cover-*`, `g-*` and `sw-*` image keys;
  - the kit (`Frame`, `Figure`, `FactList`, `Portal`, `useFocusTrap`, `useScrollLock`, `IconButton`), the shell, the lead modal with `context.label`;
  - the Portfolio listing, whose tiles link to `/portfolio/<slug>`.
- `/portfolio/:slug` rendered `PendingPage`, and `SEOHead` resolved it through `PENDING_PREFIXES` to `pages.pending` (noindex).
- Owner decisions read from `00_INDEX.md` §12. None conflicts with this prompt or with the data. Applied here: D-07 (no location, area, year or client is shown; `verified: false` stays internal), D-21 (no dummy names), D-03 (no email link), D-05 (absolute URLs use the serving origin until the domain is set).
- The prompt names the project-type field `projectType`; the data module has always called it `type` (prompt 02). The page reads `type`; nothing was renamed.
- No new content gap was found: §13 already lists the projects' missing names, places, areas, years, clients and better originals, so `00_INDEX.md` is unchanged.

### Files

**Created**

| Area | Files |
|---|---|
| Page | `src/pages/Project/ProjectPage.jsx`, `ProjectPage.module.css`, `index.js`, `useProject.js` |
| Sections | `src/pages/Project/sections/ProjectCover`, `ProjectFacts`, `ProjectGallery`, `Lightbox`, `ProjectDetails`, `ProjectEnquiry`, `NextProject` (each `.jsx` + `.module.css`) |
| Tests | `src/pages/Project/__tests__/useProject.test.jsx` (6), `ProjectPage.test.jsx` (23) |

**Changed**

- `src/App.jsx`: `/portfolio/:slug` lazy-loads `./pages/Project/ProjectPage` through `lazyWithPreload` / `lazyRoute`; `ROUTE_PRELOADS` uses its `preload()`; the `PendingPage` import is gone; header comments. `PageFallback` now holds a whole viewport (Deviation 10).
- `src/components/common/SEO/SEOHead.jsx`: `resolvePage` returns `pages.projects[slug]` for a known slug and `pages.notFound` for an unknown one; `PENDING_PATHS` / `PENDING_PREFIXES` are gone; `updatePageSEO` receives the page's `image`.
- `src/config/seo.js`: `pages.projects` (one entry per slug, built by `projectPageConfig`), `trimDescription`, `projectImageUrl`, `DESCRIPTION_MAX`; `pages.project` and `pages.pending` removed; comments.
- `src/utils/seo.js`: `generateProjectSchema(project)`; `'schema-project'` in `PUBLIC_SCHEMA_IDS`; `injectPageSchemas` injects it when the page has a `project` and removes it otherwise; `breadcrumbItemsFor` takes `page.parents` for a three-level trail.
- `src/data/projects.js`: `swatches` on five projects (Decision 3) and a header note. Nothing else.
- `public/index.html`: a route-guarded preload of the case study's cover and the italic face (Deviation 9).
- `src/components/shell/__tests__/seoRoutes.test.js`, `src/utils/__tests__/seo.test.js`: the pending tests replaced by case-study tests.
- `CHANGELOG.md`.

**Deleted:** `src/pages/Pending/` (`PendingPage.jsx`, `PendingPage.module.css`, `index.js`) and `pages.pending`. Before deleting, a search of `src/`, `scripts/` and `public/` found no importer other than `App.jsx`, and no reference to `pages.pending` other than `SEOHead.jsx` and its test. No production chunk contains "being prepared".

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing. `siteConfig.js`, `expertiseData.js` and `webhookSubmit.js` have no diff against `59a227b`, and `pages.admin` is unchanged, so every admin-bound value is unchanged.

### Decisions

1. **One template, the rhythm as specified:** dark cover → light facts → sand gallery → light details (only with swatches) → light compact enquiry → dark next project. The page root is `ia`; every band is a `Section` with a tone and an accessible name (visually hidden `h2`s "Project overview" and "Photographs"; "Details" is a visible `h2` set as a label; the next band is a `section` named "Next project"). One `h1`, the title.
2. **The gallery shows every photograph in `images`, cover photograph first** — 1 (black, ivory), 2 (walnut, panelled, graphite) or 3 (arched, prayer). The prompt's parenthetical ("the cover is repeated here only when the project has a single photograph") contradicts its own QA list (graphite "for two", arched and prayer "for three") and the "2 / 3" counter; the QA list, which only works with every photograph, was followed. The cover itself is a different crop (`pr-*-cover-*`) of the first photograph.
3. **Swatches belong to the project their photograph was cut from.** The prompt suggests `sw-fluted` for the walnut hall, but `scripts/image-specs.js` cuts `sw-fluted` from ph14, the arched-niche living room (prompt 02 Decision 5), and the material board already credits it there. So: walnut `sw-stone`; arched `sw-fluted`, `sw-tufting`; panelled `sw-moulding`; ivory `sw-gloss`; prayer `sw-lattice`; graphite and black none. A test ties every project swatch to `materials[].project`.
4. **Titles carry one italic accent, their last word** (`titleParts`): "Graphite Gloss *Kitchen*", on the cover `h1` and the next band's title. The contract gives every headline one accent; the words are unchanged. "Planning something similar?" has none: `display-sm` is 22 px below 600 px, and terracotta-500 needs 24 px on light tones (the kit warns).
5. **Facts:** `projectFacts()` lists the eight pairs in the prompt's order; the kit `FactList` drops empty values, so exactly four render today (Category, Project type, Scope, Design focus). Temporarily setting `location` and `year` on graphite showed Category · Project type · Scope · Design focus · Location · Year, with no overflow at 390 or 1440; reverted (`grep` finds neither value).
6. **Gallery sizing.**
   - Slots: two photographs → columns 1–8 and 6–12 (the second 96 px below, right-aligned); three → full width, then 1–6 and 8–12 (the right one 96 px lower). Tablet: 1–6 / 3–8 and full / 1–4 / 5–8, with 64 px. Phones: full width, 32 px apart.
   - **No photograph is drawn wider than its largest file**, and a file under 1080 px — which exists only because its source is soft (prompt 02 caps every file at the source's sharp width) — is drawn at most half its width: `g-ph10` (960 px) never exceeds 480 CSS px, 1:1 on a 2× screen.
   - **Every photograph fits the viewport above the dock** (`100svh − dock clearance − 32 px` × its ratio), so a focused photograph is never partly under the dock, and the square single photograph (`g-ph02`) is centred at the height that allows (772 px at 1440 × 900) instead of 1326 px tall. Landscape photographs are full width wherever that fits (every common desktop size except 1280 × 720).
   - Each photograph is a `<button>` ("Enlarge photograph n of N", described by its caption); the picture is `alt=""` because the `figcaption` is its alt text.
7. **Lightbox.**
   - `Portal` (tone dark) + `role="dialog"` named "{title}: photographs"; forest at 96 %; z-index the overlay layer, above the dock.
   - A horizontal scroll-snap track (mandatory, `scroll-snap-stop: always`) of full-width slides, so a swipe moves one photograph; the counter is derived from the scroll position. The track is itself a focus stop ("Photographs — use the arrow keys to move"), as axe requires of a scroll region; ←/→ move from anywhere in the dialog; Escape closes.
   - Each photograph's box is sized in CSS from its ratio and the space the bars and caption leave (`--lb-img-h`), never from the file's pixels, so it fits in portrait, landscape and after a rotation, whichever source the browser picked.
   - Close is at the top right; previous · counter · next at the foot (a column on the right on a short landscape screen). A single photograph shows "1 / 1" and no arrows.
   - Focus opens on "Close photographs" and returns, explicitly, to the photograph button that opened it (Safari does not focus a button on click, so the trap's own "return to the previous active element" could not be relied on), after the shared scroll lock has put the page back. A navigation while open closes it; an unmount (back / forward) releases the lock through the hook.
   - Motion: backdrop and bars fade in 240 ms, the track zooms 0.96 → 1 in 400 ms (expo), closing fades out in 240 ms. Under reduced motion only a fade runs, and the base layer's reduced-motion rule makes it effectively instant.
   - The slides render only while it is open, so their sources (100vw, or the height-limited width) are requested only then; the current photograph and its neighbours are eager.
8. **Enquiry:** `openLeadModal('project-<slug>', { service_interest: getService('e02').title, context: { label: 'Portfolio — ' + title } })`; "Portfolio" is the navigation label. Not `data-primary-cta`: no element on the page carries it, so the dock is primary throughout.
9. **Next project.** The band is the kit's link component (curtain, chunk warm-up), named "Next project: {title}". Its photograph uses the cover's own art direction and `sizes` (Deviation 4), so it is exactly the file the next page's cover will request; it is lazy, and pointer-enter / focus / touch switch it to eager — that is the "preload the next cover's first-screen source". No `<link rel=preload>` is added at hover time, which would log "preloaded but not used" warnings for a visitor who does not click. The focus ring is drawn inside the band (`outline-offset: −8px`), since an outer ring on a full-bleed band is cut by the screen's edges.
10. **SEO.**
    - Title: "{title} — Interior project by IN-ARCH, Patna" (`studio.name`, `studio.address.city`), as given — not through the `%s | IN-ARCH` template, which would repeat the name.
    - Description: `trimDescription(summary)` ≤ 155 characters. Whole sentences are kept when they fill at least 60 % of the room (walnut 149, arched 126, ivory 98 characters); otherwise the text is cut after the last whole word with an ellipsis (panelled 154, graphite 151, black 153, prayer 151).
    - `og:image`: the 3:2 cover's 1080-px JPEG, absolute; graphite has no 1080 file (its cover stops at 960), so its largest JPEG is used.
    - Breadcrumb Home → Portfolio → {title} via `page.parents`. `schema-project`: `CreativeWork` with `name`, `description` (the full summary), `image` and `creator` (the organisation) — nothing else is claimed.
    - Canonical `/portfolio/<slug>` (a trailing slash resolves to the same entry). An unknown slug (`/portfolio/does-not-exist`, `/portfolio/Ivory-Kitchen`, `/portfolio/constructor`) is `pages.notFound`: noindex, no canonical, no schemas.
11. **Unknown slug** renders `NotFoundPage` (the `*` route's component) inside this route; `usePageReady(true)` so the curtain lifts at once.
12. **Ready:** `usePageReady(coverReady)` — the page is ready once the cover has loaded, with a layout-effect check for a cached or preloaded file, as Home and Interior Design do.
13. **Bundle.** Main JS 603,262 B (196,202 B gzip), against 601,519 B (196,039 B gzip) for `59a227b`: +163 B gzip, the per-project SEO entries (`projects.js` and the manifest were already in main). The case-study chunk is 17,474 B JS (**6,586 B gzip**, budget 25 KB) + 13,999 B CSS (3,336 B gzip). 26 JS files, as before (the Pending chunk became the Project chunk). No chunk contains `__lab` or "being prepared".

### Deviations from the prompt

1. **`type`, not `projectType`** (Starting state): the data's existing field name.
2. **The gallery shows every photograph**, the cover photograph included (Decision 2).
3. **`sw-fluted` is on the arched-niche living room, not the walnut hall** (Decision 3).
4. **The next band uses the 4:5 cover below 768 px** (the prompt says `-cover-wide`). On a 390 × 844 phone the band is 390 × 506 (0.77 : 1); the 4:5 crop fits it, while the 3:2 crop would lose half its width. It is also exactly the next page's first-screen file, which makes the "preload on pointer-enter" a cache hit.
5. **The cover's overlay is denser than the specified gradient where text sits.** The specified gradient (.5 → 0 at 30 %, 0 to 55 %, .88 at the foot) is the base layer, unchanged below the masthead band. Measured at the worst pixel, it gave the masthead's "Patna, Bihar" 1.86:1 and the 12 px terracotta eyebrow number 3.59:1 over the white ceilings and lit panels. So, as on Home's hero:
   - the top band is .66 → .5 at 72 px on phones (for the call button's ring and glyph), and .86 → .84 → .70 at 88 / 104 px from 768 (where the masthead carries text), clearing by 30 %;
   - a scrim is anchored to the copy block: transparent 120 / 160 / 200 px above "Portfolio", then .82, .86 at 60 %, .90 at the foot.
6. **The cover is 72svh on tablets** (min 560 px). The prompt gives phones (76svh) and desktop (88svh); at 768 × 1024, 88svh would show a 3:2 photograph through a 0.85 : 1 window.
7. **The next band's label is ivory, not mist, and its overlay is a .4 wash plus a copy-anchored scrim** (.72 → .82 → .88). With mist on the first overlay the label measured 3.01:1.
8. **Swatches on phones are `min(44vw, (column − 16 px) / 2)`.** Two 44vw squares plus the 16 px gap need 88vw + 16 px, more than the 350 px column at 390 (they wrapped one per row); at 390 each is 167 px (42.8vw).
9. **`public/index.html` gains a route-guarded preload** (not in the file list), following prompts 06, 10 and 11: for `/portfolio/<known slug>` only, the slug's two AVIF cover sets (`media` 767 / 768, `imagesizes` 100vw) and the italic face. `covers` is a one-line JSON table; a test ties it to `projects.js` and the manifest. It was load-bearing for both budgets at 390 px (Fast 4G, 4× CPU, DPR 3):
   - without it: LCP median 2,384 ms (2,244–2,492), and **CLS 0.089**: the italic face (the title's accent word) arrived after the first paint and re-wrapped the title from two lines to three;
   - with it: LCP median **1,884 ms** (1,856–1,992), the cover in every run, and **CLS 0**.
   - Checked: `/`, `/about`, `/portfolio`, the unknown slug and `/admin/login` / `/admin/dashboard` get none of it.
10. **`PageFallback` in `App.jsx` holds a whole viewport** (`minHeight: 100vh` around the same skeleton). Measuring desktop CLS found a pre-existing **0.5444 layout shift on every lazy route** (`/about`, `/expertise`, `/interior-design`, `/portfolio`, the case studies) on a cold load at 1440 × 900: the skeleton was shorter than the screen, so the footer showed and was then pushed away when the page arrived. After the change: 0 on the case studies, Portfolio and Interior Design, 0.0004 on Studio, 0.0022 on Expertise. The admin's fallbacks are separate and unchanged (parity identical). Prompt 14 owns the loading states and may restyle the fallback.
11. **The Details band has no bottom padding**: the enquiry band always follows on the same light ground with its own hairline and compact padding; with both paddings a one-swatch project had about 240 px of empty space.
12. **Extra exports, for the tests:** `categoryTitle`; `COVER_TITLE_ID`, `PORTFOLIO_LABEL`, `COVER_SIZES`, `coverArt`, `titleParts`; `FACTS_TITLE_ID`, `FACTS_HEADING`, `projectFacts`; `GALLERY_TITLE_ID`, `GALLERY_HEADING`, `SOFT_BELOW`, `imageCap`, `galleryItems`, `slotSizes`; `LIGHTBOX_TITLE_ID`, `EXIT_MS`, `EXIT_MS_REDUCED`, `lightboxSizes`, `counterText`; `DETAILS_TITLE_ID`, `DETAILS_HEADING`, `SWATCH_SIZES`, `projectSwatches`; `ENQUIRY_TITLE_ID`, `PROJECT_SERVICE`, `projectSource`, `enquiryArgs`; `NEXT_LABEL`, `nextLabel`; `projectEntry`.
13. **The QA passes were driven with Playwright** (as in prompts 01–11); the scripts stayed in the session scratchpad.

### Evidence

- **`npm test -- --watchAll=false`:** 30 suites, **414 tests, all passing** (380 before: 6 `useProject`, 23 page / lightbox / preload, 4 SEO, and one more SEO-route test — the pending test replaced by two).
- **`npm run build`:** "Compiled successfully.", no warnings (sizes in Decision 13).
- **SEO, routing and navigation (Playwright, part of 152/152):**
  - each of the seven slugs loaded directly: title "{title} — Interior project by IN-ARCH, Patna", description ≤ 155, `og:image` absolute and fetchable (200), canonical `/portfolio/<slug>`, `index, follow`, one `h1`, `schema-project` valid JSON (`CreativeWork`, name = the `h1`, image = `og:image`, creator), breadcrumb of three items;
  - prayer → next (walnut) → "Portfolio" → `/` (via the footer): tags and schemas updated each time; `schema-project` gone on `/portfolio` and `/`; `og:image` back to `/og-image.png`;
  - `/portfolio/does-not-exist`: the not-found content at that URL, `noindex`, no canonical, no JSON-LD; `/portfolio/prayer-units/` resolves; a refresh keeps the case study.
- **Next-project chain** at 390 (touch) and 1440: seven steps visit every project once and return to the first; each step shows the curtain and lands at `scrollY` 0.
- **Lightbox** (mouse at 1440, keyboard at 1440, touch on an iPhone 13 profile): opens at "2 / 3" from the second photograph; focus on Close; the body is fixed; ← / → and the buttons move, and it stops at the ends; Tab stays inside; the wheel and a vertical drag leave the page behind where it was; real touch drags move 2 → 3 → 2 (CDP's synthesised scroll gesture does not drive this emulation, so touch events were dispatched); rotating 390 × 844 → 844 × 390 → back keeps "2 / 3" with the photograph inside the viewport; Escape and Close close it, the offset comes back exactly and focus returns to the photograph that opened it; Back while open closes it and releases the lock. On a phone, opening fetched `g-ph14-1440` / `g-ph01-1440` (arched) and `g-ph09-1440` (prayer), none of them requested before. axe (wcag2a/aa, 21aa, 22aa, best practice) on the open dialog: **0 violations** at 390 and 1440, one and three photographs (it first flagged the scroll track, Decision 7).
- **Lead context:** from `ivory-kitchen` and `arched-niche-living-room` the sheet shows "Portfolio — {title}" with Interior Design selected; the sent payload has `source: project-<slug>`, `service_interest: Interior Design`, `context_label: Portfolio — {title}` and all 21 frozen keys; Escape returns focus to the button.
- **Layout matrix (687/687):** all seven projects at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900, 1920 × 1080 and 844 × 390, DPR 2: no horizontal scroll and no element of `main` past the viewport; every link and button ≥ 44 × 44; no text under 12 px; one `h1`, no skipped heading level; `g-ph10` ≤ 480 CSS px; no gallery photograph wider than its file. Keyboard at 390, 1440 and 844 × 390: "Portfolio" → the photographs → "Discuss a project like this" → "Next project: …", each with a 2 px solid ring. **No focused control is under the visible dock**, partly or wholly, except the next-project band at 844 × 390, whose lower 112 px is padding reserved for the dock; its label, title and arrow stay above it.
- **Contrast over the photographs (worst pixel, text hidden, 1,484 runs):** the cover and masthead at scroll 0 / 20 % / 40 % and the next band at two positions, for all seven projects at the eight sizes above — **0 failures**. Lowest: the 12 px terracotta-300 eyebrow number 4.64:1 (needs 4.5); "Patna, Bihar" 5.41:1; the phone call glyph 4.82:1 (needs 3); the accents ≥ 4.77:1 (need 3); ivory title lines ≥ 9.16:1; "Next project" 8.67:1. Light-band text uses the contract's pairs: espresso on ivory 14.81:1, ink-2 labels and captions 8.15:1 on ivory and 7.30:1 on sand; the gallery's sand captions are ink-2.
- **Performance** (390 px, DPR 3, 9 Mbps / 150 ms, 4× CPU, cache off, 5 runs): LCP element the cover (`pr-walnut-cover-tall-1080.avif`) in every run, median **1,884 ms**; **CLS 0** over a full scroll. The case-study chunk is 6.6 KB gzip.
- **Reduced motion** (390, 1440): all 20 motion elements at opacity 1 with no transform, the shutter covers off their photographs, no split lines, no curtain on "Next project", and the lightbox only fades.
- **Development server (StrictMode)** at 390, 1440 and 1440 reduced: open, move and close the lightbox, open the sheet, follow "Next project", load an unknown slug — no React warning, console error or page error.
- **`public-check`** (production build on PHP, final build, 7 widths + reduced motion at 390 and 1440): the seven case studies and `/portfolio/does-not-exist` **72/72 clean** — no console errors, no failed requests, no overflow, zero serious or critical axe violations, every target ≥ 44 × 44. The default suite (10 routes, with `/portfolio/:slug` sampled as the first slug) **81/90 clean**; the 9 failures are the pre-existing legacy `/contact` card-label contrast (prompt 01, Open item 7), the same as prompts 01–11. Both were also run before the last CSS changes, with the same results.
- **`node scripts/qa/lead-flow.js`:** 37/37 at 390 and 37/37 at 1440.
- **Admin parity:** calibration (baseline against itself) 34/34; **baseline against this branch 34/34 identical**, 0 pixels and 0 digest differences.
- **Regression pass** (production build on PHP, Playwright; **118/118**):
  - **Routes:** `/`, `/about`, `/expertise`, `/interior-design`, `/portfolio`, `/portfolio/panelled-living-hall`, `/industries` (→ `/portfolio`), `/contact` and a nonsense URL at 390 and 1440: one `h1`, `main` / `nav` / `footer`, the right robots, no overflow, no interim page, no ErrorBoundary; `/expertise#e03` lands 32 px from the top; `/sitemap.xml`, `/robots.txt`, `/manifest.json` and `/api/leads.php?action=health` answer 200.
  - **The sheet from three CTAs** (the case study's "Discuss a project like this" at 390, the dock's "Start a project" on `/about` and Home's hero at 1440): focus in and trapped after 14 Tabs, Escape closes it, the offset is restored exactly, focus returns to the opener.
  - **Enquiries:** a real enquiry from `/portfolio/ivory-kitchen?utm_source=qa12` at 390 succeeds (`project-ivory-kitchen`, the context label, `utm_source`, the page URL, `status: new`, `state` empty, all 21 frozen keys); the same mobile through `/contact` returns `duplicate: true` and the notice shows.
  - **Admin**, with 12 leads (11 seeded through the API): `/admin` redirects to login; login works; the dashboard shows the new lead and keeps its title; the leads page: search (one row), Source (`project-ivory-kitchen`), Interested In, Status and Date Range, Clear All, sorting by Name both ways, pagination (1–10, then 11–12); inline status (saved `contacted`); select all with "Delete Selected" and its cancelled confirm (all kept); CSV export (contains the lead) and import ("Imported 0 leads (… duplicates skipped)"); row delete (Cancel keeps it, Delete removes it); the detail page shows name, mobile, email, interested-in, message, source and page URL; a note and a status change are saved (`consultation_booked`); the Guidelines gate and its four distinct tabs; logout. No page errors.
- Every test lead, the parity seeds and the seeded leads were deleted: the store ended empty, and `public/api/data/` was never created.

### Open items

1. **Prompt 14:** the unknown slug shows the legacy `NotFoundPage`, which prompt 14 rebuilds (the case study imports the same component, so it follows). `PageFallback` now holds a viewport (Deviation 10); keep that property if the loading state is redesigned.
2. **Prompt 16 (imagery):**
   - The full-bleed covers are upscaled on large screens: every 3:2 cover stops at 1440 px, `pr-pooja-cover-wide` at 1080 and **`pr-graphite-cover-wide` at 960** (drawn 1440 px wide at 1440). ph03 is sharp to 1440 full-frame, so a 3:2 graphite cover of about 1,200 px could be cut.
   - The ivory kitchen's 3:2 cover (`pr-ivory-cover-wide`) still holds the small carton prompt 02 accepted (its Decision 6). The case study uses it from 768 px (as the prompt specifies), and so does the black kitchen's "Next project" band.
   - The single square photograph's `sizes` asks for the content width (1,440-px file for a 772-px box at 1440); a height-aware `sizes` would save a step.
3. **Prompt 17:** check the lightbox's swipe and momentum, `svh` and the safe-area padding on real iOS Safari and Android Chrome; on a landscape phone its caption sits about 10 px above the bottom edge. The next band at 844 × 390 extends under the dock by design (its content stays clear).
4. **Prompt 18:** add the seven case-study URLs to `public/sitemap.xml`; validate `schema-project` and the three-level breadcrumb with Google's Rich Results test once the domain is known (D-05); the `covers` table in `index.html` must follow any cover re-cut (the test fails if it drifts).
5. **Prompt 19:** the case studies have no in-page primary: the dock's "Start a project" is primary throughout and "Discuss a project like this" is secondary, as specified.
6. **The dock stays mounted under the lightbox** (covered by the 96 % backdrop, which lets about 10 levels of it show, and unreachable while focus is trapped). If it should hide as it does for the sheet and the overlay, the dock needs a signal; that is the shell's (prompt 04's) code.
7. No VoiceOver or NVDA in this session: the accessibility tree, axe and the live counter were checked instead. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-29 — Prompt 13: Contact (`/contact`)

**Branch:** `claude/determined-goodall-23jvmi`, from `c92c20d` (prompt 12 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`, built in the worktree `../inarch-baseline` and served on port 8081 for parity (removed afterwards).

**Starting state, confirmed:**
- Prompts 01–12 are done, as their log entries record:
  - `studio` with `studioTelHref`, `studioWhatsAppHref`, `studioMailHref` (null while `studio.email` is empty), `studioMapsHref`, `studioAddressLines` and `studioHoursLabel`, and the image key `contact-nook`;
  - the kit and the shell. On `/contact` the dock already read "Write to us" and scrolled to `#enquiry`, or to the old page's form until this prompt;
  - `UnifiedLeadForm` (`variant="full"`), its states and `scripts/qa/lead-flow.js`;
  - every other public page.
- `/contact` still rendered the old Dulcey body around the new form: the badge "We usually reply within a day", the "Let's build what comes next" headline, the email card, the pull-quote and the legacy icon PNGs. `pages.contact` still carried the Dulcey title, description and keywords.
- Owner decisions read from `00_INDEX.md` §12. None conflicts with the data in `src/data/`, so nothing needed reconciling first. Applied here:
  - D-03: no email button, row or `mailto:`;
  - D-04: the address as it stands, with no building or PIN code;
  - D-14: "From 10:00 AM" only;
  - D-16: the name-based map search, verified here (Decision 7);
  - D-08: phone required, through the shared form;
  - D-19: duplicates, through the shared form;
  - D-12: no rating or review link.

### Files

**Created**

| Area | Files |
|---|---|
| Sections | `src/pages/Contact/sections/ContactHeader`, `EnquirySection`, `QuickContact`, `NextSteps`, `FindUs` (each `.jsx` + `.module.css`; `FindUs.jsx` also exports `MapFacade`) |
| Tests | `src/pages/Contact/__tests__/ContactPage.test.jsx` (15); `src/components/shell/__tests__/Dock.test.js` (3) |
| Evidence | `prompts/evidence/prompt-13/contact-390.jpg`, `contact-768.jpg`, `contact-1440.jpg` (full pages, reduced motion, dock hidden for the capture), `find-us-map-1440.jpg` (the map after "Show map") |

**Rewritten** (same paths and default export): `src/pages/Contact/ContactPage.jsx`, `ContactPage.module.css`.

**Changed**

- `src/data/studioContent.js`: `contactHeadline` and `contactNextSteps`, both also on the default export. `src/data/__tests__/content.test.js` gains two tests that tie them to the PDF wording.
- `src/components/common/UnifiedLeadForm/UnifiedLeadForm.jsx`: the `primaryCta` prop (Decision 4).
- `src/components/shell/Dock/Dock.jsx`: `isPageTextField` (Decision 12, Deviation 3).
- `src/config/seo.js`: `pages.contact`; the `keywords()` helper is removed (contact was its last user); the header comment.
- `prompts/00_INDEX.md` §13: what the map check found on Google's listing (Decision 7).
- `CHANGELOG.md`.

**Deleted:** the old Contact body: its markup and its 242-line stylesheet, rewritten in place. The legacy icon PNGs it used (`public/images/icons/phone-d5192e.png`, `new-post-d5192e.png`) are out of scope and stay for prompt 14. Nothing in `src/` or `public/` references them now.

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing. `siteConfig.js`, `expertiseData.js` and `webhookSubmit.js` have no diff, and `pages.admin` is unchanged, so every admin-bound value is unchanged.

### Decisions

1. **Rhythm and structure, as specified:**
   - **Bands:** light header → light enquiry (form on paper) → sand next steps → dark find us. Each band is a `Section` named by its heading: the `h1`; the panel's `h2` "Tell us about your project"; "What happens *next.*"; "Find us", an `h2` set as a label.
   - **The studio's details:** a visually hidden `h3`, "The studio".
   - **Images:** the only photograph is `contact-nook` (4:5, 240 px, lazy, `sizes="240px"`). The first screen has no image, so there is no `priority` image and no preload.
2. **Quick contact is in the markup twice.** The phone row sits above the form; the desktop stack sits in the side column. CSS shows exactly one (`display: none` on the other), so it is never announced twice, and the reading and focus order match what is seen at every width.
   - A single copy moved with `display: contents` / `order` would have made the phone focus order (quick contact → form) differ from the DOM order.
   - Each copy is a `role="group"` named "Talk to the studio".
3. **"Call" on phones.** Two equal buttons at 360 px are 154 px each, too narrow for "CALL +91 72928 31128" (about 250 px with the glyph and padding), and labels may not wrap.
   - Below 768 px the button shows "Call" and the number is visually hidden (clipped, not removed). The accessible name is always "Call +91 72928 31128", and the visible label is its prefix (WCAG 2.5.3).
   - From 768 the number shows.
   - Measured: 44 px tall and one line at 360, 390 and 844 × 390 (154 / 168 / 223 px wide).
4. **`primaryCta` on the one form.** "Send enquiry" carries `data-primary-cta` only where the host asks for it. The sheet does not pass it (the dock is out while the sheet is open), so the modal is unchanged. This is the only change to the form, per "change the one component".
5. **The side column's sticky offset is measured.**
   - The column is 858 px tall (quick contact, five facts, the 300 px photograph). At 120 px it would only fit a viewport of 120 + 858 + 96 px or more, so on a 1440 × 900 laptop its photograph would sit under the dock for the whole stick.
   - A `ResizeObserver` writes the Col's height into `--side-h`, and the rule is `top: min(var(--contact-sticky-top, 120px), calc(100svh − var(--side-h) − var(--ia-dock-clearance)))`. It rests at 120 px when it fits (1920 × 1080: yes). Otherwise it scrolls with the page until its foot clears the dock, then stays.
   - It releases at the form's foot, inside the band.
   - To get under 864 px (1920 × 1080), the desktop gaps in the column are 24 px, and the phone and email facts are plain text (Decision 6).
6. **The facts:** Studio · Principal architect · Address · Hours · Phone and WhatsApp · Email.
   - Values come from `studio`; the address is one line (`studioAddressLines.join(', ')`). Empty values (email, PIN code, opening days) are dropped by `FactList`.
   - "Phone and WhatsApp" is the label only while the two numbers are the same (`phoneLabel()`); otherwise it is "Phone".
   - The number is plain text. Its links are the quick-contact buttons right above it on desktop, and the form's own "Prefer to talk?" row right before it on phones.
7. **The map.**
   - **Facade:** 4:3, 16:9 from 768, `forest-2` with a 1 px `forest-3` border, holding only "Map" and "Show map". It makes no request to any Google host.
   - **After "Show map":**
     - the `<iframe>` replaces the facade in the same box;
     - its `src` is `studio.map.embedUrl`, or else `https://www.google.com/maps?q=<encoded query>&z=16&output=embed`;
     - its title is built from `studio` ("Map showing IN-ARCH on Boring Road, Patna"), with `loading="lazy"`, `referrerpolicy="no-referrer-when-downgrade"` and `allowfullscreen`;
     - focus moves to it.
   - **"Open in Google Maps"** sits below the panel both before and after the press, so the swap moves nothing (measured: CLS 0, and the panel, the link and the footer do not move).
   - **Directions links:** "Get directions" and "Open in Google Maps" both use `rel="noopener"`, as specified; the kit's default would be `noopener noreferrer`.
   - **Verified, not assumed.** The embed and the directions search both resolve to Google's place "In-Arch Architect & Interior Designer" on Boring Rd, Patna, which lists the studio's own number, +91 72928 31128.
     - The embed was rendered in Chromium; the directions URL redirects to `maps/place/In-Arch+Architect+%26+Interior+Designer/@25.615045,85.1158012`.
     - The listing gives "R.P Complex, Ground Floor, Boring Rd, opposite Chunilal Megamart, Anandpuri, Patna, Bihar 800001". That is Google's data, not the client's, so the site does not show it. It is recorded in `00_INDEX.md` §13 for the owner to confirm (D-04).
     - D-16 therefore needs no flag; the owner's own share link is still welcome.
8. **What happens next.** The three sentences are the prompt's, held in `contactNextSteps` and tied to the PDF by tests:
   - step 1 to FAQ 7's "initial consultation";
   - step 2 to process step 01's five subjects;
   - step 3 to step 02's "the site … surrounding context".
   - A test also refuses any digit or time word.
   - Layout: an `<ol>`, with the decorative numbers `aria-hidden`; one column on phones, three columns divided by hairlines from 768.
9. **SEO.**
   - **Title:** `titled('Contact In-Arch Architects, Patna')` → "Contact In-Arch Architects, Patna | IN-ARCH", through the site template as About's is.
   - **Description:** built from `studio.fullName`, `address.line1`, `address.city` and `phoneDisplay`, exactly the prompt's wording (163 characters).
   - **Keywords:** three §12 keywords the page supports. Breadcrumb "Contact", from the navigation label.
   - **No schema:** no `LocalBusiness` or `PostalAddress` until the address is complete (D-04). `ROUTE_MAP` already had `/contact`.
10. **Motion.** One `useMotionScope` per section.
    - The header plays with the page (`data-m-now`): the eyebrow rises, the `h1` lines rise and the lede rises at 0.35 s. The phone quick-contact row, the form panel and the desktop quick-contact stack follow at 0.45 / 0.5 / 0.55 s, because all three are on the first screen.
    - Everything else rises on scroll.
    - Nothing animates a layout property; under reduced motion nothing is split or transformed (measured).
11. **The find-us address breaks after the street.** It is set as two inline-block phrases, "Boring Road," and "Patna, Bihar, India", so a narrow column never splits "Boring Road". At 1024 the address column is now columns 1–5 (map 7–12); in 1–4 it read "Boring / Road, Patna, / Bihar, India".
12. **A regression the pass found, fixed in the dock** (Deviation 3).
    - **Symptom:** on a touch device, closing the lead sheet with Escape while one of its text fields had focus left focus on `<body>` instead of the opener (the dock's "Start a project"). It reproduces on any page.
    - **Cause:** the field had set the dock's "keyboard up" state, so the dock was still inert when the sheet handed focus back.
    - **Fix:** fields inside a floating layer (`[data-shell-float]`, the sheet) no longer count. The dock is out for the sheet anyway, and a field on the page still slides it away (re-measured on `/contact` at 360, 390 and 844 × 390).
    - **Verified after the fix** in six cases: touch at 390 with 0, 2 or 14 Tab presses; mouse at 390 and 1440 with 14; and the footer opener on `/contact` with 14. Focus returns to the opener in all six.
13. **Landscape phones** (`max-height: 500px` and landscape): the header starts at 104 px instead of 136, with 24 px below it, because the 88 px masthead allows it.
14. **Bundle.**
    - **Main JS** is 603,698 B (196,702 B by `gzip -c`), against 603,262 / 196,639 B for `c92c20d` measured the same way: +436 B, +63 B gzip (the two data exports, the form prop, the dock predicate and the SEO entry).
    - **The Contact chunk** is 7,964 B JS (3,038 B gzip), up from 3,448 / 1,467, plus 5,762 B CSS (1,720 B gzip).
    - 26 JS files, as before; none contains `__lab`.

### Deviations from the prompt

1. **"Call +91 72928 31128" shows as "Call" below 768 px.** The number stays in the accessible name (Decision 3). Two equal buttons cannot carry it on one line.
2. **"Before pressing 'Show map' the network panel shows no request to any Google host" holds for the map, not for the page.**
   - The facade and everything this prompt added make no Google request (measured at 390 and 1440, after scrolling the whole page).
   - Every public page, `/contact` included, still makes **three requests to `fonts.googleapis.com`** for the legacy Archivo, Instrument Serif and Inter faces. They come from three places:
     - the admin-frozen `src/styles/global.css` (`@import`);
     - `public/index.html` (preload links);
     - `src/index.js` (`preloadResources`).
   - They predate this series. Prompt 14's surface split moves them to the admin. Removing them here would mean editing a frozen file or doing that split early. See Open item 1.
3. **`src/components/shell/Dock/Dock.jsx` changed** (not in this prompt's file list), to fix the focus-return regression the pass found (Decision 12). The guardrail says to fix what the pass finds; the change is one predicate, with a test.
4. **One prop on `UnifiedLeadForm`** (`primaryCta`), as the prompt allows ("if it needs a change, change the one component").
5. **The phone and email facts are plain text,** not links (Decisions 5 and 6). The prompt says "Phone and WhatsApp: the number".
6. **The sticky offset is `min(120 px, …)`,** not a fixed 120 px (Decision 5). 120 px holds wherever the column fits above the dock.
7. **844 × 390: the quick-contact row is just below the first screen.** The header's `h1` is display-xl, which is vw-driven (65 px at 844). Calling (the masthead's call button), WhatsApp and "Write to us" (both in the dock) are all on that first screen, so a visitor can act without scrolling. At 360 × 640 and 390 × 844 the row itself is on the first screen.
8. **Layouts the prompt leaves open:**
   - **Tablets (768–1023):** quick contact side by side at its own width; the panel full width up to 760 px; the details and the photograph side by side.
   - **Find us on desktop:** columns 1–5 and 7–12.
9. **Extra pieces:**
   - `contactHeadline` and `contactNextSteps` in the data layer, as earlier prompts did for their lines;
   - `MapFacade`, `addressParts`, `mapEmbedSrc`, `mapTitle`, `studioFacts`, `addressLine`, `phoneLabel` and `whatsappHref` exported for the tests;
   - `ContactPage.module.css` holds `--contact-sticky-top`;
   - the `Dock.test.js` test;
   - the §13 note.
10. **The QA passes were driven with Playwright** (as in prompts 01–12); the scripts stayed in the session scratchpad. They cover the form's states, layout and sticky behaviour, the dock, the map, links and hash links, keyboard, sizes, contrast and accessibility, and the full regression.

### Evidence

- **`npm test -- --watchAll=false`:** 32 suites, **434 tests, all passing**: 414 before, plus 15 Contact, 2 content and 3 dock. No console output.
- **`npm run build`:** "Compiled successfully.", no warnings (sizes in Decision 14).
- **Cleanliness:** `grep -ri "dulcey\|within a day\|one business day" src/pages/Contact` returns nothing (the test writes those words as character classes).
- **`node scripts/qa/public-check.js`** (production build on PHP, 10 routes × 7 widths + reduced motion): **90/90 clean**, the first fully clean run of the series. `/contact` is 9/9: the legacy card-label contrast failure (prompt 01, Open item 7) is gone with the old page. Re-run on the final build: 90/90.
- **`node scripts/qa/lead-flow.js`:** 37/37 at 390 and 37/37 at 1440 (run before and after the dock fix).
- **The form on this page** (production build on PHP, Playwright; 21/21 at 390 touch and 21/21 at 1440):
  - empty submit: three errors, focus on "Your name";
  - the four core fields: "Thank you, Meera.", focus on it, still at `/contact`;
  - the payload: `source: "contact-page"`, `context_label: "Contact page"`, the service, all 21 frozen keys and `page_url` ending `/contact`;
  - the same number again: the duplicate notice, its WhatsApp link pre-filled with the brief, and every value intact;
  - the request aborted (`internetdisconnected`): the error notice with values intact, and "Try again" stores the lead;
  - a reload mid-typing restores the draft;
  - in `/admin/lms` the lead is listed with `contact-page`, and its detail page shows the service, the composed message, the source and the page URL.
- **Phone first** (touch):
  - At 360 × 640 the Call and WhatsApp buttons are above the dock (461–505 against the dock at 572), and the form's heading is just under it.
  - At 390 × 844, quick contact (466–510) and the form's heading (567–594) are both above the dock (776).
  - At 844 × 390, see Deviation 7.
  - Both buttons are 44 px tall and one line; they are equal widths at 360 and 390.
  - **Keyboard emulated** (a field focused on touch, then the viewport shortened to 55 %): the dock slides out, and the focused phone field and its error stay inside the viewport at all three sizes (for example 316–368 and 376–396 within 464 px at 390).
- **Desktop** (1024, 1280, 1440, 1920):
  - The panel is 534 / 673 / 757 / 760 px wide, never more than 760, and the fields stay in two columns.
  - **The side column**, sampled every 10 px: its sticky top is −186 / −155 / −55 / 120 px. It sticks for 90 px of scroll, or 140–180 px with the form's errors showing, releases at the form's foot before the next band, and is never under the dock while stuck.
- **The dock on `/contact`** (390 touch, 1440):
  - it reads "Write to us", scrolls `#enquiry` to 32 px from the top (the document's scroll padding) and focuses "Your name", with no sheet;
  - it is secondary (`data-yield`) while "Send enquiry" is in view, and primary again at the top;
  - the footer's "Start a project" still opens the sheet there, Escape closes it, and focus returns.
- **Map** (390, 1440):
  - before the press: no Google request apart from the legacy fonts (Deviation 2); ratio 1.333 / 1.778; the facade text is exactly "Map · Show map";
  - after the press: the iframe has its title, focus is on it, CLS is 0, and nothing moved;
  - the embed is requested only then, and Tab from "Get directions" lands on it;
  - the screenshot shows the IN-ARCH place card and the marker on Boring Rd ([evidence](evidence/prompt-13/find-us-map-1440.jpg)).
- **Links:**
  - the four `tel:` links are all `tel:+917292831128`;
  - the three `wa.me` links are all `https://wa.me/917292831128?text=Hello%20IN-ARCH%2C%20I%20would%20like%20to%20discuss%20a%20project.`;
  - the two directions links are the encoded search, `target="_blank"`, `rel="noopener"`, with "(opens in a new tab)" for screen readers;
  - no `mailto:` exists.
- **Hash links** (390, 1440): a direct load of `/contact#enquiry` or `/contact#find-us` lands 32 px from the top. So does an in-app navigation from `/about`, made by a router history push.
- **Sizes**, at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, 1280 × 800, 1440 × 900, 1920 × 1080 and 844 × 390:
  - no horizontal scroll, and no element of `main` past the viewport;
  - every link, button, field and the iframe at least 44 × 44;
  - no visible text under 12 px.
- **Keyboard** (390, 1440, 844 × 390):
  - The order is skip link → masthead → dock → quick contact (phones) → the form's eight fields → "Send enquiry" → the form's WhatsApp / Call → (desktop) the side column's Call / WhatsApp → "Get directions" → "Show map" → "Open in Google Maps" → footer.
  - Every stop shows a 2 px solid ring: terracotta-700 `#8F4A2B` on the light bands (3 px offset on buttons, 2 px on fields and links) and terracotta-300 `#DDA27F` on the dark band.
  - No focused control is under the visible dock, and every stop is scrolled into view.
- **Contrast** (measured):

  | Text | Contrast | Note |
  |---|---|---|
  | `h1`, lede, eyebrow, quick-contact labels and borders | 14.81 | |
  | Panel line (ink-2 on paper) | 8.73 | |
  | Fact terms | 8.15 | |
  | Step numbers (terracotta-700 on sand) | 5.17 | |
  | Step text | 13.27 | |
  | "Find us" and hours (mist on forest) | 8.93 | |
  | "Map" (mist on forest-2) | 7.97 | |
  | "Show map" label and border | 13.27 | |
  | Address | 14.87 | |
  | The two accents (terracotta-500) | 3.75 and 3.36 | 42 and 27 px, large text |

  axe found no serious or critical violation (public-check).
- **Accessibility tree:**
  - headings: `h1` "Let's create something meaningful.", then `h2` "Tell us about your project", `h3` "The studio", `h2` "What happens next.", `h2` "Find us", then the footer's;
  - one `main`, one `footer`, a `header` and three `nav`s; the four bands are named regions;
  - the photograph's alt is "Seating nook with a dark buttoned L-shaped bench and a patterned blind";
  - every control is named.
- **Reduced motion:** all 18 motion elements are at opacity 1 with no transform or split lines. With motion, all 17 visible reveals end at opacity 1 and in place.
- **Development server (StrictMode)** at 390, 1440 and 1440 reduced: an empty submit, a (mocked) duplicate, "Show map", "Write to us" and leaving the page produce no React warning, console error or page error.
- **Admin parity:** calibration (baseline against itself) 32/34 on the first run, with both differences on the baseline's own dashboard (the race in prompt 03, Open item 1), then 34/34. **Baseline against this branch: 34/34 identical**, run both before and after the dock fix, with 0 pixels and 0 digest differences.
- **Regression pass** (production build on PHP, Playwright; **57/57**, run after the dock fix):
  - **Routes:** `/`, `/about`, `/expertise`, `/interior-design`, `/portfolio`, `/portfolio/panelled-living-hall`, `/industries` (→ `/portfolio`), `/contact` and a nonsense URL at 390 and 1440. Each has the right title and robots, one `h1`, `main` / `nav` / `footer`, no overflow, no ErrorBoundary and no console error. `/expertise#e03` lands 32 px from the top. `/sitemap.xml`, `/robots.txt`, `/manifest.json` and `/api/leads.php?action=health` answer 200.
  - **The sheet from three CTAs** (Home's hero at 1440, the dock on `/about` at 390 touch, a case study at 1440): it opens with its context, focus is inside and trapped after 14 Tab presses, Escape closes it, and focus and the scroll offset come back exactly.
  - **Enquiries:**
    - a real one through the sheet from `/interior-design?utm_source=qa13`: `dock-cta`, `utm_source`, the 21 keys, `status: new`, `state` empty;
    - one through `/contact`: `contact-page`, "Contact page", success in place;
    - the sheet's number again through `/contact`: the duplicate notice.
  - **Admin**, with 12 leads (10 seeded through the API):
    - `/admin` redirects to the login, and login works;
    - the dashboard shows the new lead, the counts and its unchanged title, and exports a CSV;
    - leads page filters: search (exactly one row), Source, Interested In ("Residential Architecture"), Status, Date Range and Clear All;
    - leads page sorting and paging: by Name both ways, then 1–10 and 11–12 of 12;
    - inline status (saved as `contacted`); select all, then "Delete Selected" cancelled (all kept);
    - CSV export (it contains the lead) and import ("Imported 0 leads (12 duplicates skipped)");
    - row delete: Cancel keeps the lead, Delete removes it;
    - the detail page shows name, mobile, email, interested-in, message, source and page URL; a note and a status change (`consultation_booked`) are saved;
    - the Guidelines gate opens its four tabs, and logout works.
    - No page or console error.
- **Admin-frozen check:** prints nothing.
- Every test lead, the seeded leads and the parity seeds were deleted: both stores ended empty (`build/api/data/leads.json` is `[]`), and `public/api/data/` was never created.

### Open items

1. **Prompt 14:**
   - **Legacy Google Fonts on the public site.** Every public page still requests Archivo, Instrument Serif and Inter from `fonts.googleapis.com` (three requests on `/contact`), from the frozen `global.css` `@import`, the preload links in `public/index.html` and `src/index.js`'s `preloadResources`. Once the surface split moves them to the admin, the Contact page meets "no Google request before Show map" outright (Deviation 2).
   - **Delete what nothing public uses now:** the legacy icon PNGs (`public/images/icons/phone-d5192e.png`, `new-post-d5192e.png`); `src/animations/useHeroIntro.js` and `src/styles/layout.module.css` (no public importer left; `gsapSetup.js` stays in use); and the legacy `telHref` / `mailHref` exports in `siteConfig.js` if the admin does not need them.
2. **Owner:**
   - D-04: confirm the listing's address (R.P Complex, Ground Floor, PIN 800001) to complete `studio.address`;
   - D-16: an exact share or embed link (`studio.map.embedUrl`) is still welcome;
   - D-03: the email address. Its button, fact and `mailto:` appear by themselves once `studio.email` is set.
3. **Prompt 19 (trust):**
   - Google's place card inside the embed shows the listing's rating and review count. That is Google's own live content, shown only after the visitor presses "Show map"; the page itself states no rating.
   - The form's "Prefer to talk?" row repeats WhatsApp and Call below the quick-contact buttons on this page. It was kept, because on phones it is the nearest way to talk once someone has scrolled through the form.
   - The page's in-page primary is "Send enquiry" alone.
4. **Prompt 17:**
   - At 844 × 390 the vw-driven display-xl `h1` (65 px) fills the first screen (Deviation 7).
   - Check the side column's sticky behaviour with real browser toolbars (`svh`).
   - Check the dock's keyboard rule with real on-screen keyboards (iOS Safari, Android Chrome) and a phone with a hardware keyboard.
5. **Prompt 18:**
   - `pages.contact.description` is 163 characters, worded as the prompt gives it.
   - A `LocalBusiness` / `PostalAddress` schema only once the address is complete.
   - `/contact`'s LCP was not measured; it is probably the `h1` or the lede, since the first screen has no image.
6. **Prompt 16 (motion):** at 1440 × 900 the side column's facts and photograph are in view at mount but rise on scroll, so after a curtain navigation they play under the curtain (the known site-wide issue, prompt 08 Open item 2).
7. **The dashboard race** (prompt 03, Open item 1) showed once, on the baseline side, during calibration.
8. No VoiceOver or NVDA in this session: the accessibility tree, axe and the live regions were checked instead. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-29 — Prompt 14: Remaining states, legacy retirement and the surface split

**Branch:** `claude/laughing-curie-1515sg`, from `7f0561b` (prompt 13 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`, built in the worktree `../inarch-baseline` and served on port 8081. **Pre-prompt build:** `7f0561b`, built in `../inarch-pre14` and served on port 8082 for the public proof. Both worktrees were removed afterwards.

**Starting state, confirmed:**
- Prompts 01–13 are done, as their log entries record. Every public route rendered a rebuilt page whose root carries `class="ia"`; `/industries` forwards to `/portfolio`; the 404 (and an unknown `/portfolio/<slug>`) still rendered the legacy `NotFoundPage`, which this prompt owns.
- No file under `src/pages/` or `src/components/` imported `src/styles/layout.module.css`, `src/utils/swalHelper.js`, `src/data/industriesData.js` or the old reveal hooks, or read a legacy `siteConfig` key other than `developer`. The only import from `src/animations/` left was `gsapSetup.js`, which this prompt moves (13 importers, not only `src/motion/` and the lead modal; see Deviation 2).
- `scripts/qa/parity.js` and its README procedure exist.
- Owner decisions read from `00_INDEX.md` §12. None conflicts with the data in `src/data/`, so nothing needed reconciling. Applied here: D-15 (the developer credit stays: `siteConfig.developer` is kept); D-01, D-02 and D-24 are prompt 15's, so the admin-bound values, the admin's splash and tab icon and the two Dulcey logo files stay as they are.

### Files

**Created**

| Area | Files |
|---|---|
| States | `src/components/shell/ErrorBoundary.jsx` + `.module.css`; `src/components/shell/RouteFallback.jsx` + `.module.css` |
| Surfaces | `src/surfaces/AdminSurface.jsx`; `src/surfaces/AdminBootFallback.jsx` |
| Route helper | `src/utils/lazyWithPreload.js` (moved out of `App.jsx`, with `retry()`; Decision 9) |
| Tests | `src/pages/NotFound/__tests__/NotFoundPage.test.jsx`; `src/components/shell/__tests__/statesShell.test.jsx`; `src/surfaces/__tests__/SurfaceManager.test.jsx`, `publicBundle.test.js`, `indexHtml.test.js`; `src/utils/__tests__/lazyWithPreload.test.jsx` |

**Moved:** `src/animations/gsapSetup.js` → `src/motion/gsapSetup.js` (`git mv`). Same plugin registration, `ScrollTrigger.clearScrollMemory('manual')`, `scheduleRefresh` (and its `load` refresh), `prefersReducedMotion` and the development-only `window.gsap` / `window.ScrollTrigger`. The Dulcey presets nothing imported (`EASE`, `EASE_IN_OUT`, `DURATION`, `REVEAL_START`, `START`, `REVEAL_PRESET`, `STAGGER_PRESET`, `parallaxPreset`) are gone.

**Rewritten:** `src/pages/NotFound/NotFoundPage.jsx` + `.module.css`.

**Changed**

- `src/index.js`: only the app and `./styles/inarch/index.css`. The five legacy stylesheet imports, the MUI `ThemeProvider` / `CssBaseline` / theme and `preloadResources()` are gone; root creation, `StrictMode`, the global error handlers, the passive-listener probe, web-vitals and the HMR block (without the MUI wrapper) stay. The header comment and the development console line read IN-ARCH.
- `src/App.jsx`: no `@mui/material`, no `./App.css`, no `ThemeContext`. `ErrorBoundary`, `SectionLoader` and `PageFallback` are gone (the first two moved, Decision 3). The public layout route now carries `ModalProvider` and the lead modal; both admin routes render `adminRoute(…)`: `Suspense(AdminBootFallback) > AdminSurface > Suspense(AdminSpinner) > route`. `SurfaceManager` wraps `<Routes>`. The route paths, `ScrollManager`, `SEOHead`, `ROUTE_PRELOADS`, `lazyRoute`'s composition and the splash hiding are as they were.
- `src/surfaces/SurfaceManager.jsx` (the hard-navigation rule) and `src/surfaces/surface.js` (`hardNavigate`, `restoreStylesheet`).
- `src/components/layout/PublicLayout/PublicLayout.jsx` (`class="ia"`, `id="app-root"`, `data-tone="light"`) and `.module.css` (Decision 11).
- `src/styles/inarch/document.css` (the public `body`).
- `public/index.html`: the admin-only Google Fonts from the first inline script; the static Google Fonts tags removed; the public `body` rule in the critical CSS; a `<noscript>` style block in `<head>` and the restyled message.
- `src/components/shell/Masthead/Masthead.jsx` + `.module.css`: the `[data-legacy]` ground for old page bodies is gone (prompt 04, Deviation 1 asked this prompt to remove it).
- `src/components/ui/Skeleton/Skeleton.jsx`: `height: auto` when a `ratio` is given (Decision 8).
- `src/config/seo.js`: `pages.notFound` and the header comment.
- `src/data/siteConfig.js`: the legacy keys and helpers removed (below).
- The 13 importers of `gsapSetup` (`src/motion/useMotionScope.js`, `reducedMotion.js`, `index.js` comment; `src/hooks/useScrollLock.js` and its test; `LeadModal`, `TransitionProvider`, `IndexOverlay`, `ScrollMarquee`; `ServiceLedger`, `FaqSection`, `InteriorFaq`, `ProjectGrid`).
- `src/pages/Project/__tests__/ProjectPage.test.jsx`: the unknown-slug test asserted the legacy 404 (no `.ia`); it now asserts the IN-ARCH one.
- `package.json` / `package-lock.json`: `sweetalert2` uninstalled (`npm uninstall sweetalert2`); the `generate:images` script removed.
- `CHANGELOG.md`.

**Deleted** — each after a search of `src/`, `public/` (including `index.html`, `manifest.json`, `.htaccess`), `scripts/` and the Markdown docs showed no importer or reference other than documentation text:

- `src/animations/useReveal.js`, `useStaggerReveal.js`, `useParallax.js`, `useHeroIntro.js`, `useLineReveal.js`, `index.js` (the folder is gone);
- `src/styles/layout.module.css`; `src/utils/swalHelper.js`; the `sweetalert2` dependency;
- `scripts/generate-images.js` and `npm run generate:images`;
- `public/images/about-band.jpg`, `about-band-960.webp`, `about-band-1920.webp`; `hero-expertise.jpg`, `-960.webp`, `-1920.webp`; `hero-home-v6.jpg`, `hero-home-v6-2880.webp`; `hero-industries-v2.jpg`, `-960.webp`, `-1920.webp`;
- all 11 files in `public/images/icons/` (`briefcase-d5192e.png`, `commercial-d5192e.png`, `company-d5192e.png`, `graduation-cap-d5192e.png`, `hospital-3-d5192e.png`, `new-post-d5192e.png`, `new-post-f0293e.png`, `phone-d5192e.png`, `phone-f0293e.png`, `pill-d5192e.png`, `rocket-d5192e.png`) and the folder;
- `public/images/logo/dulcey-wordmark-white-1351.png`. **Kept:** `dulcey-wordmark-1351.png` and `dls-mark-860.png` (the admin and its splash, until prompt 15);
- from `src/data/siteConfig.js`: `tagline`, `taglineSecondary`, `phone`, `phoneDisplay`, `landline`, `landlineDisplay`, `email`, `siteUrl`, `logoWhite`, `logoIcon`, `logoMark`, `social`, `telHref`, `telLandlineHref`, `mailHref`, `MARK_SIZE`, `absoluteUrl`, `logoAt`, `CLOUDINARY_BASE`. **Kept, values unchanged:** `legalName`, `brandName`, `logo`, `LOGO_SIZE`, `developer`, `studio` and its helpers, the default export.

**Not deleted, as instructed:** `src/data/expertiseData.js`, `src/hooks/useMediaQuery.js`, `src/context/ThemeContext.jsx`, `src/theme/muiTheme.js`, the five legacy stylesheets and `src/App.css`.

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing. `ThemeContext.jsx`, `expertiseData.js` and `webhookSubmit.js` have no diff against `7f0561b`; `pages.admin`, `brandName`, `legalName`, `logo`, `LOGO_SIZE`, `expertiseTitles` and `getConfig()` are unchanged.

**Part C was kept.** The admin parity proof is identical (Evidence).

### Decisions

1. **The 404.** One light `Section` (`minHeight="screen"`), cleared from the masthead like the page headers (112 / 136 / 160 px) and from the dock at its foot. Phones: the drawing (140 px) above the words, left-aligned; from 768 px 200 px; from 1024 px the words in columns 2–7 and the drawing in 9–11 on one row, both centred on the screen's height; at 844 × 390 the drawing is 120 px. The sentence is `Text size="lg"` in `--ia-fg-2`. "Back to home" is the page's primary (`data-primary-cta`, so the dock steps down while it is in view, as measured); Portfolio and Contact are `TextLink`s with an arrow; "Start a project" is the accent `TextLink` and calls `openLeadModal('notfound', { context: { label: 'Page not found' } })` — the lead stores `source: "notfound"` and the extra key `context_label`. Motion: the header plays with the page (`data-m-now`). It calls `usePageReady()`. Alt text: "The number 404 drawn in front of hills, a low sun and a small plant" (what the drawing shows). SEO: `titled('Page Not Found')` → "Page Not Found | IN-ARCH", a description built from `studio.fullName`, `noindex, nofollow`, no canonical (Deviation 3).
2. **The error state** keeps the boundary's behaviour (catch, `console.error('Section Error:', …)`, retry) and renders, inside `<main>`, a light `.ia` block (`role="alert"`) that holds a whole viewport: the `something-broke` drawing at 160 px ("A server unplugged from a computer that shows a warning sign"), the `h2` `.ia-t-display-md` "Something went wrong loading this page." in columns 2–8 on desktop, "Try again" (secondary `Button`, arrow-right) and "Back to home". It renders `RouteMounted`, so a curtain waiting for the failed page lifts at once instead of at its 1200 ms cap.
3. **The loading state** (`RouteFallback`): a light `.ia` block, `aria-busy="true"`, a visually hidden "Loading page", `min-height: 100vh` then `100svh` (it keeps prompt 12's whole-viewport hold), padding like the page headers, and `Skeleton`s at 60 % opacity: a 96 × 12 label bar, two bars at the display-xl line box (88 % and 56 % wide) and a 4:5 block (full width on phones, columns 3–8 on tablets, 8–12 / 9–12 on desktop). No spinner, no shimmer. The live role was left off the hidden text: inside an `aria-busy` region it would not be announced reliably.
4. **`AdminSurface`** imports React and MUI first and then the six stylesheets in the order the entry point and `App.jsx` loaded them; webpack emits them as one chunk CSS (`139.*.chunk.css`, 37,447 B, 8,636 B gzip), with the Google Fonts `@import`s at its top as they were at the top of `main.css`. `AdminSpinner` is `SectionLoader`'s `default` variant verbatim, with `height` defaulting to the 400 px App passed. `App.jsx` cannot import it statically (that would pull MUI into the main bundle), so the lazy `AdminSurface` factory keeps the resolved module and `App`'s `AdminSpinner` renders the module's spinner; it only ever renders inside `<AdminSurface>`, after the module has resolved.
5. **`AdminBootFallback` was built from measurement.** On the baseline build, with `/admin/login`'s chunks held back, the rendered spinner is: a flex box, `min-height` 400 px, full width, `linear-gradient(180deg, #F5F5F6 0%, #FFFFFF 100%)`; a 40 × 40 `span[role=progressbar]` in `#0B0B0C` whose only animation is **`fadeIn 0.3s ease`** (the `sx` animation replaces MUI's 1.4 s rotation, so the root does not spin), and `fadeIn` resolves to `App.css`'s keyframes (opacity 0 → 1 and translateY(10px) → 0, cssnano keeps the later of the two definitions); `svg[viewBox="22 22 44 44"]` 40 × 40, display block; `circle r=20.5 stroke-width=3`, stroke currentColor, dash 80px 200px at rest, running MUI's dash keyframes (1px/200 → 100/200 at −15 → 100/200 at −125) **1.4 s ease-in-out infinite**. The replica uses inline styles, an inline SVG and a `<style>` with `admin-boot-fade` / `admin-boot-dash`. With every chunk held, the baseline and the candidate captures at 1440 × 900 and 390 × 844 are **pixel-identical (0 channels differ)**. Under reduced motion the critical CSS shortens its animations exactly as it did MUI's.
6. **React 18 throttles a retry that would reveal a new nested fallback** (by up to 500 ms). So on a fast connection the login chunk usually arrives inside that window and the MUI spinner never mounts: the boot replica simply stays until the page is ready. The only Emotion rules that differ between baseline and candidate on a settled login or dashboard are that spinner's own (`css-n3hygn`, `css-1e8lnzx` and the rotate keyframes); every rule a settled admin element uses is the same.
7. **Head order, measured on both builds** (direct loads, `<link rel=stylesheet>` and `<style>` in document order):
   - `/admin/login`: font links → `style#ia-fonts` (prompt 01, present since) → critical `<style>` → `main.css` → **`139.chunk.css` (legacy)** → `828.chunk.css` (login) → Emotion (3 × `css-global`, `css`). Baseline: font links → critical → `main.css` (legacy inside) → `828` → Emotion.
   - `/admin/dashboard`: … → `main.css` → **`139.chunk.css`** → Emotion → `803.chunk.css` (layout) → `61.chunk.css` (dashboard). Baseline: … → `main.css` → Emotion → `803` → `61`.
   - The same order holds with Google Fonts blocked. The legacy chunk's `<link>` is appended when the chunk starts loading, during the render that suspends on it — before the boot fallback commits and before any Emotion insertion — which is why it lands exactly where the legacy rules sat.
8. **`Skeleton ratio` never worked:** the primitive's module sets `height: 1em`, which beats `aspect-ratio`, so `<Skeleton ratio="4/5" />` (its documented example) drew a 1em bar. The fallback found it; the primitive now sets `height: auto` when a ratio is given. Only the Lab and the fallback pass a ratio.
9. **A real retry for a failed route chunk.** React.lazy remembers a rejected import for good, so the old boundary's "Try again" could never recover from a chunk that failed to load (a dropped connection) — the same on the baseline. `lazyWithPreload` (moved to `src/utils/`) now has `retry()`: after a failed import it swaps in a fresh lazy component, and `lazyRoute` passes it to the boundary as `onRetry`. It does nothing when the import did not fail, so a page that threw while rendering re-renders as before, without a fallback flash. Each lazy route is now a thin function component around its lazy one; no DOM changes (admin parity identical).
10. **A failed Google Fonts `@import` must not blank the admin.** Found by the parity harness, which blocks Google Fonts: inside `main.css` (static `<link>`) a failed `@import` was harmless, but now the legacy CSS is a lazy chunk. Chrome reports a stylesheet whose `@import` fails as failed, mini-css-extract-plugin then **removes the `<link>` and rejects the chunk** (`CSS_CHUNK_LOAD_FAILED`), and the admin rendered nothing. On a network, extension or firewall that blocks Google Fonts the admin would have been blank. The `AdminSurface` loader now catches exactly that error, appends a `<link rel="stylesheet">` with the chunk's path (the form the runtime's `findStylesheet` matches, so the retried `import()` treats the chunk as loaded), waits until the browser has its rules, and retries once. If the stylesheet itself did not load (no rules), the link is removed and the original error is thrown. The restored link lands right after `main.css`, as measured (Decision 7).
11. **The scope hoist made two shell elements match the base's `.ia :focus-visible` rule** (same weight, later in the cascade), which the per-component scope had kept away from them:
    - `<main>`, focused after every navigation (`tabindex -1`): its ring had been suppressed on purpose (prompt 04). The first public parity run showed a 2 px terracotta line at the footer's top edge on `/industries` (the one route that navigates on load). Now `.main.main:focus, .main.main:focus-visible { outline: none; border-radius: 0 }`. The ring's custom properties could not be used: every control in the page would inherit them.
    - the skip link (a forest chip with its own terracotta-300 ring): `.skip.skip:focus-visible` keeps that ring.
    - A stop-by-stop focus comparison (Evidence) found nothing else.
12. **One surface per document.** `SurfaceManager` takes the routes as children. The document's surface is the one the first inline script set; if the location's surface differs, it renders nothing in place of the routes (so nothing of the other surface renders, and its CSS chunk is never requested) and loads the URL as a new document with `location.replace` (Deviation 4). A `pageshow` from the back / forward cache at an entry of the other surface reloads. There are no links between the surfaces today, so this is a guard; it was exercised with a router `popstate` to `/admin/login` from `/about`.
13. **Admin-only fonts.** The first inline script appends, on `data-surface="admin"` only, the two `preconnect`s (gstatic with `crossorigin`) and the two `preload as=style` links switched to `rel="stylesheet"` on load — before every other stylesheet in `<head>`, where the static tags were. The `dns-prefetch` hints and the `<noscript>` fallbacks were not re-created (the prompt names the preconnects and the preload pairs; without JavaScript the admin cannot run).
14. **No JavaScript.** Without the scripts neither splash is ever hidden, and the legacy Dulcey splash (a fixed, full-screen layer) **covered the no-JavaScript message on the pre-prompt build** (checked). A `<noscript><style>` in `<head>` now hides both splashes — their markup, CSS and preload are untouched — and styles the message: forest, ivory heading in Fraunces, mist text, the studio's number as a 44 px-tall terracotta-300 `tel:` link. The wording is unchanged. `indexHtml.test.js` ties the number to `studio.phone` / `phoneDisplay`.
15. **The public document.** `document.css` and the critical CSS give `body` ivory, espresso and Manrope (plus `margin: 0`). On public routes `ThemeContext` no longer runs, so `<html>` has no `data-theme` there; nothing public reads it (searched). The `html[data-surface="public"] .app` rule now matches nothing and was kept, as instructed. `<main>`'s `overflow-x: clip` stays (prompt 04 Open item 4 left it to this prompt): it is the shell's containment for wide rows, creates no scroll container, and removing it is not needed for anything here.
16. **The admin never mounts the public providers.** `ModalProvider` and the modal sit under the public layout route, outside `TransitionProvider` / `LinkProvider` as before (the modal was outside both). `ThemeContext` is the admin's, inside `AdminSurface`.

### Deviations from the prompt

1. **Extra files and changes:** `src/utils/lazyWithPreload.js` (Decision 9), `restoreStylesheet` (Decision 10), the `Skeleton` fix (Decision 8), the two `PublicLayout.module.css` focus rules (Decision 11), the masthead's legacy ground removed (prompt 04 asked for it), the `<noscript>` style in `<head>` (Decision 14), and the tests listed above.
2. **`gsapSetup.js` had 13 importers**, not only `src/motion/` and the lead modal: the shell, the overlay hook, `ScrollMarquee` and four page sections. All now import `src/motion/gsapSetup`.
3. **`src/config/seo.js` was edited** (not in the file list): `pages.notFound` still read "Page Not Found — Dulcey Lead Services" and described the Dulcey site, and its header comment reserved the entry for prompt 14. It now uses the site template and `studio`. `pages.admin` is untouched.
4. **`location.replace` instead of `location.assign`** for the cross-surface load. By the time `SurfaceManager` sees the location, the router has already pushed the target URL; `assign` would add a second entry for it, and the first one — this document in its blank, gated state — is what Back would return to (or restore from the back / forward cache). `replace` loads the target into the entry the router made, so Back returns to the page the visitor came from (verified).
5. **`AdminSpinner` is rendered through the loaded module** (Decision 4), not imported by name into `App.jsx`, which would put MUI back into the main bundle.
6. **The public parity's digest cannot read zero.** It compares elements by index, and the prompt's own wrapper change removes one element on every public route (`div.app#app-root > div.shell` became `div#app-root.ia`), so every element after it is compared with its neighbour: 2,000–5,300 "differences" per route with **zero differing pixels**. An aligned comparison (the old shell root mapped to the new one, every descendant and body-level portal compared on 21 computed properties and its box) shows only the intended Part D changes (Evidence).
7. **Two QA steps were done on the production build instead of the development server**, because they test the shipped code: the error state was forced by failing the route chunk (`/about`'s chunks aborted on a direct load), and the loading state was held by holding the route chunk instead of "Slow 3G". The prompt's development-server variant (a thrown render error, removed under hot reload) was also run (Evidence).
8. **The regression pass was driven with Playwright** (as in prompts 01–13); the scripts stayed in the session scratchpad.

### Evidence

- **`npm ci`** from the updated lockfile, then **`npm test -- --watchAll=false`: 38 suites, 467 tests, all passing** (434 before; +33: the 404, the error / loading states, `lazyWithPreload`, the surface gate and boot fallback, `restoreStylesheet`, the import-graph walk, `index.html`), and **`npm run build`: "Compiled successfully.", no warnings.**
- **Bundle** (`gzip -c`):

  | | `7f0561b` | this prompt |
  |---|---|---|
  | `main.*.js` | 603,698 B / **196,702 B gzip** | 508,096 B / **165,958 B gzip** (−95,602 B, −30,744 B gzip, −15.6 %) |
  | `main.*.css` | 101,660 B / 20,803 B gzip | 65,925 B / 13,197 B gzip |
  | modules in `main.*.js.map` `sources` | 268, of which 94 `@mui` / `@emotion` | 163, of which **0** `@mui` / `@emotion`, 0 legacy stylesheets, 0 `src/animations/` |
  | JS files | 26 | 29: the admin surface chunk (`139`, 17,010 B / 4,727 B gzip) and the one chunk that now holds MUI and Emotion (`755`, 70,484 B / 24,575 B gzip) are new |

  Loading every public route (scrolled through) requests chunks 22, 194, 485, 488, 663, 729, 826, 832, 883 and 999 only; `/admin/login` requests 139, 285, 438, 488, 755, 795, 828 and 921. **No chunk containing MUI or Emotion is ever requested on the public surface.** `sweetalert2` is in neither `package.json` nor the lockfile nor any chunk. The legacy CSS is `139.*.chunk.css` (37,447 B / 8,636 B gzip), loaded only by `/admin`.
- **Admin parity** (`parity.js --suite admin`, baseline `cc2fc52` on 8081 against this branch on 8080): calibration, baseline against itself, **34/34 identical**; **this branch: 34/34 identical, 0 pixels and 0 digest differences**, run twice — after the surface split, and again on the final build. Login, dashboard, leads, the "Interested In" menu, lead detail, the delete dialog, the Guidelines gate and its four tabs, and the mobile menu, at 390, 768 and 1440. (A first candidate run had failed before its first capture: the harness blocks Google Fonts, and the admin rendered nothing — Decision 10.)
- **First-instant spinner:** baseline and candidate held on screen with every lazy chunk held back: **0 differing channels** at 1440 × 900 and 390 × 844 ([side by side](evidence/prompt-14/admin-boot-fallback-baseline-vs-candidate.png)).
- **Head order** on both builds (Decision 7), with fonts allowed and with fonts blocked: the relative order matches the guardrail exactly.
- **Admin by eye and by measure** (1440, 390): `document.fonts.check('16px Archivo')` true on both builds; `body` font "Inter, Archivo, system-ui, sans-serif" on both; Iconify icons render (> 5 on the dashboard); tab icons `/legacy-icons/*`, `theme-color` `#FFFFFF` / `#0B0B0C`, the old splash hidden after mount; title "Admin Panel — Dulcey Lead Services"; `<html data-theme="light" data-surface="admin">`; `#root > div.app#app-root`.
- **Public parity** (`parity.js --suite public`, `7f0561b` on 8082 against this branch): calibration, `7f0561b` against itself: 30/30 with 0 pixels and 0 digest differences (each marked ✗ only by the harness's prompt-01 rule that public pages may not request `/fonts/*.woff2`, true of every public page since prompt 04). **This branch: 0 differing pixels on all 24 non-404 captures** (`/`, `/about`, `/expertise`, `/interior-design`, `/portfolio`, a case study, `/industries`, `/contact` × 390 / 768 / 1440); the two 404 routes (`/__lab` is the 404 in production, and `/__qa-not-found`) differ, as expected. The digest's index-based counts are explained in Deviation 6; the **aligned comparison** (21 computed properties plus the box of every element of the shell and of the body-level portals, reduced motion, fonts loaded) finds on every route exactly the intended changes and nothing else:
  - `<body>`: Inter / `#0B0B0C` / white → Manrope / espresso / ivory, line-height 26 → 24 px;
  - the shell root and `<main>`: they now inherit the `.ia` root (Manrope, 16.07–17 px, espresso; the root paints ivory under the pages' own grounds);
  - the visually hidden route announcer inherits the same;
  - on `/contact` only, the form's honeypot `<input>` (inside `.ia-visually-hidden`, clipped to 1 px) lost the legacy `input` reset and has the browser's default border and background — invisible and harmless.
  - The first run also showed **2,884 differing pixels on `/industries`**: the focus ring on `<main>` (Decision 11). After the fix, 0.
- **Keyboard, both builds compared stop by stop** (Tab ×40 on 8 routes at 390 and 1440, settled 250 ms per stop; 640 stops): identical except the skip link's focused corner radius, **4 px → 2 px** — the 4 px came from a legacy `:focus-visible` rule; 2 px is the contract's. (An unsettled first pass also flagged the FAQ and process headers; that was the legacy `transition: all` animating the outline for one frame on the old build: the settled rings are identical.)
- **Public network and CSS**, every public route at 390 and 1440: **no request to `fonts.googleapis.com`, `fonts.gstatic.com` or `api.iconify.design`**; `getComputedStyle(document.body).fontFamily` starts with Manrope; no loaded rule contains `--admin-accent` (or `--grad`, `--red`, `.btn--primary`); no Emotion `<style>`; no `data-theme` on `<html>`; `#root > #app-root.ia[data-tone=light]`.
- **`public-check`** (production build on PHP, 10 routes × 7 widths + reduced motion): **90/90 clean** — no console errors, no failed requests, no overflow, zero serious or critical axe violations, every target ≥ 44 × 44, the 404 included.
- **`node scripts/qa/lead-flow.js`: 37/37 at 390 and 37/37 at 1440.**
- **The 404** ([390](evidence/prompt-14/404-390.jpg), [1440](evidence/prompt-14/404-1440.jpg)): a nonsense URL and `/portfolio/does-not-exist` both show it; title "Page Not Found | IN-ARCH", `noindex, nofollow`, no canonical; one `h1`, then the footer's `h2`s; `main` / `nav` / `footer` / `header`; the drawing's alt; "Back to home" → `/` (it is the page's primary: the dock steps down); Portfolio and Contact navigate through the curtain; "Start a project" opens the sheet and the stored lead has `source: "notfound"`. At 390 × 844, 1440 × 900 and 844 × 390: no overflow, every control ≥ 44 px tall, smallest text 12 px; Tab order skip link → masthead → dock → "Back to home" → Portfolio → Contact → "Start a project" → footer, every stop with its ring and none under the visible dock. Reduced motion: every motion element at opacity 1 with no transform.
- **Error state** ([1440](evidence/prompt-14/error-state-1440.jpg)):
  - production build, `/about` loaded directly with every route chunk aborted: the error state shows inside the shell (masthead, dock, footer present), `role="alert"`, `h2.ia-t-display-md`, "Section Error:" logged; with the chunks let through, **"Try again" renders the Studio page** (390 and 1440) — before Decision 9 it could not;
  - development server: a temporary `throw` in `StudioPage` (after its hook): the error state shows in the shell while `/admin/login` on the same server renders normally (`#root > div.app#app-root`, no alert); the throw removed, hot reload applied, "Try again" renders the page. The test throw was removed (no diff). Dev console clean (StrictMode) on the 404 at 390 and 1440, the unknown slug, the admin login and Home, including opening and closing the sheet from the 404 and following its Portfolio link.
- **Loading state** ([390 and 1440](evidence/prompt-14/loading-state-390-1440.jpg)): `/expertise` loaded directly with its chunk held: the skeleton on ivory (`body` `#F4EFE7` from the first paint), exactly one viewport tall (the footer starts at the fold), `aria-busy`, "Loading page", no spinner; CLS before the page arrives **0**. After it arrives, CLS 0.0013 at 390 and 0.027 at 1440 — **the same as `7f0561b`** measured the same way, held or cold (0.0001 / 0.0269), and from an Expertise section shifting after mount, not from the fallback (Open item 3).
- **No JavaScript** ([390](evidence/prompt-14/no-javascript-390.jpg)): the message is visible (on `7f0561b` the Dulcey splash covered it), forest `#161E19` with an ivory heading, mist text and the terracotta-300 `tel:+917292831128` link, 128 × 44; no overflow at 390 or 1440.
- **Regression pass** (production build on PHP, Playwright; **61/61**):
  - **Routes** at 390 and 1440: `/`, `/about`, `/expertise`, `/interior-design`, `/portfolio`, `/portfolio/panelled-living-hall`, `/industries` (→ `/portfolio`), `/contact` and a nonsense URL — the right title and robots, one `h1`, `main` / primary `nav` / `footer`, no overflow, no error state, no console error, no third-party font or icon request. `/expertise#e03` lands 32 px from the top. `/sitemap.xml`, `/robots.txt`, `/manifest.json` and `/api/leads.php?action=health` answer 200.
  - **The sheet from three CTAs** (Home's hero at 1440, the dock on `/about` at 390, the 404's "Start a project" at 1440): it opens, the body is locked, focus stays inside after 14 Tabs, Escape closes it and focus returns to the opener.
  - **Enquiries:** a real one through the sheet from the 404 (`?utm_source=qa14`): `source: "notfound"`, all 21 frozen keys, `status: new`, `state` empty, the UTM value and the page URL; success shown. The same mobile through `/contact`: `duplicate: true` and the notice.
  - **Admin**, with 12 leads (11 seeded through the API): `/admin` → login; login; dashboard with the new lead, the counts, its title, `data-theme`, Archivo, Iconify and the `div.app` wrapper; leads page: search (one row), Source (`notfound`), Interested In (6 rows), Status, Date Range, Clear All, sorting by Name both ways ("Notfound Tester" / "Seedperson K" first), pagination (1–10, 11–12 of 12), inline status (saved `contacted`), select all → "Delete Selected" → Cancel (all kept), CSV export (contains the lead) and import ("Imported 0 leads (12 duplicates skipped)"), row delete (Cancel keeps it, Delete removes it); the detail page shows name, mobile, email, interested-in, message, source and page URL; a note and a status change are stored (`consultation_booked`); the Guidelines gate and four distinct tabs; logout.
  - **Surfaces:** typing `/admin` from `/` is a full load onto the admin surface with the legacy CSS; Back returns to the public Home without it; typing `/` from the admin is a full load onto the public surface; Back returns to the admin. A router navigation from `/about` to `/admin/login` (a `popstate`) loads a new document on the admin surface, and Back returns to `/about` on the public surface.
  - No page errors. Every test lead and the parity seeds were deleted: `build/api/data/leads.json` is `[]`; `public/api/data/` was never created.
- **Admin-frozen check:** prints nothing.

### Open items

1. **Prompt 15:**
   - Keep the admin branch of the **first** inline script in `public/index.html` (the admin's Google Fonts); the branch prompt 15 removes is the one in the end-of-`<head>` surface script.
   - Two comments inside the old splash block (the `dls-mark-860.png` preload and the splash `<img>`) still point at `logoMark` / `MARK_SIZE` in `siteConfig.js`, which no longer exist; the block was left untouched as instructed. Update them when the splash goes.
   - `AdminBootFallback` is a replica of today's spinner; it needs no change for the logo swap.
2. **Prompt 20 (documentation):** these docs still describe removed files: `README.md` (`npm run generate:images`, `generate-images.js`, `src/animations/`, `swalHelper`), `CUSTOMIZATION_GUIDE.md` (`public/images/icons/`, `generate-images.js`, `telHref` / `mailHref`, `logoWhite` / `logoIcon`, `src/animations/gsapSetup.js` presets), `SEO_GUIDE.md` (`generate:images`, `logoAt()`). The admin's Guidelines (frozen, D-20) mention `src/animations` and `telHref` / `mailHref`.
3. **Prompt 18:** `/expertise` has a 0.027 layout shift at 1440 × 900 after the page mounts (a `Section` band and an `align-end` column), pre-existing and unchanged here. The main bundle is 30.7 KB gzip lighter: re-measure Home's LCP (prompt 06 Open item 2 expected the split to move mount earlier).
4. **QA harness (prompt 20):**
   - `parity.js --suite public` fails every capture on its "no `/fonts/*.woff2` request" rule (prompt 01's inertness proof, which only the admin suite still needs), and its index-based digest cannot be zero against a pre-prompt-14 build (Deviation 6). Restrict the font rule to the admin suite, and compare public builds from this prompt on (or align the digest by structure, as the session's scratch comparison did).
   - The public suite's default `.glow` mask now matches nothing (prompt 01 Open item 8); harmless.
5. **The honeypot input** on `/contact` now has the browser's default border inside its 1 px clip (Evidence). Invisible; if prompt 17 or 18 wants it tidy, `UnifiedLeadForm` can reset it.
6. **The MUI spinner inside the admin surface rarely mounts** (Decision 6): React's fallback throttle usually keeps the boot replica on screen until the admin route has loaded. Same pixels either way.
7. **The dashboard race** (prompt 03, Open item 1) did not show in this session's admin runs.
8. No VoiceOver or NVDA in this session: the accessibility tree, axe and the live regions were checked instead. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-30 — Prompt 15: Admin logo swap

**Branch:** `claude/kind-gates-2ko4li`, from `5714847` (prompt 14 merged). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3` (reachable in this clone). **Reference build for the proof:** `5714847`, built in the worktree `../inarch-pre15` (its `node_modules` hard-linked from this checkout; the lockfile is unchanged) and served on port 8081; this branch on 8080. The worktree was removed afterwards.

**Starting state, confirmed:**
- Prompts 01–14 are done, as their log entries record. The brand files and `services.js` / `serviceTitles` exist (02). The surface-aware boot exists (04): the admin got the old splash and, from `public/legacy-icons/`, the old tab icon. The surface split was **kept** (14), and no public file reads a legacy `siteConfig` key.
- A search showed that the admin-bound values (`siteConfig.logo`, `brandName`, `legalName`, `LOGO_SIZE`, `expertiseData`) are read only by `src/admin/**`, by `seoConfig.pages.admin` (the admin's own tab title) and by one data test. No public component reads them.
- Owner decisions read from `00_INDEX.md` §12, all **Yes**: D-01 (brand name), D-02 (filter list), D-22 (wordmark below 44 px), D-24 (IN-ARCH splash and tab icon everywhere). D-20 keeps the Guidelines content, its password, the `.env` username and old-brand code comments untouched. Nothing in `src/data/` disagreed with the index, so there was nothing to reconcile.

### Files

**Created**

- `public/images/brand/inarch-admin-logo-1351.png`: 1351 × 200 RGBA, 23,746 B. It is built by a new job in `scripts/build-brand-assets.js` (Decision 1).
- `prompts/evidence/prompt-15/` (5 images):
  - `admin-logo-placements-1x-before-after.png` and `admin-logo-placements-2x-before-after.png`;
  - `admin-boot-splash-before-after-390.jpg`;
  - `interested-in-menu-before-after-1440.png`;
  - `dashboard-heading-reflow-before-after-390.jpg`.

**Changed**

- `src/data/siteConfig.js`:
  - `logo: '/images/brand/inarch-admin-logo-1351.png'`;
  - `brandName: 'IN-ARCH'`;
  - `legalName: 'In-Arch Architects & Interior Designer'`;
  - `LOGO_SIZE` unchanged at `{ width: 1351, height: 200 }`;
  - the header comment and each key's comment now say what reads it.
- `src/data/expertiseData.js`: now a three-line adapter: `export { services as expertiseAreas, serviceTitles as expertiseTitles } from './services'` and `export { default } from './services'`, plus a header comment. `homeTaglineFor` is dropped: a search of the repo found no importer, only its definition and prose in `CUSTOMIZATION_GUIDE.md` and old prompts.
- `src/data/services.js`: the header comment only (the admin now reads these titles through the adapter).
- `public/index.html`:
  - **Removed:** the previous client's splash (its `#initial-loader` markup, its CSS — the `.initial-loader` / `.loader-*` rules, four keyframes, and its dark-mode, print and reduced-motion parts — and the `dls-mark-860.png` preload). Also the two surface rules that hid one splash or the other (`html[data-surface="public"] .initial-loader`, `html[data-surface="admin"] .ia-initial-loader`), and the public-only rule that showed the IN-ARCH one.
  - **The IN-ARCH splash** now defaults to `display: flex` on every surface. The `<noscript>` style hides it without JavaScript.
  - **The surface script's admin branch** keeps only the `theme-color` restore to `#0B0B0C`. The icon repoint to `/legacy-icons/` and the `document.title` restore are gone, and the splash mark is preloaded on both surfaces (Decision 4).
  - **The hide script after `#root`** handles the IN-ARCH splash only; the `loader-start` / `loader-end` performance marks moved into its branch (Deviation 2).
  - Comments updated. The admin-only font links (first inline script) are untouched.
- `src/App.jsx`: the mount effect hides only `#ia-initial-loader`.
- `scripts/build-brand-assets.js`: the `ADMIN_WORDMARK` box, the admin job and its verification (per-job `edges`, `artHeight`, and a centring check), plus the `band` clean-up in `cut` (Decision 1).
- `scripts/qa/parity.js` + `scripts/qa/README.md`: the digest also skips `#initial-loader` while it is `display: none` (Deviation 3).
- `scripts/generate-icons.js`: its comment no longer points at `public/legacy-icons/`.
- Tests:
  - `src/data/__tests__/content.test.js`: the admin-bound values are now IN-ARCH's and checked against the real file's size; a new test covers the D-02 adapter.
  - `src/surfaces/__tests__/indexHtml.test.js`: the `<noscript>` rule, plus three new tests: the old splash, mark and icons are gone; the splash shows on every surface; only the admin's `theme-color` remains and nothing sets `document.title`.
  - `src/components/shell/__tests__/seoRoutes.test.js`: `pages.admin.title` is "Admin Panel — IN-ARCH".
- `CHANGELOG.md`: the prompt 15 entry.

**Deleted** (after `grep -rn "legacy-icons\|dulcey-wordmark\|dls-mark\|images/logo" src public/index.html public/manifest.json public/.htaccess scripts` found only the comment in `generate-icons.js`, since rewritten, and the new negative assertion in `indexHtml.test.js`):
- `public/legacy-icons/` (`favicon.ico`, `favicon.png`, `apple-touch-icon.png`);
- `public/images/logo/` (`dulcey-wordmark-1351.png`, `dls-mark-860.png`).

**Not edited:** every file under `src/admin/` (no `height` change was needed — Decision 2), `src/theme/muiTheme.js`, the legacy stylesheets, `src/App.css`, `src/hooks/useMediaQuery.js`, `src/surfaces/AdminSurface.jsx`, `public/api/**`, `.env`, `.env.example`, `public/manifest.json`.

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing. The same paths plus `src/surfaces/AdminSurface.jsx` against `5714847` print nothing.

### Decisions

1. **How the admin logo is built.**
   - **Source:** the wordmark band of `in-arch-logo-light-transparent.png` (x 226–3910, y 338–870), extended by 6 transparent source rows above and below. Rows 332–337 and 871–876 were measured empty, so the box is 3685 × 545 at top 332.
   - **Resampling:** like the other brand files, only the alpha channel is resampled (Lanczos 3) and every pixel is filled with the exact ink `#231B15`, straight onto 1351 × 200. The wordmark lands 1351 wide and ≈ 195.4 tall, centred: its art rows are 2–197, with 2 clear rows above and 2 below.
   - **Scale:** the x and y scales differ by 0.1 % (1351 / 3685 against 200 / 545), a fifth of a pixel over the height. Scaling the tight band to 1351 × 195 and padding it would have meant a 0.2 % difference and a half-pixel off-centre.
   - **Ringing:** the rows lying wholly outside the artwork's extent (0–1, 198–199) held Lanczos ringing at alpha ≤ 4 / 255. They are cleared, as a tight crop discards ringing at its edge, so the band is fully transparent.
   - **Verification:** all 29,636 opaque pixels are exactly the ink; 82.2 % of pixels are fully transparent; artwork touches the left and right edges; the height and centring checks pass. A second run writes nothing, and the eight existing brand files are byte-unchanged.
2. **No admin `height` rule was changed.** Every placement was looked at at 1× and 2× at 1440, 768 and 390 (evidence images): the top bar at 32 px (24 px at ≤ 768), the mobile menu at 28 px, and the login and Guidelines gate at 40 px. At 24 px on a 1× screen the strokes render about 1.5 px wide at full ink, and every letter is distinct and unclipped. Not recoloured, outlined or thickened.
3. **The brand name.** `brandName` is the short "IN-ARCH" (D-01): shorter than the name it replaces, so no admin heading wraps where it did not before; at 390 the dashboard heading now *un*-wraps (Evidence). `legalName` (the dashboard footer line) is the full name.
4. **The splash on the admin.**
   - The mark is now preloaded on both surfaces, because the splash is visible on both. The public preload order is unchanged: fonts first, then the mark.
   - The `<img>` keeps `loading="lazy"`, so the splash hidden without JavaScript by the `<noscript>` style never downloads its mark.
   - The admin still never requests an IN-ARCH font.
5. **What stays the admin's own in the document:**
   - Both `theme-color` metas are `#0B0B0C` before React mounts; the admin's legacy code sets `#FFFFFF` / `#0B0B0C` after mount, as before.
   - The static `msapplication-TileColor` `#0B0B0C` is untouched: not a logo.
   - Before mount, the admin's tab shows the static `<title>` (the public default) until `SEOHead` sets "Admin Panel — IN-ARCH". That is the "boot-time title restore" the prompt removes with D-01.

### Deviations from the prompt

1. **The logo is resampled from a padded source band straight onto the 1351 × 200 canvas**, rather than scaled and then composited (Decision 1). It is the same file the prompt describes — the dark-ink wordmark, 1351 wide, about 195 tall, centred on a transparent 1351 × 200 canvas — with exact centring and less non-uniform scaling.
2. **The `loader-start` / `loader-end` performance marks** (and the `app-load-time` measure) moved into the IN-ARCH splash's hide branch. They used to live in the old splash's branch, which ran on both surfaces because that element existed everywhere. Nothing in the repository reads them; this keeps them rather than dropping them silently.
3. **Extra edits outside the listed files:**
   - `scripts/qa/parity.js`: the digest is index-based over body children, and the old `#initial-loader` (8 elements) sat before `#root`, so removing it would have shifted every admin index against a pre-15 reference while the pixels stayed identical. It is now skipped while `display: none`, as `#ia-initial-loader` already was; if either splash ever renders at capture time it is digested and the comparison fails. Calibration was run after the change (Evidence).
   - The README line describing this, the `generate-icons.js` comment, and the `services.js` comment.
   - Three test files, two of which asserted the old values.
4. **The splash mark preload now runs on the admin too** (Decision 4). The prompt names only what to remove from that script, but without it the admin's splash would draw its mark later than the public one.
5. **The regression pass and the proof analyses were driven with Playwright** (as in prompts 01–14). The scripts stayed in the session scratchpad.

### Evidence

- **`npm ci`**, then **`npm test -- --watchAll=false`: 38 suites, 471 tests, all passing** (467 before; +4). **`npm run build`: "Compiled successfully.", no warnings.**
  - The npm "Browserslist: caniuse-lite is outdated" notice also prints on the `5714847` build; it is not a compiler warning.
  - Main JS is 507,976 B / 165,854 B gzip, against 508,096 / 165,958 on `5714847` (−120 B).
- **`grep -rl "dulcey-wordmark\|dls-mark\|legacy-icons" build/`** returns nothing.
- **Parity, calibration** (`5714847` against itself, admin suite, no masks): **34/34 identical**, with 0 pixels and 0 digest differences.
- **Parity, proof** (`--a 8081 --b 8080 --suite admin`, with the prompt's masks): 23/34 identical. Every one of the 11 flagged captures was inspected.

  **Identical (0 unmasked pixels, 0 digest differences) at 390, 768 and 1440:**
  - login;
  - the leads list and lead detail;
  - the delete dialog at 390 and 768;
  - the Guidelines gate (1,761–2,783 pixels moved by at most 2 / 255, inside the harness tolerance; not located, since the harness saves only failing captures);
  - Guidelines tabs 1, 3 and 4.

  **The top bar** differs only inside the logo box at every width. At 390 the scratch comparison found every differing top-bar pixel inside x 12–173, y 20–43, exactly the 162 × 24 logo box.

  **`dashboard-768` / `dashboard-1440`:** 0 pixels. The three digest entries are the shrink-wrapped heading block, its `h1` and the masked subtitle, narrowing from 487.2 to 345.59 px at the same height, because "IN-ARCH — Lead Management" is shorter.

  **`dashboard-390` / `mobile-menu-390`:** the page is 26.39 px shorter. At 390, "Dulcey Lead Services — Lead Management" wrapped onto two lines; "IN-ARCH — Lead Management" fits on one ([before / after](evidence/prompt-15/dashboard-heading-reflow-before-after-390.jpg)).
  - A full digest of both builds (scratch script): of 241 elements, **146 moved up by exactly 26.39 px with identical size and styles**. The other 10 are the heading, its wrapper, the subtitle box and seven ancestors 26.39 px shorter. Nothing else changed.
  - Pixels below the heading, compared at a 26 or 27 px shift (each element snaps to the grid on its own):
    - the masked footer line;
    - 9 anti-aliased pixels on the stat cards' rounded icon tiles (their sub-pixel offset moved from .53 to .14).
  - In the mobile-menu capture the fixed drawer differs only at its logo, the top-bar logo and the masked footer line. The two full-width bands below it are fixed layers over moved content: the drawer's shadow (rows 460–509), and the viewport-tall backdrop's edge at y 900 in a full-page screenshot.

  **`leads-interest-menu-*` (D-02):** differences only inside the menu paper and its shadow, plus the logo's blur halo behind the backdrop ([before / after](evidence/prompt-15/interested-in-menu-before-after-1440.png)).
  - The list is the seven services, then "Something else". The seeds' stored "Interior Design" is now one of the seven, so it no longer appears as an extra: 9 rows instead of 13, hence the 8 fewer elements and the shorter list box.
  - The paper is 19.39 px wider at 768 and 1440, because "3D Visualisation & Architectural Presentation" is the longest label, and MUI places it 10 px further left. At 390 it reaches the 358 px cap, and the longest label still ends inside it, unclipped.

  **`guideline-tab-2-*`:** 0 digest differences. The pixels are the SEO Setup guide's one sentence, now "…finds IN-ARCH without you paying for the click…", re-wrapped inside the same number of lines.

  **`leads-delete-confirm-1440`:** 134 pixels at Δ ≤ 6, all hugging the masked top-bar logo box. It is the new logo's blur halo through the dialog's blurred backdrop, spilling past the mask's 4 px padding.
- **Logo placements, both builds, 1× and 2× at 1440, 768 and 390** ([1×](evidence/prompt-15/admin-logo-placements-1x-before-after.png), [2×](evidence/prompt-15/admin-logo-placements-2x-before-after.png)):
  - every rendered box equals the old one: top bar 216.16 × 32 (162.11 × 24 at ≤ 768), mobile menu 189.13 × 28, login and gate 270.19 × 40;
  - natural size 1351 × 200, alt "IN-ARCH";
  - sharp, vertically centred, never clipped;
  - the "Admin Panel" label, divider and nav boxes are identical (nav 589.48 / 354.16 at 1440 with fonts loaded).
- **Breakpoint matrix** (360, 390, 768, 1024, 1280, 1440, 1920, 844 × 390), login, dashboard, mobile menu and gate on both builds:
  - every logo inside its container and on screen, loaded, alt "IN-ARCH", boxes equal to the old build's;
  - no horizontal overflow; one `h1` on login and dashboard (the gate has none on either build: pre-existing).
  - Tab order: the same sequence of controls on both builds at every size. The only position changes are the 26 px heading reflow at 390, and a 2 px scroll offset after Tab wraps the page at 360 and 844 × 390. A 1 px one at 1440 was a capture during a font swap; re-measured with fonts settled, the boxes are identical.
- **Boot** (`/admin/login` and `/admin/dashboard`, the main bundle held or blocked; [splash before / after](evidence/prompt-15/admin-boot-splash-before-after-390.jpg)):
  - **Before mount:** the IN-ARCH splash (forest, ivory "IA", terracotta hairline), with its mark preloaded and decoded; no `#initial-loader`. Icons `/favicon.ico`, `/favicon.png`, `/apple-touch-icon.png`. Both `theme-color` metas `#0B0B0C`. No request for any `/fonts/*.woff2`, `/legacy-icons/` or `/images/logo/`.
  - **After mount:** the title is "Admin Panel — IN-ARCH"; `theme-color` `#FFFFFF` / `#0B0B0C` (the values prompts 04 and 14 recorded); `document.fonts.check('16px Archivo')` is true; the body font is "Inter, Archivo, system-ui, sans-serif"; 23 Iconify icons on the dashboard.
  - **The public `/` boot is unchanged:** `theme-color` `#161E19`, the IN-ARCH fonts and the mark preloaded.
- **Brand text after the swap:**
  - login title "IN-ARCH";
  - dashboard heading "IN-ARCH — Lead Management" and footer line "In-Arch Architects & Interior Designer · Admin Panel";
  - mobile-menu footer "IN-ARCH · Admin Panel";
  - Guidelines subtitle "How the IN-ARCH site stores leads, ranks on Google, deploys, and is put together.";
  - the SEO Setup sentence.

  No "Dulcey" in the text, alt text or title of the login, dashboard, leads list, lead detail, mobile menu or Guidelines gate. What remains inside the Guidelines tabs is listed under Open item 1.
- **`public-check`** (production build on PHP, 10 routes × 7 widths + reduced motion): **90/90 clean**.
- **`node scripts/qa/lead-flow.js`: 37/37 at 390 and 37/37 at 1440.**
- **Regression pass** (production build on PHP, Playwright; **49/49**):
  - **Routes** at 390 and 1440: `/`, `/about`, `/expertise`, `/interior-design`, `/portfolio`, `/portfolio/walnut-and-marble-living-hall`, `/industries` (→ `/portfolio`), `/contact` and a nonsense URL. Each has status 200, its IN-ARCH title, one `h1`, `main` / `nav` / `footer`, no overflow, the splash gone, and `noindex` on the 404.
  - **The sheet from three CTAs** (Home hero at 1440, the dock on `/about` at 390, the 404's "Start a project" at 1440): focus inside, body locked, Escape closes, focus back on the opener.
  - **A real enquiry** from the Home hero with `?utm_source=qa15`: all 21 frozen keys (plus `context_label`), `source: home-hero`, `service_interest: Residential Architecture`, `status: new`, `state` empty; the success state shows. The same mobile through `/contact` returns `duplicate: true` and shows the notice.
  - **Admin** (12 leads: the new one plus 11 seeds, one carrying the old title "HR & People Management"):
    - `/admin` → login; login; the dashboard (title, heading, total 12, the new lead in the recent table, Iconify);
    - search (one row);
    - **"Interested In" = "All Interests", the seven services in order, "Something else", "HR & People Management"**. Filtering by "Residential Architecture" returns the new lead and the two seeds with it; the old stored value is still filterable;
    - Source, Status and Date Range filters and Clear All; sorting by Name both ways; pagination (1–10 → 11–12 of 12);
    - inline status (stored `contacted`); select all → "Delete Selected" → Cancel (all kept);
    - CSV export (contains the lead) and import ("Imported 0 leads (12 duplicates skipped)");
    - row delete (Cancel keeps it, Delete removes it);
    - the detail page (name, mobile, email, interested-in, message, source, page URL), with a note and a status change stored (`consultation_booked`, labelled "Proposal Sent");
    - the Guidelines gate and four distinct tabs; logout.
  - No page or console errors.
  - The pre-existing dashboard race (prompt 03, Open item 1) showed once while building the script, and once on the **`5714847`** build in a two-build reproduction (11 leads synced, dashboard at 0): the same code, unchanged here. The final run needed no reload.
- **Cleanup:** every test lead and the parity seeds were deleted; `build/api/data/leads.json` is `[]`, and `public/api/data/` was never created.
- **Admin-frozen check** against `cc2fc52` and against `5714847`: prints nothing.

### Open items

1. **For the owner (D-20, untouched)** — the previous client still shows in:
   - **The Guidelines tabs.** Five rendered mentions:
     - SEO Setup: the status line, "rewritten for `dulceyleadservices.com`";
     - Deployment: `https://www.dulceyleadservices.com` twice;
     - For Developers: the `dulcey` stylesheet and "#D5192E — Dulcey red".

     They also describe the old site throughout: Archivo, the red palette, `src/animations/`, `telHref` / `mailHref`, "the ten expertise areas" for `expertiseData.js` (now the seven services), and the SEO guide's "HR support, business analytics, or leadership training".
   - **The Guidelines password constant** and its comment in `Guideline.jsx`.
   - **The admin username in `.env`**, which the top bar's user chip and the mobile menu display. It carries the old brand's name; not printed here.
   - **Code comments in admin files:** `Dashboard.jsx` header, four in `leadService.js`, `leadStatus.js`, `Guideline.jsx`, and `LeadManagement.jsx` ("the ten expertise titles").
   - **The status labels** are the previous client's consulting pipeline over the frozen keys: "Proposal Sent", "Follow-Up", "Converted".
2. **Prompt 20 (documentation):** `CUSTOMIZATION_GUIDE.md` (`homeTaglineFor`; `public/images/logo/`, `dls-mark-860.png`, `logoMark` / `MARK_SIZE`) and `SEO_GUIDE.md` (`public/images/logo/dls-mark-860.png`) describe files removed here or earlier.
3. **The admin freeze commit is recorded below.** Later prompts compare `src/admin/**` and the admin-bound values (`siteConfig.brandName`, `legalName`, `logo`, `LOGO_SIZE`, `expertiseData.js`, `seoConfig.pages.admin`, `getConfig()`) against it, as well as against the baseline for the frozen files.
4. **The admin dashboard race** (prompt 03, Open item 1) is unchanged; it belongs on prompt 20's final report.
5. No VoiceOver or NVDA in this session: the logo's alt text and the headings were checked through the DOM and accessibility tree. `npm audit` advisories in CRA 5's tree are unchanged.

Admin freeze commit: 199b761c5ac3c2873250af5bb76d58dbdeb64919

---

## 2026-11-30 — Prompt 16: Imagery, illustration, icon and motion polish

**Branch:** `claude/eager-sagan-o7kpzt`, from `4c58f79` (prompt 15 merged). **Admin freeze commit:** `199b761c5ac3c2873250af5bb76d58dbdeb64919` (prompt 15's record), built in the worktree `../inarch-freeze` and served on port 8081 for the admin parity proof (removed afterwards). **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`.

**Starting state, confirmed:**
- Prompts 01–15 are done, as their entries record: every public page is rebuilt inside the `ia` scope, the legacy site is retired (prompt 14), the admin carries the IN-ARCH logo and the freeze commit is recorded (prompt 15). Nothing was missing or broken, so nothing had to be stopped for.
- Owner decisions read from `00_INDEX.md` §12. Applied here: D-13 (no Icons8 licence: no credit link is owed while no Icons8 asset ships — see Decision 12), D-07 / D-11 / D-21 (no image is presented as anything but the client's own interiors). Nothing in `src/data/` disagreed with the index, so nothing needed reconciling; the admin-bound values were not touched.

### Files

**Created**

| Area | Files |
|---|---|
| Image derivatives | 147 new files in `public/images/inarch/` — new **widths** of existing crops only (no crop changed, so no key needed a `-v2`): see the table under Evidence |
| Tests | `src/motion/__tests__/tokens.test.js` (3 tests); 1 test added to `revealGate.test.js`, 2 to `HomeOpening.test.jsx` (the hero preload), 1 to `PortfolioPage.test.jsx` |
| Evidence | `prompts/evidence/prompt-16/lab-photographs-light.jpg`, `lab-photographs-dark.jpg`, `lab-icons-24-32-48-four-tones.png` |

**Deleted:** `public/images/inarch/pr-graphite-cover-tall-960.*` and `pr-graphite-cover-wide-960.*` (6 files, 325 KB) — the script removed them as orphans when the graphite covers moved to the standard width ladder (1080 / 1440 replace 960).

**Changed** — imagery

- `scripts/image-specs.js`: widths only (Decision 3). `npm run build:images` regenerated `src/data/imageManifest.json` and `src/lab/imageReport.json`; **no existing file changed bytes** (the script refuses that without `--recut`, and was never given it).
- `src/data/images.js`: one alt text shortened (`HALL_LOW`, 157 → 127 characters).
- `sizes` made to match the drawn width (Decision 2): `HeroSection.jsx` (`HERO_TALL_SIZES`, `HERO_WIDE_SIZES`), `ManifestoSection.jsx`, `StudioHero.jsx`, `PhilosophySection.jsx`, `InteriorsHero.jsx` (inset), `InteriorProjects.jsx`, `RoomStories.jsx` (per photograph: `panelSizes`, `singleSizes`, `pairSizes`), `ProjectCover.jsx` (`COVER_TALL_SIZES`, `COVER_WIDE_SIZES`; `NextProject.jsx` reuses them), `ProjectGallery.jsx` (`slotSizes` bounded by the viewport's height).
- `PhilosophySection.module.css`: `object-position: 14% 50%` on `studio-detail` (Decision 4).
- `ProjectGrid.jsx`: the second tile loads eagerly only from 768 px (Decision 5).
- `public/index.html`: the three image preloads (Home hero, `/portfolio`'s first tile, the case-study covers) carry the new srcsets and the new height-aware `imagesizes` — only those strings and their comments (Deviation 1).
- `scripts/generate-og.js` and `public/og-image.png`: the lockup centred (Decision 11).
- Content icons on the 24 / 32 / 48 / 96 ladder: `ServicesIndexSection.jsx` + `.module.css` (preview 160 → 96 px), `HowWeWorkSection.jsx` (40 → 48 px).

**Changed** — motion

- `src/motion/tokens.js`: `DUR_NAMED.reflow` (0.6 s), `GROUP`, `staggerFor()`, `HERO`, `delayAttr()`. `src/motion/index.js`: their exports and `markIntro` / `introWait`.
- `src/motion/revealGate.js`: the intro window (`markIntro`, `introWait`).
- `src/motion/useMotionScope.js`: scroll reveals honour the gate and the intro window (Decision 7); group staggers capped (Decision 8); a finished rise hands its element back to the stylesheet (Decision 9).
- `src/motion/gsapSetup.js`: `scheduleRefresh()` after the web fonts load.
- The eight first screens on `HERO` (Decision 6): `HeroSection.jsx`, `StudioHero.jsx`, `ExpertiseHero.jsx`, `InteriorsHero.jsx` (the inset now opens with a shutter), `PortfolioHeader.jsx`, `FilterBar.jsx`, `ProjectGrid.jsx`, `ProjectCover.jsx`, `ContactHeader.jsx`, `EnquirySection.jsx`, `NotFoundPage.jsx`. `InteriorProcess.jsx`: its rule stagger from `GROUP.rule`.
- The CTA family, one press and one zoom (Decision 10): `Accordion.module.css`, `IconButton.module.css`, `ProjectTile.module.css`, `TextLink.module.css`, `Dock.module.css`, `IndexOverlay.module.css`, `ProjectGallery.module.css`, `ServicesIndexSection.module.css`; `src/styles/inarch/tokens.css` gains `--ia-rise: 24px`.
- `LottieIcon.jsx` + `.module.css` (the stroke and the start, Decision 13), `LineIcon.jsx` (lazy fetch), `ProcessSection.module.css` (its stroke rule moved into `LottieIcon`).
- `Lightbox.jsx` + `.module.css` (instant under reduced motion), `Curtain.module.css` (no standing `will-change`), `IndexOverlay.jsx` (the rows' delay from tokens).

**Tests updated** (they asserted the old values): `HomeOpening.test.jsx`, `StudioPage.test.jsx`, `InteriorsPage.test.jsx`, `ProjectPage.test.jsx`, `PortfolioPage.test.jsx`, `src/utils/__tests__/seo.test.js` (the graphite share image is now the 1080 px JPEG like the others).

**Not edited:** anything under `src/admin/`, the admin-frozen files, `public/api/**`, `.env`, `.env.example`, `logos/`, `in-arch images/`, the PDF, any copy or data field other than the one alt text, any route, the lead form's logic.

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing; the same paths plus `src/surfaces/AdminSurface.jsx` against `199b761` print nothing.

### Decisions

1. **The reuse rule already held.** The audit (Evidence) found every photograph in exactly one editorial placement, so nothing was replaced. The prompt's expected list omits ph14 and ph10, which the image plan (index §10) gives one placement each on the Interior Design page (living-spaces story; the hero inset); both are used there and nowhere else editorially. The Interior Design material board and the case studies' "Details" show square swatches cut from ph04, ph06, ph08, ph09 and ph14 — the plan's swatch allowance ("plus its own project's cover, gallery and square detail swatches"), and on the Interior Design page its own design (index §10: "Six swatches … are cut for the Interior Design material board"); they are close-up textures, not recognisable rooms.
2. **`sizes` now says how wide each photograph is drawn, not how wide its box is.** Most frames are cover-fit, and many are narrower than their crop (16:9 and 3:2 crops in portrait arches, full-screen heroes and covers on phones, parallax layers 14–17 % taller than their frames), so the HEIGHT sets the drawn width. Before this prompt 92 of 768 measured cases (route × image × width × DPR) were upscaled because `sizes` under-stated the drawn width — the Home hero at 768 × 1024 fetched the 768 px file for 1,872 drawn pixels, the Interior Design kitchens 480 px files for 830. The new values are measured formulas (`vh` where the height rules, the cover factor where a crop is wider than its frame) — see the comments beside each. Chromium's `sizes` accepts `min()`; it is used once (the gallery's height bound) as an entry that a browser without it skips, falling back to the old plain list.
3. **New widths, never a new crop.** Where the browser had no right-sized file, a width was added to the existing crop, never above the source's "sharp to" limit or the crop's own pixels: 320 px for the 4:5 covers (small tiles at 1×), 1440 for the 4:5 covers and `home-hero-tall` (full-screen phones at 2×), 1920 for the 3:2 covers and the kitchens (the full-bleed cover at 1440 × 2), 1080 / 1440 for the graphite covers (prompt 12's open item: they stopped at 960, under ph03's 1440 limit), 160 / 240 / 480 for the swatches and the inset, 240 / 320 / 240 for `expertise-interiors`, `contact-nook`, `interiors-detail-a`. Encoders are deterministic, so re-encoding the existing widths wrote nothing.
4. **The Studio detail keeps its crop.** Its 1.46 : 1 cut shows 55 % of its width in the 4:5 frame; centred, the frame cut the fan at its hub (prompt 08's open item). `object-position: 14% 50%` frames the whole fan (blade tip to blade tip, window 6–61 %) — "object-position first, a new crop second". A dedicated 4:5 cut would hold exactly the same source pixels.
5. **Only first-screen images are eager.** The audit found the portfolio's second tile eager at 360 and 390, where it is below the fold; it is now eager only from 768 px. First-screen images that stay lazy (the Interior Design inset at ≥ 1024, the Contact photograph at 1920) are small and load at once anyway; the prompt restricts eager loading, it does not require it.
6. **One hero choreography, as tokens: `HERO = { image: 0, lines: 0.15, after: 0.65 }`.** Every first screen now runs image → headline lines → supporting text and actions, the last STAGGER.items apart in reading order. Before, each hero had its own delays (0.05–0.65 s) and several moved an eyebrow, lede or filter while the headline was still arriving. `after` is "once the first line has landed": `expo.out` covers 97 % of a line's travel in half its 1.0 s. Pages without a photograph start with their picture: the Expertise plan drawing (its 14 rules spread over `GROUP.max`, the old accent pause dropped — it is still drawn last) and the portfolio grid (each tile's shutter one step after the last; captions with the text). The Interior Design inset now opens with a shutter like every other photograph, instead of rising — "images use the shutter; rules draw; text rises — no fourth idea".
7. **Scroll reveals never play unseen and never move beside an arriving headline.** Prompt 08 (and 13) logged that a reveal already in view at mount played under the page curtain. The hook now gives every scroll-triggered reveal an `onEnter` that, while the gate is held, rewinds the animation (ScrollTrigger has just played it, in the same update — verified in its source, so no frame is drawn) and restarts it as the curtain lifts; and that, during the intro window (`HERO.after` after a hero starts — `markIntro()`), delays it until then. Batches of rises do the same. Measured: nothing moves under the curtain on any page (Evidence).
8. **A group's stagger is capped** (`GROUP`, `staggerFor()`): 0.6 s in a hero; below it, so a group has finished within 1.2 s of entering, 0.5 s for rises (0.7 s each), 0.3 s for rules (0.9 s) and 0.2 s for headline lines (1.0 s). A small group keeps the 0.08 s step. The shutter's 1.4 s image settle is the contract's named exception. The Interior Design process rules (7 × 0.08 s, still drawing 1.38 s in) now step 0.05 s.
9. **A finished rise hands its element back to its CSS** (`clearProps`). GSAP writes `scale: none` (and the other individual transforms) inline while it moves a transform; left there, it cancelled the 0.98 press of any control that had risen — the probe caught it on the case study's back link. The end state is the natural one, so nothing jumps.
10. **One press, one zoom.** The audit of every interactive state found one-off values: tiles pressed to 0.99, icon buttons to 0.94, the gallery to 0.99; text links, the dock's Menu and links, the overlay's rows and Close dimmed to 70 %; accordion headers had no press; the gallery zoomed its photograph to 1.02; Home's service rows slid their title 8 px. All now use the family: press `scale: 0.98` over 150 ms (none under reduced motion), tiles and image buttons zoom to 1.04 over 700 ms, and the service rows behave as tiles without an image (the arrow swaps and turns terracotta). An opened FAQ answer rises the shared 24 px (`--ia-rise`) instead of 12. Colour state changes stay at 240 ms (`--ia-dur-2`, the contract's "colour" duration), the wipe's label colour at 400 ms with its fill.
11. **The share card is centred.** Several messengers crop a link preview to a centre square; with the lockup at the left, that square cut "IN-". Centred, the 520 px lockup (x 340–860) sits inside both the 1.91 : 1 card and the 630 px centre square (x 285–915). 192 KB.
12. **Icons8 and the open-licence photographs stay pending.** Tried again this session: `icons8.com/license` and every Icons8 SVG still answer 403 (PNGs answer, but a PNG cannot follow the tone, and the licence still cannot be read); Unsplash serves a bot challenge (not worked around), Pexels a 403. The in-house icons and the typographic Expertise page stay, listed under pending assets. Because no Icons8 asset ships, the footer shows no "Icons by Icons8" link: crediting an asset that is not shipped would break "list … nothing that is not shipped". `ICONS8_CREDIT` is ready if Icons8 icons ever replace the set (D-13).
13. **Animated icons: one stroke, no jump.** Their 1.5 px line at every size moved from the Expertise section's CSS into `LottieIcon` (`vector-effect: non-scaling-stroke` on the player's paths: measured 1.5 px at 32 and 96). The start no longer jumps from the finished static drawing to an empty frame (prompt 09's open item): if the player is ready while the icon is off-screen it waits on its blank first frame and draws on arrival; if the icon is already in view, the static drawing fades out (400 ms) while the line draws over it.
14. **`LineIcon` loads its SVG within 400 px of the viewport**, not on mount (prompts 03, 07, 10). The span keeps its size, so nothing moves.
15. **The grade stays.** On the contact sheet the 50 derivatives read as one set: neutral rooms share a slightly warm white point (blue − red −7 to −13 in their brightest tenth), exposure is consistent, and the warm outliers (ph09, ph12b) are warm because of their LED lighting, which a uniform grade must not erase. Saturation stays at 0.94 (inside 0.90–0.96), with no curve; nothing was re-encoded for grade.
16. **The "Next project" band asks for the next cover's own file on purpose** (prompt 12: hovering or focusing it warms the next page's cover). It now asks with the cover's new height-aware `sizes`; the band is shorter than the cover, so on a portrait phone it draws that file at up to 2.1 × its width at 1× (the 768 px file for a 360 px band) — the one intended exception to the 1.6 × ceiling, paid back by the next page's cover coming from the cache.
17. **Reduced motion: overlays are instant.** The lightbox still faded over 120 ms (a stray literal); it now appears and leaves at once. The curtain lost its standing `will-change: transform` (it held a compositor layer while hidden); GSAP promotes it only while it moves.

### Deviations from the prompt

1. **`public/index.html` was edited** (not in the file list): its three image preloads must carry exactly the srcset and `sizes` the `<picture>` will use, or the browser downloads the hero twice. Only those strings and their comments changed; `HomeOpening.test.jsx` and `ProjectPage.test.jsx` now check them against the components and the manifest.
2. **`src/styles/inarch/tokens.css` gains one token** (`--ia-rise: 24px`), so the accordion's CSS rise uses the contract's distance rather than a literal.
3. **Measuring sharpness with `naturalWidth` is not possible with `srcset`**: the browser reports a density-corrected width (the resolved `sizes` value, in CSS px). The audit therefore reads the chosen file's real width from its name and compares it with the DRAWN width × DPR — for a cover-fit image, `max(box width, box height × image ratio)`, not the box width. (`naturalWidth` turned out useful anyway: it is exactly the resolved `sizes`, which is how every `sizes` was checked against the drawn width.)
4. **"Never upscaled" cannot hold where the source is the limit.** 74 of 780 measured cases (all at 2×, or 1× above 1440 px) draw a photograph wider than its largest derivative, which is already at the source's "sharp to" width — the prompt forbids going above it. They are listed as `capped`, not as wrong picks.
5. **The intro window outranks the 1.2 s rule on the first screen.** Content already in view below the hero (a tall desktop screen) waits until `HERO.after` so that nothing moves beside the arriving headline; it is then still moving up to about 1.5 s after the page appeared. Everything that enters by scrolling is finished within 1.2 s of its trigger (bar the named 1.4 s shutter settle).
6. **The admin regression pass, the audits and the probes were driven with Playwright** (as in prompts 01–15); their scripts stayed in the session scratchpad.

### Evidence

- **`npm ci`** (lockfile unchanged), **`npm test -- --watchAll=false`: 39 suites, 478 tests, all passing** (471 before; +7: the token, intro-window, hero-preload and phone-tile tests). **`npm run build`: "Compiled successfully.", no warnings.** Main JS 518,426 B / 167,351 B gzip against 507,976 / 165,854 after prompt 15 (+1.5 KB gzip: the image manifest lists the new widths); 29 JS files, as before.
- **`node scripts/qa/public-check.js`** (production build on PHP, 10 routes × 7 widths + reduced motion at 390 and 1440): **90/90 clean** — no console errors, no failed requests, no overflow, zero serious or critical axe violations (contrast included), every target ≥ 44 × 44 at ≤ 768 px.
- **`node scripts/qa/lead-flow.js`: 37/37 at 390 and 37/37 at 1440.**
- **Admin parity, `parity.js --suite admin`, the freeze commit `199b761` (port 8081) against this branch:** calibration (`199b761` against itself) **34/34 identical**; comparison **34/34 identical, 0 pixels and 0 digest differences**, in two of three runs. The third run's one difference was `dashboard-390`, where this branch's capture rendered before the three seeded leads had synced (0 everywhere, "No enquiries yet") — the pre-existing dashboard race of prompt 03, Open item 1, in admin code this prompt cannot touch.
- **Admin-frozen check** against `cc2fc52` and against `199b761` (plus `src/surfaces/AdminSurface.jsx`): prints nothing. `siteConfig.js`, `expertiseData.js` and `seo.js` have no diff against `199b761`; `logos/`, `in-arch images/` and the PDF are untouched.

#### Imagery

- **Reuse:** see the table below — one editorial placement per photograph, nothing replaced (Decision 1).
- **Sharpness** (script: every rendered photograph on `/`, `/about`, `/expertise#e02`, `/interior-design`, `/portfolio`, all seven case studies, `/contact` and the 404, at 360, 390, 768, 1024, 1440 and 1920 px, DPR 1 and 2 — 168 page loads, 780 image cases; file width ÷ (drawn width × DPR), Deviation 3):

  | | before | after |
  |---|---|---|
  | within 1.0–1.6 × | 418 | **622** |
  | upscaled because `sizes` under-stated the drawn width | 92 | **0** |
  | larger than 1.6 × although a smaller file existed | 13 | **0** |
  | larger than 1.6 × because no smaller file existed | 60 | **0** |
  | capped: the largest derivative, at the source's "sharp to" limit | 101 | 74 (Deviation 4) |
  | the "Next project" band asking for the next cover's file (Decision 16) | 84 | 84 |

  ph10 is never drawn wider than 480 CSS px (`g-ph10` 480 at every width from 768; the inset 118–188).
- **`sizes` against the drawn width**, read back through `naturalWidth` (Deviation 3): every placement now resolves to 1.00–1.06 × its drawn width (the room-story frames 1.03 by design), except the band above.
- **Crops**, captured at 360, 390, 768, 1024, 1440 and 1920 for every placement on every route and looked at as contact sheets: subjects in frame, no person, reflection, loose cable, clutter or carton; the one fix was the Studio detail's fan (Decision 4). The residuals prompt 02 accepted are unchanged: the small ph04 carton in the 3:2 ivory cover (`pr-ivory-cover-wide`: the case study from 768 px, its Portfolio tile and the Black Kitchen's next band; the Room Stories frame shows only the right of that kitchen, clear of it) and the next room's mirror lead seen through the ph14 shelving.
- **Grade:** contact sheet of all 50 keys (`prompts/evidence/prompt-16/lab-photographs-light.jpg`, `-dark.jpg`, the Lab's "Photographs" block on each tone); white-point and chroma per source measured (Decision 15). No re-encode for grade.
- **Loading:** every photograph has `width` / `height` and sits in an aspect-ratio frame (CLS from images 0); its placeholder is the photograph's own blurred thumbnail; it fades in over 400 ms once decoded; only first-screen images are eager (none below the fold at any width after Decision 5).
- **Alt text:** read in page order on every route; every one specific and observational, none with "image of", a brand, place, client or material species; all under 140 characters after `HALL_LOW` (157 → 127); decorative photographs (tiles, gallery, the band, swatches in the case studies) `alt=""`.
- **Files regenerated:** 501 → 642 derivative files, 25.2 → 33.3 MB on disk; 147 added (8.4 MB), 6 removed (325 KB), **0 changed**. Per key (AVIF sizes):

  | Key | Widths added | AVIF |
  |---|---|---|
  | `pr-*-cover-tall` (7) | 320, 1440 (graphite also 1080) | 320: 5.3–11.6 KB; 1440: 50.5–173.1 KB |
  | `pr-*-cover-wide` (5) | 1920 | 56.0–166.9 KB |
  | `pr-graphite-cover-wide` / `pr-pooja-cover-wide` | 1080, 1440 / 1440 | 41.1, 60.5 / 65.6 KB |
  | `home-hero-tall` | 1440 | 100.4 KB |
  | `studio-detail` | 1440 | 48.3 KB |
  | `interiors-living`, `interiors-kitchen`, `interiors-detail-c` | 1920 | 74.7, 166.9, 65.2 KB |
  | `interiors-detail-a`, `contact-nook`, `expertise-interiors` | 240; 320; 240 + 320 | 8.0; 8.2; 5.0 + 7.7 KB |
  | `interiors-inset` | 160, 240 | 2.7, 4.9 KB |
  | the six swatches | 160, 240 (and 480 where missing) | 0.7–7.9 KB |
  | `og-image.png` (regenerated) | — | 197,911 → 192,270 B |

- **Icons and illustrations:** the Lab's icon sheet at 24 / 32 / 48 px on all four tones (`prompts/evidence/prompt-16/lab-icons-24-32-48-four-tones.png`): one family, one 1.5 px stroke, `currentColor` and the accent only. Content icons now on the 24 / 32 / 48 / 96 ladder. The animated icons measure 1.5 px at 32 and 96 px. The four unDraw illustrations are each used for one purpose: 404, enquiry sent (the form, in the sheet and on Contact), empty result, error.
- **Open Graph and favicon:** 1200 × 630, 192 KB, the whole lockup inside the 1.91 : 1 card and a centre square, legible at a 300 px thumbnail; the 16 px favicon reads "IA" on a light (#DEE1E6) and a dark (#202124) tab strip.
- **Licences:** `credits.js` and `CREDITS.md` list exactly what ships (the client's photographs and marks, the in-house icons, four unDraw illustrations, two OFL fonts) and the still-pending Icons8 and open-licence photographs; no open-licence photograph ships (Decision 12).

#### Motion

- **Choreography, measured frame by frame after a curtain navigation** on all seven page types at 390 × 844 and 1440 × 900 (times from the curtain's lift): nothing moves while the curtain covers; the image (or drawing, or the grid's shutters) starts at 0, the headline's lines at 150 ms, the supporting text and actions from 650 ms, 80 ms apart in reading order; nothing on the first screen still moves after 2.2 s. (Before: eyebrows, ledes, the portfolio filter and the Contact enquiry panel rose at 0–450 ms, beside the arriving headline.)
- **Transitions, 40 navigations** (20 at 1440, 20 at 390 through the dock and the index overlay; random order, back / forward, three rapid activations within 120 ms): **0 failures** — the curtain always ended hidden, every forward navigation landed at the top, the URL was the last target, back / forward showed no curtain. A jump link on `/expertise` and a portfolio filter change showed no curtain. No page errors.
- **Performance at 4× CPU, scrolling each page top to bottom (12 px per frame, DPR 2):** at 390 px 59.3–60 fps, median and p95 frame 16.7 ms on every page; one 88 ms long task on `/` in the first run that did not recur in six further runs, three of them traced (no long task); at 1440 px 59.6–60 fps. No forced-reflow violation from our code. No element carries `will-change` at rest.
- **Parallax**, maximum drift over a full scroll: ≤ 4.01 % of the layer below 1024 px, ≤ 7.02 % above, on every page; the sticky sequences are CSS sticky (nothing pins).
- **ScrollTrigger leaks** (development server, `window.ScrollTrigger`): after five curtain navigations, each page's count equals its fresh-load count at 1440 and 390 (`/about` 1 = 1, `/interior-design` 7 = 7, the rest 0 = 0, once-triggers retired after a full scroll).
- **Reduced motion**, every route at 390 and 1440: no inline transform, no element left hidden, no SplitText, no Lottie, no CSS animation running, the curtain `display: none`, the lightbox instant; every control works (public-check's reduced-motion runs: clean).
- **Inventory:** see the table below; every movement is `transform`, `scale` or `opacity` with a token duration and ease.

#### Regression pass (production build on PHP, Playwright; **48/48**)

- `/`, `/about`, `/expertise`, `/interior-design`, `/portfolio`, a case study, `/industries` (→ `/portfolio`), `/contact` and a nonsense URL at 390 and 1440: status 200, one `h1`, `main` / `nav` / `footer`, no overflow, IN-ARCH titles, `noindex` on the 404; `/sitemap.xml`, `/robots.txt`, `/manifest.json`, `?action=health` answer 200.
- The lead sheet from three CTAs (Home's hero at 1440, the dock on `/about` at 390, the 404's "Start a project" at 1440): opens, locks the page, keeps focus inside over 14 Tabs, closes on Escape, returns focus to the opener.
- The real enquiries: `lead-flow.js` (modal and `/contact`, success, duplicate, failure and retry; the 21 frozen keys).
- Admin with 11 leads seeded through the API: `/admin` → login; login; the dashboard (heading, counts, recent table); search (one row); each filter (Interested In — exactly the stored matches — Source, Status, Date Range) and Clear All; sorting by name both ways; pagination; inline status (stored `contacted`); select all → "Delete Selected" → Cancel (all kept); CSV export (contains the leads) and import ("Imported 0 leads (n duplicates skipped)"); row delete (Cancel keeps, Delete removes); the detail page (name, mobile, email, interested-in, message, source, page URL), a note and a status change (both stored); the Guidelines gate and its four tabs; logout. No page or console errors.
- **Keyboard and sizes** (every route at 390 × 844, 1440 × 900 and 844 × 390): a visible ring on every Tab stop (the portfolio's invite tile draws its ring round the whole tile, by design since prompt 11), no focused control under the visible dock, no Tab into a closed dialog; at 360, 390, 768, 1024, 1280, 1440, 1920 and 844 × 390 no element past the viewport and no text below 12 px.
- Every test lead and the parity seeds were deleted: both stores ended empty; `public/api/data/` was never created.

#### Image reuse — every source photograph, where it renders (audit of every route at six widths)

One editorial placement each (hero, feature, story or band); everything else is the photograph's own project (its covers wherever that project is shown, its gallery, its swatches).

| Photograph | The one editorial placement | Its own project's placements |
|---|---|---|
| ph08 | Home hero (`home-hero-wide`, `-tall`) | Living Hall with a Backlit Feature Wall: covers (Interior Design tile, Portfolio, case study, Prayer Units' "Next project"), gallery `g-ph08`, swatch `sw-stone`; also `og-source` (the share card, not a page) |
| ph06 | Home statement (`home-intro`) | Panelled Living Hall: covers (Interior Design tile, Portfolio, case study, Arched Niches' next), gallery `g-ph06`, swatch `sw-moulding` |
| ph07 | Studio band (`studio-band-wide`, `-tall`) | Living Hall …: gallery `g-ph07` |
| ph05 | Studio philosophy (`studio-detail`) | Panelled Living Hall: gallery `g-ph05` |
| ph03 | Expertise — Interior Design service (`expertise-interiors`) | Graphite Gloss Kitchen: covers (Interior Design tile, Portfolio, case study, Panelled's next), gallery `g-ph03` |
| ph01 | Interior Design hero (`interiors-hero-tall`) | Living Room with Arched Niches: gallery `g-ph01` |
| ph10 | Interior Design hero inset (`interiors-inset`, ≤ 188 CSS px) | Graphite Gloss Kitchen: gallery `g-ph10` (≤ 480 CSS px) |
| ph14 | Interior Design — living spaces (`interiors-living`) | Arched Niches: covers (Home tile, Portfolio, case study, Living Hall's next), gallery `g-ph14`, swatches `sw-fluted`, `sw-tufting` |
| ph02 | Interior Design — kitchens (`interiors-kitchen`) | Black Kitchen: covers (Home tile, Portfolio, case study, Graphite's next), gallery `g-ph02` |
| ph04 | Interior Design — kitchens (`interiors-detail-c`) | Ivory Kitchen: covers (Portfolio, case study, Black Kitchen's next), gallery `g-ph04`, swatch `sw-gloss` |
| ph12a | Interior Design — made to measure (`interiors-detail-a`) | Prayer Units: gallery `g-ph12a` |
| ph09 | Interior Design — made to measure (`interiors-detail-b`) | Prayer Units: covers (Home tile, Portfolio, case study, Ivory's next), gallery `g-ph09`, swatch `sw-lattice` |
| ph11 | Contact (`contact-nook`) | Arched Niches: gallery `g-ph11` |
| ph12b | — | Prayer Units: gallery `g-ph12b` |

No editorial key renders on a second route; no page shows two placements of one photograph except a case study (its cover and its own gallery, as the plan has it) and the Interior Design material board (the swatch allowance, Decision 1).

#### Motion inventory — every animation on the public site

Durations and eases are tokens: `DUR` 0.15 / 0.24 / 0.4 / 0.7 / 1.0 s and `DUR_NAMED` in `src/motion/tokens.js`; `--ia-dur-1…5` and `--ia-ease-*` in `tokens.css`. "out" = `power3.out` / `--ia-ease-out`, "in-out" = `power3.inOut` / `--ia-ease-in-out`, "expo" = `expo.out` / `--ia-ease-expo`.

| Element | Trigger | Properties | Duration | Easing |
|---|---|---|---|---|
| `data-m="rise"` (text, captions, actions) | scroll `top 85%` once (batched), or `data-m-now` in a hero | opacity, y 24 / 40 px | `DUR.reveal` 0.7 s; stagger 0.08 s, capped by `GROUP` | out |
| `data-m="lines"` (headings) | scroll once / hero (`HERO.lines`) | yPercent 110 → 0 in SplitText masks | `DUR.hero` 1.0 s; stagger 0.08 s, capped | expo |
| `data-m="shutter"` (every photograph frame) | scroll once / hero (`HERO.image`) | cover yPercent 0 → −101; image scale 1.12 → 1 | 1.0 s; `DUR_NAMED.shutterImage` 1.4 s | in-out; out |
| `data-m="settle"` (Home hero, case-study cover) | hero | scale 1.08 → 1 | `DUR_NAMED.heroSettle` 1.6 s | out |
| `data-m="rule"` (rules, the Expertise plan) | scroll once / hero | scaleX or scaleY 0 → 1 | `DUR_NAMED.rule` 0.9 s; capped stagger | in-out |
| `data-m="fade"` (FAQ list, ledger media, the closing arch) | scroll once | opacity | 0.7 s | out |
| `data-m="words"` (the Home statement) | scrubbed `top 80%` → `top 35%`, once | opacity 0.25 → 1 per word | scroll-linked | `none` |
| `data-m-parallax` | scrubbed while the frame crosses the viewport | yPercent ≤ 4 (< 1024 px), ≤ 7 | `PARALLAX.scrub` 0.6 s smoothing | `none` |
| Page curtain | a link through `TransitionProvider` | yPercent 100 → 0 → −100 | `DUR.ui` 0.4 s cover; `DUR_NAMED.curtainLift` 0.55 s | in-out |
| Back / forward | POP navigation | `<main>` opacity 0 → 1 | `DUR.hover` 0.24 s | out |
| Index overlay | Menu / Close | panel yPercent 100 ↔ 0; rows opacity + y 24 | `overlayIn` 0.5 / `overlayOut` 0.35 s; rows 0.7 s, 0.08 s apart, from `overlayIn − DUR.hover` | in-out; out |
| Lead sheet | `openLeadModal` / close | sheet x- or yPercent 100 ↔ 0; backdrop opacity | 0.5 / 0.35 s; backdrop 0.24 / 0.35 s | in-out; out |
| Portfolio re-flow | a filter change | Flip of the tiles' position; entering / leaving tiles opacity | `DUR_NAMED.reflow` 0.6 s | in-out |
| Lightbox | open / close | backdrop and bars opacity; photograph opacity + scale 0.96 → 1; leave opacity | 0.24 s; 0.4 s; 0.24 s (instant under reduced motion) | out; expo; out |
| Button, IconButton (wipe & swap) | hover (fine pointers) / focus-visible; press | fill scaleY 0 → 1; arrow translate out and in; label colour; press scale 0.98; magnet translate | 0.4 s; 0.4 s; 0.4 s; 0.15 s; 0.15 / 0.4 s | expo; expo; expo; out; expo |
| TextLink | hover / focus-visible; press | underline scaleX 0 → 1 from the left; arrow nudge; press scale 0.98 | 0.4 s; 0.4 s; 0.15 s | expo; expo; out |
| ProjectTile, gallery photograph, Next project band | hover / focus-visible; press | image scale 1 → 1.04; title underline scaleX; press scale 0.98 | 0.7 s; 0.4 s; 0.15 s | out; expo; out |
| Chip, ChoiceChips | hover / focus; press | border and fill colour; press scale 0.98 | 0.24 s; 0.15 s | out |
| Accordion header | hover / focus; press; toggle | title colour, ring colour; press scale 0.98; plus rotate 45°; answer opacity + translateY 24 px | 0.24 s; 0.15 s; 0.4 s; 0.4 s | out; out; expo; out |
| Home service rows | hover / focus; press | arrow swap and colour; press scale 0.98 | 0.4 s; 0.15 s | expo; out |
| Dock | scroll / tone / overlay / modal | translateY 140 % out and back; tone colours; CTA yield colours; Menu and links press scale 0.98 | 0.4 s; 0.24 s; 0.24 s; 0.15 s | out |
| Sticky sequences (Studio philosophy, Expertise process, Interior Design stories; Home ledger preview) | the current item crossing mid-screen | opacity cross-fade (switch under reduced motion) | 0.4 s (preview 0.24 s) | in-out (preview out) |
| `Picture` | a photograph decoded | opacity 0 → 1 over its placeholder | 0.4 s | out |
| Form "Add project details" | toggle | opacity | 0.4 s | out |
| `LottieIcon` (the 8 animated icons, in-house) | ≥ 50 % visible, once | the documented exception: Lottie draw-on (~1.1 s); the static drawing fades out under it | 0.4 s fade | out |

Colour transitions (`color`, `background-color`, `border-color`) are the contract's "240 ms colour" state changes, not movement; every movement is `transform`, `scale` or `opacity`. `ScrollMarquee` exists in the kit but is used on no page.

### Open items

1. **Owner:** better originals of the photographs would lift the "capped" cases (Deviation 4) — full-bleed covers and the Home hero at 2× on large screens, ph03 / ph09 above 1440 px, ph10 above 480 CSS px. The retakes prompt 02 listed (`.jpg2` reflection, `.jpg4` carton) stand.
2. **Pending third-party assets** (unchanged): Icons8 (14 static, 8 animated) and the two optional open-licence photographs for Expertise; both hosts still refuse this environment (Decision 12).
3. **Prompt 17:** the hero intro was measured at 390 × 844 and 1440 × 900; check it on short landscape phones (844 × 390), where more of the page is "first screen" and joins the supporting wave. The press scale now applies to full-width rows (Home's services, FAQ headers, overlay rows): check it reads well on real touch devices.
4. **Prompt 18:** Home's LCP may move: phones at 2–3× now fetch the 1440 px hero (100 KB AVIF) instead of 1080 (64 KB), and desktops the 1920 px wide crop where they took 1440 — the files the screen actually needs. Re-measure with `perf-check`. The stacked Room Stories panel exposes three alt texts at once to assistive technology (two layers are at opacity 0); decide in the accessibility audit whether the hidden layers should be `aria-hidden`.
5. **Prompt 06 / 16 open item, still open:** the Home hero photograph reads dark on desktop — the copy covers most of its height and the scrim is held for the accent line's contrast. Lighter needs a darker crop or less copy over the panel (owner / prompt 19).
6. No VoiceOver or NVDA in this session: the accessibility tree and axe were checked instead. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-30 — Prompt 17: Responsive and mobile refinement

**Branch:** `claude/kind-pascal-ev5fbe`, from `405216f` (prompt 16 merged). **Admin freeze commit:** `199b761c5ac3c2873250af5bb76d58dbdeb64919` (prompt 15's record), built in the worktree `../inarch-freeze` (its `node_modules` hard-linked from this checkout; the lockfile has no diff) and served on port 8081 for the admin parity proof; removed afterwards. **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`.

**Starting state, confirmed:**
- Prompts 01–16 are done, as their entries record; nothing was unfinished, so nothing had to be stopped for. The admin freeze commit is recorded (prompt 15).
- Owner decisions read from `00_INDEX.md` §12. None conflicts with `src/data/`, so nothing needed reconciling; no data module, copy, route or admin-bound value was touched.
- The open items earlier prompts left for this one were collected first and are answered in the table at the end of this entry.

### Files

**Created:** `src/motion/__tests__/useMotionScope.test.jsx` (the rotation regression, Decision 1).

**Changed — QA:** `scripts/qa/public-check.js` (the matrix and the new checks, Decision 15), `scripts/qa/_shared.js` (`projectSamples()`), `scripts/qa/README.md`.

**Changed — CSS** (every rule commented with "prompt 17" and its reason):

| Area | Files |
|---|---|
| Design system | `src/styles/inarch/type.css` (short-landscape display caps), `src/styles/inarch/document.css` (safe-area gutter, public `body` padding, the print stylesheet) |
| Shell | `Dock.module.css` (side safe areas, iPad bottom, hidden under the lightbox), `IndexOverlay.module.css` (bar safe areas), `Footer.module.css` (8 px list gap, print legal row) |
| Kit and form | `ProjectTile.module.css` (landscape cap), `Logo.module.css` (prints black), `UnifiedLeadForm.module.css` (8 px row gap), `LeadModal.module.css` (panel safe area) |
| Home | `HeroSection.module.css` (320 px tagline, 1920 cap, print), `ClosingSection.module.css` (8 px row gap) |
| Studio | `StudioHero.module.css` (landscape clearance, 1920 band cap) |
| Expertise | `ExpertiseHero.module.css` (8 px row gap, landscape clearance), `ServiceLedger.module.css` (48 px index rows, title `overflow-wrap`) |
| Interior Design | `RoomStories.module.css` (8 px link gap) |
| Portfolio | `PortfolioHeader.module.css` (landscape clearance), `InviteTile.module.css` (landscape cap) |
| Case study | `ProjectCover.module.css` (landscape one-screen cover, 1920 cap, print), `NextProject.module.css` (landscape content height, 1920 cap, print), `Lightbox.module.css` (landscape caption room, safe areas) |
| Contact | `QuickContact.module.css` (stack below 360), `EnquirySection.module.css` (print), `FindUs.module.css` (print) |
| 404 | `NotFoundPage.module.css` (landscape side-by-side, 8 px link row gap) |

**Changed — JavaScript** (Deviations 1 and 2): `src/motion/useMotionScope.js` and `src/components/ui/ScrollMarquee/ScrollMarquee.jsx` (one condition key each); `src/pages/Project/sections/Lightbox.jsx` (one attribute, `data-ia-lightbox`).

**Deleted:** nothing.

**Not edited:** anything under `src/admin/`, the admin-frozen files, `public/api/**`, `public/index.html`, `.env`, `.env.example`, `src/data/**`, any copy, route, dependency or the lead form's logic.

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing; the same paths plus `src/surfaces/AdminSurface.jsx`, `siteConfig.js`, `expertiseData.js` and `seo.js` against `199b761` print nothing.

### Defects found, and their fixes

Found by the matrix (`public-check --matrix full`), its new checks, the overlay, zoom, focus and print probes, and by eye on the screenshots.

| # | Where | Defect | Fix |
|---|---|---|---|
| 1 | every page, any device | **Rotating a phone (or any change of orientation, even a window made taller than wide) hid every revealed element on the page**: they vanished and replayed, and those above or below the screen waited to be scrolled to again (19 of 27 on `/portfolio` hidden 50 ms after a rotation; 15 still hidden 1.5 s later). Cause: GSAP 3.15 treats a `matchMedia` condition **named** `all` as always on and never records it; ScrollTrigger's own `(orientation: portrait)` query runs GSAP's media-change pass on every rotation, which then reads `all` as toggled and reverts every `useMotionScope` scope. | The always-true condition is keyed `any: 'all'` (an ordinary query whose value is recorded). After: 0 of 27 / 48 / 36 hidden at every sample, rotating `/portfolio` and `/`, and stretching `/about`. A unit test fails without the fix (Decision 1). |
| 2 | footer, every page | Stacked 44 px links 0 px apart; a wrapped service title's underline touched the next link | 8 px between links |
| 3 | Interior Design stories | Stacked project links 0 px apart | 8 px |
| 4 | Expertise hero, 320 | The jump links wrap to two lines with 0 px between them | 8 px row gap |
| 5 | Expertise ledger index, 1024 × 768 touch | 44 px rows edge to edge | 48 px rows |
| 6 | Home closing, the form's "Prefer to talk?" row, 320 | WhatsApp / Call wrap with 0 px between them | 8 px row gap |
| 7 | Home hero, 320 | The two-line tagline broke onto three lines (prompt 06 open item) | Below 360 px the h1 is `min(2xl, 12.8vw)`: 41 px at 320, the step again by 352 (Decision 3) |
| 8 | Studio, Expertise, case studies, 404 at 844 × 390 and 640 × 360 | The headline ran under the dock before it ended (Expertise's third line, Studio's "purpose.", the case-study title below the 480 / 560 px cover floor, the 404 title under its drawing) | Short-landscape display caps (Decision 4); page headers start 104 px down, as Contact and the 404 already did there; the cover relaxes to one screen; the 404 sets its drawing beside the words |
| 9 | Home, Interior Design, Portfolio tiles at 844 × 390 (prompts 10, 11 open items) | A 4:5 tile (≈ 475–573 px) was taller than the screen: never seen whole, and a focused tile's title sat under the dock | In short landscape the tile frame is capped to leave room for the meta row, two title lines and the dock (cover-fit, so it crops, never stretches); the portfolio's invitation tile keeps the same height |
| 10 | Case-study "Next project" band at 844 × 390 | Its 360 px floor exceeds the 322 px above the dock, so a focused band always sat 38 px under it (the `--focus` walk) | Content height in short landscape (≈ 230–280 px) |
| 11 | Lightbox at 844 × 390 (prompt 12 open items 3 and 6) | The caption ended 4 px from the bottom edge, and the dock showed through the 96 % backdrop as a ghost bar right behind it | 52 px caption band ending 16 px + the home-indicator inset above the edge; the dock hides while the lightbox is open (Decision 6) |
| 12 | Contact quick contact, 320 | "WhatsApp" ran into its glyph (its label box is 66 px, the label 79) | Below 360 px the two buttons stack |
| 13 | Expertise ledger with text spacing, 320 | "Architectural" (171 px with 0.12 em tracking) overflowed its 164 px column towards the plus | `overflow-wrap: break-word` on the title (breaks only a word that cannot fit) |
| 14 | 1920+ screens | Full-bleed photographs drawn 1.33–1.78× past their largest files at 2560 × 1440 | Capped at 1920 px and centred; Decision 7 |
| 15 | Landscape iPhones (notch, `viewport-fit=cover`) | Only bottom insets were handled: the gutters (20–35 px), the dock's 12 px sides and the lightbox's corner controls sat under a 47 px notch; the boilerplate's critical CSS instead padded the whole `body`, framing every forest band in ivory and doubling the footer's bottom inset | Decision 8 |
| 16 | Print | No print stylesheet: ivory type printed white on white, the ivory lockups vanished, unplayed reveals printed blank, the form and the map frame printed empty | Decision 9 |

### Decisions

1. **The rotation fix is a one-word change in the motion hook,** not CSS, because nothing else stops it: the revert happens inside GSAP for every scope (Defect 1). `ScrollMarquee` (used on no page) had the same key and got the same change. `src/motion/__tests__/useMotionScope.test.jsx` asserts the conditions never use the key `all` and keep an always-true query; it fails on the old hook.
2. **Target spacing, as checked.** "8 px between neighbouring targets" is applied literally to targets that are small across the gap; two targets that both measure ≥ 48 px across it (full-width rows such as the overlay's index, accordion headers and FAQ rows; large buttons) are accepted edge to edge, since their 44 px cores are then ≥ 8 px apart. Targets in different layers (the dock over the page) are not compared. Running-text links are exempt from the size, as WCAG allows.
3. **The 320 px tagline** uses a module rule below 360 px, not a token change: `min(var(--ia-fs-display-2xl), 12.8vw)`. Every other page's h1 already stays as designed at 320.
4. **Short landscape type** (`(max-height: 500px) and (orientation: landscape)`, the query prompts 13 and 14 already used): `type.css` caps display-2xl at 17svh, display-xl at 12.5svh and display-lg at 10.5svh, never below their floors (display-lg not below 40 px where its weight is 300). At 844 × 390: 66 / 49 / 41 px instead of 80 / 65 / 48. The contract values in `tokens.css` are untouched (the token test reads every `:root` there); the override is a `:root` block in `type.css`, which the leak test allows, so every component that computes with these variables (the Expertise process panel, the Studio sticky room) follows.
5. **Landscape tiles are capped, not re-cropped.** An `art` source for the wide crops would also have needed new `sizes` per grid; the cap keeps the existing files (drawn no wider than before) and the crop is a centred band of the 4:5 photograph.
6. **The dock hides under the lightbox** with `:global(body:has([data-ia-lightbox])) .dock` (visibility and opacity, no transform, so reduced motion too). The lightbox already traps focus; the dock's own JavaScript is untouched.
7. **Very wide screens (from 1920 px).** The Home hero, the case-study cover and the Next-project band are absolute photo layers inside full-bleed forest sections; from 1920 the layer stops at 1920 px (`left / right: max(0px, calc(50% - 960px))`, so a 1905 px page with a classic scrollbar is unchanged), the hero's at 1080 px tall and the cover's at 1120 px (their parallax layers then stay inside the 1080 / 1280 px files), centred at the top, and a forest gradient on its edges melts it into the section's ground, which carries on to the screen's edges. The Studio band is a Frame: it simply stops at 1920 px on ivory. Measured at 2560 × 1440, every one now draws exactly as on a 1920 screen: hero 1.17× (the parallax layer's 17 %), band 1.14×, cover 1.0×, next band 1.04× (as at 1920) — down from 1.56 / 1.52 / 1.33 / 1.39×. Graphite and Prayer Units covers stop at their 1440 px files (1.33×, the same as at 1920; owner: better originals). At exactly 1920 × 1080 nothing changes.
8. **Safe areas.** `document.css` sets `--ia-gutter: max(<the contract clamp>, env(safe-area-inset-left), env(safe-area-inset-right))` on the public root (without insets it is the contract value: 21.26 px at 390, 56.96 at 1440, unchanged); the dock and the overlay bar keep `max(12px, inset)` on both sides, the desktop dock `max(24px, bottom inset)` (an iPad's home indicator), the lightbox's corner controls and the sheet's right-hand panel clear the right inset. The public `body` drops the critical CSS's safe-area padding (`public/index.html`, both surfaces), so bands and photographs reach the screen's edges under a notch while text and controls stay clear of it; the admin keeps that rule. Verified with Chromium 158's `Emulation.setSafeAreaInsetsOverride` (47 / 47 / 21 px landscape, 34 px portrait home indicator): gutter 47 px, dock 47–797 and 21 px up in landscape, 34 px up in portrait; full-bleed sections run to the edges.
9. **Print** (`document.css` plus three module rules): black on white through the tone variables and a blanket `color: #000`; decorative gradients and shadows off; the dock, overlay, sheet, lightbox and curtain (`[data-shell-float]`), shutter covers, `main form` and `main iframe` hidden; GSAP's inline hidden states released with `!important`; screen-height minimums dropped; photographs in the flow at the content width (the three absolute photo layers become static in print); the logo prints black (`brightness(0)`, either ink); the page's URL prints at the top by showing `<head>`'s canonical `<link>` (`attr(href)`) — no new markup. On `/contact` the enquiry grid prints as blocks: Chromium moves a grid row it cannot split to the next page whole, which had left page 1 with the header alone.
10. **What stays as it is, on purpose.** The overlay's rows below the fold scroll inside the overlay above its bar (checked: the last link ends above the bar); the sheet's success state scrolls to its focused heading in landscape (the decorative drawing sits above); the hero's and cover's photographs keep their parallax overdraw (1.14–1.17×, prompt 16's "capped" cases).

### Deviations from the prompt

1. **JavaScript in the motion hook** (`useMotionScope.js`, `ScrollMarquee.jsx`): the prompt allows CSS and structural JSX only. Defect 1 cannot be fixed in CSS — it is GSAP reverting the scopes — and it is an orientation (WCAG 1.3.4) defect this prompt owns. One key renamed in each; behaviour is otherwise identical (the 1024 px breakpoint and the motion preference still rebuild the scope).
2. **The dock now also hides for the lightbox** (the prompt lists the keyboard, the overlay, the modal and the footer's contact block). CSS only, with one attribute added to `Lightbox.jsx`.
3. **The display scale differs from the contract in short landscape** (Decision 4) — the contract's width-driven clamps overshoot a 390 px-tall screen; the token values themselves are unchanged.
4. **The critical CSS's `body` safe-area padding is neutralised on the public surface** from `document.css` (Decision 8); `public/index.html` is not edited.
5. **Very wide screens show their full-bleed photographs vignetted** (Decision 7): the prompt asks that past their sharp limit they be "capped by their frame or backed by the section's tone"; the treatment is new.
6. **The QA probes beyond `public-check`** (overlay states, zoom / reflow / text spacing, rotation, safe areas, print, the admin regression pass) were driven with Playwright from the session scratchpad, as in prompts 01–16; they were not committed.
7. **`scripts/qa/README.md` was edited** (not in the file list) to document the new options and checks.

### Evidence

- **`npm ci`** (lockfile unchanged); **`npm test -- --watchAll=false`: 40 suites, 479 tests, all passing** (478 before; +1 the rotation test). **`npm run build`: "Compiled successfully.", no warnings.** Main JS 518,426 B / 167,650 B gzip — the same byte count as after prompt 16 (the JavaScript changes are a same-length key and one attribute in a lazy chunk); main CSS 69,646 B / 13,950 B gzip; 29 JS files, as before.
- **The device matrix** (`node scripts/qa/public-check.js --matrix full --concurrency 4`; 11 routes × 16 viewports + reduced motion at 390 × 844 and 1440 × 900 = 198 runs; production build on PHP):

  | Pass | Clean | What failed |
  |---|---|---|
  | 1 (before any fix) | 59 / 198 | every touch run (footer lists 0 px apart), tiles in Room Stories, Expertise index and jump links, Contact / 404 rows; the end-of-page dock check also misfired under concurrency (fixed in the script) |
  | 2 | 196 / 198 | WhatsApp / Call rows at 320 |
  | 3 | 194 / 198 | the 1920 caps under a classic scrollbar (−7.5 px; fixed with `max(0px, …)`) |
  | 4 | **198 / 198** | — |
  | **final build** | **198 / 198** | — (the confirming run on the committed build, after the invitation tile: 396 screenshots) |

  Pass 4 ran on the build that preceded one landscape-only change (the portfolio's invitation tile, Defect 9), which was then checked at 844 × 390, 640 × 360, 390 × 844 and 1440 × 900 on its own. Every run checks: no console error or failed request, no document overflow and no element past the viewport's sides (classic scrollbar on the desktops), zero serious or critical axe violations, no text under 12 px, no clipped label, every touch target ≥ 44 × 44 with ≥ 8 px to its neighbours, no text under the dock at the end of the page. 396 screenshots in `qa-artifacts/responsive/`.
- **Text spacing, every route × every viewport** (`--matrix full --text-spacing`): **198 / 198 clean** (before Defect 13's fix, 81 / 88 on the six-viewport run).
- **Keyboard and the dock** (`--focus`, every route at 320 × 568, 390 × 844, 844 × 390, 768 × 1024 and 1440 × 900, up to 150 Tab stops each): 74 / 77 clean; the three failures were Defect 10, and the case studies at 844 × 390 and 640 × 360 were clean after its fix (6 / 6). Tiles at 844 × 390 and 640 × 360 (Defect 9) clean.
- **Overlay states** (320 × 568, 360 × 640, 390 × 844, 844 × 390, 640 × 360, 768 × 1024, 1440 × 900; touch below 1024; API answers mocked in the page, nothing stored): the index overlay (controls in view, the last row ends above the bar, rotated with it open: still usable, or closed with the scroll unlocked when the rotation crosses 1024 px), the sheet empty, with errors (the first invalid field focused inside the sheet's visible body with its message in view; every field 16 px; `tel` + `numeric` for the phone), success, duplicate, failure (each: close in view, no overflow, targets ≥ 44, zero axe), rotated with it open; the lightbox with one and three photographs (every control and the caption in view; Next moves to 2 / 3; a touch swipe to 3 / 3). 86 / 89 at the first run, the three being the 360 × 640 phone link read mid-animation (44.00 px at rest) and the success state of Decision 10. Again with notch insets (47 / 47 / 0 / 21) at 844 × 390: every control clear of the insets.
- **Touch** (coarse pointer, no hover): the only `:hover` rules outside a `(hover: hover)` query are two resets; the JavaScript hover handlers are the fine-pointer magnet, route warming and Home's optional service preview (gated on `(min-width: 1024px) and (hover: hover) and (pointer: fine)`, so absent at 1024 × 768 touch). Swipe rows (Home's selected work, the Interior Design process) and the lightbox scroll inside themselves with the next item peeking, and keep their buttons.
- **Zoom, reflow, text spacing, orientation** — Home, Expertise, a case study (Living Room with Arched Niches) and Contact:

  | Check | Home | Expertise | Case study | Contact |
  |---|---|---|---|---|
  | Reflow, 320 × 256 (1280 × 1024 at 400 %), fine pointer | no overflow; the dock (Menu, a two-line CTA, WhatsApp) works; the sheet opens with its close in view and its body scrolls | the same | the same | the same; the quick buttons stacked after Defect 12; "Write to us" scrolls to the form |
  | 200 % zoom, 1280 × 800 (640 × 400 CSS) | no overlap or cut-off; compact dock; sheet usable | the same | the same | the same |
  | Text spacing (1.4.12) at 390 and 1440 | nothing clipped in buttons, chips, tiles, the dock | the same after Defect 13 (accordion titles break an over-long word at 320) | the same | the same |
  | Orientation | rotates both ways with nothing re-hidden (Defect 1); the overlay, sheet and lightbox stay usable rotated | the same | the same | the same |

- **Very wide:** the drawn-size measurements in Decision 7; at 1920 × 1080 and 2560 × 1440 the content stays within 1680 px, the dock centred at ≤ 960 px (892 px at 1440), the sheet 560 px.
- **Safe areas:** Decision 8.
- **Print** (Chromium PDF, A4, no background graphics): `/contact` page 1 holds the URL, the black lockup, the header, the call / WhatsApp buttons and the studio details — address "Boring Road, Patna, Bihar, India", hours and "+91 72928 31128" — all legible; pages 2–4 the next steps, Find us and the footer. The case study (Living Room with Arched Niches, 7 pages) prints the cover photograph at the content width, the title, facts, gallery, details, enquiry line, next project and footer, black on white with black logos; the footer's copyright line stays with its groups (it had printed alone on a last page). Printed again on the final build.
- **`node scripts/qa/public-check.js`** (the seven reference widths, the default run, final build): **90 / 90 clean** (10 routes × 7 widths + reduced motion at 390 and 1440).
- **`node scripts/qa/lead-flow.js`: 37/37 at 390 and 37/37 at 1440.**
- **Admin parity** (`parity.js --suite admin`, `199b761` on 8081 against this branch): calibration (`199b761` against itself) **34/34 identical**; comparison **34/34 identical, 0 pixels and 0 digest differences, in two of three runs**. The other run's one difference was `dashboard-768`, where this branch's capture rendered before the three seeded leads had synced (0 everywhere, "No enquiries yet") — the pre-existing dashboard race of prompt 03, open item 1, in admin code this prompt cannot touch (the same as prompt 16's third run).
- **Regression pass** (production build on PHP, Playwright): the public routes are the matrix above (every route at 390 and 1440 among the 16 viewports: one `h1`, landmarks, no overflow, no console error); the sheet from the dock, the 404's "Start a project" and Home's hero (`lead-flow` and the overlay probe); real enquiries through the sheet and `/contact`, success and duplicate (`lead-flow`). **Admin, 29 / 29, twice**, with 11 leads seeded through the API: `/admin` → login; login; the dashboard's counts, recent table and 14-day trend; search (one row); each filter (Status, Interested In — only matches — Source, Date Range) and Clear All; sorting by Name both ways; pagination; inline status (stored `contacted`); select all → "Delete Selected" → Cancel (all kept); CSV export (contains the leads) and import ("Imported 0 leads (n duplicates skipped)"); row delete (Cancel keeps, Delete removes); the detail page (name, mobile, email, interested-in, message, source, page URL), a note and a status change (both stored), the not-found state; the Guidelines gate and its four tabs; logout. No page errors. The dashboard race (prompt 03, open item 1) showed once in three runs (0 everywhere, an empty recent table) and not in the two final runs.
- Every test lead and the parity seeds were deleted: both stores ended empty; `public/api/data/` was never created.

### Earlier open items addressed to prompt 17

| From | Item | Outcome |
|---|---|---|
| 01 #2 | `.ia-bleed` / 100vw with a classic scrollbar | The matrix runs desktops with a 15 px classic scrollbar and checks element extents: nothing passes the viewport. The 100vw scrims are pseudo-elements clipped by their bands, covering the full width |
| 03 #6 | An element-extent check in `public-check` | Added |
| 04 #6 / 05 #4 | Safe areas on a real iPhone; the dock at 320 | Emulated with CDP (Decision 8); a real device is still worth a look. The dock's CTA wraps to two lines at 320, inside the bar, by design |
| 05 #4 / 13 #4 | The `visualViewport` keyboard lift on iOS / Android; a hardware keyboard | Not emulable headless: the sheet's own scroll, field focus and errors in view, 16 px fields and the right keyboards were checked; real devices remain open |
| 06 #4 | Home h1 three lines at 320 | Fixed (Defect 7) |
| 07 #4 | Swipe momentum on real devices; the ledger preview on an iPad with a trackpad | Swipes checked with touch events; momentum is the browser's own `scroll-snap`. An iPad with a trackpad reports a fine pointer and shows the preview from 1024 px — intended (it is an enhancement; the rows are links) |
| 08 #3 / 09 #4 / 11 #2 / 13 #4 | Sticky columns and panels with real toolbars (`svh`) | Every full-height and sticky measure uses `svh` (only the index overlay uses `dvh`, for a fixed layer that locks the scroll); the 16 viewports include 360 × 640 and 640 × 360. Real toolbars remain a device check |
| 08 #3 / 09 #4 | The experience table, chips and ledger at 200 % zoom and with text spacing | Clean (zoom table above; Defect 13) |
| 10 #2 / 11 #2 | The tile in landscape | Fixed (Defect 9) |
| 12 #3 / #6 | Lightbox caption on a landscape phone; the dock under the lightbox | Fixed (Defect 11) |
| 13 #4 | Contact h1 at 844 × 390 | 49 px now; the whole first screen shows the headline and lede (Decision 4) |
| 14 #5 | The honeypot's browser border | Invisible inside its 1 px clip; left as it is |
| 16 #3 | The hero intro on short landscape; the press scale on full-width rows | The first screens at 844 × 390 and 640 × 360 show the headline and the dock's action; the press is 0.98 over 150 ms and only while pressed |

### Open items

1. **Real devices** (not available in this session): the on-screen keyboard with the sheet and on `/contact` on iOS Safari and Android Chrome (the `visualViewport` lift), the browsers' own bottom bars and `svh`, swipe momentum, a hardware keyboard on a phone, and a notched iPhone in landscape (safe areas were emulated).
2. **Owner:** better originals of ph03 and ph09 would lift the two 1440 px case-study covers on 1920+ screens (1.33×), and the parallax overdraw (1.14–1.17×) elsewhere.
3. **Prompt 18:** the printed URL comes from the canonical `<link>`: the 404 (no canonical) prints none, and `/portfolio?category=…` prints `/portfolio`. Once the domain is known (D-05) the canonical is the public address.
4. **Prompt 18:** the room stories' stacked alt texts (prompt 16 open item 4) and a real screen-reader pass remain.
5. **The admin dashboard race** (prompt 03, open item 1) is unchanged, in admin code no prompt may touch; it belongs on prompt 20's report.
6. No VoiceOver or NVDA in this session: the accessibility tree and axe were checked instead. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-30 — Prompt 18: Accessibility, performance and SEO

**Branch:** `claude/zealous-feynman-40rzjj`, from `794f8a9` (prompt 17 merged). **Admin freeze commit:** `199b761c5ac3c2873250af5bb76d58dbdeb64919` (prompt 15's record), built in the worktree `../inarch-freeze` (its `node_modules` hard-linked from this checkout; the lockfile has no diff) and served on port 8081 for the admin parity proof; removed afterwards. **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`.

**Starting state, confirmed:**
- Prompts 01–17 are done, as their entries record; nothing was unfinished, so nothing had to be stopped for. The admin freeze commit is recorded (prompt 15) and the surface split was kept (prompt 14).
- Owner decisions read from `00_INDEX.md` §12. D-05 (the domain) is still open, so the static files carry the placeholder origin `https://SITE-URL-NOT-SET.invalid` and the run-time layer keeps the serving origin — **a go-live blocker** (below). D-03 (no email), D-04 (Boring Road, Patna, Bihar, India; no PIN code), D-12 (no social profiles) and D-14 ("From 10:00 AM" only) decide what the structured data may say. Nothing in `src/data/` disagreed with the index; the one data change is an additive `studio.address.countryCode: 'IN'` for schema.org.
- The open items earlier prompts left for this one were collected first; the table at the end of this entry answers each.

### Files

**Created**

| Area | Files |
|---|---|
| QA | `scripts/qa/perf-check.js` (`npm run qa:perf`) |
| Domain | `scripts/set-site-url.js` (`npm run set-site-url -- https://<domain>`) |
| Tests | `src/surfaces/__tests__/sitemap.test.js`, `staticSeo.test.js`, `setSiteUrl.test.js` |

**Changed**

- **SEO:** `src/config/seo.js` (titles, descriptions, the `ProfessionalService`, `@id`s, share-image size and alt, `trimDescription`'s 140-character floor), `src/utils/seo.js` (the generators, `pageUrl`, og:image width / height / alt, twitter:image:alt), `src/components/common/SEO/SEOHead.jsx` (passes `imageMeta`), `src/data/siteConfig.js` (`studio.address.countryCode`, additive), `public/index.html` (`lang="en-IN"`, the static fallback, the font preloads), `public/sitemap.xml`, `public/robots.txt`, `public/manifest.json` (`lang`).
- **Accessibility:** `src/pages/Project/sections/NextProject.jsx`, `src/components/common/LeadModal/LeadModal.jsx`, `src/components/shell/Footer/Footer.jsx`, `src/components/shell/ErrorBoundary.jsx`, `src/components/ui/Field/Field.jsx`, `src/pages/Interiors/sections/RoomStories.jsx`.
- **Performance:** `src/index.js` (the first render as a transition), `src/motion/useMotionScope.js` (read before writing), `src/components/ui/Picture/Picture.jsx` (`elementtiming`), `public/.htaccess` (the one `^fonts/` line).
- **Other:** `package.json` (two scripts), `scripts/qa/README.md` (the perf-check section), `CHANGELOG.md`.
- **Tests updated** (they asserted the old values): `src/utils/__tests__/seo.test.js`, `src/components/shell/__tests__/seoRoutes.test.js`, `Footer.test.jsx`, `statesShell.test.jsx`, `src/pages/Contact/__tests__/ContactPage.test.jsx`, `src/pages/Studio/__tests__/StudioPage.test.jsx`, `src/pages/Project/__tests__/ProjectPage.test.jsx`.

**Deleted:** the export `nextLabel` (`NextProject.jsx`), which nothing used once the band is named by its text. **No dependency removed:** a search of `src/` (admin included) finds every runtime package imported — `@emotion/react` and `@emotion/styled` only as `@mui/material`'s required peers, which the prompt keeps with the admin; `lottie-web` by `LottieIcon`'s dynamic import; `web-vitals` by `reportWebVitals`.

**Not edited:** anything under `src/admin/`, the admin-frozen files, `public/api/**`, `.env`, `.env.example`, any copy (other than metadata and accessible names), any route, the lead contract or the lead form's logic.

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing; the same paths plus `src/surfaces/AdminSurface.jsx` and `src/data/expertiseData.js` against `199b761` print nothing. The admin-bound values (`brandName`, `legalName`, `logo`, `LOGO_SIZE`, `expertiseTitles`, `seoConfig.pages.admin`, `getConfig()`) are unchanged. **`git diff cc2fc52… -- public/.htaccess` is exactly one added line**, `RewriteRule ^fonts/ - [E=LONG_CACHE:1]`, directly after the `^images/` rule; `^api/` still precedes the SPA fallback.

### Decisions

1. **The first render is a React transition** (`React.startTransition(() => root.render(…))` in `src/index.js`). React then renders the tree in ~5 ms slices and yields between them, instead of one main-thread task of 400–900 ms on a 4×-throttled phone; the commit, and everything it shows, is the same. Measured back to back, 5 cold loads each, the same build with and without it (Fast 4G, 4× CPU, 390 × 844): Home LCP 2,548 → 2,080 ms and TBT 927 → 599 ms; `/about` TBT 650 → 536; `/contact` 549 → 312; `/portfolio` 431 → 260. It applies to the admin's first render too; the admin parity proof below is identical, and the pre-existing dashboard race (prompt 03, open item 1) occurs at the same rate on the freeze build (4 of 8 logins showed the seeded leads) and on this branch (5 of 8).
2. **Read before writing in the motion hook.** A trace showed the first commit forcing ~35 layouts and ~150 style recalculations on Home: the first time GSAP moves an element it parses its computed transform, a read that needs layout, and each element's read came right after the previous element's write. `useMotionScope` now parses every element it will transform in one pass before the scope writes anything (`gsap.getProperty(el, 'x')`, which fills GSAP's own cache — GSAP checks `"x" in cache` and never re-parses), and the new lines of a split headline likewise before their tween. Only reads; nothing on screen changes. Measured: the per-element forced layouts and recalcs are gone (about 60 fewer on Home); 5-run TBT `/about` 562 → 427 ms, `/interior-design` 869 → 725, Home 599 → 578, `/contact` within noise. GSAP's other forced layouts (SplitText measuring lines; each ScrollTrigger refreshing itself as it is created) are inside GSAP, which has no public way to batch them.
3. **Fonts: two preloaded where it costs nothing, three where it prevents a shift.** Every route preloads Manrope and Fraunces roman (90.3 KB) from the surface script. The italic face was preloaded on four routes; without it the late swap re-wraps the italic accent wherever the metric-matched fallback cannot apply — it uses `local("Georgia")`, absent on Android and Linux (and in this container) — measured CLS 0.051 on Home (the hero headline) and 0.089 on the walnut case study (the title), but 0.000 on `/interior-design` and `/portfolio`. The italic preload is therefore removed from those two and kept on Home and the case studies: CLS stays within budget everywhere, and the "two preloaded, ≤ 95 KB" budget is missed there by one file (170 KB). See "Budgets not met".
4. **The lead sheet's refresh on lock stays.** Opening the sheet costs one `ScrollTrigger.refresh()` before its first frame (`useScrollLock` → `scheduleRefresh`), which is most of the 150–210 ms the interaction takes. It is what keeps scrubbed animations behind the translucent sheet from jumping when the body is fixed, so it was not deferred.
5. **Titles and descriptions.** Titles are the prompt's table verbatim: About and Contact already name the studio and carry no suffix; Expertise, Interior Design and Portfolio end " — IN-ARCH"; case studies "{title} — Interior project by IN-ARCH, Patna" (66–76 characters: the prescribed pattern cannot be ≤ 60 with these titles); Home the PDF's title (67). The 404 and the admin are unchanged ("Page Not Found | IN-ARCH", "Admin Panel — IN-ARCH"). Descriptions are 144–158 characters, written from each page's own copy; Home keeps the PDF's 198-character description, as the table asks. A case study's description is its summary cut to ≤ 155 characters, whole sentences only when they reach 140 (`DESCRIPTION_MIN`), else words with an ellipsis — every one is 149–155.
6. **Structured data, one graph per page.** `schema-organization` is a `ProfessionalService` (`@id` `…/#organization`) with name, legalName, url, logo, image (the share card), description (the footer line), slogan (the tagline Home shows), telephone `+91-72928-31128`, a `PostalAddress` of Boring Road / Patna / Bihar / IN (a postal code only once `studio` holds one), areaServed "Patna, Bihar", founder `Person` "Mohammad Hassanuddin", "Principal Architect" (the "Ar." title dropped from the name), knowsAbout the seven services, and `sameAs` only for profiles `studio.social` holds (none). `WebSite` (`…/#website`), `WebPage` (`<page>#webpage`, part of the site, pointing to its breadcrumb), `BreadcrumbList` (`<page>#breadcrumb`), the `Service` list and the `CreativeWork` (`<page>#project`, `mainEntityOfPage` the page) refer to the studio by `@id`. The `contactPoint` the organisation used to carry is replaced by the plain `telephone` the prompt names. Never: `aggregateRating`, `review`, `openingHoursSpecification`, `geo`, `priceRange`, an award or an email — a test asserts their absence.
7. **The share image's own size.** `og:image:width` / `height` / `alt` (and `twitter:image:alt`) are now set per route: a case study shares its 1080 × 720 cover with the cover's alt text, every other page the 1200 × 630 card. Before, the static 1200 × 630 stayed on a case study.
8. **The static fallback is generated, not hand-written.** The five JSON-LD blocks in `index.html` were produced by the run-time generators for `/` (a throwaway Jest file, deleted) with the placeholder origin; `staticSeo.test.js` compares every static tag and block with the run-time output (origin swapped), checks there is exactly one of each, and that `SEOHead` over the static head still leaves one of each. Comments in the static files describe the placeholder without spelling it, so `set-site-url.js` never rewrites explanatory text.
9. **`set-site-url.js`** reads the previous origin from `studio.siteUrl` and replaces it and the placeholder wherever a whole origin appears (followed by a path, quote, `<` or line end), sets `siteUrl` in `siteConfig.js`, then re-reads all four files and fails if either old origin remains. It refuses anything but `https://` with a full domain name and no path, query, fragment, credentials or port, and reserved names (`.invalid`, `.test`, `.example`, `localhost`, IP addresses). `--dry-run` reports only; `--root` points it at a copy (the test runs it for real against a temporary copy).
10. **Accessibility fixes, each a semantic change with no visual one:**
    - "Next project" (every case study) had `aria-label="Next project: {title}"`, which did not contain the visible label as shown (axe `label-content-name-mismatch`, serious; WCAG 2.5.3). It is now named by its own text, "Next project {title}".
    - The lead sheet's header was a `<header>`, i.e. a second `banner` landmark beside the masthead's; it is a `<div>`.
    - The footer's four groups were `<section aria-labelledby>`, i.e. four `region` landmarks inside `contentinfo`, one of them named "Services" like the Expertise page's own Services region (axe `landmark-unique`). They are `role="group"` with the same heading; the box is the same.
    - The error state's heading is the page's `h1` (it was an `h2` with no `h1` on the page, as the failed route's own never rendered).
    - Field errors are `role="alert"` (hidden while valid), so an error that appears on blur or submit is announced; required controls also get the native `required` (both forms built on `Field` set `noValidate`, so no browser bubble), which Chromium needs to expose a `<select>`'s required state.
    - The Room Stories panel's two faded layers are `aria-hidden`: only the photograph on show is announced (prompt 16, open item 4).
    - `<html lang="en-IN">` (and the manifest's `lang`).
11. **Kept as they are, on purpose:** the Expertise ledger's header names include the tagline ("01 Architectural Design & Consultancy Concept, planning and technical design, considered together.") — it is visible text inside the control, so 2.5.3 holds, and it tells a listener what opens (prompt 09, open item 5). The primary button's focus ring is measured against its surround (terracotta-700 on ivory 5.77:1, on sand 5.17:1, terracotta-300 on forest 7.74:1); a 3 px gap separates it from the button's own fill, so ring and fill never touch (prompt 03, open item 3).

### Deviations from the prompt

1. **Budgets not met** — stated, not hidden:

   | Budget | Measured (medians, 3 cold loads) | By how much | Why |
   |---|---|---|---|
   | TBT ≤ 200 ms | 248–933 ms (Home 664; case studies 248–413) | 2–4.5× | Two tasks remain on every route: evaluating the 520 KB main bundle (~250 ms at 4× CPU, of which ~90 ms is compile and ~20 ms SplitText's `Intl.Segmenter` set-up) and the commit with the motion set-up (~400 ms on Home: the first full style recalc and layout of ~1,400 elements, SplitText measuring each headline's lines, each ScrollTrigger refreshing itself as it is created). Run-to-run variance on this shared container is ±150 ms on the same build. |
   | Main JS ≤ 120 KB gzip | 168,279 B (164.3 KiB) | +44 KiB | React DOM ~41 KB, GSAP ~47 KB (core, CSSPlugin, ScrollTrigger, Observer and SplitText — all needed by Home's first screen), the router ~15 KB, the image manifest and content ~20 KB. Home is eager because its hero is the LCP; a lazy Home would move the same bytes behind a second round trip on `/` and save the other routes only Home's own ~6 KB. |
   | ≤ 2 preloaded fonts, ≤ 95 KB | 3 files, 170 KB on Home and the case studies | +1 file | Decision 3: without the italic preload CLS is 0.051 / 0.089. |
   | INP ≤ 200 ms | lead sheet from the dock 152–208 ms; `/expertise` 208 | one 8 ms Event Timing step | Decision 4. |
   | First-screen image ≤ 140 KB | the black kitchen's 4:5 cover at 1440 px, 173.2 KB AVIF (every other first-screen image ≤ 100.5 KB) | +33 KB | On any phone at ≥ 1.84× the cover's `sizes` (70vh) asks for the 1440 file; the photograph's veined stone is busy for AVIF. A lighter re-encode is the image pipeline's work (prompt 02), not this prompt's. |

2. **`perf-check.js` puts a gzip front before the PHP server by default.** PHP's built-in server sends files uncompressed; the Apache host gzips text (`.htaccess`, mod_deflate). The front forwards every request unchanged and gzips text responses the way mod_deflate would, so the timings match production; `--no-gzip` measures PHP directly. The byte budgets are gzip sizes of the served files in either mode.
3. **"Fast 4G"** is Chrome DevTools' preset: 165 ms round trip (60 ms × 2.75), 8.1 Mbit/s down and 1.35 Mbit/s up (9 / 1.5 × 0.9). The measuring phone is 390 × 844 at DPR 3 with touch.
4. **Lighthouse** is not installed in this session (it is optional and not a project dependency); `perf-check --lighthouse` reports that and skips it.
5. **The italic preload stays on two route groups** (Decision 3), against the font budget.
6. **Three small kit components are duplicated across public route chunks** (Accordion in Expertise and Interior Design, Chip in Expertise and Portfolio, Text in four): CRA's fixed `splitChunks` minimum size keeps modules this small in each async chunk that uses them, and hoisting them would grow the over-budget main bundle. No other module is duplicated on the public side. The lazy `lottie-web` chunk (47 KB gzip) is not a route chunk: `LottieIcon` loads it only when an animated icon comes into view.
7. **The audits, probes and the admin walk were driven with Playwright** from the session scratchpad, as in prompts 01–17; only `perf-check.js` is committed.
8. **`scripts/qa/README.md`, `public/manifest.json`** (its `lang`) and **`CHANGELOG.md`** were edited beyond the file list; seven test files were updated because they asserted the old titles, descriptions, landmark roles or names.

### Evidence

- **`npm ci`** (lockfile unchanged); **`npm test -- --watchAll=false`: 43 suites, 510 tests, all passing** (479 before; +31: the sitemap against the route table and the projects, the static fallback against the run-time output and the structured data's facts and absences, `set-site-url.js` run for real, the metadata lengths, the share image's size, the description floor); **`npm run build`: "Compiled successfully.", no warnings.**
- **Bundle** (`gzip -c`; 29 JS files, as before):

  | File | Raw | Gzip | Loaded by |
  |---|---|---|---|
  | `main.*.js` | 520,405 B | 168,279 B | every route |
  | `main.*.css` | 69,646 B | 13,950 B | every route |
  | `729` (+ CSS 4,193) | 25,974 B | 8,713 B | `/interior-design` |
  | `22` | 24,552 B | 9,336 B | `/portfolio` (GSAP Flip) |
  | `194` (+ CSS 3,994) | 21,996 B | 7,602 B | `/expertise` |
  | `663` (+ CSS 3,857) | 20,257 B | 7,370 B | `/portfolio/:slug` |
  | `832` (+ CSS 2,076) | 13,663 B | 5,428 B | `/portfolio` |
  | `826` (+ CSS 2,967) | 15,073 B | 4,588 B | `/about` |
  | `883` (+ CSS 1,770) | 8,050 B | 3,054 B | `/contact` |
  | `488` | 7,357 B | 2,708 B | every route (web-vitals, after load) |
  | `999` (+ CSS 722) | 2,910 B | 1,358 B | the 404 |
  | `485` | 169,288 B | 46,994 B | `LottieIcon`, on demand |

  Every chunk a public route requests contains no `@mui`, `@emotion`, `sweetalert2`, `src/admin` or `src/lab` module (checked through the source maps); MUI, Emotion and the admin live only in the admin's chunks.
- **`perf-check.js`** (final build, 3 cold loads per route, medians; Fast 4G, 4× CPU, 390 × 844 @3×, gzip front):

  | Route | LCP | LCP element | Photo (Element Timing) | CLS | TBT | Main / largest chunk / CSS (KB gzip) | Fonts / preloaded | First-screen image | 3rd party |
  |---|---|---|---|---|---|---|---|---|---|
  | `/` | 2,116 | the hero lede (text) | 1,860 | 0.000 | 664 | 165.0 / 2.6 / 13.6 | 3 · 170 KB / 3 · 170 KB | 100.5 KB | 0 |
  | `/about` | 2,152 | the band photograph | 2,152 | 0.000 | 568 | 165.0 / 4.5 / 16.4 | 3 · 170 / 2 · 90.3 | 52.7 | 0 |
  | `/expertise` | 2,136 | the lede (text) | – | 0.002 | 549 | 165.0 / 7.4 / 17.5 | 3 · 170 / 2 · 90.3 | 23.7 | 0 |
  | `/interior-design` | 2,068 | the hero photograph | 2,068 | 0.000 | 933 | 165.0 / 8.5 / 17.6 | 3 · 170 / 2 · 90.3 | 46.6 | 0 |
  | `/portfolio` | 1,896 | the first tile's photograph | 1,896 | 0.000 | 515 | 165.0 / 9.1 / 15.6 | 3 · 170 / 2 · 90.3 | 62.8 | 0 |
  | `/portfolio/walnut-and-marble-living-hall` | 1,860 | the cover photograph | 1,860 | 0.000 | 413 | 165.0 / 7.2 / 17.3 | 3 · 170 / 3 · 170 | 100.5 | 0 |
  | `/contact` | 2,148 | the lede (text) | – | 0.000 | 500 | 165.0 / 3.0 / 15.3 | 3 · 170 / 2 · 90.3 | 23.7 | 0 |

  Interactions (INP, ms): overlay 120 / 136 / 120 / 168 / 128 / 128 / 168; lead sheet 168 / 152 / 208 / 176 / 184 / 176 / – (the dock on `/contact` scrolls to the form); accordion 80 (`/expertise`), 88 (`/interior-design`); filter 48. On Home the LCP is the lede because Chrome leaves out an image that fills the viewport; the photograph itself paints at 1,860 ms. The other six case studies (3 loads each, no interactions, final build): LCP 1,540–1,692 ms (the cover), CLS 0.000, TBT 248–313 ms, first-screen image 50.7–94.5 KB except the black kitchen's 173.2 KB. **Before this prompt** (one load per route, same conditions): Home LCP 2,804 / TBT 1,143, `/about` 2,008 / 578, `/expertise` 2,088 / 675, `/interior-design` 2,000 / 709, `/portfolio` 1,664 / 406, the case study 1,768 / 505, `/contact` 2,008 / 450 — and the lead sheet 208–224 ms on three routes; the 5-run comparisons in Decisions 1 and 2 are the controlled ones.
- **Caching:** the PHP dev server ignores `.htaccess`; confirm on the Apache host after deployment that `/static/**`, `/images/**` and `/fonts/**` answer `Cache-Control: public, max-age=31536000, immutable` and `index.html` answers `no-cache, must-revalidate`.

#### Accessibility

- **axe-core 4.14** (tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, **every impact**; best-practice rules run alongside for information), production build, at 390 × 844 (touch) and 1440 × 900, each page scrolled through so every reveal has played: `/`, `/about`, `/expertise`, `/interior-design`, `/portfolio`, `/portfolio?category=modular-kitchens` (filtered), `/portfolio?category=residential-architecture` (empty), three case studies (one, three photographs; the walnut), `/contact`, a nonsense URL, an unknown slug; and the states — the index overlay open, the lead sheet idle / invalid / success / duplicate / failure (API answers mocked, nothing stored), an accordion open on `/expertise` and `/interior-design`, the lightbox open, the error state (`/about` with its route chunks aborted). **First pass: 8 of 45 audits with AA violations** — `label-content-name-mismatch` on every case study's "Next project" band (serious), and one `color-contrast` on `/expertise` that was a process numeral caught mid-fade (`#965639`, terracotta-700 at ~93 % opacity on sand; settled it is 5.17:1); best-practice: a second `banner` in the sheet, two "Services" regions, no `h1` in the error state. **After the fixes: 0 AA violations of any impact and 0 best-practice findings** in every re-audited route and state, the settled `/expertise` FAQ included.
- **Keyboard, by script and by reading the stops** (50 / 50 checks, 390 and 1440): on all eight route types the skip link is the first stop and Enter moves focus to `<main>`; one `h1`, the first heading, no skipped level; one `banner`, one `main`, one `contentinfo`, navs "Primary", "Footer", "Site index" (plus "On this page" and "Services index" on Expertise); `aria-current="page"` on the dock's (and the overlay's) link for the page. A dock link at 1440 moves focus to `<main>` and the live region announces the new title. The overlay opens with focus on "01 Home", keeps 25 Tabs inside, and Escape returns focus to Menu (`aria-expanded` false). The sheet keeps 30 Tabs inside; Escape returns focus to "Start a project"; an empty submit focuses "Your name", `aria-invalid`, described by "Please enter your name", `required`; a typed name survives closing and reopening (3.3.7); autocomplete `name`, `tel-national`, `email`. The ledger: Enter and Space toggle `aria-expanded`, ArrowDown moves to the next header. A portfolio chip: Enter presses it (`aria-pressed`), the URL gets `?category=interior-design`, the status says "Showing 4 projects in Interior Design". The lightbox: Enter opens it, → steps "1 / 3" → "2 / 3", 10 Tabs stay inside, Escape returns focus to the photograph. The map facade: Enter shows the map (titled "Map showing IN-ARCH on Boring Road, Patna") and focus follows to it. The Interior Design stepper: a group named "Process steps — use the arrow keys to move one step", "Previous step" / "Next step", and a polite counter "Step 2 of 7" after Next.
- **`public-check --matrix full`** (11 routes × 16 viewports + reduced motion = 198 runs, production build on PHP): **198 / 198 clean** — no console error or failed request, no overflow or element past the viewport's sides, zero serious or critical axe violations, no text under 12 px, no clipped label, every touch target ≥ 44 × 44 with ≥ 8 px to its neighbours, no text under the dock at the end of the page.
- **Screen reader:** no VoiceOver or NVDA in this session; the accessibility tree (Playwright `ariaSnapshot`) was read instead. Home: regions named by their headings ("Designing spaces. Shaping experiences." with the `h1`, "Spaces we have designed.", "From concept to completion.", …), every photograph with its manifest alt, the work tiles as links "02 Interior Design Living Room with Arched Niches" with an `h3`, "Previous project" disabled at the start. The sheet: dialog "Tell us about your space."; textboxes "Your name required", "Phone (+91) required", combobox "What do you need? required" with its eight options, "Tell us about your project optional"; errors read as descriptions and, now, announced as alerts. The Expertise ledger: region "Services", seven `h3` buttons with number, title and tagline. The portfolio filter: group "Filter projects by category" with toggle buttons "All 7", "Interior Design 4" [pressed], "Modular Kitchens 3", and the status "Showing 4 projects in Interior Design". The lightbox: dialog "Made-to-Measure Prayer Units: photographs", "Close photographs", a group "Photographs — use the arrow keys to move" holding the figure with its alt, "Previous photograph", "Photograph 2 of 3", "Next photograph".
- **Text on photographs, at the worst pixel** (the text hidden, every pixel under each glyph box sampled; reduced motion; 390 × 844, 768 × 1024, 1440 × 900, 1920 × 1080, 844 × 390; 336 measurements):

  | Placement | Text | Lowest ratio (where) | Needs |
  |---|---|---|---|
  | Home hero | eyebrow, lede, facts, labels (12–19 px, ivory / mist) | 6.17:1 ("Ar. Mohammad Hassanuddin", 1440) | 4.5 |
  | Home hero | "Shaping experiences." (terracotta-300, 47–136 px) | 4.27:1 (390) | 3 |
  | Home hero | "Designing spaces." (ivory) | 7.45:1 (1920) | 3 |
  | Case-study covers (7) | the project number and category (12 px) | 4.77:1 (walnut, "01", 390) | 4.5 |
  | Case-study covers (7) | title and its accent (33–96 px) | 5.17:1 (graphite accent, 844 × 390) | 3 |
  | "Next project" bands (7) | "Next project" (12 px) | 6.26:1 | 4.5 |
  | "Next project" bands (7) | title and its accent (33–67 px) | 4.63:1 (844 × 390) | 3 |

  One sample read 1:1 — the Home lede at 844 × 390, whose second line sits behind the floating dock's ivory button on that first screen; measured with the dock hidden it is 9.3:1.
- **Reduced motion:** the matrix's reduced-motion runs (390 × 844, 1440 × 900, every route) are clean; the contrast table above was taken with reduced motion, every element visible and still.

#### SEO

- **Every route, after a direct load and after client-side navigation** (dock and in-page links, and a history push into the 404 and back; 22 captures, 0 problems):

  | Route | Title | Description | Canonical | Robots | Schema ids |
  |---|---|---|---|---|---|
  | `/` | In-Arch Architects & Interior Designer \| Architects in Patna, Bihar | 198 (PDF) | `/` | index, follow | organization, website, webpage, breadcrumb, services |
  | `/about` | About In-Arch Architects, Patna | 156 | `/about` | index, follow | organization, website, webpage, breadcrumb |
  | `/expertise` | Architectural Design Services in Patna — IN-ARCH | 158 | `/expertise` | index, follow | … + services, faq |
  | `/interior-design` | Interior Designers in Patna, Bihar — IN-ARCH | 154 | `/interior-design` | index, follow | … + faq (five) |
  | `/portfolio` and `?category=…` | Architecture & Interior Design Portfolio — IN-ARCH | 144 | `/portfolio` (both) | index, follow | organization, website, webpage, breadcrumb |
  | `/portfolio/<slug>` (7) | {title} — Interior project by IN-ARCH, Patna | 149–155 | `/portfolio/<slug>` | index, follow | … + project; breadcrumb of three; og:image the cover, 1080 × 720 |
  | `/contact` | Contact In-Arch Architects, Patna | 154 | `/contact` | index, follow | organization, website, webpage, breadcrumb |
  | 404, unknown slug | Page Not Found \| IN-ARCH | — | none | noindex, nofollow | none |
  | `/admin/*` | Admin Panel — IN-ARCH | — | none | noindex, nofollow | none |

  On every indexable route `og:url` and `twitter:url` equal the canonical; `og:image` is absolute; each JSON-LD block parses and carries its type's required properties (checked per type) and none of the forbidden ones. `/industries` lands on `/portfolio` with its values.
- **Static fallback:** `staticSeo.test.js` passes — `index.html` holds exactly the run-time `/` values (title, description, keywords, robots, canonical, Open Graph and Twitter, the five blocks) with the placeholder origin, one of each, under the ids SEOHead rewrites. View-source of `/` on the PHP-served build shows them.
- **Sitemap and robots:** `sitemap.test.js` passes (the 13 URLs derived from the route table and `projects.js`; no `/industries`, `/admin`, `/api`); `/robots.txt` answers `text/plain; charset=UTF-8` and `/sitemap.xml` `application/xml` from the PHP-served build; `/manifest.json` `application/json`; `/api/leads.php?action=health` `application/json`.
- **`set-site-url.js`:** `setSiteUrl.test.js` runs it for real against a copy of the four files (placeholder → a domain → another domain, idempotent; a refused value changes nothing; `--dry-run` changes nothing).
- **No URL contains `dulceyleadservices`** in `src/` (outside the admin), `public/`, `scripts/` or any public chunk; the only occurrences are the admin's frozen Guidelines text (D-20) and its admin-only chunk.

#### Regression pass

- **`node scripts/qa/lead-flow.js`: 37/37 at 390 and 37/37 at 1440** — real enquiries through the sheet and `/contact`, the 21 frozen keys, success, the duplicate path with the same mobile, a forced failure and "Try again"; test leads deleted.
- **Admin, 26 / 26** (production build on PHP, 11 leads seeded through the API, credentials read from `.env` and never printed): `/admin` → login; the title "Admin Panel — IN-ARCH", `noindex, nofollow`, no public schema and no canonical; login; the dashboard heading and the newest seed in the recent table; 29 Iconify icons; search by mobile (one row); Interested In "Interior Design" (3 rows), Source "home-hero" (3), the Status and Date Range options, Clear All; sorting by Name both ways; pagination (1–10 → 11–11 of 11); inline status (stored `contacted`); select all → "Delete Selected" → Cancel (all 11 kept); CSV export (11 rows) and import ("Imported 0 leads (11 duplicates skipped)"); row delete (Cancel keeps, Delete removes); the detail page (name, mobile, email, interested-in, message, source, page URL), a note and a status change stored (`consultation_booked`), the not-found state; the Guidelines gate and its four tabs; logout; no page errors; seeds deleted. Two earlier runs each missed one check that the next passed: the dashboard race (prompt 03, open item 1) and Iconify's icons still arriving from `api.iconify.design` when counted (the walk now waits for them).
- **Admin parity** (`parity.js --suite admin`, the freeze commit `199b761` on 8081 against this branch on 8080): calibration (`199b761` against itself) **34/34 identical**; comparison, three full runs: **33/34 identical each time**, the one difference always `dashboard-390`, where one side never showed the seeded leads — the freeze build in runs 1 and 2, this branch in run 3, as the harness's own note says — the pre-existing dashboard race (prompt 03, open item 1). A fourth run at 390 px with `--save`: **12/12 identical**, `dashboard-390` included (241 elements, 0 digest differences), and the freeze build's run-3 capture with data equals this branch's run-4 capture pixel for pixel (0 channels beyond ±2). Every one of the 34 captures is therefore shown identical, 0 pixels and 0 digest differences; no `/fonts/` request on the admin.
- Every test lead and the parity seeds were deleted: both stores ended empty; `public/api/data/` was never created.

### Earlier open items addressed to prompt 18

| From | Item | Outcome |
|---|---|---|
| 03 #3 | The primary button's focus ring ≥ 3:1 | Measured against its surround (5.77 / 5.17 / 7.74:1); a 3 px gap separates it from the fill (Decision 11) |
| 04 #7 | Static JSON-LD, canonical, og:url / twitter:url; placeholder image URLs | Restored as the home page's generated fallback on the placeholder origin; `set-site-url.js` replaces it (D-05) |
| 05 #6 | A screen-reader pass; native `required`; lazy-load the sheet's body | Tree read (above); `required` added; the sheet stays in main — lazy-loading it would put a network fetch between "Start a project" and the dialog the focus trap needs in its first commit, and main stays over budget either way |
| 06 #2 | Home's LCP; measure the hero photograph | LCP 2,116 ms (the lede); the photograph by Element Timing, 1,860 ms |
| 08 #4 | `/about`'s LCP; the stacked table and hidden headings | 2,152 ms, the band photograph; the experience table reads as a `table` named "Experience" with Organisation / Role / Period column headers, the credentials as a `dl`, the headings h1 → h2 → h3 in order with the visually hidden h2 "Visit and talk" |
| 09 #5 | Validate FAQ / services schema; `/expertise` LCP; the ledger's names; a screen-reader pass | Generated from the visible FAQs and services (tests); Rich Results validation needs the domain (open); LCP 2,136 ms; names kept (Decision 11) |
| 10 #4 | Validate the FAQ; the preload's sizes; the stepper | The FAQ schema mirrors the five visible questions (tests); the preload test still passes; the stepper's group, buttons and live counter read correctly |
| 11 #4 | The sitemap's `/industries`; `?category=` canonical; a filtered link's LCP; `.htaccess` comment | Sitemap rewritten; every filter state canonicalises to `/portfolio` (captured); filtered portfolio clean in the matrix; the `.htaccess` comment that names `/industries` stays (one added line only) |
| 12 #4 | Case-study URLs in the sitemap; validate `schema-project` and the breadcrumb | Seven URLs listed; both generated from the page's data with `@id`s; Rich Results validation needs the domain (open) |
| 13 #5 | `/contact`'s description length; LocalBusiness / PostalAddress; its LCP | 154 characters; the studio is a `ProfessionalService` with the PostalAddress the client supplied (no PIN); LCP 2,148 ms (the lede) |
| 14 #3 | `/expertise`'s 0.027 shift at 1440; Home's LCP after the split | At 390 × 844 its CLS is 0.002 (budget conditions); the 1440 shift was not re-measured; Home's LCP 2,116 ms |
| 16 #4 / 17 #4 | Home's LCP after the larger hero file; Room Stories' stacked alt texts; a screen-reader pass | LCP within budget; the faded layers are `aria-hidden`; tree read |
| 17 #3 | The printed URL comes from the canonical | Unchanged: the canonical is the serving origin at run time, the domain once D-05 is set |

### Open items

1. **Go-live blocker — the domain (D-05).** Until the owner gives it, `index.html`, `sitemap.xml` and `robots.txt` name `https://SITE-URL-NOT-SET.invalid` (a reserved domain that can never resolve), and run-time tags use the serving origin. Run `npm run set-site-url -- https://<domain>`, rebuild, deploy; then validate `/`, `/expertise`, `/interior-design` and one case study in Google's Rich Results Test and submit the sitemap in Search Console.
2. **Budgets not met** (Deviation 1): TBT, the main bundle, the font preloads on Home and the case studies, the sheet's INP on `/expertise` by 8 ms, and the black kitchen's cover at ≥ 1.84×. The levers left are structural: a smaller first-screen motion set-up (fewer split headlines and scroll triggers created at mount), a per-route image manifest, or a lighter re-encode of `pr-black-cover-tall-1440` under a new name (the pipeline's `rev`).
3. **On the Apache host after deployment:** confirm the caching headers (`/fonts/**` immutable) and compression; the PHP dev server reads no `.htaccess`.
4. **Real devices and assistive technology:** a VoiceOver / NVDA pass of Home, the sheet, the ledger, the filter and the lightbox; the italic swap's shift on Android without the preload (Decision 3 measured it here, where Georgia is also absent).
5. **Owner data:** a PIN code (and building) would complete the PostalAddress (`studio.address.postalCode`); social or Google Business links would fill `sameAs` (`studio.social`) — both appear in the schema by themselves once set.
6. **The admin dashboard race** (prompt 03, open item 1) is unchanged, in admin code no prompt may touch; it belongs on prompt 20's report.
7. `npm audit` advisories in CRA 5's tree are unchanged.

---

## 2026-11-30 — Prompt 19: Conversion and trust review

**Branch:** `claude/adoring-allen-fm56bv`, from `f150ea4` (prompt 18 merged). **Admin freeze commit:** `199b761c5ac3c2873250af5bb76d58dbdeb64919` (prompt 15's record), built in the worktree `../inarch-freeze` (its `node_modules` hard-linked from this checkout; the lockfile has no diff) and served on port 8081 for the admin parity proof. The pre-prompt state (`f150ea4`) was built in `../inarch-pre19` and served on port 8082 for the before / after scroll test. Both worktrees were removed afterwards. **Baseline:** `cc2fc52d90987adcf62a5c286c4eb87d155fc3f3`.

**Starting state, confirmed:**
- Prompts 01–18 are done, as their entries record; nothing was unfinished, so nothing had to be stopped for. The admin freeze commit is recorded (prompt 15).
- Owner decisions read from `00_INDEX.md` §12. **D-12** (social profiles and the Google Business Profile): hidden until supplied — `studio.social.googleBusiness` is empty, so no review link is shown. **D-18** (analytics): none installed; the hook is prepared here. **No analytics or tag-manager ID is recorded in the index**, so nothing is attached; once the owner adds a tag manager (whose snippet creates `window.dataLayer`), the five events below flow to it without a code change. Also applied: D-03 (no email: the `email` channel exists in the hook but no `mailto:` link ships), D-08 / D-19 (phone required; a duplicate number's brief goes to WhatsApp), D-11 (no portrait or quotation — the attribution line is typographic). Nothing in `src/data/` disagreed with the index, so nothing needed reconciling; no admin-bound value was touched.
- The open items earlier prompts addressed to this one were collected first; the table at the end of this entry answers each.

### Files

**Created**

| Area | Files |
|---|---|
| Measurement hook | `src/utils/track.js` (`track`, `contactChannel`, `contactSource`, `handleContactClick`, `listenForContactClicks`) |
| Shell helper | `src/components/shell/pageLabel.js` (`pageLabel`, `shellLeadExtras`) |
| Tests | `src/utils/__tests__/track.test.js` (6); `src/components/shell/__tests__/conversion.test.jsx` (6) |

**Changed**

- **Lead flow:** `src/components/common/UnifiedLeadForm/UnifiedLeadForm.jsx` + `.module.css` (the CTA's WhatsApp line, the brief with its context, the success copy, "Questions about fees or process?", the three outcome events, `data-track-source`); `src/components/common/LeadModal/LeadModal.jsx` + `.module.css` (the principal's attribution at the head of the body, `lead_modal_open`); `src/utils/leadPayload.js` (`composeWhatsAppBrief` and `WHATSAPP_BRIEF_MAX` only — `buildLeadPayload` and `composeMessage` have no diff).
- **Shell:** `src/components/layout/PublicLayout/PublicLayout.jsx` (installs the contact-click listener); `src/components/shell/Dock/Dock.jsx` (the step-down rule, the page as context, `WHATSAPP_GREETING` from the data); `src/components/shell/Footer/Footer.jsx` (the generic WhatsApp greeting, the page as context, the D-12 review link); `src/components/shell/IndexOverlay/IndexOverlay.jsx` (the page as context, "Call" in the phone link's name); `src/components/shell/Masthead/Masthead.jsx` (`data-track-source`).
- **Data:** `src/data/enquiry.js` (`whatsappGreetings`); `src/data/studioContent.js` (`principalAttribution`); `src/data/siteConfig.js` (`studioReviewsHref`, additive — no admin-bound value moved).
- **Pages:** Home `ClosingSection.jsx`; Studio `VisitSection.jsx`; Expertise `ChooserSection.jsx` + `.module.css`; Interior Design `InteriorsHero.jsx`, `InteriorClosing.jsx`; case study `ProjectEnquiry.jsx` + `.module.css`; Contact `EnquirySection.jsx` + `.module.css`, `QuickContact.jsx`, `FindUs.jsx`.
- **Tests updated** (they asserted the old arguments or copy, or rendered the form outside a router): `UnifiedLeadForm.test.jsx` (+4 tests, a router wrapper), `LeadModal.test.jsx` (+1, a router wrapper), `leadPayload.test.js` (the brief, +2), `content.test.js` (+2), `ContactPage.test.jsx`, `InteriorsPage.test.jsx`, `ProjectPage.test.jsx`.
- `CHANGELOG.md`.

**Deleted:** nothing.

**Not edited:** anything under `src/admin/` or `public/api/`, the admin-frozen files, `.env`, `.env.example`, `src/context/ModalContext.jsx`, `src/utils/webhookSubmit.js`, `buildLeadPayload`, any route, `scripts/qa/lead-flow.js` (it passes unmodified: no label it selects by was reworded).

**Admin-frozen check:** `git diff --stat cc2fc52… -- src/admin src/theme src/styles/variables.css src/styles/global.css src/styles/animations.css src/styles/responsive.css src/styles/dulcey.css src/App.css src/hooks/useMediaQuery.js public/api .env .env.example` prints nothing; the same paths plus `src/surfaces/AdminSurface.jsx` and `src/data/expertiseData.js` against `199b761` print nothing. `siteConfig.brandName`, `legalName`, `logo`, `LOGO_SIZE`, `expertiseTitles`, `seoConfig.pages.admin` and `getConfig()` are unchanged.

### The CTA inventory

Every element that can start a conversation, as built. **P** = carries `data-primary-cta` (the dock steps down while it is near the screen). "Generic" WhatsApp = "Hello IN-ARCH, I would like to discuss a project."; "Interiors" = "Hello IN-ARCH, I would like to discuss an interior project."; "Project" = "Hello IN-ARCH, I am interested in a project like {title}.". Every sheet opening passes through `openLeadModal(source, extras)`; `context.label` is shown in the sheet ("From: …"), stored as `context_label` and heads the WhatsApp brief; `context.greeting` (new, additive, never stored) is the first line of the sheet's WhatsApp links.

| Page | Section | Label | Variant | What it does | P |
|---|---|---|---|---|---|
| every page | Dock (phones: centre; desktop: right) | Start a project | primary; secondary while an in-page primary is on screen or within 120 px | `dock-cta`, label = the page ("Home", "Studio", "Expertise", "Interior Design", "Portfolio", "Portfolio — {title}"; none on the 404) | — (the constant) |
| `/contact` | Dock | Write to us | as above | scrolls to `#enquiry` and focuses "Your name" (the sheet with `dock-cta` + "Contact" if the form is missing) | — |
| every page | Dock (phones) | WhatsApp icon ("Message IN-ARCH on WhatsApp") | icon button | WhatsApp, generic | — |
| every page | Masthead | call icon (phones, tablets) · the number (desktop) | icon button · text link | `tel:` | — |
| every page | Index overlay (phones, tablets) | Start a project | primary (the overlay covers the page; the dock is out) | `dock-cta`, label = the page | — |
| every page | Index overlay | the number ("Call +91 72928 31128") · WhatsApp icon | text link · icon button | `tel:` · WhatsApp, generic | — |
| every page | Footer opening | "Have a project in mind?" Start a project | accent text link | `footer-cta`, label = the page | — |
| every page | Footer Visit / Talk | Get directions · the number ("Call …") · WhatsApp · Read our reviews on Google | text links | Google Maps (new tab) · `tel:` · WhatsApp, generic (was no text) · **not rendered** (D-12, no profile) | — |
| the sheet | form | Send enquiry | primary (the dock is out while the sheet is open) | submits | — |
| the sheet · `/contact` | form, under the button | Prefer to talk? WhatsApp · Call +91 72928 31128 · **Questions about fees or process?** | text links | WhatsApp with the CTA's line (else generic) · `tel:` · `/expertise#faq` (new) | — |
| the sheet · `/contact` | success | Message us on WhatsApp · Close | secondary · text link | WhatsApp: the CTA's line + "Name: {full name}" · closes the sheet | — |
| the sheet · `/contact` | duplicate | Send this brief on WhatsApp · Call … | text links | WhatsApp with the brief (below) · `tel:` | — |
| the sheet · `/contact` | failure | Try again · Send on WhatsApp instead · Call … | secondary · text links | resubmits · the brief · `tel:` | — |
| `/` | Hero | Start a project (from 768 px) · View selected work | primary · ghost | `home-hero`, "Home — hero" · `/portfolio` | P |
| `/` | Statement · work · services · process · principal | Discover the studio · tiles, View all work · seven rows, the Interior Design page · See the full seven-step process · About the principal | text links, tiles | navigate (`/about`, case studies, `/portfolio`, `/expertise#e0N`, `/interior-design`, `/expertise#process`, `/about#principal`) | — |
| `/` | Closing | Start a conversation · WhatsApp · Call +91 72928 31128 | primary · text links | `home-closing`, "Home — closing" · generic · `tel:` | P |
| `/about` | Visit and talk | the number · WhatsApp · Talk to the studio · Get directions | text links · secondary | `tel:` · generic · `studio-closing`, "Studio" · Google Maps | — |
| `/expertise` | Hero | Services · Process · Questions | text links | `#services`, `#process`, `#faq` | — |
| `/expertise` | Ledger (×7) | Discuss this service · (e02) See the Interior Design page | secondary · text link | `expertise-e0N`, the service, "Expertise — {title}" · `/interior-design` | — |
| `/expertise` | Chooser | eight chips (the seven services, Something else) · **View the portfolio** (new) | chips · text link | `expertise-closing`, the chip's value, "Expertise — chooser" · `/portfolio` | — |
| `/interior-design` | Hero | Plan your interior · See interior projects | primary · text link | `interiors-hero`, Interior Design, "Interior Design — hero", Interiors line · `#projects` | P |
| `/interior-design` | Stories · projects | See this project (×3) · tiles · Open the portfolio — all seven projects | text links, tiles | navigate | — |
| `/interior-design` | Closing | Book an interior consultation · WhatsApp | primary · text link | `interiors-closing`, Interior Design, "Interior Design — closing", Interiors line · WhatsApp, **Interiors** (was generic) | P |
| `/portfolio` | Grid | the invitation tile, Start a project | accent text link over the whole tile | `portfolio-invite`, "Portfolio" | P |
| `/portfolio` | Empty filter | Show all work | chip | clears the filter | — |
| `/portfolio/:slug` | Cover · gallery · next | Portfolio · the photographs · Next project {title} | links, buttons | `/portfolio` · the lightbox · the next case study | — |
| `/portfolio/:slug` | Enquiry | Discuss a project like this · **WhatsApp** (new) | secondary · text link | `project-<slug>`, Interior Design, "Portfolio — {title}", Project line · WhatsApp, **Project** | — |
| `/contact` | Quick contact (phones row; desktop stack) | Call (+91 72928 31128) · WhatsApp | secondary | `tel:` · generic | — |
| `/contact` | Enquiry | the full form, Send enquiry | primary | `contact-page`, "Contact page" | P |
| `/contact` | Find us | Get directions · Show map · Open in Google Maps | secondary · secondary · text link | Google Maps · the map on demand · Google Maps | — |
| 404 (and an unknown slug) | — | Back to home · Portfolio · Contact · Start a project | primary · text links · accent text link | `/` · `/portfolio` · `/contact` · `notfound`, "Page not found" | P |
| error state | — | Try again · Back to home | secondary · text link | retries the route · `/` | — |

**One primary per page, in its own words:** Home "Start a project" (hero, from 768 px) / "Start a conversation" (closing); Studio "Talk to the studio" — secondary, so the dock's "Start a project" is the primary throughout (prompt 08's design, confirmed); Expertise "Discuss this service" and the chooser — secondary, the dock is primary; Interior Design "Plan your interior" / "Book an interior consultation"; Portfolio "Start a project" (the invitation); case study "Discuss a project like this" — secondary; Contact "Send enquiry"; the dock's "Start a project" ("Write to us" on Contact) everywhere.

**Verbs:** "Start a project" / "Start a conversation" / "Talk to the studio" / "Plan your interior" / "Book an interior consultation" / "Write to us" always open (or, on Contact, go to) the form; "Discuss …" always opens it with a service or project pre-selected; "View …", "See …", "Open …", "Discover …", "About the principal", "Back to home" always navigate; "Call" (visible or in the accessible name) always dials; "WhatsApp" always opens WhatsApp. No control says "Submit", "Click here", "Learn more" or "Get started" (searched).

### The trust signals

Every trust signal on the site, the sentence of `details of in-arch.pdf` it comes from, and where it appears.

| Signal | Source in the PDF | Where it appears |
|---|---|---|
| The principal: Ar. Mohammad Hassanuddin, Principal Architect | §2 "…an architectural and interior design practice based in Patna, Bihar, led by Principal Architect Ar. Mohammad Hassanuddin."; §3 "Principal Architect \| Founder, In-Arch Architects & Interior Designer" | Home hero meta ("Led by …, Principal Architect"); Home §7 (name, role); Studio (in full); Contact side column and the sheet (the attribution line, below) |
| "Registered Architect, Council of Architecture, India" | §3 credentials | Home §7; Studio credentials; the attribution line |
| Registered Architect, Patna Municipal Corporation and Gaya Municipal Corporation | §3 credentials | Home §7 (one line); Studio credentials and experience table |
| B.Arch, Piloo Mody College of Architecture, Cuttack | §3 credentials and education | Home §7; Studio education |
| Biography, experience (Zenith without dates, D-23), internship | §3 | Studio |
| **The attribution line** "Projects are led by Ar. Mohammad Hassanuddin, Principal Architect, registered with the Council of Architecture, India." | §2 (led by) + §3 (the Council of Architecture registration), built from `studioContent` (`principalAttribution`) | **new:** the Contact side column (under the studio's facts, replacing the "Principal architect" fact so the name is not said twice) and the head of the sheet's body |
| The seven-step process | §7 "Our Design & Project Process" | Expertise `#process` (all seven); Interior Design `#process`; Home "How we work" (grouped, links to `/expertise#process`); Contact "What happens next" (§7 steps 01–02 and FAQ 7) |
| What happens after an enquiry: "We will call you on +91 … to arrange an initial consultation." | §8 FAQ 7 "…to schedule an initial consultation"; `contactNextSteps[0]` | the success state (sheet and Contact); Contact "What happens next" |
| "How do I start" (q7) and "What does it cost" (q8) | §8 FAQ 7 and 8, verbatim | Expertise `#faq` (all eight); Interior Design (five, q7 and q8 included); **new:** linked from every form, "Questions about fees or process?" → `/expertise#faq` |
| Real work: the client's 13 photographs as seven projects | the client's own photographs (`in-arch images/`), grouped per D-07; never the PDF's pictures | Home (hero, statement, three tiles); Studio (band, detail); Expertise (the e02 item, and **new** "View the portfolio"); Interior Design; Portfolio; case studies; Contact (the nook); the 404 links to the portfolio |
| Location: Boring Road, Patna, Bihar, India | §9 Office details (D-04) | the footer (Visit) and the index overlay on every page; masthead ("Patna, Bihar"); Studio; Contact |
| Phone and WhatsApp +91 72928 31128 | §9 Office details | the footer (Talk) and the index overlay on every page; masthead; dock (WhatsApp); Home closing; Studio; Contact; every form |
| Hours "From 10:00 AM" | §9 "10:00 AM onwards" (D-14) | footer; Studio; Contact |
| Directions and the map | §9 (address); name-based search verified in prompt 13 (D-16) | footer; Studio; Contact (map on demand) |
| Vision "To establish In-Arch as a trusted … practice …" | §2 Our Vision, verbatim (an aim, not a claim of trust) | Studio |
| Philosophy (four principles), mission, the seven differentiators | §2, §6 | Studio; Expertise |
| "Your details are used only to respond to this enquiry." | no factual claim about the studio: it says what the form's data is for, which is true (leads go only to the studio's own store and admin) | directly under every "Send enquiry" |
| "Read our reviews on Google" | D-12; §14 "I recommend not hardcoding these ratings" | **not shown** — `studio.social.googleBusiness` is empty. With a URL it appears in the footer's Talk group and the Contact side column, with no star count or number |
| **Deliberately absent** | the PDF's ratings (Google 5.0 / 63, Justdial 4.9 / 64), any testimonial, award, client name, year, team size or response time | nowhere |

**Removed as unverifiable:** nothing — the language sweep (below) found no superlative, unsourced number, promise of time or price, or quotation. One hint was reworded because it read like a requirement that does not exist: Contact's "Four details are enough to start; the rest helps us prepare." (only three fields are required) → "Your name, phone and what you need are enough to start; the rest helps us prepare.".

### Decisions

1. **The dock steps down while any part of an in-page primary is on screen, looking 120 px past the top and bottom edges** (`PRIMARY_THRESHOLD = 0`, `rootMargin: 120px 0px`). The 60 % rule of prompts 04–18 left frames in which a primary half-scrolled off an edge (≤ 59 % visible) sat on screen beside the primary dock: the scroll test below counted **19 such frames in 7 of 16 runs on the pre-prompt build** (Home at both widths, Interior Design, Contact, the 404). With "any part" alone an `IntersectionObserver` still reports one frame late, so the margin makes the dock change just before the button arrives and just after it leaves. A viewport may now show *no* primary for a moment near a button below the fold; it never shows two. The dock changes once per entry and once per exit (counted: no flicker); its colours cross-fade over 240 ms as before.
2. **Shell CTAs say where they were pressed.** The dock, the index overlay and the footer pass `{ context: { label } }` from `pageLabel(pathname)`: the navigation's own label, or "Portfolio — {title}" on a case study; nothing on an unknown path (the 404's own CTA carries "Page not found"). The sources stay `dock-cta` / `footer-cta`.
3. **`context.greeting` is additive and never stored.** `buildLeadPayload` reads only `context.label`; the form uses `greeting` as the first line of its WhatsApp links ("Prefer to talk?", success, and the duplicate / failure brief). The Interior Design CTAs pass the interiors line, the case-study CTA the project line. `whatsappGreetings` lives in `src/data/enquiry.js` and is built from `studio.name`; `WHATSAPP_GREETING` (Dock.jsx) re-exports the generic line, so every existing import keeps working.
4. **The brief:** the greeting, then `Name:`, `Service:`, `Enquiry from:` (the context label), `Email:`, `Location:`, `Area:`, `Budget:` — one line each, only when filled — and `Message:` last, exactly as typed (line breaks kept). The mobile is not repeated: WhatsApp shows the sender's number. It is capped at 600 characters by code point: the message is shortened first (ending "…"); only if the other lines alone exceed the cap is the whole brief cut. `encodeURIComponent` (unchanged in `studioWhatsAppHref`) carries `&`, `#`, line breaks and Devanagari.
5. **The success state** keeps "Thank you, {first name}." and "Your enquiry has reached the studio. We will call you on +91 … to arrange an initial consultation." (PDF §8 FAQ 7), and adds "If you would rather not wait for our call, message the studio on WhatsApp now." — WhatsApp offered as the faster channel without promising any time. Its WhatsApp message is the CTA's line plus "Name: {full name}", so the studio can match it to the enquiry.
6. **The sheet's attribution opens the scrolling body, not the pinned header.** In the header the three lines (at 390 px) would stay on screen permanently and shrink the room left when the on-screen keyboard is up; at the head of the body it is read right after the heading and scrolls away while the visitor types. Consequence at 390 × 844: "Send enquiry" now starts at the foot of the sheet's first screen (its top edge shows; one short scroll brings it up — the timing below includes that scroll).
7. **On Contact the attribution replaces the "Principal architect" fact** rather than repeating the name 100 px below it; the side column keeps its height within a line (its sticky offset is measured, prompt 13, so nothing needed retuning).
8. **"Questions about fees or process?"** is a router `TextLink` to `/expertise#faq` under the "Prefer to talk?" row of both forms. From the sheet it navigates: the sheet closes on the route change (ModalContext, unchanged), the scroll lock is released, the page lands on the FAQ 32 px from the top, and the typed values wait in the session draft if the visitor comes back (WCAG 3.3.7).
9. **"The process one tap from every enquiry CTA"** is met at the form: every enquiry CTA opens the one form, and its new link reaches the FAQ (q7 "How can I start a project", q4, q5, q8), which on the Expertise page directly follows the seven-step process; Contact also shows "What happens next" under its form, and Expertise and Interior Design carry `#process` sections of their own. No process link was added to pages that have none (Studio, Portfolio, case studies) — that would be new content beyond this prompt's scope.
10. **The measurement hook.** `track()` pushes only onto an existing array (`Array.isArray`, which a tag manager's `dataLayer` is). `lead_modal_open` is reported from `LeadModal` once per opening (a ref keyed on the opening, so StrictMode's double effect in development does not count twice); the three outcomes from the form's submit; `contact_click` from one capture-phase listener the public layout installs on `document`, which classifies `tel:`, `mailto:`, `wa.me` and Google Maps links and names the source from the nearest `data-track-source` (`dock`, `masthead`, `overlay`, `footer`, `form-<source>`, `home-closing`, `studio-closing`, `interiors-closing`, `project-<slug>`, `contact-quick`, `contact-find-us`; else the path). No event carries a name, number, email or message.
11. **Expertise links to the real work.** By default its only photograph sits in the closed Interior Design item (e01 opens on arrival), and nothing in the page linked to the portfolio; the chooser now ends with "View the portfolio".
12. **The review link** (`studioReviewsHref`) accepts only an `https://` URL; it is null today, so neither the footer nor Contact renders anything. When set, it is the plain text "Read our reviews on Google", opening in a new tab, with no number beside it.
13. **Contact's hint** said "Four details are enough to start" while three fields are required; it now names them.
14. **Bundle:** main JS 525,031 B / 169,646 B by `gzip -c` (`perf-check` reports 166.3 KiB), against 520,405 / 168,279 after prompt 18 — **+1.4 KB gzip**: the hook, `pageLabel`, the greetings, the attribution and the copy. 29 JS files, as before; no chunk was added.

### Deviations from the prompt

1. **The step-down threshold is "any part, with a 120 px look-ahead", not 60 %** (Decision 1). The prompt's own acceptance test — no frame with two primary buttons — fails at 60 %.
2. **The sheet's attribution is at the head of the body, not inside the pinned header** (Decision 6).
3. **Contact's "Principal architect" fact was replaced by the attribution** (Decision 7), not kept beside it.
4. **Files beyond the list:** `src/data/enquiry.js`, `studioContent.js` and `siteConfig.js` (additive exports only, no admin-bound value); `src/utils/leadPayload.js` (`composeWhatsAppBrief` only — the payload builder is unchanged); `src/components/layout/PublicLayout/PublicLayout.jsx` (the listener); `src/components/shell/pageLabel.js`; `data-track-source` attributes on page sections; the Expertise chooser's link; a WhatsApp link beside the case study's button (the prompt asks that a case study use the project line, and the page had no WhatsApp link of its own).
5. **The slow-scroll "recording" is a frame-by-frame measurement**, not a video: every 30 px down and 60 px up, two animation frames apart, the probe counts the primary-styled buttons a visitor can see (displayed, opaque, inside the viewport and not covered — `elementFromPoint` at 15 points) and the dock's state. It is stricter than watching a video and gives counts.
6. **The form timings are a scripted visitor at a stated human pace** (no person was available to watch): taps, 250 ms a key (about 4 characters a second), 0.9 s between fields, 2.5 s in the native service list, 1.5 s to tap an autofill suggestion. Real people vary; the margins below are wide.
7. **The `email` channel of `contact_click` cannot be exercised on the site** — no email is published (D-03); the unit test covers it.
8. **The QA probes** (scroll test, source coverage, fallbacks, timing, `track`, text sweep, keyboard / tree, admin walk) were driven with Playwright from the session scratchpad, as in prompts 01–18; they were not committed.

### Evidence

- **`npm ci`** (lockfile unchanged); **`npm test -- --watchAll=false`: 45 suites, 531 tests, all passing** (510 before; +21: `track` 6, the shell's page context, greeting and review link 6, the brief 2, the attribution and greetings 2, the form's reassurance / success / duplicate / failure 4, the sheet's attribution and `lead_modal_open` 1). **`npm run build`: "Compiled successfully.", no warnings.**
- **Primary-action scroll test** (production build on PHP; 8 routes × 390 × 844 touch and 1440 × 900; 30 px steps down, 60 px up):

  | Build | Clean runs | Frames with two primaries in view |
  |---|---|---|
  | `f150ea4` (before, 60 % rule) | 9 / 16 | 19: `/` 390 (2) and 1440 (2), `/interior-design` 390 (3) and 1440 (3), `/contact` 390 (3) and 1440 (4), the 404 at 390 (2) |
  | this branch | **16 / 16** | **0** (5,177 frames) |

  Dock changes per run on this branch: 0 on Studio, Expertise and the case study (no in-page primary); 2 per in-page primary per direction elsewhere (e.g. Home 1440: 6 — hero out, closing in and out, closing in and out, hero in) — no flicker. Primaries seen: Home — dock, "Start a project" (1440), "Start a conversation"; Interior Design — dock, "Plan your interior", "Book an interior consultation"; Contact — dock, "Send enquiry"; 404 — dock, "Back to home"; Studio, Expertise, Portfolio, case study — dock only (the invitation tile's "Start a project" is an accent link, not a primary-styled button).
- **Source coverage** (1440, one real enquiry per family, a different mobile each, the request intercepted and the admin read):

  | Family | `source` | `service_interest` | `context_label` |
  |---|---|---|---|
  | dock (on Expertise) | `dock-cta` | chosen | Expertise |
  | footer (on Portfolio) | `footer-cta` | chosen | Portfolio |
  | Home hero | `home-hero` | chosen | Home — hero |
  | Home closing | `home-closing` | chosen | Home — closing |
  | Studio | `studio-closing` | chosen | Studio |
  | an Expertise service (`#e03`) | `expertise-e03` | Residential Architecture (pre-selected) | Expertise — Residential Architecture |
  | the Expertise chooser | `expertise-closing` | 3D Visualisation & Architectural Presentation (pre-selected) | Expertise — chooser |
  | Interior Design hero | `interiors-hero` | Interior Design (pre-selected) | Interior Design — hero |
  | Interior Design closing | `interiors-closing` | Interior Design (pre-selected) | Interior Design — closing |
  | the portfolio invitation | `portfolio-invite` | chosen | Portfolio |
  | a case study | `project-graphite-gloss-kitchen` | Interior Design (pre-selected) | Portfolio — Graphite Gloss Kitchen |
  | the 404 | `notfound` | chosen | Page not found |
  | the Contact form | `contact-page` | chosen | Contact page |

  In `/admin/lms` the Source filter listed all 13 keys, and each lead's detail page showed its interested-in value, message and source. The 13 test leads were deleted through the API.
- **Form timing** (390 × 844, touch, the sheet from the dock, Decision 6's scroll included, API mocked with a 400 ms answer): **typed, the three required fields 12.0 s; typed, with a 30-character message 20.8 s** (target < 45 s); **autofill, the three required fields 7.2 s; autofill with the message 16.0 s** (target < 20 s). No error appeared while typing in any run (errors show on blur or submit only); the button ended 820 px down the 844 px screen after its scroll. The keyboard lift (`visualViewport`) cannot be emulated headless (prompt 17's open item stands).
- **Fallbacks** (real store for the duplicate, a forced `internetdisconnected` for the failure; from the sheet on a case study and from `/contact`; 390 and 1440): the message "Kitchen & dining for flat #4B", a line break, then "दो कमरे और रसोई का नया डिज़ाइन". Both notices keep every value; both WhatsApp links carry the same brief — greeting (the project line from the case study, the generic one on Contact), name, service, "Enquiry from: …", location, message as typed — 266 and 221 characters; the query string contains no raw `&`, `#`, line break or space (all encoded) and decodes back exactly. 35 / 35 checks; the one test lead deleted.
- **The FAQ link** from the sheet and from Contact (390, 1440): lands on `/expertise#faq` 32 px from the top, the sheet closed and the scroll lock released, q7 and q8 present.
- **`track`** (1440, API mocked, contact links stopped from navigating): with `window.dataLayer = []`, exactly ten pushes in order — `lead_modal_open` (`dock-cta`), `lead_submit_success` (`dock-cta`, Interior Design), `lead_modal_open` (`studio-closing`), `lead_submit_duplicate`, `lead_submit_error` (`studio-closing`, Interior Design), `contact_click` call / masthead, call / footer, whatsapp / footer, directions / footer, whatsapp / `studio-closing` — no name or number in any; without a `dataLayer`: it stays undefined, no page or console error (other than the forced failure's own log), no request leaves the origin and no cookie is set, in either run.
- **Language sweep.** `grep -rniE "best|leading|award|trusted by|years of experience|guarantee|#1|within (a|one|24)|testimonial" src --include=*.jsx --include=*.js` outside `src/admin`: hex colours (`#161E19`, `#1E8E5A` …), "leading" in comments ("a leading 0", "its own title's leading words"), "within a ThemeProvider / ModalProvider" in error messages, and test guards that *assert the absence* of these words — **no claim**. The rendered text of nine routes (every reveal played) and the sheet in its idle, success, duplicate and failure states, against a wider pattern (best, leading, award, trusted by, top-rated, premier, guarantee, years of experience, since 19xx, within …, testimonial, rated / ratings / reviews / stars, client lists, percentages, "free consultation", urgency words): **no match**.
- **Placement** (390 and 1440): every route but Contact shows (Home 5, Studio 2, Interior Design 15–16, Portfolio 7, case study 4) or links to (Expertise 1, the 404 1) real project photographs; "Boring Road, Patna" and the phone are in the footer and the index overlay on every route; the attribution is in the sheet and on Contact; no review link anywhere.
- **Keyboard and tree** (390 and 1440): from the dock by Enter, the sheet's stops are Close → name → phone → service → message → "Add project details (optional)" → Send enquiry → WhatsApp → Call +91 72928 31128 → **Questions about fees or process?** → Close, all inside the dialog, every one with a 2 px ring; Escape returns focus to the dock's button. The dialog reads the attribution as a paragraph after its heading; the case study's link is "WhatsApp (opens in a new tab)", 101–106 × 44 px. Reduced motion: the new elements are visible with no transform.
- **`node scripts/qa/public-check.js --matrix full`** (11 routes × 16 viewports + reduced motion): **198 / 198 clean**. **`node scripts/qa/public-check.js`**: **90 / 90 clean**.
- **`node scripts/qa/lead-flow.js`**: **37/37 at 390 and 37/37 at 1440**, unmodified.
- **`node scripts/qa/perf-check.js`** (3 cold loads, Fast 4G, 4× CPU, 390 × 844 @3×, gzip front; medians):

  | Route | LCP | LCP element | CLS | TBT | First-screen image | 3rd party |
  |---|---|---|---|---|---|---|
  | `/` | 2,008 | the hero lede | 0.000 | 493 | 100.5 KB | 0 |
  | `/about` | 1,964 | the band photograph | 0.000 | 404 | 52.7 KB | 0 |
  | `/expertise` | 1,964 | the lede | 0.000 | 424 | 23.7 KB | 0 |
  | `/interior-design` | 1,800 | the hero photograph | 0.000 | 646 | 46.6 KB | 0 |
  | `/portfolio` | 1,508 | the first tile | 0.000 | 282 | 62.8 KB | 0 |
  | `/portfolio/walnut-and-marble-living-hall` | 1,596 | the cover | 0.000 | 253 | 100.5 KB | 0 |
  | `/contact` | 1,928 | the lede | 0.000 | 255 | 23.7 KB | 0 |

  INP: overlay 96–112 ms, lead sheet 136–152 ms, accordion 56, filter 40 — all within 200 ms (the sheet was 152–208 in prompt 18). Over budget exactly as prompt 18 recorded, for its reasons: TBT on every route, the main bundle (166.3 KiB gzip, +1.3), the italic preload on Home and the case studies. (A first run lost the PHP server to the session's background time limit after Home; the server was restarted and the whole run repeated — the table is the repeat.)
- **Admin parity** (`parity.js --suite admin`, the freeze commit `199b761` on 8081 against this branch on 8080): calibration (`199b761` against itself) 33/34, the one difference `dashboard-390`; comparison **33/34, the one difference `dashboard-390`, where the freeze build "never showed the seeded leads"** — the pre-existing dashboard race (prompt 03, open item 1); then `--widths 390` three times: **12/12 identical each time**, `dashboard-390` included. Every one of the 34 captures is therefore shown identical, 0 pixels and 0 digest differences; no `/fonts/` request on the admin.
- **Regression pass** (production build on PHP):
  - **Routes** are the matrix above (every route at 390 and 1440 among its viewports: one `h1`, landmarks, no overflow, no console error, no failed request, zero serious or critical axe violations), plus `/industries` → `/portfolio` and the static files through `public-check`'s route list.
  - **The sheet from three CTAs and more:** the scroll, source-coverage, fallback, `track` and keyboard probes open it from the dock, the footer, Home's hero and closing, Studio, an Expertise service, the chooser, both Interior Design CTAs, the invitation, a case study and the 404; Escape closes it and focus returns to the opener.
  - **Enquiries:** through the sheet and `/contact`, success, then the same mobile again → duplicate (`lead-flow.js`, the fallback probe).
  - **Admin walk, 24/24** (one real enquiry from a case study with `?utm_source=qa19` plus 11 seeds through the API; credentials and the Guidelines password read at run time, never printed): `/admin` → login; login; the dashboard heading "IN-ARCH — Lead Management", its counts and the new lead in the recent table; search by mobile (one row); Interested In "Interior Design" (6 rows), Source "project-prayer-units" (1), Status "New", Date Range "Today", Clear All; sorting by Name both ways; pagination 11–12 of 12; inline status (stored `contacted`); select all → Delete Selected → Cancel (all 12 kept); CSV export (contains the lead) and import ("Imported 0 leads (… duplicates skipped)"); row delete (Cancel keeps, Delete removes); the detail page with name, mobile, email, interested-in, message, source and page URL; a note and a status change (`consultation_booked`) stored; the Guidelines gate and its four distinct tabs; logout. Run five times on a clean store on this branch (three clean; in two the dashboard rendered "No enquiries yet" before the leads synced, once even after its own refresh button) and twice on the freeze build (one clean, one with the same race) — the race is the admin's own, unchanged; every other check passed in every run. A first run counted 15 leads instead of 12: the parity harness had left its three seeds in the store; they were removed and the walk re-run.
  - Every test lead and the parity seeds were deleted: all three stores ended empty (`build/api/data/leads.json` is `[]`); `public/api/data/` was never created.
- **Admin-frozen check:** prints nothing (above).
- **Evidence images** in `prompts/evidence/prompt-19/` (2×): `sheet-head-390.jpg` (the context line and the attribution), `sheet-foot-390.jpg` (the reassurance, "Prefer to talk?" and the FAQ link), `case-study-enquiry-390.jpg` (the button and its WhatsApp link, the dock primary), `contact-attribution-1440.jpg` ("Send enquiry" the only primary, the dock stepped down, the attribution under the facts).

### Earlier open items addressed to prompt 19

| From | Item | Outcome |
|---|---|---|
| 06 #5 | Home hero buttons past column 5 at 1024–1279 px | Looked at 1024 and 1180: one row ending at x 514, clear of the meta stack (x ≈ 770); reads well; unchanged |
| 07 #5 | Home's in-page primaries | Hero "Start a project" (from 768 px) and closing "Start a conversation"; the scroll test shows never two in view |
| 08 #5 | Studio has no in-page primary | Confirmed: the dock is primary throughout, "Talk to the studio" secondary |
| 09 #6 | Expertise has no in-page primary | Confirmed; the chooser's chips are the ending action, now followed by "View the portfolio" |
| 10 #5 | Interior Design's two primaries | Confirmed; never in view together, nor with the dock |
| 12 #5 | Case studies have no in-page primary | Confirmed; "Discuss a project like this" secondary, now with the project's WhatsApp line beside it |
| 13 #3 | The map embed's place card shows Google's live rating; the form's "Prefer to talk?" row repeats WhatsApp / Call on Contact; "Send enquiry" the page's only primary | The rating is Google's own content, loaded only after "Show map"; the page states none — unchanged. The repeated row stays (prompt 13's reason). "Send enquiry" confirmed the only in-page primary |
| 16 #5 (06 #3) | The Home hero photograph reads dark on desktop | Not changed: lighter needs a different crop or photograph, a visual change outside this prompt; remains for the owner (better originals) |

### Open items

1. **Owner (D-12):** a Google Business Profile URL in `studio.social.googleBusiness` makes "Read our reviews on Google" appear in the footer's Talk group and on Contact (no rating, ever). Social profile URLs still fill `sameAs` (prompt 18).
2. **Owner (D-18):** to measure, attach a tag manager; the five events arrive without a code change (field list in `src/utils/track.js`). A tag that sets cookies or loads third-party scripts brings consent obligations and new third-party requests; that is a decision for the owner, not something this build does.
3. **The sheet at 390 × 844:** with the attribution, "Send enquiry" starts at the foot of the first screen (Decision 6). If the owner would rather see the button at once, the line can move under the reassurance.
4. **Real devices and assistive technology** (unchanged): the keyboard lift on iOS / Android, a VoiceOver / NVDA pass of the sheet and its new link and line.
5. **Budgets not met** (prompt 18, unchanged in kind): TBT, the main bundle, the italic preload on Home and the case studies, the black kitchen's cover.
6. **The admin dashboard race** (prompt 03, open item 1) is unchanged, in admin code no prompt may touch; it belongs on prompt 20's report.
7. `npm audit` advisories in CRA 5's tree are unchanged.

---


## 2026-11-30 — Prompt 20: Final QA and parity

**Branch:** `claude/awesome-curie-bmwvht`. **Built on `88dacd8` (prompt 19), not on `main`:** prompt 19's pull request (#20) was still open when this session started. Its branch held a complete commit and a full log entry with open items, so the dependency was finished, only unmerged; this branch merged it (fast-forward) rather than stop or improvise it. Merge #20 before this one. **Baseline:** `cc2fc52`, built in `../inarch-baseline` (own `npm ci`; its lockfile differs) and served on 8082. **Admin freeze commit:** `199b761`, built in `../inarch-freeze` (`node_modules` hard-linked; lockfile identical) and served on 8081. A clean worktree of this branch, `../inarch-fresh`, served on 8085 for the fresh-clone check. All three removed afterwards.

**Starting state, confirmed:**
- Prompts 01–19 are done as their entries record. The surface split was kept (prompt 14); the admin freeze commit is `199b761` (prompt 15).
- Owner decisions read from `00_INDEX.md` §12. Nothing in `src/data/` disagreed with them, so there was nothing to reconcile: email, PIN code and domain still empty (D-03, D-04, D-05); seven services (D-06); seven descriptive projects (D-07); "From 10:00 AM" (D-14); social links hidden (D-12); no Icons8 asset (D-13); the admin-bound values as prompt 15 set them (D-01, D-02, D-24); the Guidelines content, its password and the admin username untouched (D-20).

### Files

**Created**
- `prompts/FINAL_REPORT.md` — the evidence (functional parity row by row, visual pass, admin parity, residue and truth audit, sizes and performance, accessibility, the admin's changes) and the go-live list.
- `scripts/qa/api-check.js` — the lead API's contract by direct requests (14 checks).
- `scripts/qa/public-walk.js` — the public functional inventory (134 checks; create requests intercepted, nothing stored).
- `scripts/qa/admin-walk.js` — the admin screen by screen (62 checks; seeds and deletes its own `qa-walk-` leads; every printed line passes through a redactor, screenshots mask the user name and typed values). Written by a sub-agent of this session against an isolated copy of the build, then reviewed and scanned for secrets.
- `scripts/qa/final-check.js` — the unit tests, the admin-frozen diff and every QA script in order, one summary (`npm run qa:final`).
- `prompts/evidence/prompt-20/` — first screens of Home, Studio, Expertise and Interior Design side by side (390, 1440); last screens of every page (1440 in two images, 390).

**Changed**
- `package.json`: `name` `in-arch-website` (webpack derives its chunk-loading global from it, so every built chunk carried `webpackChunkdulcey_lead_services_website`), `description`, `keywords`; `analyze` removed (`source-map-explorer` is not installed); `qa:final` added. `author` unchanged. `package-lock.json`: the two `name` fields.
- Comments that named the previous brand: `scripts/build-brand-assets.js`, `scripts/qa/lead-flow.js`, `src/context/ThemeContext.jsx`, `src/reportWebVitals.js`, `src/motion/gsapSetup.js`, `src/styles/inarch/base.css`, `src/data/__tests__/content.test.js`.
- `src/utils/webhookSubmit.js`: the JSDoc only — it said email was required and phone optional ("as of the Dulcey rebuild"), the reverse of D-08, and cited the old examples ("HR & People Management", `header-cta`).
- `README.md`, `CUSTOMIZATION_GUIDE.md`, `SEO_GUIDE.md`: rewritten. `CHANGELOG.md`: header, the 3.0.0 summary and date, this prompt's entry. `scripts/qa/README.md`: the four new scripts.

**Deleted** — files nothing imports (an import-graph walk from `src/index.js`, then a search for each path): `src/components/common/LeadModal/index.js`, `src/components/common/UnifiedLeadForm/index.js`, `src/components/layout/PublicLayout/index.js`, and `index.js` in `src/pages/{Contact,Expertise,Home,Interiors,NotFound,Portfolio,Project,Studio}/`.

**Not edited:** `src/admin/**`, `src/theme/`, the five legacy stylesheets, `src/App.css`, `src/hooks/useMediaQuery.js`, `src/surfaces/AdminSurface.jsx`, `public/api/**`, `.env`, `.env.example`, any page, component style or route.

### Decisions

1. **Build on the unmerged prompt 19.** Stopping would have left the owner to merge and restart; improvising was not needed because the work existed. Merging its commit keeps prompt 20's checks honest about the final state, and the pull request says to merge #20 first.
2. **`public/index.html` keeps the admin surface's boot CSS and font loader.** It still names Archivo and `#d5192e`: the admin's first paint needs them, public pages override or never run them, and removing them would change the admin, which the parity proof forbids. Recorded as allowed residue.
3. **The Lab-only kit components stay.** `ScrollMarquee` and `Stack` are used only by the Design Lab (development only) and never reach the build; the Lab is a legitimate consumer, so they are not dead code.
4. **Exports kept for tests stay.** Every exported name without a non-test importer is a constant or helper that a unit test imports, as each page prompt logged.
5. **The concurrent-write defect is reported, not fixed.** It lives in `public/api/leads.php` and the admin's bulk action, both frozen; the guardrails forbid editing them, and the fix (a lock held from read to save) changes the API's code, which is the owner's call. It is go-live blocker 2 in the final report, and the README states it.
6. **The regression loop ran on the documented single-worker server.** On it the concurrency defect cannot occur, so `admin-walk.js` passes there; the defect's evidence comes from the 4-worker runs (below). Both are reported; no check was relaxed.

### Deviations from the prompt

1. **WebKit and Firefox were not tested**: Playwright's browsers for them are not installed in this environment and the session rules forbid installing browsers. Chromium was. Listed as an owner check.
2. **No screen reader**: the accessibility tree and axe were read instead (as in every earlier prompt).
3. **Extra QA scripts** beyond `final-check.js` (`api-check.js`, `public-walk.js`, `admin-walk.js`), so the final check can actually run the inventory; all in `scripts/qa/`, which the prompt allows.
4. **The sub-agent and the probes** (text sweep, colour scan, worst-pixel contrast, structure read, concurrency probe, first / last screens) ran from the session scratchpad; only the scripts above are committed.

### Evidence

- **Clean build:** `node_modules` and `build` deleted; `npm ci`; `npm test -- --watchAll=false` 45 suites / 531 tests; `npm run build` "Compiled successfully", no warnings (npm's deprecation notices are CRA 5's dependencies; Browserslist's caniuse-lite notice). Main JS 525 KB raw / 170.3 KB gzip; main CSS 13.9 KB gzip.
- **Functional:** `public-walk.js` 134/134; `lead-flow.js` 37/37 at 390 and at 1440; `api-check.js` 14/14; `admin-walk.js` (4-worker server, run 9 of 9) 60/62 — the two failures are the concurrency defect below. Details row by row in the final report §1.
- **Visual:** `public-check.js` 90/90; `--matrix full` 198/198 (16 viewports); `--focus` at 390 × 844, 1440 × 900 and 844 × 390 55/55. No `#FFFFFF` surface, `#D5192E` or `#0B0B0C` text on any route; `h1` sizes exactly the type table's. First and last screens reviewed (evidence images).
- **Accessibility:** zero serious / critical axe violations in every run; one `h1`, no heading skip, the three landmarks, no missing alt, no unnamed control on every route; worst-pixel contrast on photographs ≥ 4.27:1 for display text and ≥ 4.91:1 for 12 px text.
- **Admin parity:** calibration (freeze against itself) 34/34; **freeze `199b761` against this branch 34/34 identical, zero pixel and digest differences**; baseline `cc2fc52` against this branch with prompt 15's masks: 23/34, the other 11 exactly prompt 15's logged differences (heading block, the 26.39 px reflow at 390 — re-run with data on both sides after the first run's baseline side hit the dashboard race — the D-02 menu, the SEO-tab sentence, the dialog's logo halo). The admin-frozen command and `git diff --stat cc2fc52 -- src/admin` print nothing; the admin-bound values equal `199b761`'s.
- **Concurrency (pre-existing):** `leads.php` reads without a lock and truncates under one, with no lock across read–change–save. On a 4-worker PHP server: 10 simultaneous updates lost 43 of 100 changes over 10 rounds (36 answered 404); 5 public creates racing 10 admin updates left fewer than 25 of 35 leads in 10 of 10 rounds. Identical code on the baseline.
- **Residue:** no previous-brand string in public source, `public/index.html` (beyond the admin boot CSS / font loader), the manifest, data, scripts or any public chunk; the 11 chunks that carry it are admin-only and were never requested during the public walk. No `.env` value or the Guidelines password in any file this build added or changed (scan; the one hit is the username in the 2.1.0 history entry, unchanged since the baseline).
- **Fresh clone:** a clean worktree, the README quick-start verbatim; its build is byte-identical to the tested one; `lead-flow.js` from it 37/37.
- **Regression loop:** `final-check.js --parity-ref` (8081) on the final build: tests, frozen diff, `api-check` 14/14, `public-check` 90/90, `public-walk` 134/134, `lead-flow` 37/37 ×2 pass; `admin-walk` 61/62 (its own seed-count assumption; corrected, re-run 62/62); `perf-check` over budget as prompt 18 recorded (LCP 1,360–1,952 ms, CLS ≤ 0.002, INP ≤ 152 ms; TBT 173–487 ms, main 166.3 KB, three fonts preloaded on Home and the case studies); admin parity 33/34 (the race on the reference side at `mobile-menu-390`), re-run at 390 12/12 identical.
- Every test lead was deleted; `public/api/data/` was never created; `build/`, `qa-artifacts/` are git-ignored.

### Earlier open items addressed to prompt 20

| From | Item | Outcome |
|---|---|---|
| 02 #8, 03 #1, 15 #1 #4, 17 #5, 18 #6, 19 #6 | The admin's unnamed selects, the dashboard race, the D-20 residue | On the final report (§7), frozen |
| 03 #2 | The admin key in the `list` query string | Go-live blocker 3 (rotation) |
| 11 #6, 15 #1 | The Guidelines' old-site documentation | Final report §7, D-20 |
| 14 #2, 15 #2 | Docs describing removed files | `README.md`, `CUSTOMIZATION_GUIDE.md`, `SEO_GUIDE.md` rewritten; every path they cite exists (checked) |
| 14 #4 | `parity.js --suite public`'s font rule and index digest | Not needed: the admin suite is the proof; the public site was checked by `public-check`, the matrix and the walk |
| 16 #2 | Pending Icons8 and open-licence photographs | Go-live list 13; the in-house icons need no credit |
| 18 #1, 19 #1 #2 | Domain, Google Business, analytics | Go-live list 1, 10, 14 |
| 18 #2, 19 #5 | Budgets not met | Re-measured (final report §5) |
| 18 #3 | Apache caching and compression | Go-live list 4, with `/api/data/` (the development server serves it) |
| 18 #4, 19 #4, 17 #1 | Real devices, assistive technology | Go-live list 16 |

### Open items

1. **Go-live blockers and owner actions** — the 17 items in `prompts/FINAL_REPORT.md` §10, in order: the domain; the lead store's concurrent-write defect (needs approval to edit `leads.php`); credential rotation; the Apache checks; the email; the address and PIN code; confirming the services and the projects; the map link; social profiles; the portrait; vector logos; Icons8; analytics; opening days; real devices and other browsers; better photographs.
2. **Performance budgets** still missed as prompt 18 recorded (final report §5); the levers are structural.
3. `npm audit` advisories in CRA 5's tree are unchanged.

## 2026-11-30 — The admin panel and its login, on IN-ARCH

**Branch:** `claude/adoring-sagan-c1e223`, from `main` at `826962d` (the website audit merged). **Asked for:** "make the admin panel design and admin login on the basis of IN-ARCH". The admin had been frozen since the public rebuild (only its logo and brand name changed, prompt 15); this session lifts the freeze for its design and keeps its behaviour.

**Starting state, confirmed:** the baseline build served with PHP; every admin screen captured at 1440 and 390 (`prompts/evidence/admin-redesign/`, "before"). Found on the way: the dashboard opening on 0 leads right after login (the known race, seen on the first capture), the leads filters breaking on phones (the search field's 240 px flex basis became a blank gap in the column layout), the filter selects without accessible names, the table checkboxes 18 px (MUI's small table zeroes their padding).

### Files

**Created**
- `src/admin/styles/admin.css` — the admin's global layer: the document ground on the admin surface, the `.ia-admin` root and its `--adm-*` layout tokens.
- `src/admin/components/`: `AdminIcon` (the admin's line glyphs, drawn like the kit's; MUI's icon slots adapted), `StatusTag`, `PageHeader`, `ToolButton` (the kit's round control for admin glyphs), `TrendChart`, `AdminLoader`.
- `src/admin/__tests__/adminRedesign.test.jsx` — the status palette, `StatusTag`, the trend chart, the sync notification.
- `prompts/evidence/admin-redesign/` — before / after: login, dashboard, leads, lead detail and the Guidelines gate at 1440; five phone screens at 390.

**Changed**
- Every admin screen: `AdminLogin`, `AdminTopbar`, `AdminLayout`, `ProtectedRoute`, `Dashboard`, `LeadManagement`, `LeadDetail`, `Guideline` (JSX and CSS Modules).
- `src/theme/muiTheme.js` — rewritten as the IN-ARCH MUI theme. `src/surfaces/AdminSurface.jsx` — the admin's stylesheet and the `.ia` root; `AdminBootFallback.jsx` — the splash drawn again. `src/App.jsx` — both admin Suspense boundaries use it.
- `src/admin/utils/leadStatus.js` — status colours (keys and labels unchanged). `src/admin/utils/leadService.js` — a sync that changes the cache notifies the tab.
- `public/index.html` — no Google Fonts on the admin; the IN-ARCH faces preloaded on both surfaces; one forest toolbar colour; an IN-ARCH first paint.
- `package.json` / lock — `@iconify/react` removed.
- Tests that encoded the frozen admin: `indexHtml`, `publicBundle`, `SurfaceManager` (boot screen).
- QA: `final-check.js` (frozen set: the API and credentials), `parity.js` (font requests compared between builds; either admin's menu and delete buttons), `admin-walk.js` (the "Log out" label), `scripts/qa/README.md`.
- Docs: `README.md`, `CUSTOMIZATION_GUIDE.md` (§6, §8, §9 rewritten), `CHANGELOG.md` 3.2.0, an update note atop `FINAL_REPORT.md`, `src/data/siteConfig.js` comments.

**Deleted** — `src/styles/variables.css`, `global.css`, `animations.css`, `responsive.css`, `dulcey.css`, `src/App.css`, `src/context/ThemeContext.jsx` (only the admin surface imported them).

### Decisions

1. **Keep MUI, dress it in IN-ARCH.** Its tables, selects, menus, dialogs and snackbars carry the admin's behaviour and the walk's hooks; the theme restyles every one, and the kit (Field, TextInput, Button, Notice, Logo, Eyebrow, Picture) is used wherever the public site has the piece.
2. **A forest top bar, not a sidebar.** It echoes the dock's horizontal label links and leaves the leads table its width; below 1024 px a full-screen index echoes the public overlay.
3. **Status colours by meaning.** The pipeline stages are an ordinal terracotta ramp (New darkest — the stage that needs action reads loudest), Converted green, Not Interested warm grey; validated with the dataviz checks on the paper surface (ordinal steps, contrast, colour-blind separation). Labels stay in ink.
4. **Stat figures in Fraunces** (lining, proportional), as the public site sets its large numerals; chart text in Manrope.
5. **The walk's hooks kept** — CSS Module class names, ids, accessible names, MUI's classes — so `admin-walk.js` proves the behaviour unchanged. One label changed with it: "Logout" → "Log out" (its matcher is now `/log ?out/i`).
6. **The race fixed in the service, not the pages.** `syncLeadsFromServer` dispatches the same-tab change event when the cache changes; every page already listens.
7. **Shown only when stored:** a lead's `context_label` ("Sent from") on the detail page; the message keeps its line breaks.

### Deviations

1. **`siteConfig.logo` / `LOGO_SIZE` and their 1351 × 200 PNG are left in place, unread.** Retiring them touches the brand pipeline; suggested as a separate task.
2. **The Guidelines tabs' text is unchanged** (D-20); it still documents the previous client's site — suggested as a separate task.

### Evidence

- `npm test -- --watchAll=false`: 47 suites, 547 tests. `npm run build`: "Compiled successfully", no warnings.
- `admin-walk.js`: **62/62**, twice (the final build included); "known race: not seen"; no console errors, no page errors.
- An admin audit (scratch script, the public check's bar) at 360, 390, 844 × 390, 768, 1024, 1280, 1440 and 1920 plus reduced motion, on every screen and the phone index: no horizontal overflow, no text under 12 px, no serious / critical axe violation (WCAG 2.2 AA tags), no target under 24 px, no page error. Login text on the photograph: every box AA on its lightest pixel at five widths (worst: the 72 px italic accent, 3.70:1 against 3:1).
- `public-check.js`: 90/90 clean (the `index.html` changes reach both surfaces).
- `parity.js --suite admin`, the build against itself: 22/23, then 12/12 on a re-run (one one-row raster flip at a code block's edge, identical digest; noted in `scripts/qa/README.md`).

### Open items

1. The Guidelines password and the admin username still carry the previous brand (owner actions, unchanged).
2. The Guidelines content (D-20) and the unread admin logo cut — two suggested follow-up tasks.

## 2026-11-30 — The admin's Guidelines, rewritten for IN-ARCH

**Branch:** `claude/upbeat-volta-naaoys`, fast-forwarded onto `claude/adoring-sagan-c1e223` at `d1ed550` (the admin redesign, pull request #23, still open), so the guides describe the repository after the redesign: `src/admin/styles/admin.css` present, the six legacy stylesheets gone. **Asked for:** rewrite the four Guidelines tabs (`src/admin/pages/guidelineContent/`) so that every fact matches the current repository, keeping each component's structure, its `styles` classes and its first `<h2>`; leave the Guidelines password alone; where a fact is unknown (the domain), say so. This is the follow-up the redesign's entry suggested (its open item 2).

**Starting state, confirmed:** the tabs named the previous client's domain (three times), its red and the font it used, `src/styles/variables.css` and three other deleted stylesheets, `src/animations/` and its hooks, `industriesData.js`, a "Who We Serve" page, ten consulting services, SweetAlert2, Framer Motion and Iconify, a `mockup/` folder and a `CLAUDE.md` that do not exist, email required and phone optional (the reverse of D-08), and a Netlify / Nginx / CloudFront table no source documents.

### Files

**Changed**
- `src/admin/pages/guidelineContent/LeadStorageGuide.jsx`, `SEOSetupGuide.jsx`, `DeploymentGuide.jsx`, `DeveloperGuide.jsx` — rewritten. Sources: `README.md`, `CUSTOMIZATION_GUIDE.md`, `SEO_GUIDE.md`, `prompts/FINAL_REPORT.md`, `src/styles/inarch/tokens.css`, `src/admin/styles/admin.css`, `src/theme/muiTheme.js`, `public/api/leads.php`, `public/.htaccess`, `.env.example` (variable names only), and the code each tab describes (`leadService.js`, `leadStatus.js`, `adminAuth.js`, `webhookSubmit.js`, `leadPayload.js`, `validators.js`, `UnifiedLeadForm.jsx`, `src/config/seo.js`, `src/motion/`, `scripts/set-site-url.js`, `package-lock.json`).
- `CUSTOMIZATION_GUIDE.md` §9 — where the Guidelines' text lives and when to update it. `prompts/FINAL_REPORT.md` — an update note atop the report. `prompts/00_INDEX.md` — D-20's last cell records the rewrite. `CHANGELOG.md` 3.2.1.

### Decisions

1. **Each tab keeps its first heading** ("How Leads Are Stored & Synced", "1. What SEO Means Here", "1. Build the Site", "1. Tech Stack") and its `styles` classes; the SEO tab's old status box above its heading is gone, so every tab now opens with its `<h2>`.
2. **Exactly one sentence of the SEO tab still reads `siteConfig.brandName`**, so `CUSTOMIZATION_GUIDE.md` §9's admin-bound table and the comment in `src/data/siteConfig.js` stay true. No other shared value is imported.
3. **Unknowns stay unknown:** the domain is written `https://<domain>` with a pointer to `npm run set-site-url`; the email and the full address are listed as still to come from the client.
4. **No secret value is printed.** The tabs name where a credential lives; a script compared every value in `.env`, the Guidelines constant, the fallback key in `leads.php` and the fallbacks in `adminAuth.js` against the four files: no match.
5. **Only what the repository supports.** The platform table for hosts other than Apache was dropped (nothing in the repository documents them); the `.htaccess` excerpt is quoted from the shipped file, and the tab says to copy the whole file into a `<Directory>` block where `.htaccess` is ignored.

### Deviations

None. `src/admin/pages/Guideline.jsx` (with the password constant) and `Guideline.module.css` are unchanged.

### Evidence

- `npm test -- --watchAll=false`: 47 suites, 547 tests. `CI=true npm run build`: "Compiled successfully"; `build/api/` holds only `leads.php` and `config.example.php`.
- `admin-walk.js` against the build served by `php -S 127.0.0.1:8080 -t build scripts/dev-router.php`: **62/62**, twice (the second run on the final build): the gate, the wrong password, the right one, four tabs with distinct content (9,349 / 10,324 / 12,150 / 17,669 characters); no page or console errors; every seeded lead deleted.
- Screenshots of every tab at 1440 × 900 and 390 × 844: no page-level horizontal overflow; on the phone, 1–5 code blocks or tables per tab scroll sideways inside their own box, each reachable by keyboard (`Guideline.jsx` marks them).
- No previous-client name, font, colour, domain or deleted path in the four files; every file or folder they name exists, except what the server creates at run time (`api/config.php`, `api/data/`).

### Open items

1. The Guidelines password and the admin username still carry the previous brand (owner actions, unchanged).
2. On phones, an inline code chip inside a narrow table cell may break mid-path (`overflow-wrap: anywhere` on `.guideInlineCode` in `Guideline.module.css`); a styling decision for the redesign, not changed here.

## 2026-11-30 — The previous admin's logo cut retired

**Branch:** `claude/fervent-bohr-5dz8hn`, started on the admin redesign (`claude/adoring-sagan-c1e223` at `d1ed550`) while it was still open; `main` was merged in once the redesign and the Guidelines rewrite above had landed. **Asked for:** remove `siteConfig.logo`, `LOGO_SIZE`, their PNG and its build step — the follow-up the redesign's entry suggests (its first deviation) — without changing anything visible.

**Starting state, confirmed:** on `d1ed550` nothing under `src/` reads `siteConfig.logo` or `LOGO_SIZE`, and nothing spreads or enumerates `siteConfig`. Outside the history (`CHANGELOG.md`, `prompts/`) they were named only in `siteConfig.js`, `content.test.js`, `build-brand-assets.js`, `CUSTOMIZATION_GUIDE.md` and `README.md`. `npm run build:brand` reproduced all nine committed files byte for byte.

### Files

**Deleted** — `public/images/brand/inarch-admin-logo-1351.png`.

**Changed**
- `src/data/siteConfig.js` — `logo` and `LOGO_SIZE` removed; the comments follow (D-22, which chose the wordmark, is no longer cited beside the names).
- `scripts/build-brand-assets.js` — its prompt 02 version again (`552f71b`, byte for byte): without prompt 15's `ADMIN_WORDMARK` box and job, or the `band`, `edges` and `artHeight` options that only that job used.
- `src/data/__tests__/content.test.js` — the admin test keeps `brandName` and `legalName`.
- Docs: `CUSTOMIZATION_GUIDE.md` §7 and §9, `README.md` (project structure), `CHANGELOG.md` 3.2.2.

### Evidence

- `npm test -- --watchAll=false`: 47 suites, 547 tests. `npm run build`: "Compiled successfully", no warnings. `npm run build:brand`: the eight remaining files all "unchanged", exit 0. All three before and after merging `main`; after it, no file outside the history names the removed values, and the rewritten Guidelines tabs name only `siteConfig.brandName` and `legalName`.
- **The build against `d1ed550`'s**, both built in the same layout: every chunk, stylesheet, image and font is byte-identical. The main bundle loses one property, `logo:"/images/brand/inarch-admin-logo-1351.png"` (48 bytes); `index.html` and `asset-manifest.json` differ only in that bundle's hash; the PNG is gone. `LOGO_SIZE` had already been tree-shaken.
- `parity.js --suite admin`, `d1ed550`'s build against this one: **34/34 captures identical** — login, dashboard, leads (with its "Interested In" menu and delete dialog), lead detail, the Guidelines gate and its four tabs at 390, 768 and 1440, and the phone menu; 0 differing pixels and 0 style-digest differences in each.

### Open items

None.
