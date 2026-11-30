#!/usr/bin/env node
/* ============================================
   Public-site check — scripts/qa/public-check.js
   --------------------------------------------
   node scripts/qa/public-check.js [--base http://127.0.0.1:8080]
                                   [--routes /,/about,…]
                                   [--widths 360,390,768,1024,1280,1440,1920]
                                   [--matrix full] [--viewports 390x844,844x390]
                                   [--concurrency 3] [--focus] [--no-screenshots]

   Default: every route × the seven reference widths (900 px tall; touch
   emulated at ≤ 768 px), plus 390 and 1440 with reduced motion.

   --matrix full (prompt 17): the device matrix — 16 viewports from
   320 × 568 to 2560 × 1440, each at its real height. Phones, landscape
   phones and tablets (1024 × 768 included) run with touch emulated (coarse
   pointer, no hover); laptops and desktops with a classic 15 px scrollbar,
   as on Windows. Routes: every public route, plus a filtered portfolio and
   three case studies (one, two and three photographs). Reduced motion is
   repeated at 390 × 844 and 1440 × 900. Screenshots (full page, and the
   first screen) go to qa-artifacts/responsive/.
   --viewports picks matrix viewports by size (implies the matrix).

   For every run it loads the page, waits for network idle and fonts,
   scrolls to the bottom and back so lazy content mounts, then fails on:
   - any console.error or uncaught page error;
   - any same-origin request that returns ≥ 400 (or fails outright);
   - horizontal overflow of the document (scrollWidth > clientWidth);
   - any element that extends past the viewport's left or right edge and is
     not contained by a scroller or a clipping box of its own (the public
     document clips overflow at <html> and <main>, which would otherwise
     hide it from scrollWidth);
   - any serious / critical axe violation (wcag2a, wcag2aa, wcag21aa, wcag22aa);
   - visible text smaller than 12 px;
   - with touch: any visible link or button inside `.ia` smaller than
     44 × 44 CSS px (links inside running text are exempt, as WCAG allows),
     or two such targets less than 8 px apart, unless both measure ≥ 48 px
     across the gap (full-width rows and large buttons);
   - at the end of the page, text under the visible dock.
   --focus also tabs through the page (up to 150 stops) and fails on any
   focused control the visible dock covers.
   Exit code 1 on any failure.
   ============================================ */

const path = require('path');
const {
  ROOT,
  ARTIFACTS,
  NOT_FOUND_PATH,
  parseArgs,
  requirePlaywright,
  publicRoutes,
  projectSamples,
  list,
  slug,
  ensureDir,
  trackNetwork,
} = require('./_shared');

const { chromium } = requirePlaywright();

const args = parseArgs();
const BASE = String(args.base && args.base !== true ? args.base : 'http://127.0.0.1:8080').replace(/\/$/, '');
const AXE_PATH = path.join(ROOT, 'node_modules', 'axe-core', 'axe.min.js');
const CONCURRENCY = Math.max(1, Number(args.concurrency) || 1);
const FOCUS_WALK = Boolean(args.focus);
const SCREENSHOTS = !args['no-screenshots'];
/** WCAG 1.4.12: the text-spacing overrides a user stylesheet may force. */
const TEXT_SPACING = Boolean(args['text-spacing']);
const TEXT_SPACING_CSS =
  '*, *::before, *::after { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } ' +
  'p { margin-bottom: 2em !important; }';

/* ---------- The device matrix (prompt 17) ---------- */
const MATRIX = [
  { cls: 'small phone', w: 320, h: 568, touch: true },
  { cls: 'small phone', w: 360, h: 640, touch: true },
  { cls: 'small phone', w: 360, h: 800, touch: true },
  { cls: 'phone', w: 390, h: 844, touch: true },
  { cls: 'phone', w: 412, h: 915, touch: true },
  { cls: 'phone', w: 430, h: 932, touch: true },
  { cls: 'phone, landscape', w: 640, h: 360, touch: true },
  { cls: 'phone, landscape', w: 844, h: 390, touch: true },
  { cls: 'tablet', w: 768, h: 1024, touch: true },
  { cls: 'tablet', w: 820, h: 1180, touch: true },
  { cls: 'tablet', w: 1024, h: 768, touch: true },
  { cls: 'laptop', w: 1280, h: 720, touch: false },
  { cls: 'laptop', w: 1280, h: 800, touch: false },
  { cls: 'desktop', w: 1440, h: 900, touch: false },
  { cls: 'desktop', w: 1920, h: 1080, touch: false },
  { cls: 'very wide', w: 2560, h: 1440, touch: false },
].map((v) => ({ ...v, label: `${v.w}x${v.h}`, classicScrollbar: !v.touch }));

const pickViewports = (value) =>
  list(value, '').map((s) => {
    const v = MATRIX.find((m) => m.label === s);
    if (!v) {
      const [w, h] = s.split('x').map(Number);
      if (!w || !h) throw new Error(`unknown viewport "${s}" (use WxH)`);
      return { cls: 'custom', w, h, touch: w <= 1024, label: s, classicScrollbar: w > 1024 };
    }
    return v;
  });

/** Every public route, plus a filtered portfolio and case studies with one, two and three photographs. */
const matrixRoutes = () => {
  const base = publicRoutes().filter((r) => r !== '/__lab' && r !== '/industries' && !r.startsWith('/portfolio/'));
  const projects = projectSamples();
  const studies = [1, 2, 3]
    .map((n) => projects.find((p) => p.photos === n))
    .filter(Boolean)
    .map((p) => `/portfolio/${p.slug}`);
  const categories = [...new Set(projects.map((p) => p.category))];
  const filter = categories.length > 1 ? [`/portfolio?category=${categories[categories.length - 1]}`] : [];
  const out = [];
  base.forEach((r) => {
    if (r === NOT_FOUND_PATH) return;
    out.push(r);
    if (r === '/portfolio') out.push(...filter, ...studies);
  });
  out.push(NOT_FOUND_PATH);
  return out;
};

const MATRIX_MODE = args.matrix === 'full' || Boolean(args.viewports);
let VIEWPORTS;
let REDUCED;
let ROUTES;
let OUT;
if (MATRIX_MODE) {
  VIEWPORTS = args.viewports ? pickViewports(args.viewports) : MATRIX;
  REDUCED = VIEWPORTS.filter((v) => v.label === '390x844' || v.label === '1440x900');
  ROUTES = list(args.routes, matrixRoutes().join(','));
  OUT = path.join(ARTIFACTS, 'responsive');
} else {
  const widths = list(args.widths, '360,390,768,1024,1280,1440,1920').map(Number);
  VIEWPORTS = widths.map((w) => ({ cls: 'reference', w, h: 900, touch: w <= 768, label: String(w), classicScrollbar: false }));
  REDUCED = VIEWPORTS.filter((v) => v.w === 390 || v.w === 1440);
  ROUTES = list(args.routes, publicRoutes().join(','));
  OUT = path.join(ARTIFACTS, 'public');
}

const origin = new URL(BASE).origin;

const settle = (page, ms) => page.waitForTimeout(ms);

/** Wait until the route's own content has replaced the loading state (lazy routes). */
const routeReady = (page) =>
  page
    .waitForFunction(() => document.querySelector('main') && !document.querySelector('main [aria-busy="true"]'), null, {
      timeout: 15000,
    })
    .catch(() => {});

/**
 * Scroll down in viewport steps (so lazy content and reveals mount) and end
 * at the very bottom: the page can still grow while it is scrolled, so the
 * end is re-measured until the scroll position really is the last one.
 */
const scrollThrough = async (page) => {
  let y = 0;
  for (let guard = 0; guard < 120; guard += 1) {
    const { height, inner } = await page.evaluate(() => ({
      height: document.documentElement.scrollHeight,
      inner: window.innerHeight,
    }));
    if (y >= height - inner) break;
    y = Math.min(y + Math.round(inner * 0.8), height - inner);
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await settle(page, 120);
  }
  for (let guard = 0; guard < 10; guard += 1) {
    await settle(page, 300);
    const atEnd = await page.evaluate(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY >= max - 1) return true;
      window.scrollTo(0, max);
      return false;
    });
    if (atEnd) break;
  }
  await settle(page, 200);
};

/* ============================================
   In-page inspections (serialised into the page by page.evaluate)
   ============================================ */

function inspectPage({ touch }) {
  const describe = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += `#${el.id}`;
    const raw = typeof el.className === 'string' ? el.className : el.getAttribute('class') || '';
    const cls = raw.trim().split(/\s+/).filter(Boolean).slice(0, 2);
    if (cls.length) s += `.${cls.join('.')}`;
    const label = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return label ? `${s} "${label}"` : s;
  };
  const isVisible = (el) =>
    typeof el.checkVisibility === 'function'
      ? el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true })
      : el.offsetParent !== null;
  const visuallyHidden = (el) => Boolean(el.closest('.ia-visually-hidden, [data-visually-hidden]'));

  const cw = document.documentElement.clientWidth;
  const out = {
    doc: { scrollWidth: document.documentElement.scrollWidth, clientWidth: cw, innerWidth: window.innerWidth },
    extents: [],
    smallText: [],
    smallTargets: [],
    crowded: [],
  };

  /* ---- Element extents past the viewport's sides ---- */
  const containedBy = (el) => {
    // A scroller or a clipping box of its own (not <html>, <body> or <main>,
    // whose clips are the document's safety net) contains the element when
    // that box itself stays inside the viewport.
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      if (a.tagName === 'MAIN') return false;
      const cs = getComputedStyle(a);
      if (cs.overflowX !== 'visible' || cs.clipPath !== 'none' || cs.contain.includes('paint')) {
        const r = a.getBoundingClientRect();
        if (r.left >= -1 && r.right <= cw + 1) return true;
      }
      if (cs.position === 'fixed' && (cs.visibility === 'hidden' || Number(cs.opacity) === 0)) return true;
    }
    return false;
  };
  const offenders = new Set();
  document.querySelectorAll('body *').forEach((el) => {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') return;
    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META'].includes(el.tagName)) return;
    if (visuallyHidden(el)) return;
    if (!isVisible(el)) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    if (r.right <= cw + 1 && r.left >= -1) return;
    if (containedBy(el)) return;
    offenders.add(el);
  });
  offenders.forEach((el) => {
    // Report the outermost offender of each branch.
    for (let a = el.parentElement; a; a = a.parentElement) if (offenders.has(a)) return;
    const r = el.getBoundingClientRect();
    out.extents.push(`${describe(el)} left ${r.left.toFixed(1)} right ${r.right.toFixed(1)} (viewport ${cw})`);
  });

  /* ---- Text smaller than 12 px ---- */
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || seen.has(el)) continue;
    seen.add(el);
    if (['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) continue;
    if (visuallyHidden(el) || !isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size < 11.95) out.smallText.push(`${describe(el)} ${size.toFixed(2)} px`);
  }

  /* ---- Text that leaves its control, or runs under the control's glyph ---- */
  // A visually hidden part of a name (clipped to 1 px) is not visible text.
  const hiddenText = (el, stop) => {
    for (let a = el; a && a !== stop.parentElement; a = a.parentElement) {
      if (a.classList.contains('ia-visually-hidden')) return true;
      const r = a.getBoundingClientRect();
      if (r.width <= 1 || r.height <= 1) return true;
      if (getComputedStyle(a).clipPath.startsWith('inset(50%')) return true;
    }
    return false;
  };
  // The part of an element left visible by clipping ancestors inside the control.
  const visibleRect = (el, stop) => {
    const r = el.getBoundingClientRect();
    let { left, right, top, bottom } = r;
    for (let a = el.parentElement; a && a !== stop.parentElement; a = a.parentElement) {
      if (getComputedStyle(a).overflow !== 'visible') {
        const q = a.getBoundingClientRect();
        left = Math.max(left, q.left);
        right = Math.min(right, q.right);
        top = Math.max(top, q.top);
        bottom = Math.min(bottom, q.bottom);
      }
    }
    return right - left > 1 && bottom - top > 1 ? { left, right, top, bottom } : null;
  };
  const overlap = (a, b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  out.textOut = [];
  document.querySelectorAll('.ia a[href], .ia button, .ia [role="button"], .ia summary').forEach((el) => {
    if (el.closest('[data-force-active], [inert]') || visuallyHidden(el) || !isVisible(el)) return;
    if (getComputedStyle(el).display === 'inline') return; // running-text links wrap with their line
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const glyphs = Array.from(el.querySelectorAll('svg'))
      .filter((s) => !s.closest('svg svg') && s.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }))
      .map((s) => visibleRect(s, el))
      .filter(Boolean);
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.nodeValue.trim() || hiddenText(n.parentElement, el)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const rects = Array.from(range.getClientRects()).filter((q) => q.width > 0);
      const outside = rects.some((q) => q.left < box.left - 2 || q.right > box.right + 2 || q.top < box.top - 2 || q.bottom > box.bottom + 2);
      // The designed gap between a label and its glyph is 8–12 px; under 4 px
      // the two read as one (or overlap).
      const near = (g) => ({ left: g.left - 4, right: g.right + 4, top: g.top, bottom: g.bottom });
      const underGlyph = rects.some((q) => glyphs.some((g) => overlap(q, near(g))));
      if (outside || underGlyph) {
        out.textOut.push(`${describe(el)} ${outside ? 'text leaves the control' : 'text runs into its glyph'}`);
        break;
      }
    }
    // A label wrapper whose content overflows it sideways (nowrap text
    // pushed past its box) is clipped or collides with what follows.
    // Only text counts: a decorative pseudo-element (a full-bleed scrim) may
    // overflow a clipping box on purpose.
    const textPast = (d) => {
      const r = d.getBoundingClientRect();
      const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!n.nodeValue.trim() || hiddenText(n.parentElement, el)) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        if (Array.from(range.getClientRects()).some((q) => q.width > 0 && (q.right > r.right + 2 || q.left < r.left - 2))) return true;
      }
      return false;
    };
    const spill = Array.from(el.querySelectorAll('*')).find((d) => {
      if (d.closest('svg') || hiddenText(d, el)) return false;
      const cs = getComputedStyle(d);
      if (cs.display === 'inline' || cs.position === 'absolute') return false;
      return d.textContent.trim() && d.scrollWidth > d.clientWidth + 2 && d.clientWidth > 0 && textPast(d);
    });
    if (spill) out.textOut.push(`${describe(el)} label overflows its box (${spill.scrollWidth} > ${spill.clientWidth})`);
  });
  out.textOut = [...new Set(out.textOut)];

  if (!touch) return out;

  /* ---- Targets: size and spacing ---- */
  const inRunningText = (el) => {
    if (el.tagName !== 'A') return false;
    if (getComputedStyle(el).display !== 'inline') return false;
    const block = el.parentElement && el.parentElement.closest('p, li, dd, td, blockquote, figcaption');
    if (!block) return false;
    const own = (el.textContent || '').trim().length;
    return (block.textContent || '').trim().length > own + 20;
  };
  const targets = [];
  document.querySelectorAll('.ia a[href], .ia button, .ia [role="button"], .ia summary, .ia input:not([type="hidden"]), .ia select, .ia textarea').forEach((el) => {
    if (el.closest('[data-force-active]')) return; // the Lab's forced press state
    if (el.closest('[inert], [aria-hidden="true"]')) return;
    if (visuallyHidden(el) || !isVisible(el)) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    if (r.bottom < 0 || r.top > window.innerHeight * 40) return;
    if (inRunningText(el)) return;
    targets.push({ el, r });
    // A field's label or wrapper usually extends its hit area; size counts
    // for links and buttons, which have no such wrapper.
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      if (el.type === 'checkbox' || el.type === 'radio') {
        const hit = el.closest('label') || (el.id && document.querySelector(`label[for="${el.id}"]`));
        const hr = hit ? hit.getBoundingClientRect() : r;
        if (hr.width < 44 || hr.height < 44) out.smallTargets.push(`${describe(el)} hit area ${hr.width.toFixed(1)}×${hr.height.toFixed(1)}`);
      } else if (r.height < 44) {
        out.smallTargets.push(`${describe(el)} ${r.width.toFixed(1)}×${r.height.toFixed(1)}`);
      }
      return;
    }
    if (r.width < 44 || r.height < 44) out.smallTargets.push(`${describe(el)} ${r.width.toFixed(1)}×${r.height.toFixed(1)}`);
  });

  for (let i = 0; i < targets.length; i += 1) {
    for (let j = i + 1; j < targets.length; j += 1) {
      const a = targets[i];
      const b = targets[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      // The dock (and any other fixed layer) floats over the page: its
      // controls are compared with each other, not with what scrolls beneath.
      if (a.el.closest('[data-shell-float]') !== b.el.closest('[data-shell-float]')) continue;
      // A field and its own label, or two controls of one fixed bar that
      // share a grid, are judged by their boxes like any other pair.
      const gx = Math.max(a.r.left, b.r.left) - Math.min(a.r.right, b.r.right);
      const gy = Math.max(a.r.top, b.r.top) - Math.min(a.r.bottom, b.r.bottom);
      if (gx >= 8 || gy >= 8) continue; // far enough apart on one axis
      if (gx < -0.5 && gy < -0.5) {
        out.crowded.push(`${describe(a.el)} overlaps ${describe(b.el)}`);
        continue;
      }
      // Neighbours on one axis (they overlap on the other). Two targets that
      // both measure ≥ 48 px across the gap (full-width rows, large buttons)
      // each hold a 44 px core with ≥ 4 px to spare on that side, so their
      // cores are ≥ 8 px apart even edge to edge.
      const vertical = gy >= -0.5 && gx < 0; // stacked
      const across = vertical ? [a.r.height, b.r.height] : [a.r.width, b.r.width];
      if (across[0] >= 48 && across[1] >= 48) continue;
      const gap = vertical ? gy : gx;
      out.crowded.push(`${describe(a.el)} / ${describe(b.el)} ${Math.max(0, gap).toFixed(1)} px apart`);
    }
  }
  out.crowded = [...new Set(out.crowded)].slice(0, 12);
  return out;
}

/** At the end of the page: any text that sits under the visible dock. */
function textUnderDock() {
  const dock = document.querySelector('nav[data-shell-float][aria-label="Primary"]');
  if (!dock || dock.hasAttribute('data-hidden')) return [];
  const d = dock.getBoundingClientRect();
  const hits = [];
  const walker = document.createTreeWalker(document.querySelector('main') ? document.body : document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || dock.contains(el) || el.closest('[data-shell-float], .ia-visually-hidden')) continue;
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const rects = Array.from(range.getClientRects());
    if (rects.some((r) => r.width > 0 && r.bottom > d.top + 1 && r.top < d.bottom - 1 && r.right > d.left && r.left < d.right)) {
      hits.push(`"${n.nodeValue.trim().slice(0, 40)}"`);
    }
  }
  return hits.slice(0, 5);
}

/** The focused element, when the visible dock covers it (more than 4 px of it). */
function focusUnderDock() {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const dock = document.querySelector('nav[data-shell-float][aria-label="Primary"]');
  if (!dock || dock.hasAttribute('data-hidden') || dock.contains(el) || el.closest('[data-shell-float]')) return null;
  const d = dock.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const ix = Math.min(r.right, d.right) - Math.max(r.left, d.left);
  const iy = Math.min(r.bottom, d.bottom) - Math.max(r.top, d.top);
  if (ix > 4 && iy > 4) {
    const label = (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
    return `${el.tagName.toLowerCase()} "${label}" (${iy.toFixed(0)} px under the dock)`;
  }
  return null;
}

/* ============================================
   One run
   ============================================ */

const checkOne = async (browsers, route, vp, reducedMotion) => {
  const label = `${route} @${vp.label}${reducedMotion ? ' (reduced motion)' : ''}`;
  const failures = [];
  const notes = [];
  const browser = vp.classicScrollbar ? browsers.classic : browsers.plain;
  const context = await browser.newContext({
    viewport: { width: vp.w, height: vp.h },
    deviceScaleFactor: 1,
    hasTouch: vp.touch,
    isMobile: vp.touch,
    reducedMotion: reducedMotion ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  const quiet = trackNetwork(page);

  page.on('console', (msg) => {
    if (msg.type() === 'error') failures.push(`console.error: ${msg.text().slice(0, 300)}`);
  });
  page.on('pageerror', (err) => failures.push(`page error: ${err.message.slice(0, 300)}`));
  page.on('response', (res) => {
    const url = res.url();
    if (url.startsWith(origin) && res.status() >= 400) failures.push(`HTTP ${res.status()} ${url.slice(origin.length)}`);
  });
  page.on('requestfailed', (req) => {
    const url = req.url();
    const text = (req.failure() && req.failure().errorText) || 'failed';
    if (url.startsWith(origin) && !/ERR_ABORTED/.test(text)) failures.push(`request failed: ${url.slice(origin.length)} (${text})`);
  });

  try {
    await page.goto(BASE + route, { waitUntil: 'load', timeout: 45000 });
    if (TEXT_SPACING) await page.addStyleTag({ content: TEXT_SPACING_CSS });
    if (!(await quiet())) notes.push('network did not go quiet in 20 s');
    await page.evaluate(() => (document.fonts ? document.fonts.ready.then(() => true) : true));
    await routeReady(page);
    await scrollThrough(page);

    // The end of the page: nothing readable under the visible dock.
    await settle(page, 500);
    let under = await page.evaluate(textUnderDock);
    if (under.length) {
      // The dock may still be sliding (400 ms) when the scroll ends; judge its resting state.
      await settle(page, 900);
      under = await page.evaluate(textUnderDock);
    }
    under.forEach((t) => failures.push(`text under the dock at the end of the page: ${t}`));

    await page.evaluate(() => window.scrollTo(0, 0));
    await settle(page, 1200);
    if (!(await quiet())) notes.push('network did not go quiet after scrolling');

    const found = await page.evaluate(inspectPage, { touch: vp.touch });
    if (found.doc.scrollWidth > found.doc.clientWidth + 1) {
      failures.push(`horizontal overflow: scrollWidth ${found.doc.scrollWidth} > clientWidth ${found.doc.clientWidth}`);
    }
    found.extents.slice(0, 6).forEach((s) => failures.push(`element past the viewport: ${s}`));
    found.smallText.slice(0, 6).forEach((s) => failures.push(`text < 12 px: ${s}`));
    found.textOut.slice(0, 6).forEach((s) => failures.push(`clipped label: ${s}`));
    found.smallTargets.forEach((s) => failures.push(`target < 44×44 inside .ia: ${s}`));
    found.crowded.forEach((s) => failures.push(`targets < 8 px apart: ${s}`));

    await page.addScriptTag({ path: AXE_PATH });
    const axe = await page.evaluate(async () => {
      const result = await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
        resultTypes: ['violations'],
      });
      return result.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          nodes: v.nodes.slice(0, 5).map((n) => n.target.join(' ')),
          count: v.nodes.length,
        }));
    });
    axe.forEach((v) =>
      failures.push(`axe ${v.impact} ${v.id} (${v.count}): ${v.help} — ${v.nodes.join(' | ')}`)
    );

    if (SCREENSHOTS) {
      ensureDir(OUT);
      const stem = path.join(OUT, `${slug(route)}-${vp.label}${reducedMotion ? '-reduced' : ''}`);
      if (MATRIX_MODE) await page.screenshot({ path: `${stem}-fold.png` });
      await page.screenshot({ path: `${stem}.png`, fullPage: true });
    }

    if (FOCUS_WALK) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await settle(page, 300);
      const seenStops = new Set();
      for (let i = 0; i < 150; i += 1) {
        await page.keyboard.press('Tab');
        await settle(page, 450); // the dock slides in 400 ms
        const stop = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const r = el.getBoundingClientRect();
          return `${el.tagName}|${(el.textContent || '').trim().slice(0, 20)}|${Math.round(r.top + window.scrollY)}`;
        });
        if (!stop) break;
        if (seenStops.has(stop) && i > 3) break; // wrapped round
        seenStops.add(stop);
        const hidden = await page.evaluate(focusUnderDock);
        if (hidden) failures.push(`focused control under the dock: ${hidden}`);
      }
    }
  } catch (err) {
    failures.push(`run error: ${err.message.split('\n')[0]}`);
  } finally {
    await context.close();
  }
  return { label, failures, notes };
};

/* ============================================
   Driver
   ============================================ */

(async () => {
  console.log(`public-check → ${BASE}${MATRIX_MODE ? '  (device matrix)' : ''}`);
  console.log(`routes: ${ROUTES.join(' ')}`);
  console.log(`viewports: ${VIEWPORTS.map((v) => v.label).join(' ')} (+ reduced motion at ${REDUCED.map((v) => v.label).join(', ') || 'none'})\n`);

  const browsers = {
    plain: await chromium.launch(),
    classic: MATRIX_MODE ? await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] }) : null,
  };
  if (!browsers.classic) browsers.classic = browsers.plain;

  const jobs = [];
  ROUTES.forEach((route) => {
    VIEWPORTS.forEach((vp) => jobs.push([route, vp, false]));
    REDUCED.forEach((vp) => jobs.push([route, vp, true]));
  });

  const results = new Array(jobs.length);
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const index = next;
      next += 1;
      const [route, vp, reduced] = jobs[index];
      const r = await checkOne(browsers, route, vp, reduced);
      results[index] = r;
      console.log(`${r.failures.length ? 'FAIL' : 'ok  '} ${r.label}${r.notes.length ? `  (${r.notes.join('; ')})` : ''}`);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  await browsers.plain.close();
  if (browsers.classic !== browsers.plain) await browsers.classic.close();

  const failed = results.filter((r) => r.failures.length);
  console.log('\n──────── summary ────────');
  console.log(`${results.length - failed.length}/${results.length} runs clean. Screenshots: ${path.relative(ROOT, OUT)}/`);
  failed.forEach((r) => {
    console.log(`\n✗ ${r.label}`);
    [...new Set(r.failures)].forEach((f) => console.log(`   - ${f}`));
  });
  process.exit(failed.length ? 1 : 0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
