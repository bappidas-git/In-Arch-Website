/* ============================================
   SEO Configuration
   --------------------------------------------
   Central configuration for every SEO setting, page title/description and
   schema input.

   IN-ARCH redesign (prompt 04 onwards): the SITE-LEVEL values (site name,
   default title and description, title template, organization, site URL)
   read `studio` (src/data/siteConfig.js) and the client's document
   (`details of in-arch.pdf` §12). Each page's prompt replaced its own
   entry (home: prompt 06, about: prompt 08, expertise: prompt 09,
   interiors: prompt 10, portfolio: prompt 11, the seven case studies:
   prompt 12, contact: prompt 13, notFound: prompt 14), and `pages.admin`
   is admin-bound (prompt 15 only). `/industries` has no
   entry: it forwards to /portfolio before anything renders (prompt 11).

   Everything here is generated from the single sources of truth so the
   metadata can never drift from the visible site:
     - company / contact facts   → src/data/siteConfig.js
     - the seven services        → src/data/services.js
     - the FAQs (/expertise, /interior-design) → src/data/faqs.js
     - the nav labels (used for breadcrumb names) → src/data/navigation.js
     - the case studies (title, summary, cover) → src/data/projects.js

   Two layers consume this file:
     1. runtime  — src/utils/seo.js generators + SEOHead inject JSON-LD by
        element id and rewrite the head on every client-side navigation.
     2. static   — public/index.html carries the home page's title,
        description, canonical, Open Graph / Twitter tags and its five
        JSON-LD blocks (prompt 18), under the same element ids SEOHead
        rewrites, so a crawler that runs no JavaScript sees the home page
        and nothing is ever duplicated.

   Structured data (audited in prompt 18) states only what `studio` and the
   data modules hold and the pages show. The studio is a
   `ProfessionalService` with its name, phone, street, city, region and
   country (a postal code only once `studio` holds one), the area it serves,
   its founder and the seven services it knows about; `sameAs` lists only
   the social profiles `studio.social` holds. Never modelled, because the
   client supplied none of them: geo coordinates, opening-hours
   specifications (only an opening time is known, D-14), price range,
   ratings or reviews, awards, an email address (D-03). FAQPage is emitted
   only where the page shows the same questions and answers (`faq` on
   /expertise, prompt 09, and on /interior-design, prompt 10). A case study
   carries a CreativeWork (`schema-project`, prompt 12) built from what its
   page shows: the title, the summary, the cover photograph and the studio
   as creator.

   The static copy in public/index.html (prompt 18) is the home page's
   output of these generators with the static origin — `studio.siteUrl`, or
   the placeholder https://SITE-URL-NOT-SET.invalid until the domain is
   known (D-05; scripts/set-site-url.js replaces it).
   src/surfaces/__tests__/staticSeo.test.js keeps the two equal.
   ============================================ */

import { siteConfig, studio, studioUrl } from '../data/siteConfig';
import { services, serviceTitles } from '../data/services';
import { faqs } from '../data/faqs';
import { NAV_LINKS } from '../data/navigation';
import { projects } from '../data/projects';
import { image as imageEntry } from '../data/images';

// The studio's domain is not known yet (owner decision D-05), so run-time
// tags use the origin the site is served from: `studioUrl()` returns
// `studio.siteUrl` once it is set. No trailing slash.
const SITE_URL = studioUrl('/').replace(/\/$/, '');

/** Absolute URL for a route path ('/' → siteUrl + '/'). */
const absolute = (path) => `${SITE_URL}${path}`;

/** The nav label for a route — breadcrumb names match the visible nav. */
const navLabel = (path) =>
  (NAV_LINKS.find((link) => link.to === path) || {}).label;

// ---------- IN-ARCH site-level values (prompt 04) ----------

// `details of in-arch.pdf` §12, "Suggested Homepage SEO Title" and "Meta
// Description", verbatim.
const STUDIO_TITLE = `${studio.fullName} | Architects in Patna, Bihar`;
const STUDIO_DESCRIPTION =
  'In-Arch Architects & Interior Designer, led by Ar. Mohammad Hassanuddin, offers architectural design, residential planning, interior design, 3D visualisation and project consultancy in Patna, Bihar.';
const TITLE_TEMPLATE = `%s | ${studio.name}`;

/** A page title through the site template: "Page Not Found | IN-ARCH". */
const titled = (title) => TITLE_TEMPLATE.replace('%s', title);

/** A page title that names the studio after a dash (prompt 18's titles). */
const branded = (title) => `${title} — ${studio.name}`;

/** The default share image (scripts/generate-og.js): size and alt text. */
const OG_IMAGE = { width: 1200, height: 630, alt: studio.fullName };

/** schema.org ids that tie the JSON-LD blocks of a page into one graph. */
const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

/** The principal's name without the "Ar." title, for schema.org `Person`. */
const principalName = studio.principal.name.replace(/^Ar\.\s+/, '');

/** §12 "Suggested SEO Keywords", studio-prefixed. */
const studioKeywords = (...terms) => [studio.fullName, ...terms].join(', ');

/** The studio's social profiles that exist (D-12: none supplied yet). */
const studioSameAs = Object.values(studio.social).filter(Boolean);

// ---------- Case studies (prompt 12) ----------

/** Meta descriptions are kept to this many characters… */
export const DESCRIPTION_MAX = 155;
/** …and, where the text is long enough, to at least this many (prompt 18: 140–160). */
export const DESCRIPTION_MIN = 140;

/**
 * A summary trimmed to `max` characters at a word boundary. Whole
 * sentences are kept when they reach `min` characters (prompt 18; until
 * then, when they filled 60 % of the room); otherwise the text is cut after
 * the last whole word that fits, with an ellipsis (which counts towards
 * `max`). A text that already fits is returned whole, however short.
 */
export const trimDescription = (text = '', max = DESCRIPTION_MAX, min = Math.min(DESCRIPTION_MIN, max)) => {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  let sentences = '';
  clean.split(/(?<=[.!?])\s+/).some((sentence) => {
    const joined = sentences ? `${sentences} ${sentence}` : sentence;
    if (joined.length > max) return true;
    sentences = joined;
    return false;
  });
  if (sentences.length >= min) return sentences;
  const cut = clean.slice(0, max); // room for the ellipsis below
  const words = cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:—–-]+$/, '');
  return `${words}…`;
};

/** The 3:2 cover's JPEG used for link previews: 1080 px, or the largest below it. */
const projectShareSource = (project) => {
  const entry = imageEntry(project.cover.wide);
  if (!entry) return null;
  const jpgs = entry.sources.jpg;
  const pick = jpgs.find((s) => s.w === 1080) || jpgs.filter((s) => s.w <= 1080).pop() || jpgs[0];
  return { entry, pick };
};

/**
 * The project's cover for link previews: the 3:2 cover's 1080-px JPEG (or,
 * when its photograph is not sharp to 1080, its largest JPEG), absolute.
 */
export const projectImageUrl = (project) => {
  const share = projectShareSource(project);
  return share ? `${SITE_URL}${share.pick.src}` : `${SITE_URL}/og-image.png`;
};

/** og:image:width / height / alt for a project's share image (prompt 18). */
const projectImageMeta = (project) => {
  const share = projectShareSource(project);
  if (!share) return OG_IMAGE;
  const { entry, pick } = share;
  return {
    width: pick.w,
    height: Math.round((pick.w * entry.height) / entry.width),
    alt: entry.alt || project.title,
  };
};

/** The SEO entry for one case study at /portfolio/<slug>. */
export const projectPageConfig = (project) => ({
  path: `/portfolio/${project.slug}`,
  breadcrumb: project.title,
  // Home → Portfolio → {title}
  parents: [{ name: navLabel('/portfolio'), path: '/portfolio' }],
  title: `${project.title} — Interior project by ${studio.name}, ${studio.address.city}`,
  description: trimDescription(project.summary),
  image: projectImageUrl(project),
  imageMeta: projectImageMeta(project),
  robots: 'index, follow',
  // The page itself is the CreativeWork's subject (schema-project).
  project,
});

export const seoConfig = {
  // =========================================
  // Site-level Settings
  // =========================================
  siteName: studio.fullName,
  siteUrl: SITE_URL,
  defaultTitle: STUDIO_TITLE,
  titleTemplate: TITLE_TEMPLATE,
  defaultDescription: STUDIO_DESCRIPTION,
  defaultImage: `${SITE_URL}/og-image.png`,
  defaultImageMeta: OG_IMAGE,
  locale: 'en_IN',
  // The document's language (`<html lang>`), and `inLanguage` in JSON-LD.
  language: 'en-IN',
  organizationId: ORGANIZATION_ID,
  websiteId: WEBSITE_ID,

  // =========================================
  // Organization Details — IN-ARCH (prompt 18)
  // --------------------------------------------
  // A `ProfessionalService` (an architecture and interior design practice
  // that people visit) with exactly what `studio` holds: the street, city,
  // region and country of `studio.address` — a postal code only once it is
  // supplied (D-04) — the phone, the area it serves, the principal as
  // founder and the seven services. No email (D-03), no geo, no opening-
  // hours specification (D-14), no price range, rating, review or award.
  // =========================================
  organization: {
    schemaType: 'ProfessionalService',
    id: ORGANIZATION_ID,
    name: studio.fullName,
    legalName: studio.fullName,
    url: `${SITE_URL}/`,
    // The espresso lockup (light backgrounds), absolute for crawlers.
    logo: `${SITE_URL}${studio.logos.lockupOnLight.src}`,
    // The share card: the lockup on the studio's own photograph.
    image: `${SITE_URL}/og-image.png`,
    description: studio.blurb,
    slogan: studio.tagline,
    // schema.org prefers a hyphenated E.164-ish string: +91-72928-31128.
    telephone: studio.phoneDisplay.replace(/\s+/g, '-'),
    address: {
      streetAddress: studio.address.line1,
      addressLocality: studio.address.city,
      addressRegion: studio.address.region,
      addressCountry: studio.address.countryCode,
      // Empty until supplied (D-04); the generator drops an empty value.
      postalCode: studio.address.postalCode,
    },
    areaServed: [studio.address.city, studio.address.region].filter(Boolean).join(', '),
    founder: { name: principalName, jobTitle: studio.principal.title },
    // Empty arrays are dropped by the generator.
    sameAs: studioSameAs,
    knowsAbout: serviceTitles,
  },

  // =========================================
  // Service list (ItemList of Service)
  // --------------------------------------------
  // The seven services (src/data/services.js, PDF §4 A–G, owner decision
  // D-06), so the schema and the visible service list can never disagree.
  // Each item deep-links to its service on /expertise (#e01 … #e07).
  // =========================================
  services: {
    name: 'Services',
    items: services.map((service) => ({
      name: service.title,
      description: service.description,
      url: `${SITE_URL}/expertise#${service.id}`,
    })),
  },

  // =========================================
  // Page-specific SEO Settings
  // --------------------------------------------
  // Titles are prompt 18's table, verbatim (Home: the PDF §12 title).
  // Descriptions are written from each page's own visible copy and kept to
  // 140–160 characters — except Home's, which is the PDF §12 description
  // verbatim, as prompt 18 asks. `path` drives the canonical URL;
  // `breadcrumb` is the nav label.
  // =========================================
  pages: {
    // IN-ARCH Home (prompt 06): PDF §12's homepage title and description,
    // verbatim, and its keyword list without "Best architects in Patna" —
    // a superlative the site does not claim. Prompt 07 (the rest of Home)
    // re-checked it: the description already names every subject the page
    // now shows (the principal, architecture, residential planning,
    // interiors, 3D visualisation, consultancy), so nothing changes.
    home: {
      path: '/',
      title: STUDIO_TITLE,
      description: STUDIO_DESCRIPTION,
      keywords: studioKeywords(
        'Architects in Patna',
        'Architecture firms in Patna',
        'Interior designers in Patna',
        'Residential architects in Patna',
        'Commercial architects in Bihar',
        'House design in Patna',
        'Modern house elevation design',
        'Interior design consultancy in Patna',
        'Architectural 3D visualisation',
        'Modular kitchen design in Patna',
        'Building planning and design in Patna',
      ),
      robots: 'index, follow',
      // The service list is relevant to the home index and /expertise only.
      services: true,
    },
    // IN-ARCH Studio (prompt 08; title and description prompt 18): the PDF
    // §12 "About" title — it already names the studio, so no suffix — a
    // description written from the page's own facts (the practice, its
    // place, its principal), and §12 keywords the page supports. The
    // breadcrumb is the nav label, "Studio".
    about: {
      path: '/about',
      breadcrumb: navLabel('/about'),
      title: 'About In-Arch Architects, Patna',
      description:
        'In-Arch Architects & Interior Designer is an architecture and interior design practice in Patna, Bihar, led by Principal Architect Ar. Mohammad Hassanuddin.',
      keywords: studioKeywords('Architects in Patna', 'Architecture firms in Patna', 'Interior designers in Patna'),
      robots: 'index, follow',
    },
    // IN-ARCH Expertise (prompt 09; title and description prompt 18): the
    // PDF §12 "Architecture" title with " — IN-ARCH", a description naming
    // the services the page shows, keywords from the seven service titles,
    // the seven-service schema and an FAQPage of the eight FAQs the page
    // shows (`faq` lists their ids). Breadcrumb "Expertise".
    expertise: {
      path: '/expertise',
      breadcrumb: navLabel('/expertise'),
      title: branded('Architectural Design Services in Patna'),
      description:
        'Architectural design, residential and commercial planning, interior design, 3D visualisation, renovation and project consultancy from IN-ARCH in Patna, Bihar.',
      keywords: studioKeywords(...serviceTitles),
      robots: 'index, follow',
      services: true,
      faq: faqs.map((faq) => faq.id),
    },
    // IN-ARCH Contact (prompt 13; title and description prompt 18): the
    // title names the studio, so no suffix; a description built from
    // `studio` (the name, the street and city, the phone number) so it
    // cannot drift from the page, §12 keywords the page supports,
    // breadcrumb "Contact". The address the page shows is in the site-wide
    // ProfessionalService (schema-organization).
    contact: {
      path: '/contact',
      breadcrumb: navLabel('/contact'),
      title: 'Contact In-Arch Architects, Patna',
      description: `Contact ${studio.fullName}, ${studio.address.line1}, ${studio.address.city}. Call or WhatsApp ${studio.phoneDisplay}, or send a project enquiry to arrange a consultation.`,
      keywords: studioKeywords('Architects in Patna', 'Architecture firms in Patna', 'Interior designers in Patna'),
      robots: 'index, follow',
    },

    // ---- IN-ARCH pages added by prompt 04 ----
    // Titles from `details of in-arch.pdf` §12 ("Suggested individual page
    // SEO titles"). The interim page and its noindex `pending` entry are
    // gone (prompt 12): every IN-ARCH route now has its own page.
    //
    // IN-ARCH Interior Design (prompt 10; title and description prompt 18):
    // the PDF §12 interiors title with " — IN-ARCH", a description from the
    // page's own scope, three §12 keywords the page supports, breadcrumb
    // "Interior Design", and an FAQPage of the five FAQs the page shows (the
    // same list as `interiorFaqIds`).
    interiors: {
      path: '/interior-design',
      breadcrumb: navLabel('/interior-design'),
      title: branded('Interior Designers in Patna, Bihar'),
      description:
        'Interior design in Patna by In-Arch Architects & Interior Designer: living spaces, modular kitchens, lighting, panelling, furniture and interior drawings.',
      keywords: studioKeywords(
        'Interior designers in Patna',
        'Interior design consultancy in Patna',
        'Modular kitchen design in Patna',
      ),
      robots: 'index, follow',
      faq: ['q3', 'q4', 'q6', 'q7', 'q8'],
    },
    // IN-ARCH Portfolio (prompt 11; title and description prompt 18): the
    // PDF §12 portfolio title with " — IN-ARCH", a description of what the
    // grid shows, §12 keywords the page supports, breadcrumb "Portfolio".
    // The `?category=` filter is not part of the canonical: every filter
    // state canonicalises to /portfolio.
    portfolio: {
      path: '/portfolio',
      breadcrumb: navLabel('/portfolio'),
      title: branded('Architecture & Interior Design Portfolio'),
      description:
        'Selected interior projects by In-Arch Architects & Interior Designer, Patna, Bihar: living spaces, modular kitchens and made-to-measure details.',
      keywords: studioKeywords(
        'Architecture firms in Patna',
        'Interior designers in Patna',
        'Modular kitchen design in Patna',
      ),
      robots: 'index, follow',
    },
    // IN-ARCH case studies (prompt 12): one entry per project at
    // /portfolio/<slug>, keyed by slug — "{title} — Interior project by
    // IN-ARCH, Patna", the summary trimmed to 140–155 characters, the cover
    // as the Open Graph image (with its own size and alt text), the
    // breadcrumb Home → Portfolio → {title} and a CreativeWork. An unknown
    // slug resolves to `notFound` (SEOHead).
    projects: Object.fromEntries(projects.map((project) => [project.slug, projectPageConfig(project)])),

    // ---- Non-indexable routes ----
    admin: {
      path: '/admin',
      // The admin panel's browser-tab title.
      title: `Admin Panel — ${siteConfig.brandName}`,
      description: '',
      robots: 'noindex, nofollow',
      noindex: true,
    },
    // The 404 (prompt 14), also used for an unknown /portfolio/<slug>.
    notFound: {
      path: '/404',
      title: titled('Page Not Found'),
      description: `The page you were looking for does not exist or has moved. Return to ${studio.fullName} for the portfolio, the studio's expertise or to start a project.`,
      robots: 'noindex, nofollow',
      noindex: true,
    },
  },

  // Convenience: absolute-URL helper shared with the runtime generators.
  absolute,
};

export default seoConfig;
