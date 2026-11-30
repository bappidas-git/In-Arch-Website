/* ============================================
   SEO (prompt 09): the FAQPage schema and the Expertise entry
   ============================================ */

import { seoConfig } from '../../config/seo';
import { faqs } from '../../data/faqs';
import { services } from '../../data/services';
import { resolvePage } from '../../components/common/SEO/SEOHead';
import {
  PUBLIC_SCHEMA_IDS,
  generateFaqSchema,
  injectPageSchemas,
  removePublicSchemas,
} from '../seo';

const { pages } = seoConfig;

const schema = (id) => {
  const el = document.getElementById(id);
  return el ? JSON.parse(el.textContent) : null;
};

afterEach(() => {
  removePublicSchemas();
});

describe('generateFaqSchema', () => {
  test('is pure: Question / acceptedAnswer per item, in order', () => {
    const out = generateFaqSchema([{ question: 'Q?', answer: 'A.' }]);
    expect(out).toEqual({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [{ '@type': 'Question', name: 'Q?', acceptedAnswer: { '@type': 'Answer', text: 'A.' } }],
    });
    expect(generateFaqSchema().mainEntity).toEqual([]);
  });
});

describe('pages.expertise', () => {
  test('title, description, breadcrumb, keywords from the service titles, services and all eight FAQs', () => {
    const page = pages.expertise;
    expect(resolvePage('/expertise')).toBe(page);
    expect(page.path).toBe('/expertise');
    // Prompt 18's title and a 140–160 character description.
    expect(page.title).toBe('Architectural Design Services in Patna — IN-ARCH');
    expect(page.description).toBe(
      'Architectural design, residential and commercial planning, interior design, 3D visualisation, renovation and project consultancy from IN-ARCH in Patna, Bihar.'
    );
    expect(page.breadcrumb).toBe('Expertise');
    services.forEach((s) => expect(page.keywords).toContain(s.title));
    expect(page.keywords).not.toMatch(/HR|pharma|coaching/i);
    expect(page.services).toBe(true);
    expect(page.faq).toEqual(faqs.map((f) => f.id));
    expect(page.robots).toBe('index, follow');
  });
});

describe('injectPageSchemas', () => {
  test('on /expertise: one schema-services (seven, deep-linked) and one schema-faq (eight)', () => {
    injectPageSchemas(pages.expertise);
    injectPageSchemas(pages.expertise);
    expect(document.querySelectorAll('#schema-services')).toHaveLength(1);
    expect(document.querySelectorAll('#schema-faq')).toHaveLength(1);
    const list = schema('schema-services');
    expect(list.itemListElement).toHaveLength(7);
    list.itemListElement.forEach((entry, i) => expect(entry.item.url).toMatch(new RegExp(`/expertise#e0${i + 1}$`)));
    const faq = schema('schema-faq');
    expect(faq['@type']).toBe('FAQPage');
    expect(faq.mainEntity.map((q) => q.name)).toEqual(faqs.map((f) => f.question));
    expect(faq.mainEntity.map((q) => q.acceptedAnswer.text)).toEqual(faqs.map((f) => f.answer));
  });

  test('removed on a route that does not declare it; Home keeps services without the FAQ', () => {
    injectPageSchemas(pages.expertise);
    injectPageSchemas(pages.about);
    expect(document.getElementById('schema-faq')).toBeNull();
    expect(document.getElementById('schema-services')).toBeNull();
    injectPageSchemas(pages.expertise);
    injectPageSchemas(pages.home);
    expect(document.getElementById('schema-services')).not.toBeNull();
    expect(document.getElementById('schema-faq')).toBeNull();
  });

  test('admin and the 404 strip it with every other public schema', () => {
    expect(PUBLIC_SCHEMA_IDS).toContain('schema-faq');
    injectPageSchemas(pages.expertise);
    removePublicSchemas();
    PUBLIC_SCHEMA_IDS.forEach((id) => expect(document.getElementById(id)).toBeNull());
  });
});

/* ============================================
   SEO (prompt 12): the seven case studies and schema-project
   ============================================ */

describe('case studies', () => {
  const { projects } = require('../../data/projects');
  const { trimDescription, projectImageUrl, DESCRIPTION_MAX, DESCRIPTION_MIN } = require('../../config/seo');
  const { generateProjectSchema, breadcrumbItemsFor } = require('../seo');

  test('each project has its own entry: title, trimmed description, path, image, breadcrumb', () => {
    projects.forEach((project) => {
      const page = resolvePage(`/portfolio/${project.slug}`);
      expect(page).toBe(pages.projects[project.slug]);
      expect(page.title).toBe(`${project.title} — Interior project by IN-ARCH, Patna`);
      expect(page.path).toBe(`/portfolio/${project.slug}`);
      expect(page.robots).toBe('index, follow');
      expect(page.noindex).toBeFalsy();
      expect(page.description.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
      // Prompt 18: 140–160 characters (every summary is long enough).
      expect(page.description.length).toBeGreaterThanOrEqual(DESCRIPTION_MIN);
      // Every word of the description comes from the summary, in order.
      expect(project.summary.startsWith(page.description.replace(/…$/, ''))).toBe(true);
      expect(page.image).toMatch(new RegExp(`^https?://[^/]+/images/inarch/${project.cover.wide}-\\d+\\.jpg$`));
      // Every wide cover has a 1080 px JPEG since prompt 16 (the graphite one
      // stopped at 960 before).
      expect(page.image).toMatch(/-1080\.jpg$/);
      // Its own size and alt text for og:image:width / height / alt (prompt 18).
      expect(page.imageMeta.width).toBe(1080);
      expect(page.imageMeta.height).toBe(720);
      expect(page.imageMeta.alt).toBeTruthy();
      const crumbs = breadcrumbItemsFor(page);
      expect(crumbs.map((c) => c.name)).toEqual(['Home', 'Portfolio', project.title]);
      expect(crumbs[1].url).toMatch(/\/portfolio$/);
      expect(crumbs[2].url).toMatch(new RegExp(`/portfolio/${project.slug}$`));
    });
  });

  test('trimDescription keeps whole sentences that reach 140 characters, else cuts at a word', () => {
    expect(trimDescription('Short.')).toBe('Short.');
    const long = `${'word '.repeat(40).trim()}.`;
    const cut = trimDescription(long);
    expect(cut.length).toBeLessThanOrEqual(155);
    expect(cut.endsWith('word…')).toBe(true);
    // Whole sentences when they reach the floor…
    const twoSentences = `${'a'.repeat(145)}. ${'b'.repeat(60)}.`;
    expect(trimDescription(twoSentences)).toBe(`${'a'.repeat(145)}.`);
    // …otherwise as many words as fit, so the description is not too short.
    const shortFirst = `${'word '.repeat(20).trim()}. ${'more '.repeat(30).trim()}.`;
    const filled = trimDescription(shortFirst);
    expect(filled.length).toBeGreaterThanOrEqual(140);
    expect(filled.length).toBeLessThanOrEqual(155);
    expect(filled.endsWith('…')).toBe(true);
    expect(trimDescription('One two, three four.', 12)).toBe('One two…');
  });

  test('generateProjectSchema: a CreativeWork with name, description, image and the studio as creator', () => {
    const project = projects[0];
    const out = generateProjectSchema(project);
    expect(out['@type']).toBe('CreativeWork');
    expect(out.name).toBe(project.title);
    expect(out.description).toBe(project.summary);
    expect(out.image).toBe(projectImageUrl(project));
    // The studio by reference to its node in schema-organization (prompt 18).
    expect(out.creator).toEqual({
      '@type': 'ProfessionalService',
      '@id': seoConfig.organization.id,
      name: seoConfig.organization.name,
    });
    expect(out.url).toMatch(new RegExp(`/portfolio/${project.slug}$`));
    ['dateCreated', 'locationCreated', 'contentLocation', 'author'].forEach((k) => expect(out[k]).toBeUndefined());
  });

  test('schema-project is injected on a case study and removed elsewhere', () => {
    const page = pages.projects['prayer-units'];
    injectPageSchemas(page);
    injectPageSchemas(page);
    expect(document.querySelectorAll('#schema-project')).toHaveLength(1);
    expect(schema('schema-project').name).toBe('Made-to-Measure Prayer Units');
    expect(schema('schema-breadcrumb').itemListElement).toHaveLength(3);
    injectPageSchemas(pages.portfolio);
    expect(document.getElementById('schema-project')).toBeNull();
    expect(schema('schema-breadcrumb').itemListElement).toHaveLength(2);
    injectPageSchemas(page);
    expect(PUBLIC_SCHEMA_IDS).toContain('schema-project');
    removePublicSchemas();
    expect(document.getElementById('schema-project')).toBeNull();
  });
});
