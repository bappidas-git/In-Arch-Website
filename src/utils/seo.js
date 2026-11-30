/* ============================================
   SEO Utility Functions — IN-ARCH
   --------------------------------------------
   The runtime half of the dual-layer SEO system: pure schema generators
   plus the DOM helpers that rewrite the head on client-side navigation.

   Injection is *by element id*, so each generator replaces the matching
   static block in public/index.html rather than duplicating it. The ids
   below MUST match the `<script type="application/ld+json" id="…">`
   blocks in that file:

     schema-organization · schema-website · schema-webpage
     schema-breadcrumb   · schema-services · schema-faq · schema-project

   public/index.html carries static copies of the home page's five
   (organization, website, webpage, breadcrumb, services; prompt 18).
   `schema-faq` has no static copy: it exists only on routes whose page
   shows the questions it lists — /expertise (prompt 09) and
   /interior-design (prompt 10). `schema-project` has none either: it
   exists only on a case study, /portfolio/<slug> (prompt 12).

   The blocks of one page form one graph: the studio, the site, the page
   and its breadcrumb carry `@id`s (…/#organization, …/#website,
   <page>#webpage, <page>#breadcrumb) and refer to each other by them.

   Generators are pure (config in → plain object out) so they can be unit
   tested without a DOM.
   ============================================ */

import { seoConfig, projectImageUrl } from '../config/seo';
import { faqsById } from '../data/faqs';

// The public schema ids this module owns — used to clear them on /admin.
export const PUBLIC_SCHEMA_IDS = [
  'schema-organization',
  'schema-website',
  'schema-webpage',
  'schema-breadcrumb',
  'schema-services',
  'schema-faq',
  'schema-project',
];

// =========================================
// Page SEO — Update document title & meta tags
// =========================================

/**
 * Set or create a meta tag, matched on its identifying attribute so tags
 * are updated in place instead of accumulating duplicates.
 * @param {'name'|'property'} attr - Identifying attribute
 * @param {string} key - Attribute value (e.g. 'description', 'og:title')
 * @param {string} value - The content to set
 */
function setMeta(attr, key, value) {
  if (!value) return;
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

/**
 * Set a meta tag, or remove it when the route has no value for it — so a
 * noindex route never inherits the previous route's URL or keywords.
 * @param {'name'|'property'} attr - Identifying attribute
 * @param {string} key - Attribute value
 * @param {string} [value] - The content to set, or falsy to remove the tag
 */
function setOrRemoveMeta(attr, key, value) {
  if (value) {
    setMeta(attr, key, value);
    return;
  }
  const el = document.querySelector(`meta[${attr}="${key}"]`);
  if (el && el.parentNode) el.parentNode.removeChild(el);
}

/**
 * Set the canonical <link>, creating it once and reusing it thereafter.
 * Passing no URL removes the tag — noindex routes (/admin, 404) must not
 * inherit the previous route's canonical.
 * @param {string} [url] - Absolute canonical URL (no trailing-slash variants)
 */
function setCanonical(url) {
  let canonical = document.querySelector('link[rel="canonical"]');
  if (!url) {
    if (canonical && canonical.parentNode) {
      canonical.parentNode.removeChild(canonical);
    }
    return;
  }
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', url);
}

/**
 * Update title, description, canonical, robots, Open Graph and Twitter
 * tags for the current route. Exactly one of each ends up in the DOM.
 * @param {Object} pageConfig - Resolved page metadata
 * @param {string} [pageConfig.title] - Page title
 * @param {string} [pageConfig.description] - Meta description (~150–160 chars)
 * @param {string} [pageConfig.keywords] - Comma-joined keywords (optional)
 * @param {string} [pageConfig.image] - OG/Twitter image URL
 * @param {string} [pageConfig.url] - Absolute canonical URL for this page
 * @param {string} [pageConfig.robots] - Robots directive
 * @param {string} [pageConfig.type] - OG type (default: 'website')
 */
export function updatePageSEO(pageConfig = {}) {
  const {
    title = seoConfig.defaultTitle,
    description = seoConfig.defaultDescription,
    keywords,
    image = seoConfig.defaultImage,
    imageMeta = seoConfig.defaultImageMeta,
    url,
    robots = 'index, follow',
    type = 'website',
  } = pageConfig;

  document.title = title;

  // Standard meta
  setMeta('name', 'description', description);
  setOrRemoveMeta('name', 'keywords', keywords);
  setMeta('name', 'robots', robots);
  setMeta('name', 'googlebot', robots);

  // Open Graph
  setMeta('property', 'og:type', type);
  setMeta('property', 'og:site_name', seoConfig.siteName);
  setMeta('property', 'og:locale', seoConfig.locale);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:image', image);
  // The image's own size and alt text (a case study shares its cover, not
  // the 1200 × 630 card), so no route inherits another's (prompt 18).
  setOrRemoveMeta('property', 'og:image:width', imageMeta && String(imageMeta.width));
  setOrRemoveMeta('property', 'og:image:height', imageMeta && String(imageMeta.height));
  setOrRemoveMeta('property', 'og:image:alt', imageMeta && imageMeta.alt);

  // Twitter Card
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);
  setMeta('name', 'twitter:image', image);
  setOrRemoveMeta('name', 'twitter:image:alt', imageMeta && imageMeta.alt);

  // URL-bearing tags travel together with the canonical.
  setOrRemoveMeta('property', 'og:url', url);
  setOrRemoveMeta('name', 'twitter:url', url);
  setCanonical(url);
}

// =========================================
// JSON-LD Schema Injection / Removal
// =========================================

/**
 * Inject a JSON-LD schema into <head>. If a script with the given id
 * already exists (i.e. the static fallback), its content is replaced.
 * `JSON.stringify` escapes the payload safely for a JS string, and
 * `textContent` never parses HTML — so no markup can break out.
 * @param {string} id - Script element id (e.g. 'schema-organization')
 * @param {Object} schemaObject - The JSON-LD object to inject
 */
export function injectSchema(id, schemaObject) {
  let script = document.getElementById(id);
  if (!script) {
    script = document.createElement('script');
    script.setAttribute('type', 'application/ld+json');
    script.setAttribute('id', id);
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(schemaObject);
}

/**
 * Remove a JSON-LD schema by its script element id.
 * @param {string} id - The id of the script element to remove
 */
export function removeSchema(id) {
  const script = document.getElementById(id);
  if (script && script.parentNode) {
    script.parentNode.removeChild(script);
  }
}

// =========================================
// Schema Generators (pure)
// =========================================

/** A reference to the studio's node (schema-organization) by its `@id`. */
const organizationRef = () => {
  const org = seoConfig.organization;
  return { '@type': org.schemaType || 'Organization', '@id': org.id, name: org.name };
};

/** The absolute URL of a page entry (Home keeps its slash; nothing else ends in one). */
export const pageUrl = (page = {}) => `${seoConfig.siteUrl}${!page.path || page.path === '/' ? '/' : page.path}`;

/**
 * Generate the studio's schema (a `ProfessionalService`) from seoConfig.
 * Only what `studio` holds (see src/config/seo.js): empty values — a postal
 * code, social profiles — are dropped, never invented.
 * @param {Object} [config] - Override seoConfig.organization
 * @returns {Object} JSON-LD ProfessionalService schema
 */
export function generateOrganizationSchema(config) {
  const org = config || seoConfig.organization;

  const schema = {
    '@context': 'https://schema.org',
    '@type': org.schemaType || 'Organization',
    ...(org.id && { '@id': org.id }),
    name: org.name,
    ...(org.legalName && { legalName: org.legalName }),
    url: org.url,
    logo: org.logo,
    ...(org.image && { image: org.image }),
    description: org.description,
    ...(org.slogan && { slogan: org.slogan }),
    ...(org.telephone && { telephone: org.telephone }),
  };

  if (org.address) {
    const address = Object.fromEntries(Object.entries(org.address).filter(([, value]) => Boolean(value)));
    if (Object.keys(address).length) schema.address = { '@type': 'PostalAddress', ...address };
  }

  if (org.areaServed) schema.areaServed = org.areaServed;

  if (org.founder && org.founder.name) {
    schema.founder = {
      '@type': 'Person',
      name: org.founder.name,
      ...(org.founder.jobTitle && { jobTitle: org.founder.jobTitle }),
    };
  }

  if (org.knowsAbout && org.knowsAbout.length > 0) {
    schema.knowsAbout = org.knowsAbout;
  }

  // Omit an empty sameAs — an empty array is noise for validators.
  if (org.sameAs && org.sameAs.length > 0) {
    schema.sameAs = org.sameAs;
  }

  return schema;
}

/**
 * Generate WebSite schema (site-level identity, emitted on every route).
 * @returns {Object} JSON-LD WebSite schema
 */
export function generateWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': seoConfig.websiteId,
    name: seoConfig.siteName,
    url: `${seoConfig.siteUrl}/`,
    inLanguage: seoConfig.language,
    publisher: organizationRef(),
  };
}

/**
 * Generate WebPage schema for the current route.
 * @param {Object} config - Page configuration
 * @param {string} config.name - Page name/title
 * @param {string} config.description - Page description
 * @param {string} config.url - Absolute page URL
 * @returns {Object} JSON-LD WebPage schema
 */
export function generateWebPageSchema(config = {}) {
  const url = config.url || `${seoConfig.siteUrl}/`;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: config.name || seoConfig.defaultTitle,
    description: config.description || seoConfig.defaultDescription,
    inLanguage: seoConfig.language,
    isPartOf: { '@type': 'WebSite', '@id': seoConfig.websiteId, name: seoConfig.siteName },
    breadcrumb: { '@id': `${url}#breadcrumb` },
  };
}

/**
 * Generate BreadcrumbList schema.
 * @param {Array<{name: string, url: string}>} items - Crumbs, in order
 * @returns {Object} JSON-LD BreadcrumbList schema
 */
export function generateBreadcrumbSchema(items = [], url) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    ...(url && { '@id': `${url}#breadcrumb` }),
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * Build the crumb trail for a page: Home on `/`, Home → page elsewhere, and
 * Home → each of `page.parents` → page when the page sits below another
 * (a case study: Home → Portfolio → {title}).
 * @param {Object} page - A seoConfig.pages entry
 * @param {Array<{name: string, path: string}>} [page.parents] - Crumbs between Home and the page
 * @returns {Array<{name: string, url: string}>} Breadcrumb items
 */
export function breadcrumbItemsFor(page = {}) {
  const home = { name: 'Home', url: `${seoConfig.siteUrl}/` };
  if (!page.path || page.path === '/') return [home];
  const parents = (Array.isArray(page.parents) ? page.parents : [])
    .filter((crumb) => crumb && crumb.name && crumb.path && crumb.path !== '/')
    .map((crumb) => ({ name: crumb.name, url: `${seoConfig.siteUrl}${crumb.path}` }));
  return [
    home,
    ...parents,
    {
      name: page.breadcrumb || page.title,
      url: `${seoConfig.siteUrl}${page.path}`,
    },
  ];
}

/**
 * Generate the ItemList of Service entries from the expertise data layer.
 * @param {Object} [config] - Override seoConfig.services
 * @returns {Object} JSON-LD ItemList schema
 */
export function generateServiceSchema(config) {
  const services = config || seoConfig.services;

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: services.name,
    itemListElement: services.items.map((service, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Service',
        name: service.name,
        description: service.description,
        serviceType: service.name,
        ...(service.url && { url: service.url }),
        provider: organizationRef(),
        ...(seoConfig.organization.areaServed && { areaServed: seoConfig.organization.areaServed }),
      },
    })),
  };
}

/**
 * Generate FAQPage schema from question / answer pairs. Only for a page
 * that shows exactly these questions and answers: the schema mirrors
 * visible content (Google's FAQ structured-data guidelines).
 * @param {Array<{question: string, answer: string}>} [items] - The FAQs, in order
 * @returns {Object} JSON-LD FAQPage schema
 */
export function generateFaqSchema(items = []) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

/**
 * Generate the CreativeWork for one case study, from what its page shows:
 * the project's title, its summary, its cover photograph (absolute) and
 * the studio as creator. Nothing else (no date, place, client or area)
 * is claimed.
 * @param {Object} project - An entry of src/data/projects.js
 * @returns {Object} JSON-LD CreativeWork schema
 */
export function generateProjectSchema(project) {
  const url = pageUrl({ path: `/portfolio/${project.slug}` });
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    '@id': `${url}#project`,
    url,
    name: project.title,
    description: project.summary,
    image: projectImageUrl(project),
    creator: organizationRef(),
    mainEntityOfPage: { '@id': `${url}#webpage` },
  };
}

// =========================================
// Route-level orchestration
// =========================================

/**
 * Inject every schema a public route needs, and clear the ones it does not
 * (so a stale ItemList or FAQPage never lingers after navigating away from
 * /expertise).
 * @param {Object} page - A seoConfig.pages entry
 */
export function injectPageSchemas(page = {}) {
  const url = pageUrl(page);

  injectSchema('schema-organization', generateOrganizationSchema());
  injectSchema('schema-website', generateWebSiteSchema());
  injectSchema(
    'schema-webpage',
    generateWebPageSchema({
      name: page.title,
      description: page.description,
      url,
    }),
  );
  injectSchema('schema-breadcrumb', generateBreadcrumbSchema(breadcrumbItemsFor(page), url));

  if (page.services) {
    injectSchema('schema-services', generateServiceSchema());
  } else {
    removeSchema('schema-services');
  }

  // `faq` is an array of FAQ ids (src/data/faqs.js) the page shows.
  const faqItems = Array.isArray(page.faq) ? faqsById(page.faq) : [];
  if (faqItems.length) {
    injectSchema('schema-faq', generateFaqSchema(faqItems));
  } else {
    removeSchema('schema-faq');
  }

  // `project` is the case study's project (src/data/projects.js).
  if (page.project) {
    injectSchema('schema-project', generateProjectSchema(page.project));
  } else {
    removeSchema('schema-project');
  }
}

/**
 * Strip every public schema — used on noindex routes (/admin/*) so the
 * admin panel carries no marketing structured data.
 */
export function removePublicSchemas() {
  PUBLIC_SCHEMA_IDS.forEach(removeSchema);
}
