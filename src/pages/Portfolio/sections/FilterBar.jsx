/* ============================================
   Portfolio / 02 — the filter bar
   --------------------------------------------
   A row of Chips: "All" followed by only the categories that hold at
   least one project, each with its count ("All 7", "Interior Design 4",
   "Modular Kitchens 3"). The row is a group named "Filter projects by
   category"; each chip is a toggle button (`aria-pressed`) and exactly
   one is pressed — none in the empty state. A visually hidden status
   region announces the result ("Showing 3 projects in Modular Kitchens").
   The chips never unmount, so focus stays on the one that was pressed.

   - Phones: the chips scroll sideways (native scroll, no snap), edge to
     edge with the gutter as padding, 44 px tall; the pressed chip is
     scrolled into view (horizontally only — the page never moves).
   - Desktop (1024 px and up): the row sits under a hairline and is
     `position: sticky` at the top of the viewport while the grid scrolls,
     on the tone's ground; once it is stuck a hairline appears beneath it
     (a sentinel above it is watched; the line is always there, transparent
     until then, so nothing shifts).

   The bar is a direct child of the projects band, so it sticks for exactly
   as long as the grid is on screen.
   ============================================ */

import React, { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Chip from '../../../components/ui/Chip/Chip';
import Container from '../../../components/ui/Container/Container';
import { useMergedRef } from '../../../components/ui/_shared/refs';
import { prefersReducedMotion } from '../../../motion/reducedMotion';
import { HERO, STAGGER, delayAttr } from '../../../motion/tokens';
import { ALL } from '../usePortfolioFilter';
import styles from './FilterBar.module.css';

// The filter rises in the hero's reading order: after the header's eyebrow,
// lede and count (each one STAGGER.items apart from HERO.after).
export const FILTER_DELAY = delayAttr(HERO.after + 3 * STAGGER.items);

export const FILTER_GROUP_LABEL = 'Filter projects by category';

/** Scroll the row sideways so `chip` is inside its padding box. */
const revealChip = (row, chip, smooth) => {
  if (!row || !chip || row.scrollWidth <= row.clientWidth) return;
  const box = row.getBoundingClientRect();
  const own = chip.getBoundingClientRect();
  const style = window.getComputedStyle(row);
  const padStart = parseFloat(style.scrollPaddingLeft) || 0;
  const padEnd = parseFloat(style.scrollPaddingRight) || 0;
  let delta = 0;
  if (own.left < box.left + padStart) delta = own.left - (box.left + padStart);
  else if (own.right > box.right - padEnd) delta = own.right - (box.right - padEnd);
  if (Math.abs(delta) < 1) return;
  row.scrollTo({ left: row.scrollLeft + delta, behavior: smooth ? 'smooth' : 'instant' });
};

const FilterBar = forwardRef(function FilterBar({ options, active, onChange, message, allRef }, ref) {
  const barRef = useRef(null);
  const mergedRef = useMergedRef(ref, barRef);
  const rowRef = useRef(null);
  const sentinelRef = useRef(null);
  const chipRefs = useRef(new Map());
  const first = useRef(true);
  const [stuck, setStuck] = useState(false);

  // The pressed chip in view: at once on arrival, smoothly afterwards.
  useLayoutEffect(() => {
    const chip = active ? chipRefs.current.get(active) : null;
    revealChip(rowRef.current, chip, !first.current && !prefersReducedMotion());
    first.current = false;
  }, [active]);

  // Stuck = the sentinel above the bar has scrolled off the top.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver !== 'function') return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const setChipRef = (id) => (node) => {
    if (node) chipRefs.current.set(id, node);
    else chipRefs.current.delete(id);
    if (id === ALL && allRef) allRef.current = node;
  };

  return (
    <>
      <div ref={sentinelRef} className={styles.sentinel} aria-hidden="true" />
      <div ref={mergedRef} className={styles.bar} data-stuck={stuck ? '' : undefined} data-portfolio-bar="">
        <Container className={styles.inner}>
          <div
            ref={rowRef}
            className={styles.row}
            role="group"
            aria-label={FILTER_GROUP_LABEL}
            data-m="rise"
            data-m-now=""
            data-m-delay={FILTER_DELAY}
          >
            {options.map((option) => (
              <Chip
                key={option.id}
                ref={setChipRef(option.id)}
                pressed={active === option.id}
                count={option.count}
                onClick={() => {
                  if (active !== option.id) onChange(option.id);
                }}
                className={styles.chip}
              >
                {option.title}
              </Chip>
            ))}
          </div>
        </Container>
        <p className="ia-visually-hidden" role="status" aria-live="polite" aria-atomic="true">
          {message}
        </p>
      </div>
    </>
  );
});

export default FilterBar;
