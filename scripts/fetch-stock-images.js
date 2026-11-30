#!/usr/bin/env node
/* ============================================
   Licensed photographs — `npm run fetch:stock`
   --------------------------------------------
   Downloads the open-licence photographs listed in scripts/image-specs.js
   (every source with an `origin`) from the Unsplash CDN, applies the
   retouches the spec lists, scales each to at most MAX_EDGE px on its long
   side and writes it to `stock images/` (source material, like
   `in-arch images/`: read by scripts/build-images.js, never served).

   The files are committed, so `npm run build:images` works offline; run
   this only to add a photograph or re-fetch one. Each source records its
   photographer, its Unsplash page and its licence; src/data/credits.js and
   public/images/inarch/CREDITS.md carry the same facts.

   Rules (audit, 30 November 2026): open-licence photographs are used only
   for the site's editorial placements — never for a project, a case study,
   the portfolio, the material board or anything presented as IN-ARCH's
   own work — and never show an identifiable person, a brand or signage.

   Retouch: `{ box: [left, top, width, height] }` in percent of the
   original frame. The box is refilled row by row with a straight blend
   between the pixels just left and right of it, then softened, so a small
   object on a smooth surface disappears into that surface's own gradient.

   Requires network access to images.unsplash.com and the `sharp` dev
   dependency.
   ============================================ */

const fs = require('fs');
const path = require('path');
const https = require('https');
const sharp = require('sharp');
const { SOURCES } = require('./image-specs');

const ROOT = path.resolve(__dirname, '..');
const MAX_EDGE = 4800;
const JPEG = { quality: 92, mozjpeg: true, chromaSubsampling: '4:4:4' };

const get = (url, redirects = 5) =>
  new Promise((resolve, reject) => {
    https
      .get(url, { headers: { 'User-Agent': 'in-arch-image-pipeline/1.0' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects > 0) {
          res.resume();
          resolve(get(new URL(res.headers.location, url).toString(), redirects - 1));
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`${url}: HTTP ${res.statusCode}`));
          return;
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks)));
      })
      .on('error', reject);
  });

/** Refill a box (percent of the frame) from the pixels on either side of it. */
const retouch = async (input, boxes) => {
  if (!boxes || !boxes.length) return input;
  const meta = await sharp(input).metadata();
  const W = meta.width;
  const H = meta.height;
  const layers = [];
  for (const { box } of boxes) {
    const [l, t, w, h] = box;
    const x0 = Math.round((l / 100) * W);
    const y0 = Math.round((t / 100) * H);
    const bw = Math.round((w / 100) * W);
    const bh = Math.round((h / 100) * H);
    const m = Math.max(4, Math.round(bh / 3)); // sample strip width
    const left = Math.max(0, x0 - m);
    const region = { left, top: y0, width: Math.min(W - left, bw + 2 * m), height: bh };
    const { data, info } = await sharp(input).removeAlpha().extract(region).raw().toBuffer({ resolveWithObject: true });
    const c = info.channels;
    const rw = info.width;
    const out = Buffer.from(data);
    const inner0 = x0 - left;
    for (let y = 0; y < info.height; y += 1) {
      const avg = (from, to) => {
        const s = [0, 0, 0];
        for (let x = from; x < to; x += 1) for (let k = 0; k < 3; k += 1) s[k] += data[(y * rw + x) * c + k];
        return s.map((v) => v / Math.max(1, to - from));
      };
      const a = avg(Math.max(0, inner0 - m), inner0);
      const b = avg(Math.min(rw, inner0 + bw), Math.min(rw, inner0 + bw + m));
      for (let x = 0; x < bw; x += 1) {
        const f = bw > 1 ? x / (bw - 1) : 0;
        for (let k = 0; k < 3; k += 1) out[(y * rw + inner0 + x) * c + k] = Math.round(a[k] * (1 - f) + b[k] * f);
      }
    }
    const patch = await sharp(out, { raw: { width: rw, height: info.height, channels: c } })
      .blur(1.2)
      .png()
      .toBuffer();
    layers.push({ input: patch, left: region.left, top: region.top });
  }
  return sharp(input).composite(layers).jpeg({ quality: 98 }).toBuffer();
};

(async () => {
  const stock = Object.entries(SOURCES).filter(([, s]) => s.origin);
  if (!stock.length) {
    console.log('No licensed sources in scripts/image-specs.js.');
    return;
  }
  for (const [id, spec] of stock) {
    const { origin } = spec;
    const url = `https://images.unsplash.com/${origin.cdnId}?q=95&fm=jpg`;
    process.stdout.write(`${id}: ${origin.photographer} — ${origin.page}\n`);
    const original = await get(url);
    const oriented = await sharp(original).rotate().jpeg({ quality: 98 }).toBuffer();
    const fixed = await retouch(oriented, origin.retouch);
    const target = path.join(ROOT, spec.dir, spec.file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    await sharp(fixed)
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true, kernel: 'lanczos3' })
      .toColourspace('srgb')
      .jpeg(JPEG)
      .toFile(target);
    const meta = await sharp(target).metadata();
    console.log(`  → ${path.relative(ROOT, target)} ${meta.width}×${meta.height} (${(fs.statSync(target).size / 1024).toFixed(0)} KB)`);
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
