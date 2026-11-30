#!/usr/bin/env node
/* ============================================
   Text-on-photograph contrast — scripts/qa/photo-contrast.js
   --------------------------------------------
   node scripts/qa/photo-contrast.js [--base http://127.0.0.1:8080]
        [--routes /,/portfolio/<slug>] [--viewports 390x844,1440x900,…]

   For every text box that sits over a photograph's veil — the Home hero and
   the case-study covers, plus the masthead over them — measures the worst
   case: the text is made transparent, the page is captured, and the
   LIGHTEST pixel behind each box is compared with the text's own colour.
   Fails below WCAG AA: 4.5 : 1 for normal text, 3 : 1 for large text
   (≥ 24 px, or ≥ 18.66 px at weight ≥ 700). Decoration hidden from
   assistive technology (aria-hidden, e.g. a separator dot) is exempt.

   Use it whenever a hero photograph, its crop or its veil changes (added by
   the website audit of 30 November 2026, when the Home hero moved to a
   licensed photograph and its veil was re-tuned).
   Exit code 1 on any failure.
   ============================================ */

const sharp = require('sharp');
const { parseArgs, requirePlaywright, list, projectSamples } = require('./_shared');

const { chromium } = requirePlaywright();
const args = parseArgs();
const BASE = String(args.base && args.base !== true ? args.base : 'http://127.0.0.1:8080').replace(/\/$/, '');
const firstStudy = (projectSamples()[0] || {}).slug;
const ROUTES = list(args.routes, ['/', firstStudy ? `/portfolio/${firstStudy}` : null].filter(Boolean).join(','));
const VIEWPORTS = list(
  args.viewports,
  '320x568,375x667,390x844,430x932,768x1024,1024x768,1280x800,1440x900,1920x1080,2560x1440'
).map((v) => v.split('x').map(Number));

const lum = ([r, g, b]) => {
  const f = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
};

/** Text boxes over the first section's photograph (and the masthead above it). */
const collect = () => {
  const main = document.getElementById('main-content');
  const hero = main && main.querySelector('section');
  if (!hero || !hero.querySelector('img')) return [];
  const roots = [hero, document.querySelector('header')].filter(Boolean);
  const out = [];
  const seen = new Set();
  roots.forEach((root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.textContent.trim()) continue;
      const el = node.parentElement;
      if (!el || seen.has(el)) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
      // Pure decoration (a separator dot hidden from assistive technology)
      // is exempt from WCAG 1.4.3.
      if (el.closest('[aria-hidden="true"]')) continue;
      // Text on its own solid ground (a filled button) is not over the photo.
      let solid = false;
      for (let p = el; p && p !== root; p = p.parentElement) {
        const bg = getComputedStyle(p).backgroundColor;
        const m = bg.match(/rgba?\(([^)]+)\)/);
        if (m) {
          const parts = m[1].split(',').map((s) => parseFloat(s));
          if (parts.length < 4 || parts[3] >= 0.99) {
            solid = true;
            break;
          }
        }
      }
      if (solid) continue;
      const range = document.createRange();
      range.selectNodeContents(el);
      const rects = Array.from(range.getClientRects()).filter((r) => r.width > 2 && r.height > 2);
      if (!rects.length) continue;
      seen.add(el);
      const size = parseFloat(cs.fontSize);
      const weight = Number(cs.fontWeight) || 400;
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      out.push({
        text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40),
        color: cs.color,
        large,
        rects: rects.map((r) => ({ x: r.left, y: r.top, w: r.width, h: r.height })),
      });
    }
  });
  return out;
};

(async () => {
  const browser = await chromium.launch();
  let failures = 0;
  for (const route of ROUTES) {
    for (const [w, h] of VIEWPORTS) {
      const touch = w < 1024;
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        hasTouch: touch,
        isMobile: touch,
        reducedMotion: 'reduce', // everything in its resting place at once
      });
      const page = await ctx.newPage();
      await page.goto(BASE + route, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(800);
      const boxes = await page.evaluate(collect);
      if (!boxes.length) {
        console.log(`skip ${route} @${w}x${h}: no photograph in the first section`);
        await ctx.close();
        continue;
      }
      // Hide the text (keep every veil and scrim) and the dock, then capture.
      await page.addStyleTag({
        content:
          'header *, #main-content section:first-of-type * { color: transparent !important; text-shadow: none !important; -webkit-text-stroke: 0 !important; } nav[aria-label] { visibility: hidden !important; }',
      });
      await page.waitForTimeout(300);
      const png = await page.screenshot();
      const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
      let worst = null;
      boxes.forEach((box) => {
        const rgb = box.color.match(/[\d.]+/g).slice(0, 3).map(Number);
        const fg = lum(rgb);
        let lightest = 0;
        box.rects.forEach((r) => {
          const x0 = Math.max(0, Math.floor(r.x));
          const y0 = Math.max(0, Math.floor(r.y));
          const x1 = Math.min(info.width, Math.ceil(r.x + r.w));
          const y1 = Math.min(info.height, Math.ceil(r.y + r.h));
          for (let y = y0; y < y1; y += 1) {
            for (let x = x0; x < x1; x += 1) {
              const i = (y * info.width + x) * info.channels;
              const l = lum([data[i], data[i + 1], data[i + 2]]);
              if (l > lightest) lightest = l;
            }
          }
        });
        const cr = ratio(fg, lightest);
        const need = box.large ? 3 : 4.5;
        const ok = cr >= need;
        if (!ok) failures += 1;
        if (!ok || !worst || cr / need < worst.cr / worst.need) worst = { ...box, cr, need };
        if (!ok) console.log(`  ✗ ${route} @${w}x${h} "${box.text}" ${cr.toFixed(2)} : 1 (needs ${need})`);
      });
      console.log(
        `${worst && worst.cr >= worst.need ? 'ok  ' : 'FAIL'} ${route} @${w}x${h} — tightest: "${worst.text}" ${worst.cr.toFixed(2)} : 1 (needs ${worst.need})`
      );
      await ctx.close();
    }
  }
  await browser.close();
  console.log(failures ? `\n${failures} text box(es) below AA` : '\nevery text box meets AA on its lightest pixel');
  process.exit(failures ? 1 : 0);
})();
