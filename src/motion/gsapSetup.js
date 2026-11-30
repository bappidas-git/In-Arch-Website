/* ============================================
   GSAP setup — registered once for the whole site
   --------------------------------------------
   Moved here from src/animations/ in prompt 14, when the old Dulcey reveal
   hooks and their presets were retired. Behaviour is unchanged:

   - Registers ScrollTrigger + useGSAP once (SSR-safe). SplitText is
     registered by useMotionScope, the only thing that splits text.
   - Claims `history.scrollRestoration = 'manual'` in ScrollTrigger's own
     memory (see below).
   - scheduleRefresh(): one coalesced ScrollTrigger.refresh() per frame,
     plus one on window `load` and one after the web fonts have loaded.
   - prefersReducedMotion(): the reduced-motion test src/motion uses.
   - In development only, `window.gsap` / `window.ScrollTrigger` for
     checking that no trigger outlives its page.

   Motion tokens (durations, eases, rise, start) live in ./tokens.js.
   ============================================ */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

// Register plugins once. Guarded so this module is safe to import in any
// (including non-browser / SSR) context — registration is a no-op there.
if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, useGSAP);

  // ScrollTrigger snapshots `history.scrollRestoration` when it initialises
  // and writes that snapshot back on EVERY refresh() — and this module is
  // imported before any React effect can run. Left alone it therefore pins
  // the document to the browser's default "auto", so a reload re-applies the
  // visitor's old offset once the lazy route has grown the page back (on the
  // short /contact route: straight into the footer). `clearScrollMemory` is
  // GSAP's supported way to change that snapshot; ScrollManager in
  // src/App.jsx owns route scrolling from here on.
  //
  // public/index.html sets the same mode inline so it also beats the
  // browser's own restore; this call is what keeps it set.
  ScrollTrigger.clearScrollMemory('manual');
}

/**
 * True when the user (or their OS) has requested reduced motion.
 * SSR-safe: returns false when `window` / matchMedia is unavailable.
 */
export const prefersReducedMotion = () => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/* ============================================
   Coalesced ScrollTrigger.refresh()
   --------------------------------------------
   `ScrollTrigger.refresh()` re-measures EVERY registered trigger, so it is
   the one expensive call in this foundation. A page mounts a dozen-plus
   hooks at once (Home alone: 20), and each one used to refresh
   synchronously — twenty full re-measures, each forcing layout, in a single
   commit. `scheduleRefresh()` collapses any number of calls in the same
   frame into ONE refresh on the next animation frame, by which time React
   has committed the whole tree and the measurements are the ones we want.

   ============================================ */

let refreshQueued = false;

/** Queue a single ScrollTrigger.refresh() for the next frame. */
export const scheduleRefresh = () => {
  if (typeof window === 'undefined' || refreshQueued) return;
  refreshQueued = true;

  const run = () => {
    // Whichever timer gets here first does the work; the other no-ops.
    if (!refreshQueued) return;
    refreshQueued = false;
    ScrollTrigger.refresh();
  };

  window.requestAnimationFrame(run);
  // rAF is paused outright while a tab is hidden. Without this fallback the
  // queued flag would stay latched for the life of the document and every
  // later scheduleRefresh() would be swallowed — a page mounted in a
  // background tab would come back with stale trigger positions.
  window.setTimeout(run, 120);
};

// Refresh once more on window `load`, when images have settled and stopped
// moving the triggers below them. Registered here (not per hook) so it
// happens exactly once per document.
//
// And after the web fonts (prompt 16): a face that arrives after the first
// layout re-wraps text — SplitText re-splits its headlines — and every
// trigger below moves. `document.fonts.ready` covers the first set; a face
// first used later (a page with an italic accent) fires `loadingdone`.
// Photographs never move anything when they arrive: every one reserves its
// box (an aspect-ratio frame, or width and height on the <img>).
if (typeof window !== 'undefined') {
  if (document.readyState === 'complete') {
    scheduleRefresh();
  } else {
    window.addEventListener('load', scheduleRefresh, { once: true });
  }
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(scheduleRefresh, () => {});
    if (typeof document.fonts.addEventListener === 'function') {
      document.fonts.addEventListener('loadingdone', scheduleRefresh);
    }
  }

  // Dev-only handle: `ScrollTrigger.getAll().length` before / after a
  // client-side navigation must return to the new page's own set (no zombie
  // triggers). Never shipped — CRA strips this in production.
  if (process.env.NODE_ENV === 'development') {
    window.gsap = gsap;
    window.ScrollTrigger = ScrollTrigger;
  }
}

export { gsap, ScrollTrigger, useGSAP };
