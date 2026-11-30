#!/usr/bin/env node
/* ============================================
   Performance check — scripts/qa/perf-check.js (prompt 18)
   --------------------------------------------
   node scripts/qa/perf-check.js [--base http://127.0.0.1:8080]
                                 [--routes /,/about,…] [--runs 3]
                                 [--dpr 3] [--no-gzip] [--no-throttle]
                                 [--no-interactions] [--lighthouse]

   Loads each route cold (a fresh browser context: empty cache, no service
   worker) at 390 × 844 with touch, on "Fast 4G" (165 ms round trip,
   8.1 Mbit/s down, 1.35 Mbit/s up — Chrome DevTools' preset) and 4× CPU
   throttling through a CDP session, and measures:

   - LCP, and which element it was (the Largest Contentful Paint API), plus
     the render time of the first-screen photograph (`elementtiming`, set by
     the Picture primitive on a priority image);
   - CLS over a full scroll to the bottom of the page (session windows of
     1 s / 5 s, as web-vitals computes it);
   - TBT: the blocking part (> 50 ms) of every long task between First
     Contentful Paint and the end of the load (the network quiet and no long
     task for 3 s);
   - the JavaScript and CSS the first render requested, as gzip bytes
     (main bundle; the largest other chunk; all CSS), the fonts (files,
     bytes, which of them were preloaded), the largest first-screen image,
     and every third-party request;
   - the interactions: open the index overlay and the lead sheet (every
     route, from the dock), toggle an accordion (/expertise,
     /interior-design) and change the portfolio filter (/portfolio) — each
     the longest Event Timing entry of the interaction (input delay +
     processing + presentation), i.e. its INP contribution.

   Each route runs `--runs` times (default 3); the table shows the median
   of each metric and the script exits 1 when a median is over budget.

   Compression. PHP's built-in server sends files uncompressed, while the
   production Apache host gzips text (public/.htaccess, mod_deflate). By
   default the script therefore puts a small gzip front in front of the PHP
   server — it forwards every request unchanged and gzips text responses as
   mod_deflate would — so transfer times match production. `--no-gzip`
   measures the PHP server directly (pessimistic). Byte budgets are always
   computed as gzip sizes of the served files, whichever mode runs.

   `--lighthouse` also runs Lighthouse's mobile preset on each route as a
   second opinion when the `lighthouse` CLI is installed; it is not a
   project dependency, and its absence is reported, not an error.

   Output: a table on stdout and qa-artifacts/perf/perf-check.json.
   ============================================ */

const fs = require('fs');
const http = require('http');
const path = require('path');
const zlib = require('zlib');
const { execFileSync } = require('child_process');
const { ARTIFACTS, parseArgs, requirePlaywright, projectSamples, list, ensureDir, trackNetwork } = require('./_shared');

const { chromium } = requirePlaywright();

const args = parseArgs();
const BASE = String(args.base && args.base !== true ? args.base : 'http://127.0.0.1:8080').replace(/\/$/, '');
const RUNS = Math.max(1, Number(args.runs) || 3);
const DPR = Number(args.dpr) || 3;
const GZIP_FRONT = !args['no-gzip'];
const THROTTLE = !args['no-throttle'];
const INTERACTIONS = !args['no-interactions'];
const OUT_DIR = path.join(ARTIFACTS, 'perf');

/* ---------- Conditions ---------- */
const VIEWPORT = { width: 390, height: 844 };
// Chrome DevTools "Fast 4G": 60 ms × 2.75 latency, 9 / 1.5 Mbit/s × 0.9.
const FAST_4G = {
  offline: false,
  latency: 165,
  downloadThroughput: (9 * 1000 * 1000 * 0.9) / 8,
  uploadThroughput: (1.5 * 1000 * 1000 * 0.9) / 8,
  connectionType: 'cellular4g',
};
const CPU_RATE = 4;

/* ---------- Budgets (prompt 18, Part B) ---------- */
const KB = 1024;
const BUDGET = {
  lcp: 2500,
  cls: 0.05,
  inp: 200,
  tbt: 200,
  mainJs: 120 * KB,
  chunkJs: 30 * KB,
  css: 25 * KB,
  fontFiles: 3,
  fontBytes: 180 * KB,
  preloadFiles: 2,
  preloadBytes: 95 * KB,
  firstImage: 140 * KB,
  thirdParty: 0,
};

/* ---------- Routes ---------- */
const defaultRoutes = () => {
  const first = projectSamples()[0];
  return ['/', '/about', '/expertise', '/interior-design', '/portfolio', first ? `/portfolio/${first.slug}` : null, '/contact'].filter(
    Boolean
  );
};
const ROUTES = list(args.routes, defaultRoutes().join(','));

/* ---------- Helpers ---------- */
const median = (values) => {
  const v = values.filter((x) => typeof x === 'number' && !Number.isNaN(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
};
const kb = (bytes) => (bytes == null ? '–' : `${(bytes / KB).toFixed(1)}`);
const ms = (value) => (value == null ? '–' : String(Math.round(value)));
const pad = (s, n) => String(s).padEnd(n);
const lpad = (s, n) => String(s).padStart(n);

/** gzip size of a served file (as `gzip -c` / mod_deflate's default level). */
const gzipCache = new Map();
const gzipSize = (url) => {
  if (gzipCache.has(url)) return gzipCache.get(url);
  const p = new Promise((resolve) => {
    const target = new URL(url);
    const direct = `${BASE}${target.pathname}${target.search}`;
    http
      .get(direct, { headers: { 'accept-encoding': 'identity' } }, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve(zlib.gzipSync(Buffer.concat(chunks), { level: 6 }).length));
      })
      .on('error', () => resolve(null));
  });
  gzipCache.set(url, p);
  return p;
};

/* ---------- The gzip front (mod_deflate stand-in) ---------- */
const COMPRESSIBLE = /^(text\/(html|css|plain|xml|javascript)|application\/(javascript|json|xml)|image\/svg\+xml)/i;
const startGzipFront = () =>
  new Promise((resolve, reject) => {
    const upstream = new URL(BASE);
    const server = http.createServer((req, res) => {
      const headers = { ...req.headers, host: upstream.host, 'accept-encoding': 'identity' };
      const proxied = http.request(
        { hostname: upstream.hostname, port: upstream.port || 80, method: req.method, path: req.url, headers },
        (up) => {
          const type = up.headers['content-type'] || '';
          const wantsGzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
          const outHeaders = { ...up.headers };
          if (wantsGzip && COMPRESSIBLE.test(type) && !up.headers['content-encoding']) {
            delete outHeaders['content-length'];
            outHeaders['content-encoding'] = 'gzip';
            outHeaders.vary = 'Accept-Encoding';
            res.writeHead(up.statusCode, outHeaders);
            up.pipe(zlib.createGzip({ level: 6 })).pipe(res);
          } else {
            res.writeHead(up.statusCode, outHeaders);
            up.pipe(res);
          }
        }
      );
      proxied.on('error', (err) => {
        res.writeHead(502);
        res.end(String(err));
      });
      req.pipe(proxied);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });

/* ---------- In-page observers (installed before any script runs) ---------- */
const OBSERVERS = () => {
  const store = { lcp: [], shifts: [], long: [], fcp: null, elements: [], events: [] };
  window.__perf = store;
  const describe = (el) => {
    if (!el) return null;
    const img = el.tagName === 'IMG' ? el : null;
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    return {
      tag: el.tagName.toLowerCase(),
      id: el.id || '',
      cls: typeof el.className === 'string' ? el.className.split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '',
      src: img ? (img.currentSrc || img.src || '').replace(/^.*\/\/[^/]+/, '') : '',
      text: img ? '' : text.slice(0, 48),
    };
  };
  const observe = (type, fn, extra) => {
    try {
      new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true, ...extra });
    } catch (e) {
      /* unsupported */
    }
  };
  observe('largest-contentful-paint', (e) =>
    store.lcp.push({ t: e.renderTime || e.loadTime || e.startTime, size: e.size, url: (e.url || '').replace(/^.*\/\/[^/]+/, ''), el: describe(e.element) })
  );
  observe('layout-shift', (e) =>
    store.shifts.push({
      t: e.startTime,
      value: e.value,
      input: e.hadRecentInput,
      sources: (e.sources || []).slice(0, 3).map((s) => describe(s.node)),
    })
  );
  observe('longtask', (e) => store.long.push({ t: e.startTime, d: e.duration }));
  observe('paint', (e) => {
    if (e.name === 'first-contentful-paint') store.fcp = e.startTime;
  });
  observe('element', (e) => store.elements.push({ id: e.identifier, t: e.renderTime || e.loadTime, url: (e.url || '').replace(/^.*\/\/[^/]+/, '') }));
  observe('event', (e) => store.events.push({ name: e.name, t: e.startTime, d: e.duration, id: e.interactionId || 0 }), { durationThreshold: 16 });
};

/** CLS as web-vitals computes it: the largest session window (gap ≤ 1 s, span ≤ 5 s). */
const clsOf = (shifts) => {
  let best = 0;
  let cur = 0;
  let first = 0;
  let last = 0;
  shifts
    .filter((s) => !s.input)
    .sort((a, b) => a.t - b.t)
    .forEach((s) => {
      if (cur && s.t - last < 1000 && s.t - first < 5000) {
        cur += s.value;
        last = s.t;
      } else {
        cur = s.value;
        first = s.t;
        last = s.t;
      }
      best = Math.max(best, cur);
    });
  return best;
};

/* ---------- One cold load of one route ---------- */
const measure = async (browser, base, route) => {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: DPR,
    isMobile: true,
    hasTouch: true,
  });
  await context.addInitScript(OBSERVERS);
  const page = await context.newPage();
  const waitQuiet = trackNetwork(page);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  if (THROTTLE) {
    await cdp.send('Network.emulateNetworkConditions', FAST_4G);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_RATE });
  }

  // Every request, with its phase ('load' until the load measurement ends).
  const requests = new Map();
  let phase = 'load';
  cdp.on('Network.requestWillBeSent', (e) => {
    if (!requests.has(e.requestId)) requests.set(e.requestId, { url: e.request.url, type: e.type, phase, bytes: 0, status: 0 });
  });
  cdp.on('Network.responseReceived', (e) => {
    const r = requests.get(e.requestId);
    if (r) {
      r.status = e.response.status;
      r.mime = e.response.mimeType;
      r.type = e.type || r.type;
    }
  });
  cdp.on('Network.loadingFinished', (e) => {
    const r = requests.get(e.requestId);
    if (r) r.bytes = e.encodedDataLength;
  });

  const url = `${base}${route}`;
  const origin = new URL(url).origin;
  await page.goto(url, { waitUntil: 'load', timeout: 90000 });
  await waitQuiet({ quietMs: 1000, timeout: 45000 });
  // The end of the load: no long task for 3 s (cap 15 s).
  const settleStart = Date.now();
  for (;;) {
    const lastLong = await page.evaluate(() => {
      const l = window.__perf.long;
      return l.length ? l[l.length - 1].t + l[l.length - 1].d : 0;
    });
    const now = await page.evaluate(() => performance.now());
    if (now - lastLong > 3000 || Date.now() - settleStart > 15000) break;
    await page.waitForTimeout(500);
  }

  const load = await page.evaluate(() => {
    const p = window.__perf;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const firstScreen = Array.from(document.images)
      .filter((img) => {
        const r = img.getBoundingClientRect();
        return img.currentSrc && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
      })
      .map((img) => img.currentSrc);
    const preloadFonts = Array.from(document.querySelectorAll('link[rel="preload"][as="font"]')).map((l) => l.href);
    return {
      fcp: p.fcp,
      lcp: p.lcp.length ? p.lcp[p.lcp.length - 1] : null,
      hero: p.elements.find((e) => e.id === 'priority-image') || null,
      long: p.long.slice(),
      firstScreen,
      preloadFonts,
      h1: (document.querySelector('h1') || {}).textContent || '',
    };
  });
  const tbt = load.long
    .filter((t) => load.fcp != null && t.t + t.d > load.fcp)
    .reduce((sum, t) => sum + Math.max(0, t.d - 50), 0);

  // Bytes of the first render.
  phase = 'scroll';
  const loadReqs = [...requests.values()].filter((r) => r.phase === 'load');
  const sameOrigin = (u) => {
    try {
      return new URL(u).origin === origin;
    } catch (e) {
      return true;
    }
  };
  const thirdParty = loadReqs.filter((r) => /^https?:/.test(r.url) && !sameOrigin(r.url)).map((r) => r.url);
  const scripts = loadReqs.filter((r) => sameOrigin(r.url) && /\/static\/js\/.+\.js$/.test(new URL(r.url).pathname));
  const styles = loadReqs.filter((r) => sameOrigin(r.url) && /\.css$/.test(new URL(r.url).pathname));
  const fonts = loadReqs.filter((r) => r.type === 'Font' || /\.woff2?$/.test(r.url));
  const mainScript = scripts.find((r) => /\/main\.[^/]+\.js$/.test(r.url));
  const chunkSizes = await Promise.all(
    scripts.filter((r) => r !== mainScript).map(async (r) => ({ url: new URL(r.url).pathname, gz: await gzipSize(r.url) }))
  );
  const mainGz = mainScript ? await gzipSize(mainScript.url) : null;
  const cssGz = (await Promise.all(styles.map((r) => gzipSize(r.url)))).reduce((a, b) => a + (b || 0), 0);
  const fontBytes = fonts.reduce((a, r) => a + r.bytes, 0);
  const preloadBytes = fonts.filter((r) => load.preloadFonts.includes(r.url)).reduce((a, r) => a + r.bytes, 0);
  const imageBytes = (u) => {
    const r = loadReqs.find((q) => q.url === u) || [...requests.values()].find((q) => q.url === u);
    return r ? r.bytes : 0;
  };
  const firstImages = load.firstScreen.map((u) => ({ url: new URL(u).pathname, bytes: imageBytes(u) }));
  const firstImage = firstImages.sort((a, b) => b.bytes - a.bytes)[0] || null;

  // CLS over a full scroll, then back to the top.
  await page.evaluate(async () => {
    const step = Math.round(window.innerHeight * 0.6);
    const pause = (t) => new Promise((r) => setTimeout(r, t));
    let last = -1;
    for (let i = 0; i < 200; i += 1) {
      window.scrollBy(0, step);
      await pause(250);
      const y = window.scrollY;
      if (y === last) break;
      last = y;
    }
    await pause(1500);
  });
  await waitQuiet({ quietMs: 800, timeout: 30000 });
  const shifts = await page.evaluate(() => window.__perf.shifts.slice());
  const cls = clsOf(shifts);
  const worstShifts = shifts
    .filter((s) => !s.input && s.value > 0.001)
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);

  // Interactions.
  const interactions = {};
  if (INTERACTIONS) {
    phase = 'interaction';
    const timeIt = async (name, act) => {
      const before = await page.evaluate(() => performance.now());
      const ok = await act();
      if (!ok) return;
      await page.waitForTimeout(1200);
      const worst = await page.evaluate(
        (t0) => window.__perf.events.filter((e) => e.t >= t0 && e.id > 0).reduce((m, e) => Math.max(m, e.d), 0),
        before
      );
      interactions[name] = worst || null;
    };
    const tapVisible = async (locator) => {
      const el = locator.first();
      if (!(await el.count())) return false;
      await el.scrollIntoViewIfNeeded();
      await page.waitForTimeout(600);
      await el.tap();
      return true;
    };
    const dock = page.locator('nav[aria-label="Primary"]');
    await timeIt('overlay', () => tapVisible(dock.locator('button[aria-controls]')));
    if (interactions.overlay !== undefined) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(1200);
    }
    const ctaLabel = route === '/contact' ? null : /start a project/i;
    if (ctaLabel) {
      await timeIt('modal', () => tapVisible(dock.getByRole('button', { name: ctaLabel })));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(1200);
    }
    if (route === '/expertise' || route === '/interior-design') {
      await timeIt('accordion', () => tapVisible(page.locator('main [data-accordion-header][aria-expanded="false"]').last()));
    }
    if (route === '/portfolio') {
      await timeIt('filter', () => tapVisible(page.locator('main [data-portfolio-bar] button[aria-pressed="false"]')));
    }
  }

  await context.close();
  return {
    route,
    fcp: load.fcp,
    lcp: load.lcp ? load.lcp.t : null,
    lcpElement: load.lcp ? load.lcp.el || { src: load.lcp.url } : null,
    lcpUrl: load.lcp ? load.lcp.url : '',
    hero: load.hero ? load.hero.t : null,
    tbt,
    cls,
    worstShifts,
    mainGz,
    chunks: chunkSizes,
    maxChunkGz: chunkSizes.reduce((m, c) => Math.max(m, c.gz || 0), 0),
    cssGz,
    fontFiles: fonts.length,
    fontBytes,
    fontList: fonts.map((r) => ({ url: new URL(r.url).pathname, bytes: r.bytes, preloaded: load.preloadFonts.includes(r.url) })),
    preloadFiles: load.preloadFonts.length,
    preloadBytes,
    firstImage,
    thirdParty,
    failed: loadReqs.filter((r) => r.status >= 400).map((r) => `${r.status} ${r.url}`),
    interactions,
  };
};

const describeEl = (el) => {
  if (!el) return '–';
  if (el.src) return `img ${path.basename(el.src)}`;
  const id = el.id ? `#${el.id}` : '';
  return `${el.tag}${id} “${el.text}”`.slice(0, 60);
};

/* ---------- Lighthouse (optional second opinion) ---------- */
const runLighthouse = (base, routes) => {
  let bin = null;
  try {
    execFileSync('lighthouse', ['--version'], { stdio: 'ignore' });
    bin = 'lighthouse';
  } catch (e) {
    console.log('\nLighthouse: not installed in this session — skipped (it is optional).');
    return null;
  }
  const out = {};
  routes.forEach((route) => {
    try {
      const json = execFileSync(
        bin,
        [`${base}${route}`, '--quiet', '--output=json', '--only-categories=performance', `--chrome-flags=--headless=new --no-sandbox`],
        { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
      );
      const report = JSON.parse(json);
      out[route] = {
        score: Math.round(report.categories.performance.score * 100),
        lcp: report.audits['largest-contentful-paint'].numericValue,
        tbt: report.audits['total-blocking-time'].numericValue,
        cls: report.audits['cumulative-layout-shift'].numericValue,
      };
    } catch (err) {
      out[route] = { error: String(err.message || err).split('\n')[0] };
    }
  });
  return out;
};

/* ---------- Main ---------- */
(async () => {
  ensureDir(OUT_DIR);
  let front = null;
  let base = BASE;
  if (GZIP_FRONT) {
    front = await startGzipFront();
    base = `http://127.0.0.1:${front.address().port}`;
  }
  console.log(
    `perf-check: ${ROUTES.length} routes × ${RUNS} cold loads at ${VIEWPORT.width} × ${VIEWPORT.height} @${DPR}x, ` +
      (THROTTLE ? `Fast 4G + ${CPU_RATE}× CPU` : 'no throttling') +
      (GZIP_FRONT ? `, gzip front → ${BASE}` : `, direct (uncompressed) ${BASE}`)
  );

  const browser = await chromium.launch();
  const results = [];
  for (const route of ROUTES) {
    const runs = [];
    for (let i = 0; i < RUNS; i += 1) {
      try {
        runs.push(await measure(browser, base, route));
        process.stdout.write('.');
      } catch (err) {
        process.stdout.write('x');
        runs.push({ route, error: String(err.message || err).split('\n')[0] });
      }
    }
    const ok = runs.filter((r) => !r.error);
    const pick = (key) => median(ok.map((r) => r[key]));
    const lcpRun = ok.slice().sort((a, b) => a.lcp - b.lcp)[Math.floor(ok.length / 2)] || {};
    const inter = {};
    ['overlay', 'modal', 'accordion', 'filter'].forEach((name) => {
      const v = median(ok.map((r) => r.interactions[name]));
      if (v != null) inter[name] = v;
    });
    results.push({
      route,
      runs,
      lcp: pick('lcp'),
      lcpElement: lcpRun.lcpElement,
      hero: pick('hero'),
      fcp: pick('fcp'),
      tbt: pick('tbt'),
      cls: pick('cls'),
      mainGz: pick('mainGz'),
      maxChunkGz: pick('maxChunkGz'),
      cssGz: pick('cssGz'),
      fontFiles: pick('fontFiles'),
      fontBytes: pick('fontBytes'),
      preloadFiles: pick('preloadFiles'),
      preloadBytes: pick('preloadBytes'),
      firstImage: lcpRun.firstImage || null,
      firstImageBytes: median(ok.map((r) => (r.firstImage ? r.firstImage.bytes : 0))),
      thirdParty: [...new Set(ok.flatMap((r) => r.thirdParty))],
      failed: [...new Set(ok.flatMap((r) => r.failed))],
      interactions: inter,
      errors: runs.filter((r) => r.error).map((r) => r.error),
    });
  }
  await browser.close();
  if (front) front.close();
  process.stdout.write('\n\n');

  /* ---------- Report ---------- */
  const fails = [];
  const check = (route, name, value, limit, fmt = (v) => v) => {
    if (value != null && value > limit) fails.push(`${route}: ${name} ${fmt(value)} > ${fmt(limit)}`);
  };
  const header =
    `${pad('route', 34)}${lpad('LCP', 6)} ${pad('LCP element', 44)}${lpad('photo', 6)}${lpad('CLS', 7)}${lpad('TBT', 6)}` +
    `${lpad('main', 7)}${lpad('chunk', 7)}${lpad('css', 6)}${lpad('fonts', 11)}${lpad('preld', 11)}${lpad('img1', 7)}${lpad('3rd', 4)}`;
  console.log(header);
  console.log('-'.repeat(header.length));
  results.forEach((r) => {
    console.log(
      `${pad(r.route, 34)}${lpad(ms(r.lcp), 6)} ${pad(describeEl(r.lcpElement), 44)}${lpad(ms(r.hero), 6)}` +
        `${lpad(r.cls == null ? '–' : r.cls.toFixed(3), 7)}${lpad(ms(r.tbt), 6)}` +
        `${lpad(kb(r.mainGz), 7)}${lpad(kb(r.maxChunkGz), 7)}${lpad(kb(r.cssGz), 6)}` +
        `${lpad(`${r.fontFiles}/${kb(r.fontBytes)}`, 11)}${lpad(`${r.preloadFiles}/${kb(r.preloadBytes)}`, 11)}` +
        `${lpad(kb(r.firstImageBytes), 7)}${lpad(r.thirdParty.length, 4)}`
    );
    check(r.route, 'LCP', r.lcp, BUDGET.lcp, (v) => `${Math.round(v)} ms`);
    check(r.route, 'CLS', r.cls, BUDGET.cls, (v) => v.toFixed(3));
    check(r.route, 'TBT', r.tbt, BUDGET.tbt, (v) => `${Math.round(v)} ms`);
    check(r.route, 'main JS', r.mainGz, BUDGET.mainJs, (v) => `${kb(v)} KB gzip`);
    check(r.route, 'route chunk', r.maxChunkGz, BUDGET.chunkJs, (v) => `${kb(v)} KB gzip`);
    check(r.route, 'CSS', r.cssGz, BUDGET.css, (v) => `${kb(v)} KB gzip`);
    check(r.route, 'font files', r.fontFiles, BUDGET.fontFiles);
    check(r.route, 'font bytes', r.fontBytes, BUDGET.fontBytes, (v) => `${kb(v)} KB`);
    check(r.route, 'preloaded fonts', r.preloadFiles, BUDGET.preloadFiles);
    check(r.route, 'preloaded font bytes', r.preloadBytes, BUDGET.preloadBytes, (v) => `${kb(v)} KB`);
    check(r.route, 'first-screen image', r.firstImageBytes, BUDGET.firstImage, (v) => `${kb(v)} KB`);
    check(r.route, 'third-party requests', r.thirdParty.length, BUDGET.thirdParty);
    if (r.failed.length) fails.push(`${r.route}: failed requests ${r.failed.join(', ')}`);
    if (r.errors.length) fails.push(`${r.route}: ${r.errors.length} run(s) errored — ${r.errors[0]}`);
  });
  console.log(
    `\nBudgets: LCP ≤ ${BUDGET.lcp} ms · CLS ≤ ${BUDGET.cls} · TBT ≤ ${BUDGET.tbt} ms · main ≤ ${kb(BUDGET.mainJs)} KB · ` +
      `chunk ≤ ${kb(BUDGET.chunkJs)} KB · CSS ≤ ${kb(BUDGET.css)} KB (gzip) · fonts ≤ ${BUDGET.fontFiles} files / ${kb(BUDGET.fontBytes)} KB, ` +
      `≤ ${BUDGET.preloadFiles} preloaded / ${kb(BUDGET.preloadBytes)} KB · first-screen image ≤ ${kb(BUDGET.firstImage)} KB · no third party.` +
      `\n"photo" is the first-screen photograph's render time (Element Timing); medians of ${RUNS} run(s).`
  );

  if (INTERACTIONS) {
    console.log(`\n${pad('route', 34)}${lpad('overlay', 9)}${lpad('modal', 8)}${lpad('accordion', 11)}${lpad('filter', 8)}   (ms, INP ≤ ${BUDGET.inp})`);
    results.forEach((r) => {
      const i = r.interactions;
      console.log(`${pad(r.route, 34)}${lpad(ms(i.overlay), 9)}${lpad(ms(i.modal), 8)}${lpad(ms(i.accordion), 11)}${lpad(ms(i.filter), 8)}`);
      Object.entries(i).forEach(([name, v]) => check(r.route, `INP (${name})`, v, BUDGET.inp, (x) => `${Math.round(x)} ms`));
    });
  }

  let lighthouse = null;
  if (args.lighthouse) lighthouse = runLighthouse(BASE, ROUTES);
  if (lighthouse) {
    console.log('\nLighthouse (mobile preset, second opinion):');
    Object.entries(lighthouse).forEach(([route, v]) =>
      console.log(
        `  ${pad(route, 32)} ${v.error ? v.error : `score ${v.score} · LCP ${ms(v.lcp)} ms · TBT ${ms(v.tbt)} ms · CLS ${v.cls.toFixed(3)}`}`
      )
    );
  }

  fs.writeFileSync(
    path.join(OUT_DIR, 'perf-check.json'),
    JSON.stringify(
      { date: new Date().toISOString(), base: BASE, gzipFront: GZIP_FRONT, throttle: THROTTLE, dpr: DPR, runs: RUNS, budget: BUDGET, results, lighthouse },
      null,
      2
    )
  );

  if (fails.length) {
    console.log(`\nOVER BUDGET (${fails.length}):`);
    fails.forEach((f) => console.log(`  ✗ ${f}`));
    process.exit(1);
  }
  console.log('\nAll budgets met.');
})().catch((err) => {
  console.error(err);
  process.exit(2);
});
