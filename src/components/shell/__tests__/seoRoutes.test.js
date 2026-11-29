/* ============================================
   SEOHead route resolution for the routes added by prompt 04
   ============================================ */

import { resolvePage } from '../../common/SEO/SEOHead';
import { seoConfig } from '../../../config/seo';

const { pages } = seoConfig;

describe('resolvePage', () => {
  test('pending routes resolve to the noindex pending entry', () => {
    ['/portfolio/ivory-kitchen', '/portfolio/ivory-kitchen/'].forEach((path) => {
      expect(resolvePage(path)).toBe(pages.pending);
    });
    expect(pages.pending.noindex).toBe(true);
    expect(pages.pending.robots).toMatch(/noindex/);
  });

  test('/interior-design resolves to its own indexable entry (prompt 10)', () => {
    ['/interior-design', '/interior-design/'].forEach((path) => {
      expect(resolvePage(path)).toBe(pages.interiors);
    });
    expect(pages.interiors.noindex).toBeFalsy();
    expect(pages.interiors.robots).toBe('index, follow');
    expect(pages.interiors.breadcrumb).toBe('Interior Design');
    expect(pages.interiors.faq).toEqual(['q3', 'q4', 'q6', 'q7', 'q8']);
  });

  test('/portfolio resolves to its own indexable entry (prompt 11)', () => {
    ['/portfolio', '/portfolio/'].forEach((path) => {
      expect(resolvePage(path)).toBe(pages.portfolio);
    });
    expect(pages.portfolio.noindex).toBeFalsy();
    expect(pages.portfolio.robots).toBe('index, follow');
    expect(pages.portfolio.breadcrumb).toBe('Portfolio');
    expect(pages.portfolio.title).toBe('Architecture & Interior Design Portfolio | IN-ARCH');
    expect(pages.portfolio.description).toBe(
      'Selected interior projects by In-Arch Architects & Interior Designer, Patna: living spaces, modular kitchens and made-to-measure details.'
    );
  });

  test('/industries has no entry of its own: it forwards to /portfolio (prompt 11)', () => {
    expect(pages.industries).toBeUndefined();
    expect(resolvePage('/industries')).toBe(pages.notFound);
  });

  test('old pages, admin and unknown URLs are unchanged', () => {
    expect(resolvePage('/')).toBe(pages.home);
    expect(resolvePage('/about')).toBe(pages.about);
    expect(resolvePage('/admin/dashboard')).toBe(pages.admin);
    expect(resolvePage('/nonsense')).toBe(pages.notFound);
  });

  test('site-level values come from the studio', () => {
    expect(seoConfig.siteName).toBe('In-Arch Architects & Interior Designer');
    expect(seoConfig.defaultTitle).toBe('In-Arch Architects & Interior Designer | Architects in Patna, Bihar');
    expect(seoConfig.organization.name).toBe('In-Arch Architects & Interior Designer');
    expect(pages.admin.title).toBe('Admin Panel — Dulcey Lead Services');
  });

  test('the new entries exist', () => {
    expect(pages.interiors.path).toBe('/interior-design');
    expect(pages.portfolio.path).toBe('/portfolio');
    expect(pages.project).toBeDefined();
  });
});
