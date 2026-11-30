/* ============================================
   SEOHead route resolution for the routes added by prompt 04
   (the interim "pending" entry was removed by prompt 12)
   ============================================ */

import { resolvePage } from '../../common/SEO/SEOHead';
import { seoConfig } from '../../../config/seo';

const { pages } = seoConfig;

describe('resolvePage', () => {
  test('no interim entry remains (prompt 12)', () => {
    expect(pages.pending).toBeUndefined();
    expect(pages.project).toBeUndefined();
  });

  test('a case study resolves to its own entry; an unknown slug to the 404 (prompt 12)', () => {
    ['/portfolio/ivory-kitchen', '/portfolio/ivory-kitchen/'].forEach((path) => {
      expect(resolvePage(path)).toBe(pages.projects['ivory-kitchen']);
    });
    ['/portfolio/does-not-exist', '/portfolio/Ivory-Kitchen', '/portfolio/ivory-kitchen/extra', '/portfolio/constructor'].forEach(
      (path) => expect(resolvePage(path)).toBe(pages.notFound)
    );
  });

  test('/interior-design resolves to its own indexable entry (prompt 10)', () => {
    ['/interior-design', '/interior-design/'].forEach((path) => {
      expect(resolvePage(path)).toBe(pages.interiors);
    });
    expect(pages.interiors.noindex).toBeFalsy();
    expect(pages.interiors.robots).toBe('index, follow');
    expect(pages.interiors.breadcrumb).toBe('Interior Design');
    expect(pages.interiors.faq).toEqual(['q3', 'q4', 'q6', 'q7', 'q8']);
    expect(pages.interiors.title).toBe('Interior Designers in Patna, Bihar — IN-ARCH');
  });

  test('/portfolio resolves to its own indexable entry (prompt 11)', () => {
    ['/portfolio', '/portfolio/'].forEach((path) => {
      expect(resolvePage(path)).toBe(pages.portfolio);
    });
    expect(pages.portfolio.noindex).toBeFalsy();
    expect(pages.portfolio.robots).toBe('index, follow');
    expect(pages.portfolio.breadcrumb).toBe('Portfolio');
    // Prompt 18's title and a 140–160 character description.
    expect(pages.portfolio.title).toBe('Architecture & Interior Design Portfolio — IN-ARCH');
    expect(pages.portfolio.description).toBe(
      'Selected interior projects by In-Arch Architects & Interior Designer, Patna, Bihar: living spaces, modular kitchens and made-to-measure details.'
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
    // The admin's entry prints siteConfig.brandName (prompt 15, owner decision D-01).
    expect(pages.admin.title).toBe('Admin Panel — IN-ARCH');
  });

  test('prompt 18: every indexable title and description is within its length (Home keeps the PDF’s description)', () => {
    const indexable = [pages.home, pages.about, pages.expertise, pages.interiors, pages.portfolio, pages.contact, ...Object.values(pages.projects)];
    indexable.forEach((page) => {
      expect(page.robots).toBe('index, follow');
      if (page !== pages.home) {
        expect([page.path, page.description.length >= 140 && page.description.length <= 160]).toEqual([page.path, true]);
      }
    });
    expect(pages.about.title).toBe('About In-Arch Architects, Patna');
    expect(pages.contact.title).toBe('Contact In-Arch Architects, Patna');
    // Unchanged: the 404 and the admin.
    expect(pages.notFound.title).toBe('Page Not Found | IN-ARCH');
    expect(pages.notFound.noindex).toBe(true);
  });

  test('the new entries exist', () => {
    expect(pages.interiors.path).toBe('/interior-design');
    expect(pages.portfolio.path).toBe('/portfolio');
    expect(Object.keys(pages.projects)).toHaveLength(7);
  });
});
