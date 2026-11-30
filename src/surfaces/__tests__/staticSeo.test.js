/* ============================================
   The static SEO fallback in public/index.html (prompt 18)
   --------------------------------------------
   A crawler that runs no JavaScript sees index.html as served. For `/` it
   must say exactly what SEOHead writes at run time: the title, the
   description, the canonical, the Open Graph and Twitter tags and the five
   JSON-LD blocks — under the same element ids, so SEOHead rewrites them in
   place and nothing is ever duplicated. The static origin is
   studio.siteUrl, or the D-05 placeholder until the domain is known; the
   run-time origin in this test is jsdom's (http://localhost).
   ============================================ */

import fs from 'fs';
import path from 'path';
import { studio } from '../../data/siteConfig';
import { seoConfig } from '../../config/seo';
import { updatePageSEO, injectPageSchemas, PUBLIC_SCHEMA_IDS } from '../../utils/seo';
import { resolvePage } from '../../components/common/SEO/SEOHead';

const HTML = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'public', 'index.html'), 'utf8');
const PLACEHOLDER = 'https://SITE-URL-NOT-SET.invalid';
const STATIC_ORIGIN = (studio.siteUrl || PLACEHOLDER).replace(/\/+$/, '');
const RUNTIME_ORIGIN = seoConfig.siteUrl;
const HOME_SCHEMAS = ['schema-organization', 'schema-website', 'schema-webpage', 'schema-breadcrumb', 'schema-services'];

/** The run-time value with the static origin (identical once siteUrl is set). */
const asStatic = (value) => JSON.parse(JSON.stringify(value).split(RUNTIME_ORIGIN).join(STATIC_ORIGIN));

const parsed = new DOMParser().parseFromString(HTML.replace(/%PUBLIC_URL%/g, ''), 'text/html');
const staticHead = parsed.head;
const meta = (attr, key) => {
  const el = staticHead.querySelector(`meta[${attr}="${key}"]`);
  return el ? el.getAttribute('content') : null;
};

/** What SEOHead writes for `/` into an empty head. */
const runtimeHome = () => {
  document.head.innerHTML = '';
  const page = resolvePage('/');
  updatePageSEO({
    title: page.title,
    description: page.description,
    keywords: page.keywords,
    robots: page.robots,
    image: page.image,
    imageMeta: page.imageMeta,
    url: `${seoConfig.siteUrl}/`,
  });
  injectPageSchemas(page);
  return document.head;
};

describe('public/index.html — static fallback for `/`', () => {
  test('the document language is en-IN', () => {
    expect(parsed.documentElement.getAttribute('lang')).toBe('en-IN');
    expect(seoConfig.language).toBe('en-IN');
  });

  test('title, description, keywords, robots, canonical, Open Graph and Twitter equal the run-time values', () => {
    const head = runtimeHome();
    const rt = (attr, key) => {
      const el = head.querySelector(`meta[${attr}="${key}"]`);
      return el ? asStatic(el.getAttribute('content')) : null;
    };
    expect(staticHead.querySelector('title').textContent).toBe(document.title);
    expect(staticHead.querySelectorAll('title')).toHaveLength(1);
    [
      ['name', 'description'],
      ['name', 'keywords'],
      ['name', 'robots'],
      ['name', 'googlebot'],
      ['property', 'og:type'],
      ['property', 'og:site_name'],
      ['property', 'og:locale'],
      ['property', 'og:title'],
      ['property', 'og:description'],
      ['property', 'og:image'],
      ['property', 'og:image:width'],
      ['property', 'og:image:height'],
      ['property', 'og:image:alt'],
      ['property', 'og:url'],
      ['name', 'twitter:card'],
      ['name', 'twitter:title'],
      ['name', 'twitter:description'],
      ['name', 'twitter:image'],
      ['name', 'twitter:image:alt'],
      ['name', 'twitter:url'],
    ].forEach(([attr, key]) => {
      expect([key, meta(attr, key)]).toEqual([key, rt(attr, key)]);
      expect(staticHead.querySelectorAll(`meta[${attr}="${key}"]`)).toHaveLength(1);
    });
    const canonical = staticHead.querySelectorAll('link[rel="canonical"]');
    expect(canonical).toHaveLength(1);
    expect(canonical[0].getAttribute('href')).toBe(`${STATIC_ORIGIN}/`);
    expect(meta('property', 'og:url')).toBe(`${STATIC_ORIGIN}/`);
    expect(meta('property', 'og:image')).toBe(`${STATIC_ORIGIN}/og-image.png`);
  });

  test('the five home JSON-LD blocks equal the generators’ output, under the ids SEOHead rewrites', () => {
    const head = runtimeHome();
    const blocks = Array.from(staticHead.querySelectorAll('script[type="application/ld+json"]'));
    expect(blocks.map((b) => b.id)).toEqual(HOME_SCHEMAS);
    blocks.forEach((block) => {
      expect(PUBLIC_SCHEMA_IDS).toContain(block.id);
      const runtime = JSON.parse(head.querySelector(`#${block.id}`).textContent);
      expect(JSON.parse(block.textContent)).toEqual(asStatic(runtime));
    });
  });

  test('SEOHead over the static head leaves exactly one of each tag and block', () => {
    document.head.innerHTML = staticHead.innerHTML;
    const page = resolvePage('/');
    updatePageSEO({
      title: page.title,
      description: page.description,
      keywords: page.keywords,
      robots: page.robots,
      url: `${seoConfig.siteUrl}/`,
    });
    injectPageSchemas(page);
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    ['og:url', 'og:image', 'og:title', 'og:image:width'].forEach((key) =>
      expect(document.head.querySelectorAll(`meta[property="${key}"]`)).toHaveLength(1)
    );
    ['description', 'twitter:url', 'twitter:image', 'robots'].forEach((key) =>
      expect(document.head.querySelectorAll(`meta[name="${key}"]`)).toHaveLength(1)
    );
    HOME_SCHEMAS.forEach((id) => expect(document.head.querySelectorAll(`[id="${id}"]`)).toHaveLength(1));
  });

  test('the static origin is the site URL or the placeholder — never the previous domain', () => {
    const urls = HTML.match(/https?:\/\/[^\s"'<>)]+/g) || [];
    const own = urls.filter((u) => !/^https:\/\/(fonts\.(googleapis|gstatic)\.com|schema\.org)/.test(u));
    expect(own.length).toBeGreaterThan(10);
    own.forEach((u) => expect(u.startsWith(`${STATIC_ORIGIN}/`) || u === STATIC_ORIGIN).toBe(true));
    expect(HTML).not.toMatch(/du[l]ceyleadservices/i);
  });
});

describe('structured data — what the studio is said to be', () => {
  const org = () => {
    runtimeHome();
    return JSON.parse(document.getElementById('schema-organization').textContent);
  };

  test('a ProfessionalService with the facts studio holds', () => {
    const o = org();
    expect(o['@type']).toBe('ProfessionalService');
    expect(o.name).toBe('In-Arch Architects & Interior Designer');
    expect(o.legalName).toBe('In-Arch Architects & Interior Designer');
    expect(o.telephone).toBe('+91-72928-31128');
    expect(o.address).toEqual({
      '@type': 'PostalAddress',
      streetAddress: 'Boring Road',
      addressLocality: 'Patna',
      addressRegion: 'Bihar',
      addressCountry: 'IN',
      ...(studio.address.postalCode && { postalCode: studio.address.postalCode }),
    });
    expect(o.areaServed).toBe('Patna, Bihar');
    expect(o.founder).toEqual({ '@type': 'Person', name: 'Mohammad Hassanuddin', jobTitle: 'Principal Architect' });
    expect(o.knowsAbout).toHaveLength(7);
    ['url', 'logo', 'image', 'description'].forEach((k) => expect(o[k]).toBeTruthy());
    const social = Object.values(studio.social).filter(Boolean);
    if (social.length) expect(o.sameAs).toEqual(social);
    else expect(o.sameAs).toBeUndefined();
  });

  test('claims nothing the client has not supplied', () => {
    const text = JSON.stringify(org());
    ['aggregateRating', 'review', 'openingHours', 'geo', 'priceRange', 'award', 'email', 'foundingDate'].forEach((k) =>
      expect(text).not.toMatch(new RegExp(`"${k}`))
    );
  });
});
