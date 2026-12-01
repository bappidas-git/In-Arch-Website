# Changelog

All notable changes to this repository. Since `3.0.0` it is the website of **IN-ARCH — In-Arch Architects & Interior Designer**, Patna. The releases below `3.0.0` belong to the previous client's site that was built on the same boilerplate; they are kept as history and describe files that no longer exist.

The format loosely follows [Keep a Changelog](https://keepachangelog.com/).

## [3.2.10] — 2026-12-01 — The sheet's StrictMode test opens it as the site does

A follow-up to 3.2.8, which keeps the enquiry sheet's focus under `npm start`. Nothing changes on the site, in development or in production: one test is made stricter, and the Portal gains a comment.

#### Changed

- **`LeadModal.test.jsx`: the StrictMode test opens the sheet the way the site does**, mounted closed and opened by a button. It checks the heading's focus again once queued work has run, then that Escape gives focus back to the button. It used to open the sheet by re-rendering it and check the focus at once, before the Portal's deferred removal could run. Against a `Portal.jsx` whose removal is never cancelled it passed, and only the Portal test in `overlayHooks.test.jsx` failed. Now both fail, as both already did against a `Portal.jsx` that appends its container again while it is still attached.
- `src/components/ui/Portal/Portal.jsx`: a comment says why the effect appends the container only when it is not already in `<body>`. Appending it again would move it, which removes it for a moment and drops the focus inside it. No code changed.

#### QA

- `npm test -- --watchAll=false`: 60 suites, 636 tests (none new; one made stricter).

## [3.2.9] — 2026-12-01 — The sheet opened from the index overlay gives focus back

On a phone, the enquiry sheet opened from inside the index overlay (Menu, then its "Start a project") left keyboard focus on `<body>` when it closed, in the production build and under `npm start` alike: keyboard and screen-reader users lost their place (WCAG 2.4.3, focus order). The sheet's focus trap gives focus back to the control that had it when the sheet opened, if that control is still visible. Here that was the overlay's own "Start a project", and the overlay closes as the sheet opens, so by the time the sheet closed the button was hidden and inert and focus went nowhere. Every other opener (the dock, the page buttons, the footer) already got focus back.

#### Fixed

- **Closing that sheet puts focus on the dock's Menu button**, the button that opened the overlay and where the overlay's own Escape and Close put it: after Escape, the Close button, a backdrop click, or a browser Back that closes it. From 1024 px, where the dock has no Menu button (a tablet turned while the sheet is open), focus goes to the desktop dock's first control, as the overlay's own close does.
- **Under `npm start` with reduced motion, focus could not come back to the dock at all** (`public/index.html`): not to Menu, nor, already before this release, to the dock's own "Start a project"; and opening the index overlay left focus outside it. The reduced-motion rule there shortened every transition to 0.01ms. The production build's minifier has always rounded that down to 0s, so production had no transitions there; development did, and an element whose parent had just been shown (the dock's buttons as the sheet closed, the overlay's first link as it opened) stayed `visibility: hidden` for one more frame, so the browser refused the focus handed to it. The rule says 0s now, as production has always served it; the built `index.html` is unchanged.

#### Changed

- **`useFocusTrap` takes `fallbackFocus`** (`src/hooks/useFocusTrap.js`): a ref, an element or a function returning one, resolved when the trap closes. It takes focus when the element that had it on opening cannot any more: no longer in the document, hidden, inert, or focus does not land on it. An opener that can still take focus keeps it, and `returnFocus: false` (the index overlay, the lightbox, the Guidelines gate) skips both, so every other trap behaves as before.
- **`openLeadModal(source, { service_interest, context, fallbackFocus })`** (`src/context/ModalContext.jsx`): the sheet hands `fallbackFocus` to its trap (`LeadModal`, through `LeadModalWrapper` in `src/App.jsx`); it is never stored on the lead. Only the index overlay passes one: the function that already chose where its own close sends focus, now shared by both (`src/components/shell/IndexOverlay/IndexOverlay.jsx`).

#### Unchanged

- Where focus goes for every other opener — the dock's "Start a project", the page buttons, the footer — and the lightbox's own return to the photograph that opened it.
- The overlay's own Escape and Close, and the sheet's focus on its heading when it opens.

#### QA

- `npm test -- --watchAll=false`: 60 suites, 636 tests (14 new). New: `src/components/shell/__tests__/IndexOverlay.test.jsx` renders the real `PublicLayout` with the real sheet (`LeadModalWrapper`, now exported from `src/App.jsx` for it), and gives jsdom the two things a browser has and the bug needs, layout (`offsetParent`) and `inert`; `src/hooks/__tests__/overlayHooks.test.jsx` covers `fallbackFocus` (an opener made inert, hidden or removed; a function resolved on close; an opener that can still take focus; no fallback; `returnFocus: false`; a fallback that cannot take focus either). Against the previous code, 8 of the 14 fail; the other 6 pin behaviour that must not change.
- `CI=true npm run build`: compiled successfully. The public main bundle grows by 0.12 kB gzip (172.06 → 172.18 kB). `build/index.html` differs only in the main bundle's name: its reduced-motion rule is byte for byte what it was.
- `scripts/qa/public-walk.js` checks it: after the sheet opened from the index overlay is sent and closed with Escape, focus must be on the dock's Menu button, visible (one new check, 135 in all). Replayed on its own against a build from before this fix, the check fails (focus on `<body>`).
- Against the PHP-served build: `lead-flow.js` 37/37, `public-walk.js` 135/135. Under `npm start`: `lead-flow.js` 37/37.
- In Chromium at 390 × 844 with touch, against the PHP-served build and under `npm start`, each with and without reduced motion: Escape, the Close button, a backdrop click and a browser Back each leave focus on Menu, and Escape after widening to 1100 px leaves it on the desktop dock's "IN-ARCH — home". Before the fix, `<body>` every time. The dock's own "Start a project" gets focus back after Escape, the Close button, a backdrop click and Back in all four setups; under `npm start` with reduced motion it had been `<body>`, and opening the index overlay had left focus outside it.

## [3.2.8] — 2026-12-01 — The enquiry sheet keeps its focus under `npm start`

Under `npm start` only, opening the enquiry sheet ("Start a project", or any other CTA) left the keyboard focus on `<body>` instead of on the sheet's heading. A screen reader did not announce the sheet, and the first Tab started from outside it (the focus trap then brought it in). `scripts/qa/lead-flow.js` failed one check against the development server, "focus is inside the dialog, on its heading" (36/37). The live site was not affected: a production build passed it.

The cause: in development, React's StrictMode runs the effects of every newly mounted component twice, cleaning them up in between, to show effects that cannot be undone. When the sheet opens, only its `Portal` is new; `LeadModal`, whose focus trap has just focused the heading, stays mounted. The Portal's cleanup removed its container from `<body>` and its second run put it back. Taking the focused heading out of the page dropped the focus, and nothing ran again to restore it.

#### Fixed

- `src/components/ui/Portal/Portal.jsx`: the container is removed one microtask after the Portal's layout effect is cleaned up, and not at all if the effect has run again by then. StrictMode's cleanup and second run come back to back, so the overlay now stays in the page; a real unmount still removes the container before anything is painted. The container is still attached in a layout effect, before any overlay hook (`useFocusTrap`, `useScrollLock`) runs.

#### Unchanged

- Production behaviour. The index overlay and the lightbox did not lose focus under `npm start` either: the index overlay's Portal stays mounted, and the lightbox mounts together with its own focus trap, which runs again after StrictMode's cleanup. The sheet opened from inside the index overlay did lose it, and no longer does.

#### QA

- `npm test -- --watchAll=false`: 59 suites, 622 tests (2 new). `src/components/common/LeadModal/__tests__/LeadModal.test.jsx` opens the sheet under `<React.StrictMode>` and expects the focus on its heading; `src/hooks/__tests__/overlayHooks.test.jsx` does the same for a Portal whose focus trap stays mounted, and checks that one container is attached and that it is removed on close. Against the previous `Portal.jsx`, both fail with the focus on `<body>`.
- Under `npm start`, in Chromium: `lead-flow.js` 37/37 at 390 and 1440 px (before: 36/37 at 390 px). The focus lands on the heading when the sheet opens, from the dock at 390 and 1440 px or from inside the index overlay, and stays there; before, it was on `<body>` in all three. The index overlay, the lightbox and the Design Lab's demo dialog take and return focus as before.
- Against the PHP-served build: `lead-flow.js` 37/37 at 390 and 1440 px, `public-walk.js` 134/134.

## [3.2.7] — 2026-12-01 — Enquiries and the admin when PHP is not running

The owner's screenshots: the enquiry form said "Your enquiry has not been sent", and the dashboard and the leads page "Couldn't load the enquiries. Unexpected token '<', "<?php /* ="... is not valid JSON". Reproduced exactly, text for text, with `npm start`: Create React App's development server cannot run PHP. It served `public/api/leads.php` as a file — its source code, HTTP 200 — to the admin's `list` call, and answered the form's POST with 404. The same happens wherever the site is served without PHP: `serve -s build` (Create React App's own suggestion after a build), static hosts such as Netlify, Vercel or GitHub Pages, and an Apache or LiteSpeed host that does not run PHP for the domain — on cPanel, typically after the uploaded `.htaccess` replaced the one that held the host's PHP handler block. The lead store itself is sound: where PHP runs, an enquiry is stored and the admin loads it.

#### Fixed

- **`npm start` answers the lead API.** `src/setupProxy.js` — which Create React App loads into its development server only; it is never built or deployed — mounts `scripts/dev-leads-api.js` at `/api/leads.php`. It takes the requests and gives the answers of `leads.php`: `health`, `list`, `create` (bodies over 64 KB refused; a repeated `lead_id` or mobile answered as a duplicate and not stored), `update` (notes and activity merged as a union), `delete`, the admin key from the header, the query or the body. Development leads go to `dev-data/leads.json`: git-ignored, and outside `public/`, so `npm run build` never copies them into `build/`. The form and the admin now work under `npm start` with no PHP installed; `scripts/qa/api-check.js` passes 14/14 against it, as against PHP.
- **An enquiry counts as stored only when `leads.php` says so.** The form, the admin's writes and the CSV import took any 2xx answer as done. A host that answers the POST with 200 and the file — measured here with a static server that does not run PHP — showed "Thank you, …" for an enquiry that was never saved. They now require `leads.php`'s own JSON with `success: true` (`src/utils/leadsApiAnswer.js`). Anything else is a failure: the visitor is offered "Try again", WhatsApp and Call, and the reason goes to the browser console.
- **The admin says what went wrong instead of "Unexpected token '<'".** A list, a save or an import answered with something other than `leads.php`'s JSON is explained with its fix (`src/admin/utils/leadsApiProblem.js`, in the admin's chunk only): `leads.php`'s code ("The server sent back the code of api/leads.php instead of running it: PHP is not running for the lead API" — a host with PHP 7.4+, cPanel's MultiPHP Manager, the health URL to check), a 405 (the file served instead of run), a 404 or the site's page (`build/api/` or `.htaccess` not uploaded), PHP's own error output (a PHP older than 7.4), the host's error page, an empty answer. Under `npm start` the advice is to restart it. A 200 without the list of leads is an error too — never an empty inbox — and the API's own refusals keep their reason ("Server returned 500 — Lead store unreadable", where it read "Server returned 500").

#### Added

- `npm run build` ends by saying where `build/` has to be served — where PHP runs `api/leads.php`, not `serve -s build`, which Create React App suggests just above it and which cannot (`scripts/build.js`).
- `public/.htaccess`: a note at the top. Uploading it replaces the web root's `.htaccess`; keep the host's PHP handler block (cPanel's `# php -- BEGIN cPanel-generated handler, do not edit` … `END`) by copying it to the top, or choose the domain's PHP version again in MultiPHP Manager, which writes it back. Comments only: no rule changed.
- README (Hot reload; Lead storage; Deployment: "Keep the host's PHP lines" and "Check the lead API after every upload", a table of what `/api/leads.php?action=health` shows and the fix for each), CUSTOMIZATION_GUIDE.md §8, `scripts/qa/README.md`, and the admin's Guidelines (Deployment: a note before section 5 and checklist row 4; For Developers: the commands and the development lead API) say the same.

#### Unchanged

- `public/api/leads.php`, its requests and answers, and `.env`. Run with every PHP error displayed, `leads.php` prints no warning into its JSON, normal or malformed requests alike.
- The live site changes only once it is rebuilt and `build/` uploaded — and the host has to run PHP for `api/leads.php`: no code can do that part.

#### QA

- `npm test -- --watchAll=false`: 59 suites, 620 tests (35 new). New: `src/__tests__/devLeadsApi.test.js` (the development API over real HTTP, and `setupProxy`), `src/utils/__tests__/leadsApiAnswer.test.js`, `src/utils/__tests__/webhookSubmit.test.js`, `src/admin/utils/__tests__/leadsApiProblem.test.js`, `src/admin/utils/__tests__/leadServiceApiAnswer.test.js`, `src/admin/__tests__/phpNotRunning.test.jsx`. Against the previous `webhookSubmit.js` and `leadService.js`, 12 of the 13 new form and admin tests fail. The admin tests' fetch stand-ins now carry `text()`, as a real response does.
- `CI=true npm run build`: compiled successfully. The public main bundle grows by 0.41 kB gzip; the explanations live in the admin's chunk.
- Against the PHP-served build: `api-check.js` 14/14, `lead-flow.js` 37/37, `admin-walk.js` 62/62, `public-walk.js` 134/134.
- Under `npm start`, in Chromium: an enquiry from the Home hero's "Start a project" sheet and one from `/contact` are stored ("Thank you, …"), the dashboard and the leads list show them, and the console is clean. Before the fix, the same steps gave the owner's two screenshots word for word.
- Against a static server that answers every method with the file, as a host without PHP does: before, "Thank you" for an enquiry that was not saved and the parse error in the admin; after, "Your enquiry has not been sent" with WhatsApp and Call, and the admin's explanation.

## [3.2.6] — 2026-11-30 — The admin login says which build it is

The owner was refused again with the right login (`inarchadmin` / `admin@123`), after 3.2.5 had set it. Checked again from a clean install: a build of 3.2.5 compiles exactly that pair into the admin and accepts it in Chromium, so the admin that refused it was built with other values: a site not rebuilt and re-uploaded, an `npm start` started before `.env` changed, or a build machine whose shell or git-ignored `.env.*.local` file overrides `.env`. Nothing on screen or in the build said which, either time. This release makes the build's login visible before and after the upload, and stops the builds that cannot work. The credentials themselves are unchanged.

#### Added

- **The build line on the login.** `/admin/login` shows the date and commit of the build under the copyright line ("Built 30 Nov 2026, 09:38 pm · 5d57bc0", in the viewer's time zone; `src/admin/utils/buildInfo.js`). No line, or an older date, means the site serves an older build — and expects that build's login. Nothing changes on the public pages: the line lives in the login's own chunk.
- **`npm run build` checks the login it compiles in** (`scripts/build.js`, which then runs `react-scripts build` unchanged, arguments passed through). It resolves `REACT_APP_ADMIN_USERNAME` / `_PASSWORD` with Create React App's own loader and prints the username and where each value comes from, never the password. It stops when either is missing or empty (that admin refuses every login), or when `$` expansion would change one (a literal `$` is `\$`). It warns when the shell, `.env.production.local`, `.env.local` or `.env.production` overrides `.env` with another value. Then it stamps the build (`REACT_APP_BUILD_TIME`, `REACT_APP_BUILD_COMMIT`; the commit is left out outside git).

#### Fixed

- **Spaces around a typed login refused it.** A password pasted with a trailing space, or a username autofilled with one, showed "Invalid username or password". `validateCredentials` now compares the username and password without the spaces, tabs or line breaks around them (a space inside a value still counts, and the username's case still matters), and the session stores the username without them.
- A configured username or password of spaces only counted as set, so a typed run of spaces matched it. It now counts as empty: no login.

#### Changed

- `package.json`: `build` is `node scripts/build.js`.
- README (scripts, tree, environment variables, deployment: "Check what is live after every upload"), CUSTOMIZATION_GUIDE.md §8 ("When the right login is refused": three checks), and the admin's Guidelines (Deployment §1 and §6; For Developers: the tree, the variables, the commands) say the same.

#### Unchanged

- `.env`: the login stays `inarchadmin` / `admin@123`; the leads key and the Guidelines tab's password are untouched. As with every change to the admin, the live site takes this one once it is rebuilt and `build/` is uploaded again.

#### QA

- `npm test -- --watchAll=false`: 53 suites, 585 tests (10 new: `adminAuth.test.js`, `buildInfo.test.js`, `src/admin/__tests__/adminLogin.test.jsx`, the first test to render the login screen). Run against 3.2.5's login code (`adminAuth.js`, `AdminAuthContext.jsx`, `AdminLogin.jsx`), four fail: spaces around the login, a configured value of spaces only, signing in through the screen with spaces, and the build line.
- `scripts/build.js` in a scratch project: the committed `.env` builds; no `.env`, an empty password and a password of spaces stop the build; an override from `.env.local` or the shell is reported, one with the same value is not; an unescaped `$` stops the build and `\$` builds.
- Against the PHP-served build in Chromium: the build line shows at 1920 and 390 px without overflow; `inarchadmin` / `admin@123` signs in, with spaces around either value too, and the stored username is `inarchadmin`; a wrong password and the previous username are refused; Home, About, Expertise, Portfolio and Contact download no file that holds the password. `admin-walk.js` 62/62.
- `parity.js --suite admin` will report the login screen as different from an earlier build: the build line is that difference.

## [3.2.5] — 2026-11-30 — Admin password set to the owner's choice

The owner reported that the admin's credentials were not accepted, and asked for the password `admin@123`. Nothing in the code refuses a correct login: `validateCredentials` compares what is typed, exactly (case and spaces included), with the values compiled in from `.env` at build time, and a build of this commit accepts them. A refused login therefore means the deployed build was compiled with values other than the ones typed — most likely a site not rebuilt and re-uploaded since 3.2.4, which still expects the previous client's `dulecyadmin` login.

#### Changed

- **Admin password** (`.env`): `REACT_APP_ADMIN_PASSWORD` is `admin@123`, at the owner's request; the username stays `inarchadmin`. It is shorter than the 16 characters CUSTOMIZATION_GUIDE.md §8 recommends and, like every value in `.env`, readable in this public repository and in the admin's JavaScript (README, "Know before going live").
- As with every `.env` change, the live admin takes it only once the site is rebuilt (`npm run build`) and the contents of `build/` are uploaded again. A browser still signed in keeps its session until it expires.

#### Unchanged

- `REACT_APP_LEADS_ADMIN_KEY` and the Guidelines tab's own password.

#### QA

- `npm test -- --watchAll=false`: 51 suites, 575 tests.
- Against the PHP-served build: `inarchadmin` / `admin@123` signs in and the top bar reads `inarchadmin`; the 3.2.4 password, the previous client's login, the old fallback and `INARCHADMIN` are refused and store no session. No file under `build/` holds an earlier password, and no public page checked (Home, About, Expertise, Interior Design, Portfolio, a case study, Contact) downloads a file that holds the new one. `admin-walk.js` 62/62.
- `final-check.js`'s `frozen` step reports `.env` and `.env.example` changed since its baseline commit, as it has since 3.2.4: the credentials were changed on purpose.

## [3.2.4] — 2026-11-30 — Admin login rotated for IN-ARCH

The admin still signed in with the previous client's credentials (`dulecyadmin`). They are replaced. As with every `.env` change, the live admin takes them only once the site is rebuilt and redeployed.

#### Changed

- **Admin username and password** (`.env`): `REACT_APP_ADMIN_USERNAME` is `inarchadmin` (it shows in the admin's top bar and menu) and `REACT_APP_ADMIN_PASSWORD` a new 24-character random value. `.env.example` suggests the same username. The repository is public, so, like every value in `.env`, the new password can be read there (README, "Know before going live").
- Browsers signed in before the redeploy stay signed in until their session expires (24 hours, or 30 days with "Remember me"). To end them now, sign out there or clear the site's `admin_auth` local-storage entry (CUSTOMIZATION_GUIDE.md §8).

#### Removed

- **The built-in fallback login** `dulecyadmin` / `Dulecy@Admin2026` in `validateCredentials` (`src/admin/utils/adminAuth.js`). It was public in this repository and took over whenever a build lacked either variable or had it empty — `.env.example` ships the password empty. Such a build now accepts no login; CUSTOMIZATION_GUIDE.md §8 says both values are required.

#### Unchanged

- `REACT_APP_LEADS_ADMIN_KEY` (rotating it needs the same key on the server in the same deploy, CUSTOMIZATION_GUIDE.md §8) and the Guidelines tab's own password.

#### QA

- `src/admin/utils/__tests__/adminAuth.test.js` (new) fails on the previous code. `npm test -- --watchAll=false`: 51 suites, 575 tests (3 new).
- Against the PHP-served build: `admin-walk.js` 62/62. The new login signs in and the top bar reads `inarchadmin`; the previous login, the old fallback and both mixed pairs are refused and store no session; no file under `build/` holds an old value, and the public home page downloads no file that holds the new password.

## [3.2.3] — 2026-11-30 — Website and admin, function by function

A check of every function and form on the public site and in the admin, by hand in a browser against the PHP-served build and with the QA suites. Each defect below was reproduced first, then fixed with a test that fails on the previous code.

#### Fixed — public site

- **A phone number typed with its country code was stored wrong.** The phone field caps its value at 10 digits on every keystroke, so "+91 98765 43210" (or "919876543210") typed key by key became `9198765432` — 10 digits starting with 9, so it passed validation and was stored. Pasted and autofilled numbers were fine. While a number that begins with 91 is typed, an eleventh digit is now kept and the prefix dropped at the twelfth (`normalizeMobileInput`, `src/utils/validators.js`); a stray eleventh digit stays visible and is flagged instead of being cut silently.

#### Fixed — admin

- **CSV import.** Each line was split on every comma, so one value with a comma — a name like "Sharma, Rakesh", an organisation, a note — shifted every later column (the mobile became the name, the status an interest); doubled quotes stayed doubled and a quoted line break split the row. The import now parses CSV properly (`parseCSV`), turns the exported notes back into notes (they were stored as a string), accepts a status key or label, stores a mobile as its 10 digits, refuses a file with no Name / Mobile / Email column, and counts what the server answered: a row it already holds is a duplicate and one it refuses is reported, where every row used to count as imported.
- **CSV export** starts with a UTF-8 byte-order mark (Excel showed a Devanagari name or "₹" as mojibake) and carries the **Message** — the dashboard's export is the store's backup, and it lost every enquiry's message. The column is last, so the others keep their places.
- **Leads list — selection.** The header checkbox compared counts, so after selecting page 1, page 2 read "all selected" and unticking it dropped page 1's selection; it now reflects the leads on the page. A lead that a filter or search hides leaves the selection — "Delete selected" could delete leads that were not on screen.
- **Leads list — paging.** Deleting the last lead of the last page left an empty table ("21–20 of 20"); the page stays in range, without an empty frame.
- **Custom date range.** "YYYY-MM-DD" was read as UTC midnight — 05:30 in India — so leads from the first few hours of the start day were left out (and west of UTC the range ended a day early). It is read as local calendar days; the two dates bound each other and the chip names them.
- **Loading and failures.** Until the first sync answered, the dashboard read "0" and "No enquiries yet", and a lead's page read "Lead not found — doesn't exist or has been deleted" (on a slow connection, for seconds); when the sync failed (a server error, a key mismatch) they stayed that way with no word of the error. The admin now shows a loader until the store has loaded and the reason, with "Try again", when it cannot be read (`useLeadSyncState`, `SyncNotice`).
- **A save the server refused looked saved.** A status change, note or delete answered with an HTTP error was reported as done and silently reverted on the next poll. Every write's answer is now checked: a failure is reported and the lead is read back from the server (`onLeadWriteFailed`).
- **A poll could undo a fresh change.** A list answer that left before a status change arrived after it and put the old status back for up to 15 seconds. A list answer overtaken by a write is set aside, and the cache is re-read once the last write settles — which `callLeadsApi`'s own comment already promised.
- **"Lead deleted"** from a lead's page never appeared (it was set as the page unmounted); the leads list shows it. The delete dialog no longer flashes "Delete 0 leads?" while it closes.
- **"Remember me" did nothing** (stored, then ignored). It now keeps the session for 30 days; without it a session lasts 24 hours, as before. A session also ends when it expires while the panel is open, signing out in one tab signs out the others, and a browser that refuses local storage can still sign in.

#### QA

- `scripts/qa/lead-flow.js` still filled the admin login by placeholders the redesign removed and stopped at the admin step (32/33); it uses the fields' ids. `admin-walk.js` expects the export's byte-order mark and Message column, and mirrors the local-day date range.
- `npm test -- --watchAll=false`: 50 suites, 572 tests (25 new). Against the PHP-served build: `api-check.js` 14/14, `lead-flow.js` 37/37, `admin-walk.js` 62/62, `public-walk.js` 134/134.

## [3.2.2] — 2026-11-30 — The previous admin's logo cut retired

Housekeeping after the admin redesign (3.2.0), which draws its wordmark and lockup with the kit's `Logo` from `studio.logos`. Nothing visible changes.

#### Removed

- `siteConfig.logo` and `LOGO_SIZE` (`src/data/siteConfig.js`), which no screen read any more, and the file they described, `public/images/brand/inarch-admin-logo-1351.png` — the 1351 × 200 dark-ink wordmark that prompt 15 cut for the previous admin.
- Its build step in `scripts/build-brand-assets.js`: the `ADMIN_WORDMARK` box, the job, and the `band`, `edges` and `artHeight` options that only that job used. The script is its prompt 02 version again; `npm run build:brand` re-cuts the eight remaining files byte for byte unchanged.
- The content test's check of that file and its size. The test keeps `brandName` and `legalName`, which the admin prints.
- Its mentions in `CUSTOMIZATION_GUIDE.md` (§7, §9) and the README's project structure.

## [3.2.1] — 2026-11-30 — The admin's Guidelines, rewritten for IN-ARCH

The four tabs at `/admin/guideline` still documented the previous client's site — owner decision D-20 had kept their text through the rebuild: its domain, its red palette and type, stylesheets and animation hooks that no longer exist, ten consulting services and a five-page site. They now document this repository, every fact checked against the code (`public/api/leads.php`, `src/admin/utils/`, `src/styles/inarch/tokens.css`, `src/admin/styles/admin.css`, `src/theme/muiTheme.js`, `public/.htaccess`, `package-lock.json`) and the docs.

#### Changed

- **Lead Storage**: the shared store and how the admin syncs with it; the duplicate rule (phone required, a repeated number not stored — D-19); the 21 keys and the four additive ones; the six statuses with the keys stored for them; the server's key resolution and `health` diagnostic; the write lock; the CSV export and import as they actually behave.
- **SEO Setup**: the two layers; every route's title and structured data; what is deliberately not claimed; the share image and icons; the sitemap's 13 URLs and `robots.txt`; the domain, not known yet (D-05), and `set-site-url`; the post-launch steps; the measurement hook (D-18).
- **Deployment**: the build; what to upload and what never to; the shipped `.htaccess`, part by part; rotating the key and diagnosing a 401; first deploy, redeploys, the checks only the live Apache host can answer; what is still open before launch.
- **For Developers**: versions from the lockfile; the current tree; the data layer; the IN-ARCH tokens and the admin's layer; `src/motion/`; the enquiry flow; the admin's architecture; the environment variables; the contracts not to break.

Each tab keeps its structure, its `styles` classes and its first heading. The tabs name where a secret lives, never its value. The Guidelines password and the admin username are unchanged: they remain owner actions.

#### QA

- `npm test -- --watchAll=false`: 47 suites, 547 tests. `CI=true npm run build`: "Compiled successfully" (warnings would fail it). `admin-walk.js` against the PHP-served build: **62/62** — the four tabs hold 9,349, 10,324, 12,150 and 17,669 characters of distinct text. No page-level horizontal overflow on any tab at 390 or 1440 px; every code block or table that scrolls sideways on a phone is reachable by keyboard.
- `parity.js --suite admin` against a build from before this change reports the four Guidelines tab captures as different: that difference is this change.

## [3.2.0] — 2026-11-30 — The admin panel and its login, on IN-ARCH

The admin at `/admin` was the previous build's admin — Dulcey's black and red, Archivo from Google Fonts, Iconify icons — kept frozen while the public site was rebuilt. It now stands on the IN-ARCH design system, screen by screen. **Behaviour is unchanged:** `scripts/qa/admin-walk.js` passes all 62 checks (login rules, the dashboard's figures against the store, every filter, sort and page size, bulk actions, CSV export and re-import, notes, status changes, the Guidelines gate, cross-tab updates, polling, the phone layout). Before / after screenshots: [`prompts/evidence/admin-redesign/`](prompts/evidence/admin-redesign/).

#### Changed

- **Login.** A forest brand panel — the studio's "arches" photograph under a forest veil, the ivory lockup, "Every enquiry, *in one place.*" — beside an ivory form built from the public enquiry form's own fields and "wipe & swap" button, with a show-password toggle and the kit's error notice. Every text box on the photograph meets WCAG AA on its lightest pixel at five widths.
- **Navigation.** A sticky forest top bar: the ivory wordmark, label-style links with the dock's terracotta "current page" dot, the user and "Log out". Below 1024 px a "Menu" button opens a full-screen forest index (numbered rows, focus trap, Escape, scroll lock), echoing the public site's index overlay. A skip link leads to the content.
- **Dashboard.** A dated eyebrow and a greeting in Fraunces; the key figures as one ledger strip; the 14-day trend as square terracotta bars with hairline gridlines, a hover / keyboard tooltip and a table twin for screen readers; the status breakdown as a segmented bar with a labelled legend (count and share); recent enquiries as a table or, on phones, cards that open the lead.
- **Leads, lead detail, Guidelines** in the same language: paper cards on ivory, hairlines, 2 px radii, uppercase labels, Fraunces headings; a forest selection bar; statuses as a swatch plus label; the Guidelines gate is now a real dialog and its four guides real tabs (arrow keys).
- **Status colours** (`src/admin/utils/leadStatus.js`): the four pipeline stages are one ordinal ramp of the brand terracotta, Converted green, Not Interested a warm grey — validated for contrast and colour-blind separation on the card surface. Keys and labels are unchanged.
- **MUI is dressed in IN-ARCH** (`src/theme/muiTheme.js`, rewritten): fields, selects, menus, chips, checkboxes, the table, pagination, dialogs, tooltips and snackbars; MUI's own icons are swapped for the IN-ARCH line glyphs.
- **Fonts and icons.** The admin uses the self-hosted Fraunces and Manrope (preloaded like the public site's) and draws its own line icons: it no longer contacts Google Fonts or the Iconify API. `@iconify/react` is no longer a dependency. The admin's first paint, toolbar colour (`#161E19`) and boot screen (the IN-ARCH splash, drawn again while its code loads) are IN-ARCH's.

#### Fixed

- **The dashboard and the leads list no longer open on "0 leads" right after login.** The layout and the page each synced the store on mount, and whichever finished second saw no change of its own and never re-rendered. A sync that changes the cache now tells every view in the tab (`src/admin/utils/leadService.js`). The walk's "known race" has not been seen since.
- **Phones: the leads filters.** The search field's flex basis became a 240 px blank gap in the column layout and the selects were not full width; they are now a two-column grid.
- **Accessibility**: the four filter selects have accessible names; the table's checkboxes keep a 36 px target; the sort labels a 44 px one; no admin text is set below 12 px; code blocks and wide tables that scroll sideways can be reached by keyboard. An audit of every admin screen at eight viewports and under reduced motion finds no horizontal overflow, no serious or critical axe violation and no page error.

#### Removed

- The previous admin's six legacy stylesheets (`src/styles/variables.css`, `global.css`, `animations.css`, `responsive.css`, `dulcey.css`, `src/App.css`) and the unused `ThemeContext`. The admin's own layer is `src/admin/styles/admin.css`.

#### QA

- `final-check.js`'s frozen-file guard now covers the lead API and the credentials only; the admin's UI is proven by `admin-walk.js`. `parity.js` compares font requests between two builds instead of failing on any (both surfaces use the IN-ARCH faces) and finds either admin's menu. New tests: the status palette, `StatusTag`, the trend chart, the sync notification (`src/admin/__tests__/adminRedesign.test.jsx`); the boot-screen, surface and `index.html` tests follow the redesign. 547 unit tests.

## [3.1.0] — 2026-11-30 — Website audit: images, data safety, polish

A full audit of every page, route and interaction at ten widths (320–2560 px), with the fixes below. The evidence and the reasoning are in [`audit/`](audit/01_WEBSITE_AUDIT.md) (audit, fixes, testing report, production readiness, before/after screenshots).

#### Fixed

- **The lead store no longer loses enquiries when requests overlap** (`public/api/leads.php`). On a parallel server, 20 simultaneous enquiries all answered "success" and only 2–4 were stored; the admin's bulk status change and CSV import lost most of their writes. Every write now holds one exclusive lock from read to save, `list` a shared one; saves are atomic; an unreadable store is never overwritten; `create` bodies over 64 KB are refused (413). Same requests, same responses. New check: `scripts/qa/api-concurrency.js`.
- **CSV formula injection** in the admin's lead export (`src/admin/utils/leadService.js`): cells starting with `=`, `+`, `-`, `@`, tab or CR are prefixed with an apostrophe; the import removes it. No visible change. Covered by `src/admin/utils/__tests__/leadServiceCsv.test.js`.
- **React Router 7.12.0 → 7.18.7** (patch-level within 7.x) for its high-severity advisories, including open redirects in `<Link>` / `useNavigate`; `@babel/runtime` refreshed to 7.29.16. Nothing vulnerable ships in the browser bundle any more.
- **The masthead aligns with the page column at every width** — at 1920 the logo stood 120 px left of the content (440 px at 2560).
- **Older engines:** the lead sheet's height cap, the lightbox's image box and the landscape display-type caps fall back to `vh` where `svh` is unknown (they were left uncapped, or headings fell to body size); the dock keeps its solid ground on Safari 15.4–16.1 (blur but no `color-mix()` made it transparent).
- **320 px:** the dock's and the index overlay's "Start a project" stay on one line; a separator dot no longer leads a wrapped line in the Home hero's meta or the Studio experience rows.
- `public/.htaccess`: security headers (nosniff, Referrer-Policy, frame protection, Permissions-Policy), AVIF in the `mod_expires` fallback, the previous client's name out of its header. The lead store's generated `data/.htaccess` works on Apache 2.4 without `mod_access_compat`.
- `public/manifest.json`: an installed app may rotate (`orientation: any`), as the site itself does.

#### Changed

- **Images.** Five editorial placements whose client photograph did not hold up in place now use licensed Unsplash photographs: the Home hero (a murky frame whose wall sockets, switch plate and cable showed on large screens) and opening statement (an empty corner under a ceiling fan), the Studio band (wide-angle distortion, a fan blade across it) and philosophy panel (a ceiling-fan close-up), and the Contact panel (a dim corner). They are architecture, light and material studies; **every image of the studio's work — portfolio, case studies, selected work, room stories, material board — is still the client's own**, and a test enforces it. Sources in `stock images/` (`npm run fetch:stock`), credits in `src/data/credits.js` and `public/images/inarch/CREDITS.md`, new file names (`-v2-`) for the immutable cache. The hero and Studio band now reach 2560 px. The share image (`og-image.png`) follows the new hero.
- **The Home hero's veil** was re-tuned for the new photograph by measurement — the lightest alphas that keep every text box at WCAG AA on its lightest pixel from 320 to 2560 px (`scripts/qa/photo-contrast.js`, new).
- `scripts/qa/final-check.js` runs the contrast check; its frozen-file guard leaves out the two deliberately changed files above.

## [3.0.0] — 2026-11-30 — The IN-ARCH website

The public site was rebuilt for **IN-ARCH: In-Arch Architects & Interior Designer** through the twenty prompts in [`prompts/`](prompts/00_INDEX.md); [`prompts/BUILD_LOG.md`](prompts/BUILD_LOG.md) records each session and [`prompts/FINAL_REPORT.md`](prompts/FINAL_REPORT.md) the final evidence and the go-live list.

- **Six pages and seven case studies** — Home, Studio (`/about`), Expertise, Interior Design, Portfolio and Contact, the case studies at `/portfolio/<slug>`, and a 404 — in a warm editorial design (ivory, espresso, forest, one terracotta accent; Fraunces and Manrope, self-hosted), led by the client's own photographs, with every fact taken from the client's document. `/industries` forwards to `/portfolio`.
- **A new shell** — a masthead that scrolls away, the floating "Index Dock" at every width, a full-screen index overlay, page curtains, route announcements; quiet under reduced motion.
- **One lead form**, inline on Contact and in a sheet that every call to action opens with its own context. Phone required, email optional. The lead contract, the PHP store and the admin's reading of it are unchanged.
- **The admin** works exactly as before; only its logo, the brand name beside it, its "Interested In" list (the seven services) and the boot splash and tab icon changed. Its legacy stylesheets, fonts and MUI now load only on `/admin` URLs.
- **Search and performance** — per-page titles, descriptions and one JSON-LD graph per page, a generated static fallback, a sitemap from the route table, `set-site-url.js` for the domain; responsive AVIF / WebP / JPEG derivatives; Core Web Vitals measured on a throttled phone.
- **QA** — `scripts/qa/`: public check, device matrix, public walk, lead flow, admin walk, API check, performance check and the admin parity proof, run together by `final-check.js`; 531 unit tests.

### Prompt 01 — Design system, tokens and motion foundation (2026-11-27)

Foundation only. **Every existing page and every admin screen is unchanged**: they are pixel- and style-identical to the baseline commit `cc2fc52`, and `scripts/qa/parity.js` proves it.

#### Added

- **Design tokens** in `src/styles/inarch/`: colour, type scale, space, layout, motion and layers, all `--ia-*` on `:root`. Two metric-matched fallback faces sit in `fonts.css`.
- **A scoped base layer** (`base.css`). It applies only inside an element with the class `ia`, and it cancels the legacy global rules that would otherwise leak in. `type.css` provides the `.ia-t-*` type classes; `layout.css` provides the container, the 4/8/12 grid, sections, bleed, measure and visually-hidden helpers.
- **Self-hosted fonts.** Fraunces (roman and italic, variable `opsz` and `wght`) and Manrope (variable `wght`) are three Latin WOFF2 files in `public/fonts/`, with their SIL OFL licences. They are declared in `<style id="ia-fonts">` in `public/index.html`, and they are inert on every existing page.
- **The surface attribute.** `<html data-surface="public | admin">` is set by the first inline script and kept in step with the router by `src/surfaces/SurfaceManager.jsx`.
- **Motion foundation** in `src/motion/`. `useMotionScope()` drives every `data-m` effect (`rise`, `lines`, `shutter`, `rule`, `fade`, `data-m-parallax`, `data-m-delay`, `data-m-now`) from one `useGSAP` + `gsap.matchMedia()` scope. It does nothing under reduced motion. `src/motion/` also holds the GSAP motion tokens and `useReducedMotion()`.
- **The Design Lab** at `/__lab`, development only. It shows swatches with live contrast on four tones, the live type scale against the contract, fallback-font matching, the spacing scale, a grid overlay and a replayable demo of each motion effect. Its section registry is `src/lab/registry.js`. A production build contains no Lab chunk.
- **QA tooling:**
  - `scripts/dev-router.php` serves a build with the PHP lead API on one origin.
  - `scripts/qa/public-check.js` (`npm run qa:public`) checks routes × widths for console errors, failed requests, overflow, axe and tap targets.
  - `scripts/qa/parity.js` (`npm run qa:parity`) compares two builds with a frozen clock, seeded leads, a pixel comparison and a computed-style digest.
  - `scripts/qa/README.md` documents all three.
- **Tests:** `src/setupTests.js`, the token and scope contract test, and the `getSurface` test.
- **devDependencies:** `axe-core`, `@fontsource-variable/fraunces`, `@fontsource-variable/manrope`, `@testing-library/react@14`, `@testing-library/jest-dom`, `@testing-library/user-event@14`. No runtime dependency changed.

#### Changed

- `src/index.js`: one import of `./styles/inarch/index.css`, placed after `App`.
- `src/App.jsx`: renders `<SurfaceManager />` and adds the development-only `/__lab` route.
- `public/index.html`: one statement in the first inline script, and the `ia-fonts` style block.
- `.gitignore`: adds `/qa-artifacts/`.

### Prompt 02 — Brand assets, content model and image pipeline (2026-11-27)

Assets and data only. **No live page or admin screen changes**: nothing new is imported by an existing page or by the shell, and `scripts/qa/parity.js` proves it against `cc2fc52`. Everything is shown in the Design Lab's new "Assets & content" section.

#### Added

- **Brand files** in `public/images/brand/`: the full lockup (1600 and 800 px), the wordmark without its descriptor (1383 × 200) and the "IA" monogram (266 × 190), each on light and on dark. They are trimmed from `logos/` by `scripts/build-brand-assets.js` (`npm run build:brand`), with the ink kept exact, and the script checks its own output.
- **Photograph pipeline.** `scripts/image-specs.js` is the crop table as data; `scripts/build-images.js` (`npm run build:images`) writes 50 keys × their widths × AVIF / WebP / JPEG (501 files) to `public/images/inarch/`, plus `src/data/imageManifest.json` and the Lab's byte report. One grade for all files: saturation × 0.94 and sharpen σ 0.5. Each key has a blurred placeholder under 700 bytes. Re-running the script changes nothing, and it refuses to overwrite an immutable file. Every crop was checked by eye and keeps out a person, a photographer's reflection, loose cables, clutter and air-conditioners.
- **Icons:** 15 static line icons and 8 animated (Lottie) icons, generated by `scripts/build-icons.js` (`npm run build:icons`). Strokes use `currentColor` and the accent `--ia-accent-display`; the animated icons re-tint per tone through their layer classes. They were drawn in-house because Icons8 was unreachable from the build session.
- **Illustrations:** four unDraw illustrations (not found, enquiry sent, nothing here, something broke), recoloured to the brand by `scripts/recolour-illustrations.js`.
- **Content model** in `src/data/`, every fact from `details of in-arch.pdf`:
  - `services.js` (seven services, `e01`–`e07`, plus `serviceTitles` and `SOMETHING_ELSE`);
  - `process.js` (seven steps, four phases);
  - `faqs.js` (eight, with topics);
  - `studioContent.js` (about, vision, mission, philosophy, differentiators, the principal, and the home, contact and CTA lines);
  - `interiors.js`;
  - `projects.js` (six categories, seven unverified projects built from the client's photographs);
  - `credits.js` and `public/images/inarch/CREDITS.md`;
  - `images.js` (`image(key)` with alt text).
- **`studio`** in `src/data/siteConfig.js` (additions only, also attached as `siteConfig.studio`), with `studioTelHref`, `studioWhatsAppHref()`, `studioMailHref` (null while no email is supplied), `studioMapsHref`, `studioAddressLines`, `studioHoursLabel` and `studioUrl()`.
- **Tests:** `src/data/__tests__/content.test.js` (25 tests).
- **Dependency:** `lottie-web` 5.13 (MIT). Only the Lab loads it so far, through a dynamic import.

#### Changed

- `src/lab/registry.js`: the "Assets & content" section.
- `package.json`: the `build:brand`, `build:images` and `build:icons` scripts.

### Prompt 03 — Core UI primitives (2026-11-27)

The component kit every later prompt builds from. **No live page, shell component or admin screen changes**: nothing outside the kit, the Lab and the tests imports it, the production `main` JavaScript is byte-for-byte the size it was after prompt 02, and `scripts/qa/parity.js` proves both surfaces identical to `cc2fc52`. Everything is shown in the Design Lab's new "Primitives" section.

#### Added

- **`src/components/ui/`**: one folder per primitive and a barrel, `index.js`.
  - Layout: `Container`, `Grid` + `Col` (placement per breakpoint, written as custom properties), `Section`, `Stack`.
  - Type: `Eyebrow`, `Heading` (one `<em>` accent; development warnings), `Text`, `Lede`, `VisuallyHidden`.
  - Actions, the "wipe & swap" family: `Button` (primary, secondary, ghost; lg / md; disabled, aria-disabled, loading, magnetic), `TextLink`, `IconButton`, `Icon` (an 18-glyph UI sprite), and `LinkProvider`, the one place prompt 04 swaps in the transition-aware link.
  - Forms: `Field` (label, hint, error and ARIA wiring through context; `group` for fieldsets), `TextInput`, `TextArea` (grows to 12 lines), `SelectInput`, `ChoiceChips` (native radios), `Notice`.
  - Media and brand: `Logo` (file chosen by the nearest tone), `Picture` (AVIF / WebP / JPEG, art direction, placeholder, fade-in), `Frame` (ratio, shutter reveal, parallax, arch), `Figure`, `LineIcon`, `LottieIcon` (player and JSON loaded only near the viewport), `Illustration`.
  - Content: `ProjectTile`, `Accordion` + `AccordionItem` (single- or multi-open, controlled, deep links, arrow keys), `FactList` (skips empty values), `Rule`, `Chip`, `ScrollMarquee` (moves only with the scroll), `Skeleton`.
  - Overlays: `Portal`, plus `src/hooks/useFocusTrap.js` and `src/hooks/useScrollLock.js` (the lead modal's lock, extracted, with reference counting).
- **Four tone variables** in `src/styles/inarch/base.css`: `--ia-field-bg`, `--ia-placeholder`, `--ia-feedback-error`, `--ia-feedback-success`.
- **Design Lab, "Primitives"**: every primitive in every state on all four tones (hover, focus and press forced for display by `src/lab/forceStates.js`), phone and desktop frames on demand, a live-validating form, both accordions, project tiles from real image keys, a Portal dialog, and a keyboard strip with Tab-order numbers.
- **Tests:** 43 new, beside the primitives and in `src/hooks/__tests__/` (158 in all).

#### Changed

- `package.json`: a `jest.moduleNameMapper` so Jest 27 resolves `react-router-dom` 7 and GSAP's plugin files.
- `src/setupTests.js`: `TextEncoder` and `matchMedia` for jsdom, and the act wrappers for user-event's copy of Testing Library.
- `src/lab/LabPage.jsx`: the `?frame=<section>` view; `src/lab/registry.js`: the "Primitives" entry.
- `scripts/qa/public-check.js`: the target-size check skips controls the Lab shows in a forced press state.

### Prompt 04 — Global shell: dock navigation, footer, page transitions, favicon and meta (2026-11-28)

The site now navigates like IN-ARCH while the old page bodies are replaced one by one: **every old page renders unchanged inside the new shell**, and **every admin screen is unchanged** — `scripts/qa/parity.js --suite admin` shows 34/34 captures identical to `cc2fc52`.

#### Added

- **The shell** in `src/components/shell/`:
  - `Masthead` — the logo only (wordmark on phones and tablets, the full lockup from 1024 px), a call button or the "Patna, Bihar · phone" line; it scrolls away with the page and takes the tone of the first section.
  - `Dock` — the **Index Dock**, fixed to the bottom at every breakpoint: Menu · Start a project · WhatsApp on phones and tablets; the "IA" mark, five links and Start a project from 1024 px. It follows the tone of the section beneath it, steps down to secondary while an in-page `[data-primary-cta]` is in view, reads "Write to us" on `/contact`, and slides out only for the overlay, the lead modal, the on-screen keyboard and the footer's contact block.
  - `IndexOverlay` — the full-screen site index below 1024 px (six numbered rows with descriptors), with its controls in the dock's positions; focus trap, Escape, scroll lock, closes on navigation and at 1024 px.
  - `Footer` — the lockup and blurb, one quiet "Start a project", Explore / Services / Visit / Talk, and the legal row with the developer credit and "Back to top". It shows no email while none is supplied.
  - **Page transitions**: `transition/TransitionProvider`, `TLink` and `usePageReady`, the `Curtain` and the `RouteAnnouncer`. A forest curtain covers (400 ms), the route changes under it, and it lifts (550 ms) once the page is ready (≤ 1200 ms). Back / forward fade in instead; reduced motion has no curtain. Focus moves to `<main>` and the new title is announced after every navigation. Links warm the target chunk on hover, focus and touch.
  - `useSurfaceTone` and `useMatchMedia`.
- **Routes** `/interior-design`, `/portfolio` and `/portfolio/:slug`, rendering an honest interim `PendingPage` (`noindex`) until prompts 10–12. Every lazy route has a `preload()` handle.
- `src/motion/revealGate.js`: `data-m-now` hero motion waits for the curtain to lift.
- `src/styles/inarch/document.css`: the public surface's document rules (`overflow-x: clip`, no legacy scroll containers, dock clearance for focused controls).
- **Document brand**: new favicon and PWA icons (ivory "IA" on espresso, thickened for 16–48 px), Open Graph image, web app manifest, IN-ARCH splash, default title, description and social meta. The admin keeps today's icons (`public/legacy-icons/`), splash, toolbar colour, boot title and fonts through a surface script at the end of `<head>`.
- `scripts/generate-icons.js` and `scripts/generate-og.js` rewritten for the IN-ARCH mark and palette.
- An `arrow-up` glyph in the kit's `Icon`.
- **Tests:** navigation against the route table, `TLink`'s click rules, the footer's silence, SEO route resolution and the reveal gate (204 in all).

#### Changed

- `src/data/navigation.js`: six destinations with descriptors (Studio, Expertise, Interior Design, Portfolio, Contact; Who We Serve leaves the navigation, its URL still works).
- `src/config/seo.js`: site-level values from `studio`; `pages.interiors`, `pages.portfolio`, `pages.project`, `pages.pending`. `SEOHead` resolves the new routes.
- `src/utils/hashScroll.js`: `HEADER_OFFSET` 90 → 32. `src/context/ThemeContext.jsx`: no `theme-color` write on the public surface.
- `scripts/qa/public-check.js` (via `_shared.js`) now covers the three new routes; `scripts/qa/parity.js` skips the IN-ARCH splash on the admin while it is hidden.

#### Removed

- `src/components/common/Header/`, `MobileMenu/` and `Footer/`.
- The static JSON-LD blocks, canonical link and `og:url` / `twitter:url` in `public/index.html` (they named the previous domain; `SEOHead` creates them at run time, and prompt 18 restores a static copy).

### Prompt 05 — Unified lead form and modal (2026-11-28)

The site's one enquiry form and its sheet are rebuilt in the IN-ARCH design. **The submit path and the lead contract are unchanged** — every enquiry still goes through `submitLeadToWebhook` → `POST /api/leads.php?action=create` with the 21 frozen keys — and **every admin screen is unchanged** (`scripts/qa/parity.js --suite admin`: 34/34 identical to `cc2fc52`).

#### Added

- `src/utils/leadPayload.js`: `buildLeadPayload(values, { source, context })` and `composeMessage(values)` (plus `composeWhatsAppBrief`, `formatMobile`, `firstName`), pure functions. Four additive keys are sent only when filled: `project_location`, `project_area`, `budget_range`, `context_label`; the details are also written into `message` as one line ("… — Project details: Location: …; Area: …; Budget: ….") so the admin shows them.
- `src/data/enquiry.js`: the form's service options (the seven services + "Something else") and the D-09 budget ranges.
- `scripts/qa/lead-flow.js` (`npm run qa:leads`): dock → sheet → payload → success → duplicate on `/contact` → forced failure and "Try again" → admin listing, detail and "Interested In" option; deletes its test leads.
- **Tests:** `leadPayload`, `validators`, `UnifiedLeadForm` (required errors, blur, prefill, disclosure, loading, success, duplicate, failure, draft, honeypot, counter) and `LeadModal` (251 in all).

#### Changed

- `UnifiedLeadForm` (same path and export): one component in two variants — `full` on the Contact page (all eight fields, two columns from 768 px) and `compact` in the sheet (name, phone with a fixed "+91", service, message, and "Add project details (optional)" for email, location, area and budget). Phone required, email optional (D-08). Inline, specific errors with an icon; first-invalid focus; "Sending…" with `aria-busy`; success, duplicate and failure shown inline (no pop-up), never losing what was typed, with the brief offered on WhatsApp. A `sessionStorage` draft and a honeypot. The CTA's service and context travel into the form and onto the lead.
- `LeadModal` (same path and props, plus `context`): built on `Portal`, `useFocusTrap` and `useScrollLock`; a bottom sheet below 768 px (rises 500 ms, its own scroll, header with a 48 px close button), a right-hand panel from 768 px (520 / 560 px); focus opens on its heading; it sits above an on-screen keyboard; reduced motion simply shows it.
- `ModalContext` documents the context contract `openLeadModal(source, { service_interest, context: { label, ref } })`; `App.jsx` passes `context` through.
- `src/utils/validators.js`: names accept letters of any script; adds `getRequiredMobileErrorMessage`, `getOptionalEmailErrorMessage` and `normalizeMobile`. The four original exports keep their behaviour.
- `src/utils/webhookSubmit.js`: the fallback phone number in its error messages is the studio's (`studio.phoneDisplay`).

#### Removed

- The form's use of `swalHelper` / `sweetalert2` (the files stay until prompt 14); no chunk ships sweetalert2 any more.

### Prompt 06 — Home: hero and opening (2026-11-28)

The first two screens of Home are IN-ARCH's. The four remaining old Home sections render unchanged below them until prompt 07 (identical DOM; pixels equal within ±2 levels), and **every admin screen is unchanged** (`scripts/qa/parity.js --suite admin`: 34/34 identical to `cc2fc52`).

#### Added

- **The hero, "Threshold"** (`HeroSection`, rewritten): the client's living-hall photograph full-screen (the 4:5 crop below 768 px, 16:9 from 768), the tagline from `studio.tagline` as a two-line `h1` (Fraunces at its display optical size, so it stays on two lines from 340 px), the PDF's supporting line, "Start a project" (`home-hero`, the in-page primary from 768 px; the dock carries it on phones) and "View selected work" → `/portfolio`, and the principal, place and three disciplines from the data. A forest scrim anchored to the copy keeps every text run at ≥ 4.5:1 (the accent at ≥ 3:1) on the photograph's brightest pixel. On load the photograph settles, the headline lines rise through their masks and the rest follows; on scroll the photograph drifts.
- **The opening statement, "The practice"** (`ManifestoSection`, new): the PDF's sentence on what architecture is, set large, its words filling in as it rises; the first About paragraph; "Discover the studio" → `/about`; a 4:5 photograph that bleeds off the right edge on phones.
- **Motion:** `useMotionScope` gains `data-m="settle"` (scale 1.08 → 1 over 1.6 s), `data-m="words"` (scrubbed word fill, once) and `data-m-rise` (a per-element rise distance).
- **Data:** `heroDisciplines` and `homeStatement` in `studioContent.js`; `studio.principal.title`.
- **Tests:** the hero, the statement, the tagline split, the Home SEO entry and the service schema (265 in all).

#### Changed

- `HomePage`: the new opening inside `ia`, then the four old sections in a sibling wrapper without it. The page signals the transition once the hero photograph has loaded.
- `public/index.html`: on `/` only, the hero preload is now the two art-directed AVIF sets (`media`, `imagesrcset`, `imagesizes`, `fetchpriority="high"`) plus the italic Fraunces face; the static keywords match the new Home entry.
- `src/config/seo.js`: Home's title, description and keywords from PDF §12 (without the superlative "Best architects in Patna"); the service schema lists the seven services with their `/expertise#e0N` links.
- `scripts/qa/parity.js`: also blocks Iconify's fallback API hosts, which made admin icons load on one side only now and then.

#### Removed

- The old Home hero and its stylesheet, the marquee strip and the "Who we are" section.

### Prompt 07 — Home: remaining sections (2026-11-28)

Home is now entirely IN-ARCH's: eight bands in one `ia` root, alternating dark → light → sand → dark → light → sand → light → dark, with no old markup, stylesheet or Dulcey content left. **Every admin screen is unchanged** (`scripts/qa/parity.js --suite admin`: 34/34 identical to `cc2fc52`).

#### Added

- **Selected work** (`SelectedWorkSection`, sand): three projects from `projects.js` (not the hero's), each tile linking to `/portfolio/<slug>` with its portfolio number, category and title. Phones and tablets get a native, snapping swipe row (78vw / 44vw tiles) with a polite "1 / 3" counter and previous / next buttons that move exactly one tile; desktop gets three offset tiles on the 12-column grid. "View all work" → `/portfolio`.
- **The belief** (`StatementSection`, dark): "Every space *tells a story.*" alone in a band at least 80svh tall, a 48 px rule and "Residential · Commercial · Interiors".
- **What we do** (`ServicesIndexSection`, light): the seven services as a ledger, each row one link to `/expertise#e01`…`#e07`. On a fine pointer from 1024 px, hovering or focusing a row cross-fades its icon into a reserved slot; nothing appears on touch. A line points to `/interior-design`.
- **How we work** (`HowWeWorkSection`, sand): the four phases with their numerals, first-step icons and the PDF step titles they group; a link to `/expertise#process`.
- **Who leads the work** (`PrincipalSection`, light): the principal's name and role and three credential lines (two registrations, the degree), typographic only; "About the principal" → `/about#principal`.
- **The invitation** (`ClosingSection`, dark): the PDF's closing headline and line, one primary "Start a conversation" (`home-closing`, context "Home — closing"), and WhatsApp and call links. Its foot always clears the floating dock.
- **Data:** `homeBelief`, `homeCredentials` and `homeClosing` in `studioContent.js`, each tied to the PDF wording by a test.
- **Kit:** `Frame` takes `ratioLg` (another ratio from 1024 px); `ProjectTile` takes `ratioLg`, `art` (art-directed crops, passed to `Picture`) and `rise` (its caption rises).
- **Tests:** the six sections and the page as a whole (283 in all).

#### Changed

- `HomePage`: one `ia` root holding all eight sections; the old wrapper and its reset are gone.
- Headline line masks (`data-m="lines"`): split lines now carry `ia-split-line`, and their masks get 0.16em of room at the bottom (with a matching negative margin), so Fraunces descenders are no longer clipped at the 1.02–1.08 line-heights.
- `src/config/seo.js`: a comment only; the Home entry from prompt 06 already describes the finished page.

#### Removed

- The four old Home sections and their stylesheets (`BeliefSection`, `ExpertiseIndexSection`, `WhoWeServeSection`, `ClosingCtaSection`) and `HomePage.module.css`. Home no longer links to `/industries`, which still resolves.

### Prompt 08 — Studio (`/about`) (2026-11-28)

The About page is now IN-ARCH's **Studio** page, at the same URL. It is word-first: a typographic opening, sticky reading columns and a practical ending, built only from the client's document. **Every admin screen is unchanged** (`scripts/qa/parity.js --suite admin`: 34/34 identical to `cc2fc52`).

#### Added

- **`src/pages/Studio/`**, lazy-loaded at `/about`, with six bands in one `ia` root:
  - **Hero** (light): "Design with *purpose.*", the studio's lede and one full-bleed photograph (`studio-band-tall` 4:3 on phones, `studio-band-wide` 21:9 from 768 px) that opens with a shutter and drifts.
  - **01 About In-Arch** (light): the PDF's "About In-Arch" paragraphs two to five. From 1024 px the heading sticks 120 px from the top while the prose scrolls past.
  - **02 Design philosophy** (dark): the four principles. Phones and tablets show numbered blocks. From 1024 px a sticky panel holds the current principle's numeral at display-2xl and the `studio-detail` photograph, and the numeral cross-fades as each principle crosses the middle of the screen. Nothing is pinned.
  - **03 Vision and mission** (sand): the vision as the `h2`, then the five mission points numbered 01–05, in two columns from 1024 px.
  - **04 Principal architect** (light, `#principal`): name, role, biography, the document's own statement about him (set apart, without quotation marks), five credentials, the experience table (stacked rows below 1280 px, Zenith without dates) and education. The portrait slot shows a typographic plate until `studio.principal.portrait` names a photograph.
  - **Visit and talk** (dark), how Studio ends: the address, "From 10:00 AM", directions, the phone, WhatsApp and a secondary "Talk to the studio" button (`studio-closing`, context "Studio"). There is no email row.
- **Kit:** `Frame` takes `ratioMd` (another ratio from 768 px) and the `4/3` ratio.
- **Tests:** the page and its six sections (300 in all).

#### Changed

- `src/App.jsx`: `/about` lazy-loads `./pages/Studio/StudioPage`.
- `src/config/seo.js`: `pages.about` is "About In-Arch Architects, Patna | IN-ARCH", with a description from the page's own facts and the breadcrumb "Studio".

#### Removed

- `src/pages/About/` (the old page and its six sections). The `about-cta` source is replaced by `studio-closing`.

### Prompt 09 — Expertise (`/expertise`) (2026-11-28)

The ten-item consulting accordion is replaced by IN-ARCH's **Expertise** page, at the same URL: the seven services, why a client would choose the studio, the seven-step process and the eight questions, all word for word from the client's document. Every service is still deep-linkable as `/expertise#e01` … `#e07`. The link opens the service and brings it into view, wherever the visitor comes from. **Every admin screen is unchanged** (`scripts/qa/parity.js --suite admin`: 34/34 identical to `cc2fc52`).

#### Added

- **Six new sections** in `src/pages/Expertise/sections/`, in one `ia` root:
  - **Hero** (sand): "Seven services. *One considered process.*", the lede and links to Services, Process and Questions. It also has an in-house plan drawing: 1 px lines that draw from their ends, and one terracotta line.
  - **01 The service ledger** (light, `#services`): a single-open accordion with items `e01`–`e07`. Each panel has the description, the scope list and "Discuss this service" (`expertise-e0N`, with the service selected). Interior Design also shows its photograph and links to the Interior Design page. From 1024 px a sticky index marks the open service.
  - **02 Why IN-ARCH** (dark): the §6 heading and paragraph and the seven differentiators. From 1024 px they sit in two columns, with the second column lower.
  - **03 The process** (sand, `#process`): a timeline with animated icons on phones. From 1024 px a sticky panel shows the active step's numeral, "03 / 07" and its icon at 96 px; it cross-fades as each step crosses the middle of the screen. Nothing is pinned.
  - **04 Questions** (light, `#faq`): the eight FAQs in a multi-open accordion.
  - **The chooser** (dark), how Expertise ends: the seven service titles and "Something else" as chips. Each chip opens the form with that choice selected (`expertise-closing`).
- **FAQPage structured data:** `generateFaqSchema()` and `schema-faq` in `src/utils/seo.js`. It is injected only where the page config lists `faq` ids (`/expertise`) and removed everywhere else.
- **Motion:** `data-m-origin` (`left` · `right` · `top` · `bottom`) lets a `data-m="rule"` draw from either end, vertical rules included.
- **Data:** `shortTitle` on each service, the title's own leading words, for the sticky index.
- **Tests:** the page and its sections, the SEO entry and schema, `hashToId` (335 in all).

#### Changed

- `src/config/seo.js`: `pages.expertise` is "Architectural Design Services in Patna | IN-ARCH", with the given description, keywords from the seven service titles and the eight FAQ ids. The file no longer imports `expertiseData` (the admin still does), so the main bundle is 1.5 KB gzip smaller.
- `src/utils/hashScroll.js`: `hashToId` returns `''` for a hash it cannot decode. Before this, a URL such as `/#%` or `/expertise#%E0%A4%A` blanked the whole app.

#### Removed

- The old Expertise sections: `HeroSection`, `ExpertiseAccordion` and `CtaSection`. The `expertise-cta` source is replaced by `expertise-closing`. The retired `#e08`–`#e10` links are ignored safely: the page opens at its top with the first service open.

### Prompt 10 — Interior Design (`/interior-design`) (2026-11-29)

The interim page at `/interior-design` is replaced by the **Interior Design** page the client asked for: a top-level interiors destination with its own identity inside the brand. It leads with paper and sand, uses forest only twice, and on this page only sets its photographs in arched frames, the motif of the studio's own arched-niche living room. Every photograph is the client's, and none appears twice. **Every admin screen is unchanged** (`scripts/qa/parity.js --suite admin`: 34/34 identical to `cc2fc52`).

#### Added

- **Eight sections** in `src/pages/Interiors/sections/`, in one `ia` root:
  - **Hero** (paper): "Interiors, *composed.*", service e02's description, "Plan your interior" (`interiors-hero`, Interior Design pre-selected) and a link to the projects. The arched living-room photograph sits beside the copy; on desktop a small arched inset (the graphite kitchen, at most 200 px) overlaps its lower-left corner and drifts.
  - **01 What we design** (sand, `#scope`): the twelve interior scope items in four groups, then renovation and upgrades (service e07), all verbatim.
  - **Room by room** (paper): living spaces, kitchens and made-to-measure work, each with its photographs and links to its projects. On desktop one arched frame stays in view (CSS sticky) and cross-fades to each story as it crosses the middle of the screen.
  - **02 Materials and detail** (dark): six square texture swatches with plain captions, and the PDF's "Attention to Detail" sentence.
  - **03 How it runs** (sand, `#process`): the seven steps as a swipe row with a counter, buttons and arrow keys on phones and tablets, and seven columns on one continuous hairline from 1024 px. Two notes from the FAQ answers follow.
  - **04 Interior projects** (paper, `#projects`): the three projects not pictured above, so every project is one tap from the page.
  - **05 Questions** (sand, `#faq`): five FAQs, with matching `FAQPage` JSON-LD.
  - **Closing** (dark): a drawn arch outline beside "Planning an *interior?*" and "Book an interior consultation" (`interiors-closing`).
- **Kit:** `Frame` accepts the ratio `3/4`, for the paired story photographs on phones.
- **Data:** `processNotes` and `interiorProjectSlugs` in `src/data/interiors.js`.
- **Tests:** the page and its sections, the data additions and the route resolution (351 in all).

#### Changed

- `src/App.jsx`: `/interior-design` lazy-loads the new page, with its own `preload()`.
- `src/config/seo.js` and `SEOHead.jsx`: `/interior-design` is indexable at last: "Interior Designers in Patna, Bihar | IN-ARCH", the given description, breadcrumb "Interior Design" and the five FAQ ids.
- `src/data/interiors.js`: the room stories and swatch captions now use the prompt's wording.
- `public/index.html`: a route-guarded preload of this page's hero photograph and the italic face. The hero is the LCP element: median 2.14 s at 390 px on Fast 4G with 4× CPU, down from 2.83 s without the preload.

#### Fixed

- **Closing the lead form or the index menu on `/expertise` no longer sends the visitor to the top of the page** (broken since prompt 09). `useScrollLock` now hands the restored offset to ScrollTrigger too. Before this, a ScrollTrigger refresh could keep the stale 0 it had cached while the page was locked.

### Prompt 11 — Portfolio (`/portfolio`) (2026-11-29)

The interim page at `/portfolio` is replaced by the **Portfolio** listing: the studio's seven photographed interiors in one editorial grid, filtered by category. It opens with words and a control (the grid is the picture) and ends inside the grid, with an invitation tile. `/industries`, the old "Who We Serve" page, now forwards here (owner decision D-17), and its page and data are gone. **Every admin screen is unchanged** (`scripts/qa/parity.js --suite admin`: 34/34 identical to `cc2fc52`).

#### Added

- **The page** in `src/pages/Portfolio/`, one `ia` root and two light bands:
  - **Header:** "Portfolio", "Selected *work.*", the lede and "07 projects" (counted from the data, right-aligned from 1024 px).
  - **Filter bar:** "All 7", "Interior Design 4", "Modular Kitchens 3". Only categories that hold a project get a chip; the four empty ones appear by themselves when they gain one. The chips are toggle buttons in a named group, and a status region announces the result. On phones the row scrolls sideways; from 1024 px it is sticky under a hairline.
  - **Grid:** phones alternate 4:5 and 3:2 tiles (the 3:2 ones inset 20 px); tablets have two columns, the right one 96 px lower; desktop repeats an A · B · C · D pattern on twelve columns. Each tile shows only its number, category and title, and links to `/portfolio/<slug>`.
  - **Filtering re-flow** (GSAP Flip, loaded only by this page): tiles that stay slide, tiles that leave fade out, tiles that enter fade in, and a tile that changes shape cross-fades. 600 ms, transform and opacity only, with the grid's height held. Under reduced motion the grid simply re-renders.
  - **Invitation tile:** a forest 4:5 tile, "Your space, *next.*", and "Start a project" (`portfolio-invite`, context "Portfolio"). It is always the last cell, and the whole tile is the button.
  - **Empty state** for an empty or unknown category: an illustration, "Nothing to show in this category yet." and "Show all work".
- **`usePortfolioFilter`:** the filter lives in `?category=<id>`. A change replaces the history entry, keeps the scroll position and other parameters (UTM values), and never drops the page curtain. A direct link applies the filter.
- **Kit:** `ProjectTile` takes `ratioMd` and `loading`; `Picture` takes `loading="eager"` (the second tile of the first screen).
- **Tests:** the filter hook, the page, the grid pattern, the preload and the route resolution (380 in all).

#### Changed

- `src/App.jsx`: `/portfolio` lazy-loads the page. `/industries` forwards to `/portfolio` with `replace`, keeping its query (so UTM values reach a lead). `ScrollManager` keeps the scroll position for the filter's own navigation only; back / forward still starts at the top.
- `TransitionProvider`: a same-page filter change is not treated as a new page, so focus stays on the chip.
- `src/config/seo.js` and `SEOHead.jsx`: `/portfolio` is indexable: "Architecture & Interior Design Portfolio | IN-ARCH" with the given description. Every filter state has the canonical `/portfolio`. The `/industries` entry is removed.
- `src/data/projects.js`: the Landscape category's id is now `landscape-outdoor-spaces`, its title in kebab case like the others. It is also its URL value.
- `public/index.html`: a route-guarded preload of the first tile's photograph and the italic face, for `/portfolio` (and `/industries`) without a filter. The photograph is the LCP element: median 2.05 s at 390 px on Fast 4G with 4× CPU, down from 2.48 s.

#### Removed

- `src/pages/Industries/` and `src/data/industriesData.js` (the old sector page and its data).

### Prompt 12 — Case studies (`/portfolio/:slug`) (2026-11-29)

Every portfolio project now has its own page. One template renders all seven: the project's photograph full-bleed with its title, a facts rail beside the summary, the photographs as a gallery with a lightbox, the texture details where the project has them, one quiet enquiry line, and the next project as the page's ending. It shows only what the data holds: today exactly four facts per project, and the empty location, area, year and client stay silent until they are filled in.

#### Added

- **The page** in `src/pages/Project/` (`ProjectPage`, `useProject` and seven sections), one `ia` root, dark → light → sand → light → light → dark:
  - **Cover:** the 4:5 cover below 768 px and the 3:2 cover from 768, full-bleed (76 / 72 / 88 svh). "← Portfolio", the eyebrow "01 — Interior Design" and the title as the `h1`, its last word the italic accent. The image settles from 1.08 and drifts; the title lines rise.
  - **Facts and summary:** the summary at 56ch and a `FactList` of Category · Project type · Scope · Design focus · Location · Area · Year · Client that renders only the pairs with a value. On phones the summary comes first; from 1024 px the rail is sticky in columns 1–4.
  - **Gallery:** every photograph at its native ratio, captioned with its alt text, laid out for one, two or three photographs. No photograph is drawn wider than its file (the soft `g-ph10` at most 480 px), and every photograph fits above the dock.
  - **Lightbox:** a dialog through `Portal` with the photograph at up to the viewport's size, its caption, "2 / 3", previous / next, close, arrow keys, Escape, native swipe with scroll-snap, the focus trap, focus back to the photograph that opened it, and the shared scroll lock. The large sources load only when it opens.
  - **Details:** the project's square swatches with the material board's captions, for the five projects that have them.
  - **Enquiry:** "Planning something similar?" and "Discuss a project like this", which opens the sheet as `project-<slug>`, Interior Design, "Portfolio — {title}". It is not a primary CTA, so the dock stays primary.
  - **Next project:** the next cover as one full-bleed link, "Next project: {title}". The last project leads to the first.
  - An unknown slug renders the not-found content in place (no redirect).
- **SEO:** each case study has its own entry: "{title} — Interior project by IN-ARCH, Patna", the summary trimmed to 155 characters, the canonical `/portfolio/<slug>`, its cover as the Open Graph image, the breadcrumb Home → Portfolio → {title}, and a `CreativeWork` as `schema-project`. An unknown slug is `noindex` with no canonical and no schemas.
- **Data:** `swatches` on five projects in `src/data/projects.js`.
- **Tests:** `useProject`, the page and lightbox, the case-study SEO and the cover preload (414 in all).

#### Changed

- `src/App.jsx`: `/portfolio/:slug` lazy-loads the case study. The route-chunk fallback now holds a whole viewport, which removes a 0.54 layout shift that every lazy route showed on a cold load at 1440 px.
- `SEOHead.jsx`, `src/config/seo.js` and `src/utils/seo.js`: the per-project entries, the Open Graph image, three-level breadcrumbs and `schema-project`.
- `public/index.html`: a route-guarded preload of each case study's cover and the italic face. LCP at 390 px (Fast 4G, 4× CPU): median 1.88 s, CLS 0.

#### Removed

- `src/pages/Pending/` (the interim "being prepared" page) and the `pages.pending` SEO entry. No route renders it any more.

### Prompt 13 — Contact (`/contact`) (2026-11-29)

The last old Dulcey page body is gone. Contact now has one job: turning a visitor into an enquiry the studio receives. The full lead form sits at the centre on a paper panel. Calling and WhatsApp are one tap away, the studio's details are complete and truthful, and three short steps say what happens next. The page ends with a real Google map that loads only when the visitor asks for it.

#### Added

- **The page** in `src/pages/Contact/` (`ContactPage` and five sections), one `ia` root, light → light → sand → dark:
  - **Header:** "Contact", "Let's create something *meaningful.*" and the PDF's invitation sentence. It is short: on a 390 × 844 phone the call and WhatsApp buttons and the start of the form are on the first screen.
  - **Enquiry (`#enquiry`):** quick contact (Call · WhatsApp, plus Email once an address exists), the one `UnifiedLeadForm` with `source="contact-page"` and the context "Contact page", and the studio's details as a `FactList` (studio, principal architect, address, hours, phone and WhatsApp). Empty values stay silent. The page's one photograph, `contact-nook`, is 240 px wide. On phones the order is quick contact → form → details → photograph. From 1024 px the form takes columns 1–7 (never wider than 760 px), and a sticky side column takes 9–12. The column rests 120 px from the top, or keeps its foot above the dock when the screen is shorter.
  - **What happens next:** three numbered steps in the PDF's process and FAQ words, with no timeframe.
  - **Find us (`#find-us`):** the address as it stands, "From 10:00 AM", "Get directions" (new tab) and the **map facade**. At rest it is a dark panel with only "Map" and "Show map", and it makes no third-party request. Pressing it loads Google's embedded map in the same box, so nothing shifts, and moves focus to the map. The name search was checked: both the embed and the directions link resolve to the IN-ARCH listing on Boring Road, Patna.
- **Data:** `contactHeadline` and `contactNextSteps` in `src/data/studioContent.js`, with content tests that tie them to the PDF.
- **Tests:** the page and its five sections, the map facade, the links, the form's wiring on this page, the SEO entry, and the dock's text-field rule (434 in all).

#### Changed

- `UnifiedLeadForm`: a `primaryCta` prop marks "Send enquiry" `data-primary-cta`. The Contact page passes it, so the dock steps down while the button is in view; the sheet does not.
- `Dock`: a text field inside the lead sheet no longer counts as "the on-screen keyboard is up". Before, closing the sheet with Escape from one of its fields on a touch device left focus on the page body instead of the dock button.
- `src/config/seo.js`: `pages.contact` is "Contact In-Arch Architects, Patna | IN-ARCH", with a description built from `studio`. The old helper, `keywords()`, is gone.
- `public-check` is now 90/90 clean: the legacy Contact page's label-contrast failure, reported since prompt 01, is gone with the page.

#### Removed

- The old Contact body: the "We usually reply within a day" badge, the Dulcey headline, copy and pull-quote, the email card, and the legacy icon images it used. The images themselves are deleted in prompt 14.

### Prompt 14 — Remaining states, legacy retirement and the surface split (2026-11-29)

The public rebuild is finished, and what was left of the old site is gone from the public surface. The 404, the error state and the route-loading state are in the IN-ARCH design. The legacy global stylesheets, the old Google Fonts and MUI / Emotion now load only when someone opens `/admin` — the admin renders pixel-identically (`scripts/qa/parity.js`, 34/34 against `cc2fc52`) — and the public main bundle drops from 196.7 KB to 166.0 KB gzip (−15.6 %), with no MUI or Emotion module left in it.

#### Added

- **The 404** (`src/pages/NotFound/`): one light screen with the `not-found` drawing, "404", "Page not *found.*", one sentence, "Back to home" (the page's primary) and three quiet links — Portfolio, Contact and "Start a project", which opens the enquiry sheet with `source: "notfound"`. An unknown `/portfolio/<slug>` shows the same page. Title "Page Not Found | IN-ARCH", `noindex`, no canonical.
- **The error state** (`src/components/shell/ErrorBoundary.jsx`): the same boundary and retry as before, without MUI — the `something-broke` drawing, "Something went wrong loading this page.", "Try again" and "Back to home", announced as an alert. "Try again" now also recovers when a route's chunk failed to load: `lazyWithPreload` (moved to `src/utils/`) starts a fresh import, where React.lazy alone kept rethrowing the old failure.
- **The loading state** (`src/components/shell/RouteFallback.jsx`): a static ivory skeleton of a page opening (label, two heading bars, one 4:5 block) that holds a whole viewport, with a hidden "Loading page". No spinner and no white flash.
- **The admin surface** (`src/surfaces/AdminSurface.jsx`): one lazy chunk, loaded only by the `/admin` routes, that imports the six legacy stylesheets in their old order and renders the MUI theme, CssBaseline, ThemeContext and the admin's `div.app#app-root`. `AdminBootFallback.jsx` is an inline-styled replica of the admin's first-instant spinner, measured on the baseline build (pixel-identical).
- **One surface per document:** `SurfaceManager` now reloads the page instead of letting the router render a route of the other surface.
- **A safeguard for blocked Google Fonts:** the legacy CSS `@import`s Google Fonts, and as a lazy chunk a failed import made the browser report the whole stylesheet as failed, so the admin rendered nothing. `restoreStylesheet` (`src/surfaces/surface.js`) puts the stylesheet back in the same place and the chunk loads, as it did inside `main.css`.
- **Tests:** the 404, the error and loading states, the retry after a failed chunk, the surface gate and boot fallback, the stylesheet safeguard, a static walk of the import graph proving no public route reaches MUI, Emotion, sweetalert2 or the legacy CSS, and the new `index.html` rules (467 in all).

#### Changed

- `src/index.js` imports only the app and the IN-ARCH design system: no legacy stylesheet, no MUI provider, no font preloading.
- `src/App.jsx`: no MUI and no `App.css`. The lead modal's provider and the modal live under the public layout route; both admin routes sit inside the lazy `AdminSurface`.
- `PublicLayout` carries the `ia` scope (`data-tone="light"`, `id="app-root"`), and the public `<body>` is ivory, espresso and Manrope from the first paint (`document.css` and the critical CSS). `<main>` (focused after each navigation) and the skip link keep their own focus treatment now that they sit inside the scope.
- `Skeleton`: with a `ratio` its height is `auto`, so the ratio applies (it drew a 1em bar).
- `public/index.html`: the Archivo / Instrument Serif / Inter links are created by the first inline script on `/admin` only, so public pages make no request to Google Fonts. The no-JavaScript message is set in forest and ivory with the studio's phone number, and no splash covers it any more.
- `gsapSetup.js` moved to `src/motion/` with the same behaviour; the old Dulcey presets are gone.
- `src/config/seo.js`: the 404's entry is IN-ARCH's.

#### Removed

- The old animation hooks (`src/animations/`), `src/styles/layout.module.css`, `src/utils/swalHelper.js` and the `sweetalert2` package.
- `scripts/generate-images.js` and `npm run generate:images`, and the previous client's photographs and icon PNGs in `public/images/` (the two logo files the admin still draws stay until prompt 15).
- The legacy `siteConfig` keys and helpers nothing read any more. The admin-bound `brandName`, `legalName`, `logo` and `LOGO_SIZE` keep their values.
- The masthead's translucent ground for old page bodies.

### Prompt 15 — Admin logo swap (2026-11-30)

The one change the admin panel receives in this redesign: it now wears the IN-ARCH logo, and the brand name and "Interested In" list that the repository ties to it follow (owner decisions D-01, D-02, D-22, D-24). No file under `src/admin/` was edited; every admin box keeps its position and size.

#### Added

- `public/images/brand/inarch-admin-logo-1351.png`: the dark-ink IN-ARCH wordmark (without its descriptor line) centred on a transparent 1351 × 200 canvas, the exact size of the file it replaces. `scripts/build-brand-assets.js` builds and verifies it.

#### Changed

- `siteConfig.logo` points at the new file (`LOGO_SIZE` unchanged), so the admin's top bar, mobile menu, login card and Guidelines gate draw the IN-ARCH wordmark.
- `siteConfig.brandName` is "IN-ARCH" and `siteConfig.legalName` "In-Arch Architects & Interior Designer": the login title, dashboard heading and footer, mobile-menu footer, Guidelines subtitle, logo alt text and the admin's tab title ("Admin Panel — IN-ARCH") follow.
- `src/data/expertiseData.js` is a three-line adapter over `services.js`: the admin's "Interested In" filter lists the seven services, then "Something else", then any other stored value.
- `public/index.html`: the IN-ARCH splash and tab icons on every surface; on `/admin` only the browser toolbar colour (`theme-color` `#0B0B0C`) stays the admin's own. The splash mark is preloaded on both surfaces.
- `scripts/qa/parity.js`: the digest skips both boot splashes while they are hidden, so a build from before this prompt can still be compared with a later one.

#### Removed

- The previous client's splash (markup, CSS, preload and its three hide branches), the admin's icon repoint and boot-time title restore.
- `public/legacy-icons/` and `public/images/logo/` (`dulcey-wordmark-1351.png`, `dls-mark-860.png`), and `homeTaglineFor`, which nothing imported.

### Prompt 16 — Imagery, illustration, icon and motion polish (2026-11-30)

A site-wide pass with two lenses — the photographs and the movement — so the site reads as the work of one hand. No section, sentence, route, data field or form behaviour changed; the admin is untouched (34/34 identical to the freeze commit).

#### Imagery

- **Every photograph now fetches the file its screen needs.** `sizes` used to describe the frame's box, but most photographs are cover-fit inside frames narrower than the crop (portrait arches, full-screen heroes and covers, parallax layers 14–17 % taller), so their *height* sets the drawn width. The values are now measured formulas (`vh` where the height rules, a cover factor where a crop is wider than its frame). Measured over 780 cases (every route, six widths, 1× and 2×): wrong picks 92 → 0, oversized files 73 → 0; the rest is either within 1.0–1.6 × or already the largest file the photograph's sharpness allows.
- **147 new derivative files, all new widths of existing crops** (no crop changed, no file's bytes changed): 320 and 1440 px for the 4:5 covers, 1920 for the 3:2 covers and the kitchen stories, 1080 / 1440 for the graphite covers (replacing 960), small widths for swatches, the inset and the small panels. The three image preloads in `public/index.html` carry the same sets and `sizes`.
- The Studio detail is framed on the whole ceiling fan (`object-position`), the portfolio's second tile loads eagerly only where it is on the first screen, one alt text is shortened under 140 characters, content icons sit on the 24 / 32 / 48 / 96 px ladder, and the share image centres its lockup so a square crop keeps it whole.
- Re-checked and kept: one editorial placement per photograph, the grade (saturation 0.94), the in-house icons (Icons8 still refuses its licence and its SVGs), no "Icons by Icons8" credit (no Icons8 asset ships).

#### Motion

- **One hero choreography, as tokens** (`HERO` in `src/motion/tokens.js`): the image settles from 0, the headline's lines start at 0.15 s, the supporting text and actions rise from 0.65 s, 0.08 s apart — on all eight first screens. The Interior Design inset now opens with a shutter like every photograph.
- **Nothing plays unseen, nothing moves beside an arriving headline:** scroll reveals that fire under the page curtain wait for it; ones that fire while a hero's headline is arriving wait until it has landed (`revealGate.introWait`).
- **Group staggers are capped** (`GROUP`, `staggerFor()`), so a group below the hero has finished within 1.2 s of entering; the portfolio re-flow has its named token (`DUR_NAMED.reflow`, 0.6 s); every stray delay literal is gone.
- **One press, one zoom:** every control presses to 0.98 over 150 ms (tiles, icon buttons, text links, the dock, the overlay, accordion headers and Home's service rows used 0.99, 0.94, a 70 % dim or nothing), tiles and image buttons zoom to 1.04, and Home's service rows no longer slide their titles.
- Animated icons keep a 1.5 px line at every size and no longer jump from the finished drawing to an empty frame; line icons load as they near the viewport; the lightbox is instant under reduced motion; the curtain holds no compositor layer at rest; ScrollTrigger refreshes once the web fonts have loaded; a finished rise hands its element back to the stylesheet, so its own press works.
- Measured: 59–60 fps scrolling every page at 4× CPU throttling, no long tasks, no ScrollTrigger leaks, 40 navigations without a stranded curtain, parallax within 4 % / 7 %, nothing moving under reduced motion.

#### Tests

- 478 tests (+7): the motion tokens, the intro window, the hero preload against the manifest and the component, the phone-width second tile.

### Prompt 17 — Responsive and mobile refinement (2026-11-30)

A device-matrix pass from 320 × 568 to 2560 × 1440. CSS fixes, plus one motion bug that only showed on rotation. No section, sentence, route, data field or form behaviour changed; the admin is untouched (parity identical to the freeze commit).

#### Fixed

- **Rotating a phone no longer blanks the page.** Every revealed element used to vanish and replay (or wait to be scrolled to again) on the first change of orientation: GSAP never records a `matchMedia` condition named `all`, and ScrollTrigger's own orientation query then reverted every motion scope. The always-true condition has another key; a test guards it.
- **Landscape phones:** headlines end above the dock (display sizes capped by the screen's height when it is under 500 px tall, page headers start closer to the masthead, the case-study cover is one screen, the 404's drawing sits beside its words); project tiles and the "Next project" band fit whole above the dock, also when focused; the lightbox caption has room and the dock no longer shows through its backdrop.
- **Small screens:** the Home tagline stays on two lines at 320 px; stacked or wrapped links (footer, Room Stories, Expertise jump links, Home's closing, the form's "Prefer to talk?" row, the 404) are 8 px apart; the Expertise index rows are 48 px; Contact's call and WhatsApp buttons stack below 360 px.
- **Notched phones:** gutters, the dock, the index bar, the lightbox controls and the sheet clear the side safe areas, and bands and photographs reach the screen's edges instead of sitting in an ivory frame.
- **Very wide screens:** full-bleed photographs stop growing at 1920 px (their largest files) and melt into the section's ground, so none is drawn larger than on a 1920 screen.
- **With a reader's own text spacing** (WCAG 1.4.12), an over-long word in an Expertise accordion title breaks instead of running into the plus.

#### Added

- **A print stylesheet:** black on white with the page's URL at the top; no dock, overlays, curtain, covers, form or empty map; photographs at the content width; on `/contact` the address and phone print on the first page.
- **`public-check --matrix full`:** 16 viewports at their real heights (touch on phones and tablets, a classic scrollbar on desktops), a filtered portfolio and case studies with one, two and three photographs; new checks for elements past the viewport's sides, text under 12 px, clipped labels, 8 px between touch targets and text under the dock; `--viewports`, `--concurrency`, `--focus` (no focused control under the dock) and `--text-spacing`.

#### Tests

- 479 tests (+1): the motion scope's `matchMedia` conditions.

### Prompt 18 — Accessibility, performance and SEO (2026-11-30)

An audit against three bars — WCAG 2.2 AA, Core Web Vitals budgets on a throttled phone, and complete metadata — with the fixes it called for. No section, sentence, route, lead key or admin file changed; the admin is untouched (parity identical to the freeze commit).

#### Accessibility

- Every case study's "Next project" band is named by the text it shows (its `aria-label` did not contain the visible label, WCAG 2.5.3).
- The lead sheet's header is no longer a second `banner` landmark; the footer's four groups are named groups rather than four extra `region` landmarks (one of them shared the name "Services" with the Expertise page's own region).
- The error state's heading is the page's `h1`.
- Field errors are `role="alert"`, so an error that appears is announced; required fields also carry the native `required`, so a `<select>` exposes the state.
- Only the photograph on show in the Interior Design "Room by room" panel is exposed to assistive technology (the two faded layers are hidden).
- `<html lang="en-IN">`.

#### Performance

- The first render is a React transition, so it is rendered in small slices instead of one long main-thread task: on a 4×-throttled phone Home's Total Blocking Time fell from about 930 to 600 ms and its LCP from 2.55 to 2.1 s (5-run medians, same build otherwise).
- The motion hook reads every element's transform before it writes any, so the first commit no longer forces a layout per element (about 60 forced style and layout passes fewer on Home).
- `/interior-design` and `/portfolio` preload only the two fonts every page uses; Home and the case studies keep the italic preload, which prevents a 0.05–0.09 layout shift where the italic fallback cannot apply (Android, Linux).
- `/fonts/` is served with the same immutable caching as `/static/` and `/images/` (one added line in `public/.htaccess`).
- The first-screen photograph is reported by Element Timing (`elementtiming="priority-image"`).

#### SEO

- Every page has its prompt-18 title and a 140–160-character description (Home keeps the client document's own); a case study shares its cover with its own size and alt text.
- Structured data describes the studio as a `ProfessionalService` with only what it has supplied — name, phone, Boring Road / Patna / Bihar / IN, the area it serves, its principal as founder, the seven services — and the blocks of each page refer to one another by `@id`. No rating, review, hours, geo, price range, award or email.
- `public/index.html` carries the home page's complete static fallback — canonical, Open Graph and Twitter tags and five JSON-LD blocks — under the ids `SEOHead` rewrites, on the placeholder origin `https://SITE-URL-NOT-SET.invalid` until the domain is known (owner decision D-05, a go-live blocker).
- `public/sitemap.xml` lists the thirteen indexable URLs (the seven case studies included, `/industries` gone); `robots.txt` points to it.

#### Added

- **`scripts/qa/perf-check.js`** (`npm run qa:perf`): cold loads on Fast 4G and 4× CPU at 390 × 844 with LCP and its element, CLS over a full scroll, TBT, gzip bytes, fonts, the first-screen image, third-party requests and four timed interactions, against the prompt's budgets.
- **`scripts/set-site-url.js`** (`npm run set-site-url -- https://<domain>`): writes the domain into `siteConfig.js`, `index.html`, `sitemap.xml` and `robots.txt` in one step; refuses anything but an absolute `https://` origin.

#### Not met (see the build log)

- Total Blocking Time (about 250–930 ms against 200 ms) and the main bundle (165 KB gzip against 120 KB): React, the router and GSAP's scroll plugins that Home's first screen needs are in the main bundle by design.
- Two preloaded fonts on Home and the case studies (three, 170 KB) — deliberate, see above. One case-study cover (the black kitchen, 173 KB AVIF) is over the 140 KB first-screen image budget on phones at 2× and above.

#### Tests

- 510 tests (+31): the sitemap against the route table and the projects, the static fallback against the run-time output, `set-site-url.js`, the structured data's facts and absences, the metadata lengths.

### Prompt 19 — Conversion and trust review (2026-11-30)

A review of the path from interest to enquiry, as a visitor with a project and a phone in hand, using only what is true. No route, lead key, admin file or business fact changed; `buildLeadPayload` and the submit path are untouched.

#### Calls to action

- **One primary per viewport, measured.** The dock now steps down to its secondary style while any part of an in-page primary is on screen (looking 120 px past each edge, so it switches just before the button arrives), instead of at 60 % visible. A frame-by-frame scroll of every page at 390 and 1440 px found 19 frames with two primary buttons in view on the previous build and none now.
- **Context everywhere.** The dock, the index overlay and the footer pass the page they are pressed on as the lead's context ("Studio", "Portfolio — Graphite Gloss Kitchen"), so every enquiry records where it was made.
- **WhatsApp speaks the page's language.** The Interior Design page opens WhatsApp with "Hello IN-ARCH, I would like to discuss an interior project.", a case study with "Hello IN-ARCH, I am interested in a project like {title}." (a WhatsApp link now sits beside "Discuss a project like this"), and the sheet's WhatsApp links follow the CTA that opened it. The footer's WhatsApp link now carries the site's greeting.
- The Expertise page ends with "View the portfolio", so every page but Contact shows or links to the studio's real work.

#### The form

- "Questions about fees or process?" under every form links to the FAQ that answers "how do I start" and "what does it cost".
- The success state adds "If you would rather not wait for our call, message the studio on WhatsApp now.", and its WhatsApp message carries the visitor's name.
- The duplicate and failure brief is one readable line per thing typed — name, service, where the enquiry was made, email, location, area, budget, then the message as typed — and never longer than 600 characters.
- Contact's form hint now says exactly what is required: "Your name, phone and what you need are enough to start; the rest helps us prepare."

#### Trust

- "Projects are led by Ar. Mohammad Hassanuddin, Principal Architect, registered with the Council of Architecture, India." — at the head of the lead sheet and under the studio's details on Contact (where it replaces the separate "Principal architect" fact).
- "Read our reviews on Google" is wired for the footer and Contact but stays hidden until the owner supplies the profile (D-12); no rating is ever shown.
- A sweep of the code and of every page's rendered text found no superlative, unsourced number, promise of time or price, or quotation to remove.

#### Added

- **`src/utils/track.js`** — the measurement hook (D-18). `track(event, data)` pushes to `window.dataLayer` only when a tag manager has created it; otherwise it does nothing (no script, cookie or request). Events: `lead_modal_open`, `lead_submit_success`, `lead_submit_duplicate`, `lead_submit_error` and `contact_click` (call, WhatsApp, email, directions), with the source and service only — never a name or a number.

#### Tests

- 531 tests (+21): the hook, the brief (encoding, the 600-character cap, Devanagari), the greetings, the attribution, the shell's page context and the hidden review link, and the form's new states.

### Prompt 20 — Final QA and parity (2026-11-30)

The whole site checked end to end against the functional inventory, at every breakpoint, with the admin proven unchanged; the evidence and the go-live list are in [`prompts/FINAL_REPORT.md`](prompts/FINAL_REPORT.md). No page, style, route, lead key or admin file changed.

#### Fixed

- **The previous brand in every built chunk.** Webpack names its chunk loader after `package.json`'s `name` (`webpackChunkdulcey_lead_services_website`); the package is now `in-arch-website`, with an accurate description and keywords. Previous-brand wording is gone from public source and script comments, and the submit function's documentation now says what the form does (phone required, email optional).
- **Dead code.** Eleven `index.js` re-export files that nothing imported are deleted; the `analyze` script, whose tool is not installed, is removed.

#### Documentation

- `README.md`, `CUSTOMIZATION_GUIDE.md` and `SEO_GUIDE.md` rewritten for the repository as it is: the stack, running the site with the API and admin, the routes, the structure, lead storage (including its known concurrent-write defect), environment variables, the QA scripts; where every fact, service, project, FAQ and token lives; the admin-bound values; the SEO layers, schemas and checklist.

#### Added

- **`scripts/qa/`**: `api-check.js` (the lead API by direct requests), `public-walk.js` (the public functional inventory: routes, deep links, filter, shell, the lead sheet from every CTA, states, SEO), `admin-walk.js` (the admin screen by screen, with credentials never printed) and `final-check.js` (everything in order, `npm run qa:final`).

#### Found, not fixed (frozen code; owner decisions)

- The lead store loses data when writes overlap on a parallel server (`public/api/leads.php` holds no lock from read to save); the admin's bulk status change triggers it. The fix is described in the final report and needs approval to edit the frozen API.

## [2.31.0] — 2026-08-20 — Who We Serve hero: the right edge dissolves too

`[2.30.0]` drew the frame at the section's full width, which put the
photograph's darkest tenth — a near-black suit cuff and dark office — hard
against the window, in the one part of the section the white has finished
letting go of. The result read as a pasted rectangle: a black slab bounded on
the left by the end of the scrim's plunge, on the right by the window, and on
top by the header's own bottom edge, sitting inside a section that dissolves
into paper on every other side. It was visible from 390px up and worst around
1024-1440px, where the slab is widest relative to the hero.

This feathers that edge and eases the plunge that meets it. **No image files
change**, no markup changes, and nothing about the sizing, the copy, or the
sub-920px band moves.

### Changed

- **The frame's right edge is feathered.** `--right-ramp: 22%` on `.bg` in
  `src/pages/Industries/sections/HeroSection.module.css`, mirrored into
  `--feather-x` as the same nineteen `s5(t)^3` alphas the left ramp uses,
  measured inward from `100%`. One gradient still, not a third mask layer:

  ```css
  /* was — one rise, then opaque to the edge */
  --feather-x: linear-gradient(to right, …, rgb(0, 0, 0) var(--left-ramp));
  /* now — rise, plateau, fall */
  --feather-x: linear-gradient(
    to right, …, rgb(0, 0, 0) var(--left-ramp),
    rgb(0, 0, 0) calc(100% - var(--right-ramp)), …,
    rgba(0, 0, 0, 0) 100%
  );
  ```

  A flat fraction at every viewport, with no breakpoint — the same 22% on a
  phone, a tablet and a 2560px desktop. Unlike the left ramp it never meets a
  run of copy, so it has nothing to anchor to; the only thing it has to clear
  is the photograph's own darkest column. **22% rather than 16%** because at
  16% the cuff still arrived at the window with visible weight, and at 30% the
  fade took the arm with it. At 22% the arm and cuff still read as the subject
  and the black behind them is gone by the edge.

  This is a deliberate departure from the home and expertise heroes, which
  leave their right edge to the window. It is warranted by the file rather
  than by taste: this photograph's column deciles run 167 / 161 / 156 / 150 /
  140 / 119 / 92 / 52 / 66 / 43, so its last tenth is the darkest thing on the
  page, where the expertise photograph stays mid-toned across.

  The two horizontal ramps never meet. The left one peaks at `80vw - 714px` —
  52% of the frame at 2560px, 62% at 3840px — so left + right stays under 85%
  of the width at any viewport a browser will render.

- **Both segments of the desktop plunge are eased.** They were bare linear
  ramps whose stops at `--copy-edge` and `+8%` are slope discontinuities, and
  the file's own note recorded that each drew a soft vertical band. Each
  segment is now sampled on smootherstep against its own endpoints —
  `0.75 - 0.68 * s5(k/20)` across the first 8%, `0.07 * (1 - s5(k/20))` across
  the second — so the envelope is unchanged (still exactly 0.75 at
  `--copy-edge`, 0.07 at `+8%`, 0 at `+16%`) and only the corners go. The
  earlier objection to easing — that it would move where the white lets go —
  applied to easing the plunge as one curve, not to easing each segment.

### Contrast

Unchanged, and every figure in the file's tables still holds as a floor. The
copy all sits left of `--copy-edge`, where the 0.75 shelf and the 0.8 band are
untouched; the eased plunge only ever adds white relative to the old ramps;
and the right feather only ever removes photograph. Nothing anywhere on the
route gets a darker backdrop than it had.

### Measured

Mean of `mask x (1 - scrim)` over the hero's own box, from 920px up: **17-29%**
of full strength, against 30-43% before, with **0-16%** of the section drawn
at over 90% of it against 14-33%. Over the frame's own box, at
360 / 768 / 919 / 920 / 950 / 1024 / 1440 / 1920 / 2560px:
**45 / 35 / 29 / 17 / 18 / 19 / 21 / 19 / 17%**.

The wide end gives up the most, and that is the point — the strip those
numbers counted was reading as a slab rather than as picture. Between 920px
and about 1030px nothing in the section now reaches 90%; the left ramp, the
plunge and the right ramp leave no gap there and the picture peaks around
0.6-0.7 instead, which is where it looks best on this file.

The stale transmission table that sat on `.scrim` (`65 / 50 / 42 / …`) has
been replaced rather than adjusted: it could not be reproduced by any
measurement of the shipped rules and predates the full-width frame. Both
tables now state their method so the next change can re-measure them.

## [2.30.0] — 2026-08-20 — Who We Serve hero: the photograph outgrows the hero

`[2.29.0]` gave this hero the whole-photograph treatment, and the sizing it
used — `max-width: 100%; max-height: 100%` — fitted the frame INSIDE the
section. That is what this changes. The frame is drawn at the section's full
width at every viewport instead, so from about 875px up it is taller than the
hero and hangs below it. Nothing is cropped in either arrangement; what moved
is which box the picture is fitted to.

**No image files change.** `/images/hero-industries-v2*` is the same cut of the
same master, and `scripts/generate-images.js` is untouched.

### Changed

- **The frame is sized to the section's width, not fitted inside the section.**
  `.bg` in `src/pages/Industries/sections/HeroSection.module.css`:

  ```css
  /* was */
  right: 0;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  /* now */
  left: 0;
  width: 100%;
  height: auto;
  ```

  `height: auto` against a stated width is still the replaced-element
  algorithm, so the intrinsic ratio picks the height and nothing can crop,
  letterbox or stretch the file. The frame is `W x W/1.875` at every viewport:

  - **Below ~875px** it is shorter than the hero and the drawing is byte-for-
    byte what `[2.29.0]` shipped — the same band across the top, 375x200 of a
    375x438 hero, 768x410 of 768x467. Phones and small tablets are untouched.
  - **Above that** it is taller than the section, and the overhang is drawn:
    1024x546 against a 511px hero, 1440x768 against 553px, 1920x1024 against
    555px, 2560x1365 against 560px. Contain-to-fit had capped the frame at
    about 1040px wide however wide the window got (1037px at 1440px, 1041px at
    1920px, 1050px at 2560px), so the picture was at its smallest share of the
    section exactly where there was most room for it.

  Measured over the hero's own box, the photograph now delivers **30-43%** of
  full strength from 920px up, against 31-35% before, with **14-33%** of the
  section drawn at over 90% of it. The gain is all at the wide end: 43% / 30%
  at 1920px against 32% / 25%.

- **`overflow: hidden` is gone from `.hero`**, which is what lets the overhang
  be seen rather than cut. There is nothing left to clip horizontally — the
  frame is exactly the section's width — and the frame only adds downward
  scroll overflow, which the sector grid already exceeds several times over.

- **`.page > * + *` in `IndustriesPage.module.css` lifts every section after
  the hero onto its own stacking level.** `.bg` is an absolutely positioned
  child of a positioned section, so by default it paints after the in-flow
  sector cards, i.e. over them. The sections carry no background of their own,
  so the overhang still shows between and around the white cards — it simply
  can no longer cover them. Done on the siblings rather than by pushing the
  hero behind with a negative `z-index`, which would depend on nothing above
  `.page` ever painting a background.

- **`.scrim` follows the frame down**: `inset: 0` became
  `top/left/right: 0` + `height: max(100%, calc(100vw / 1.875))`. The scrim
  used to be the hero's box, which was also the frame's box; now that the frame
  overhangs, a scrim stopping at the section would have drawn a hard horizontal
  seam across the picture — a quarter of it above the line, all of it below.
  Both gradients are uniform along the axis this extends, so extending them
  changes nothing inside the hero.

- **The bottom feather learned about the overhang.** `--bottom-ramp` went from
  `max(80px, 20%)` to `max(80px, 20%, calc(100% - 500px))`. The two original
  terms still bind up to ~1170px of viewport and are unchanged there; the third
  is the overhang term, `100%` being the frame's height and 500px the hero's
  own to within the range it moves over up here (486px at 920px, 553px at
  1440px, 555px at 1920px). It starts the fade level with the bottom of the
  section and finishes it on the frame's own bottom edge, so the photograph is
  complete and still at 84-94% strength where the hero ends and has gone to
  nothing by the time the sector grid is under way — 268px of ramp at 1440px,
  524px at 1920px, 865px at 2560px. Raising 500px shortens the ramp and puts
  more photograph behind the cards; lowering it starts the fade before the hero
  ends.

- **The left feather is anchored to the eyebrow from 920px up.** It was a flat
  16% of the frame's width, and below 920px it still is — the stops resolve to
  the same 2.4% … 16% list as before. Above it the frame now reaches the copy
  column, which it never did under contain-to-fit, and 16% of 1440px ends at
  230px, exactly where the `.eyebrow` sets. The desktop scrim's 0.75 plateau
  transmits a quarter of whatever is beneath it, and an 11px `--red` run with
  no plate of its own cannot afford a quarter of this photograph. So
  `--left-ramp` becomes `max(6.4vw + 240px, 80vw - 714px)` — 1.6x the
  eyebrow's own right end, i.e. 299px at 920px, 438px at 1440px, 822px at
  1920px, 1334px at 2560px. `s5^3` holds under 0.04 across the first 40% of a
  ramp, so the eyebrow sits on all-but-bare paper and the picture arrives at
  full strength just past it, under the headline.

  Worst-pixel contrast on the real composite, sampled under every glyph run at
  920 / 950 / 1024 / 1160 / 1440 / 1920 / 2560px — the eyebrow's **worst case
  improves**, and nothing else crosses a floor:

  | run      | now         | `[2.29.0]`  | floor |
  | -------- | ----------- | ----------- | ----- |
  | eyebrow  | 4.55-4.87:1 | 4.08-5.24:1 | 4.5   |
  | accent   | 3.10-3.34:1 | 3.10-4.36:1 | 3     |
  | lede     | 4.72-5.99:1 | 4.80-7.45:1 | 4.5   |
  | headline | 12.5-15.1:1 | 15.1-19.7:1 | 3     |

  Below 920px none of these move: the geometry there is what it was.

- **Both feather stop lists are now written against their own custom
  property.** They are the same nineteen alphas at the same twentieths they
  have always been; the horizontal one could stop being a bare percentage
  because the length it is a fraction of is no longer a constant.

### Notes

- `sizes="100vw"` was a deliberate overstatement and is now exact, the frame
  being the viewport's width. The `srcset` tops out at 1920w, so a window wider
  than that upscales it — 1.33x at 2560px, on a defocused backdrop under a
  scrim. A `widths: [2370, 1920, 960]` override on this photo in
  `scripts/generate-images.js` (2370 is the master's own width) is what would
  end that if a wider candidate is ever wanted.
- The other four heroes are untouched. This is the only one whose backdrop
  leaves its own section.

## [2.29.0] — 2026-08-20 — Who We Serve hero: the same treatment, on the same photograph

`/expertise` got the whole-photograph treatment in `[2.28.0]`. This applies it
to `/industries`, which was the last hero still drawing its backdrop through
`object-fit: cover` — two separate hand-cut framings (`center 45%` on desktop,
a re-cropped `--band` below 920px) inside a box overscanned for parallax, under
a two-layer white overlay that tinted the entire section on top of an
`opacity: .9` veil.

**The source file does not change.** `/images/hero-industries-v2*` is still cut
from the client's `iStock-2272021169` master (2370x1264, 1.875:1) —
`https://res.cloudinary.com/dzokcuzo/image/upload/v1786720389/iStock-2272021169.jpg`,
already the registered source in `generate-images.js`, which is untouched apart
from its note. Nothing was re-downloaded, re-encoded or renamed.

### Changed

- **The photograph is drawn whole at every viewport, phone included.**
  `object-fit` / `object-position` are gone, along with both hand-cut framings
  and the `--band` re-crop; the sizing is the same replaced-element rule
  `[2.28.0]` gave `/expertise`:

  ```css
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  ```

  The file is 1.875:1 — wider than the expertise hero's 1.63:1 — so it crosses
  from width-limited to height-limited at a narrower viewport, and that
  crossover lands within a pixel of the stylesheet's own 920px breakpoint:

  - **Up to ~921px** `max-width` binds and the frame spans the section as a
    band across the top — 360x192 of a 360x432 hero, 375x200 of 375x438,
    758x404 of 758x467, and 910x485 of 910x486 at the breakpoint itself.
  - **Past that** `max-height` binds and the frame goes narrower than the
    section: 958x511 at 1024px, 1038x553 at 1440px, 1090x581 at 1920px. Pinned
    `top: 0` / `right: 0` it fills the hero's full height on the right while
    the copy column keeps plain paper on the left.

  Pinning right suits this composition independently of the copy: its column
  deciles run 167 / 161 / 156 / 150 / 140 / 119 / 92 / 52 / 66 / 43, so the
  subject — the dark suit cuff and the glowing KPI ring — enters from the
  right, which is the end the white lets go of.

- **The frame's two interior edges are feathered on the same
  smootherstep-cubed curve**, with the same stop list. Only the bottom ramp's
  length differs, and it is measured rather than copied: `/expertise` crosses a
  white desk at a mean of 202/255 (a 53-level step) and spends
  `max(64px, 18%)`; this file's bottom crosses the dark lower third of the
  dashboard at 123/255, a **131-level step**, so it spends `max(80px, 20%)` —
  interpolated between that and the home hero's `max(96px, 22%)` over a ~225
  step. The left ramp stays at 16%: the edge it crosses is defocused office at
  a mean of 165/255, the same kind of edge as `/expertise`'s.

- **The two-layer scrim is one white layer that holds only where the copy
  is** — the sub-920px band keyed to `--copy-top` at a 0.8 plateau, the
  920px-and-up shelf-and-plunge at 0.75, both lifted from `/expertise`
  unchanged.

- **`--copy-edge` is `calc(50vw + 232px)`, not `/expertise`'s `+ 384px`.** The
  run to clear here is not a display line — "Our expertise" / "Your industry"
  reach only 557px and 542px at the capped 88px size — but the first line of
  the 660px `.lede`. Its peak offset is at **950px**, a cusp rather than an end
  of the range: below it `.lede`'s `clamp(16px, 2vw, 19px)` grows the line at
  ~0.69px per px of viewport while `50vw` gains only 0.5, and above it the type
  caps and the offset falls monotonically to a constant `50vw + 12px`. The peak
  is `50vw + 219.9px`; 232 clears it with 12px to spare.

- **`opacity: .9` and `useParallax` are both gone from `.bg`.** The parallax
  was `parallaxPreset(-16)` over a box drawn at 120% of the section with -10%
  of overscan — the same rig `/expertise` ran until `[2.28.0]` — and that
  overscan _was_ the crop, so it cannot survive a rule that draws the whole
  frame. `Industries/HeroSection` no longer imports `useParallax` or
  `parallaxPreset`.

  **No hero on the site has a parallaxed backdrop any more.** Three comments
  still said otherwise and are corrected here: `Home/HeroSection.jsx` and
  `Home/HeroSection.module.css` both read "unlike the Expertise and Who We
  Serve heroes" (half-stale since `[2.28.0]`, fully stale now), and
  `Expertise/HeroSection.jsx` read "unlike the Who We Serve one". The hook
  itself stays live on `About/IntersectionSection` and `Home/BeliefSection`,
  which parallax a band and a glow rather than a placed frame.

### Measured

Photo signal is the mean of `mask x (1 - scrim)` over the frame's own area —
what survives of each of the photograph's pixels — with the share of the frame
drawn at over 90% of full strength beside it. The old overlay's two layers
multiply, so its figure is `.9 x (1 - av(y)) x (1 - ah(x))`: 9.6% of the frame
on average, at most 7% anywhere across the copy column, and never above 61%
anywhere at all.

| Viewport | Before    | After           |
| -------- | --------- | --------------- |
| 360px    | 9.6% / 0% | **64.9% / 49%** |
| 768px    | 9.6% / 0% | **50.3% / 34%** |
| 919px    | 9.6% / 0% | **41.6% / 24%** |
| 920px    | 9.6% / 0% | **39.4% / 16%** |
| 950px    | 9.6% / 0% | **40.1% / 17%** |
| 1024px   | 9.6% / 0% | **42.3% / 20%** |
| 1440px   | 9.6% / 0% | **54.6% / 35%** |
| 1920px   | 9.6% / 0% | **70.2% / 55%** |
| 2560px   | 9.6% / 0% | **88.0% / 77%** |

The two sides of the 920px breakpoint land within 3 points of each other, which
is what keeps the changeover from reading as a jump.

Worst-pixel contrast on the real composite — the photograph sampled under every
glyph run through both the mask and the scrim, at 360 / 375 / 768 / 919 / 920 /
950 / 1024 / 1440 / 1920 / 2560px: eyebrow **5.01-5.24:1** (floor 4.5), accent
**4.33-4.36:1** (floor 3, against its brightest fill `#E8293E`), lede
**8.81:1** at every width (floor 4.5), ink headline 18.7-19.7:1. The tightest
numbers are at **950px**, the same width `--copy-edge` is tightest at.

Unlike `/expertise`, this hero does **not** trade the eyebrow's AA rating for
the thinner white. The 0.75 and 0.8 plateaus are under the 0.853 an 11px
`--red` needs over a black pixel, but that case never arises here: the eyebrow
sets between 4% and 17% of the section's width, inside the frame's own 16% left
feather at every viewport, so what sits under it is nearly bare paper.

## [2.28.0] — 2026-08-20 — Expertise hero: the whole photograph, and white only where the copy is

The `/expertise` hero drew its backdrop through `object-fit: cover` inside a
box overscanned for parallax, under a two-layer white overlay that tinted the
entire section. Between them the photograph reached **11% of its own signal on
desktop and 21-26% on a phone, and no part of it at any width was ever more
than 90% clear** — while `cover` threw away 40% of the frame at 1440px,
including most of the laptop the composition is built around. This release
applies the treatment the home hero settled on in `[2.24.0]`: the entire
photograph, uncropped, at the largest size that fits inside the section, under
a single white layer that holds only where the copy is.

The source file does not change. `/images/hero-expertise*` is still cut from
the client's `iStock1559948366-mirrored` master, and `generate-images.js` is
untouched apart from its note.

### Changed

- **The photograph is drawn whole at every viewport, phone included.**
  `object-fit` / `object-position` are gone; the sizing is now

  ```css
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  ```

  the CSS 2.1 replaced-element algorithm rather than four independent
  constraints — a violated max- constraint scales the box down **preserving
  the ratio**, so nothing in the rule can crop, letterbox or stretch the file.
  `object-fit: contain` guarantees the same pixels and was rejected for the
  same reason it was on the home hero: it takes its SIZE from the box, so
  every percentage in the feather would measure the box rather than the
  picture.

  The file is 1.63:1 against a content-driven hero that runs 545-725px tall,
  which gives two regimes, both intended:

  - **Up to about 1030px of viewport** `max-width` binds. The frame spans the
    section edge to edge as a band across the top — 375x230 of a 375x545 hero,
    768x471 of 768x553, 1019x625 of 1024x625.
  - **Past that** `max-height` binds and the frame goes narrower than the
    section: 1136x697 at 1440px, 1182x725 at 1920px. Pinned `top: 0` /
    `right: 0` it fills the hero's full height on the right while the copy
    column keeps plain paper on the left.

  `right` rather than `left` is what makes the thin shelf affordable: at
  1920px the headline's first 374px never touch the picture at all. It never
  upscales — `sizes="100vw"` always selects a candidate at least as wide as
  the section.

- **Two edges land inside the page, and both are feathered** on `s5(t)^3`
  (smootherstep cubed) sampled at twentieths, composited with
  `mask-composite: intersect` so the bottom-left corner fades on both axes.
  LEFT runs 16% of the frame's width and exists only past ~1030px; it crosses
  the sitter's shoulder and the defocused window, a 95-to-157 level step
  against `#fff`. BOTTOM runs `max(64px, 18%)` — shorter than the home hero's
  `max(96px, 22%)` because it crosses the white desk, a 53-level step rather
  than that section's near-black sleeve. Worst deviation from linear over a
  10px window, measured against a flat near-black stand-in so the residual is
  the mask's own and never image detail: **0.4-2.8 levels** across 360-2560px,
  inside the 7-9 the home hero is held to.

- **The overlay is one layer at each breakpoint instead of two, and it stops
  where the copy stops.**

  - **Below 920px** the copy spans the frame, so the white is a horizontal
    band pinned to `var(--copy-top)` — the same custom property the copy's own
    padding reads, because the hero's height, the band's height and the copy's
    start all scale on different terms and a percentage that clears the first
    line at 375px does not at 768px. Above that stop the photograph is
    untouched: 36% of the frame at 375px, 25% at 768px, at full strength. The
    ramp is the 64px above `--copy-top`, plain smootherstep at twentieths
    (a scrim ramp hides its own gradient, not a photo edge), worst 10px window
    about 3.4 levels. The old horizontal companion layer is gone — the frame
    is full-bleed at these widths and has no left edge to clean up.
  - **From 920px** it is a flat **0.85** shelf across the copy column, then a
    plunge to 0.08 inside 8% of the hero and to nothing 8% after that. Flat,
    unlike home's 0.86 / 0.84 / 0.83 taper, because this frame is pinned right
    and past ~1280px does not reach the left edge at all — a taper there would
    be tuning the alpha of blank paper.

- **`--copy-edge: calc(50vw + 384px)`** anchors the plunge to the copy rather
  than the viewport. The run to clear is the accent's long line, "processes &
  performance", 958px at the capped 80px display size. Its peak offset is not
  at the wide end but at **1250px**, where the type has reached its cap and the
  container has not: `50vw + 377px`. 384 clears that with 7px to spare, and the
  scrollbar (which `vw` counts and the hero does not) adds a few more at every
  width.

- **`opacity: .9` and `useParallax` are both gone from `.bg`.** The opacity was
  a second flat veil over a picture this release is about seeing. The parallax
  cannot survive the sizing rule: scrub travel needs the photo drawn taller
  than its box so it never exposes an edge, which is the one thing drawing the
  whole frame will not do — the same call the home hero has always made.

### Measured

Photo signal is the mean of `mask x (1 - scrim)` over the frame's own area —
what survives of each of the photograph's pixels — with the share of the frame
drawn at over 90% of full strength beside it.

| Viewport | Before     | After           |
| -------- | ---------- | --------------- |
| 375px    | 25.5% / 0% | **47.3% / 37%** |
| 768px    | 23.7% / 0% | **33.8% / 25%** |
| 1024px   | 11.1% / 0% | **17.6% / 4%**  |
| 1440px   | 11.1% / 0% | **29.4% / 17%** |
| 1920px   | 11.1% / 0% | **42.5% / 31%** |
| 2560px   | 11.1% / 0% | **60.8% / 50%** |

That is as thin as the white goes, and the `.eyebrow` is what prices it: 11px
`--red` with no plate of its own, small text so AA wants 4.5:1, and `#D5192E`
scores only 5.23:1 on plain white — about 0.15 of relative luminance of
headroom, which no thinner white holds over the near-black laptop this
photograph is half made of. The `.grad-text` accent is second, at 3:1 for large
text measured against its brightest fill `#E8293E` (the strict test, since that
takes the darkest backdrop pixel anywhere under the run).

Worst-pixel contrast on the real composite, sampled over every glyph run at
360 / 375 / 414 / 768 / 919 / 1024 / 1280 / 1440 / 1920 / 2560px: eyebrow
**4.54-5.24:1** (floor 4.5), accent **3.11-4.36:1** (floor 3), lede
**6.23-8.81:1** (floor 4.5), ink headline 14.8-19.7:1, helper 3.22-3.38:1 —
the last being what `--grey-4` scores on plain white anyway. Every tightest
number is at **1024px**, which is the section's structural worst case: the
container has not yet reached its 1280px cap, so the copy owns the largest
share of the width it ever does, and the photograph still spans the section.
Re-measure there first.

## [2.27.0] — 2026-08-20 — The splash draws the "DLS" mark

The first-paint splash in `public/index.html` was the last surface still
drawing the old Cloudinary "D" icon. `[2.25.0]` had already moved the favicon
and the whole PWA icon set to the self-hosted "DLS" mark, so a visitor saw the
"D" for the second or two before React mounted and the "DLS" mark in the tab
beside it. This release puts one mark on every surface.

### Changed

- **The splash `<img>` is `/images/logo/dls-mark-860.png`.** The same file
  `scripts/generate-icons.js` cuts the icon set from — self-hosted,
  transparent, and immutably cached — replacing the hard-coded
  `res.cloudinary.com/.../Dulecy-Logo-Icon_hylrpw.png` URL. Its `width`/
  `height` attributes are the mark's intrinsic `860`/`460`, matching
  `MARK_SIZE`.

- **It is preloaded.** The splash markup sits in `<body>`, which the parser
  only reaches after all of `<head>`, so a `<link rel="preload" as="image">`
  starts the fetch earlier. Unlike the home-hero preload beside it, this one is
  static rather than route-guarded — the splash renders on every route.
  Verified in the browser: one request for the file, served from the preload.

- **`.loader-logo-img` is sized for a 1.87:1 mark, not a square.** The rule
  gains `aspect-ratio: 860 / 460` so the box is reserved before the PNG
  decodes, `max-width: 100%` so it stays inside `.loader-wrapper`'s 232px
  content box, and `width` goes `180px → 200px`. The width bump is the shape
  change: at 1.87:1 the old 180px drew a 96px-tall block where the square "D"
  stood 180px tall, which read as an afterthought above the 232px progress bar.
  The splash is one fixed size at every viewport, so this is identical on every
  device; measured 200×107 with no horizontal overflow at 320 / 375 / 768 /
  1440px.

### Removed

- **The `res.cloudinary.com` `preconnect`.** The splash was the only asset on
  that origin in the first-paint path, and nothing in `src/` has drawn a
  Cloudinary asset since `[2.18.0]`. Confirmed on a reload: the page issues no
  request to Cloudinary at all.

### Not changed

`siteConfig.logoIcon` and `logoAt()` stay exported, with their comments
updated to say the splash has moved off them. `logoIcon` now has **no consumer
anywhere**; it is kept as the archive of the original "D" mark, and its
public_id still must not be folded into a "Dulecy" → "Dulcey" rebrand pass.

## [2.26.0] — 2026-08-20 — The icon set is transparent

`[2.25.0]` made the "DLS" mark the favicon but kept the old generator's
flatten-onto-white step, so every output shipped on an opaque plate: a white
square in the browser tab, in the PWA install prompt, and behind the mark on
every home screen. The mark's own artwork is full-alpha `#ED1C24` on nothing.
This release stops discarding that.

**No new artwork, and no markup change.** `dls-mark-860.png` is untouched,
every output keeps its filename and size, and `index.html` / `manifest.json`
already point at all seven files. Only the generator's compositing changed.

### Changed

- **`scripts/generate-icons.js` preserves alpha end to end.** `extractMark()`
  drops its `.flatten({ background: WHITE })`, `squareIcon()` takes
  `TRANSPARENT` (`alpha: 0`) for every canvas, and the `resize()` pads with
  alpha rather than the default black. Verified on the output: all six PNGs
  now report `alphaMin=0, alphaMax=255` where they previously reported
  `alphaMin=255`.

  `trim({ threshold: 10 })` changes role rather than going away. Under
  `[2.25.0]` it ran after a flatten and was documented as defensive; it is now
  the step that removes the source's transparent margin, which is what keeps
  `WIDTH_PCT` measuring the glyphs instead of the glyphs plus padding.

- **`favicon.ico` carries real transparency.** `png-to-ico` writes three
  32-bit BGRA entries (16/32/48); sampling the decoded pixel data confirms
  alpha `0` at all four corners and an opaque glyph interior at centre. No
  1-bit AND-mask fallback is involved, so the tab icon has soft edges at every
  size rather than a keyed-out fringe.

### Known trade-off

Two surfaces are transparent **against platform guidance**, by explicit
request:

- **`apple-touch-icon.png`** — iOS does not honour alpha on home-screen icons
  and composites the transparent region onto **black**, so the mark reads red
  on black there instead of red on white.
- **`maskable-192.png` / `maskable-512.png`** — the maskable contract assumes
  an opaque bleed, because the launcher crops the canvas to its own shape;
  with alpha, what appears behind the mark is left to the launcher.

The generator keeps an otherwise-unused `WHITE` constant so either can be
returned to an opaque plate by swapping one argument, with no other change.
It is documented as deliberate in the script header, `CLAUDE.md` and
`SEO_GUIDE.md` — do not remove it as dead code.

### Notes

- `public/.htaccess` already caps the fixed-name root icon set
  (`favicon.*`, `apple-touch-icon.png`, `logo192/512`, `maskable-*`) at a
  revalidated day rather than the immutable year `/images/**` gets, so
  returning visitors pick the new icons up without a filename bump.

## [2.25.0] — 2026-08-20 — The favicon is the "DLS" mark

The site's icon set was still cut from the old Cloudinary "D" monogram — the
one asset the Dulcey rebrand never replaced. `[2.3.0]` self-hosted the
wordmark, `[2.17.0]` added the client's "DLS" initialism mark, and `[2.18.0]`
took away that mark's only surface (the Home hero watermark), leaving it
shipped but unused while every browser tab, home-screen icon and PWA install
still showed a "D" that appears nowhere else on the site. This release makes
the "DLS" mark the icon.

**No new artwork.** `public/images/logo/dls-mark-860.png` is byte-identical —
860x460, full-alpha `#ED1C24`, already trimmed to its own glyphs. Only the
generator's source and the derived PNGs changed.

### Changed

- **`scripts/generate-icons.js` reads the "DLS" mark off disk.** The old
  `LOGO_ICON_URL` `fetch()` of `Dulecy-Logo-Icon_hylrpw.png` is replaced by a
  `MARK_FILE` path, so the script no longer needs network access — a real
  convenience, since the one asset it used to depend on lives under a
  public_id that must never be folded into a brand find-and-replace.

  The flatten-then-trim step stays, but for a different reason: the "D" arrived
  with a white circle baked onto a transparent square and `trim()` was what
  made it legible at 16px, whereas the "DLS" mark has no padding to remove.
  It is kept defensively, so a future re-cut that ships with margin still
  produces a tight icon.

- **Every size is now driven by a width fraction, collected in `WIDTH_PCT`.**
  The mark is **1.87:1, not square**, so it letterboxes vertically on a square
  canvas and the old "D" percentages do not transfer — `0.92` filled the frame
  for a square mark and would leave this one 53% as tall as it is wide with the
  corners doing nothing. The values: `favicon 0.94` (16-48px, where every
  pixel counts), `apple 0.84` (iOS rounds the corners itself), `any 0.88`,
  `maskable 0.70`.

- **Regenerated**: `favicon.png` (32), `favicon.ico` (16/32/48),
  `apple-touch-icon.png` (180), `logo192.png`, `logo512.png`.

### Added

- **`maskable-192.png` / `maskable-512.png`, split out from the "any" icons.**
  A maskable icon has to keep its artwork inside a centred circle of 80% the
  canvas diameter, because Android crops to a circle or squircle of its own
  choosing. Solving `w²/4 + (w/1.87)²/4 <= (0.4s)²` for a 1.87:1 mark caps it
  at **~0.705 of the canvas width** — so the single `"any maskable"` file the
  manifest used to declare would have forced that padding onto the un-masked
  surfaces too (Chrome's install prompt, the tab-strip PWA icon), shrinking the
  mark there for nothing. Two files, two purposes: `0.88` for `any`, `0.70`
  for `maskable`.

- **A one-day cache cap on the root icon set** (`<FilesMatch>` in
  `public/.htaccess`, covering `favicon.ico`, `favicon.png`,
  `apple-touch-icon.png`, `logo192/512.png`, `maskable-192/512.png`), plus
  `image/x-icon` dropped from a year to a day in the `mod_expires` fallback.

  This is the change that makes the release actually reach anyone. Unlike
  `/images/**`, these files **cannot be re-versioned** — `favicon.ico` and the
  manifest `src` values are fixed names a browser looks up by convention — so
  a rebrand always swaps content behind an unchanged URL. The existing
  `ExpiresByType image/png "access plus 1 year"` would have handed every
  returning visitor the "D" for up to a year after deploy, and every existing
  home-screen install indefinitely. `/images/**` keeps its `immutable` year;
  only the root icon names are capped.

- **`sizes="180x180"` on the `apple-touch-icon` link** in
  `public/index.html`, so iOS picks it by declared size rather than by
  fetching it to find out.

### Notes

- **`siteConfig.logoIcon` is now a splash asset only.** Its last non-splash
  consumer was this generator. The Cloudinary URL stays exactly as it is —
  `Dulecy-Logo-Icon_hylrpw.png` is the asset's immutable delivery path, not a
  brand string — and the `public/index.html` splash `<img>` still hard-codes
  it. **The splash screen therefore still shows the "D"**, which is now the
  only place on the site that does; replacing it is a separate, deliberate
  pass, not a side effect of a favicon swap.
- `logoAt()` still has no caller, and `siteConfig.logoMark` / `MARK_SIZE` are
  still not drawn by anything in `src/` — the mark's surface is the build-time
  icon pipeline, which reads the file by path rather than through the data
  layer. Neither export is dead code.
- Re-cutting the mark now means four coupled edits, not two: new filename
  (`/images/**` is `immutable`), `logoMark` + `MARK_SIZE` in
  `siteConfig.js`, `MARK_FILE` in `scripts/generate-icons.js`, and a
  `npm run generate:icons` re-run. If the new artwork's aspect ratio is not
  1.87:1, `WIDTH_PCT.maskable` has to be re-derived from the safe-circle
  inequality above.
- `og-image.png` is untouched — `generate:og` composes the **wordmark**, which
  is correct for a social card and unaffected by this change.

## [2.24.0] — 2026-08-20 — Home hero: the whole photograph on desktop, and a thinner shelf

The release before this one put the desktop hero back on `object-fit: cover`,
which frames the file to the section and discards whatever does not fit — 46%
of the frame's width at 1440px, including the second figure on the left. This
release stops cropping it. From `min-width: 920px` the **entire** photograph is
drawn, at the largest size that fits inside the section, and the white overlay
over it comes down at the two stops that had headroom for it.

**Nothing below 920px changes.** The sub-920px stack — the placed frame at
`--bg-w`, its smootherstep-at-twentieths feather, and the veil-plus-fade
overlay — is byte-for-byte what it was, and was re-verified at 919px.

### Changed

- **The desktop photograph is drawn whole, uncropped.** `object-fit` /
  `object-position` are gone; the sizing is now

  ```css
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  ```

  which is the CSS 2.1 replaced-element algorithm rather than four independent
  constraints: with both dimensions `auto` the element starts at the file's
  intrinsic 2880x1094, and a violated max- constraint scales the box down
  **preserving the ratio**. Nothing in the rule can crop, letterbox or stretch
  it at any viewport. It stays an `<img>` — it is the LCP element on `/` and
  only an `<img>` carries `fetchpriority="high"`.

  Three regimes, all intended:

  | viewport | binds        | drawn frame | hero        |
  | -------- | ------------ | ----------- | ----------- |
  | 920      | `max-width`  | 910 x 346   | 910 x 922   |
  | 1440     | `max-width`  | 1430 x 543  | 1430 x 1002 |
  | 1920     | `max-width`  | 1910 x 726  | 1910 x 1020 |
  | 3440     | `max-height` | 2639 x 1003 | 3430 x 1003 |

  `object-fit: contain` would give the same guarantee about the pixels and was
  rejected for a specific reason: it takes its SIZE from the box, so the
  element box would stay the full section while the drawn frame sat inside it,
  and every percentage in the feather would then be a percentage of the box
  rather than of the picture. Sizing the element to the image is what keeps the
  mask landing on real edges — the same reason the sub-920px stack draws a
  placed frame.

- **It is pinned `top: 0` / `right: 0`, which leaves exactly one visible edge.**
  The top edge is the top of the page (the hero is first in `<main>`; the 68px
  header floats over it), so there is nothing for it to be an edge against. The
  right edge is the hero's right edge, ended by `overflow: hidden` exactly as a
  viewport ends any full-bleed image. The left edge only comes onto the page
  past ~2685px, where `max-height` binds and the frame goes narrower than the
  section — and it is left untreated on measurement, not assumption: the file's
  first 40 columns run 246-254 against a `#fff` section, an 8.7-level step at
  full strength, under a shelf at least 0.84 opaque there, so under 1.4 levels
  reach the page.

  Pinning the right rather than the left is what holds the composition in that
  height-limited regime. Because the frame spans the section everywhere else,
  image-x maps straight onto hero-x, so the joined hands (55.4%-85.7% of the
  file, skin centroid 68.1%) sit at those same fractions of the hero — the
  clasp still at 68%, just right of where "impact" ends — with no framing
  constant left to tune.

- **The bottom edge is feathered to nothing**, with `--feather-y` restated for
  the breakpoint as a single `to top` ramp of `--bottom-ramp: max(96px, 22%)`,
  smootherstep-cubed sampled at twentieths (alpha at `k/20` of the ramp is
  `1 - s5(1 - k/20)^3`). The percentage is what the ramp costs the picture; the
  96px floor is what it has to be worth on a short frame. Measured as the worst
  10px luminance window in the composite against a per-column flat stand-in,
  which isolates the mask's own curvature from image detail:

  | viewport        | 920 | 1440 | 1920 |
  | --------------- | --- | ---- | ---- |
  | bare 22%        | 9.4 | 4.5  | 6.3  |
  | `max(96px,22%)` | 4.9 | 3.8  | 5.2  |

  against the 7-9 levels this section is held to. Because the curve spends its
  length lazily — alpha is still 0.97 two fifths of the way in — the visible
  part of the fade is only the last ~9% of the frame, so the picture still
  reads as complete.

- **The desktop shelf is thinner: `0.91 / 0.88 / 0.83` → `0.86 / 0.84 / 0.83`.**
  In signal rather than alpha, what survives of the photo's own pixel under the
  copy column goes from 0.09 to 0.14 at the left edge and from 0.12 to 0.16 at
  30% — half again and a third again.

  **The third stop does not move, because it is what prices the accent.** The
  red on "impact" is the one run of copy that is colour-bound rather than
  ink-black, and it sits close enough to `--copy-edge` that the alpha under it
  is set almost entirely by that stop: at 1920px its darkest column reads 0.79
  of the way from the second stop to the third, so lowering the first two costs
  it 0.841 → 0.832 of white while buying the whole left column. Measured
  against the accent's brightest fill (#E8293E), taking the darkest backdrop
  pixel anywhere under the word:

  | viewport | 920  | 1280 | 1440 | 1920 | 2560 | 3440 |
  | -------- | ---- | ---- | ---- | ---- | ---- | ---- |
  | accent   | 4.36 | 4.30 | 3.32 | 3.11 | 3.11 | 3.19 |

  against a **3:1 floor for large text**; the shelf it replaces read 3.17:1 at
  its own worst width. The ink headline never drops below 12.8:1 and the lede
  below 6.2:1. Do not thin the third stop.

- **The pillars row is better off, not worse.** Its fourth number is 14px
  `--red`, the least forgiving colour in the section, and `--copy-edge`'s
  `+ 320px` is still fitted to it. With the frame ending 460px above the row at
  1440px and 294px at 1920px, the red now measures 4.7-5.0:1 at 2560px and
  4.25:1 at 3440px — the only widths where the feathered tail reaches it at
  all — against 3.7-4.1:1 under the cropped backdrop.

## [2.23.0] — 2026-08-20 — Home hero: the desktop photograph fills the section again

The eight releases before this one refined a _placed frame_ on desktop — a
photograph drawn at a stated width, bled past the hero's right edge, and
feathered on three sides so its edges dissolved rather than cut. This release
retires that machinery **at `min-width: 920px` only** and puts the desktop hero
back on the framing it shipped with earlier in the rebuild: the photograph
covers the section, and one horizontal overlay carries the copy.

**Nothing below 920px changes.** The sub-920px stack — the placed frame at
`--bg-w`, its smootherstep-at-twentieths feather, and the veil-plus-fade
overlay — is byte-for-byte what it was, and was re-verified at 375px.

### Changed

- **The photograph covers the desktop hero** — `object-fit: cover` at
  `object-position: 68% 50%` on an `inset: 0` box, replacing the `--bg-w` /
  `--bg-right` / `--bg-top` placement and the `--feather-x` / `--feather-y`
  masks (all four are switched off from 920px up; all four still run below it).
  It stays an `<img>` rather than becoming a CSS background, because the
  element is the LCP element on `/` and only an `<img>` carries
  `fetchpriority="high"`.

  The file is 2.63:1 and the desktop hero runs about 1.9:1, so `cover` is
  height-limited at every real desktop viewport and only the horizontal
  position carries the composition. **68% is measured off the file, not
  chosen**: the joined hands span 56.1%-81.1% of its width with the skin
  centroid at 68.0%, so a percentage `object-position` pins the clasp at 68%
  of the hero — just right of where "impact" ends — at every width. Measured
  on the shipped WebP, the hands land at:

  | viewport | 920     | 1024     | 1440     | 1906     |
  | -------- | ------- | -------- | -------- | -------- |
  | hands x  | 329-937 | 395-1014 | 658-1318 | 972-1638 |

  Move the subject by re-cutting the file, not by re-tuning this number.

- **The desktop overlay is one layer again — a shelf and a plunge.** The
  `.scrim::after` shield and its `--shield-mask` are gone (they existed to hold
  white over a placed frame that stood directly behind the headline; with the
  photograph on `cover` the horizontal fade carries the whole job), and so is
  `--accent-edge`, which only the shield read.

- **The shelf is three points thinner than the framing it restores** —
  `0.94 / 0.91 / 0.86` → **`0.91 / 0.88 / 0.83`**, with the plunge's landing
  at `0.10` → `0.08`. The shelf is where nearly all of the photograph lives
  (the clasp is pinned at 68% and `--copy-edge` runs 68-73%, so the subject is
  mostly under it), so three points is not the nothing it sounds like: the
  share of the photo's own pixel surviving under the shelf goes from about 14%
  to about 17%.

- **`--copy-edge` is back to `calc(50vw + 320px)`, from `+ 275px`.** The
  `+ 275px` value was fitted to the headline alone, which was correct while the
  placed frame kept the pillars row clear of the photograph. With the
  photograph covering the section that row is over it again, and it runs wider
  than the headline — so the shelf is fitted to the row, as it was before.

### Measured

Sampled over the real composite (the shipped WebP drawn through the same
`cover` mapping, multiplied by the fade's own alpha at each x), worst pixel in
each element's box:

| element                      | 920       | 1024      | 1440      | 1906      | floor |
| ---------------------------- | --------- | --------- | --------- | --------- | ----- |
| accent "impact" vs `#E8293E` | 3.28      | 3.26      | 3.26      | 3.27      | 3:1   |
| headline, ink                | 14.8-15.4 | 14.7-15.3 | 14.7-15.3 | 14.7-15.2 | 4.5:1 |
| lede, `--grey-2`             | 6.60      | 6.56      | 6.65      | 6.54      | 4.5:1 |
| pillar labels, ink           | 16.0-16.6 | 15.2-19.5 | 10.3-16.4 | 7.2-19.7  | 4.5:1 |

**The accent is still what prices the shelf**, and 0.83 is the floor: it is
the one run of copy in the section that is colour-bound rather than ink-black,
it measures 3.26-3.28:1 across 920-1906px, and each point off the shelf costs
about 0.065. Do not thin it further without re-measuring the accent that way.

### Known, and accepted

- **The pillar numbers sit on photograph again, and two of the four fall below
  4.5:1.** They are 14px `700` `--red` (`#D5192E`) — normal-size text, so the
  4.5:1 threshold applies — and that colour has only 5.24:1 to give _on pure
  white_. Over the composite they read **4.12-5.24:1** across 920-1906px. This
  is a property of the framing this release restores rather than of the
  thinning: at the `0.86` shelf the same row reads 4.16-5.24:1 and still fails
  the same two. The placed frame the release before this one used kept that row
  off the photograph entirely, which is what bought it pure white. Lifting the
  row over the 4.5:1 line means either a second layer under it or a larger /
  darker numeral — neither is in the scope of this change.

- **The desktop fade's ramps are linear**, unlike the smootherstep-at-twentieths
  curves `[2.20.0]` rebuilt everywhere else. The stops at `--copy-edge` and at
  `+8%` are slope discontinuities, so a soft vertical band is visible at each
  under a close look. It is the shape the desktop hero is specified to have,
  and the plunge is steep enough that easing it would visibly move where the
  white lets go rather than only how.

- **The "DLS" watermark is not restored.** `siteConfig.logoMark` still has no
  surface in `src/` — see `CLAUDE.md`. Only the photograph and the overlay
  moved here.

## [2.22.0] — 2026-08-20 — Home hero: the photograph, moved off the accent

The four releases before this one were all about the _overlay_ — its lines,
its rectangles, how much of the photograph it was allowed to keep. This one
moves the photograph itself, and it is the only change: one number, on the
desktop rule alone.

**At 11% bleed the clasped hands had converged onto "impact".** The frame's
width tracks the viewport (`92vw`) while the copy caps at a 1280px container,
so the hands' left edge and the headline's right edge do not stay parallel —
they close as the viewport narrows. Measured as the gap between the accent
word's right edge and where the hands begin, 1440px sat at **22px**: close
enough that the clasp read as pressed against the word rather than placed
beside it, and below about 1300px it crossed over and started under the copy.

### Changed

- **`--bg-right` is `-13.5%` of `--bg-w`, from `-11%`** — desktop only
  (`min-width: 920px`). Nothing below the nav breakpoint moves: the frame
  still bleeds 14% there, still pins to the top of the section, and the
  sub-920px overlay stack is untouched. Gap from the accent to the hands, at
  11% against 13.5%:

  | viewport | 920 | 1024 | 1280 | 1440 | 1920 | 2560 |
  | -------- | --- | ---- | ---- | ---- | ---- | ---- |
  | `-11%`   | −81 | −56  | −15  | +22  | +116 | +392 |
  | `-13.5%` | −56 | −31  | +14  | +55  | +161 | +440 |

  The crossover where the hands stop clearing the headline moves from about
  1300px to about 1235px. Below it they still start under the tail of the
  overlay, which stays the correct failure — a narrow desktop has no strip of
  hero the copy does not want.

- **What it spends is the right margin, and it stays sufficient.** The hero's
  right edge now falls at 86.5% of the frame against hands that end at 81.1%,
  so 5.4% of frame is left for the far sleeve to run off on: **53px** where
  `--bg-w` sits on its 980px floor (920-1065px), 72px at 1440px, 96px at
  1920px, 103px at 2560px. The clasp is 245px wide at that floor. 920px is the
  column that runs out first, not the widest one — re-measure there before
  raising the bleed again.

### Unchanged, and verified so

- **Contrast.** The accent on "impact" — the binding element, sampled across
  its whole box against its brightest fill `#E8293E` — reads **3.21-3.28:1**
  from 920px to 2560px against a 3:1 floor, within 0.03 of the release before
  it at every width. The lede improves slightly (4.74 → 4.99:1 at 2560px, its
  tightest width) because a little more of the frame's bottom feather moves
  out from under it.
- **The blending, which is already at its floor.** Measured against a flat
  near-black stand-in for the photograph — which isolates what the gradients
  contribute, since any curvature left is the mask's and never image detail —
  the worst 10px window in the whole desktop composite reads **7-9 levels** at
  920-2560px, and a translation cannot change it. Rebuilding `--feather-y` at
  fortieths and at eightieths instead of twentieths was measured and moves
  that to 9 and 8: the residual is the curve's own curvature quantised to
  8-bit output, not stop spacing. There is nothing left for more stops to buy,
  and the note now says so in the stylesheet so it is not retried.

## [2.21.0] — 2026-08-20 — Home hero: the last rectangle in the overlay

`[2.20.0]` took the _lines_ out of the hero by fixing every ramp's curve and
sampling. What it left behind was a _shape_. Behind the headline's first two
lines, from about 1440px up, the photograph carried a slab of extra strength
with a straight top edge and a straight right edge — a rectangle, soft-edged
but unmistakably rectangular, sitting inside an image that is otherwise all
dissolve.

**The cause was two independent ramps crossing the same band of hero.**
`.bg`'s top feather brings the photograph in over the top 34% of the frame;
`.scrim::after`'s mask brought the white in over 32%-42% of the _hero_. Those
are different coordinate systems, and they drift apart as the viewport grows:
the frame's top edge falls at 31% of the hero at 1024px but only 17% at
2560px, while the shield's ramp stayed at 32%. Wherever the photograph arrived
before the white did, the difference was visible as extra photograph — bounded
above by the frame's feather, below by the shield, and on the right by
`--copy-edge`. Three straight sides.

Measured as the peak composite photo weight in the copy column against the
level immediately below it, the slab ran **0.005 at 1024px, 0.068 at 1440px,
0.298 at 1920px and 0.345 at 2560px** — invisible on a laptop, plain on a
desktop, which is why it survived two releases of tuning.

### Changed

- **The shield's mask has no top ramp.** `--shield-mask` on `.scrim::after`
  is opaque from the top of the hero to 60%, then eased out to 78% as before.
  The copy column is therefore exactly `0.15 x mask` from the frame's top
  edge down — one monotone dissolve carrying nothing but the frame's own
  feather, at every width and every viewport height rather than at the ones
  that happened to get measured. Above the frame's top edge the shield paints
  white on white and costs nothing. The bottom ramp is unchanged and stays
  asymmetric: it is fitted to the lede, which is normal-size `--grey-2` on a
  4.5:1 floor.
- **`.bg`'s top feather is capped in pixels** — `--top-ramp: min(160px, 34%)`,
  replacing the flat 34%. What a ramp has to hide is a rate of change per
  pixel, not a share of the picture, so a ramp stated as a fraction of a frame
  that itself grows with the viewport gets longer than it needs to be exactly
  where the frame is biggest, and spends the surplus erasing photograph. The
  cap holds the seam constant instead: worst-band mask curvature over a 10px
  window reads **4.9 / 4.9 / 4.3 / 4.3 / 4.3** at 920 / 1024 / 1440 / 1920 /
  2560px, against 4.9 / 4.9 / 3.7 / 3.0 / 2.6 before — the same worst case,
  spread evenly, and still inside the 3.2-8.5 the edges have measured since
  `[2.20.0]`. `min()` and not a bare `160px` because the frame sits on its
  980px floor below about 1065px, where 34% is only 127px and already the
  shorter of the two: the cap may never lengthen the ramp.

### Result

Removing the slab did not cost photograph, because what the slab showed sat
_under_ the copy and the capped feather hands the same area back on the other
side of it, where nothing is over it. Mean photo weight across the band the
slab occupied (33%-100% of the hero wide, 27%-48% tall):

| Viewport | Band, before → after | Right of `--copy-edge`, before → after | Slab            |
| -------- | -------------------- | -------------------------------------- | --------------- |
| 920px    | 12.1% → 11.7%        | 36.1% → 36.0%                          | none either way |
| 1024px   | 12.9% → 12.6%        | 37.2% → 37.1%                          | none either way |
| 1440px   | 24.0% → 24.0%        | 40.1% → 42.7%                          | 0.068 → **0**   |
| 1920px   | 41.4% → **47.4%**    | 41.2% → **54.6%**                      | 0.298 → **0**   |
| 2560px   | 45.3% → **54.0%**    | 42.0% → **57.9%**                      | 0.345 → **0**   |

Headline contrast improves as a side-effect — **7.8:1 → 14.2:1 at 1920px** and
7.0:1 → 14.9:1 at 2560px, since the slab was the darkest thing under those two
lines. The accent is untouched at **3.25-3.30:1** from 920px to 2560px against
a 3:1 floor, and the lede at 5.2-6.9:1 against 4.5:1. Verified at 920 / 1024 /
1440 / 1920 / 2560px and at a short 1920x640 viewport, where the hero is 40px
shorter and every percentage stop lands somewhere different.

**Nothing below 920px changed.** Both edits are inside the desktop media
query, and the sub-920px stack cannot produce this defect: the frame bleeds
off both sides, its top edge sits under the fixed header, and the overlay
there is a full-width veil plus a full-height fade — no shield, no band, and
no corner of the frame on the page to blend.

## [2.20.0] — 2026-08-20 — Home hero: no seams in the overlay, and less of it

The overlay worked, but you could see how it was built. Two of its edges drew
visible lines across the photograph — one horizontal, along the top of the
frame, and one vertical, down the hero at `--copy-edge` — and the same defect
was present at six more places for the same reason.

**The cause was vertices, not alphas.** A CSS gradient interpolates linearly
between its stops, so a gradient is a piecewise-linear function and every
place its slope changes is a corner. The eye finds corners in a smooth ramp
(Mach banding) far more readily than it finds steepness. Three of them were
stacked here:

- `.bg`'s feather was `t^2.4`, which reaches full strength **still travelling
  at 2.4x**. Where it met the flat middle of the mask — 34% and 68% of the
  frame — the slope dropped to zero in one step. That is the horizontal line
  across the top of the photograph.
- The desktop overlay held a flat 0.50 to `--copy-edge` and then turned
  straight into a 7%-wide plunge, and the shield turned into a 3.5% one. Two
  corners, 66px apart, running the full height of the section. That is the
  vertical line.
- Every ramp was sampled at five or six stops, so each stop was itself a
  slope change worth 4-5 levels regardless of which curve it approximated.

`[2.19.0]`'s note put the frame's top edge at "2.6 levels across any 10px
window". That measurement averaged each row of the ramp before differencing
it, which smooths away exactly the vertex it was meant to find; measuring the
curvature of the composite directly puts the shipped edges at **9.8-31.9
levels**, which matches what is visible on screen.

### Changed

- **Every ramp in the hero is now an eased curve sampled at twentieths.**
  `.bg`'s four mask ramps use `s5(t)^3` (smootherstep cubed), which keeps
  `t^2.4`'s late bias — the part that was right — while arriving at **zero
  slope at both ends**, so neither vertex of a ramp is a corner. The six
  overlay ramps use plain smootherstep. Measured as luminance curvature over a
  10px window against the shipped WebP, the worst edge in the section falls
  from 9.8-31.9 levels to **3.2-8.5** vertically (14.1 at 375px, but that
  peak sits at y=64px, behind the fixed 68px header) and from 6.0-16.8 to
  **1.2-7.8** horizontally, across 375 / 768 / 900 / 920 / 1024 / 1280 / 1440 /
  1920 / 2560px. The alphas are generated, not hand-picked: `s5(t)^3` and
  `s5(t)` at `t = k/20`, `s5` being `6t^5 - 15t^4 + 10t^3`.
- **Each mask is declared once, as a custom property**, and read by both the
  prefixed and the unprefixed `mask-image` (`--feather-y` / `--feather-x` on
  `.bg`, `--shield-mask` on `.scrim::after`). At 38 stops a ramp, two
  hand-maintained copies would drift.
- **The desktop overlay is thinner: base 0.50 → 0.40, shield 0.70 → 0.75.**
  Those move together on purpose — `1 − 0.60 × 0.25` is the same **0.85**
  behind "impact" that `1 − 0.50 × 0.30` produced, so the binding contrast is
  untouched while everything the shield does not cover got lighter. The base's
  plunge is 10% of the hero (from 14%) and the shield's is 5% (from 3.5%);
  both are eased, and across the plunge the pair now leaves the hand with less
  white on it than the cornered version did, not more.
- **The shield's mask band opens at 32% of the hero instead of 25%.** This is
  where most of the extra photograph behind the headline comes from: nothing
  above the accent is colour-bound, so the shield has no work to do there. The
  copy column gains 10% at 1920px and 18% at 2560px. It is flat from 920px
  to 1440px, where the shield's ramp and the frame's own feathers already
  overlap almost exactly and there is nothing left in that band to uncover.
  The band's **bottom ramp stays at 78%** — the lede sits under it at 61%-71%
  of the hero and is 16-19px `--grey-2`, i.e. normal-size text on a **4.5:1**
  floor rather than large text on a 3:1 one. It measures 4.85:1 at 2560px;
  closing that ramp at 72% to match the top takes it to 3.50:1 and fails.
- **The sub-920px veil comes down 0.66 → 0.55 and the fade 0.36 → 0.24**, and
  **`.bg`'s mobile bottom ramp starts at 62% of the frame instead of 68%.**
  Those three move together. The accent word sits at 77%-93% of the frame's
  height at that breakpoint — inside the bottom ramp — so lengthening the ramp
  lightens the mask under the word by more than the thinner veil costs it.
  Thin the veil on its own and 900px, the tightest width, fails first.

### Notes

- **Contrast is level or better everywhere, on the same strict method**
  (each element's whole box against the darkest composite pixel under it).
  The accent holds **3.25-3.31:1** from 920px to 2560px — identical to the
  release before it, by construction — and **improves** below the breakpoint
  to 3.53:1 at 900px, 3.91:1 at 768px and 4.27:1 at 375px, against 3.46 / 3.66
  / 4.16. The ink headline never drops below 8.1:1 and the lede below 4.85:1
  (4.5:1 floor). The pillars row is over bare page white at 5.24:1 at every
  width, unchanged — `--copy-edge` still clears it.
- **How much more photograph you actually see depends on where you look, and
  the copy column is the honest answer for desktop.** The base alpha is the
  weakest of the three desktop levers, because the band where the frame is
  drawn at full mask is very nearly the band the shield covers — so left of
  `--copy-edge` it is the shield's top ramp, not the base, that had room to
  give. Over the hand the gain is 4-5% at every desktop width. Below the
  breakpoint, where the veil is the lever, the copy column gains 14% at 375px
  and 19% at 768-900px and the hand 9-16%.
- **The frame's top and bottom feather LENGTHS are unchanged** (34% / 32% on
  desktop, 20% on mobile) and the left ramp stays at 16%. Only the curve
  across them changed, so nothing about which part of the photograph is drawn
  moved — the fix was to how it dissolves, not to how much of it there is.
  Lengthening the mobile top ramp is actively worse: at 375px a 20% ramp
  finishes at 76px, just past the 68px header that hides it, while a 26% one
  finishes 24px down the visible page and doubles the curvature there.
- **Degradation is unchanged.** Engines without `mask-composite` union the two
  `.bg` ramps; engines without `mask-image` paint the shield unmasked, which
  composites to more white, never less.

## [2.19.0] — 2026-08-20 — Home hero: let the figure through the white, on every device

`[2.18.1]` thinned the desktop shelf to 0.89 → 0.86 → 0.82 and found its
floor there. The hero still read as white paper with a handshake on its right
third, and the reason was not the alpha: it was that a left-to-right fade
cannot uncover this photograph at all. The suited figure the hands belong to
occupies frame width 15.6%-56.1%, which at 1440px runs from 33% of the hero to
69.5% — and the copy runs to 69.5% too. **There is no strip of hero where the
figure is and the copy is not**, so every percent the shelf gave up was given
up under a glyph, and the shelf's tail was already fitted to the one glyph run
that could not afford it.

Two things were also hiding the figure that the overlay was being blamed for:
`.bg`'s left mask ramp ran 32% of the frame against a 16% blown-out window, so
its second half was erasing the torso rather than the frame's edge, and the
overlay's own vertical dimension was unused.

### Changed

- **The desktop overlay is two layers, split by axis** —
  `HeroSection.module.css`'s `min-width: 920px` `.scrim` plus a new
  `.scrim::after`. The base is a flat **0.50** across the copy column (from
  the 0.89 → 0.86 → 0.82 shelf), then the same plunge as before (0.10 at
  `--copy-edge + 7%`, 0 at +14%). The `::after` shield repeats that horizontal
  profile at **0.70** and is masked to the band of hero the red accent
  occupies — opaque 42%-60%, ramped in over the 17% above and out over the 18%
  below — so the two composite to **0.85 behind "impact" alone**, a shade more
  than the 0.845 the old shelf put there. It is a mask on a second layer and
  not a third gradient in the same `background` because stacked translucent
  layers union: a plain vertical band would have raised the white over the
  hands too, and only an intersection can hold white to one band of one column.
- **A `--accent-edge` custom property** (`calc(var(--copy-edge) - 400px)`)
  keys the shield's left ramp to the accent the way `--copy-edge` keys the
  plunge to the copy. The slack between the accent's left edge and
  `--copy-edge` measures 311px at 920px, 316px at 1024px, 352px at 1280px,
  362px at 1440px and 357px at 1920px — it stops growing once the display type
  hits its 104px clamp — so 400px starts the shield 38-89px ahead of the first
  glyph at every width.
- **`.bg`'s left mask ramp is 16% of the frame, from 32%** (`min-width: 920px`
  only). A luminance scan of the shipped WebP puts the figure's own left edge
  at 15.6%-20.7% of the frame depending on the row, with every column left of
  that at 246-252 — so 16% is exactly the blown-out window the ramp has to
  cross, and the 32% version was spending its second half on the torso, holding
  it at about 0.19 mask behind the headline.
- **The sub-920px pair is 0.66 veil / 0.36 → 0.20 → 0.04 fade**, from 0.7 and
  0.55 → 0.32 → 0.06. The split is deliberately not symmetric with the desktop
  pair: below the breakpoint the frame is pinned to the top of the section and
  is only about 40% of the hero tall, so the veil — which must be at full
  strength by the time the copy starts at 26% — already covers the frame's
  lower half whatever it is set to, while the strip above the copy belongs to
  the fade alone. Dropping the fade to 0.36 takes the photograph there from 45%
  of itself to 64%; dropping the veil the same distance would have bought a
  third as much and spent the accent's margin doing it.

### Notes

- **The reveal lives in the frame's feathers, which is why the base alpha is
  worth 0.50.** The frame is about half the hero tall, its top 34% and bottom
  32% are feather, and the full-mask middle is very nearly the same band the
  accent sits in — so there is almost no area where the mask is 1 and the
  shield is 0. What 0.50 multiplies is the surviving mask inside the feathers:
  at mask 0.5 over the near-black sleeve the composite moves from 240 under the
  old shelf to 203. Measured as mean deviation from page white over the columns
  the figure occupies, the photograph gains 29% at 920px, 21% at 1440px, 46% at
  1920px, 64% at 2560px, and 37% at 375px / 28% at 768-900px on the phone
  stack.
- **Every contrast floor is met with more margin than before, not less.**
  Sampling each element's whole box against the darkest backdrop pixel under it
  — stricter than the glyph-coverage method `[2.18.1]` used, and stricter than
  necessary — the accent measures **3.20-3.27:1** from 920px to 2560px against
  3.06-3.12:1 for the shelf it replaces, and 3.69-4.10:1 below the breakpoint
  against 3.82-4.13:1. The ink headline never drops below 12.6:1, the lede
  below 5.55:1 (4.5:1 floor, 19px regular), and the pillars row is over bare
  page white at 5.24:1 at every width. The accent needed that margin:
  shortening `.bg`'s left ramp raised the mask under the word's FIRST glyphs
  from 0.78 to 1, so more of it now sits over full-strength sleeve than when
  0.82 was measured.
- **The frame's top and bottom feathers were not touched, and that was the
  binding constraint on how far this could go.** Shortening the top ramp is by
  far the biggest lever on how much figure is drawn — and it puts a horizontal
  line across the hero: at 34% the largest change in the row-averaged profile
  across any 10px window near the frame's top edge is 2.6 levels, at 22% it is
  7.5, and at 12% it is 22, which is plainly visible. The shipped values hold
  every edge inside the range the previous release already measured (top ≤2.6,
  bottom 2.1-5.2, and 4.2-6.8 across the shield's own seam, against 1.0-1.9 /
  1.0-3.9 / 2.5-6.1 before).
- **Engines without `mask-image` paint the shield unmasked**, which composites
  to roughly the old full-height shelf — more white, never less.

## [2.18.1] — 2026-08-19 — Home hero: thin the white shelf so the photograph reads earlier

The desktop overlay held white at 0.93 → 0.90 → 0.86 across the copy, which
left the photograph contributing 7-14% of itself anywhere left of
`--copy-edge`. On a wide screen the hero read as white paper with a handshake
pasted onto its right third rather than as copy sitting on a photograph.

### Changed

- **The desktop shelf is 0.89 → 0.86 → 0.82** (from `0.93 → 0.90 → 0.86`) in
  `HeroSection.module.css`'s `min-width: 920px` `.scrim`. The photograph's own
  pixel now survives at 11% / 14% / 18% across the shelf instead of 7% / 10% /
  14%, so the sleeve and the near arm read through the span between the
  frame's left feather and the end of the copy. The plunge past `--copy-edge`
  (0.10 at +7%, 0 at +14%) is untouched, as is the sub-920px pair — the phone
  hero's veil-plus-fade split carries its own legibility budget and had no part
  in this.

### Notes

- **0.82 is the floor, not a round number.** The binding pixel is a near-black
  sleeve at full mask directly under the last glyph of "impact" — verified to
  be under a painted glyph by rasterising the accent at its computed font and
  sampling only where its own alpha is 255, not by sampling its bounding box.
  On that measure the tail runs 3.39:1 at 0.86 and 3.13:1 at 0.82 at 1024 /
  1440 / 1920px alike, against a 3:1 large-text floor; 0.80 gives 3.02:1 and
  0.78 breaks it. The ink headline is 13.3:1 at its thinnest. The comment above
  `.scrim` records this so the next pass does not re-derive it — the previous
  comment's "4.0:1, because what sits behind it is the frame's blown-out left"
  was measuring the wrong pixel.
- **The far left is not this gradient's to give.** The frame starts at 17.5% of
  the hero at 1440px and its own left feather does not reach full strength
  until 47%, so at the shelf's 30% stop the backdrop is already 88% page white
  and lowering that stop further moves the composite by about one part in a
  hundred. The first two stops moved to keep the shelf reading as one surface.
  More photograph further left is a `.bg` mask-ramp or `--bg-right` change.

## [2.18.0] — 2026-08-19 — Home hero: no box, a bigger hand, and the DLS watermark retired

`[2.17.0]` fitted the photograph into a placed box. That box was the problem:
at any width its own four edges were on the page, and the feather that was
meant to hide them was a shallow smoothstep laid across two near-black suit
sleeves — 150 levels of change inside 15px, which is a line, not a fade. On a
2560px screen the result read as a grey rectangle sitting behind the hero, with
its left edge running down through the headline.

This drops the box. The frame is drawn **whole, at a stated width**, pinned
past the hero's right edge, and the section clips it — so the only edges that
end on the page are the ones that can be dissolved, and the placement puts the
hero's own edges where the frame carries nothing.

### Changed

- **No fitting box.** `.bgWrap` is gone; the `<img>` is positioned directly
  against `.hero` with `width: var(--bg-w); height: auto`, so nothing in the CSS
  decides a crop. `max-width: none` is needed to override the global
  `img { max-width: 100% }` in `global.css`.
- **`--bg-w` / `--bg-right` / `--bg-top` place it.** `clamp(980px, 92vw, 1900px)`
  from 920px up, bled 11% of its own width past the hero's right edge and
  centred on 52% of the hero — which is where the accent word sits at every
  desktop width. The joined hands were re-measured off the shipped file (skin
  mask): they are 56.1%-81.1% of its width, centroid 68.0%. Because the bleed is
  a fraction of the frame rather than a length, the hero's right edge falls at
  89% of the frame at **every** width from 920px to 3440px — always past the
  hands, so the sleeve is what runs off the page and the clasp cannot. Their
  left edge lands 22px past the headline's right edge at 1440px and further out
  above; below a crossover near 1330px it slips back under the tail of the
  overlay's shelf (14px at 1280px, 55px at 1024px), which is the correct
  trade on a hero the copy already owns 74% of. The hand goes from 265px to
  331px at 1440px, and from 365px to 475px at 2560px.
- **Below 920px the numbers change job.** `clamp(1000px, 165vw, 1400px)`, bled
  14%, top-anchored at the section's own top edge — where the fixed 68px header
  covers it, so there is no top edge to hide. That is a deliberate zoom: 250px
  of hand on a 390px phone, against 132px before.
- **The feather is a power curve, not a smoothstep.** Alpha `t^2.4`, six stops
  per ramp, sampled at fifths. Left 32% of the frame, top 34%, bottom 32% (top
  20% below 920px, where the header does the work). The right edge has no ramp
  at all — it runs off the page, and `overflow: hidden` ends it the way a
  viewport ends any full-bleed image. Measured as the maximum luminance slope
  coherent across the whole frame width, the top edge goes from 2.28 to 0.71
  levels/px at 2560px and the left from 0.79 to 0.55, and in both cases the
  steepest point moves off the boundary and into the middle of the ramp.
- **The scrim splits by axis below 920px.** The veil (0 → 0.7 by 25% of the
  hero) owns legibility on its own, which frees the horizontal fade to stop
  being about text and be about the left edge: 0.55 → 0.32 → 0.06 instead of
  0.9 → 0.86 → 0.62. Over the copy the two composite to 0.79 where they used to
  make 0.91; in the strip above the copy, where the veil is nothing, the
  photograph goes from 14% of itself to 68%. The phone hero was faint because
  of that layer, not because of its size.
- **`--copy-edge` is `50vw + 275px`, from `50vw + 320px`.** The old value was
  fitted to the pillars row, which the band no longer reaches — it is feathered
  to zero by 78% of the hero and the pillars sit at 88% and below. Fitting to
  the headline instead (its widest line is 853px at the 104px display size,
  i.e. `50vw + 257px`) hands 45px back to the hand. The desktop shelf goes back
  up to 0.93 → 0.90 → 0.86 and the plunge tightens to 7% + 7%.
- Contrast was re-measured against the real composite at 320 / 390 / 600 / 768 /
  920 / 1024 / 1200 / 1280 / 1440 / 1920 / 2560px. The red accent on "impact" —
  the section's floor — runs 3.30–4.14:1 against a 3:1 large-text floor,
  equal to or better than `[2.17.0]` at every desktop width; the lede holds
  6.8–8.8:1 and the pillar numbers 5.24:1 on bare white.

### Removed

- **The floating "DLS" watermark.** `.float`, the `floaty` keyframes, and the
  `<img>` that carried them are gone from the Home hero. `siteConfig.logoMark`
  and `MARK_SIZE` stay exported but now have no consumer in `src/` — the mark
  itself is unchanged and still shipped at `public/images/logo/dls-mark-860.png`.

## [2.17.0] — 2026-08-19 — Home hero: the contained frame, drawn at a chosen size

`[2.16.0]` stopped the frame being cropped; it did not stop it being large.
`contain` fixes a photograph's shape but takes its scale from the box holding
it, and that box was the section — so the frame was still drawn as wide as the
hero at every normal viewport (1430px at 1440px, 1910px at 1920px), with the
clasp alone spanning 372px and 497px. **Uncropped is not the same as
unenlarged.** This gives the contained frame a box of its own, which turns out
to buy contrast as well as scale.

### Changed

- **`.bgWrap` is a placed box, not the section.** It takes its width from a new
  `--bg-w` and pins to the hero's right edge: below the 920px nav breakpoint the
  copy spans the frame, so the band does too — `clamp(430px, 135%, 900px)`,
  sitting `--bg-top: 64px` clear of the header — and from 920px up the copy is a
  left column, so the band steps back beside it at `clamp(760px, 74%, 1460px)`,
  centred on the hero's height. Placement is `align-items` plus `padding-top`
  rather than offsets, so the flex centring still works in the wide-and-short
  case past 2.63:1 where height binds instead of width.

  The whole frame is still on the page at every viewport — that is `contain`'s
  guarantee and it is untouched — and the four-edge feather still lands on the
  photo's own edges, because it is stated in percentages of the image. Neither
  clamp end upscales the 2880px master: both ceilings are exactly 2x on retina.

  | Viewport | Frame before | Frame now | Clasp before | Clasp now |
  | -------- | ------------ | --------- | ------------ | --------- |
  | 390px    | 390px        | 527px     | 101px        | 137px     |
  | 768px    | 758px        | 900px     | 197px        | 234px     |
  | 1440px   | 1430px       | 1058px    | 372px        | 275px     |
  | 1920px   | 1910px       | 1413px    | 497px        | 367px     |

- **The desktop shelf goes back up, 0.88 → 0.85 → 0.82 becomes 0.92 → 0.89 →
  0.86.** Not a reversal of `[2.16.0]` — the placement paying for itself. A
  section-filling frame put the clasp at 68% of the hero, i.e. under the shelf,
  so the only way to reveal the subject was to thin the same white that protects
  the copy. Pinned right, the clasp sits at about 76%, inside the plunge, so the
  shelf and the subject have come apart and both can improve at once. Over the
  real composite, against `[2.16.0]` at its own widths: the accent runs
  **3.36 / 3.32 / 3.33:1** at 1024 / 1440 / 1920px against 3.08 / 3.11 / 3.09:1,
  restoring the third of a point above the 3:1 large-text floor that the
  `contain` release had spent; and the photograph averaged across the clasp goes
  **16% → 16%, 27% → 50%, 43% → 76%**. The frame is drawn smaller and more of it
  survives, because what survives is now the part with the hand in it.

- **The sub-920 overlay is untouched, and the placement is why.** With the band
  above the headline rather than across the middle of the section, the same
  alphas measure **4.36:1 at 320 / 390 / 768px and 4.18:1 at 919px** for the
  accent (against 3.35-3.45:1 over a section-filling frame) and **8.81:1** for
  the lede (against 5.06-7.12:1). The 600-900px range `[2.16.0]` identified as
  the sub-920 danger zone is now its safest part.

- `.hero` paints `#fff` explicitly, so the feather dissolves into a stated
  colour rather than into whatever sits behind the section.

### Notes

- No image file changed, so the `public/index.html` LCP preload, the `<img>`,
  its `fetchpriority="high"` and the `HERO_BG` / `HERO_BG_SIZE` constants all
  carry over from `[2.16.0]` untouched.

- `--copy-edge` keeps its fitted `50vw + 320px`. Its pillars clause is
  belt-and-braces now — the band stops above the pillars row at every desktop
  width — but the fade still has to clear the headline and the lede there.

## [2.16.0] — 2026-08-17 — Home hero: the whole frame, feathered into the page

`[2.15.0]` filled the section with the handshake and cropped whatever did not
fit — at 375px that was 80% of the file. The brief here is the other way round:
**the entire photograph must be visible on every device**, the white overlay must
be thinner, and wherever showing the whole frame leaves white around it, that
white must be the overlay's own fade rather than a visible edge.

### Changed

- **`background-size: cover` becomes a contained `<img>`.** `.bgWrap` is the
  `inset: 0` box; the photograph is an `<img>` centred inside it at
  `max-width`/`max-height: 100%` with both dimensions `auto`, which resolves to
  exactly the contain box. Nothing is cropped at any viewport. The `<img>` is
  not a preference: a background is painted inside its element, so the element
  stays section-sized with the letterbox baked in and there is no fixed thing
  for a percentage mask to aim at. As the element now IS the drawn photo, the
  edge feather below can be written in percentages of the image. It also drops
  the css-loader constraint that forced the URL inline (`HERO_BG` is a plain
  `src` now) and lets the backdrop carry `fetchpriority="high"`, which a
  background image cannot.

- **The frame's own edges are feathered to nothing** — 8% of the image
  horizontally, 10% vertically, each ramping through a mid-stop so it reads as a
  fade and not a wipe. Two mask layers intersected (`mask-composite: intersect`,
  `-webkit-mask-composite: source-in`), so corners fade on both axes. This is
  what turns "contained" into "composed": the leftover white is the page, the
  photograph dissolves into it, and no viewport can produce a seam. Engines
  without `mask-composite` fall back to a union (no visible feather) and engines
  without masks to hard edges — both are exactly the previous release's
  treatment of a photo edge, never a missing backdrop.

- **The white overlay is thinner.** From 920px up every stop drops: the shelf
  holds 0.88 → 0.85 → 0.82 to `--copy-edge` instead of 0.94 → 0.91 → 0.86, then
  plunges to 0.08 (was 0.10). Below the breakpoint the vertical veil comes down
  from 0.74 to 0.60 and the fade is reshaped into the same shelf-and-plunge the
  desktop rule uses: 0.90 → 0.86 held to 80% of the hero, then away to 0.06, in
  place of 0.95 → 0.90 → 0.40 → 0.08. The two sub-920 layers multiply, so an
  evenly-ramped fade spent the veil's whole budget in the middle of the section,
  exactly where the headline is; holding the shelf out to 80% spends it at the
  right edge instead, where nothing but photograph is. The composite is thinner
  than before everywhere except a strip between roughly 62% and 86% of the hero,
  which holds up to 0.02 more — bought deliberately, and paid back as accent
  contrast (below).

- **`--copy-edge` and `.float` are untouched**, and the first of those is worth
  saying out loud: a contained frame is width-limited at every normal viewport,
  so it spans the hero edge to edge and the clasp still sits at 68% of the hero
  — the same place `background-position: 68%` pinned it. The plunge still ends
  where the glyphs do.

### Verified

Worst-**pixel** contrast over the real composite — the photograph resampled into
the measured contain box, through the edge mask, under the gradients exactly as
the browser resolves them — sampled at the darkest pixel inside every glyph run's
client rect (`Range.getClientRects()`, so line boxes rather than the block).
Presence is the share of the photograph's own pixel that survives mask ×
overlay, averaged across the clasp (55–81% of the frame, so it straddles the
plunge):

|        | ink   | accent | lede | pillar № | pillar label | presence |
| ------ | ----- | ------ | ---- | -------- | ------------ | -------- |
| 320px  | 19.67 | 4.36   | 5.07 | 5.24     | 19.67        | 12%      |
| 390px  | 19.67 | 4.36   | 5.07 | 5.24     | 19.67        | 12%      |
| 768px  | 15.99 | 3.36   | 7.13 | 5.24     | 19.67        | 12%      |
| 919px  | 15.99 | 3.35   | 7.04 | 5.24     | 19.67        | 12%      |
| 920px  | 14.13 | 3.10   | 6.33 | 5.24     | 19.67        | 16%      |
| 1024px | 14.17 | 3.09   | 6.33 | 5.24     | 19.67        | 16%      |
| 1440px | 14.33 | 3.10   | 6.63 | 5.24     | 19.67        | 27%      |
| 1920px | 14.37 | 3.09   | 6.61 | 5.24     | 19.67        | 43%      |

The red accent on "impact" is the binding case, as it has been through every
revision of this hero, and it clears AA large-text's 3:1 everywhere with
0.09–1.36 in hand. Run the same geometry with `[2.15.0]`'s alphas and it reads
3.38–3.42:1 from 920px up at 11–40% presence: the desktop shelf spends 0.3 of
that margin to raise presence to 16–43%, and the next notch down (0.86 → 0.83 →
0.80) lands on 3.00:1 exactly, which is where the thinning stops.

Below 920px the accent moves the other way — 3.27 → 3.36:1 at 768px — because
reshaping the fade gave back more than thinning the veil took. That range is
also why the check is not a phone-only one: where the band falls relative to the
headline is a function of the hero's aspect, so at 320 and 390px the band lands
_below_ the headline (accent over bare white, 4.36:1) while between about 600 and
900px it covers it. Simply thinning the veil under the old evenly-ramped fade
measured 2.96–3.14:1 across 600 / 768 / 900px — at or under the floor at widths a
phone-only reading never visits.

Presence sub-920 is a redistribution rather than a windfall: 24% → 38% at the
hero's right edge, unchanged at 12% across the clasp, 8% → 9% across the whole
band. What changes the phone hero is the crop — the frame is whole now instead of
84% cut away. `--red` on the pillar numbers reads 5.24:1 at every width, the most
that colour can do on pure white, because a contained band never reaches the
pillars row. Production build clean.

## [2.15.0] — 2026-08-17 — Home hero: a background image, not a picture

Three things asked for at once, all about the same section: put **this** frame
back (`iStock-1224717790.jpg`, the 5000×1900 forearm-level handshake that
shipped as `hero-home-v4`), draw it as a **CSS background image** rather than a
`<picture>` in the markup, and keep the left-to-right white overlay but thin
enough that **the photograph still reads through it** — with the clasp landing
next to the red accent word "impact", on every device.

### Changed

- **`hero-home-v6` replaces `hero-home-v5`.** One 2880w WebP (39 KB) plus a
  77 KB JPEG fallback, uncropped from the 5000×1900 master. New basename, not a
  same-name swap and not a revival of `hero-home-v4`: `/images/**` answers
  `immutable` for a year, so either would leave returning visitors on whichever
  bytes they already hold.

- **The `<picture>`/`<img>` pair is gone.** `.bg` is an empty `aria-hidden`
  `<div>` carrying `background-image` / `background-size: cover` /
  `background-position`, and the WebP-or-JPEG choice moves into `image-set()`
  with a bare `url()` declaration above it as the pre-`type()` fallback. The
  `HERO_BG` / `HERO_BG_WEBP` constants are retired — the file names now live in
  the stylesheet and in the `public/index.html` preload, which is the pair that
  has to stay in sync. That preload also stops being an optimisation: a
  background image is discovered after the CSSOM, so on the home route it is
  what keeps the LCP asset from waiting on the bundle.

- **`background-position: 68% 50%`, and x is the only number doing work.** The
  frame is 2.63:1 and the section runs ~0.4:1 (phone) to ~2.4:1 (desktop), so
  `cover` is height-limited at _every_ real viewport — there is no width-limited
  desktop regime any more, and the vertical 50% is declared only for the
  ultra-wide-and-short case past 2.63:1. 68% is measured, not chosen: the joined
  hands span 55–81% of the file and the skin centroid sits at 67.8% × 55.2%.
  A percentage `background-position` aligns that fraction of the image with the
  same fraction of the box, so the clasp is pinned at 68% of the hero at every
  width — beginning under "impact" and running right — however steep the crop
  gets (at 375px, 80% of the frame is cut away).

- **The desktop overlay is thinner across the copy.** From 920px up the shelf
  holds 0.94 → 0.91 → 0.86 to `--copy-edge` instead of 0.97 → 0.95 → 0.90, then
  plunges as before (0.10 within 8% of the hero, gone 8% after). Measured on this
  frame at a fixed `--copy-edge`, that raises the share of the photograph
  surviving _under the shelf_ from 6.1% to 9.8% at 1440px and 5.9% to 9.7% at
  1920px — a little over 1.6×, and the difference between a tint and a visible
  photograph.

  The sub-920px vertical veil stays at **0.74**, deliberately. It was tried at
  0.72 and put back: the red accent's worst pixel in the whole section is on a
  phone, not a desktop, and 0.72 takes 390px from 3.31:1 to 3.25:1 for 0.3% more
  presence. Only the layer with margin to spare gave any up.

- **`--copy-edge` moves from `calc(50vw + 291px)` to `calc(50vw + 320px)`**, and
  the reason is a detail the old fit missed: it was fitted through the widest
  _glyph run_, but the pillars row is a four-column flex that runs wider than the
  headline, so once the container hits its 1280px cap the fourth pillar's number
  — 14px `--red`, the least forgiving colour in the section — ends 19px _past_
  the old edge, inside the plunge. It measured 3.54:1 there. Clearing it by 10px
  brings it to 4.16:1 for about 2 points of photo presence.

### Verified

Worst-**pixel** contrast over the real composite — the photograph resampled
through `cover` at the measured hero box, under the two gradients exactly as the
browser resolves them, sampled at the darkest pixel anywhere inside a glyph run's
client rect rather than just under its strokes. Presence is the share of the
photograph's own pixel that survives the overlay, averaged across the clasp:

|        | limited by | ink   | accent | lede | pillar № | pillar label | presence |
| ------ | ---------- | ----- | ------ | ---- | -------- | ------------ | -------- |
| 320px  | height     | 16.36 | 4.16   | 6.64 | 5.24     | 16.49        | 15%      |
| 390px  | height     | 16.62 | 3.31   | 6.81 | 5.07     | 17.45        | 15%      |
| 768px  | height     | 16.75 | 3.36   | 6.97 | 4.27     | 16.14        | 20%      |
| 919px  | height     | 16.48 | 3.37   | 7.09 | 4.30     | 16.19        | 22%      |
| 920px  | height     | 15.89 | 3.46   | 7.14 | 4.34     | 16.62        | 24%      |
| 1024px | height     | 15.74 | 3.46   | 7.19 | 4.50     | 16.05        | 29%      |
| 1440px | height     | 15.73 | 3.44   | 7.08 | 4.48     | 10.53        | 39%      |
| 1920px | height     | 15.63 | 3.47   | 7.13 | 4.16     | 7.23         | 47%      |

The red accent on "impact" is the binding case at every width, as it has been
through every revision of this hero, and it clears AA large-text's 3:1 with
0.31–1.16 in hand — its floor (3.31:1, at 390px) is unchanged from `[2.14.0]`'s
3.36:1 within measurement noise, because the layer that protects it did not move.
`--red` on the pillar numbers is the next tightest and is capped by the colour
itself: #D5192E tops out at 5.24:1 even on pure white, so 4.16:1 is 79% of the
best that combination can do anywhere on the site.

"Limited by" is height at every listed viewport, which is the point of the frame
being 2.63:1 — `cover` never crops it vertically, so `background-position`'s y
is inert and x alone decides the composition. 919px and 920px are both listed
because they exercise different scrim stacks; both are readable, which is why the
two-layer stack is the base rule and the desktop one is the `min-width` override
— a viewport at a fractional CSS width satisfies neither query and has to land
on the safe one.

## [2.14.0] — 2026-08-17 — Home hero: the handshake as a full-bleed background

`[2.13.0]` bought the right 55% of the frame at full strength by shrinking the
frame: `object-fit: contain` in a right-anchored box whose width was solved so
the copy always ended left of where the overlay let go. It kept every pixel of
the photograph on the page, but the cost was section white around it — on a
desktop viewport the frame read as a panel held in the corner rather than as
the hero's background. This reverses that trade: **the photograph fills the
section, edge to edge, on every device.**

`.bgPicture` and `.scrim` are now plain `inset: 0` boxes — the same rectangle as
the section — and `.bg` is `object-fit: cover`. The `--band` / `--frame-foot` /
`--frame-max` / `--lede-edge` geometry that sized the panel is gone, along with
the sub-920px banner and the `padding-top` that reserved room for it; `.inner`
is back to the mockup's `clamp(140px, 18vh, 190px)` at every width.

`object-position: 63% 50%` is the one number carrying the composition, and it is
measured, not chosen: the joined hands span 43.5–83% of the file and the skin
centroid sits at 62% × 55%. Setting x to the subject's own fraction is what pins
the clasp at 63% of the hero on the narrow viewports, where `cover` is steeply
height-limited (at 390px the photo is drawn 1584px wide into a 390px box) and
any other value slides the hands off-frame entirely.

### Changed

- **One white overlay, two regimes, no mask.** From 920px up the fade alone
  carries legibility: 0.97 at the left edge, 0.95 at 30%, holding 0.90 across
  the copy to `--copy-edge` (`calc(50vw + 291px)`, fitted through the measured
  right edge of the widest glyph run), then plunging to 0.10 within 8% of the
  hero and to nothing 8% after that. Below the breakpoint the copy spans the
  frame, so a vertical veil joins it — clear to 19% of the hero, 0.74 by 27%,
  held to the foot — and the clear band is the top of the section rather than
  the right of it.

- **The watermark loses its second `top`.** `.float` keeps the mockup's
  `top: 110px` at every width now that there is no banner to drop clear of;
  only the opacity still splits at 920px (0.06 → 0.04).

### Verified

Worst-**pixel** contrast over the real composite (conservative: the darkest
pixel anywhere under a glyph's box, not just under its strokes), and photo
presence — the share of the photo's own pixel that survives the overlay —
averaged across the clasp:

|        | limited by | ink   | accent | lede | pillar № | presence |
| ------ | ---------- | ----- | ------ | ---- | -------- | -------- |
| 320px  | height     | 17.19 | 3.82   | 6.76 | 5.24     | 10%      |
| 390px  | height     | 16.87 | 3.36   | 5.96 | 4.65     | 10%      |
| 768px  | height     | 16.70 | 3.41   | 7.26 | 4.50     | 12%      |
| 919px  | height     | 16.52 | 3.43   | 7.37 | 4.46     | 12%      |
| 920px  | height     | 17.28 | 3.67   | 7.77 | 4.71     | 22%      |
| 1024px | height     | 17.26 | 3.78   | 7.68 | 4.80     | 24%      |
| 1440px | height     | 17.08 | 3.73   | 7.77 | 4.27     | 31%      |
| 1920px | width      | 17.07 | 3.69   | 7.65 | 4.08     | 38%      |

The red accent on "impact" is the binding case at every width, as it has been
through every revision of this hero, and it clears AA large-text's 3:1 with
0.36–0.82 in hand. 919px and 920px are both listed because they exercise
different scrim stacks; both are readable, which is why the two-layer stack is
the base rule and the desktop one is the `min-width` override — a viewport at a
fractional CSS width satisfies neither query and has to land on the safe one.

Presence behind the copy is the honest cost of a full-bleed backdrop: the clasp
sits at 63% of the hero and `--copy-edge` runs 65–78%, so the subject is partly
under the shelf and reads at full strength only right of the plunge. That is
the trade `[2.13.0]` refused and this release accepts — it is what "fills the
section" means with this frame and this headline.

## [2.13.0] — 2026-08-17 — Home hero: a new frame, and the right 55% of it clear

A new client photograph for the hero — a close-framed handshake against a
blown-out white window, `3.png`, 3840×2160 — and a brief for how much of it to
show: keep the left-to-right white fade, but pull it back far enough that
**roughly the right 55% of the image is essentially unveiled**, still fitting
the whole frame rather than filling the section with a crop, on every device.

The shape change is what forced the rework. `[2.12.0]`'s frame was 2.63:1, so
`contain` in a desktop hero was always width-limited — a short band that had to
be bottom-anchored to stay off the copy, under a two-layer scrim keyed to the
section. 16:9 sits close to the section's own ratio, so the same treatment put
the photograph squarely behind the headline, and the brief's fade cannot survive
that: `--grad-text` red (#E8293E) on skin and dark wool measures **1.05–1.6:1**
however the stops are arranged, because the veil that used to rescue it is the
thing being removed.

So the fade is not the lever any more — the frame's **width** is. It is
right-anchored and sized so the copy always ends left of where the overlay lets
go, which costs nothing but section white and buys the whole right 55% at full
strength. Numbers below are photo presence (the share of the photo's own pixel
that survives the overlay) and worst-**glyph** contrast — sampled on the real
composite through a mask of the page's own rendered glyphs, rather than through
line boxes, which measure the gaps between words as if they were text.

### Changed

- **`hero-home-v5` replaces `hero-home-v4`.** One 2880w WebP (56 KB) plus a
  JPEG fallback, uncropped from the 3840×2160 master. New basename, not a
  same-name swap: `/images/**` answers `immutable` for a year, so overwriting
  would leave returning visitors on the old photo. The `public/index.html`
  preload moves with it.

- **The scrim's percentages are the photograph's, not the section's.**
  `.bgPicture` stops being `display: contents` and becomes the positioned box
  the frame is drawn into; `.scrim` is laid over the identical rectangle, so
  "clear from 45%" is a statement about the image and holds at every viewport.
  The box reproduces `object-fit: contain`'s own negotiation in the layout tree
  — `aspect-ratio` against a definite height with an `auto` width, clamped by
  `max-width` — so it is exactly the frame's drawn width in both regimes.

- **One fade instead of two, and no mask.** White holds at 0.97 → 0.93 across
  the frame's left 38%, plunges to 0.12 by 45%, and is gone by 48%. The old
  `--copy-edge` / `--lede-edge` two-layer scrim and its section-foot mask are
  retired: with the frame sized to clear the copy there is nothing left for a
  second layer to protect.

- **`--frame-max` is the new lever**, the larger of two terms because which copy
  the frame must clear depends on how tall it is: `80.65vw − 470px` to clear the
  headline, or clear the lede capped at 500px (281px tall, which fits under the
  headline's last line by construction). It gives 360 / 500 / 500 / 691 / 1078px
  at 920 / 1024 / 1200 / 1440 / 1920px, with an `aspect-ratio` guard for short
  wide viewports such as 1920×720.

- **Below 920px, unchanged in kind and bigger in fact.** Still a clear banner
  above the copy with no overlay at all — 100% of the photograph — now 56.25% of
  the section's width tall rather than 38% (211px at 375px, 426px at 768px), so
  `.inner`'s reserved room grows from 246px to 315px at 375px. The 46vh
  landscape cap is unchanged; the width it is expressed as moves from 121vh to
  82vh with the aspect ratio.

### Measured

| Viewport | Frame      | Clasp | Ink   | Accent | Lede | Pillar № |
| -------- | ---------- | ----- | ----- | ------ | ---- | -------- |
| <920px   | full width | 100%  | 19.67 | 4.36   | 8.81 | 5.24     |
| 920px    | 360×203    | 100%  | 19.67 | 4.36   | 8.81 | 5.24     |
| 1024px   | 500×281    | 100%  | 19.67 | 4.36   | 8.09 | 5.24     |
| 1200px   | 500×281    | 100%  | 19.67 | 4.36   | 8.81 | 5.24     |
| 1440px   | 691×389    | 100%  | 17.59 | 3.90   | 8.81 | 5.24     |
| 1920px   | 1078×607   | 100%  | 17.42 | 3.86   | 8.22 | 5.24     |

The clasp column is the point of the change: it ran 12–94% under `[2.12.0]` and
is 100% everywhere now. The accent stays the binding case, as it has been
through every revision of this hero, and binds higher than before — 3.86–4.36
against 3.49–3.80. 1440px and 1920px are the only widths where the frame is wide
enough to reach under the headline at all; everywhere else the copy sits on bare
section white.

### Known trade-off

Between 920px and about 1000px the frame is small — 360×203, 22% of the
section's height — because the lede is a fixed 640px box there and takes 73% of
the width, leaving little for a photograph that has to clear it. It grows
quickly (500px wide by 1024px) and nothing is cropped or illegible at any point,
but that band is the honest cost of keeping the right 55% genuinely clear rather
than nominally so.

## [2.12.0] — 2026-08-15 — Home hero: the whole frame, never cropped

`[2.11.0]` filled the hero with the handshake using `object-fit: cover`, which
fills a 0.41-1.55:1 section with a 2.63:1 photograph the only way it can — by
throwing most of it away. At 1440px it drew the file at 2.2× the hero's width,
so what reached the page was two hands: no suits, no arms, no second figure, and
on a phone a single knuckle at 19% strength. The brief here is the other half of
the same idea — **fit the whole image, on every device** — because a crop that
tight is not the photograph that was licensed.

So `cover` becomes `contain`, the right-trim that `cover` needed comes off the
file, and the section is re-laid so a band 38% of its width tall has somewhere
to sit. Numbers below are photo presence (the share of the photo's own pixel
that survives the overlay) and worst-pixel contrast, measured on the real
composite — the shipped file at its computed geometry under the browser-resolved
gradient stops — sampled at the skin-tone centroid of the hands.

### Changed

- **The backdrop is `object-fit: contain`, full width, at every breakpoint.**
  Every pixel of the 5000×1900 frame is on the page at every viewport; nothing
  is cropped anywhere. Its height follows from that — 122px at 320px, 288px at
  768px, 543px at 1440px, 726px at 1920px — and where that band sits is now the
  only thing the 920px breakpoint switches.

- **Below 920px the frame is a clear banner above the copy.** It starts 72px
  down (the fixed 68px header, plus a hair, so none of it is spent under the
  header's translucent white) and the copy starts below it: `.inner`'s
  `padding-top` becomes `calc(72px + var(--band) + clamp(32px, 6vw, 56px))`.
  **There is no overlay at all under 920px** — the veil and the fade are both
  gone, because nothing sits on the photo to protect. The section grows by what
  the photo is worth (913 → 1012px at 375px, 853 → 1077px at 768px) instead of
  the photo shrinking into a section written without one.

- **From 920px up the frame is bottom-anchored 130px above the section's foot**,
  which is 4-22px above the pillars' 1px rule at every width. That buys two
  things: the pillars row gets a plain white ground (its red numerals measured
  1.0-3.2:1 over the old backdrop and now read 5.2:1), and the clasp sits as low
  in the section as it can, which is what lets the fade clear it.
  `max(0px, calc(100% - 130px))` keeps that safe past ~2685px, where the frame
  becomes height-limited and a bare `calc()` would resolve negative and clip the
  foot.

- **The fade is two steps, because the copy is not a rectangle.** The headline
  runs out to 63.5-77.6% of the hero; everything below it stops at 47-54%. With
  the whole frame in view the clasp sits at its native 68.2% — 3px from where
  the headline ends at 1440px — so one shelf can clear the glyphs or the
  subject, never both. `.scrim` now carries a short shelf keyed to a new
  `--lede-edge` (the container gutter + `.lede`'s own `max-width: 640px` + 5px:
  677 / 686 / 764 / 1004px at 920 / 1024 / 1440 / 1920px, against measured
  longest lines of 664 / 607 / 685 / 925px), and `.scrim::after` lays the old
  `--copy-edge` shelf over it, masked off below the headline's foot. The plunge
  tightens from 10%/20% of the hero to 6%/12%; no glyph sits in it.

- **The mask is keyed to the section's foot, not to a hero-%.** The headline's
  last line ends a near-constant 423 / 414 / 420 / 420px above it at 920 / 1024
  / 1440 / 1920px, because everything below the headline is fixed-px rhythm
  while the hero's height is not. `100% - 400px` therefore stays solid past the
  last descender at every width with 14-23px to spare. A hero-% boundary drifts
  against that and takes the accent to 2.56:1 at 1024px when it drifts the
  wrong way.

- **The two scrim layers are additive, never complementary.** A mask pair that
  hands off (m and 1−m) dips to 0.72 white mid-ramp and shows the suit through
  in a band; additive errs whiter, by at most ~0.04 alpha in the left half where
  both layers are already 0.95+ — under two luma levels there.

- **Photo presence and worst-pixel contrast**, measured on the real composite:

  | Viewport | Presence | Ink `<h1>` | Accent `#E8293E` | Lede `--grey-2` | Pillars red |
  | -------- | -------- | ---------- | ---------------- | --------------- | ----------- |
  | 320px    | 100%     | 19.7:1     | 4.36:1           | 8.81:1          | 5.24:1      |
  | 375px    | 100%     | 19.7:1     | 4.36:1           | 8.81:1          | 5.24:1      |
  | 768px    | 100%     | 19.7:1     | 4.36:1           | 8.81:1          | 5.24:1      |
  | 920px    | 12%      | 19.5:1     | 4.25:1           | 6.97:1          | 5.24:1      |
  | 1024px   | 20%      | 19.3:1     | 3.59:1           | 7.26:1          | 5.24:1      |
  | 1440px   | 94%      | 18.1:1     | 3.52:1           | 7.20:1          | 5.24:1      |
  | 1920px   | 61%      | 19.2:1     | 3.72:1           | 7.25:1          | 5.24:1      |

  Below 920px every glyph is on plain white, which is why those rows are the
  on-white maxima. The accent stays the binding case above it and is now above
  where `cover` left it (3.49-3.80:1). **The dip at 920-1100px is the honest
  cost of the brief**: the clasp's native 68.2% falls inside the lede's own
  640px box there, and no fade can be both behind a glyph and out of its way.
  It clears as the container caps — 94% by 1440px.

- **The Home hero no longer parallaxes its backdrop.** Scrub parallax needs the
  photo drawn larger than its box so the travel never exposes an edge, which is
  exactly what `contain` exists to prevent: ±8% of the element's height would
  push the frame's top or foot past `overflow: hidden` and crop it. The
  Expertise and Who We Serve heroes still use `useParallax` — they are `cover`.

- **The floating "DLS" mark drops below the banner under 920px**
  (`top: calc(72px + var(--band) + 46px)`), where it sits on white behind the
  copy as the mockup floats it. A 0.07 watermark laid over a photograph is
  noise. From 920px up it keeps the mockup's `top: 110px` and its 0.04.

### Added

- **`public/images/hero-home-v4-2880.webp` (39 KB) + `hero-home-v4.jpg`
  (77 KB)** — the same client master, now shipped **whole**: the `crop` comes
  off `scripts/generate-images.js` entirely. `hero-home-v3`'s 950px right-trim
  existed to drag the clasp from 68.4% of the file to 84.5%, which is how a
  `cover` backdrop cleared the copy; `contain` does not crop, so that lever is
  gone with it and the scrim does the clearing instead. Still one 2880w variant
  and no `sizes`: `contain` draws the photo at exactly the hero's width, so
  2880w covers a 1920px viewport at 1.5× DPR and any phone at 3×, and it is
  4 KB lighter than the crop it replaces despite carrying 950 more px of frame.

### Removed

- **`public/images/hero-home-v3.jpg` + `hero-home-v3-2880.webp`.** Deleted
  rather than left in place: they were the right-trim for the `cover`
  treatment and have no remaining consumer. `/images/**` answers `immutable`
  (see `public/.htaccess`), which is why this ships as `-v4` rather than
  overwriting `-v3` — exactly why `hero-home` became `hero-home-v2` in
  `[2.5.0]`.

- **The sub-920px scrim stack** — the vertical legibility veil and the
  horizontal fade under it. Both existed to make copy readable on top of the
  photo; below 920px no copy is on the photo any more.

## [2.11.0] — 2026-08-15 — Home hero: the handshake as a full-bleed backdrop

`[2.9.0]` and `[2.10.0]` shaped the photo as a **feathered panel** held right of
the copy above 920px and a **band across the top** below it. The brief here is a
different treatment for the same photo: put it in as a **background image that
fills the section**, under a **white overlay that fades out from left to right**,
at **every device size**, and **without enlarging the image**.

So the panel, the band, the two vignette masks and the five scrim layers all
come out, and what replaces them is one `object-fit: cover` backdrop and one
horizontal fade. Numbers below are worst-pixel contrast and photo presence
measured on the **live render** — the shipped `<img>` drawn at its computed
geometry with the browser-resolved gradient stops composited over it — sampled
at the skin-tone centroid of the hands.

### Changed

- **The backdrop fills the hero at every width.** `.bg` is now
  `top: -10%; left: 0; width: 100%; height: 120%; object-fit: cover` — the same
  box the Expertise and Who We Serve heroes already use, sized so
  `useParallax`'s ±8% travel never exposes an edge. Gone: the `--panel` /
  `--panel-inset` geometry, the `16 / 9` band with its lifted `top`, the radial
  vignette, the linear bottom-edge mask, and the `min-width: 920px` override
  that swapped between them. One rule, no breakpoint.

- **The white overlay is a single left-to-right fade.** Above 920px the scrim is
  one `90deg` gradient: a `0.88+` shelf across the copy, then a plunge to `0.06`
  within 10% of the hero and to nothing 10% after that. The shelf ends at
  `--copy-edge` (`calc(50vw + 275px)`), a line fitted through the measured right
  edge of the widest glyph run at 920 / 1024 / 1440 / 1920px so it clears where
  the copy actually ends rather than at one tuned viewport. An even ramp was
  tried first and does not work: it puts ~0.18 white under the end of the
  headline at 1024px, where the red accent reads 1.2:1.

- **Below 920px the fade keeps running left to right, with a vertical veil
  under it.** The copy spans the frame there — at 375px the lede's longest line
  reaches 90.8% of the hero and "impact" reaches 84.1% — so there is no
  right-hand strip for a horizontal fade to clear into and it cannot carry
  legibility alone. A vertical layer does that instead: clear to 19% of the
  hero (the room between the 68px header and the headline), `0.74` by 27%, held
  to the foot. `0.74` is the least white that holds every glyph, grid-searched
  over veil × fade; at `0.66` the accent falls to 1.7:1.

- **Photo presence at the clasp**, and worst-pixel contrast for the three text
  colours, measured on the live render:

  | Viewport | Presence | Ink `<h1>` | Accent `#E8293E` | Lede `--grey-2` |
  | -------- | -------- | ---------- | ---------------- | --------------- |
  | 320px    | 19%      | 15.7:1     | 4.13:1           | 6.33:1          |
  | 375px    | 19%      | 14.1:1     | 3.13:1           | 6.03:1          |
  | 768px    | 19%      | 16.6:1     | 3.67:1           | 6.56:1          |
  | 919px    | 19%      | 16.2:1     | 3.68:1           | 7.07:1          |
  | 920px    | 43%      | 16.6:1     | 3.80:1           | 7.51:1          |
  | 1024px   | 69%      | 16.6:1     | 3.76:1           | 7.53:1          |
  | 1440px   | 97%      | 16.4:1     | 3.62:1           | 7.65:1          |
  | 1920px   | 100%     | 15.8:1     | 3.49:1           | 7.51:1          |

  The accent is the binding case at every width, as it was before, and stays
  clear of AA large-text's 3:1. **Presence below 920px is the honest cost of
  the brief**: filling a 0.41:1 box with a 2.13:1 photograph puts the clasp
  behind the copy, where it can only be a tint. `[2.10.0]`'s band held it at
  94% by keeping it _above_ the copy instead of behind it — that is the trade
  the change makes, not a regression in the fade.

### Added

- **`public/images/hero-home-v3-2880.webp` (47 KB) + `hero-home-v3.jpg`
  (95 KB)** — the same client master (5000×1900), re-cut to 4050×1900 by
  trimming 950px off the right edge only.

  The trim is a composition lever, not a framing one. `object-position: <q> 50%`
  pins a subject at fraction `q` of the file onto fraction `q` of the box at
  every viewport, because `cover`'s crop then straddles it symmetrically — so
  where the clasp sits on the page is decided by where it sits in the file. In
  the whole master it is 68.4% across, which lands it under the headline from
  920 to 1440px. At 84.5% it clears the copy at every width from 920px up, and
  it holds there to the pixel: measured 84.5–84.6% of the hero from 320px to
  1920px.

- **One width and no `sizes`, on purpose.** A full-bleed `cover` backdrop is
  scaled by the section's _height_, not its width, so the rendered width barely
  moves with the viewport — 2178 to 2636 CSS px measured across 320–1920px. A
  `vw`-keyed `sizes` would describe the wrong quantity, and every breakpoint
  would resolve to the same variant anyway. 2880w covers the widest of those,
  so **the photo is never drawn past its natural size at any viewport**
  (verified `drawnWidth ≤ 2880` at 320 / 375 / 768 / 919 / 920 / 1024 / 1440 /
  1920px). `scripts/generate-images.js` grew an optional per-photo `widths` to
  express that.

### Removed

- **`public/images/hero-home-v2.jpg` + its two WebP variants.** Deleted rather
  than left in place: they were the 3:2 cut for the panel treatment and have no
  remaining consumer. `/images/**` answers `immutable` (see `public/.htaccess`),
  which is why this ships as `-v3` rather than overwriting `-v2` — exactly why
  `hero-home` became `hero-home-v2` in `[2.5.0]`.

- **`HERO_BG_SRCSET` / `HERO_BG_SIZES`** and the `imagesrcset` / `imagesizes`
  they had to stay in sync with on the home-only preload in
  `public/index.html`. The preload now names the WebP directly and carries
  `type="image/webp"`, so a browser that cannot decode it skips the preload
  instead of wasting it and picks up the JPEG from the `<picture>` when the
  bundle mounts. Verified: one hero request per load, initiated by the preload
  at 26ms, reused by the `<picture>`.

## [2.10.0] — 2026-08-15 — Home hero: the handshake read clearly, on the marked spot

`[2.9.0]` took the backdrop to ~60–65% presence at the clasp, which is visible
but still a wash — the handshake reads as a tint behind the page rather than a
photograph on it. The brief was to keep the same fade-out treatment but let
**the right ~55–60% of the frame read almost clearly**, and to bring the
handshake itself onto a **marked point just past the end of "impact"** — at
every width.

Same photo, same `/images/hero-home-v2*` files. Everything here is geometry and
alpha. Numbers are measured on the real composite
(`opacity × mask × (1 − scrimWhite)` over the shipped photo's pixels), sampled
at the skin-tone centroid of the hands, 53.4% × 55.2% of the frame.

### Changed

- **The handshake now reads at 94–96%, up from 60–67%.** Backdrop opacity goes
  `.92` → `1` at both layouts; the mask and the scrim do all the shaping, which
  is what lets the surviving part of the frame survive completely. Along the
  frame's mid-line the photo is at full strength across its right **56%**
  (panel) / **64%** (band) — the rest is the dissolve.

  | Viewport             | Before          | After           |
  | -------------------- | --------------- | --------------- |
  | 320 / 375 / 430px    | 67% / 67% / 67% | 94% / 94% / 94% |
  | 600 / 768 / 919px    | 45% / 30% / 23% | 94% / 67% / 50% |
  | 920 / 1024 / 1280px  | 64% / 66% / 64% | 95% / 95% / 95% |
  | 1440 / 1707 / 1920px | 63% / 61% / 60% | 95% / 96% / 96% |

- **The clasp moves onto the marked point.** At 1920px it lands at 70.7% × 48.1%
  of the hero and at 1707px 72.4% × 48.3%, against 74% × 52.5% before. The panel
  is _narrower_ to get there, not wider (603px against 721px at 1920px): the
  clasp sits 53.4% into the frame, so `panelLeft = claspX − 0.534 × panel` —
  shrinking the panel is what moves its left edge off the copy. The previous
  panel could only clear the headline by sliding right, and it took the
  handshake with it.

  The clasp still drifts right as the viewport narrows (75.2% at 1440px, 81.6%
  at 920px). That is geometry, not tuning: the headline's last line runs to
  63.5% of the hero at 1920px but 73.7% at 1024px, so below ~1440px there is no
  room left of it to stand in.

- **`--panel` / `--panel-inset` now live on `.hero`.** The dissolve has to land
  at a fixed fraction of the _panel_, and `.bg` and `.scrim` are siblings, so
  the geometry is a custom property both read. `--panel-inset` reads "hold the
  panel far enough off the right edge that the headline's right edge lands no
  deeper than 32% into it", which keeps the copy inside the dissolve at every
  width (measured 23–32%) without being aimed at any one of them.

- **The dissolve moved from the mask to the scrim.** A radial mask cannot both
  hold a large clear core and drop off inside the ~13% of the panel's width
  between the end of "impact" and the clasp — those are the same knob. The mask
  is now an even vignette centred at 46% × 50%, radii 60% × 56%, so every edge
  feathers and none reads as a cut; the scrim's horizontal layer carries the
  dissolve, with its stops written as `calc(100% − inset − panel × k)` so they
  track the panel exactly.

- **The sub-920px band is 16:9 and lifts with the viewport.** Height is what
  decides whether the band clears the headline, and at the photo's own 3:2 it
  stopped clearing at ~375px; at 16:9 it clears to ~500px, and `cover` scales
  to the width, so the hands are exactly as large as before — it only trims
  7.8% off the top and bottom of a frame whose subject spans 20–90% of its
  height. `top: min(-4.6vw, 24px - 10.35vw)` then lifts the band as the
  viewport widens so the clasp stays above the headline, floored at the
  parallax overscan for small phones. Together these are what let 768–919px
  stop being conceded: 23–30% before, 50–67% now.

### Fixed

- **Text contrast improves at the same time, at every width.** The accent — the
  light end of `--grad-text` (#E8293E) on "impact", the binding case — is now
  flat at **3.96:1** across 920–1920px instead of sagging to **2.39:1** where
  the hero is most crowded, and 4.0–4.36:1 across 320–919px against 3.36–4.36:1.
  The `--grey-2` lede reads 8.4–8.8:1 against 6.2–8.8:1. The ink headline gives
  up a little where the band now sits behind it (18.2–19.7:1 on the panel,
  11.6–11.9:1 at 768–919px) and stays far above AAA throughout.

- **`sizes` corrected for the narrower panel** — `45vw` → `35vw` in both
  `HeroSection.jsx` and the home-only preload in `public/index.html`, which had
  been over-declaring the box and pulling the 1920w variant early.

## [2.9.0] — 2026-08-15 — Home hero: the handshake at 60–65%, nudged left, 6px larger

`[2.8.0]` put the whole handshake in frame and moved it right of the copy, but
it also took the photo down to ~36% presence at the clasp — legible as a shape,
not really as a photograph. The brief was to bring it up to **60–65% visible on
the right**, shift the handshake **slightly left**, and make the image **~6px
larger**, at every width.

Every number below is measured, not estimated: the composite is
`opacity × mask × (1 − scrimWhite)`, sampled over the shipped photo's real
pixels at the handshake's own position. A skin-tone centroid puts the hands at
**53.4% × 55.2%** of the frame — not the 52% × 50% `[2.8.0]` assumed — and that
is where "at the clasp" is sampled throughout.

### Changed

- **Visibility: ~35% → 60–67% at the clasp.** Backdrop opacity goes `.82` →
  `.92`, and both scrims open up on the right. Measured across the ladder:

  | Viewport            | Before          | After           |
  | ------------------- | --------------- | --------------- |
  | 320 / 375 / 480px   | 41% / 41% / 40% | 67% / 67% / 62% |
  | 768 / 919px         | 27% / 22%       | 32% / 23%       |
  | 920 / 1024 / 1280px | 35% / 36% / 35% | 64% / 65% / 64% |
  | 1440 / 1920px       | 35% / 33%       | 63% / 60%       |

- **6px larger, and it all goes on the left.** The band is `left: -6px;
width: calc(100% + 6px)`, so the right edge stays flush with the viewport
  and the whole frame — clasp included — shifts 6px toward the copy, covering
  "larger" and "slightly left" with one move. The panel's width clamp gains a
  flat 6px at every stop: `clamp(346px, 44vw - 124px, 906px)`.

  `max-width: none` is required alongside it — `global.css` caps every `img` at
  `max-width: 100%`, which silently clamps `calc(100% + 6px)` back to 100%.

- **Nudged left above the breakpoint, proportionally.** `right` goes
  `clamp(24px, 5.5vw, 130px)` → `clamp(50px, 11vw - 50px, 190px)`: +0.6px at
  920px, +20px at 1280, +29px at 1440, +56px at 1920. The shift has to start
  near zero at the breakpoint, where the headline's last line already reaches
  74% of the hero, and grow only as the 1280px container starts banking gutter.
  The clasp holds at 73–77% of the hero across the whole range.

- **The panel's radial mask moves its centre right instead of tightening.**
  `radial-gradient(40% 50% at 64% 50%, …)`, holding full strength to 34%. The
  vertical stays on the frame's midline so the ellipse still reaches the top
  and bottom edges exactly; horizontally it now falls to zero at 24% across
  rather than at the left edge — that band is the near shoulder, and the only
  part of the panel the headline ever reaches.

  Steepening the ramp in place was tried first and rejected: at radii
  42% × 45% with a 26% core it hit the contrast targets, but the panel area
  reading at ≥25% photo collapsed from 34% to 11% and the backdrop stopped
  looking like a photograph. Moving the centre holds that area at 33%.

- **The band's scrim is three layers, keyed to two different things.** The band
  is sized in `vw`, so its clasp sits at a fixed ~31vw below the hero's top;
  the headline is `clamp()`-sized and starts at a near-fixed ~26–30% of the
  hero's _height_. One gradient can only track one of them, and the shipped one
  tracked the hero — which is why its light window drifted off the band and the
  clasp fell from 41% at 375px to 22% at 919px. Now: a `vw`-keyed light window
  over the band, a hero-%-keyed copy guard over the headline, and the
  horizontal composition ramp.

### Notes

- **Headline contrast improves at almost every width.** The light end of
  `--grad-text` (#E8293E) over the composite behind "impact": 3.08 / 3.45 /
  3.23 / 4.14:1 at 920 / 1280 / 1440 / 1920px, against 3.14 / 3.38 / **2.51** /
  **2.66** before — so the desktop worst case goes from 2.51:1 to 3.08:1 and
  now clears WCAG AA-large (3:1) everywhere it did not. Below the breakpoint it
  is 3.01–4.36:1, against 3.13–4.36:1. The lede never drops below 7.8:1.

- **768–919px is the one place the target is not met** (32% / 23%). The band is
  56–62% of the hero's height there and the headline sets straight over the
  handshake — about 3 percentage points of hero height separates them, and no
  gradient can open one without opening the other. At 60% the headline would
  sit on a 2.3:1 background. This is geometry, not tuning; it holds at or above
  its shipped visibility instead.

- The parallax overscan still clears: the band's worst-case top edge sits at
  −11.9px at 919px, so no white gap opens above it while scrolling.

- Verified at an emulated 919px viewport, where `max-width: 919px` and
  `min-width: 920px` both report `false` — the reason `[2.8.0]` made these
  rules mobile-first with a single `min-width` override, and why the 6px
  geometry lives in the unconditional base rule too.

## [2.8.0] — 2026-08-15 — Home hero: the whole handshake, held right of the copy

The Home hero drew its backdrop full bleed under `object-fit: cover`, and the
box that gives `useParallax` its travel was also what set the crop: only ~72%
of the photo's width survived at 1920px and ~54% at 1024px. The frame filled
with one enormous wrist and the handshake stopped reading as a handshake. The
brief was to show the whole photograph, smaller, with the clasp sitting in the
white to the right of the headline, and to take some weight out of the
right-hand side — at every width.

### Changed

- **The backdrop is never cropped, at any width.** The box is now the photo's
  own 3:2 everywhere (`height: auto`), so both cuffs and both sleeves are
  always in frame. Below the 920px nav breakpoint that means the existing band
  keeps its ratio all the way up to the breakpoint instead of capping at
  `min(66vw, 520px)` — 768–919px had been losing ~15% of the frame off the top
  and bottom.

- **Above 920px the backdrop is a panel, not a bleed.** It is held against the
  right edge and centred on the hero: `width: clamp(340px, 44vw - 130px,
900px)`, `right: clamp(24px, 5.5vw, 130px)`, `top: 50%` with
  `margin-top: calc(var(--panel) / -3)` — half the derived height, so the
  centring costs no transform (`useParallax` owns that property). The width is
  not a plain `vw` because the container caps at 1280px: past that point every
  extra pixel of viewport is gutter, and the panel is sized to grow into it.

  The clasp sits at 52% × 50% inside the photo, so it lands at 76–78% of the
  hero's width and ~50% of its height at 1920 / 1440 / 1280 / 1024 / 920px —
  the band of white to the right of "impact", which is where the client marked
  it. The headline clears the panel's 30%-alpha contour at every one of those
  widths (measured: +140px at 1920, +1px at 1280, the tightest).

- **A radial mask keeps the panel from reading as a pasted-in rectangle.**
  `radial-gradient(52% 50% at 52% 50%, …)` — radii about the clasp, so the
  ellipse reaches exactly the left, top and bottom edges, the three that cut
  through the near suit and the far sleeve, and stops ~92% of the way to the
  right edge, which is the photo's own blown-out white and needs no help. It
  holds full strength to 42% and eases out from there, so the clasp itself is
  untouched and only its context dissolves.

- **Lighter on the right, in two places.** Backdrop opacity drops `.92` → `.82`
  (shared by both layouts), and the scrim's right-hand stops no longer clear to
  zero: `.34` at 84% and `.30` at the edge on desktop (was `.06` and `0`),
  `.16` at 62% and `.26` at the edge on the band (was `.1` and `0`). Both land
  on the photo's right third — the far sleeve, the darkest mass in the frame.
  Peak photo presence at the clasp goes from ~41% to ~36%.

- **`sizes` now describes the panel, not the viewport.** `HERO_BG_SIZES` (and
  the matching `imagesizes` on the home-only preload in `public/index.html`) is
  `(max-width: 919px) 100vw, 45vw`. The desktop backdrop never draws wider than
  900px, so `100vw` had every desktop pull the 1920w variant for a box a third
  that size.

- **`.bg` and `.scrim` are now mobile-first with a single `min-width: 920px`
  override**, rather than a `max-width: 919px` / `min-width: 920px` pair. A
  viewport at a fractional CSS width — emulation, fractional DPI, some zoom
  levels — satisfies _neither_ query, and neither element carries geometry
  outside them: `.bg` would have fallen back to its intrinsic 1920px box in the
  static position. Caught in verification at an emulated 919px viewport, where
  both `matchMedia` queries reported `false`.

### Notes

- The DLS watermark keeps `0.04` above the breakpoint. Its field changed from
  photo to mostly plain white, so it was re-checked against the new stack
  rather than assumed: the composite is within a pixel value or two of what it
  was, because the mark already sat over the photo's blown-out region.
- Verified by measuring the live render at 320 / 375 / 768 / 919 / 920 / 1024 /
  1280 / 1440 / 1920px — aspect 1.5 and no horizontal overflow at all of them —
  and by compositing the exact CSS stack (photo × mask × opacity × both scrim
  gradients, over the measured copy geometry) offline at each width.

## [2.7.0] — 2026-08-14 — New Who We Serve hero backdrop, left-weighted scrim

The `/industries` hero already carried a photograph, but an Unsplash landscape
under an even tint that faded out by 75% of the width — the one hero of the
three still on the mockup's treatment. The client supplied a replacement, and
asked for the Home hero's white fade-out, at every width.

### Added

- **`public/images/hero-industries-v2.jpg` + `-1920.webp` / `-960.webp`** —
  1920×1024 / 960×512, 87 KB / 51 KB / 21 KB, from the client's 2370×1264
  master via `npm run generate:images`. The master is 1.875:1 and ships
  uncropped: the composition is already the one a left-heavy scrim is written
  against, and mirrored from the other two heroes — the hand and its dark suit
  cuff enter from the **right**, the glowing KPI ring sits centre-left, and the
  left ~15% is defocused office that the near-solid white column covers anyway.
  The large variant never upscales on a desktop hero.

### Changed

- **The Who We Serve hero's backdrop and scrim.** The backdrop box drops the
  mockup's `-18% / 136%` for the `-10% / 120%` the Home and Expertise heroes
  use — the shortest box that still covers `useParallax`'s travel, and so the
  one that crops the least — and opacity goes from `.65` to `.9`, since the
  scrim, not the opacity, is what governs how much photo reads. The scrim
  itself is no longer an even tint: it is Home's shape, near-solid white
  across the left column then a ramp that clears completely by the right edge,
  so the photo reads as one subject emerging from the page.
- **The hero's top padding is now `--copy-top` on `.hero`.** Same
  `clamp(140px, 18vh, 190px)` the mockup sets, lifted into a custom property
  because the mobile scrim needs the identical number — the same change the
  Expertise hero made in `[2.6.0]`, and for the same reason.
- **`scripts/generate-images.js`** — the retired Unsplash entry
  (`photo-1449824913935-59a10b8d2000`) is replaced by the client URL under the
  **new** `hero-industries-v2` basename. `/images/**` answers
  `public, max-age=31536000, immutable`, so the old name could not be reused
  without stranding returning visitors on the previous photo for a year —
  exactly why `hero-home` became `hero-home-v2` in `[2.5.0]`.

### Removed

- **`public/images/hero-industries.jpg` + its two WebP variants** — nothing
  references them now, and at 229 KB the 1920w was the heaviest asset in the
  folder. The replacement is 51 KB, which leaves `about-band` (107 KB) as the
  new ceiling under the 250 KB budget.

### Notes

- **Desktop scrim.** Vertical stops are the Home hero's; the horizontal ramp
  is `0.98 → 0.94 → 0.82 → 0.32 → 0.04 → 0`. **960px, not 1440px, sets it.**
  The copy here is short — two display lines that end by 48% — but the 660px
  lede does not shrink with the viewport, and at 960px the container has not
  yet hit its 1280px cap, so that lede's first line runs to **72.4%** of the
  width against 53.9% at 1440px. It is `--grey-2` at normal size, so it owes
  AA 4.5:1, and at 72.4% it sits over the suit. Holding `.82` out to 68% and
  starting the plunge at 86% keeps it on ~91% white there while still clearing
  the last tenth of the width entirely.
- **Below 920px** the backdrop re-crops to a band, as on the other two:
  `min(53vw, 300px)`. `53vw` is `1/1.875` — the photo's own aspect — so below
  the cap the band frames the entire master with nothing cropped on either
  axis (375px wide gives a 199px band against the exact-fit 200px). The cap
  does the job it does on Expertise: this hero's height barely moves across
  the mobile range (438px at 375px wide, 467px at 768px), so an uncapped
  `53vw` would be 45% of the hero at 375px but 88% at 768px. Held at 300px it
  stays between 45% and 64%, and above the cap the box is wider than the
  photo, so `cover` still keeps the full width and crops height only — 73% of
  it at 768px, which drops ceiling and desk edge and holds the hand whole.
- **Worst-case text contrast**, measured on the composited pixels at each
  element's real per-line box — 1440px / 960px / 375px / 768px: red
  `.grad-text` accent **4.1 / 4.1 / 4.4 / 4.4:1** at the bright `#E8293E` end
  of its ramp (display type; AA large wants 3:1), headline ink
  **18.6 / 18.2 / 19.7 / 19.6:1**, `--grey-2` lede
  **8.4 / 7.6 / 8.8 / 8.8:1** (AA normal wants 4.5:1), red eyebrow
  **5.2 / 5.1 / 5.2 / 5.2:1** (11px, no plate of its own). Also spot-checked
  at 1920px and at 320px, where the hero still has no horizontal overflow.

## [2.6.0] — 2026-08-14 — Expertise hero backdrop

The `/expertise` hero was type-only. The client supplied a photograph for it —
a person typing at a laptop under floating candidate/record cards — and asked
for the Home hero's white fade-out, at every width.

### Added

- **`public/images/hero-expertise.jpg` + `-1920.webp` / `-960.webp`** —
  1920×1178 / 960×589, 116 KB / 71 KB / 30 KB, from the client's 2211×1356
  master via `npm run generate:images`. The master is 1.63:1 and needs no
  re-framing: the figure already sits left with the laptop and cards
  centre-right, which is the composition a left-heavy scrim is written
  against, so it ships uncropped and the large variant never upscales.
- **A photo-name filter on `scripts/generate-images.js`** —
  `node scripts/generate-images.js hero-expertise` builds just that backdrop
  and skips the icons. Adding one photo should not re-download and re-encode
  the other three, whose bytes are already committed. A bare run still
  rebuilds everything.
- **A parallaxed backdrop + double white scrim on the Expertise hero.** Same
  structure as the Home hero — `<picture>` with a WebP `srcSet`, `.bg` under
  `.scrim`, `useParallax(parallaxPreset(-16))` — and a deliberate departure
  from `mockup/expertise.html`, which has no image here.

### Changed

- **The hero's top padding is now `--copy-top` on `.hero`.** Same
  `clamp(140px, 18vh, 190px)` the mockup sets, lifted into a custom property
  because the mobile scrim needs the identical number: it has to be opaque by
  the first line of copy, and that line starts exactly there. One declaration,
  so the two cannot drift.

### Notes

- **Desktop scrim.** Vertical stops are the Home hero's; the horizontal ramp
  is `0.98 → 0.94 → 0.76 → 0.30 → 0.03 → 0`, a long shelf then a plunge,
  rather than Home's steady fall from 58%. The accent clause
  "people, processes & performance" runs to 75% of a 1440px viewport and 81%
  at 960px — where the container has not yet hit its 1280px cap — straight
  over the near-black laptop, and red on dark needs more white under it than
  ink does. The plunge starts at 86%, clear of every glyph at every width.
- **Below 920px** the backdrop re-crops to a band, as on Home:
  `min(62vw, 340px)`. The cap is the point — this hero's height barely moves
  across the mobile range (544px at 375px wide, 552px at 768px), so an
  uncapped `62vw` would be 43% of the hero at 375px but 86% at 768px. The
  band's wash is expressed in `--band` and `--copy-top` units rather than
  percentages of a hero whose height the copy, not the viewport, decides.
- **Worst-case text contrast**, measured on the composited pixels at each
  element's real per-line box — 1440px / 960px / 375px / 768px: red accent
  **4.2 / 3.8 / 7.7 / 7.3:1** (display type; AA large wants 3:1), headline ink
  **17.1 / 16.6 / 18.2 / 17.9:1**, `--grey-2` lede **7.7 / 5.8 / 8.8 / 8.8:1**,
  red eyebrow **5.2 / 5.2 / 4.8 / 5.1:1** (12px — AA normal wants 4.5:1), and
  the `--grey-4` helper **3.3 / 3.4 / 3.4 / 3.4:1**, which is what that colour
  scores on plain white anyway.

## [2.5.0] — 2026-08-14 — New Home hero backdrop, left-weighted scrim

The client supplied a new handshake photograph for the Home hero, and asked for
the existing left-to-right treatment to be pushed further: a heavier white over
the left, clearing completely toward the right.

### Added

- **`public/images/hero-home-v2.jpg` + `-1920.webp` / `-960.webp`** — 1920×1280
  / 960×640, 71 KB / 37 KB / 14 KB. Cut from the client's 5000×1900 master by
  `npm run generate:images`.
- **`crop` and `url` source fields in `scripts/generate-images.js`.** `url`
  takes any absolute URL (the other two photos still declare an Unsplash `id`);
  `crop` is a sharp `extract` region applied to the master once, up front, so
  both WebP widths and the JPEG fallback are cut from the identical window.

### Changed

- **The Home hero backdrop.** The master is a 2.63:1 panorama — far wider than
  any box the hero draws it into, so shipping it whole would leave the 1920w
  variant 730px tall and every desktop render upscaling it ~2×. The generator
  extracts the 2850×1900 window at x 38–95%, which is **exactly 3:2 — the same
  aspect the previous backdrop shipped at**, so every crop calculation
  annotated in `HeroSection.module.css` stays true, and it frames the whole
  clasp with the near suit on the left and the far sleeve on the right.
- **The scrim is now lopsided rather than broadly even.** Desktop's horizontal
  gradient goes `0.88 → 0.70 → 0.06` (over 0–76%) → `0.98 → 0.94 → 0.55 →
0.06 → 0` (over 0–100%): near-solid white across the whole left column, a
  long ramp that only opens past 58%, and a clean zero at the right edge. Below
  920px the band's horizontal gradient stops being a faint lift and carries the
  same reveal (`0.34 → 0.06` becomes `0.8 → 0.55 → 0.1 → 0`), so the treatment
  reads as one idea at every width. The vertical gradients are untouched.
- Worst-case text contrast over the new stack, measured on the composited
  pixels at the elements' real boxes: lede `--grey-2` **6.6:1**, headline ink
  **10.0:1**, the red `impact` accent **4.4:1**, pillars **17.2:1** — all above
  their WCAG AA thresholds, and the lede is better off than before because the
  left column is whiter than it used to be.

### Removed

- **`public/images/hero-home.jpg` + its two WebP variants.** Deleted rather
  than overwritten: `/images/**` answers `immutable, max-age=31536000`, so a
  same-name swap would leave every returning visitor on the old photograph for
  a year. Nothing references the basename any more; the three docs that cited
  `hero-home-1920.webp` as the width-suffix convention now cite
  `hero-home-v2-1920.webp`.

## [2.4.0] — 2026-08-08 — DLS hero watermark

The Home hero floated the old "D" monogram — the same Cloudinary asset the
favicon pipeline eats. The client supplied the "DLS" initialism mark, so that
watermark now draws it, self-hosted alongside the wordmark.

### Added

- **`public/images/logo/dls-mark-860.png`** — 860×460 (1.87:1), 16.3 KB PNG-8,
  flat `#ED1C24` on a real alpha channel. Cut from the client's 3646×2045
  export by trimming its uniform ~104px transparent padding down to the artwork
  bounding box, then resampling to 860w (lanczos3). Trimming is what lets a CSS
  `width` map straight onto the visible mark instead of onto padding.
- **`siteConfig.logoMark` + `MARK_SIZE`** — the same contract the wordmark uses:
  a root-relative path plus the intrinsic size, so the `<img>` reserves the
  right box before the file lands and CSS drives only the width.
- The supplied artwork already peaked at **alpha 255**, so `[2.3.0]`'s
  `×255/222` normalisation pass does not apply here. Verified before shipping
  rather than assumed.

### Changed

- **The hero watermark's width ramp: `26vw / 380px` → `30vw / 430px`.** The
  monogram is square; this lockup is 1.87:1, so at the mockup's width it would
  draw 203px tall — about half the monogram's height — and read as a stray line
  rather than a mark. 430px is also the ceiling the 860px master supports at 2×,
  so it never upscales: measured 0.5 at 1440px and 1920px, 0.27 at 768px, 0.22
  at 375px.
- **Its opacity now splits at the existing 920px breakpoint: `0.07` below,
  `0.04` above.** The monogram is a thin outlined D on a white disc, most of
  which is invisible against the page; DLS is three solid slab glyphs at 59% ink
  coverage — so the same alpha does very different things to the two marks, and
  the right value moves with the mark's size and with what sits behind it.
  Above 920px the mark is 2.3× wider over the lighter full-bleed scrim, and 0.07
  laid down ~4.7× the monogram's integrated darkening: it stopped reading as a
  watermark and read as a second headline behind the first. 0.04 brings that to
  ~2.7× with a peak darkening of 7/255 against the monogram's 18/255. Below
  920px the mark is at its 190px floor inside the photo band, where the backdrop
  re-crops and the scrim thins — 0.04 disappeared into the handshake entirely,
  so the mockup's 0.07 stays. Both values were picked off rendered ladders
  composited over the hero's real photo-plus-scrim stack at 1440px and 375px,
  not off the numbers alone. The split lands on the same breakpoint the backdrop
  already switches on, because it is that switch it is compensating for.
- **`siteConfig.logoIcon` is now a favicon/PWA/splash asset only.** It keeps its
  legacy `Dulecy-Logo-Icon_hylrpw.png` public_id and both hard-coded copies
  (`scripts/generate-icons.js`, the `public/index.html` splash) are untouched —
  but nothing in `src/` renders it any more.
- **`logoAt()` is kept with no caller**, and says so in its own doc comment. Its
  one consumer was this watermark. `logoIcon` is still live in the icon
  pipeline and this remains the only way to size it, so removing the helper
  would cost more than the six lines it saves.

### Verified

Geometry measured from the live DOM at 320 / 375 / 768 / 919 / 920 / 1440 /
1920px: no horizontal overflow at any width, no upscaling past 1:1, aspect held
at 1.870, the opacity flipping on exactly the intended side of the breakpoint
(0.07 at 919px, 0.04 at 920px), and the mark overlapping the badge pill at
375px exactly as the monogram already did — at a lower alpha than before above
920px, and the same 0.07 below it. `npm run build` with `CI=true` compiles with
no warnings. The `floaty` keyframes and the `prefers-reduced-motion` stop are
unchanged.

## [2.3.1] — 2026-08-08 — Even gradient accents

`[2.3.0]`'s companion PR (#44) set `box-decoration-break: clone` on
`.grad-text` so a wrapped red accent stopped showing one bright line above one
dark one. It fixed the banding but not the cause: the ramp was still
horizontal, so it was still as long as whatever line fragment it painted.

### Changed

- **`--grad-text` is now `linear-gradient(180deg, …)`** — vertical, where
  `mockup/styles.css` sets `120deg`. A deliberate departure, mirrored in
  `muiTheme.js`'s `gradients.text`. `--grad` (buttons, cards) stays at `135deg`;
  those boxes never fragment, so they were never affected.
- **Why the axis and not the `box-decoration-break` value.** `.grad-text` sits
  on inline `<em>`s inside display headlines, so it fragments — one box per
  wrapped line — and a CSS gradient's ramp is exactly as long as the box it
  paints. With a horizontal component, neither value works: `slice` splits one
  ramp across the lines by share, and `clone` gives each line the whole ramp but
  over its own width. On `/expertise` at 1440px that meant "people," (280px) ran
  the ramp over 286px while "processes & performance" (958px) ran it over 873px
  — **3× the rate**. "people," fell from `#E3273B` to `#AD1021` inside a single
  word, then "processes" directly beneath it snapped back to `#E6283D`.
- **Vertical removes the width term entirely.** The ramp length becomes the
  inline box height, identical for every fragment of a headline at every
  viewport. Measured on all 8 accents across `/`, `/about`, `/expertise`,
  `/industries` and `/contact` at 320 / 375 / 768 / 1440px — including the
  3-line `/expertise` wrap at 320px and the 2-line `/contact` wrap — every
  fragment of a headline now paints the same ramp with no variation along the
  line (at 1440px both `/expertise` lines run `#E7283D` → `#A90F1F` over 87px).
- **`box-decoration-break: clone` is kept but demoted.** A vertical ramp renders
  identically under both values, so the fix no longer depends on that property
  being supported anywhere; the declaration stays only to keep a future padded
  or bordered accent consistent.

## [2.3.0] — 2026-08-07 — Sharp wordmark

`[2.2.0]` shipped the wordmark from the only artwork then available — a blurred
raster lifted out of a PDF — and recorded the soft "Beyond Business Support"
line as a known limitation. The client has now supplied the real files
(3750×906 PNGs with a true alpha channel), so that limitation is resolved: the
tagline and the ™ are crisp at every size the site draws them.

### Changed

- **New masters, new filenames.** `dulcey-wordmark-1351.png` (ink `#0B0B0C`)
  and `dulcey-wordmark-white-1351.png`, 1351×200 / 6.76:1, ~21 KB each, PNG-8
  with a 128-colour palette. The `-1351` suffix is the width, matching the
  convention the rest of `/images/**` uses (`hero-home-1920.webp`).
  The 2.2.0 files are **deleted rather than overwritten**: they had already
  merged to `main` and `/images/**` answers `immutable, max-age=31536000`, so
  reusing the path would have pinned returning visitors to the blurred render
  for a year.
- **Alpha normalised to full opacity.** The supplied art paints its letterform
  interiors at alpha 222, which composites to `#212121` on white and `#DFDFDF`
  on the ink footer — a visible wash against the site's real ink. Both masters
  are rescaled `×255/222` and clamped, so the solid body reaches 255 while the
  antialiased edge ramp stays proportional. RGB is pinned to `--ink` `#0B0B0C`
  / pure white on every pixel, transparent ones included, so the downscale
  cannot pull a stray colour into the edges.
- **Cut from the shared alpha bounding box** `x179 y248 3419×506` — identical in
  both source files, so the ink and white variants stay pixel-interchangeable.
  Trimming the transparent padding takes the lockup from the raw 4.14:1 to
  6.76:1, within 4% of the 2.2.0 aspect, so the responsive sizing tuned for it
  still holds. Downscaled to height 200 with lanczos3.
- **Aspect-dependent values updated** for 6.49:1 → 6.76:1: `LOGO_SIZE` is now
  `{ width: 1351, height: 200 }`, and the rendered-width figures in the
  `Header` / `Footer` / `AdminLogin` comments (270px at 40px tall, 351px at
  52px, 230px at 34px, 196px at 29px).
- **`.mobileMenuLogo` in the admin topbar** gained the `max-width: 100%` +
  `object-fit: contain` floor every other logo surface already carried.
- **References repointed** — `siteConfig.logo` / `logoWhite`, `LOGO_FILE` in
  `scripts/generate-og.js`, and the two absolute JSON-LD `logo` URLs in
  `public/index.html`. `public/og-image.png` regenerated.

### Verified

- No horizontal overflow and the header row holds 68px at 280 / 361 / 431 /
  1280 px; the logo steps 29 → 34 → 40px across the 360px/430px breakpoints
  with 16px minimum clearance to the burger at the tightest width.
- Footer draws the white variant on `rgb(11,11,12)` and fits its 391px brand
  column; admin login draws the ink variant on white and letterboxes cleanly
  inside a 240px content box at 320px wide.

### Unchanged

- **`logoIcon` is still the old "D" monogram on Cloudinary**, so the splash
  screen and the generated favicons still do not match the wordmark. That needs
  new icon artwork from the client; `npm run generate:icons` regenerates them
  once it lands.

## [2.2.0] — 2026-08-07 — New wordmark

The brand mark changed. The old lockup — a "D" monogram with a bar-chart arrow
beside a serif "DULCEY / LEAD SERVICES" — is replaced by the supplied
sans-serif wordmark, "Dulcey Lead Services™" over "Beyond Business Support".
Both versions are self-hosted with a transparent background.

### Changed

- **`siteConfig.logo` / `logoWhite` now point at `public/images/logo/`** rather
  than Cloudinary: `dulcey-wordmark.png` (ink `#0B0B0C`) and
  `dulcey-wordmark-white.png`. One 1298×200 master each, 22 KB, PNG-8 with a
  128-colour palette — a quarter the size of the full-depth encoding and
  visually identical, since the mark is one colour at varying alpha.
- **Real alpha, no white plate.** The background is genuinely transparent, so
  the same file sits on white, `--bg-grey`, and ink. The footer draws the white
  variant on the dark panel.
- **`logoIcon` still lives on Cloudinary** and is unchanged — it drives the
  splash screen and the generated favicons. It is the _old_ "D" monogram, so
  the splash and the favicon no longer match the new wordmark; regenerate them
  once the client supplies the new icon artwork.
- **Responsive sizing, because the lockup is much wider.** At 6.49:1 it draws
  ~71% wider than the old 3.79:1 mark at the same height. The header steps
  40px → 34px → 29px at 430px / 360px; the footer uses
  `clamp(38px, 8.5vw, 52px)`; the admin login card drops 48px → 40px. Every
  surface also carries `max-width: 100%` + `object-fit: contain`, so the mark
  letterboxes rather than distorting if a column ever gets narrower still.
  Verified with no horizontal overflow at 280 / 320 / 360 / 431 / 768 / 1280 px.
- **`LOGO_SIZE`** (`{ width: 1298, height: 200 }`) is exported from
  `siteConfig` and used for every `width`/`height` attribute, so the 6.49:1 box
  is reserved before the file lands.
- **`absoluteUrl()`** added to `siteConfig`. The logo values are root-relative
  now, and `seoConfig.organization.logo` — which a crawler reads — has to be
  fully qualified. The two static JSON-LD blocks in `public/index.html` were
  updated to the same absolute URL.
- **`logoAt()` returns non-Cloudinary URLs untouched** instead of silently
  no-op'ing through a `.replace()` that can never match. The wordmark call
  sites now reference `siteConfig.logo*` directly.
- **`npm run generate:og` reads the wordmark off disk** rather than fetching it,
  so it no longer needs the network; `public/og-image.png` regenerated.

### Known limitation — resolved in [2.3.0]

- **The "Beyond Business Support" line in the lockup is soft.** The only
  artwork supplied was a blurred raster embedded in a PDF (a 1945×356 ink map
  whose peak ink varies with stroke size — 242 on the wordmark, 167 on the
  tagline, 94 on the ™). In that source the tagline's letterforms have already
  merged: a horizontal profile across its x-height never dips between letters,
  only at the word spaces. That is unrecoverable by processing — local-max
  normalisation just blooms the merged letters into blobs. The large wordmark
  itself resamples cleanly. Replace with a vector original when one is
  available; **ship it under a new filename**, since `/images/**` is served
  `immutable`.

## [2.1.2] — 2026-08-06 — Open ampersand

Archivo draws its ampersand as a closed, rotated-8 form with no diagonal leg. It
reads as a stylistic tic rather than an `&` — most visibly in "Schools **&**
Colleges", "HR **&** People Management", and the stroke-only "**&** Priorities"
word in the About band. Fixed site-wide by widening the existing Inter subset by
one glyph, without changing the typeface.

### Changed

- **Ampersand is now the conventional open `&` everywhere.** The Google Fonts
  request that already carried the round full stop is now subset with
  `text=.%26`, so Google ships a 2.2 KB Inter file (up from 1.6 KB) whose
  `@font-face` rules carry `unicode-range: U+26, U+2e`. `'Inter'` was already at
  the head of the sans stacks, so no stack, class, or markup changed — every
  other character still falls through to Archivo. Verified at 375 / 760 /
  1280 px.
- Updated in the same five places the full stop is declared: the `@import` in
  `src/styles/global.css`, the preload + `<noscript>` links in
  `public/index.html`, and the preload list in `src/index.js` (URLs), plus the
  explanatory comments on `--font-primary` (`src/styles/variables.css`) and
  `FONT_SANS` (`src/theme/muiTheme.js`).
- The `%26` must stay percent-encoded — a bare `&` terminates the `text` query
  param, which silently drops the ampersand from the subset while leaving the
  period working.
- `--font-serif` left untouched. Instrument Serif's italic ampersand is a
  deliberate calligraphic form, so `/expertise`'s serif-italic hero line
  ("people, processes & performance.") keeps it.

## [2.1.1] — 2026-08-06 — Round full stop

Archivo draws its period as a hard square. At display sizes — "offer services**.**
We deliver _impact_**.**" in the home hero — it reads as a rendering defect
rather than a typographic choice. Fixed site-wide without changing the typeface.

### Changed

- **Full stop is now round everywhere.** A Google Fonts request subset with
  `text=.` ships a single 1.6 KB Inter glyph whose `@font-face` rules carry
  `unicode-range: U+2e`. Putting `'Inter'` at the head of the sans stacks
  overrides Archivo's square period and nothing else — every other character
  still falls through to Archivo, so headline, body, and admin type are
  pixel-identical apart from the dot. Verified at 375 / 760 / 1280 px.
- Declared in `--font-primary` / `--font-heading` / `--font-body`
  (`src/styles/variables.css`), `FONT_SANS` (`src/theme/muiTheme.js`), the
  `@import` in `src/styles/global.css`, the preload + `<noscript>` links and the
  four splash-screen `font-family` rules in `public/index.html`, and the preload
  list in `src/index.js`.
- `--font-serif` left untouched — Instrument Serif's period is already round.

## [2.1.0] — 2026-08-02 — Brand spelling correction: Dulecy → Dulcey

The client's brand name is **Dulcey**, not "Dulecy" — the rebuild had carried
the wrong spelling throughout. Corrected everywhere, and the site URL moved to
the brand's actual domain.

### Changed

- **Brand name** — every occurrence of `Dulecy` / `dulecy` / `DULECY` rewritten
  to `Dulcey` / `dulcey` / `DULCEY` across `src/`, `public/`, `scripts/`,
  `/mockup`, `/prompts`, and all documentation (80 files). This includes
  `siteConfig.legalName` / `brandName`, page titles, meta descriptions, the
  five JSON-LD blocks in `public/index.html`, `manifest.json`, the footer
  watermark, and the admin panel.
- **Site URL** — `https://www.dulecy.com` → `https://www.dulceyleadservices.com`
  in `siteConfig.siteUrl`, and therefore in every canonical, OG/Twitter URL and
  schema `url` derived from it, plus `public/sitemap.xml`, `public/robots.txt`
  and the static head in `public/index.html`.
- **Logo assets** — `siteConfig.logo` and `siteConfig.logoWhite` re-pointed to
  the new Dulcey-spelled artwork (`v1785682949/Dulcey-Logo_tmkfku.png` and
  `v1785682948/Dulcey-Logo-White_pthxu2.png`). The previous commit had updated
  `/mockup` and the generator scripts but left `siteConfig.js` on the superseded
  `_qr2ka7` / `_uxpsb6` uploads, so the header, footer, admin topbar and login
  card were still serving the old logos.
- **`src/styles/dulecy.css` → `src/styles/dulcey.css`** (import in
  `src/index.js` and the module comments that reference it updated).
- **`public/og-image.png`** regenerated — the wordmark, headline and site URL
  are drawn into the PNG, so the old spelling was baked in.
- **`package.json`** `name` → `dulcey-lead-services-website`, description and
  the `dulecy` keyword.

### Unchanged (deliberately)

- **`siteConfig.logoIcon`** keeps the public_id `Dulecy-Logo-Icon_hylrpw.png`.
  That string is Cloudinary's immutable delivery path for the "D" mark, not a
  brand string — rewriting it would 404 the favicon/PWA icon source. The
  generated icons in `public/` are unaffected and were not regenerated.
- **Admin credentials** — `dulecyadmin` and the `Dulecy@Admin2026` fallback in
  `src/admin/utils/adminAuth.js` are left as-is so the rebrand does not
  invalidate operator logins. Rotate them deliberately, not as a side effect.
- **Lead record field keys, status `value` keys, and the `leads.php` contract**
  — untouched; only comments in those files changed.
- **`dulceyleadservices@gmail.com`** — already the correct spelling, so the
  "intentional misspelling" caveat that used to guard it has been removed from
  `CLAUDE.md`, `CUSTOMIZATION_GUIDE.md` and the prompt docs.

## [2.0.0] — 2026-08-02 — Dulcey Lead Services rebuild

Converted the repository into the production website for **Dulcey Lead
Services**, matching the static design source in `/mockup` — five public pages,
a new enquiry flow, and a rebranded admin panel — while reusing the existing
lead-storage pipeline unchanged.

### 01 — Brand foundation & configuration

**Changed**

- `src/data/siteConfig.js` re-pointed to Dulcey: brand/legal name, tagline
  "Beyond Business Support" + `taglineSecondary`, phone `+91 70990 02522`,
  `dulceyleadservices@gmail.com`, `https://www.dulceyleadservices.com`,
  and the three Cloudinary logos (adds `logoIcon`).
- `src/styles/variables.css` gained the mockup's Dulcey token block (ink, the
  grey ramp, `--line`, `--bg-grey`, `--red`, `--red-hi`, the two gradients) and
  re-pointed every legacy alias family — including `--admin-*` — onto it;
  `src/theme/muiTheme.js` mirrors it.
- Typography switched to **Archivo** + **Instrument Serif**.
- Rotated the admin credentials and the 48-char `REACT_APP_LEADS_ADMIN_KEY`,
  mirrored byte-for-byte into the committed fallback in `public/api/leads.php`.

### 02 — Routing shell, header, mobile menu & footer

**Added**

- Five public routes — `/`, `/about`, `/expertise`, `/industries` (nav label
  "Who We Serve"), `/contact` — plus a branded `*` NotFound, all inside one
  `PublicLayout` so the shell mounts once. Home is eager; the rest are lazy.
- `Header` (fixed 68px, 920px nav breakpoint), the full-screen `MobileMenu`,
  and the dark `Footer`, all mapping over the new `src/data/navigation.js`.
- `ScrollManager`: top on route change, or a poll-until-mounted hash scroll
  (90px header offset) for the `/expertise` deep links.

### 03 — Home page

**Added**

- Seven sections ported 1:1 from `mockup/index.html`: hero (parallax backdrop,
  staggered intro), the rotated marquee strip, Who We Are, the dark Belief band,
  the ten-row expertise index (deep-linking to `/expertise#e01`–`#e10`), the
  seven sector cards, and the closing CTA.
- The shared data layer (`expertiseData.js`, `industriesData.js`) and the GSAP
  hooks that Prompts 04–06 reuse.

### 04 — About page

**Added**

- Six sections ported from `mockup/about.html`: type-only hero, the dark
  Intersection band, Perspective, Difference, Principles, and the Commitment
  CTA — verbatim copy and the mockup's exact motion.

### 05 — Expertise page

**Added**

- Hero, the ten-area single-open accordion with working `#e01`–`#e10` deep
  links (matching-hash-wins on load, `ScrollTrigger.refresh()` on every toggle),
  and the grey "Start with a conversation" CTA.

### 06 — Who We Serve & Contact pages

**Added**

- `/industries`: hero, the seven sector cards plus the red gradient CTA card,
  and the split CTA section.
- `/contact`: the reply-time badge and headline, the phone/email cards, the
  pull quote, and the grey enquiry panel — from `mockup/contact.html`.

### 07 — Unified lead form & enquiry modal

**Changed**

- `UnifiedLeadForm` rewritten as a 1:1 port of the mockup's `.lead-form` (plain
  inputs + CSS Modules, no MUI). Fields: name\*, email\*, phone, organization,
  "what do you need support with?"\*, message — options come from
  `expertiseData` titles + "Something else". Success renders inline.
- Lead contract: adds the optional `organization` key, makes `email` required
  and `mobile` optional, and sends `state` empty. No other key changed and
  `public/api/leads.php` needed no edit (the store is schemaless).
- `ModalContext`: `openLeadDrawer`/`closeLeadDrawer` → `openLeadModal`/
  `closeLeadModal`; scroll lock moved into the new component.

**Added**

- `LeadModal` — a centered modal (portal, backdrop/✕/Escape close, focus trap +
  restore, reduced-motion aware) replacing the side drawer.
- `getOptionalMobileErrorMessage()` in `src/utils/validators.js`.

**Removed**

- The `/thank-you` route — the form now confirms in place.

### 08 — Admin panel

**Changed**

- Login, topbar, dashboard and the guideline gate read the logo and brand name
  from `siteConfig`; admin `.module.css` files swept onto the Dulcey tokens.
- Lead surfaces reshaped around the Prompt 07 payload: an **Organization**
  column replaces State in Lead Management, Lead Detail and the dashboard
  tables, with a new "Interested In" filter and organization folded into search.
- Status **labels** re-mapped onto the consulting pipeline — notably
  `consultation_booked` → "Proposal Sent" and `procedure_scheduled` →
  "Follow-Up". The persisted `value` keys are unchanged.
- The four Guidelines tabs rewritten for Dulcey.

### 09 — Animation & interaction parity

**Fixed**

- `scheduleRefresh()` coalesces a burst of `ScrollTrigger.refresh()` calls into
  one per frame (a Home commit was running 20 full re-measures).
- Refresh on modal open/close (the scroll lock collapses the document) and once
  on window `load`.
- `.link-more` no longer inherits the legacy global 150ms link transition.
- Remaining motion that ignored `prefers-reduced-motion`.

### 10 — SEO

**Changed**

- `src/config/seo.js` rebuilt around `siteConfig` / `expertiseData` /
  `industriesData` / `navigation`: per-route title, description, canonical,
  robots and derived keywords for the five pages, plus `noindex` admin and 404
  entries.
- `src/utils/seo.js` now emits Organization, WebSite, WebPage, BreadcrumbList
  and an `ItemList` of ten `Service` items (each deep-linked to
  `/expertise#eNN`), keeping the same-id injection contract with the static
  blocks in `public/index.html`.
- `robots.txt` and a five-URL `sitemap.xml`; regenerated favicons, PWA icons and
  the OG image from the Dulcey logo.

**Removed**

- `FAQPage`, `LocalBusiness`, `PostalAddress`, geo coordinates, opening hours
  and `areaServed` — the site has no visible FAQ and no public postal address,
  so emitting them would be fabricated.

### 11 — Legacy purge & cleanup

**Removed**

- The previous site's section components, floating UI (mobile drawer, WhatsApp
  FAB, scroll progress, back-to-top), the retired `/thank-you` page and the
  `LeadFormDrawer`.
- Eight orphaned `src/data/*.js` content modules, `useCountUp`, `DURATION.fast`,
  an unused `SectionLoader` variant, **framer-motion**, and 41 dead CSS aliases.
- The last legacy brand strings — comments included — bringing the repo-wide
  count to zero outside `/mockup` and `/prompts`.

### 12 — Assets, performance & accessibility

**Changed**

- Every Unsplash and icons8 hotlink replaced with a first-party asset:
  `npm run generate:images` emits WebP at 1920w/960w plus a JPEG fallback into
  `public/images/` (heaviest photo 229 KB).
- `logoAt()` requests right-sized Cloudinary logos (`f_auto,q_auto:best` at 2×
  the CSS box) — the colour logo went 282 KB → 7 KB — and the home hero is
  preloaded for LCP.
- SweetAlert2 is loaded on first use, and the whole `/admin` tree moved behind a
  single `lazy()` boundary via `AdminLoginRoute` / `AdminProtectedShell`, so
  neither ships in the public bundle.

**Fixed**

- WCAG 2.1 AA sweep: contrast, heading order and focus management. axe-core
  reports zero violations across all five routes, the open modal and the mobile
  menu; Lighthouse Accessibility 100 on every route.

**Added**

- A "Caching & compression" block in the admin Deployment guide (the `.htaccess`
  itself lands with Prompt 14).

### 13 — Documentation

**Changed**

- Rewrote `README.md`, `CLAUDE.md`, `CHANGELOG.md`, `CUSTOMIZATION_GUIDE.md` and
  `SEO_GUIDE.md` for the Dulcey codebase — routes, data layer, animation
  parameters, the lead-storage contract, the design tokens and the SEO system
  all verified against the code rather than carried over. No source changes.

### 14 — Production readiness & final QA

**Added**

- `public/.htaccess` — the Apache configuration, copied into `build/` by
  `npm run build` so a normal upload installs it. Carries the SPA rewrite with
  an `^api/` exclusion (a blanket fallback would serve `index.html` to
  `/api/leads.php` and lose every enquiry silently), immutable caching for
  `/static/**` and `/images/**`, `no-cache` for `index.html`, `Options -Indexes`
  and a dotfile block that deliberately spares `/.well-known/` so Let's Encrypt
  renewal keeps working. Every rule is commented with the reason it exists.
- A first-launch **go-live checklist** in the admin Deployment guide: rotate the
  admin password and leads key, align or delete `api/config.php`, rebuild,
  upload, confirm `action=health` returns JSON, run a real test lead, verify
  deep-link refresh, force the `https` + `www` canonical host, submit the
  sitemap.

**Changed**

- The Deployment guide no longer tells operators to hand-write `.htaccess`; it
  now documents the shipped file and warns that FTP clients routinely skip
  dotfiles. `README.md` gained the matching pointer.

**Fixed**

- **Cross-tab admin sync never actually converged.** Two bugs stacked on top of
  each other, both surfaced by the Prompt 14 QA pass:
  1. `onLeadsChanged` treated the same-tab event and the BroadcastChannel
     message identically, calling the handler straight away. But `_cache` is
     per-JS-context, so a tab receiving a broadcast just re-read its own stale
     copy and rendered the same thing. The broadcast path now re-syncs from the
     server first, and is deliberately not visibility-gated.
  2. `notifyLeadsChanged()` fired _before_ `callLeadsApi()` sent the write, so
     even a correct listener fetched a server snapshot that predated the change
     — and, the broadcast already consumed, stayed stale until its next poll.
     Notification is now split: `notifyLeadsChanged()` for this tab (the cache
     is already updated optimistically) and `broadcastLeadsChanged()` for
     siblings, fired only once the server write resolves.

  A note or status change made in one tab now appears in another within one
  request, verified with both tabs hidden and never focused so neither the 15 s
  poll nor the focus sync could mask the result. No localStorage copy of leads
  was introduced; the server remains the single source of truth.

- Ordering bug in the first draft of `public/.htaccess`: the `LONG_CACHE`
  tagging rules sat _after_ the "serve real files" rule, which ends in `[L]` and
  stops rewrite processing — so `/static/**` and `/images/**` would never have
  been tagged and the immutable `Cache-Control` header would never have applied.
  Caught by QA before merge; the tagging now runs first.
