/* ============================================
   credits — every asset the site ships, its source and its licence
   --------------------------------------------
   Mirrors public/images/inarch/CREDITS.md (the human-readable copy). No
   asset is committed without a line here. Licences were read at fetch time,
   2026-11-27.

   `footerCredits` is what the footer must show (prompt 04 renders it).
   Icons8's free licence requires a visible link to Icons8 — but this build
   ships no Icons8 asset: icons8.com refused this session (Cloudflare 403),
   so the icons were drawn in-house (see `icons` below and the build log's
   "pending third-party assets"). The list is therefore empty. If Icons8
   icons replace the in-house set without a paid licence (owner decision
   D-13: none assumed), add ICONS8_CREDIT to `footerCredits`.

   Licensed photographs (website audit, 30 November 2026): five editorial
   placements use open-licence photographs from Unsplash (`unsplash-*`
   below; sources in `stock images/`, fetched by
   scripts/fetch-stock-images.js). The Unsplash Licence allows free
   commercial use and modification and asks for no attribution, so
   `footerCredits` stays empty; each photographer is credited here and in
   CREDITS.md all the same. None of them is shown as IN-ARCH's work: the
   portfolio, case studies, room stories and material board use only the
   client's photographs.
   ============================================ */

const FETCHED = '2026-11-27';
const AUDIT = '2026-11-30';
const UNSPLASH_LICENCE =
  'Unsplash Licence (https://unsplash.com/license): free for commercial use, modification allowed, no permission or attribution required; not for selling unaltered copies or compiling a competing service';

/**
 * One licensed photograph: where it came from, who made it and what changed.
 * Calls are marked pure so production builds still drop `credits` (only
 * `footerCredits` ships; the Design Lab and the tests read the rest).
 */
const unsplash = ({ id, name, author, page, file, use, changes }) => ({
  id,
  name,
  kind: 'photograph',
  source: 'Unsplash',
  sourceUrl: page,
  author,
  licence: UNSPLASH_LICENCE,
  fetched: AUDIT,
  changes: `${changes} Shared grade (saturation × 0.94, sharpen σ 0.5); AVIF / WebP / JPEG; metadata stripped. Used for: ${use}.`,
  files: file,
});

/** The link Icons8's free licence asks for, ready for when Icons8 assets are used. */
export const ICONS8_CREDIT = { label: 'Icons by Icons8', href: 'https://icons8.com' };

/** Credits the footer must display. Empty: nothing shipped requires one. */
export const footerCredits = [];

export const credits = [
  {
    id: 'photographs',
    name: 'Interior photographs (13)',
    kind: 'photograph',
    source: 'Supplied by IN-ARCH (in-arch images/, .jpg1–.jpg16; three are repeats)',
    sourceUrl: '',
    author: 'In-Arch Architects & Interior Designer',
    licence: "The client's own material, used on the client's website",
    fetched: FETCHED,
    changes:
      'Cropped per scripts/image-specs.js to remove a person, reflections, loose cables, clutter and appliances; resized; saturation × 0.94; sharpened σ 0.5; metadata stripped; AVIF / WebP / JPEG.',
    files: 'public/images/inarch/*.{avif,webp,jpg} (all but the five licensed keys below)',
  },
  /*#__PURE__*/ unsplash({
    id: 'unsplash-timber-stair',
    name: 'Timber-clad stair with a lit handrail',
    author: 'Declan Sun',
    page: 'https://unsplash.com/photos/modern-wooden-staircase-with-warm-ambient-lighting-J9NFc4iJmrA',
    file: 'public/images/inarch/home-hero-{wide,tall}-v2-*, og-source-v2-*; public/og-image.png',
    use: 'the Home hero and the social share image',
    changes: 'A small printed safety sign on the wall retouched out; cropped 16:9, 4:5 and 1200 × 630.',
  }),
  /*#__PURE__*/ unsplash({
    id: 'unsplash-sunlit-arcade',
    name: 'Sunlit plastered arcade',
    author: 'MohammadHosein Mohebbi',
    page: 'https://unsplash.com/photos/gray-concrete-hallway-suPYZTJ2qAQ',
    file: 'public/images/inarch/home-intro-v2-*',
    use: "Home's opening statement",
    changes: 'Cropped 4:5.',
  }),
  /*#__PURE__*/ unsplash({
    id: 'unsplash-arched-gallery',
    name: 'White vaulted gallery of arches (render)',
    author: 'Sebastian Svenson',
    page: 'https://unsplash.com/photos/a-white-room-with-a-long-row-of-windows-vaC0w7XBSXw',
    file: 'public/images/inarch/studio-band-{wide,tall}-v2-*',
    use: "the Studio page's opening band",
    changes: 'Cropped 21:9 and 4:3; warmed toward the page ivory (R × 1, G × 0.982, B × 0.948).',
  }),
  /*#__PURE__*/ unsplash({
    id: 'unsplash-plaster-stair',
    name: 'Plastered stair',
    author: 'Alesia Kazantceva',
    page: 'https://unsplash.com/photos/minimalist-concrete-staircase-with-vase-0B7ijYKaKcE',
    file: 'public/images/inarch/studio-detail-v2-*',
    use: "the Studio page's design-philosophy panel",
    changes: 'Cropped 4:5.',
  }),
  /*#__PURE__*/ unsplash({
    id: 'unsplash-colour-samples',
    name: 'Colour samples over drawings',
    author: 'Karolina Grabowska',
    page: 'https://unsplash.com/photos/hand-holding-color-swatches-over-blueprints-and-open-book-pdCTX1harH4',
    file: 'public/images/inarch/contact-nook-v2-*',
    use: "the Contact page's enquiry panel",
    changes: 'Cropped 4:5 (a hand only; no face).',
  }),
  {
    id: 'logos',
    name: 'IN-ARCH logo, wordmark and monogram',
    kind: 'logo',
    source: 'Supplied by IN-ARCH (logos/)',
    sourceUrl: '',
    author: 'In-Arch Architects & Interior Designer',
    licence: "The client's own mark",
    fetched: FETCHED,
    changes: 'Trimmed to the artwork and resized (alpha resampled, ink kept exact); no recolouring or redrawing.',
    files: 'public/images/brand/*.png',
  },
  {
    id: 'icons',
    name: 'Line icons (15 static, 8 animated)',
    kind: 'icon',
    source: 'Drawn for this site (scripts/build-icons.js)',
    sourceUrl: '',
    author: 'IN-ARCH website build',
    licence: 'Original work for IN-ARCH; no third-party licence',
    fetched: FETCHED,
    changes:
      'Substitute for the Icons8 family the brief asked for: icons8.com answered with a Cloudflare 403 and its CDN refuses SVG, so its licence could not be read and no Icons8 asset was used.',
    files: 'public/images/inarch/icons/*.svg, public/images/inarch/lottie/*.json',
  },
  {
    id: 'undraw-not-found',
    name: 'Page not found',
    kind: 'illustration',
    source: 'unDraw',
    sourceUrl: 'https://undraw.co/illustrations (page-not-found_6wni)',
    author: 'Katerina Limpitsouni',
    licence: 'unDraw licence: free for commercial use, modification allowed, no attribution required',
    fetched: FETCHED,
    changes: 'Recoloured to the brand (scripts/recolour-illustrations.js); a 20 % black grid made opaque stone.',
    files: 'public/images/inarch/illustrations/not-found.svg',
  },
  {
    id: 'undraw-enquiry-sent',
    name: 'Message Sent',
    kind: 'illustration',
    source: 'unDraw',
    sourceUrl: 'https://undraw.co/illustrations (message-sent_iyz6)',
    author: 'Katerina Limpitsouni',
    licence: 'unDraw licence: free for commercial use, modification allowed, no attribution required',
    fetched: FETCHED,
    changes: 'Recoloured to the brand (scripts/recolour-illustrations.js).',
    files: 'public/images/inarch/illustrations/enquiry-sent.svg',
  },
  {
    id: 'undraw-nothing-here',
    name: 'No data',
    kind: 'illustration',
    source: 'unDraw',
    sourceUrl: 'https://undraw.co/illustrations (no-data_ig65)',
    author: 'Katerina Limpitsouni',
    licence: 'unDraw licence: free for commercial use, modification allowed, no attribution required',
    fetched: FETCHED,
    changes: 'Recoloured to the brand (scripts/recolour-illustrations.js).',
    files: 'public/images/inarch/illustrations/nothing-here.svg',
  },
  {
    id: 'undraw-something-broke',
    name: 'Connection lost',
    kind: 'illustration',
    source: 'unDraw',
    sourceUrl: 'https://undraw.co/illustrations (connection-lost_am29)',
    author: 'Katerina Limpitsouni',
    licence: 'unDraw licence: free for commercial use, modification allowed, no attribution required',
    fetched: FETCHED,
    changes: 'Recoloured to the brand (scripts/recolour-illustrations.js); a 10 % black strip made opaque stone.',
    files: 'public/images/inarch/illustrations/something-broke.svg',
  },
  {
    id: 'font-fraunces',
    name: 'Fraunces (variable, roman and italic)',
    kind: 'font',
    source: 'Fontsource, @fontsource-variable/fraunces 5.3.0',
    sourceUrl: 'https://fontsource.org/fonts/fraunces',
    author: 'The Fraunces Project Authors (Undercase Type)',
    licence: 'SIL Open Font License 1.1',
    fetched: FETCHED,
    changes: 'Latin subset WOFF2 self-hosted (prompt 01); licence text in public/fonts/fraunces-OFL.txt.',
    files: 'public/fonts/fraunces-v1-latin.woff2, public/fonts/fraunces-v1-latin-italic.woff2',
  },
  {
    id: 'font-manrope',
    name: 'Manrope (variable)',
    kind: 'font',
    source: 'Fontsource, @fontsource-variable/manrope 5.3.0',
    sourceUrl: 'https://fontsource.org/fonts/manrope',
    author: 'The Manrope Project Authors (Mikhail Sharanda)',
    licence: 'SIL Open Font License 1.1',
    fetched: FETCHED,
    changes: 'Latin subset WOFF2 self-hosted (prompt 01); licence text in public/fonts/manrope-OFL.txt.',
    files: 'public/fonts/manrope-v1-latin.woff2',
  },
];

/**
 * Third-party assets the brief asked for that this build could not fetch.
 * Each surface that wanted one falls back as noted.
 */
export const pendingAssets = [
  {
    id: 'icons8',
    wanted: 'Icons8 line icons (14 static) and animated icons (8 Lottie)',
    reason: 'icons8.com: Cloudflare 403; img.icons8.com: SVG refused (403). Licence unreadable.',
    fallback: 'In-house icons in the same duotone line style (scripts/build-icons.js).',
  },
];
// The Expertise page's two optional open-licence photographs (os-light,
// os-drawing) were dropped, not deferred: the audit of 30 November 2026
// kept that page typographic (its hero carries an in-house line drawing),
// and the five licensed photographs above went where a client photograph
// had not held up instead.

export default credits;
