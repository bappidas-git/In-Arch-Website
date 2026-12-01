# IN-ARCH website — Maintenance guide

How to change the site after launch: where each thing lives, and the complete recipe for the changes that come up. Every change needs `npm run build` and a redeploy to reach the live site; run `npm test -- --watchAll=false` before building — many of the recipes below are guarded by a test that fails if one of the places that must agree was missed.

> **Golden rule.** Every business fact — the name, the principal, the phone and WhatsApp number, the address, the hours, the map, the logos — lives in **`studio`** in `src/data/siteConfig.js`. The services, projects, process, FAQs and page wording live in the other modules of `src/data/`. Components, the footer, the lead form and the SEO layer all read from there; never type a fact into a component.
>
> **Second rule.** Nothing on the site may state a fact the client has not supplied. An empty value in `studio` makes every surface that would show it render nothing — no blank row, no dead link — so leaving a value empty is always safe.

## 1. Where things live

| You want to change… | Edit |
|---|---|
| A studio fact (phone, address, hours, email, social links, map) | `studio` in `src/data/siteConfig.js` |
| The seven services | `src/data/services.js` |
| The lead form's options (services, budget ranges), WhatsApp greetings | `src/data/enquiry.js` |
| Projects and portfolio categories | `src/data/projects.js` (photographs: §4) |
| The FAQs | `src/data/faqs.js` (Interior Design's five: `interiorFaqIds` in `src/data/interiors.js`) |
| The seven-step process | `src/data/process.js` |
| Page wording (about, vision, mission, philosophy, principal, differentiators, Home and Contact lines) | `src/data/studioContent.js`, `src/data/interiors.js` |
| Navigation labels and order | `src/data/navigation.js` |
| Titles, descriptions, structured data | `src/config/seo.js` (see [SEO_GUIDE.md](SEO_GUIDE.md)) |
| Colours, type, spacing, motion values | `src/styles/inarch/tokens.css` (§6) |
| Photograph alt text | `ALT` in `src/data/images.js` |
| Image licences and credits | `src/data/credits.js` and `public/images/inarch/CREDITS.md` |
| The domain | `npm run set-site-url -- https://<domain>` (§7) |
| Admin credentials, the leads API key | `.env` ↔ `public/api/config.php` (§8) |

Layout and structure live in the section components, one component and one `.module.css` per section under `src/pages/<Page>/sections/`.

## 2. Studio facts

`studio` (`src/data/siteConfig.js`) holds, among others:

| Key | Today | Notes |
|---|---|---|
| `name`, `fullName`, `descriptor`, `tagline`, `blurb` | IN-ARCH, In-Arch Architects & Interior Designer, … | `tagline` is the Home headline |
| `principal` | Ar. Mohammad Hassanuddin, Principal Architect & Founder; `portrait: null` | A portrait file (when supplied) replaces the typographic plate |
| `phone`, `phoneDisplay`, `whatsapp` | `+917292831128`, `+91 72928 31128`, `917292831128` | `tel:` and `wa.me` links are built from these |
| `email` | empty | Set it and the email button, fact and `mailto:` appear everywhere by themselves |
| `address` | Boring Road, Patna, Bihar, India; `postalCode` empty | Add `line1` (building, floor) and `postalCode` when the client confirms them; they reach the footer, Contact and the structured data |
| `hours` | `opensAt: '10:00 AM'` | Add `note` (days, closing time) when known |
| `social` | all empty | `googleBusiness` makes "Read our reviews on Google" appear (never a rating); profile URLs fill the schema's `sameAs` |
| `map` | a name-based search; `embedUrl` empty | The owner's own Google Maps embed URL replaces the search in the Contact map |
| `siteUrl` | empty | Set by `set-site-url.js`, never by hand (§7) |

## 3. Services

The seven services are `services` in `src/data/services.js`: `id` (`e01`…), `num`, `slug`, `title`, `shortTitle` (the title's own leading words, for the Expertise index), `tagline`, `description`, `scope` (a list), `group`, `icon` (a file in `public/images/inarch/icons/`) and `image` (an image key or `null`).

From that one list come the Home ledger, the Expertise page and its `#e01`–`#e07` deep links, the footer's Services column, the lead form's "What do you need?" options (plus "Something else", in `enquiry.js`), the `Service` structured data — and **the admin's "Interested In" filter**, through the adapter `src/data/expertiseData.js` (`expertiseTitles` = the service titles, owner decision D-02).

**A service title is stored data.** The form stores the visible title in each lead's `service_interest`. Renaming or removing a service therefore:

- changes the admin's fixed filter list at the next build;
- leaves every existing lead holding the old title — the admin still lists it, after the fixed ones, as an extra filter option, so old leads stay findable;
- breaks any link to that service's `#eNN` anchor if the `id` changes (Home, the footer and outside links use them — keep ids stable).

To **add** a service: append an entry with the next `id` and `num`, draw or add its icon (`scripts/build-icons.js`, then `npm run build:icons`), and check the Expertise page, the Home ledger and the form. `content.test.js` checks the shape of each entry.

## 4. Projects and their photographs

A project is an entry in `projects` (`src/data/projects.js`): `slug` (the URL, never changed once published), `title`, `category` (one of `categories` — a category shows as a filter chip only while it has a project), `type`, `scope`, `focus`, `summary`, `images` (gallery image keys), `cover: { tall, wide }` (4:5 and 3:2 image keys), `swatches` (detail squares) and `location`, `area`, `year`, `client`, `verified` — all empty / `false` today: the seven entries are descriptive groupings of the client's photographs (D-07); fill them only with facts the client confirms.

Adding a project with new photographs:

1. Put the client's original files in `in-arch images/` (read-only source material; never served).
2. Describe the crops in `scripts/image-specs.js`: a source entry (`file`, `sharpTo` — the width at which the photograph is still sharp — and what must stay out of frame) and one key per crop (`ratio` and `focal`, or an explicit `box`, plus `widths`). Gallery keys are named `g-<source>`, covers `pr-<project>-cover-tall` / `-wide`, swatches `sw-<material>`.
3. Run `npm run build:images`. It writes AVIF, WebP and JPEG derivatives to `public/images/inarch/` and the key's entry in `src/data/imageManifest.json`. `--preview=<dir>` writes one review JPEG per key first; `--check` verifies without writing.
4. Write each new key's alt text in `ALT` in `src/data/images.js` (what the photograph shows, not what it means).
5. Add the entry to `projects` in `src/data/projects.js`.
6. Add the project's cover row to the `covers` table in the `/portfolio/<slug>` preload script in `public/index.html` (slug → cover prefix and the AVIF widths of the tall and wide crops); `ProjectPage.test.jsx` fails until it matches the manifest.
7. Add `https://<domain>/portfolio/<slug>` to `public/sitemap.xml`; `sitemap.test.js` fails until it is there.

**Changed photographs get new file names.** `/images/**` is served `immutable` for a year (`public/.htaccess`), so a browser that has the old file never asks again. To re-cut a key that has been deployed, set `rev: 2` on it in `image-specs.js` (files become `<key>-v2-<width>.<ext>`) or give it a new key; the script refuses to overwrite a file whose bytes changed unless `--recut` is passed — use that only before a key has ever been deployed.

Open-licence photographs never go into the portfolio and are never presented as IN-ARCH's work; every shipped asset has a line in `src/data/credits.js`.

**The licensed editorial photographs (website audit, 30 November 2026).** Five placements where a client photograph did not hold up — Home's hero and opening statement, the Studio band and philosophy panel, the Contact enquiry panel — use Unsplash photographs (sources `os01`–`os05` in `scripts/image-specs.js`, files in `stock images/`, credits in `src/data/credits.js` and `public/images/inarch/CREDITS.md`). Every image that shows the studio's work — portfolio and selected-work covers, case-study galleries and details, room stories, the material board — stays on the client's photographs; `src/data/__tests__/content.test.js` fails if a licensed photograph is ever used there. To swap one:

1. Add or change the source in `image-specs.js` with its `origin` (Unsplash CDN id, photographer, page URL, licence; free photographs only — never Unsplash+), and any `retouch` box. Run `npm run fetch:stock` (network needed).
2. Point the key at it with a new `rev`, run `npm run build:images`, and update the key's alt text (`src/data/images.js`) and both credit files.
3. For the Home hero: update the preload sets in `public/index.html` (a test compares them with the manifest), run `npm run generate:og`, and re-measure the veil with `node scripts/qa/photo-contrast.js` — the veil's alphas in `HeroSection.module.css` are the lightest that keep every text box at WCAG AA on its lightest pixel, and a different photograph needs them re-tuned.

When the client sends better photographs of their own (or of their architecture), they can replace these: point the same keys at a client source.

## 5. FAQs, process and page wording

- **FAQs** — `faqs` in `src/data/faqs.js` (`id`, `question`, `answer`, `topics`). The Expertise page shows all of them; the Interior Design page shows the ids in `interiorFaqIds` (`src/data/interiors.js`). Each page's `FAQPage` structured data is generated from exactly the questions it shows.
- **Process** — `processSteps` in `src/data/process.js`, the seven steps verbatim from the client's document, each with a static `icon` and an animated `lottie`; `phases` groups them for Home (Understand, Imagine, Detail, Deliver) without changing what they say.
- **Wording** — `src/data/studioContent.js` (about, vision, mission, philosophy, principal, differentiators, Home and Contact lines, CTA labels) and `src/data/interiors.js`. Every headline carries exactly one italic accent phrase; in the data it is the `accent` part of a `{ lead, accent }` pair.

## 6. Design tokens

The design system is `src/styles/inarch/`: `tokens.css` (every value, as `--ia-*` custom properties on `:root`), `fonts.css`, `base.css`, `type.css` (`.ia-t-*` classes), `layout.css` (container, grid, sections) and `document.css`. Rules match only inside an element carrying the class `ia`.

- Components take their colours from the **tone variables** (`--ia-bg`, `--ia-fg`, `--ia-fg-2`, `--ia-fg-3`, `--ia-accent`, `--ia-accent-display`, `--ia-line`, `--ia-line-strong`, `--ia-focus`), which flip with `data-tone="light | sand | paper | dark"` on a section. Never use a raw colour in a component.
- `src/styles/inarch/__tests__/tokens.test.js` holds the design contract (every colour, type step, spacing value, duration and ease) and fails if a token drifts from it; change the test and the token together, deliberately. It also fails if a selector in `src/styles/inarch/` could match outside `.ia`.
- Motion goes through `src/motion/` (`useMotionScope`, `data-m` attributes); GSAP is registered once in `src/motion/gsapSetup.js`. Transform and opacity only; under reduced motion everything is shown at once.
- The admin uses the same system (§9): its root is an `.ia` scope, its own global layer is `src/admin/styles/admin.css`, and MUI takes its IN-ARCH look from `src/theme/muiTheme.js`. MUI needs real colours for its colour maths, so that file repeats the token hexes (`IA`): change a colour token there too. The admin's status colours are in `src/admin/utils/leadStatus.js` (§9).

## 7. Logos, icons and the domain

**Logo files.** The client's files in `logos/` are named for the background they sit on: `in-arch-logo-light-transparent.png` is the espresso lockup for light backgrounds, `in-arch-logo-dark-transparent.png` the ivory lockup for dark ones, and the two `in-arch-favicon-…` files are the "IA" monogram under the same rule. Nothing loads from `logos/` at run time.

- `npm run build:brand` cuts them into `public/images/brand/` — the full lockup (for logos 44 px tall or more), the wordmark without its descriptor line (below 44 px, where the descriptor is illegible), and the monogram. The logo is never recoloured, outlined or stretched. Output names carry their width; a re-cut needs a new name (immutable caching) and the new name in `studio.logos`.
- `npm run generate:icons` makes the favicons, the Apple touch icon and the PWA icons (the ivory monogram on an espresso tile).
- `npm run generate:og` makes `public/og-image.png`, the 1200 × 630 share card (the `og-source` cut of the Home hero's photograph under the forest overlay, with the ivory lockup; the script reads the current file name from the manifest).
- Vector logos from the client would let every size be cut sharper; replace the PNGs in `logos/` under the same names and re-run the three scripts.

**Icons.** The 15 line icons and their 8 animated versions are drawn in-house by `npm run build:icons` (Icons8 could not be reached when the site was built). If Icons8 icons replace them without a paid licence, add `ICONS8_CREDIT` to `footerCredits` in `src/data/credits.js`: the free licence requires a visible link, and the footer renders it.

**The domain.** Until the domain is known, run-time tags use the origin the site is served from, and the static files carry the placeholder `https://SITE-URL-NOT-SET.invalid` (a reserved name that can never resolve). When it is known:

```bash
npm run set-site-url -- https://www.example.com
```

It writes the origin into `studio.siteUrl`, `public/index.html` (canonical, Open Graph and Twitter URLs, the five JSON-LD blocks), `public/sitemap.xml` and `public/robots.txt` in one step, refuses anything but a bare `https://` origin, and can be re-run to change the domain (`--dry-run` reports only). Then `npm test -- --watchAll=false` (the four files must agree) and `npm run build`.

## 8. Rotating the admin credentials and the leads API key

All four variables live in `.env`, which is **committed** — treat every value in it as published, and rotate before the first deployment. CRA compiles them into the admin's JavaScript at build time, so every change needs a rebuild. For local overrides use a git-ignored `.env.development.local`.

**Admin login.**

```env
REACT_APP_ADMIN_USERNAME="..."
REACT_APP_ADMIN_PASSWORD="..."   # 16+ characters, unique
```

Rebuild, redeploy, and log in again. Existing sessions live in `localStorage` for 24 hours (30 days if "Remember me" was ticked) and are not ended by the change: to end them at once, clear the `admin_auth` entry of the site's local storage in each browser, or sign out there. The username is shown in the admin's top bar and mobile menu. Both values are required: a build made without either one (or with it empty) accepts no login — there is no built-in default. Spaces typed around either one are ignored; a literal `$` in either is written `\$` (Create React App expands `$` as a variable).

**When the right login is refused**, the admin being tested was built with another one — nothing else refuses a login. Three checks, in order:

1. **Which build is it?** `/admin/login` shows the build's date and commit under the copyright line ("Built 30 Nov 2026, 09:38 pm · 5d57bc0"). No such line, or an older date, means the site still serves an older build: run `npm run build` and upload `build/` again (`index.html` included), then reload the page. A dev server (`npm start`) reads `.env` only when it starts: stop and restart it.
2. **What did the build compile in?** `npm run build` prints the username and where each value came from. It stops when either is missing or empty, or when a `$` would be expanded, and warns when the shell environment, `.env.production.local`, `.env.local` or `.env.production` overrides `.env` — the shell and the two `.local` files exist only on the machine that builds (the files are git-ignored), so their values win without showing in the repository.
3. **A tab opened before the upload** keeps the old code until it is reloaded.

**Leads API key.** `REACT_APP_LEADS_ADMIN_KEY` (the admin) must equal the key the server resolves. The server checks, in order:

1. `ADMIN_API_KEY` defined in `public/api/config.php`;
2. a `LEADS_ADMIN_KEY` / `ADMIN_API_KEY` environment variable;
3. the fallback inside `public/api/leads.php`, which matches the committed `.env`.

To move to a private pair:

1. On the server, copy `public/api/config.example.php` to `public/api/config.php` and set `define('ADMIN_API_KEY', '<long random string>');` (or set `LEADS_ADMIN_KEY` in the hosting panel).
2. Put the **same value** in `.env` as `REACT_APP_LEADS_ADMIN_KEY`.
3. `npm run build` and redeploy.

> **Do steps 1–3 together or not at all.** `config.php` (or the variable) overrides the built-in key. If the deployed build holds a different key, every admin list, update and delete returns 401 on every device while public enquiries keep saving unseen. Diagnose at `https://<domain>/api/leads.php?action=health`: it reports where the server's key comes from (`config` / `env` / `default`), a short fingerprint and whether the caller's key matched, and exposes no lead data.

**When enquiries are not saved and the admin cannot load them** ("Your enquiry has not been sent" on the form, "Couldn't load the enquiries" in the admin), the request is not reaching a running `leads.php`, and the key is not the problem. The admin's notice names the cause: most often "The server sent back the code of api/leads.php instead of running it" — PHP is not running there. Under `npm start`, restart it: the development server answers `/api/leads.php` itself (`src/setupProxy.js`). On the live host, open `https://<domain>/api/leads.php?action=health` and follow the table in README → Deployment; on cPanel the usual fix is MultiPHP Manager → choose the domain's PHP version, which also restores the PHP handler block that an uploaded `.htaccess` replaces.

`public/api/config.php` and `public/api/data/` are git-ignored — never commit a real key. The admin sends its key in the `list` request's query string, so it can appear in server and proxy logs; another reason to rotate it.

**Guidelines tab password.** A constant at the top of `src/admin/pages/Guideline.jsx` (`scripts/qa/admin-walk.js` reads it from there at run time). Changing it is an edit to the admin's code; it is listed as an owner action in `prompts/FINAL_REPORT.md`.

## 9. The admin panel

The admin at `/admin` stands on the IN-ARCH design system, like the public site. Until 30 November 2026 it was the previous build's admin — Dulcey's black and red, Archivo from Google Fonts, Iconify icons — kept frozen except for its logo and brand name (owner decisions D-01, D-02, D-24). It was then redesigned on IN-ARCH; **its behaviour did not change**, and `scripts/qa/admin-walk.js` proves it end to end (login rules, the dashboard's figures against the store, every filter, sort and page size, bulk actions, CSV export and re-import, notes, status changes, the Guidelines gate, cross-tab updates, polling, the phone layout).

**What it looks like, and where that lives**

| Screen | Design | Files |
|---|---|---|
| Login | Forest brand panel (the "arches" project photograph under a forest veil, the ivory lockup, "Every enquiry, *in one place.*") beside an ivory form: the kit's Field / TextInput, a show-password toggle, the primary "wipe & swap" button, the kit's error Notice | `src/admin/components/AdminLogin.*` |
| Top bar | A sticky forest bar: ivory wordmark, label-style links with the dock's terracotta dot under the current one, the user and "Log out". Below 1024 px a "Menu" button opens a full-screen forest index (numbered rows, focus trap, Escape, scroll lock) | `AdminTopbar.*`, `AdminLayout.*` |
| Dashboard | Date eyebrow, a greeting with one italic terracotta word, a ledger strip of four figures (Fraunces), the 14-day trend chart, the status breakdown, recent enquiries | `src/admin/pages/Dashboard.*`, `components/TrendChart.*` |
| Leads | The same opening, a ledger strip, one paper card with the filters (two columns on phones), active-filter chips, a forest selection bar, the table (cards below 768 px), pagination | `pages/LeadManagement.*` |
| Lead detail | "Back to leads", the name in Fraunces, the status control; label / value cards, notes, the activity timeline; Delete in a footer bar on phones | `pages/LeadDetail.*` |
| Guidelines | A password dialog on a forest veil, then the four guides as real tabs over one paper panel | `pages/Guideline.*` |

Shared pieces: `PageHeader` (eyebrow, h1, lede, actions), `StatusTag` (a status as swatch + label), `ToolButton` (the kit's round icon control for the admin's glyphs), `AdminIcon` (the admin's line glyphs, drawn like the kit's — no icon is fetched), `AdminLoader`, and `src/surfaces/AdminBootFallback.jsx` (the splash drawn again while the admin's code loads). The admin's root is `div.ia.ia-admin` on the light tone, so every kit component works inside it; `src/admin/styles/admin.css` holds the admin-wide layer (document ground, `--adm-*` layout tokens). MUI components (tables, selects, menus, dialogs, snackbars, tooltips, checkboxes) take their look from `src/theme/muiTheme.js`; style a MUI component there rather than with `sx`.

**Status colours.** Each status has one mark colour in `src/admin/utils/leadStatus.js` — the swatch beside its label, its segment in the breakdown bar, its dot on the timeline; labels stay in the ink colours, so a status is never read by colour alone. The four pipeline stages are one ordinal ramp of the brand terracotta (New is terracotta-700; each later stage is lighter), Converted is green and Not Interested a warm grey. The set was checked with the dataviz palette validator on the paper card (`#FAF7F2`): the ramp's steps are at least 0.06 apart in OKLCH lightness and its lightest clears 2:1; green and grey stay apart under colour-blindness simulation. `src/admin/__tests__/adminRedesign.test.jsx` guards the order and the lightness steps — change a colour only by re-running those checks.

**Frozen, still.** The status keys stored with each lead (`new, contacted, consultation_booked, procedure_scheduled, completed, not_interested`) are never renamed; their labels ("Proposal Sent", "Follow-Up", "Converted", …) are the previous build's wording, unchanged. The lead API (`public/api/**`), the lead record, the credentials (`.env`, `.env.example`) and the admin's ids and accessible names that `admin-walk.js` relies on (`#username`, `#password`, `#remember`, the CSS Module class names it queries) are unchanged; `final-check.js` diffs the API and credential files against the baseline commit.

**Admin-bound values** in shared files — changing one changes the admin:

| Value | What the admin does with it |
|---|---|
| `siteConfig.brandName` ("IN-ARCH") | The top bar wordmark's alt text, the Guidelines lede, one sentence of the SEO Setup guide, the tab title |
| `siteConfig.legalName` | The dashboard's footer line |
| `studio.logos` (`src/data/siteConfig.js`) | The ivory wordmark in the top bar and the index, the ivory lockup on the login |
| `expertiseTitles` (`src/data/expertiseData.js` → the service titles) | The "Interested In" filter list (§3) |
| `seoConfig.pages.admin` (`src/config/seo.js`) | The admin's tab title and `noindex` |
| `getConfig()` (`src/utils/webhookSubmit.js`) | The leads API URL its lead service calls |

**The Guidelines' text.** The four tabs at `/admin/guideline` are `src/admin/pages/guidelineContent/` — one component per tab, styled by the classes `Guideline.module.css` passes in as `styles`. They document this repository (lead storage, SEO, deployment, the code) and restate facts from README.md, this guide and SEO_GUIDE.md: when one of those changes, change the tab too. They name where secrets live, never a value. `admin-walk.js` needs each tab to keep more than 200 characters of its own text.

**Checking a change.** `npm test -- --watchAll=false`, then `node scripts/qa/admin-walk.js` against a PHP-served build (README, "Run it"). To prove a change left the admin's look alone, compare two builds with `node scripts/qa/parity.js --suite admin` (scripts/qa/README.md), using a build of the redesign's commit or later as the reference.

## 10. Adding a page

1. **The page** — `src/pages/<Name>/<Name>Page.jsx` with a `sections/` folder; its root carries `class="ia"`, each section a `data-tone`, and it calls `usePageReady()`. Build it from the kit in `src/components/ui/`, and mark an in-page primary button `data-primary-cta` so the dock steps down while it is in view.
2. **The route** — `src/App.jsx`: a `lazyWithPreload` import and a `<Route path="/<path>" element={lazyRoute(<NamePage />)} />` inside the public shell route, above the `*` catch-all.
3. **The navigation** — `src/data/navigation.js`, if it belongs in the dock, the index overlay and the footer.
4. **SEO** — a `pages.<name>` entry in `src/config/seo.js` and its path in the route map of `src/components/common/SEO/SEOHead.jsx` (without it the page falls through to the 404 entry and is served `noindex`).
5. **The sitemap** — a `<loc>` in `public/sitemap.xml` (`sitemap.test.js` derives the expected list from the route table).

Enquiry buttons call `openLeadModal('<page>-<place>', { service_interest, context: { label } })` from `useModal()`; the `source` string is what the admin shows as the lead's source.

## 11. Measurement

No analytics is installed (owner decision D-18). `src/utils/track.js` pushes five events — `lead_modal_open`, `lead_submit_success`, `lead_submit_duplicate`, `lead_submit_error`, `contact_click` — onto `window.dataLayer` when a tag manager has created it, and otherwise does nothing. Attaching a tag manager (in `public/index.html`) is enough to receive them; one that sets cookies or loads third-party scripts brings consent obligations.
