/* ============================================
   revealGate — "hero motion waits for the page curtain"
   --------------------------------------------
   The page transition (src/components/shell/transition/TransitionProvider)
   mounts the incoming page UNDER the curtain. Hero animations marked
   `data-m-now` must not play there, unseen: they start as the curtain
   leaves. So:

   - the provider calls `holdReveal()` before it covers the page and
     `releaseReveal()` the moment the curtain starts to lift (or at once
     when a navigation has no curtain);
   - useMotionScope creates its `data-m-now` tweens paused while the gate is
     held and restarts them through `onReveal()`.

   Outside a transition (first load, back / forward, reduced motion) the
   gate is open and `onReveal` runs its callback immediately.

   Scroll-triggered reveals use the gate too (prompt 16): one that fires
   under the curtain — content already in view when the page mounts —
   waits for it like the hero, instead of playing unseen.

   The intro window: when a hero's motion starts, `markIntro()` records the
   moment, and for the next HERO.after seconds `introWait()` tells any other
   reveal how long to wait, so nothing moves while the headline is arriving.
   ============================================ */

import { HERO } from './tokens';

let held = false;
const waiting = new Set();
let introStart = -Infinity;

const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());

/** A hero's motion starts now (its image settles, its headline follows). */
export const markIntro = () => {
  introStart = now();
};

/**
 * Seconds a reveal starting now should wait so that it never moves while a
 * hero's headline is arriving: until HERO.after after `markIntro()`, else 0.
 */
export const introWait = () => Math.max(0, (introStart + HERO.after * 1000 - now()) / 1000);

/** Close the gate: `data-m-now` motion created from now on waits. */
export const holdReveal = () => {
  held = true;
};

/** Open the gate and start everything that was waiting. */
export const releaseReveal = () => {
  held = false;
  const callbacks = Array.from(waiting);
  waiting.clear();
  callbacks.forEach((fn) => fn());
};

/** True while a transition is holding hero motion back. */
export const isRevealHeld = () => held;

/**
 * Run `fn` when the page is revealed — now, if it already is.
 * @returns {Function} cancel (use as cleanup)
 */
export const onReveal = (fn) => {
  if (!held) {
    fn();
    return () => {};
  }
  waiting.add(fn);
  return () => waiting.delete(fn);
};
