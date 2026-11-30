/* ============================================
   IN-ARCH motion — public entry
   --------------------------------------------
   import { useMotionScope, DUR, EASE } from '../motion';

   GSAP and its plugins are registered once, in src/motion/gsapSetup.js
   (ScrollTrigger, useGSAP) and src/motion/useMotionScope.js (SplitText).
   Never create a tween or ScrollTrigger outside a useGSAP scope.
   ============================================ */

export { default as useMotionScope } from './useMotionScope';
export { useReducedMotion, prefersReducedMotion } from './reducedMotion';
export { holdReveal, releaseReveal, isRevealHeld, onReveal, markIntro, introWait } from './revealGate';
export {
  DUR,
  DUR_NAMED,
  EASE,
  RISE,
  STAGGER,
  GROUP,
  staggerFor,
  HERO,
  delayAttr,
  START,
  PARALLAX,
  SETTLE,
  WORDS,
  MQ,
} from './tokens';
