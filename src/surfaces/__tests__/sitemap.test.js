/* ============================================
   public/sitemap.xml and public/robots.txt (prompt 18)
   --------------------------------------------
   The sitemap must list exactly the indexable URLs: every path of the
   <Route> table in src/App.jsx that resolves to an indexable SEO entry,
   with /portfolio/:slug expanded to every project in src/data/projects.js.
   /industries (a redirect), the development-only Lab, the 404 catch-all,
   /admin and /api never appear. Its origin, and robots.txt's Sitemap line,
   are studio.siteUrl — or the D-05 placeholder until the domain is known.
   ============================================ */

import fs from 'fs';
import path from 'path';
import { studio } from '../../data/siteConfig';
import { projects } from '../../data/projects';
import { resolvePage } from '../../components/common/SEO/SEOHead';

const ROOT = path.join(__dirname, '..', '..', '..');
const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), 'utf8');

const PLACEHOLDER = 'https://SITE-URL-NOT-SET.invalid';
const ORIGIN = (studio.siteUrl || PLACEHOLDER).replace(/\/+$/, '');

/** The indexable paths, derived from the route table and the projects. */
const expectedPaths = () => {
  const app = read('src', 'App.jsx');
  const routePaths = [...app.matchAll(/<Route\b[^>]*?\bpath="([^"]+)"/g)].map((m) => m[1]);
  expect(routePaths.length).toBeGreaterThan(5); // the regex still reads the table
  const out = [];
  routePaths.forEach((route) => {
    if (route === '*' || route === '/admin' || route.startsWith('/admin/')) return;
    const concrete = route === '/portfolio/:slug' ? projects.map((p) => `/portfolio/${p.slug}`) : [route];
    concrete.forEach((p) => {
      expect(p).not.toMatch(/:/); // every parameterised route has a known expansion
      if (!resolvePage(p).noindex && !out.includes(p)) out.push(p);
    });
  });
  return out;
};

const sitemap = read('public', 'sitemap.xml');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

describe('sitemap.xml', () => {
  test('lists exactly the indexable routes and the seven case studies, once each', () => {
    const expected = expectedPaths();
    expect(expected).toEqual(
      expect.arrayContaining(['/', '/about', '/expertise', '/interior-design', '/portfolio', '/contact'])
    );
    expect(expected.filter((p) => p.startsWith('/portfolio/'))).toHaveLength(projects.length);
    expect(locs).toHaveLength(new Set(locs).size);
    expect(locs.map((loc) => loc.slice(ORIGIN.length)).sort()).toEqual([...expected].sort());
  });

  test('every URL is absolute on the site origin, with no trailing-slash, query or hash variant', () => {
    locs.forEach((loc) => {
      expect(loc.startsWith(`${ORIGIN}/`)).toBe(true);
      const p = loc.slice(ORIGIN.length);
      if (p !== '/') expect(p).not.toMatch(/\/$/);
      expect(p).not.toMatch(/[?#]/);
    });
  });

  test('leaves out the redirect, the admin, the API and the previous domain', () => {
    const entries = sitemap.replace(/<!--[\s\S]*?-->/g, '');
    expect(entries).not.toMatch(/\/industries|\/admin|\/api\/|__lab/);
    expect(sitemap).not.toMatch(/du[l]ceyleadservices/);
  });

  test('every <url> has a valid lastmod that is not in the future', () => {
    const urls = sitemap.match(/<url>[\s\S]*?<\/url>/g);
    expect(urls).toHaveLength(locs.length);
    const today = new Date().toISOString().slice(0, 10);
    urls.forEach((u) => {
      const m = /<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/.exec(u);
      expect(m).not.toBeNull();
      expect(Number.isNaN(Date.parse(m[1]))).toBe(false);
      expect(m[1] <= today).toBe(true);
    });
    expect(sitemap).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>/);
    expect(sitemap).toMatch(/<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  });
});

describe('robots.txt', () => {
  const robots = read('public', 'robots.txt');
  const rules = robots
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));

  test('allows everything but the admin and points to the sitemap on the site origin', () => {
    expect(rules).toEqual(['User-agent: *', 'Allow: /', 'Disallow: /admin', `Sitemap: ${ORIGIN}/sitemap.xml`]);
    expect(robots).not.toMatch(/du[l]ceyleadservices/);
  });
});
