#!/usr/bin/env node
/* ============================================
   public-walk.js — the public site's functional inventory, row by row
   --------------------------------------------
   node scripts/qa/public-walk.js [--base http://127.0.0.1:8080]

   Drives the production build (served with scripts/dev-router.php) through
   the rows of "Functional inventory" in prompts/00_INDEX.md that are about
   the public site: every route on a direct load, a refresh and a client-side
   navigation; the hash deep links; the portfolio filter states; the shell
   (skip link, masthead, dock, index overlay, footer, page transitions, route
   announcements); the lead sheet from every CTA family with its context,
   and where focus goes when the one opened from the index overlay closes;
   the draft, the honeypot and the contact links; the 404, unknown-project,
   error, loading, no-JavaScript and splash states; and the SEO layer after
   a direct load and after a navigation, plus the static fallback, sitemap
   and robots.

   Enquiries are never stored: the create request is intercepted, its body
   read, and answered with { success: true }. The lead flow against the real
   API is scripts/qa/lead-flow.js; the API itself is scripts/qa/api-check.js.

   One line per check (✓ / ✗ and a short piece of evidence), then "N/M
   checks passed". Exit code 1 on any failure. Screenshots of failures go to
   qa-artifacts/public-walk/.
   ============================================ */

const fs = require('fs');
const path = require('path');
const { ROOT, ARTIFACTS, parseArgs, requirePlaywright, ensureDir } = require('./_shared');

const args = parseArgs();
const BASE = (args.base || 'http://127.0.0.1:8080').replace(/\/$/, '');
const OUT = path.join(ARTIFACTS, 'public-walk');
const { chromium } = requirePlaywright();

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// ---- Data read from the sources, so the walk follows the content ----------
const projectsSrc = read('src/data/projects.js');
const SLUGS = [...projectsSrc.matchAll(/slug:\s*'([a-z0-9-]+)'/g)].map((m) => m[1]);
const PROJECT_CATEGORIES = [...projectsSrc.matchAll(/^\s+category:\s*'([a-z0-9-]+)'/gm)].map((m) => m[1]);
const CATEGORY_IDS = [...projectsSrc.slice(projectsSrc.indexOf('export const categories')).matchAll(/id:\s*'([a-z0-9-]+)'/g)]
  .map((m) => m[1])
  .filter((id, i, all) => all.indexOf(id) === i)
  .filter((id) => !SLUGS.includes(id));
const SERVICE_IDS = [...read('src/data/services.js').matchAll(/id:\s*'(e0\d)'/g)].map((m) => m[1]);
const PHONE = (read('src/data/siteConfig.js').match(/phone:\s*'(\+\d+)'/) || [])[1];
const WHATSAPP = (read('src/data/siteConfig.js').match(/whatsapp:\s*'(\d+)'/) || [])[1];

const MAIN_ROUTES = ['/', '/about', '/expertise', '/interior-design', '/portfolio', '/contact'];
const NONSENSE = '/qa-walk-no-such-page';
const UNKNOWN_SLUG = '/portfolio/qa-walk-no-such-project';

// ---- Output ----------------------------------------------------------------
const results = [];
const check = (name, ok, evidence = '') => {
  results.push({ name, ok: !!ok, evidence });
  console.log(`  ${ok ? '✓' : '✗'} ${name}${evidence ? ` — ${evidence}` : ''}`);
};
const section = (title) => console.log(`\n${title}`);

// ---- Helpers ----------------------------------------------------------------
const pageErrors = [];
const newContext = async (browser, opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...opts });
  ctx.on('page', (p) => p.on('pageerror', (e) => pageErrors.push(`${p.url()}: ${e.message}`)));
  return ctx;
};

/** Wait for the page's own content: the splash gone and one h1 in <main> or the error state. */
const settle = async (page, extra = 300) => {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForFunction(() => {
    const splash = document.getElementById('ia-initial-loader');
    const splashGone = !splash || getComputedStyle(splash).display === 'none' || splash.hidden;
    return splashGone && document.querySelector('main h1, [role="alert"] h1');
  }, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(extra);
};

const seo = (page) =>
  page.evaluate(() => {
    const meta = (sel) => (document.querySelector(sel) || {}).content || null;
    return {
      path: location.pathname + location.search,
      title: document.title,
      description: meta('meta[name="description"]'),
      robots: meta('meta[name="robots"]'),
      canonical: (document.querySelector('link[rel="canonical"]') || {}).href || null,
      ogUrl: meta('meta[property="og:url"]'),
      schemas: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.id || '?').sort().join(','),
      h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.trim().replace(/\s+/g, ' ')),
    };
  });

/** Navigate inside the app as a visitor would, through the history API when no link is on the page. */
const softNavigate = (page, to) =>
  page.evaluate((target) => {
    window.history.pushState({}, '', target);
    window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
  }, to);

const shot = async (page, name) => {
  ensureDir(OUT);
  await page.screenshot({ path: path.join(OUT, `${name}.png`) }).catch(() => {});
};

/** Intercept lead creation: record the body, answer success, store nothing. */
const stubCreate = async (page) => {
  const sent = [];
  await page.route('**/api/leads.php?action=create', async (route) => {
    try {
      sent.push(JSON.parse(route.request().postData() || '{}').lead || null);
    } catch (e) {
      sent.push(null);
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
  });
  return sent;
};

const randomMobile = () => `9${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;

/** Fill and send the open sheet (or the inline form) inside `scope`. */
const fillAndSend = async (page, scope, { service } = {}) => {
  const form = page.locator(`${scope} form`).first();
  await form.locator('input[name="name"]').fill('Qa Walker');
  await form.locator('input[name="mobile"]').fill(randomMobile());
  const select = form.locator('select[name="service_interest"]');
  const current = await select.inputValue();
  if (!current) await select.selectOption({ label: service || 'Interior Design' });
  await form.getByRole('button', { name: /send enquiry/i }).click();
  await page.waitForTimeout(600);
  return current;
};

const dialog = (page) => page.locator('[role="dialog"][aria-modal="true"]').first();

(async () => {
  const browser = await chromium.launch();
  const publicRequests = new Set();
  const trackRequests = (ctx) =>
    ctx.on('request', (req) => {
      const u = req.url();
      if (u.startsWith(BASE) && /\/static\/(js|css)\//.test(u)) publicRequests.add(u.replace(BASE, ''));
    });

  try {
    // =====================================================================
    section('Public routes — direct load, refresh, client-side navigation');
    {
      const ctx = await newContext(browser);
      trackRequests(ctx);
      const page = await ctx.newPage();
      const direct = {};
      const routes = [...MAIN_ROUTES, ...SLUGS.map((s) => `/portfolio/${s}`), UNKNOWN_SLUG, NONSENSE];
      for (const route of routes) {
        const res = await page.goto(BASE + route);
        await settle(page);
        const s = await seo(page);
        direct[route] = s;
        const notFound = route === NONSENSE || route === UNKNOWN_SLUG;
        check(
          `direct ${route}`,
          res.status() === 200 && s.h1.length === 1 && (notFound ? /noindex/.test(s.robots) : /^index/.test(s.robots)),
          `HTTP ${res.status()}, h1 "${s.h1[0] || '—'}", robots ${s.robots}`
        );
        await page.reload();
        await settle(page);
        const r = await seo(page);
        check(`refresh ${route}`, r.title === s.title && r.h1[0] === s.h1[0], `title "${r.title}"`);
      }

      // Client-side: the desktop dock's links, then the tiles, then history pushes.
      await page.goto(BASE + '/');
      await settle(page);
      for (const route of MAIN_ROUTES.filter((r) => r !== '/')) {
        await page.locator(`nav[aria-label="Primary"] a[href="${route}"]`).click();
        await page.waitForURL(BASE + route);
        await settle(page, 500);
        const s = await seo(page);
        const same = ['title', 'description', 'robots', 'canonical', 'schemas'].every((k) => s[k] === direct[route][k]);
        check(`navigate ${route} (dock link)`, same && s.h1[0] === direct[route].h1[0], `title "${s.title}", schemas ${s.schemas}`);
      }
      await page.locator('nav[aria-label="Primary"] a[href="/"]').click();
      await page.waitForURL(BASE + '/');
      await settle(page, 500);
      {
        const s = await seo(page);
        check('navigate / (dock mark)', s.title === direct['/'].title && s.schemas === direct['/'].schemas, `title "${s.title}"`);
      }
      await page.goto(BASE + '/portfolio');
      await settle(page);
      for (const slug of SLUGS) {
        const route = `/portfolio/${slug}`;
        const link = page.locator(`main a[href="${route}"]`).first();
        if ((await link.count()) === 0) {
          await page.goto(BASE + '/portfolio');
          await settle(page);
        }
        await page.locator(`main a[href="${route}"]`).first().click();
        await page.waitForURL(BASE + route);
        await settle(page, 500);
        const s = await seo(page);
        check(`navigate ${route} (tile)`, s.title === direct[route].title && s.canonical === direct[route].canonical && s.schemas === direct[route].schemas, `h1 "${s.h1[0]}"`);
        await page.goBack();
        await page.waitForURL(BASE + '/portfolio');
        await settle(page, 300);
      }
      for (const route of [NONSENSE, UNKNOWN_SLUG]) {
        await softNavigate(page, route);
        await settle(page, 500);
        const s = await seo(page);
        check(`navigate ${route} (history push)`, s.title === direct[route].title && /noindex/.test(s.robots) && !s.canonical && !s.schemas, `title "${s.title}", robots ${s.robots}, schemas "${s.schemas}"`);
      }
      await softNavigate(page, '/industries');
      await page.waitForURL(BASE + '/portfolio');
      check('navigate /industries forwards to /portfolio', page.url() === BASE + '/portfolio', page.url().replace(BASE, ''));
      {
        await page.goto(BASE + '/industries?utm_source=qa#x');
        await settle(page);
        const u = new URL(page.url());
        check('direct /industries forwards, keeping query and hash', u.pathname === '/portfolio' && u.search === '?utm_source=qa' && u.hash === '#x', u.pathname + u.search + u.hash);
      }
      await ctx.close();
    }

    // =====================================================================
    section('Deep links');
    {
      const ctx = await newContext(browser);
      trackRequests(ctx);
      const page = await ctx.newPage();
      const inView = (id) =>
        page.evaluate((i) => {
          const el = document.getElementById(i);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { top: Math.round(r.top), visible: r.top < window.innerHeight && r.bottom > 0 };
        }, id);
      for (const id of SERVICE_IDS) {
        await page.goto(`${BASE}/expertise#${id}`);
        await settle(page, 1200);
        const pos = await inView(id);
        const open = await page.evaluate((i) => {
          const el = document.getElementById(i);
          const btn = el && (el.matches('[aria-expanded]') ? el : el.querySelector('[aria-expanded]'));
          return btn ? btn.getAttribute('aria-expanded') : null;
        }, id);
        check(`/expertise#${id} opens and scrolls to its service`, pos && pos.visible && open === 'true', `top ${pos && pos.top}px, expanded ${open}`);
      }
      for (const [route, id] of [['/expertise', 'services'], ['/expertise', 'process'], ['/expertise', 'faq'], ['/contact', 'enquiry'], ['/contact', 'find-us'], ['/about', 'principal']]) {
        await page.goto(`${BASE}${route}#${id}`);
        await settle(page, 1200);
        const pos = await inView(id);
        check(`${route}#${id} scrolls to its section`, pos && pos.visible && pos.top < 450, pos ? `top ${pos.top}px` : 'no element');
      }
      // A ledger row on Home links into the Expertise page.
      await page.goto(`${BASE}/`);
      await settle(page);
      const row = page.locator(`main a[href="/expertise#${SERVICE_IDS[2]}"]`).first();
      await row.scrollIntoViewIfNeeded();
      await row.click();
      await page.waitForURL(`${BASE}/expertise#${SERVICE_IDS[2]}`);
      await settle(page, 1500);
      const pos = await inView(SERVICE_IDS[2]);
      check(`Home ledger → /expertise#${SERVICE_IDS[2]} (client-side)`, pos && pos.visible, `top ${pos && pos.top}px`);
      // A malformed hash must not break the page.
      await page.goto(`${BASE}/expertise#%E0%A4%A`);
      await settle(page);
      check('a malformed hash leaves the page working', (await page.locator('main h1').count()) === 1, (await seo(page)).h1[0]);
      await ctx.close();
    }

    // =====================================================================
    section('Portfolio filter');
    {
      const ctx = await newContext(browser);
      trackRequests(ctx);
      const page = await ctx.newPage();
      // Tiles that leave a filter stay in the DOM inside [hidden] (for the re-flow): count the visible ones.
      const tiles = () =>
        page.evaluate(() =>
          [...document.querySelectorAll('main a[href^="/portfolio/"]')].filter((a) => {
            const r = a.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && !a.closest('[hidden]');
          }).length
        );
      await page.goto(`${BASE}/portfolio`);
      await settle(page);
      check('/portfolio lists every project', (await tiles()) === SLUGS.length, `${await tiles()} of ${SLUGS.length}`);
      for (const id of CATEGORY_IDS) {
        await page.goto(`${BASE}/portfolio?category=${id}`);
        await settle(page);
        const expected = PROJECT_CATEGORIES.filter((c) => c === id).length;
        const n = await tiles();
        const empty = await page.getByText('Nothing to show in this category yet.').count();
        const s = await seo(page);
        check(
          `?category=${id}`,
          n === expected && (expected > 0 || empty > 0) && s.canonical && new URL(s.canonical).pathname === '/portfolio',
          `${n} tile(s), expected ${expected}${expected ? '' : ', empty state shown'}; canonical ${s.canonical && new URL(s.canonical).pathname}`
        );
      }
      await page.goto(`${BASE}/portfolio?category=qa-nonsense`);
      await settle(page);
      {
        const n = await tiles();
        const text = await page.locator('main').innerText();
        check('?category=<nonsense> is handled', n === 0 && /nothing|no projects|all projects|show all/i.test(text), `${n} tiles; ${(text.match(/[^\n]*(Nothing|nothing)[^\n]*/) || [''])[0].slice(0, 80)}`);
      }
      // Clicking a chip changes the URL and keeps focus on the chip.
      await page.goto(`${BASE}/portfolio`);
      await settle(page);
      const chip = page.locator('main [aria-pressed]').nth(1);
      const chipText = (await chip.innerText()).trim();
      await chip.click();
      await page.waitForTimeout(900);
      const u = new URL(page.url());
      const focused = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-pressed'));
      check('a filter chip updates the URL and keeps focus', /category=/.test(u.search) && focused === 'true', `${chipText.replace(/\s+/g, ' ')} → ${u.search}, focus on pressed chip: ${focused}`);
      await ctx.close();
    }

    // =====================================================================
    section('Shell');
    {
      // Skip link, masthead, announcer and focus after navigation (1440, full motion).
      const ctx = await newContext(browser, { reducedMotion: 'no-preference' });
      trackRequests(ctx);
      const page = await ctx.newPage();
      await page.goto(`${BASE}/about`);
      await settle(page, 1200);
      await page.keyboard.press('Tab');
      const skip = await page.evaluate(() => document.activeElement && document.activeElement.textContent.trim());
      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
      const afterSkip = await page.evaluate(() => document.activeElement && document.activeElement.tagName);
      check('skip link is the first stop and moves focus to <main>', /skip/i.test(skip || '') && afterSkip === 'MAIN', `"${skip}" → ${afterSkip}`);
      const mast = await page.evaluate(() => {
        const header = document.querySelector('header');
        const home = header && header.querySelector('a[href="/"]');
        return { home: !!home, img: !!(home && home.querySelector('img')), position: header && getComputedStyle(header).position };
      });
      check('masthead carries the logo home link and scrolls with the page', mast.home && mast.img && mast.position !== 'fixed', JSON.stringify(mast));

      // Curtain on a link, none on back / forward; announcer and focus.
      const curtainSeen = async (action) => {
        await page.evaluate(() => {
          window.__curtain = false;
          const c = document.querySelector('.ia[data-tone="dark"][data-shell-float]:not(nav)');
          window.__poll = setInterval(() => {
            if (!c) return;
            const r = c.getBoundingClientRect();
            const s = getComputedStyle(c);
            if (s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 10 && r.top < window.innerHeight - 10) window.__curtain = true;
          }, 16);
        });
        await action();
        await settle(page, 900);
        return page.evaluate(() => {
          clearInterval(window.__poll);
          return window.__curtain;
        });
      };
      const linkCurtain = await curtainSeen(async () => {
        await page.locator('nav[aria-label="Primary"] a[href="/expertise"]').click();
        await page.waitForURL(`${BASE}/expertise`);
      });
      const announce = await page.locator('[data-route-announcer]').innerText();
      const focusMain = await page.evaluate(() => document.activeElement && document.activeElement.tagName);
      check('a link navigation draws the curtain', linkCurtain === true, `curtain seen: ${linkCurtain}`);
      check('the new page is announced and focus moves to <main>', /expertise|services/i.test(announce) && focusMain === 'MAIN', `"${announce.trim()}", focus ${focusMain}`);
      const backCurtain = await curtainSeen(async () => {
        await page.goBack();
        await page.waitForURL(`${BASE}/about`);
      });
      const forwardCurtain = await curtainSeen(async () => {
        await page.goForward();
        await page.waitForURL(`${BASE}/expertise`);
      });
      check('back and forward navigate without the curtain', !backCurtain && !forwardCurtain && (await page.locator('main h1').count()) === 1, `back ${backCurtain}, forward ${forwardCurtain}`);
      // Rapid clicks end on the last target.
      await page.locator('nav[aria-label="Primary"] a[href="/about"]').click();
      await page.locator('nav[aria-label="Primary"] a[href="/portfolio"]').click({ force: true }).catch(() => {});
      await page.locator('nav[aria-label="Primary"] a[href="/contact"]').click({ force: true }).catch(() => {});
      await page.waitForTimeout(2500);
      await settle(page, 500);
      const rapid = await seo(page);
      check('rapid clicks end on the last target', rapid.path === '/contact' && rapid.h1.length === 1, `${rapid.path}, h1 "${rapid.h1[0]}"`);
      // Clicking the current page's link returns to the top.
      await page.evaluate(() => window.scrollTo(0, 1200));
      await page.waitForTimeout(300);
      await page.locator('nav[aria-label="Primary"] a[href="/contact"]').click();
      await settle(page, 1200);
      check('the current page\'s link scrolls back to the top', (await page.evaluate(() => window.scrollY)) < 5, `scrollY ${await page.evaluate(() => window.scrollY)}`);

      // Dock tone, yield and hiding on Home.
      await page.goto(`${BASE}/`);
      await settle(page, 1500);
      const dock = page.locator('nav[aria-label="Primary"]');
      const tones = new Set();
      const yields = [];
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < height; y += 300) {
        await page.evaluate((v) => window.scrollTo(0, v), y);
        await page.waitForTimeout(120);
        tones.add(await dock.getAttribute('data-tone'));
        yields.push((await dock.getAttribute('data-yield')) !== null);
      }
      check('the dock follows the tone beneath it', tones.size >= 2, [...tones].join(' / '));
      check('the dock steps down while an in-page primary is in view', yields.includes(true) && yields.includes(false), `yield on ${yields.filter(Boolean).length} of ${yields.length} positions`);
      await page.evaluate(() => {
        const el = document.querySelector('[data-footer-contact]');
        el.scrollIntoView({ block: 'center' });
      });
      await page.waitForTimeout(600);
      check('the dock hides at the footer\'s contact block', (await dock.getAttribute('data-hidden')) !== null, `data-hidden ${await dock.getAttribute('data-hidden')}`);
      await ctx.close();
    }
    {
      // Phones: dock contents, the overlay, the keyboard rule.
      const ctx = await newContext(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      trackRequests(ctx);
      const page = await ctx.newPage();
      await page.goto(`${BASE}/about`);
      await settle(page);
      const dock = page.locator('nav[aria-label="Primary"]');
      // A CSS locator: while the overlay is open the dock is inert, out of the accessibility tree.
      const menu = dock.locator('button[aria-controls="site-index"]');
      const wa = await dock.locator('a[href*="wa.me"]').getAttribute('href');
      check('phone dock: Menu, "Start a project" and WhatsApp', (await menu.isVisible()) && (await dock.getByRole('button', { name: /start a project/i }).isVisible()) && wa.includes(`wa.me/${WHATSAPP}`), wa.split('?')[0]);
      await page.evaluate(() => window.scrollTo(0, 600));
      await page.waitForTimeout(300);
      const before = await page.evaluate(() => window.scrollY);
      await menu.click();
      await page.waitForTimeout(800);
      const overlay = page.locator('nav[aria-label="Site index"]');
      const opened = (await overlay.getAttribute('data-open')) !== null && (await menu.getAttribute('aria-expanded')) === 'true';
      const focusIn = await page.evaluate(() => !!document.activeElement.closest('nav[aria-label="Site index"]'));
      const locked = await page.evaluate(() => getComputedStyle(document.body).position === 'fixed' || getComputedStyle(document.body).overflow === 'hidden' || getComputedStyle(document.documentElement).overflow === 'hidden');
      check('Menu opens the index overlay, focus inside, page locked', opened && focusIn && locked, `open ${opened}, focus inside ${focusIn}, locked ${locked}`);
      let trapped = true;
      for (let i = 0; i < 24; i += 1) {
        await page.keyboard.press('Tab');
        const inside = await page.evaluate(() => {
          const a = document.activeElement;
          return !!a.closest('nav[aria-label="Site index"]');
        });
        if (!inside) trapped = false;
      }
      check('Tab stays inside the overlay (its rows and its Close / CTA / WhatsApp bar)', trapped, '24 Tab presses');
      const dockHidden = (await dock.getAttribute('data-hidden')) !== null;
      check('the dock steps out while the overlay is open', dockHidden, `data-hidden ${await dock.getAttribute('data-hidden')}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(700);
      const closed = (await overlay.getAttribute('data-open')) === null;
      const back = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-controls'));
      const after = await page.evaluate(() => window.scrollY);
      check('Escape closes it, returns focus to Menu and restores the scroll', closed && back === 'site-index' && Math.abs(after - before) < 2, `closed ${closed}, focus on Menu ${back === 'site-index'}, scroll ${before} → ${after}`);
      await menu.click();
      await page.waitForTimeout(800);
      await overlay.getByRole('button', { name: 'Close' }).click();
      await page.waitForTimeout(700);
      check('the overlay\'s Close button closes it', (await overlay.getAttribute('data-open')) === null, '');
      await menu.click();
      await page.waitForTimeout(800);
      await overlay.locator('a[href="/portfolio"]').click();
      await page.waitForURL(`${BASE}/portfolio`);
      await settle(page, 800);
      check('a link in the overlay navigates and closes it', (await overlay.getAttribute('data-open')) === null, page.url().replace(BASE, ''));
      await menu.click();
      await page.waitForTimeout(800);
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.waitForTimeout(800);
      check('the overlay closes at 1024 px', (await overlay.getAttribute('data-open')) === null, `data-open ${await overlay.getAttribute('data-open')}`);
      await page.setViewportSize({ width: 390, height: 844 });
      // Overlay CTA, WhatsApp and phone.
      await menu.click();
      await page.waitForTimeout(800);
      const overlayTel = await overlay.locator('a[href^="tel:"]').first().getAttribute('href');
      check('the overlay carries the studio\'s phone', overlayTel === `tel:${PHONE}`, overlayTel);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(600);
      // The on-screen keyboard rule: a focused page field hides the dock.
      await page.goto(`${BASE}/contact`);
      await settle(page);
      await page.locator('main input[name="name"]').focus();
      await page.waitForTimeout(500);
      check('a focused page field hides the dock (on-screen keyboard)', (await dock.getAttribute('data-hidden')) !== null, `data-hidden ${await dock.getAttribute('data-hidden')}`);
      await ctx.close();
    }
    {
      // Footer.
      const ctx = await newContext(browser);
      trackRequests(ctx);
      const page = await ctx.newPage();
      await page.goto(`${BASE}/about`);
      await settle(page);
      const footer = page.locator('footer');
      const navLinks = await footer.locator('nav[aria-label="Footer"] a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      check('footer navigation lists the pages', MAIN_ROUTES.every((r) => navLinks.includes(r)), navLinks.join(' '));
      const tel = await footer.locator('a[href^="tel:"]').first().getAttribute('href');
      const wa = await footer.locator('a[href*="wa.me"]').first().getAttribute('href');
      const maps = await footer.locator('a[href*="google.com/maps"]').first().getAttribute('href').catch(() => null);
      check('footer contact rows: call, WhatsApp, directions', tel === `tel:${PHONE}` && wa.includes(`wa.me/${WHATSAPP}`) && !!maps, `${tel}; ${wa.split('?')[0]}; maps ${maps ? 'yes' : 'no'}`);
      const credit = footer.locator('a[href*="assamdigital"]');
      check('footer credit links out in a new tab', (await credit.count()) === 1 && (await credit.getAttribute('target')) === '_blank', await credit.getAttribute('href'));
      const mail = await footer.locator('a[href^="mailto:"]').count();
      check('no email row while no address is supplied (D-03)', mail === 0, `${mail} mailto links`);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(500);
      await footer.getByRole('button', { name: 'Back to top' }).click();
      await page.waitForTimeout(1500);
      check('"Back to top" returns to the top', (await page.evaluate(() => window.scrollY)) < 5, `scrollY ${await page.evaluate(() => window.scrollY)}`);
      await ctx.close();
    }
    {
      // Reduced motion: no curtain.
      const ctx = await newContext(browser, { reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.goto(`${BASE}/about`);
      await settle(page);
      await page.evaluate(() => {
        window.__curtain = false;
        const c = document.querySelector('.ia[data-tone="dark"][data-shell-float]:not(nav)');
        window.__poll = setInterval(() => {
          if (!c) return;
          const r = c.getBoundingClientRect();
          const s = getComputedStyle(c);
          if (s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 10 && r.top < window.innerHeight - 10) window.__curtain = true;
        }, 16);
      });
      await page.locator('nav[aria-label="Primary"] a[href="/contact"]').click();
      await page.waitForURL(`${BASE}/contact`);
      await settle(page, 600);
      const seen = await page.evaluate(() => window.__curtain);
      check('reduced motion: navigation without the curtain', !seen && (await page.locator('main h1').count()) === 1, `curtain seen: ${seen}`);
      await ctx.close();
    }

    // =====================================================================
    section('Lead sheet from every CTA family (create intercepted, nothing stored)');
    {
      const families = [
        { name: 'home-hero', route: '/', width: 1440, open: (p) => p.locator('main').getByRole('button', { name: /^start a project/i }).first(), source: 'home-hero', label: 'Home — hero' },
        { name: 'home-closing', route: '/', width: 1440, open: (p) => p.locator('main').getByRole('button', { name: /start a conversation/i }), source: 'home-closing', label: 'Home — closing' },
        { name: 'dock (phone)', route: '/about', width: 390, open: (p) => p.locator('nav[aria-label="Primary"]').getByRole('button', { name: /start a project/i }), source: 'dock-cta' },
        { name: 'dock (desktop)', route: '/expertise', width: 1440, open: (p) => p.locator('nav[aria-label="Primary"]').getByRole('button', { name: /start a project/i }).last(), source: 'dock-cta' },
        { name: 'index overlay', route: '/portfolio', width: 390, pre: async (p) => { await p.locator('nav[aria-label="Primary"] button[aria-controls="site-index"]').click(); await p.waitForTimeout(800); }, open: (p) => p.locator('nav[aria-label="Site index"]').getByRole('button', { name: /start a project/i }), source: 'dock-cta', returnsTo: { name: 'the dock\'s Menu button', selector: 'nav[aria-label="Primary"] button[aria-controls="site-index"]' } },
        { name: 'footer', route: '/contact', width: 1440, open: (p) => p.locator('footer').getByRole('button', { name: /start a project/i }), source: 'footer-cta' },
        { name: 'studio closing', route: '/about', width: 1440, open: (p) => p.locator('main').getByRole('button', { name: /talk to the studio/i }), source: 'studio-closing', label: 'Studio' },
        { name: 'expertise "Discuss this service"', route: `/expertise#${SERVICE_IDS[0]}`, width: 1440, open: (p) => p.locator('main').getByRole('button', { name: /discuss this service/i }).first(), source: `expertise-${SERVICE_IDS[0]}`, preset: true },
        { name: 'expertise chooser chip', route: '/expertise', width: 1440, open: (p) => p.locator('main').getByRole('button', { name: 'Interior Design', exact: true }).last(), source: 'expertise-closing', service: 'Interior Design', label: 'Expertise — chooser' },
        { name: 'interior design hero', route: '/interior-design', width: 1440, open: (p) => p.locator('main').getByRole('button', { name: /plan your interior/i }), source: 'interiors-hero', service: 'Interior Design' },
        { name: 'interior design closing', route: '/interior-design', width: 1440, open: (p) => p.locator('main').getByRole('button', { name: /book an interior consultation/i }), source: 'interiors-closing', service: 'Interior Design' },
        { name: 'portfolio invite tile', route: '/portfolio', width: 1440, open: (p) => p.locator('main').getByRole('button', { name: /start a project/i }), source: 'portfolio-invite' },
        { name: 'case study', route: `/portfolio/${SLUGS[0]}`, width: 1440, open: (p) => p.locator('main').getByRole('button', { name: /discuss a project like this/i }), source: `project-${SLUGS[0]}`, preset: true },
        { name: '404', route: NONSENSE, width: 1440, open: (p) => p.locator('main').getByRole('button', { name: /start a project/i }), source: 'notfound', label: 'Page not found' },
      ];
      for (const f of families) {
        const ctx = await newContext(browser, f.width === 390 ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : {});
        trackRequests(ctx);
        const page = await ctx.newPage();
        const sent = await stubCreate(page);
        await page.goto(BASE + f.route);
        await settle(page, f.route.includes('#') ? 1500 : 400);
        if (f.pre) await f.pre(page);
        const opener = f.open(page);
        await opener.scrollIntoViewIfNeeded().catch(() => {});
        await opener.click();
        const d = dialog(page);
        await d.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(700);
        const visible = await d.isVisible();
        const dockOut = (await page.locator('nav[aria-label="Primary"]').getAttribute('data-hidden')) !== null;
        const focusIn = await page.evaluate(() => !!(document.activeElement && document.activeElement.closest('[role="dialog"]')));
        const preset = visible ? await d.locator('select[name="service_interest"]').inputValue() : '';
        const presetOk = f.service ? preset === f.service : f.preset ? preset !== '' : true;
        await fillAndSend(page, '[role="dialog"]');
        const lead = sent[0] || {};
        const success = await d.getByText(/thank you|we have your enquiry|received/i).count().catch(() => 0);
        const ok = visible && dockOut && focusIn && presetOk && lead.source === f.source && (!f.label || lead.context_label === f.label) && success > 0;
        check(`${f.name} → sheet`, ok, `source ${lead.source}, service "${lead.service_interest}"${lead.context_label ? `, context "${lead.context_label}"` : ''}${dockOut ? ', dock out' : ', DOCK STILL SHOWN'}`);
        // Where focus goes when the sheet closes, for an opener that cannot
        // take it back: the overlay's button is hidden and inert by then.
        if (f.returnsTo) {
          await page.keyboard.press('Escape');
          await page.waitForTimeout(700);
          const back = await page.evaluate((selector) => {
            const a = document.activeElement;
            const lost = !a || a === document.body || a === document.documentElement;
            return {
              on: !lost && a.matches(selector),
              visible: !lost && a.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }) && a.getBoundingClientRect().height > 0,
              what: lost ? '<body>' : `<${a.tagName.toLowerCase()}> "${(a.getAttribute('aria-label') || a.textContent).trim().replace(/\s+/g, ' ').slice(0, 40)}"`,
            };
          }, f.returnsTo.selector);
          const closed = !(await d.isVisible());
          check(`${f.name} → sheet closed: focus back on ${f.returnsTo.name}`, closed && back.on && back.visible, `closed ${closed}, focus on ${back.what}${back.visible ? '' : ' (not visible)'}`);
        }
        await ctx.close();
      }
      // The inline form on /contact.
      {
        const ctx = await newContext(browser);
        trackRequests(ctx);
        const page = await ctx.newPage();
        const sent = await stubCreate(page);
        await page.goto(`${BASE}/contact`);
        await settle(page);
        await fillAndSend(page, '#enquiry');
        const lead = sent[0] || {};
        check('contact inline form', lead.source === 'contact-page', `source ${lead.source}, service "${lead.service_interest}"`);
        await ctx.close();
      }
      // Escape, focus return; draft; honeypot.
      {
        const ctx = await newContext(browser);
        trackRequests(ctx);
        const page = await ctx.newPage();
        const sent = await stubCreate(page);
        await page.goto(`${BASE}/about`);
        await settle(page);
        const opener = page.locator('main').getByRole('button', { name: /talk to the studio/i });
        await opener.scrollIntoViewIfNeeded();
        const y = await page.evaluate(() => window.scrollY);
        await opener.click();
        await dialog(page).waitFor({ state: 'visible' });
        await page.waitForTimeout(600);
        await dialog(page).locator('input[name="name"]').fill('Draft Visitor');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(700);
        const back = await page.evaluate(() => document.activeElement && document.activeElement.textContent.trim());
        const y2 = await page.evaluate(() => window.scrollY);
        check('Escape closes the sheet, focus and scroll return', !(await dialog(page).isVisible()) && /talk to the studio/i.test(back) && Math.abs(y2 - y) < 2, `focus "${back}", scroll ${y} → ${y2}`);
        await opener.click();
        await dialog(page).waitFor({ state: 'visible' });
        await page.waitForTimeout(600);
        const restored = await dialog(page).locator('input[name="name"]').inputValue();
        check('the draft is restored on reopening', restored === 'Draft Visitor', `"${restored}"`);
        // Backdrop and close button.
        await dialog(page).getByRole('button', { name: /close/i }).first().click();
        await page.waitForTimeout(700);
        check('the close button closes the sheet', !(await dialog(page).isVisible()), '');
        await opener.click();
        await dialog(page).waitFor({ state: 'visible' });
        await page.waitForTimeout(600);
        await page.mouse.click(5, 5);
        await page.waitForTimeout(700);
        check('a backdrop click closes the sheet', !(await dialog(page).isVisible()), '');
        // Honeypot.
        await opener.click();
        await dialog(page).waitFor({ state: 'visible' });
        await page.waitForTimeout(600);
        await dialog(page).locator('input[name="company_website"]').evaluate((el) => {
          const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          set.call(el, 'http://spam.example');
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        });
        const before = sent.length;
        await fillAndSend(page, '[role="dialog"]');
        const success = await dialog(page).getByText(/thank you|we have your enquiry|received/i).count();
        check('a filled honeypot shows success and sends nothing', sent.length === before && success > 0, `${sent.length - before} request(s)`);
        await ctx.close();
      }
      // Contact links.
      {
        const ctx = await newContext(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
        trackRequests(ctx);
        const page = await ctx.newPage();
        await page.goto(`${BASE}/contact`);
        await settle(page);
        const hrefs = await page.locator('main a').evaluateAll((as) => as.map((a) => a.getAttribute('href') || ''));
        const tel = hrefs.filter((h) => h === `tel:${PHONE}`).length;
        const wa = hrefs.filter((h) => h.includes(`wa.me/${WHATSAPP}`)).length;
        const dir = hrefs.filter((h) => /google\.com\/maps\/(dir|search)/.test(h)).length;
        check('/contact: call, WhatsApp and directions links', tel > 0 && wa > 0 && dir > 0, `tel ${tel}, WhatsApp ${wa}, directions ${dir}`);
        // The map loads only on demand.
        const googleBefore = [];
        page.on('request', (r) => { if (/google\./.test(new URL(r.url()).hostname)) googleBefore.push(r.url()); });
        const show = page.getByRole('button', { name: /show map/i });
        await show.scrollIntoViewIfNeeded();
        const before = googleBefore.length;
        await show.click();
        await page.waitForTimeout(1500);
        const frame = await page.locator('iframe[src*="google"]').count();
        check('the map is a facade until "Show map"', before === 0 && frame === 1, `${before} Google requests before, iframe after: ${frame}`);
        await ctx.close();
      }
    }

    // =====================================================================
    section('States');
    {
      const ctx = await newContext(browser);
      trackRequests(ctx);
      const page = await ctx.newPage();
      for (const route of [NONSENSE, UNKNOWN_SLUG]) {
        await page.goto(BASE + route);
        await settle(page);
        const s = await seo(page);
        const home = await page.locator('main a[href="/"]').count();
        const art = await page.locator('main img[alt*="404"]').count();
        check(`${route === NONSENSE ? '404' : 'unknown project'} page`, s.h1.length === 1 && /noindex/.test(s.robots) && home > 0 && art > 0, `h1 "${s.h1[0]}", ${s.robots}, home link ${home}, drawing ${art}`);
      }
      // Learn /about's own chunks, then fail and hold them.
      const chunks = new Set();
      const probe = await ctx.newPage();
      await probe.goto(`${BASE}/`);
      await settle(probe);
      const homeChunks = new Set();
      probe.context().on('request', () => {});
      const seen = await probe.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /\/static\/js\//.test(n)));
      seen.forEach((n) => homeChunks.add(new URL(n).pathname));
      probe.on('request', (r) => {
        const p = new URL(r.url()).pathname;
        if (/\/static\/js\/.*\.chunk\.js$/.test(p) && !homeChunks.has(p)) chunks.add(p);
      });
      await probe.locator('nav[aria-label="Primary"] a[href="/about"]').click();
      await probe.waitForURL(`${BASE}/about`);
      await settle(probe);
      await probe.close();
      const aboutChunks = [...chunks];
      check('learned the /about route chunks', aboutChunks.length > 0, aboutChunks.map((c) => path.basename(c)).join(', '));

      const errPage = await ctx.newPage();
      let fail = true;
      await errPage.route('**/static/js/*.chunk.js', (route) => {
        const p = new URL(route.request().url()).pathname;
        if (fail && aboutChunks.includes(p)) return route.abort();
        return route.continue();
      });
      await errPage.goto(`${BASE}/`);
      await settle(errPage);
      await errPage.locator('nav[aria-label="Primary"] a[href="/about"]').click();
      await errPage.waitForTimeout(2500);
      const alert = errPage.locator('[role="alert"]');
      const alertText = (await alert.count()) ? await alert.first().innerText() : '';
      check('a failed route chunk shows the error state', /something went wrong/i.test(alertText), alertText.split('\n')[0]);
      fail = false;
      await errPage.getByRole('button', { name: /try again/i }).click();
      await settle(errPage, 800);
      const recovered = await seo(errPage);
      check('"Try again" recovers once the chunk loads', recovered.path === '/about' && recovered.h1.length === 1 && (await errPage.locator('[role="alert"]').count()) === 0, `h1 "${recovered.h1[0]}"`);
      await errPage.close();

      const holdPage = await ctx.newPage();
      let release;
      const held = new Promise((r) => { release = r; });
      await holdPage.route('**/static/js/*.chunk.js', async (route) => {
        const p = new URL(route.request().url()).pathname;
        if (aboutChunks.includes(p)) await held;
        return route.continue();
      });
      await holdPage.goto(`${BASE}/`);
      await settle(holdPage);
      await holdPage.locator('nav[aria-label="Primary"] a[href="/about"]').click();
      await holdPage.waitForTimeout(1500);
      const busy = await holdPage.locator('[aria-busy="true"]').count();
      const busyText = busy ? await holdPage.locator('[aria-busy="true"]').first().textContent() : '';
      release();
      await settle(holdPage, 600);
      check('a slow route chunk shows the loading state, then the page', busy > 0 && /loading page/i.test(busyText) && (await holdPage.locator('main h1').count()) === 1, `aria-busy blocks ${busy}, "${busyText.trim()}"`);
      await holdPage.close();

      // Splash on first load: hold the main bundle.
      const splashPage = await ctx.newPage();
      let releaseMain;
      const mainHeld = new Promise((r) => { releaseMain = r; });
      await splashPage.route('**/static/js/main.*.js', async (route) => {
        await mainHeld;
        return route.continue();
      });
      splashPage.goto(`${BASE}/`).catch(() => {});
      await splashPage.waitForTimeout(1200);
      const splash = await splashPage.evaluate(() => {
        const el = document.getElementById('ia-initial-loader');
        return el ? getComputedStyle(el).display : 'missing';
      });
      releaseMain();
      await settle(splashPage, 600);
      const splashAfter = await splashPage.evaluate(() => {
        const el = document.getElementById('ia-initial-loader');
        return el ? getComputedStyle(el).display + (el.hidden ? ' hidden' : '') : 'removed';
      });
      check('the splash shows until the app mounts, then goes', splash !== 'none' && splash !== 'missing' && /none|hidden|removed/.test(splashAfter), `before mount ${splash}, after ${splashAfter}`);
      await splashPage.close();
      await ctx.close();

      const noJs = await newContext(browser, { javaScriptEnabled: false });
      const nj = await noJs.newPage();
      await nj.goto(`${BASE}/`);
      await nj.waitForTimeout(500);
      const noscript = await nj.evaluate(() => {
        const visible = [...document.querySelectorAll('body *')].filter((el) => {
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0 && el.children.length === 0 && el.textContent.trim();
        });
        return visible.map((el) => el.textContent.trim()).join(' | ').slice(0, 300);
      });
      const telLink = await nj.locator(`a[href="tel:${PHONE}"]`).count();
      check('without JavaScript a message and the phone number show', /javascript/i.test(noscript) && telLink > 0, noscript.slice(0, 120));
      await noJs.close();
    }

    // =====================================================================
    section('SEO layer');
    {
      const ctx = await newContext(browser);
      const page = await ctx.newPage();
      const raw = await (await page.request.get(`${BASE}/`)).text();
      const decode = (t) => (t || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
      const title = decode((raw.match(/<title>([^<]*)<\/title>/) || [])[1]);
      const blocks = (raw.match(/<script type="application\/ld\+json"/g) || []).length;
      const desc = decode((raw.match(/<meta name="description" content="([^"]*)"/) || [])[1]);
      await page.goto(`${BASE}/`);
      await settle(page);
      const live = await seo(page);
      check('static fallback for / matches the run-time title, with five JSON-LD blocks', title === live.title && blocks === 5 && desc === live.description, `"${title}", ${blocks} blocks`);
      for (const [file, type, test] of [
        ['/sitemap.xml', /xml/, (t) => {
          const locs = [...t.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
          return locs.length === MAIN_ROUTES.length + SLUGS.length && MAIN_ROUTES.every((r) => locs.includes(r)) && !locs.some((l) => /industries|admin|api/.test(l));
        }],
        ['/robots.txt', /text\/plain/, (t) => /Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/.test(t) && /Disallow: \/admin/.test(t)],
        ['/manifest.json', /json/, (t) => /IN-ARCH|In-Arch/.test(t)],
        ['/api/leads.php?action=health', /json/, (t) => /"success":true/.test(t)],
      ]) {
        const res = await page.request.get(BASE + file);
        const body = await res.text();
        const ct = res.headers()['content-type'] || '';
        check(`${file} is served`, res.status() === 200 && type.test(ct) && test(body), `${res.status()} ${ct}${file === '/sitemap.xml' ? `, ${(body.match(/<loc>/g) || []).length} URLs` : ''}`);
      }
      await ctx.close();
    }

    // =====================================================================
    section('Surface separation');
    {
      const buildDir = path.join(ROOT, 'build', 'static');
      const legacy = /dulcey|dulecy|Archivo|Instrument Serif|d5192e/i;
      const adminOnly = [];
      for (const dir of ['js', 'css']) {
        const d = path.join(buildDir, dir);
        if (!fs.existsSync(d)) continue;
        for (const f of fs.readdirSync(d)) {
          if (!/\.(js|css)$/.test(f)) continue;
          if (legacy.test(fs.readFileSync(path.join(d, f), 'utf8'))) adminOnly.push(`/static/${dir}/${f}`);
        }
      }
      const leaked = [...publicRequests].filter((u) => adminOnly.includes(u.split('?')[0]));
      check(
        'no chunk carrying the previous brand or admin styling is requested on the public site',
        adminOnly.length > 0 && leaked.length === 0,
        `${adminOnly.length} such chunks in build/, ${publicRequests.size} distinct public JS/CSS requests, ${leaked.length} overlap${leaked.length ? `: ${leaked.join(', ')}` : ''}`
      );
    }

    section('Page errors');
    check('no uncaught page errors during the walk', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | ') || 'none');
  } catch (err) {
    check('walk completed', false, err.message.split('\n')[0]);
  } finally {
    await browser.close();
  }

  const passed = results.filter((r) => r.ok).length;
  console.log(`\n${passed}/${results.length} checks passed`);
  ensureDir(OUT);
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 2));
  process.exit(passed === results.length ? 0 : 1);
})();
