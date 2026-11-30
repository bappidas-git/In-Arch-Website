# IN-ARCH website — final QA report

> **Update — the Guidelines rewritten for IN-ARCH, 30 November 2026 (after the admin redesign).** The four Guidelines tabs that section 7 (and the note below) describe as still documenting the previous client's site (D-20) now document this repository: lead storage, SEO, deployment and the code, checked against the code and the docs (`CHANGELOG.md` 3.2.1). The Guidelines password and the admin username are unchanged; they remain owner actions (section 10, item 3). The report below is kept as written.

> **Update — the admin redesigned on IN-ARCH, 30 November 2026 (after this report and the audit).** Sections 3 and 7 describe the admin as it was then: frozen, with only its logo and brand name changed. It has since been redesigned on the IN-ARCH design system — login, top bar, dashboard, leads, lead detail and Guidelines — with its behaviour unchanged (`admin-walk.js` 62/62). Two of section 7's pre-existing admin behaviours are **fixed**: the dashboard no longer opens on 0 leads right after login, and the filter selects have accessible names; the `#0B0B0C` toolbar and the 1351 × 200 logo are gone. The Guidelines tabs still document the previous client's site (D-20), and the Guidelines password and admin username are unchanged (owner actions). See `CHANGELOG.md` 3.2.0 and `CUSTOMIZATION_GUIDE.md` §9. The report below is kept as written.

> **Update — website audit, 30 November 2026 (after this report).** Blocker 2 below (the lead store losing writes under concurrency) is **fixed**, as is a CSV formula-injection risk in the admin's export; five weak editorial photographs were replaced with licensed ones (never in the portfolio or case studies); React Router was patched; the masthead now aligns with the page column on wide screens. The remaining go-live items (the domain, credential rotation, the email and full address, the Apache checks on the live host) stand. See [`audit/04_PRODUCTION_READINESS.md`](../audit/04_PRODUCTION_READINESS.md) and the rest of [`audit/`](../audit/01_WEBSITE_AUDIT.md). The report below is kept as written.

**Prompt 20 of 20, 30 November 2026.** Branch `claude/awesome-curie-bmwvht`, built on prompt 19's commit `88dacd8` (its pull request, #20, was still open; see "Before merging"). Baseline `cc2fc52`; admin freeze commit `199b761`.

**Summary.** The public site and the admin pass every functional, visual, accessibility and parity check on the final build, and the admin is pixel- and style-identical to the admin freeze commit (34/34). The site is ready to deploy once the owner closes the go-live list in section 10. Three findings matter most: **the domain is still unset**; **the lead store (`leads.php`, frozen since before this build) loses or wipes leads when writes overlap on a production server**, which needs the owner's approval to fix; and **the committed credentials must be rotated**. Prompt 18's performance budgets for blocking time, the main bundle and one font preload are still missed; LCP, CLS and every interaction are within budget.

How it was checked: the production build served by PHP 8.3's built-in server through `scripts/dev-router.php` (site, `/api/leads.php` and `/admin` on one origin), Node 22, Chromium 1243 through Playwright 1.63. Every row below is backed by a command's output, a measured value or a screenshot; the scripts are committed in `scripts/qa/` and `node scripts/qa/final-check.js` runs them all. Firefox and WebKit are not installed in this environment, no screen reader is available, and no real phone was attached: those checks are owner actions (section 10).

**Before merging.** Merge pull request #20 (prompt 19) first; this branch contains its commit.

---

## 1. Functional parity — the inventory, row by row

Sources of evidence: `public-walk.js` (134 checks), `lead-flow.js` (37 checks at 390 and at 1440), `api-check.js` (14), `admin-walk.js` (62), `public-check.js`. Counts are from this session's runs; the regression loop (section 9) re-ran all of them on the final build.

### Public routes — direct load, refresh, client-side navigation

| Row | Result | Evidence |
|---|---|---|
| `/` | pass | HTTP 200, one `h1` "Designing spaces. Shaping experiences.", `index, follow`; same title, description, robots, canonical and schemas after a refresh and after navigating back via the dock mark |
| `/about` | pass | `h1` "Design with purpose.", identical metadata after refresh and after a dock link |
| `/expertise` | pass | `h1` "Seven services. One considered process."; schemas organization, website, webpage, breadcrumb, services, faq — the same after navigation |
| `/expertise#e01`–`#e07` | pass | each opens its service (`aria-expanded="true"`) and lands it 32 px from the top; also from Home's ledger, client-side |
| `/expertise#services`, `#process`, `#faq` | pass | each section 32 px from the top; a malformed hash (`#%E0%A4%A`) leaves the page working |
| `/interior-design` | pass | `h1` "Interiors, composed.", schemas include its five-question FAQ |
| `/portfolio` | pass | 7 of 7 tiles |
| `/portfolio?category=…` | pass | `interior-design` 4 tiles, `modular-kitchens` 3; the four empty categories show "Nothing to show in this category yet."; nonsense shows the same state; every state canonicalises to `/portfolio`; a chip updates the URL and keeps focus on the pressed chip |
| `/portfolio/<slug>` (seven) | pass | each: HTTP 200, its title as `h1`, identical metadata after a tile click, back returns to the list |
| unknown slug | pass | "Page not found.", `noindex, nofollow`, no canonical, no schema — direct and after a history push |
| `/contact`, `#enquiry`, `#find-us` | pass | `h1` "Let's create something meaningful."; both anchors 32 px from the top |
| `/about#principal` (Home's link) | pass | 32 px from the top |
| `/industries` | pass | forwards to `/portfolio` client-side; a direct `/industries?utm_source=qa#x` lands on `/portfolio?utm_source=qa#x` |
| nonsense URL | pass | 404 with the drawing, a home link, `noindex, nofollow` |

### Shell

| Row | Result | Evidence |
|---|---|---|
| Skip link | pass | first Tab stop "Skip to main content"; Enter moves focus to `<main>` |
| Masthead | pass | logo link home, scrolls with the page (`position: absolute`) |
| Dock on phones | pass | Menu, "Start a project", WhatsApp (`wa.me/917292831128`) |
| Dock on desktop | pass | mark + five links + CTA; every link navigates (rows above) |
| Dock follows the tone | pass | Home, scrolled top to bottom: dark / light / sand |
| Dock yields to in-page primaries | pass | secondary style on 7 of 33 scroll positions on Home (while the hero's or the closing's primary is in view), primary elsewhere; one primary per viewport in every screenshot reviewed (section 2), as prompt 19's frame-by-frame scroll test measured |
| Dock hides for overlay, sheet, keyboard, footer | pass | `data-hidden` with the overlay open, with the lead sheet open (390 and 1440), with a page field focused at 390, and at the footer's contact block |
| Index overlay | pass | Menu opens it with focus inside and the page locked; 24 Tab presses stay inside; Escape and Close close it, focus returns to Menu, scroll restored; a link navigates and closes it; it closes at 1024 px; it carries the phone |
| Footer | pass | page links, call / WhatsApp / directions rows, the developer credit in a new tab, no email row (D-03), "Back to top" returns to 0 |
| Page transitions | pass | the curtain draws on a link; none on back or forward; three rapid clicks end on the last target; the current page's link returns to the top; no curtain under reduced motion |
| Route announcement and focus | pass | the live region reads the new page title; focus moves to `<main>` |

### Lead flow

| Row | Result | Evidence |
|---|---|---|
| Sheet from every CTA family | pass | 14 families: Home hero and closing, dock (phone and desktop), index overlay, footer, Studio closing, "Discuss this service", the chooser chips, Interior Design hero and closing, the portfolio invitation tile, a case study, the 404 — each opens the sheet with focus inside, the dock out, the right preset service, and sends its own `source` and context (`home-hero` / "Home — hero", `expertise-e01` with its service, `project-<slug>` / "Portfolio — {title}", `notfound` / "Page not found", …) |
| Validation | pass | an empty submit shows exactly three errors and focuses "Your name" (`lead-flow.js`) |
| Success | pass | the success state names the visitor, quotes the mobile and takes focus |
| Duplicate | pass | the same mobile on `/contact` shows the duplicate notice with a WhatsApp brief and the call link; nothing typed is cleared |
| Failure | pass | a forced network failure shows the notice with the phone number, WhatsApp and Call; values kept; "Try again" stores the lead |
| Draft restore | pass | a typed name survives closing and reopening the sheet |
| Honeypot | pass | a filled honeypot shows success and sends no request |
| Escape / close button / backdrop | pass | each closes the sheet; focus returns to the opener and the scroll position is kept |
| Inline form on Contact | pass | `source: contact-page` |
| WhatsApp, call, directions | pass | `/contact`: three `tel:+917292831128`, three `wa.me/917292831128`, two Google Maps direction links; the map makes no Google request until "Show map" |
| `node scripts/qa/lead-flow.js` | pass | 37/37 at 390 and 37/37 at 1440 |

### API (direct requests, `api-check.js`)

| Row | Result | Evidence |
|---|---|---|
| `health` | pass | HTTP 200, `success: true`, store writable |
| `list` without the key | pass | 401 (and 401 with a wrong key) |
| `create` | pass | stored with all 21 frozen keys; the extra keys `context_label` and `budget_range` kept intact |
| repeated mobile | pass | `{ success: true, duplicate: true }`, second record not stored (a repeated `lead_id` too) |
| `update` / `delete` | pass | 401 without the key; with it, the status and a note are stored and the lead is removed (`removed: 1`); `update` of an unknown id is 404 |
| The site's request shape | pass | `lead-flow.js`: `POST ?action=create`, body `{ lead }`, the 21 frozen keys plus only the additive four (`project_location`, `project_area`, `budget_range`, `context_label`), `status: new`, `organization` and `state` empty |
| **Concurrent writes** | **fail — pre-existing, frozen** | Not in the inventory, found by the admin walk and reproduced independently on a multi-worker PHP server: 10 simultaneous updates lost 43 of 100 status changes over 10 rounds (36 answered 404); a public create racing admin updates left fewer than 25 of 35 leads in the store in 10 of 10 rounds. See section 10, blocker 2 |

### States

| Row | Result | Evidence |
|---|---|---|
| 404 | pass | above |
| Unknown project | pass | the same page, `noindex` |
| Error boundary | pass | `/about`'s route chunk failed on navigation → "Something went wrong loading this page." (`role="alert"`); "Try again" renders the page once the chunk loads |
| Route loading | pass | `/about`'s chunk held → an `aria-busy` block with "Loading page", then the page |
| No JavaScript | pass | "JavaScript Required" message with the studio's `tel:` link |
| Empty portfolio filter | pass | above |
| Splash | pass | with the main bundle held, `#ia-initial-loader` shows (`display: flex`); after mount `display: none` |

### SEO layer

| Row | Result | Evidence |
|---|---|---|
| Per-route title, description, canonical, robots, schemas | pass | identical after a direct load and after client-side navigation on all 15 routes checked — six pages, seven case studies, the 404 and an unknown project (table in `SEO_GUIDE.md` §2) |
| Static fallback for `/` | pass | the raw `index.html` title and description equal the run-time ones; five JSON-LD blocks; `staticSeo.test.js` compares every tag and block |
| Sitemap and robots | pass | `/sitemap.xml` `application/xml`, 13 URLs (six pages + seven case studies), no `/industries`, `/admin` or `/api`; `/robots.txt` `text/plain`, `Disallow: /admin`, the sitemap line; `/manifest.json` `application/json` |

### Admin (`admin-walk.js`: 27 seeded leads, credentials read from `.env` and never printed)

| Row | Result | Evidence |
|---|---|---|
| Login | pass | `/admin` → `/admin/login` while logged out; wrong credentials → "Invalid username or password"; right ones with "remember me" → dashboard (stored session, 24 h) |
| Redirect rules, persistence, logout | pass | `/admin/login` and `/admin` → `/admin/dashboard` while logged in; the session survives a reload and a new page; logout locks `/admin/lms`, the dashboard and a detail URL again |
| Dashboard | pass | Total 27, New Today 1, This Week 3, Conversion 14.8 %; 14 trend bars matching the seeds; the six-status breakdown matching them; the newest seed first in the recent table; Refresh; CSV export with 27/27 seeds |
| Leads: search | pass | by name (1 row) and by mobile (1 row) |
| Leads: filters | pass | Status (5 of 5); "Interested In" offers the seven service titles and "Something else", each filtering to its seeds; Source offers all 14 seeded source keys the site produces; a custom date range and "This Week"; Clear All |
| Leads: sorting | pass | Name, Mobile, Email, Organization, Interested In, Source, Status, Date — both directions |
| Leads: pagination, selection | pass | 10 / 25 / 50 and next page; one, all-on-page, none |
| Leads: bulk status | **fail on a multi-worker server — pre-existing** | the UI shows the new status for every row, but on a parallel server some updates answer 404 or are overwritten and silently revert (2 of 3, 7 of 10 stored). Passes on the single-worker development server. Section 10, blocker 2 |
| Leads: bulk delete | pass | Cancel keeps both; confirm removes both (checked through the API) |
| Leads: inline status | pass | stored, with its activity entry |
| Leads: CSV export → import | pass | 26 rows exported; "Imported 0 leads (26 duplicates skipped)" |
| Leads: delete with confirmation | pass | Cancel keeps; confirm removes (UI and API) |
| Leads: mobile cards (390) | pass | 10 cards, table hidden; a card opens its lead |
| Lead detail | pass | 14 of 14 fields (name, mobile, email, organization, interested-in, message, source, page URL, five UTMs, id); a note stored; a status change stored and shown first in the timeline; delete (Cancel / confirm); "Lead not found" for an unknown id; the mobile footer at 390 |
| Guidelines | pass | "Restricted Access" gate; a wrong password refused; the right one opens four tabs with distinct content |
| Cross-tab update | pass | a status change in one page appeared in the second after 0.1 s, without a reload |
| 15-second refresh | pass | a lead created through the public endpoint reached an open dashboard after 14.9 s, without a reload |
| Page errors | pass | no uncaught error on any admin page |

## 2. Visual pass — every route at every breakpoint

| Check | Result | Evidence |
|---|---|---|
| `public-check.js` (10 routes × 360, 390, 768, 1024, 1280, 1440, 1920 + reduced motion) | pass | 90/90 runs clean: no console error, failed request, overflow, out-of-viewport element, serious or critical axe violation, text under 12 px, small or crowded touch target, or text under the dock at the end of a page |
| `public-check.js --matrix full` (11 routes × 16 viewports, 320 × 568 to 2560 × 1440, including 640 × 360 and 844 × 390 landscape phones, + reduced motion) | pass | 198/198 runs clean; 396 screenshots in `qa-artifacts/responsive/` |
| Keyboard (`--focus`: tab through each page, fail if the visible dock covers a focused control) at 390 × 844, 1440 × 900, 844 × 390 + reduced motion | pass | 55/55 runs clean |
| Stray legacy colour | pass | computed styles of every element on nine routes at 360 and 1440: no `#FFFFFF` page or large surface, no `#D5192E`, no `#0B0B0C` text; `body` is ivory `#F4EFE7` everywhere |
| Type against the table | pass | Home `h1` (display-2xl) 45.12 px at 360 and 122.88 px at 1440; every other page `h1` (display-xl) 40.32 px and 96.48 px; line-height 1.02; Fraunces 300 |
| First screens of Home, Studio, Expertise, Interior Design | pass — each opens differently | [390](evidence/prompt-20/first-screens-390.jpg), [1440](evidence/prompt-20/first-screens-1440.jpg): a full-screen photograph with the headline at the foot; words on ivory, then a photographic band; a typographic hero on sand with in-page links and a line drawing; a split hero with the arch-topped photograph |
| Last screens of every page | pass — no two end the same way | [1440 a](evidence/prompt-20/last-screens-1440-a.jpg), [1440 b](evidence/prompt-20/last-screens-1440-b.jpg), [390](evidence/prompt-20/last-screens-390.jpg): Home a headline invitation with one button; Studio "Visit / Talk" details; Expertise the service chooser; Interior Design its consultation beside a small arch; Portfolio the invitation tile inside the grid; a case study the next project, full-bleed; Contact the map and directions; the 404 its own block |
| CTA states | pass | one primary per viewport in every screenshot reviewed; the dock is secondary beside the Home hero, the Interior Design hero and the portfolio invitation |

## 3. Admin parity — the proof

| Comparison | Result | Evidence |
|---|---|---|
| Calibration: freeze build against itself | 34/34 identical | `parity.js --suite admin`, 390 / 768 / 1440 |
| **Admin freeze commit `199b761` against this branch** | **34/34 identical — zero differences** | 0 differing pixels and 0 digest differences on every capture: login, dashboard, leads, the "Interested In" menu, lead detail, the delete dialog, the Guidelines gate and four tabs, the mobile menu; no `/fonts/` request on the admin |
| Baseline `cc2fc52` against this branch, prompt 15's mask list | only prompt 15's logged differences | 23/34 identical. The 11 others are exactly the ones prompt 15 logged: the dashboard heading block narrower at 768 and 1440 (0 pixels; "IN-ARCH — Lead Management" is shorter); the 26.39 px heading reflow at 390 on the dashboard and under the mobile menu (156 digest entries, as logged: 146 elements moved by exactly 26.39 px, 10 ancestors shortened by it — re-run with the seeded leads on both sides, as the first run's baseline side hit the dashboard race); the "Interested In" menu at all three widths (D-02: the seven services); the Guidelines SEO tab's one sentence naming the brand, at all three widths; the 1440 delete dialog's 134 pixels of logo halo (Δ ≤ 6) |
| `git diff --stat cc2fc52 -- src/admin` | empty | — |
| The admin-frozen command (`git diff --stat cc2fc52 -- src/admin src/theme …legacy stylesheets… src/App.css src/hooks/useMediaQuery.js public/api .env .env.example`) | prints nothing | also against `199b761` with `src/surfaces/AdminSurface.jsx` added |
| Admin-bound values | unchanged since `199b761` | `brandName`, `legalName`, `logo`, `LOGO_SIZE`, `expertiseData.js` (and the service titles it re-exports), `seoConfig.pages.admin`, `getConfig()` |

## 4. Residue and truth audit

**Previous brand.** Searched the repository and `build/` for `dulcey`, `dulecy`, `DLS`, `Beyond Business Support`, `Archivo`, `Instrument Serif`, `d5192e`, `dulceyleadservices`.

- *Fixed in this prompt:* every built chunk carried `webpackChunkdulcey_lead_services_website` (webpack names its chunk loader after `package.json`'s `name`) — the name is now `in-arch-website`; `package.json`'s description and keywords; comments in `scripts/build-brand-assets.js`, `scripts/qa/lead-flow.js`, `src/context/ThemeContext.jsx`, `src/reportWebVitals.js`, `src/motion/gsapSetup.js`, `src/styles/inarch/base.css`, a test comment; the JSDoc of `submitLeadToWebhook`, which also wrongly said email was required (D-08: phone required); `README.md`, `CUSTOMIZATION_GUIDE.md` and `SEO_GUIDE.md`, rewritten.
- *Remaining, all allowed:* `src/admin/**` (the Guidelines content and comments, the `.env` username compiled into the admin's login chunks), the legacy stylesheets and `src/theme/` (the admin's styling), `src/App.css` and `src/hooks/useMediaQuery.js` (frozen headers), `src/surfaces/AdminSurface.jsx` (it imports `dulcey.css`), `public/api/config.example.php` (a frozen header), `.env` / `.env.example`, `CHANGELOG.md` history, `prompts/`; tests that assert the brand's absence or name the legacy files. In `build/` only admin-only chunks carry it (the admin CSS, the MUI theme, the Guidelines, the login), and `public-walk.js` checked that none of those 11 chunks is ever requested on a public page.
- *In `public/index.html`, by necessity:* the admin surface's boot CSS (`font-family: Inter, Archivo…`, `::selection` `#d5192e`) and the admin-only Google Fonts loader for Archivo / Instrument Serif. They run only for the admin's first paint (public pages override them or never load them); removing them would change the admin, which the parity proof forbids.

**Placeholders.** No `PendingPage`, "coming soon", lorem ipsum, `TODO` or `FIXME` in shipped code. `SITE-URL-NOT-SET.invalid` remains in `public/index.html`, `sitemap.xml` and `robots.txt` because the domain is still unknown — go-live blocker 1. The in-house icons stand in for Icons8 (listed below and in `src/data/credits.js`).

**Truth.** The rendered text of every route, the sheet and the overlay was swept for numbers, years, ratings, reviews, awards, client names, emails, PIN codes, opening days, response times and quotations. Every number traces to the PDF or an owner decision: the phone, the principal's registrations and their dates (PDF §3), "From 10:00 AM" (D-14), the budget ranges (D-09), the © 2026 line (PDF §10). "We call you to arrange an initial consultation" promises no time. The seven projects are descriptive and unnamed (D-07); no location, area, year or client is shown. Content gaps remaining: the email, the full address and PIN code, the domain, working days and closing time, the year established, social and Google Business links, the principal's portrait and registration number, the Zenith dates, real project names and facts, the architecture and commercial work's own images, vector logos.

**Licences.** `src/data/credits.js` matches what ships: the client's 13 photographs and logos, the in-house icons (no Icons8 asset ships, so no credit link is owed — D-13), four unDraw illustrations, Fraunces and Manrope with `fraunces-OFL.txt` and `manrope-OFL.txt` in `public/fonts/`.

**Dead code and weight.** An import-graph walk from `src/index.js` found 11 unused files — the per-folder `index.js` re-exports of the eight pages, `LeadModal`, `UnifiedLeadForm` and `PublicLayout`, which nothing imports — deleted. Every other exported name without an importer is a constant or helper exported for its unit test (each prompt logged these). Two kit components, `ScrollMarquee` and `Stack`, are used only by the Design Lab and are not in the build. Every dependency has a user (`@emotion/*` are MUI's peers; `@babel/plugin-proposal-private-property-in-object` silences CRA 5's build warning). Every file in `public/images/` is referenced by the manifest, `studio.logos`, `services.js` / `process.js` (icons, Lottie) or the credits. No `console.log` reaches the build (the web-vitals and banner logs are development-only). `build/` holds no `__lab` code, no file from `in-arch images/` and nothing from `logos/` (0 of 20 source hashes found).

## 5. Bundle sizes and performance

| Item | Size (gzip) |
|---|---|
| Main JavaScript (`main.*.js`, 525 KB raw) | 170.3 KB |
| Main CSS | 13.9 KB |
| Largest lazy chunk (`lottie-web`, loaded when an animated icon comes into view) | 46.9 KB |
| Route chunks | 3–19 KB each |
| Admin surface (legacy CSS chunk; MUI and admin JS load only on `/admin`) | 8.6 KB CSS + admin chunks |
| `build/` on disk | 43 MB, almost all photograph derivatives (AVIF / WebP / JPEG at up to six widths) |

**`node scripts/qa/perf-check.js`** — a 390 × 844 phone at 3×, Chrome's "Fast 4G" (165 ms, 8.1 / 1.35 Mbit/s) and 4× CPU, a gzip front like Apache's, three cold loads per route, medians (the regression loop's run):

| Route | LCP (ms) | LCP element | First photo (ms) | CLS | TBT (ms) | Main JS (KB gz) | Route chunk | CSS | Fonts preloaded | First-screen image (KB) | Third-party |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `/` | 1,952 | the hero's lede | 1,608 | 0.000 | **487** | **166.3** | 2.6 | 13.6 | **3 / 170 KB** | 100.5 | 0 |
| `/about` | 1,840 | the band photograph | 1,840 | 0.000 | **276** | **166.3** | 4.5 | 16.5 | 2 / 90.3 | 52.7 | 0 |
| `/expertise` | 1,904 | the hero's lede | – | 0.002 | **374** | **166.3** | 7.4 | 17.5 | 2 / 90.3 | 23.7 | 0 |
| `/interior-design` | 1,540 | the arch photograph | 1,540 | 0.000 | **380** | **166.3** | 8.5 | 17.7 | 2 / 90.3 | 46.6 | 0 |
| `/portfolio` | 1,360 | the first tile | 1,360 | 0.000 | 173 | **166.3** | 9.1 | 15.6 | 2 / 90.3 | 62.8 | 0 |
| `/portfolio/walnut-and-marble-living-hall` | 1,464 | the cover | 1,464 | 0.000 | 185 | **166.3** | 7.3 | 17.4 | **3 / 170 KB** | 100.5 | 0 |
| `/contact` | 1,864 | the lede | – | 0.000 | 183 | **166.3** | 3.0 | 15.4 | 2 / 90.3 | 23.7 | 0 |

Budgets (prompt 18): LCP ≤ 2,500 ms, CLS ≤ 0.05, TBT ≤ 200 ms, main JS ≤ 120 KB gzip, route chunk ≤ 30 KB, CSS ≤ 25 KB, ≤ 2 preloaded fonts / 95 KB, first-screen image ≤ 140 KB, no third-party request. Interactions (longest Event Timing entry, INP budget 200 ms): the index overlay 88–120 ms, the lead sheet 112–152 ms, an accordion 64–80 ms, a filter chip 40 ms — all within budget.

**Met:** LCP, CLS, interactions, route chunks, CSS, first-screen images and no third-party request on every route. **Missed, as prompt 18 recorded** (in bold above): Total Blocking Time on four routes (276–487 ms; prompt 18 measured 248–933), the main bundle (166.3 KB: React DOM, GSAP with ScrollTrigger and SplitText, the router, the image manifest and content), and a third preloaded font on Home and the case studies (the italic face, kept because without it the headline re-wraps: CLS 0.051 / 0.089). The levers left are structural — fewer split headlines and scroll triggers created at mount, a per-route image manifest — and are a design decision, not a fix.

## 6. Accessibility

| Check | Result | Evidence |
|---|---|---|
| axe (WCAG 2.0 / 2.1 / 2.2 A and AA) | pass | zero serious or critical violations in all 90 + 198 + 55 public-check runs |
| Structure | pass | every route: exactly one `h1`, no skipped heading level, one banner, one `main`, one contentinfo, named navigation landmarks; every content image has alt text and decorative ones `alt=""`; no control without an accessible name; live regions for route changes and form results; `lang="en-IN"` |
| Keyboard | pass | 55/55 focus runs; the skip link, the overlay's focus trap and Escape, the sheet's Escape / close / backdrop with focus returned to the opener (section 1) |
| Contrast on photographs, worst pixel | pass | text hidden, the lightest pixel behind each text box measured: Home hero 4.27:1 for the 47 px accent at 390 (needs 3), 6.17:1 for 12 px text at 1440; case-study covers ≥ 4.91:1 for 12 px text; the next-project band ≥ 5.32:1 |
| Reduced motion | pass | the matrix's reduced-motion runs are clean; no curtain on navigation; every element visible |
| Screen reader | not available | the accessibility tree was read instead; a VoiceOver / NVDA pass is an owner check |

## 7. The admin — what changed and what did not

**Changed** (prompt 15, verified here): the IN-ARCH wordmark in the top bar, mobile menu, login card and Guidelines gate (a 1351 × 200 file, the size of the one it replaced, so no box moved); the brand name beside it, "IN-ARCH" and "In-Arch Architects & Interior Designer" (D-01); the "Interested In" list, now the seven services plus "Something else" (D-02); the boot splash and tab icon, IN-ARCH's on every URL (D-24). Its legacy stylesheets, Google Fonts and MUI now load only on `/admin` URLs, pixel-identically (prompt 14). No file under `src/admin/` was ever edited.

**Deliberately not changed** (owner decision D-20):

- The Guidelines tabs still document the previous client's site. Rendered mentions: SEO Setup's status line "rewritten for `dulceyleadservices.com`"; Deployment's `https://www.dulceyleadservices.com` (twice); For Developers' `dulcey` stylesheet and "#D5192E — Dulcey red". They also describe Archivo, the red palette, `src/animations/`, `telHref` / `mailHref`, "the ten expertise areas" and the old SEO keywords.
- The Guidelines password (a constant in `src/admin/pages/Guideline.jsx`) and the admin username in `.env`, both carrying the previous brand's name; the username shows in the top bar and mobile menu.
- Comments in admin files; the status labels ("Proposal Sent", "Follow-Up", "Converted") over the frozen status keys; the admin's toolbar colour `#0B0B0C`.

**Pre-existing admin behaviour found, not fixed** (frozen code): the concurrent-write defect (blocker 2); the dashboard sometimes shows 0 leads right after login until a reload (seen in 2 of 9 admin-walk runs; `AdminLayout.jsx` fills the shared cache first, so the dashboard's own fetch reports no change); the leads list's MUI selects and the mobile cards' icon buttons have no accessible names; on phones a card opens only through its eye icon; the admin sends its key in the `list` URL's query string; "remember me" changes nothing (every session lasts 24 h); the `context_label` the site sends is stored but not shown in the admin or its CSV; the Guidelines gate has no `h1`.

## 8. What this prompt changed

- `package.json`: `name` "in-arch-website", description and keywords; `analyze` removed (its tool is not installed); `qa:final` added. `package-lock.json`'s name follows.
- Previous-brand comments and the wrong JSDoc (section 4); 11 unused re-export files deleted.
- `README.md`, `CUSTOMIZATION_GUIDE.md`, `SEO_GUIDE.md` rewritten (the README states the lead store's concurrent-write defect); `CHANGELOG.md` 3.0.0 closed.
- `scripts/qa/`: `api-check.js`, `public-walk.js`, `admin-walk.js`, `final-check.js`; its README.
- `prompts/evidence/prompt-20/`: first and last screens.

No visible page, style, route, lead key or admin file changed.

## 9. Regression loop and fresh clone

`node scripts/qa/final-check.js --parity-ref http://127.0.0.1:8081` on the final build, after the last change to application code: unit tests 45 suites / 531 tests pass; the admin-frozen diff is empty; `api-check` 14/14; `public-check` 90/90; `public-walk` 134/134 (now also asserting that the dock steps out for the lead sheet); `lead-flow` 37/37 at 390 and 37/37 at 1440; `admin-walk` 61/62 — the miss was the walk's own assumption that the store held only its seeds (the parity harness had left its 3 seed leads; every card matched the store); the check was corrected and the walk re-run: **62/62**, the dashboard race seen once and absorbed by one reload; `perf-check` the budgets in section 5 (LCP, CLS and interactions met everywhere); `parity --suite admin` against the freeze build 33/34 — `mobile-menu-390`'s reference side (the freeze build) hit the pre-existing dashboard race and never showed the seeded leads; re-run at 390: **12/12 identical**, 0 pixels and 0 digest differences.

**Clean build from scratch:** `node_modules` and `build` deleted; `npm ci`, `npm test -- --watchAll=false` (45 suites, 531 tests) and `npm run build` ("Compiled successfully", no warnings) all succeed. The only notices are npm's deprecation warnings for CRA 5's own dependencies and Browserslist's "caniuse-lite is outdated"; none comes from this project's code.

**Fresh clone:** a new worktree of the branch, the README's quick-start verbatim (`npm ci`, `npm run build`, `php -S … -t build scripts/dev-router.php`): the build is byte-identical, file for file, to the one every check above ran against; the site answers; `lead-flow.js` from that worktree passes 37/37 — an enquiry stored and found in the admin. Nothing depends on an uncommitted file.

## 10. Go-live blockers and owner actions

In order of importance. Each names the file to edit or the command to run; after any change to `src/` or `public/`, run `npm test -- --watchAll=false` and `npm run build`, then redeploy.

1. **The domain (D-05).** Run `npm run set-site-url -- https://<domain>` — it writes `studio.siteUrl` (`src/data/siteConfig.js`), the canonical, Open Graph and JSON-LD URLs in `public/index.html`, `public/sitemap.xml` and `public/robots.txt`. Then build, deploy, and follow `SEO_GUIDE.md` §6 (Search Console, the sitemap, the Rich Results Test on `/`, `/expertise`, `/interior-design` and one case study).
2. **The lead store loses data under concurrent writes (pre-existing, frozen).** `public/api/leads.php` reads without a lock (`load_leads`) and saves by truncating and rewriting (`save_leads`), with no lock held from read to save in `create`, `update` or `delete`. On Apache or PHP-FPM, which run requests in parallel, simultaneous writes overwrite each other: the admin's bulk status change (one request per lead, all at once — `src/admin/pages/LeadManagement.jsx`) loses some changes while showing success, and an enquiry arriving during an admin save can replace the whole store with a near-empty copy. Measured: 43 of 100 concurrent updates lost; 10 of 10 wipe probes lost leads. The fix needs your approval to edit the frozen `leads.php`: take an exclusive `flock` on the data file (or a separate lock file) before `load_leads` in every write action and release it after `save_leads`, and a shared lock for `list`; write to a temporary file and `rename` it into place. Until then: change statuses one lead at a time, and export a CSV backup from the dashboard regularly.
3. **Rotate the credentials before deployment.** `.env` is committed, so the admin username, password and leads API key are public, and they are compiled into the admin's JavaScript. Set new `REACT_APP_ADMIN_USERNAME` (the current one carries the previous brand and shows in the admin's top bar), `REACT_APP_ADMIN_PASSWORD` and `REACT_APP_LEADS_ADMIN_KEY`, put the same key in `public/api/config.php` on the server (from `config.example.php`), rebuild, and check `https://<domain>/api/leads.php?action=health` (`CUSTOMIZATION_GUIDE.md` §8). The Guidelines password is a constant in `src/admin/pages/Guideline.jsx`; changing it is an admin edit you would need to authorise (D-20).
4. **Apache checks on the real host** (the PHP development server reads no `.htaccess`): `.htaccess` uploaded (dotfiles are often hidden by FTP clients); a deep URL such as `/portfolio/prayer-units` loads directly and on refresh; `/api/leads.php?action=health` answers JSON (not the site); **`/api/data/leads.json` answers 403** (the development server serves it — the generated `.htaccess` must block it on Apache); `Cache-Control: public, max-age=31536000, immutable` on `/static/`, `/images/` and `/fonts/`, `no-cache` on `index.html`; gzip on HTML, CSS, JS, JSON and SVG.
5. **The email address (D-03).** Set `studio.email` in `src/data/siteConfig.js`; the email button, fact and `mailto:` appear everywhere by themselves.
6. **The full postal address and PIN code (D-04).** Set `studio.address.line1` (building, floor) and `studio.address.postalCode`. Google's listing shows "R.P Complex, Ground Floor, Boring Rd, opposite Chunilal Megamart, Anandpuri, Patna 800001" with the studio's number — confirm it, or give the right one.
7. **Confirm the seven services (D-06).** `src/data/services.js`. A renamed title changes the form's options and the admin's "Interested In" list, and existing leads keep the old title (`CUSTOMIZATION_GUIDE.md` §3).
8. **Confirm the project groupings and names (D-07).** `src/data/projects.js`: the seven entries group the 13 photographs by what they show, with descriptive titles and no facts. Supply real names, locations, years and clients only where you want them shown; send IN-ARCH's own photographs or renders of the architecture and commercial work so the portfolio can show it (`CUSTOMIZATION_GUIDE.md` §4).
9. **The Google Maps link (D-16).** Your own embed URL in `studio.map.embedUrl` replaces the name-based search on Contact.
10. **Social profiles and the Google Business Profile (D-12).** `studio.social` (`instagram`, `facebook`, `linkedin`, `googleBusiness`); the Google link shows "Read our reviews on Google" (never a rating), and the profiles fill the schema's `sameAs`.
11. **A portrait of the principal (D-11).** Add the photograph through the image pipeline (`scripts/image-specs.js`, `npm run build:images`) and set `studio.principal.portrait`; a quotation in his own words only if he supplies one.
12. **Vector logos.** Replace the PNGs in `logos/` under the same names, then `npm run build:brand`, `npm run generate:icons`, `npm run generate:og` (new file names for re-cut brand files: `CUSTOMIZATION_GUIDE.md` §7).
13. **The Icons8 position (D-13).** Today's icons are drawn in-house and need no credit. If you want Icons8's icons instead: buy a licence, or add `ICONS8_CREDIT` to `footerCredits` in `src/data/credits.js` for the free licence's required link.
14. **Analytics, if wanted (D-18).** None is installed. A tag manager added to `public/index.html` receives the five events in `src/utils/track.js` without a code change; one that sets cookies brings consent obligations.
15. **Opening days and closing time (D-14).** `studio.hours.note`.
16. **Real devices and other browsers.** On an iPhone (Safari) and an Android phone (Chrome): the on-screen keyboard with the lead sheet and on `/contact`, the browsers' toolbars, safe areas, swipe momentum. On desktop Firefox and Safari: Home, the lead sheet, the portfolio filter and a case study (only Chromium was available here). A VoiceOver or NVDA pass of Home, the sheet, the Expertise ledger, the filter and the lightbox.
17. **Better originals of the photographs** (optional): sharper sources would lift the full-bleed covers on large screens; `.jpg2` (the photographer reflected in the units) and `.jpg4` (a branded carton) need a retake or an approved retouch. The Home hero reads dark on desktop; a lighter crop or photograph would change that.

**Known, not blocking:** the performance budgets missed (section 5); `npm audit` reports advisories in Create React App 5's dependency tree, unchanged since the baseline; the admin's pre-existing behaviours (section 7).
