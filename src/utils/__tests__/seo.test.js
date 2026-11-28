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
    expect(page.title).toBe('Architectural Design Services in Patna | IN-ARCH');
    expect(page.description).toBe(
      'Architectural design, residential and commercial planning, interior design, 3D visualisation, renovation and project consultancy from In-Arch Architects & Interior Designer, Patna.'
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
