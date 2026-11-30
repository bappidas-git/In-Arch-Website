/* ============================================
   pageLabel — the page a shell CTA is pressed on, in words (prompt 19)
   --------------------------------------------
   The dock, the index overlay and the footer open the lead sheet from every
   page. They pass this as `context.label`, so the sheet's context line, the
   stored `context_label` and the WhatsApp brief say where the visitor was:

     /                     → "Home"
     /about                → "Studio"
     /portfolio/<slug>     → "Portfolio — {project title}"
     an unknown path       → '' (no label; the 404 has its own CTA)

   The words are the navigation's own labels and the project's own title,
   never typed here.
   ============================================ */

import { NAV_LINKS } from '../../data/navigation';
import { projects } from '../../data/projects';

const normalise = (pathname = '') => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname);

const labelOf = (to) => (NAV_LINKS.find((link) => link.to === to) || {}).label || '';

/** "Home", "Studio", "Portfolio — Graphite Gloss Kitchen", or '' for an unknown path. */
export const pageLabel = (pathname) => {
  const path = normalise(pathname || '');
  const project = /^\/portfolio\/([^/]+)$/.exec(path);
  if (project) {
    const match = projects.find((p) => p.slug === project[1]);
    return match ? `${labelOf('/portfolio')} — ${match.title}` : '';
  }
  return labelOf(path);
};

/** openLeadModal()'s extras for a shell CTA on `pathname`: a context label when the page is known. */
export const shellLeadExtras = (pathname) => {
  const label = pageLabel(pathname);
  return label ? { context: { label } } : {};
};

export default pageLabel;
