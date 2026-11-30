# SEO guide — IN-ARCH

How the site describes itself to search engines and link previews, what each page says, and what to do after launch. The domain is not known yet (owner decision D-05): until `npm run set-site-url -- https://<domain>` is run, run-time tags use the origin the site is served from and the static files carry the placeholder `https://SITE-URL-NOT-SET.invalid`. That is the first go-live step.

## 1. Two layers

Both layers describe the same page; the run-time layer replaces the static one in place, by element id, so nothing is ever duplicated.

```
src/data/siteConfig.js (studio) ─┐
src/data/services.js ────────────┤
src/data/faqs.js, interiors.js ──┼──► src/config/seo.js ──► src/utils/seo.js ──► SEOHead
src/data/projects.js ────────────┤     (every page's        (schema             (rewrites <head>
src/data/navigation.js ──────────┘      title, description,  generators,          on every route
                                        schema inputs)       DOM writers)         change)
                                              │
                                              └──► public/index.html
                                                   (the home page's tags and five
                                                    JSON-LD blocks: the static
                                                    fallback for crawlers and
                                                    scrapers that run no JavaScript)
```

| Layer | File | Role |
|---|---|---|
| Config | `src/config/seo.js` | Site name, title template, every page's title, description, keywords, canonical path, robots, breadcrumb name and schema list; built from the data modules, so metadata cannot drift from the page |
| Generators | `src/utils/seo.js` | Pure functions from config to schema objects, plus `injectSchema` / `removeSchema` / `updatePageSEO` |
| Run time | `src/components/common/SEO/SEOHead.jsx` | Resolves the path to a page entry (`ROUTE_MAP`, plus `/portfolio/<slug>` for each project; anything else is the 404) and rewrites title, description, keywords, robots, canonical, Open Graph, Twitter and the JSON-LD blocks by id |
| Static | `public/index.html` | The home page's title, description, keywords, robots, canonical, Open Graph and Twitter tags and its five JSON-LD blocks, with the placeholder origin |

**Edit the data, not the schemas.** A changed fact, service, FAQ or project changes every page's metadata at the next build. When a change affects the **home page**, the static copy in `public/index.html` must be updated to match: `src/surfaces/__tests__/staticSeo.test.js` compares every static tag and block with the run-time output for `/` (origin swapped) and prints the difference when they disagree.

## 2. Per-page table

| Route | Title | Robots | Schema blocks |
|---|---|---|---|
| `/` | In-Arch Architects & Interior Designer \| Architects in Patna, Bihar | index, follow | organization, website, webpage, breadcrumb, services |
| `/about` | About In-Arch Architects, Patna | index, follow | organization, website, webpage, breadcrumb |
| `/expertise` | Architectural Design Services in Patna — IN-ARCH | index, follow | organization, website, webpage, breadcrumb, services, faq (all eight) |
| `/interior-design` | Interior Designers in Patna, Bihar — IN-ARCH | index, follow | organization, website, webpage, breadcrumb, faq (its five) |
| `/portfolio` (and every `?category=`) | Architecture & Interior Design Portfolio — IN-ARCH | index, follow | organization, website, webpage, breadcrumb |
| `/portfolio/<slug>` (seven) | {project title} — Interior project by IN-ARCH, Patna | index, follow | organization, website, webpage, breadcrumb (three levels), project |
| `/contact` | Contact In-Arch Architects, Patna | index, follow | organization, website, webpage, breadcrumb |
| 404, unknown project | Page Not Found \| IN-ARCH | noindex, nofollow | none; no canonical |
| `/admin/*` | Admin Panel — IN-ARCH | noindex, nofollow | none; no canonical |

- Home's title and 198-character description are the client document's (§12); every other description is 144–158 characters, written from the page's own copy. A case study's description is its summary, cut to at most 155 characters.
- The canonical is the page's own path on the site's origin, without query or hash: every filtered portfolio URL canonicalises to `/portfolio`. `og:url` and `twitter:url` equal it.
- The share image is `og-image.png` (1200 × 630, the ivory lockup over the Home hero's licensed timber-stair photograph since the audit of 30 November 2026 — it was a client photograph whose white panel sat behind the lockup) on every page except the case studies, which share their own 1080 × 720 cover (the client's photograph) with its alt text.
- `/industries` has no entry: it forwards to `/portfolio` before anything renders.
- `<html lang="en-IN">`.

## 3. Structured data

One JSON-LD graph per page, the blocks joined by `@id`:

| Block (element id) | Type | Holds |
|---|---|---|
| `schema-organization` | `ProfessionalService` (`…/#organization`) | name, legal name, url, logo, image, description (the footer line), slogan (the tagline), `telephone`, a `PostalAddress` (Boring Road, Patna, Bihar, IN — a postal code only once `studio.address.postalCode` holds one), `areaServed` "Patna, Bihar", `founder` (a `Person`: Mohammad Hassanuddin, Principal Architect), `knowsAbout` (the seven services), `sameAs` (only the profiles `studio.social` holds — none today) |
| `schema-website` | `WebSite` (`…/#website`) | name, url, publisher |
| `schema-webpage` | `WebPage` (`<page>#webpage`) | name, description, part of the website, its breadcrumb |
| `schema-breadcrumb` | `BreadcrumbList` | Home → page (→ project) |
| `schema-services` | `ItemList` of `Service` | the seven services, each linking to its `/expertise#eNN` anchor, provided by the organisation |
| `schema-faq` | `FAQPage` | exactly the questions the page shows |
| `schema-project` | `CreativeWork` (`<page>#project`) | the case study's title, summary and cover, `creator` the organisation, `mainEntityOfPage` the page |

**Deliberately not emitted:** `aggregateRating` and `review` (ratings are never hard-coded — the client's document itself advises against it), `openingHoursSpecification` (only "from 10:00 AM" is known), `geo` (no confirmed coordinates), `priceRange`, any award, an email address (none supplied) and a founding date (not supplied). `src/surfaces/__tests__/staticSeo.test.js` asserts their absence. When the client supplies a postal code, social profiles or a Google Business Profile, they enter the schema by themselves through `studio`.

## 4. Sitemap and robots

- `public/sitemap.xml` lists exactly the indexable URLs: every route of the `<Route>` table in `src/App.jsx` that resolves to an indexable entry, with `/portfolio/:slug` expanded to every project in `src/data/projects.js` — 13 URLs today. `/industries`, `/admin`, `/api`, the development-only Lab and the 404 are never listed. `src/surfaces/__tests__/sitemap.test.js` derives that list and fails if the file drifts from it, so a new page or project needs its `<loc>` added (and its `<lastmod>`).
- `public/robots.txt` allows everything except `/admin` and names the sitemap.
- Both carry the placeholder origin until `set-site-url.js` replaces it (with `index.html` and `studio.siteUrl`, in one step; `setSiteUrl.test.js` checks the four agree).

## 5. Performance as SEO

The budgets and the measuring script are in `scripts/qa/perf-check.js` (a throttled 390 × 844 phone on "Fast 4G" with 4× CPU). Every page's Largest Contentful Paint is under 2.5 s there, and layout shift under 0.1; the misses (Total Blocking Time, the main bundle, a third preloaded font on two route groups) are listed in `prompts/FINAL_REPORT.md`. Route-guarded preloads in `public/index.html` fetch each page's first photograph and the fonts it needs before the JavaScript runs. Photographs are AVIF / WebP / JPEG with explicit sizes; fonts are self-hosted; the public site makes no third-party request until a visitor presses "Show map" on Contact.

## 6. Post-launch checklist

1. Before deploying: `npm run set-site-url -- https://<domain>`, then `npm test -- --watchAll=false` and `npm run build`. View the source of the live `/` and confirm the canonical, `og:url` and JSON-LD show the domain.
2. Google Search Console: verify the domain property; submit `https://<domain>/sitemap.xml`; request indexing for `/`, `/expertise`, `/interior-design`, `/portfolio` and `/contact`.
3. Google's Rich Results Test on `/` (organisation), `/expertise` (FAQ and services), `/interior-design` (FAQ) and one case study (project, three-level breadcrumb); fix anything it reports in `src/config/seo.js` or the data, not in the generated output.
4. Share `/` and one case study in WhatsApp and on LinkedIn: the preview shows the title, description and image (the case study its cover).
5. Bing Webmaster Tools: import from Search Console.
6. Google Business Profile: make sure its website link, phone and address match `studio`; once its URL is in `studio.social.googleBusiness`, "Read our reviews on Google" appears on the site.
7. After a week, check Search Console's Pages report: 13 indexed URLs; `/admin` and the 404 excluded by `noindex`.
