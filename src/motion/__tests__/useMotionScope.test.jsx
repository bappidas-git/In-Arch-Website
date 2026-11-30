/* ============================================
   useMotionScope — the matchMedia conditions (prompt 17)
   GSAP 3.15 treats a condition NAMED `all` as always on and never records
   it, so the first media-change pass afterwards (ScrollTrigger's own
   `(orientation: portrait)` query fires one on every rotation) reads it as
   toggled and reverts the scope: every revealed element went back to
   hidden. The hook must keep an always-true condition under another key.
   ============================================ */

import React from 'react';
import { render } from '@testing-library/react';
import { gsap } from '../gsapSetup';
import useMotionScope from '../useMotionScope';

const Probe = () => {
  const ref = useMotionScope();
  return (
    <section ref={ref}>
      <p data-m="rise">Text</p>
    </section>
  );
};

describe('useMotionScope matchMedia conditions', () => {
  let added;
  let spy;

  beforeEach(() => {
    added = [];
    const real = gsap.matchMedia.bind(gsap);
    spy = jest.spyOn(gsap, 'matchMedia').mockImplementation((...args) => {
      const mm = real(...args);
      const add = mm.add.bind(mm);
      mm.add = (conditions, fn, scope) => {
        added.push(conditions);
        return add(conditions, fn, scope);
      };
      return mm;
    });
  });

  afterEach(() => spy.mockRestore());

  test('never uses the key `all`, and keeps an always-true query', () => {
    const { unmount } = render(<Probe />);
    expect(added.length).toBeGreaterThan(0);
    added.forEach((conditions) => {
      expect(typeof conditions).toBe('object');
      expect(Object.keys(conditions)).not.toContain('all');
      expect(Object.values(conditions)).toContain('all');
    });
    unmount();
  });
});
