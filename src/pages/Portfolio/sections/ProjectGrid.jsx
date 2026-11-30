/* ============================================
   Portfolio / 03 — the grid (and its re-flow when the filter changes)
   --------------------------------------------
   Every project in src/data/projects.js is rendered once, in data order, as
   a list item holding a ProjectTile (portfolio number, category, title,
   cover; it links to /portfolio/<slug>). The filter hides the ones that do
   not match (`hidden`), so the same elements can be measured before and
   after a change. The invitation tile (InviteTile) is always the next
   slot after the last visible project, so the page ends inside the grid.

   Layout — by each tile's position among the VISIBLE tiles:
   - Phones (one column): 4:5 and 3:2 alternate (`-cover-tall` /
     `-cover-wide`), 48 px apart; the 3:2 tiles sit 20 px further in on the
     right, so the column is not a ruler-straight stack.
   - Tablet (two columns): 4:5 throughout; the right column 96 px lower.
   - Desktop (12 columns): a four-tile pattern that repeats —
       A 1–7 (3:2) · B 9–12 (4:5), 96 px lower ·
       C 1–4 (4:5) · D 6–12 (3:2), 64 px lower — 128 px between rows.
     A wide slot and a narrow slot are about the same height (a 7-column
     3:2 frame against a 4-column 4:5 one), which is what lets the pattern
     read as one staggered spread. From 1920 it keeps its proportions inside
     the 1680 px content width.
   The invitation tile is 4:5 and four columns wide in every slot (at the
   slot's outer edge on desktop), and is never inset on phones.

   Re-flow (GSAP Flip, registered here so it ships in this page's chunk
   only; 600 ms power3.inOut, transform and opacity only):
   - a tile that stays and keeps its shape slides to its new place;
   - a tile that leaves fades out where it was (absolute, so the others can
     take its place — `absoluteOnLeave`); a tile that enters fades in;
   - a tile that stays but changes shape (a 4:5 slot becoming a 3:2 one)
     cannot slide without being stretched, so it cross-fades: a copy of its
     old self fades out in an inert layer while it fades in at its new
     place;
   - the grid's height is held at its old value until the re-flow ends, so
     neither the grid nor the page collapses under the visitor mid-move;
   - when the filter bar is stuck (desktop, visitor inside the grid), the
     page glides back to the top of the results with the same timing, so
     nobody is left looking at empty space or the footer. It never scrolls
     down, and any wheel, touch or key press stops it.
   A change during a re-flow starts from wherever the tiles are (Flip
   records the in-flight state first). Under reduced motion the grid simply
   re-renders.

   Reveals (the shutter and the caption's rise) are wired only on tiles that
   are shown: a hidden tile has no box, and a `once` ScrollTrigger on a
   zero-size element can kill itself while another trigger is being created
   (ScrollTrigger 3.15 then reads a trigger that is gone and throws). A tile
   that appears later simply fades in through the re-flow.

   The change is caught in two commits: the URL's filter changes first
   (`filterKey`), the old layout is measured in a layout effect, then the
   new layout is rendered and animated — before the browser paints either.
   So a change from a chip, the empty state's "Show all work" or a direct
   URL change all re-flow the same way.
   ============================================ */

import React, { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Flip } from 'gsap/Flip';
import { gsap, useGSAP, scheduleRefresh } from '../../../motion/gsapSetup';
import { getCategory, projects as allProjects } from '../../../data/projects';
import ProjectTile from '../../../components/ui/ProjectTile/ProjectTile';
import { prefersReducedMotion } from '../../../motion/reducedMotion';
import { DUR_NAMED, EASE, HERO, STAGGER, delayAttr } from '../../../motion/tokens';
import { FILTER_DELAY } from './FilterBar';
import InviteTile from './InviteTile';
import styles from './ProjectGrid.module.css';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(Flip);
}

/** The re-flow's own duration (the index's named "portfolio re-flow"). */
export const REFLOW = { duration: DUR_NAMED.reflow, ease: EASE.mask };

export const MEDIA = { tablet: '(min-width: 768px)', desktop: '(min-width: 1024px)' };

/** Desktop slot of the i-th visible tile. */
export const deskSlot = (i) => 'abcd'[i % 4];
/** A and D are the 3:2 slots on desktop; B and C the 4:5 ones. */
export const deskShape = (i) => (i % 4 === 0 || i % 4 === 3 ? 'wide' : 'tall');
/** Phones alternate 4:5 and 3:2, starting with 4:5. */
export const phoneShape = (i) => (i % 2 ? 'wide' : 'tall');

/** The tile's shape at a breakpoint ('phone' · 'tablet' · 'desktop'). */
export const shapeAt = (i, bp) => {
  if (bp === 'desktop') return deskShape(i);
  if (bp === 'tablet') return 'tall';
  return phoneShape(i);
};

const RATIO = { tall: '4/5', wide: '3/2' };

// Rendered widths (the content column is the viewport minus two gutters,
// capped at 1680 px; 12 columns with 32 / 40 px gaps from 1024 px):
//   7 columns ≈ 52–53 % of the viewport, 888 px at the cap;
//   4 columns ≈ 28.5–29 %, 490 px at the cap;
//   tablet half column ≈ 44–45 %; phones the column minus the 20 px inset.
const SIZES_DESKTOP = {
  wide: '(min-width: 1680px) 888px, (min-width: 1024px) 53vw',
  tall: '(min-width: 1680px) 490px, (min-width: 1024px) 29vw',
};
const SIZES_TABLET = '(min-width: 768px) 45vw';
const SIZES_PHONE = { tall: 'calc(100vw - 2.5rem)', wide: 'calc(100vw - 3.75rem)' };

/** `sizes` for the i-th visible tile. */
export const tileSizes = (i) => `${SIZES_DESKTOP[deskShape(i)]}, ${SIZES_TABLET}, ${SIZES_PHONE[phoneShape(i)]}`;

/** Everything a tile needs for the i-th visible slot. */
export const tileLayout = (project, i) => {
  const phone = phoneShape(i);
  const desk = deskShape(i);
  return {
    image: project.cover[phone],
    ratio: RATIO[phone],
    ratioMd: RATIO.tall,
    ratioLg: RATIO[desk],
    art: [
      { media: MEDIA.desktop, image: project.cover[desk] },
      { media: MEDIA.tablet, image: project.cover.tall },
    ],
    sizes: tileSizes(i),
  };
};

const currentBreakpoint = () => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'phone';
  if (window.matchMedia(MEDIA.desktop).matches) return 'desktop';
  if (window.matchMedia(MEDIA.tablet).matches) return 'tablet';
  return 'phone';
};

const INVITE_KEY = '__invite';
const indexMap = (slugs) => new Map(slugs.map((slug, i) => [slug, i]));
const USER_SCROLL_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'];

/**
 * Glide the page to `top` over the re-flow's duration (a plain rAF loop, so
 * nothing is left to revert on unmount). Stops at once for any input.
 * @returns {Function} cancel
 */
const glideTo = (top) => {
  const from = window.scrollY;
  const distance = top - from;
  if (Math.abs(distance) < 1) return () => {};
  const ease = gsap.parseEase(REFLOW.ease);
  const start = performance.now();
  let frame = 0;
  const cancel = () => {
    window.cancelAnimationFrame(frame);
    USER_SCROLL_EVENTS.forEach((type) => window.removeEventListener(type, cancel));
  };
  const step = (now) => {
    const t = Math.min(1, (now - start) / (REFLOW.duration * 1000));
    window.scrollTo({ top: from + distance * ease(t), behavior: 'instant' });
    if (t < 1) frame = window.requestAnimationFrame(step);
    else cancel();
  };
  USER_SCROLL_EVENTS.forEach((type) => window.addEventListener(type, cancel, { passive: true }));
  frame = window.requestAnimationFrame(step);
  return cancel;
};

/**
 * Where the page should glide to after a change, or null: only while the
 * sticky bar is stuck (desktop) and the results' top is above it.
 */
const glideTarget = (wrap, bar) => {
  if (!wrap || !bar || typeof window === 'undefined') return null;
  if (!window.matchMedia(MEDIA.desktop).matches) return null;
  const barBox = bar.getBoundingClientRect();
  if (barBox.top > 1) return null; // not stuck
  const top = wrap.getBoundingClientRect().top;
  const gap = 32;
  if (top >= barBox.bottom + gap) return null;
  return Math.max(0, window.scrollY + top - barBox.height - gap);
};

/**
 * One project's cell. Memoised: a filter change re-renders only the cells
 * whose visibility or slot changes (the first of the two commits changes
 * none), which keeps the click's own frame short.
 */
/**
 * The second tile shares the first screen only where two tiles share a row
 * (from 768 px); on phones it is below the fold, so it stays lazy there
 * (prompt 16: only first-screen images load eagerly). Read once, as a load
 * hint.
 */
const twoUp = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 768px)').matches;

const GridCell = memo(function GridCell({ project, dataIndex, i, visible }) {
  const layout = tileLayout(project, i);
  const category = getCategory(project.category);
  return (
    <li
      className={styles.cell}
      hidden={!visible}
      data-slug={project.slug}
      data-slot={deskSlot(i)}
      data-phone={phoneShape(i)}
      data-col={i % 2 ? 'right' : 'left'}
    >
      <ProjectTile
        to={`/portfolio/${project.slug}`}
        image={layout.image}
        ratio={layout.ratio}
        ratioMd={layout.ratioMd}
        ratioLg={layout.ratioLg}
        art={layout.art}
        sizes={layout.sizes}
        index={dataIndex + 1}
        category={category ? category.title : ''}
        title={project.title}
        priority={visible && i === 0}
        loading={visible && i === 1 && twoUp() ? 'eager' : undefined}
        reveal={visible}
        rise={visible}
      />
    </li>
  );
});

const ProjectGrid = ({ projects, filterKey, barRef }) => {
  const wrapRef = useRef(null);
  const gridRef = useRef(null);
  const ghostsRef = useRef(null);
  const timelineRef = useRef(null);
  const glideRef = useRef(null);
  const pendingRef = useRef(null);

  const nextSlugs = useMemo(() => projects.map((p) => p.slug), [projects]);
  // What is on screen. It follows `filterKey` one commit later, so the old
  // layout can be measured first.
  const [shown, setShown] = useState(() => ({ key: filterKey, slugs: nextSlugs, previous: [] }));

  const { contextSafe } = useGSAP({ scope: wrapRef });

  /* ---- first screen: tiles already in view open with the page ---- */
  // Runs before the section's useMotionScope (a parent's layout effect), so
  // their shutters and captions are wired as `data-m-now` — they start as
  // the page curtain lifts instead of playing unseen beneath it.
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const fold = window.innerHeight;
    let n = 0;
    Array.from(grid.children).forEach((cell) => {
      if (cell.hidden || cell.getBoundingClientRect().top >= fold) return;
      // The grid is this page's picture (prompt 16): each tile's shutter
      // opens from HERO.image, one STAGGER.items after the tile before; its
      // caption rises with the header's text, after the filter (the hook
      // staggers those in reading order).
      cell.querySelectorAll('[data-m]').forEach((el) => {
        el.setAttribute('data-m-now', '');
        el.setAttribute(
          'data-m-delay',
          el.getAttribute('data-m') === 'shutter' ? delayAttr(HERO.image + n * STAGGER.items) : FILTER_DELAY
        );
      });
      n += 1;
    });
  }, []);

  /* ---- 1. the filter changed: measure the old layout, then switch ---- */
  useLayoutEffect(() => {
    if (filterKey === shown.key) return;
    const grid = gridRef.current;
    const wrap = wrapRef.current;
    const before = shown.slugs;
    const after = nextSlugs;
    pendingRef.current = null;

    if (glideRef.current) glideRef.current();
    const glide = glideTarget(wrap, barRef && barRef.current);

    // Reflow only between two non-empty results, with motion allowed.
    if (grid && before.length && after.length && !prefersReducedMotion()) {
      const height = grid.getBoundingClientRect().height; // before any clean-up
      const cells = Array.from(grid.children);
      // Records where every tile is right now (mid-flight too), then brings
      // any running re-flow to its end.
      // `simple`: the tiles are never rotated or skewed, so Flip can skip
      // the matrix walk — about half of its measuring cost.
      const state = Flip.getState(cells, { simple: true });
      if (timelineRef.current) {
        timelineRef.current.progress(1);
        timelineRef.current.kill();
        timelineRef.current = null;
      }

      // Tiles that stay but change shape leave a copy of their old self.
      const bp = currentBreakpoint();
      const was = indexMap(before);
      const will = indexMap(after);
      const layer = ghostsRef.current;
      const origin = layer.getBoundingClientRect();
      const changers = [];
      const ghosts = [];
      cells.forEach((cell) => {
        const slug = cell.getAttribute('data-slug');
        if (slug === INVITE_KEY || !was.has(slug) || !will.has(slug)) return;
        if (shapeAt(was.get(slug), bp) === shapeAt(will.get(slug), bp)) return;
        const box = state.getElementState(cell).bounds;
        const ghost = cell.cloneNode(true);
        ghost.removeAttribute('data-flip-id');
        ghost.removeAttribute('data-slug');
        Object.assign(ghost.style, {
          position: 'absolute',
          margin: '0',
          left: `${box.left - origin.left}px`,
          top: `${box.top - origin.top}px`,
          width: `${box.width}px`,
          height: `${box.height}px`,
          transform: 'none',
        });
        layer.appendChild(ghost);
        ghosts.push(ghost);
        changers.push(cell);
      });

      pendingRef.current = { state, height, changers, ghosts, glide };
    } else if (glide !== null) {
      // No re-flow: place the results' start under the bar at once.
      window.scrollTo({ top: glide, behavior: 'instant' });
    }

    setShown({ key: filterKey, slugs: after, previous: before });
  }, [filterKey]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- 2. the new layout is in the DOM: animate from the old one ---- */
  const reflow = contextSafe(({ state, height, changers, ghosts, glide }) => {
    const grid = gridRef.current;
    if (!grid) return;
    const cells = Array.from(grid.children);
    const targets = cells.filter((cell) => !changers.includes(cell));

    grid.style.minHeight = `${height}px`;
    let done = false;
    const cleanUp = () => {
      if (done) return;
      done = true;
      ghosts.forEach((ghost) => ghost.remove());
      if (gridRef.current) gridRef.current.style.minHeight = '';
      scheduleRefresh(); // tile reveals measure their new places
    };

    const timeline = gsap.timeline({ onComplete: cleanUp, onInterrupt: cleanUp });
    timeline.add(
      Flip.from(state, {
        targets,
        duration: REFLOW.duration,
        ease: REFLOW.ease,
        scale: true,
        simple: true,
        absoluteOnLeave: true,
        onEnter: (els) =>
          gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration: REFLOW.duration, ease: REFLOW.ease }),
        onLeave: (els) => gsap.to(els, { opacity: 0, duration: REFLOW.duration, ease: REFLOW.ease }),
      }),
      0
    );
    if (changers.length) {
      timeline.fromTo(
        changers,
        { opacity: 0 },
        { opacity: 1, duration: REFLOW.duration, ease: REFLOW.ease, clearProps: 'opacity' },
        0
      );
    }
    if (ghosts.length) {
      timeline.to(ghosts, { opacity: 0, duration: REFLOW.duration, ease: REFLOW.ease }, 0);
    }
    timelineRef.current = timeline;

    if (glide !== null) glideRef.current = glideTo(glide);
  });

  useLayoutEffect(() => {
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (pending) reflow(pending);
  }, [shown.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Leaving the page mid-glide must not keep scrolling the next one.
  useLayoutEffect(
    () => () => {
      if (glideRef.current) glideRef.current();
    },
    []
  );

  /* ---- render ---- */
  const now = indexMap(shown.slugs);
  const then = indexMap(shown.previous);
  // A hidden tile keeps the slot it last had, so one that is fading out
  // keeps its shape while it does.
  const slotOf = (slug, fallback) => (now.has(slug) ? now.get(slug) : then.has(slug) ? then.get(slug) : fallback);
  const count = shown.slugs.length;
  const inviteIndex = count;
  const lastRight = count > 0 && inviteIndex % 2 === 1;

  return (
    <div ref={wrapRef} className={styles.wrap}>
      <ul ref={gridRef} className={styles.grid} hidden={count === 0} data-ends={lastRight ? 'right' : 'left'}>
        {allProjects.map((project, dataIndex) => (
          <GridCell
            key={project.slug}
            project={project}
            dataIndex={dataIndex}
            i={slotOf(project.slug, dataIndex)}
            visible={now.has(project.slug)}
          />
        ))}
        <li
          key={INVITE_KEY}
          className={`${styles.cell} ${styles.invite}`}
          hidden={count === 0}
          data-slug={INVITE_KEY}
          data-slot={deskSlot(inviteIndex)}
          data-col={inviteIndex % 2 ? 'right' : 'left'}
        >
          <InviteTile motion={count > 0} />
        </li>
      </ul>
      <div ref={ghostsRef} className={styles.ghosts} aria-hidden="true" inert="" />
    </div>
  );
};

export default ProjectGrid;
