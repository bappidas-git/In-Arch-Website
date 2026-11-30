# 04 — Production readiness

**Verdict: ready for production from the code's side — deploy once the owner closes the go-live items in §2 (above all: the domain and rotating the committed credentials).** Every automated and visual check run in this audit passes on the final build; the one data-loss defect found (the lead store under parallel requests) is fixed and proven fixed; the admin is pixel-identical to its approved state. What cannot be verified from here — Apache on the live host, Firefox / Safari and real devices — is listed with how to check it.

## 1. Assessment by area

| Area | Status | Basis (details in `03_TESTING_REPORT.md`) |
|---|---|---|
| **Visual consistency** | ✅ Ready | Every route reviewed by eye at ten widths, before and after. Five weak editorial photographs replaced with licensed ones that match the palette; the masthead now aligns with the page column on wide screens; 320-px refinements. The studio's work is shown only in the client's own photographs (enforced by a test). |
| **Responsive design** | ✅ Ready | 180 / 180 clean runs: 15 routes × 320–2560 px + reduced motion — no overflow, off-screen element, small text or small / crowded target. Hero and Studio band now fill 2560 screens. Case-study covers stay at their 1920 source limit on 2560 screens (needs sharper client originals). |
| **Functionality** | ✅ Ready | Public walk 134 / 134; lead flow 37 / 37 at phone and desktop (success, validation, duplicate, failure + retry, admin pickup); admin walk 62 / 62. |
| **Data handling** | ✅ Ready (was ❌) | The lead store lost most writes under parallel requests (2–4 of 20 simultaneous enquiries kept); now 30 / 30 checks over 5 rounds on an 8-worker server, atomic saves, corrupted stores never overwritten. Same API contract (API check 14 / 14). |
| **Performance** | ⚠️ Good, two budgets missed (unchanged) | On a throttled phone (Fast 4G, 4× CPU): LCP 1.5–2.1 s and CLS 0 on every route, within budget; first-screen photographs about half their former weight (Home 100.5 → 52.5 KB). Total Blocking Time (238–686 ms vs a 200 ms budget) and the main bundle (167.8 KB gzip vs 120 KB) were over budget before this audit and still are — structural (GSAP and split headlines at mount, the image manifest in the main bundle); see `03_TESTING_REPORT.md` §5. Not a launch blocker. |
| **SEO** | ⚠️ Ready once the domain is set | Unique titles / descriptions, one `h1` per page, alt text everywhere, JSON-LD, static fallback, sitemap and robots consistent. **Blocked by the domain** (placeholder `SITE-URL-NOT-SET.invalid` in canonical / OG / sitemap / robots). Optional: shorter case-study titles and Home description (client wording; truncated in results). |
| **Accessibility** | ✅ Ready (WCAG 2.2 AA, automated + manual) | axe clean at every width; keyboard focus walk 55 / 55; text spacing 40 / 40; text over photographs ≥ AA on the lightest pixel at every width; reduced motion honoured. A screen-reader pass (VoiceOver / NVDA) is recommended. |
| **Security** | ⚠️ Ready after credential rotation | Fixed: CSV formula injection in the admin export, React Router advisories (nothing vulnerable ships to browsers now), security headers, a body-size limit on the public endpoint. **Open (owner):** `.env` is committed with the admin password and API key — rotate before going live; add a host-level rate limit if spam appears; consider CSP and HSTS once HTTPS is confirmed. CRA's 71 build-toolchain advisories never reach the browser. |
| **Code quality** | ✅ Good | Application code: 0 lint problems; 535 unit tests pass; changes documented in place; two new QA scripts. Test files carry 454 lint style findings (no runtime effect). |
| **Browser compatibility** | ⚠️ Chromium verified; others reviewed statically | Chrome / Edge engine tested live. Firefox / Safari: static review fixed two real fallback bugs (A-07, A-08); a live pass on Safari (iPhone) and Firefox is recommended before launch. |
| **Production build** | ✅ Passes | `npm run build`: compiled successfully, no warnings. Main JS 167.8 KB gzip as served, CSS 13.8 KB, route chunks 3–19 KB. |
| **Admin** | ✅ Unchanged | 34 / 34 screens pixel- and style-identical to the baseline; only the CSV export's content changed (formula cells neutralised). |

## 2. Go-live checklist (owner actions)

In order of importance. Commands run from the repository root; after any change in `src/` or `public/`: `npm test -- --watchAll=false` and `npm run build`, then upload `build/` (dotfiles included).

1. **Set the domain.** `npm run set-site-url -- https://<domain>` — writes the canonical, Open Graph and JSON-LD URLs, `sitemap.xml` and `robots.txt`. Then Search Console and the sitemap (`SEO_GUIDE.md` §6).
2. **Rotate the committed credentials.** New `REACT_APP_ADMIN_USERNAME`, `REACT_APP_ADMIN_PASSWORD`, `REACT_APP_LEADS_ADMIN_KEY` in the build environment, the same key in `public/api/config.php` on the server, rebuild, and check `/api/leads.php?action=health` (`CUSTOMIZATION_GUIDE.md` §8).
3. **On the live Apache host:** `.htaccess` uploaded; a deep URL (e.g. `/portfolio/prayer-units`) loads directly and on refresh; `/api/leads.php?action=health` answers JSON; `/api/data/leads.json` answers 403; the response headers include `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`; `/images/**` cached immutable; gzip on text. Submit one real enquiry and find it in the admin.
4. **Supply the missing facts:** email (D-03), full postal address with PIN (D-04), opening days and closing time (D-14) — each appears by itself once set in `src/data/siteConfig.js`.
5. **Test on real devices:** Safari on an iPhone, Chrome on Android (the lead sheet with the on-screen keyboard, the dock, the lightbox), Firefox on desktop; a VoiceOver or NVDA pass of Home and the lead sheet.
6. **Optional:** HSTS once HTTPS is confirmed; a tested Content-Security-Policy; a host-level rate limit on `/api/leads.php` if spam appears; sharper originals of the client's photographs (for 2560-px case-study covers); the client's own architecture photographs, which could also take over the editorial placements now held by licensed photographs.

## 3. What changed in this audit (summary)

- **Fixed — P0:** lead store data loss under parallel requests.
- **Fixed — P1:** the Home hero photograph; React Router security advisories; CSV formula injection in the admin export.
- **Fixed — P2:** four more editorial photographs; masthead alignment on wide screens; `svh` fallbacks (lead sheet, lightbox, display type); the dock on Safari 15.4–16.1; security headers; API body limit and Apache 2.4-safe store protection; Studio band on 2560; share image.
- **Fixed — P3:** 320-px dock label; line-leading separators; stale brand comments; AVIF caching fallback.
- **Not changed, deliberately:** client photographs in every works area; the principal's typographic plate; business facts and client wording; the admin's screens; CRA itself.

Full detail: [`01_WEBSITE_AUDIT.md`](01_WEBSITE_AUDIT.md) · [`02_FIXES_IMPLEMENTED.md`](02_FIXES_IMPLEMENTED.md) · [`03_TESTING_REPORT.md`](03_TESTING_REPORT.md) · [`screenshots/`](screenshots/).
