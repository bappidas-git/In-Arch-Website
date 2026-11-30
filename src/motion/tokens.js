/* ============================================
   IN-ARCH motion tokens (GSAP side)
   --------------------------------------------
   Seconds for GSAP. The CSS side lives in src/styles/inarch/tokens.css
   (--ia-dur-*, --ia-ease-*). Transform and opacity only.
   ============================================ */

/** Durations (s): 150 / 240 / 400 / 700 / 1000 ms. */
export const DUR = {
  press: 0.15,
  hover: 0.24,
  ui: 0.4,
  reveal: 0.7,
  hero: 1.0,
};

/**
 * The few named exceptions the design contract gives for one specific
 * movement. Anything not listed here uses DUR.
 */
export const DUR_NAMED = {
  rule: 0.9, // rule draw
  shutterImage: 1.4, // image settle inside a shutter
  overlayIn: 0.5, // index overlay (and lead sheet) rising in
  overlayOut: 0.35, // … and leaving
  curtainLift: 0.55, // the page curtain leaving upward (it covers in DUR.ui)
  heroSettle: 1.6, // the Home hero photograph settling on load
  reflow: 0.6, // the portfolio grid re-flowing after a filter change
};

/** `data-m="settle"`: the photograph eases in from this scale to 1. */
export const SETTLE = { from: 1.08 };

/**
 * `data-m="words"`: a statement's words go from 25 % to 100 % opacity as the
 * block's top travels from 80 % to 35 % of the viewport height (scrubbed,
 * once: when every word is opaque the trigger retires and they stay so).
 */
export const WORDS = { from: 0.25, start: 'top 80%', end: 'top 35%', stagger: 0.1 };

export const EASE = {
  out: 'power3.out', // reveals
  lines: 'expo.out', // headline lines
  mask: 'power3.inOut', // masks and the page curtain
  scrub: 'none', // scroll-scrubbed
};

/** Rise distance (px): 24 on mobile, 40 from 1024. */
export const RISE = { sm: 24, lg: 40 };

export const STAGGER = { lines: 0.08, items: 0.08 };

/**
 * The most a group's stagger may add up to (s). A hero's group: 0.6. Below
 * the hero a group must have finished within 1.2 s of entering, so: 0.5 for
 * rises (0.7 s each), 0.3 for rules (0.9 s), 0.2 for headline lines (1.0 s).
 * The image settling inside a shutter (1.4 s) is the contract's named
 * exception.
 */
export const GROUP = { max: 0.6, rise: 0.5, rule: 0.3, lines: 0.2 };

/**
 * The step between `count` items: `step` (STAGGER.items), closer when the
 * group would otherwise add up to more than `max`.
 */
export const staggerFor = (count, max = GROUP.max, step = STAGGER.items) =>
  count > 1 ? Math.min(step, max / (count - 1)) : 0;

/**
 * The one hero choreography (prompt 16), every page:
 *   image    — the photograph (or drawing) settles from 0;
 *   lines    — the headline's lines start at 0.15 s (1.0 s, expo.out);
 *   after    — the supporting text and actions rise from 0.65 s, once the
 *              first line has landed (expo.out covers 97 % of its travel in
 *              half its time), STAGGER.items apart in reading order.
 * Nothing else moves while the headline is arriving: a scroll reveal that
 * fires before `after` (content already in view on a tall screen) waits for
 * it (revealGate.introWait).
 */
export const HERO = { image: 0, lines: 0.15, after: 0.65 };

/** A delay token as the string `data-m-delay` takes. */
export const delayAttr = (seconds) => String(Number(seconds.toFixed(3)));

/** ScrollTrigger start for every reveal; reveals play once. */
export const START = 'top 85%';

/** Parallax drift caps (yPercent) and scrub smoothing (s). */
export const PARALLAX = { capSm: 4, capLg: 7, scrub: 0.6 };

export const MQ = {
  desktop: '(min-width: 1024px)',
  reduce: '(prefers-reduced-motion: reduce)',
  fine: '(hover: hover) and (pointer: fine)',
};
