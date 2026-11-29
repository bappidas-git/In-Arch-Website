/* ============================================
   interiors — content for the Interior Design page
   --------------------------------------------
   Source: `details of in-arch.pdf` §4 B (Interior Design) and G
   (Renovation & Interior Upgradation). Scope items verbatim, regrouped
   under four headings; nothing added.

   `roomStories` pair short copy with the client's own photographs (image
   keys in src/data/imageManifest.json) and the projects they come from
   (src/data/projects.js). `materials` are the six texture swatches cut from
   the same photographs for the material board. The story and swatch
   wording is prompt 10's, verbatim (reconciled in prompt 10).
   ============================================ */

import { getService } from './services';

const interiorService = getService('e02');
const renovationService = getService('e07');

/** §4 B — the service's own description, verbatim. */
export const intro = interiorService.description;

/** §4 B — the twelve scope items, verbatim, in four groups. */
export const scopeGroups = [
  {
    id: 'living',
    title: 'Living spaces',
    items: ['Residential interior design.', 'Living room and bedroom design.'],
  },
  {
    id: 'kitchens-bathrooms',
    title: 'Kitchens and bathrooms',
    items: ['Modular kitchen design.', 'Bathroom design.'],
  },
  {
    id: 'workplaces-retail',
    title: 'Workplaces and retail',
    items: ['Office and corporate interiors.', 'Commercial and retail interiors.', 'Institutional interiors.'],
  },
  {
    id: 'detail-finish',
    title: 'Detail and finish',
    items: [
      'False ceiling and lighting design.',
      'Wall panelling and decorative finishes.',
      'Furniture and storage planning.',
      'Material and colour consultations.',
      'Detailed interior drawings.',
    ],
  },
];

/** §4 G — renovation and upgradation, verbatim. */
export const renovation = {
  title: renovationService.title,
  description: renovationService.description,
  items: renovationService.scope,
};

/** The FAQs this page shows (ids in src/data/faqs.js). */
export const interiorFaqIds = ['q3', 'q4', 'q6', 'q7', 'q8'];

/**
 * Three picture-led stories, each tied to the projects its photographs come
 * from. Titles and sentences are the wording prompt 10 gives (verbatim);
 * they describe what the photographs show and what the PDF §4 B scope
 * lists, and claim nothing else.
 */
export const roomStories = [
  {
    id: 'living',
    title: 'Living spaces',
    text: 'Living rooms and bedrooms planned around how they are used: seating, storage, light and wall finishes considered together.',
    images: ['interiors-living'],
    projects: ['arched-niche-living-room'],
  },
  {
    id: 'kitchens',
    title: 'Kitchens',
    text: 'Modular kitchens planned for efficient work: storage, contemporary finishes and lighting, fitted to the room.',
    images: ['interiors-kitchen', 'interiors-detail-c'],
    projects: ['black-and-veined-stone-kitchen', 'ivory-kitchen'],
  },
  {
    id: 'made-to-measure',
    title: 'Made to measure',
    text: 'Panelling, lattice-cut screens, furniture and storage, drawn in detail before they are built.',
    images: ['interiors-detail-a', 'interiors-detail-b'],
    projects: ['prayer-units'],
  },
];

/**
 * The material board: six swatches cut from the client's photographs.
 * Labels (prompt 10, verbatim) say what is seen — no species, brand or
 * supplier.
 */
export const materials = [
  { id: 'fluted', label: 'Fluted panelling', image: 'sw-fluted', project: 'arched-niche-living-room' },
  { id: 'stone', label: 'Veined stone-look surfaces', image: 'sw-stone', project: 'walnut-and-marble-living-hall' },
  { id: 'lattice', label: 'Lattice-cut screens', image: 'sw-lattice', project: 'prayer-units' },
  { id: 'gloss', label: 'High-gloss cabinetry', image: 'sw-gloss', project: 'ivory-kitchen' },
  { id: 'moulding', label: 'Framed wall mouldings', image: 'sw-moulding', project: 'panelled-living-hall' },
  { id: 'tufting', label: 'Buttoned upholstery', image: 'sw-tufting', project: 'arched-niche-living-room' },
];

/**
 * Two one-sentence notes under the page's process (prompt 10's wording):
 * the first is FAQ q3's answer without its "Yes."; the second is FAQ q4's
 * answer, shortened to "the proposed spaces" (the words of PDF §6, 05).
 */
export const processNotes = [
  'Interior design can be undertaken as an independent service or integrated with architectural design.',
  '3D visualisation can be included in the design process to help clients understand the proposed spaces.',
];

/**
 * The projects the page shows as tiles: the three whose photographs do not
 * appear higher on the page (the hero, the inset and the room stories
 * picture the other four), so every project is one tap away and no
 * photograph is shown twice.
 */
export const interiorProjectSlugs = ['walnut-and-marble-living-hall', 'panelled-living-hall', 'graphite-gloss-kitchen'];

const interiors = {
  intro,
  scopeGroups,
  renovation,
  interiorFaqIds,
  roomStories,
  materials,
  processNotes,
  interiorProjectSlugs,
};

export default interiors;
