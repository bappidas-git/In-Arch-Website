/* ============================================
   Motion tokens — the one choreography (prompt 16)
   ============================================ */

import { DUR, DUR_NAMED, GROUP, HERO, STAGGER, delayAttr, staggerFor } from '../tokens';

test('the named exceptions are the contract\'s values', () => {
  expect(DUR_NAMED).toEqual({
    rule: 0.9,
    shutterImage: 1.4,
    overlayIn: 0.5,
    overlayOut: 0.35,
    curtainLift: 0.55,
    heroSettle: 1.6,
    reflow: 0.6,
  });
  expect(Object.values(DUR)).toEqual([0.15, 0.24, 0.4, 0.7, 1.0]);
});

test('the hero: image, then lines, then the supporting text once the first line has landed', () => {
  expect(HERO.image).toBe(0);
  expect(HERO.lines).toBeGreaterThan(HERO.image);
  // expo.out has covered 97 % of a line's travel at half its duration
  expect(HERO.after).toBeCloseTo(HERO.lines + DUR.hero / 2, 5);
  expect(delayAttr(HERO.after)).toBe('0.65');
  expect(delayAttr(HERO.after + STAGGER.items)).toBe('0.73');
});

test('a group never staggers past its limit, and a small group keeps the 0.08 s step', () => {
  expect(staggerFor(1)).toBe(0);
  expect(staggerFor(4)).toBe(STAGGER.items);
  expect(staggerFor(14, GROUP.max) * 13).toBeCloseTo(GROUP.max, 5);
  // below the hero, a group is done within 1.2 s of entering
  [2, 5, 9, 20].forEach((n) => {
    expect(DUR.reveal + staggerFor(n, GROUP.rise) * (n - 1)).toBeLessThanOrEqual(1.2 + 1e-9);
    expect(DUR.hero + staggerFor(n, GROUP.lines, STAGGER.lines) * (n - 1)).toBeLessThanOrEqual(1.2 + 1e-9);
    expect(DUR_NAMED.rule + staggerFor(n, GROUP.rule) * (n - 1)).toBeLessThanOrEqual(1.2 + 1e-9);
  });
});
