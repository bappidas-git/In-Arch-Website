/* ============================================
   SEO Configuration
   --------------------------------------------
   Central configuration for every SEO setting, page title/description and
   schema input.

   IN-ARCH redesign (prompt 04 onwards): the SITE-LEVEL values (site name,
   default title and description, title template, organization, site URL)
   read `studio` (src/data/siteConfig.js) and the client's document
   (`details of in-arch.pdf` §12). The entry of the one page that is still
   an old Dulcey page (notFound) is left exactly as it was until prompt 14
   replaces it (each other page's prompt replaced its own: home: prompt 06,
   about: prompt 08, expertise: prompt 09, interiors: prompt 10, portfolio:
   prompt 11, the seven case studies: prompt 12, contact: prompt 13), and
   `pages.admin` is admin-bound (prompt 15 only). `/industries` has no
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
        description and Open Graph / Twitter text. Its static JSON-LD
        blocks, canonical and og:url / twitter:url were removed in prompt 04
        (they named the previous domain); SEOHead creates all of them at run
        time, and prompt 18 restores a static copy once the domain is known.

   Deliberately NOT modelled (no fabricated facts — Google structured-data
   guidelines): LocalBusiness, PostalAddress, geo coordinates, opening
   hours and aggregate ratings. FAQPage is emitted only where the page shows
   the same questions and answers (`faq` on /expertise, prompt 09, and on
   /interior-design, prompt 10). A case study carries a CreativeWork
   (`schema-project`, prompt 12) built from what its page shows: the
   title, the summary, the cover photograph and the studio as creator.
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

/** A page title through the site template: "Portfolio | IN-ARCH". */
const titled = (title) => TITLE_TEMPLATE.replace('%s', title);

/** §12 "Suggested SEO Keywords", studio-prefixed. */
const studioKeywords = (...terms) => [studio.fullName, ...terms].join(', ');

/** The studio's social profiles that exist (D-12: none supplied yet). */
const studioSameAs = Object.values(studio.social).filter(Boolean);

// ---------- Case studies (prompt 12) ----------

/** Meta descriptions are kept to this many characters. */
export const DESCRIPTION_MAX = 155;

/**
 * A summary trimmed to `max` characters at a word boundary. Whole
 * sentences are kept when they fill most of the room (at least 60 %);
 * otherwise the text is cut after the last whole word that fits, with an
 * ellipsis (which counts towards `max`).
 */
export const trimDescription = (text = '', max = DESCRIPTION_MAX) => {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  let sentences = '';
  clean.split(/(?<=[.!?])\s+/).some((sentence) => {
    const joined = sentences ? `${sentences} ${sentence}` : sentence;
    if (joined.length > max) return true;
    sentences = joined;
    return false;
  });
  if (sentences.length >= max * 0.6) return sentences;
  const cut = clean.slice(0, max); // room for the ellipsis below
  const words = cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:—–-]+$/, '');
  return `${words}…`;
};

/**
 * The project's cover for link previews: the 3:2 cover's 1080-px JPEG (or,
 * when its photograph is not sharp to 1080, its largest JPEG), absolute.
 */
export const projectImageUrl = (project) => {
  const entry = imageEntry(project.cover.wide);
  if (!entry) return `${SITE_URL}/og-image.png`;
  const jpgs = entry.sources.jpg;
  const pick = jpgs.find((s) => s.w === 1080) || jpgs.filter((s) => s.w <= 1080).pop() || jpgs[0];
  return `${SITE_URL}${pick.src}`;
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
  locale: 'en_IN',
  language: 'en',

  // =========================================
  // Organization Details — IN-ARCH
  // --------------------------------------------
  // A plain `Organization` for now: the postal address is incomplete (no
  // building or PIN code, D-04), no email is published (D-03) and no hours
  // beyond "from 10:00 AM" are known (D-14), so nothing is claimed that the
  // client has not supplied. Prompt 18 owns the structured-data audit.
  // =========================================
  organization: {
    schemaType: 'Organization',
    name: studio.fullName,
    legalName: studio.fullName,
    url: SITE_URL,
    // The espresso lockup (light backgrounds), absolute for crawlers.
    logo: `${SITE_URL}${studio.logos.lockupOnLight.src}`,
    description: studio.blurb,
    slogan: studio.tagline,
    contactPoint: {
      // schema.org prefers a hyphenated E.164-ish string.
      telephone: studio.phoneDisplay.replace(/\s+/g, '-'),
      contactType: 'customer service',
      // Empty until supplied (D-03); the generator drops an empty email.
      email: studio.email,
    },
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
  // Titles are the mockup <title> values verbatim. Descriptions are written
  // from each page's own visible copy and kept to ~150–160 characters.
  // `path` drives the canonical URL; `breadcrumb` is the nav label.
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
    // IN-ARCH Studio (prompt 08): the PDF §12 "About" title through the
    // site template, a description written from the page's own facts (the
    // practice, its place, its principal and his registration), and §12
    // keywords the page supports. The breadcrumb is the nav label, "Studio".
    about: {
      path: '/about',
      breadcrumb: navLabel('/about'),
      title: titled('About In-Arch Architects, Patna'),
      description:
        'In-Arch Architects & Interior Designer is an architecture and interior design practice in Patna, Bihar, led by Principal Architect Ar. Mohammad Hassanuddin, a registered architect with the Council of Architecture, India.',
      keywords: studioKeywords('Architects in Patna', 'Architecture firms in Patna', 'Interior designers in Patna'),
      robots: 'index, follow',
    },
    // IN-ARCH Expertise (prompt 09): the PDF §12 "Architecture" title through
    // the site template, the prompt's description, keywords from the seven
    // service titles, the seven-service schema and an FAQPage of the eight
    // FAQs the page shows (`faq` lists their ids). Breadcrumb "Expertise".
    expertise: {
      path: '/expertise',
      breadcrumb: navLabel('/expertise'),
      title: titled('Architectural Design Services in Patna'),
      description:
        'Architectural design, residential and commercial planning, interior design, 3D visualisation, renovation and project consultancy from In-Arch Architects & Interior Designer, Patna.',
      keywords: studioKeywords(...serviceTitles),
      robots: 'index, follow',
      services: true,
      faq: faqs.map((faq) => faq.id),
    },
    // IN-ARCH Contact (prompt 13): the prompt's title through the site
    // template (as About's), a description built from `studio` (the name,
    // the street and city, the phone number) so it cannot drift from the
    // page, §12 keywords the page supports, breadcrumb "Contact". No
    // LocalBusiness or PostalAddress schema: the building and PIN code are
    // not supplied (D-04).
    contact: {
      path: '/contact',
      breadcrumb: navLabel('/contact'),
      title: titled('Contact In-Arch Architects, Patna'),
      description: `Contact ${studio.fullName}, ${studio.address.line1}, ${studio.address.city}. Call or WhatsApp ${studio.phoneDisplay}, or send a project enquiry to arrange an initial consultation.`,
      keywords: studioKeywords('Architects in Patna', 'Architecture firms in Patna', 'Interior designers in Patna'),
      robots: 'index, follow',
    },

    // ---- IN-ARCH pages added by prompt 04 ----
    // Titles from `details of in-arch.pdf` §12 ("Suggested individual page
    // SEO titles"). The interim page and its noindex `pending` entry are
    // gone (prompt 12): every IN-ARCH route now has its own page.
    //
    // IN-ARCH Interior Design (prompt 10): the PDF §12 interiors title through
    // the site template, the prompt's description, three §12 keywords the
    // page supports, breadcrumb "Interior Design", and an FAQPage of the five
    // FAQs the page shows (the same list as `interiorFaqIds`).
    interiors: {
      path: '/interior-design',
      breadcrumb: navLabel('/interior-design'),
      title: titled('Interior Designers in Patna, Bihar'),
      description:
        'Residential and commercial interior design in Patna by In-Arch Architects & Interior Designer: living spaces, modular kitchens, lighting, panelling, furniture and detailed interior drawings.',
      keywords: studioKeywords(
        'Interior designers in Patna',
        'Interior design consultancy in Patna',
        'Modular kitchen design in Patna',
      ),
      robots: 'index, follow',
      faq: ['q3', 'q4', 'q6', 'q7', 'q8'],
    },
    // IN-ARCH Portfolio (prompt 11): the PDF §12 portfolio title through the
    // site template, the prompt's description, §12 keywords the page
    // supports, breadcrumb "Portfolio". The `?category=` filter is not part
    // of the canonical: every filter state canonicalises to /portfolio.
    portfolio: {
      path: '/portfolio',
      breadcrumb: navLabel('/portfolio'),
      title: titled('Architecture & Interior Design Portfolio'),
      description:
        'Selected interior projects by In-Arch Architects & Interior Designer, Patna: living spaces, modular kitchens and made-to-measure details.',
      keywords: studioKeywords(
        'Architecture firms in Patna',
        'Interior designers in Patna',
        'Modular kitchen design in Patna',
      ),
      robots: 'index, follow',
    },
    // IN-ARCH case studies (prompt 12): one entry per project at
    // /portfolio/<slug>, keyed by slug — "{title} — Interior project by
    // IN-ARCH, Patna", the summary trimmed to 155 characters, the cover as
    // the Open Graph image, the breadcrumb Home → Portfolio → {title} and a
    // CreativeWork. An unknown slug resolves to `notFound` (SEOHead).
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
    notFound: {
      path: '/404',
      title: `Page Not Found — ${siteConfig.brandName}`,
      description:
        'The page you are looking for does not exist. Return to Dulcey Lead Services to explore our expertise, the sectors we serve, or start a conversation.',
      robots: 'noindex, nofollow',
      noindex: true,
    },
  },

  // Convenience: absolute-URL helper shared with the runtime generators.
  absolute,
};

export default seoConfig;
