/* ============================================
   revealGate — hero motion waits for the page curtain
   ============================================ */

import { holdReveal, releaseReveal, isRevealHeld, onReveal } from '../revealGate';

afterEach(() => releaseReveal());

test('open gate: runs at once', () => {
  const fn = jest.fn();
  onReveal(fn);
  expect(fn).toHaveBeenCalledTimes(1);
});

test('held gate: waits for release, once', () => {
  holdReveal();
  expect(isRevealHeld()).toBe(true);
  const fn = jest.fn();
  onReveal(fn);
  expect(fn).not.toHaveBeenCalled();
  releaseReveal();
  expect(fn).toHaveBeenCalledTimes(1);
  releaseReveal();
  expect(fn).toHaveBeenCalledTimes(1);
});

test('a cancelled waiter never runs', () => {
  holdReveal();
  const fn = jest.fn();
  const cancel = onReveal(fn);
  cancel();
  releaseReveal();
  expect(fn).not.toHaveBeenCalled();
});

/* ---- the intro window (prompt 16) ---- */
describe('introWait', () => {
  const { markIntro, introWait } = require('../revealGate');
  const { HERO } = require('../tokens');

  test('is HERO.after right after a hero starts, and falls to 0 once it has landed', () => {
    const now = jest.spyOn(performance, 'now');
    now.mockReturnValue(10000);
    markIntro();
    expect(introWait()).toBeCloseTo(HERO.after, 5);
    now.mockReturnValue(10000 + 400);
    expect(introWait()).toBeCloseTo(HERO.after - 0.4, 5);
    now.mockReturnValue(10000 + HERO.after * 1000 + 1);
    expect(introWait()).toBe(0);
    now.mockRestore();
  });
});
