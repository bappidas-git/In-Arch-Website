/* ============================================
   Case study / Lightbox
   --------------------------------------------
   <Lightbox items={galleryItems} start={1} title="…" onClose={…} returnTo={(i) => button} />

   A dialog rendered through Portal (tone dark, forest at 96 %): the
   photograph at up to the viewport's size with its caption, a counter
   ("2 / 3", announced as "Photograph 2 of 3"), previous / next
   IconButtons (so nothing needs dragging) and a close button.

   - Arrow keys move (the track itself is a focus stop, as a scroll region
     must be), Escape closes; focus is trapped inside (useFocusTrap)
     and returned to the photograph that opened the lightbox; the page
     behind is scroll-locked (useScrollLock — the shared hook, so the lock
     is released on close and on a route change, when the page unmounts).
   - On touch, the photographs sit in a native horizontal scroller with
     mandatory scroll-snap, so a swipe moves one photograph too. The
     counter follows the scroll position, whatever moved it.
   - The large sources (1440 / 1920 px) are requested only when it opens:
     nothing here renders until then. The current photograph and its
     neighbours load at once; the rest when they come near.
   - Rotating or resizing keeps the current photograph in place and fitted
     (CSS max sizes in svh / vw).
   - Motion: the backdrop fades in (240 ms) and the photograph zooms from
     0.96 (400 ms, expo); closing fades out in 240 ms. Under reduced motion
     it appears and leaves at once (prompt 16: overlays are instant there).
   ============================================ */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Portal from '../../../components/ui/Portal/Portal';
import IconButton from '../../../components/ui/IconButton/IconButton';
import Picture from '../../../components/ui/Picture/Picture';
import VisuallyHidden from '../../../components/ui/VisuallyHidden/VisuallyHidden';
import { useIsoLayoutEffect } from '../../../components/ui/_shared/refs';
import useFocusTrap from '../../../hooks/useFocusTrap';
import useScrollLock from '../../../hooks/useScrollLock';
import { useReducedMotion, DUR } from '../../../motion';
import styles from './Lightbox.module.css';

export const LIGHTBOX_TITLE_ID = 'project-lightbox-title';

/** Exit duration (ms): the 240 ms fade (DUR.hover); none under reduced motion. */
export const EXIT_MS = Math.round(DUR.hover * 1000);
export const EXIT_MS_REDUCED = 0;

// The least height the bars and the caption take (px): a short landscape
// screen's. Erring small makes `sizes` err towards the larger file.
const BARS = 96;

/**
 * `sizes` for a photograph shown at up to the viewport's size: as wide as
 * the viewport, unless the viewport is wider than the photograph's ratio
 * allows, when its height (minus the bars) sets the width. It only picks
 * the file; the box is sized in CSS.
 */
export const lightboxSizes = (ratio) => {
  const r = Math.round(ratio * 1000);
  return `(min-aspect-ratio: ${r}/1000) calc((100vh - ${BARS}px) * ${(r / 1000).toFixed(3)}), 100vw`;
};

/** "2 / 3" and its announcement. */
export const counterText = (index, count) => ({
  visible: `${index + 1} / ${count}`,
  spoken: `Photograph ${index + 1} of ${count}`,
});

const clamp = (i, count) => Math.max(0, Math.min(count - 1, i));

const Lightbox = ({ items, start = 0, title, onClose, returnTo }) => {
  const count = items.length;
  const reduce = useReducedMotion();
  const location = useLocation();
  const rootRef = useRef(null);
  const trackRef = useRef(null);
  const closeRef = useRef(null);
  const [current, setCurrent] = useState(() => clamp(start, count));
  const currentRef = useRef(current);
  currentRef.current = current;
  const [leaving, setLeaving] = useState(false);
  const active = !leaving;

  const requestClose = useCallback(() => setLeaving(true), []);

  // The page behind stays put; released the moment the lightbox starts to
  // leave (or unmounts with the page on a route change).
  useScrollLock(active);
  useFocusTrap(rootRef, active, { initialFocus: closeRef, returnFocus: false, onEscape: requestClose });

  // Focus goes back to the photograph that opened the lightbox — after the
  // scroll lock (declared above) has put the page back.
  useEffect(() => {
    if (!active) return undefined;
    return () => {
      const el = returnTo ? returnTo(start) : null;
      if (el && el.isConnected) el.focus({ preventScroll: true });
    };
  }, [active, returnTo, start]);

  // Leave, then tell the gallery to unmount.
  useEffect(() => {
    if (!leaving) return undefined;
    const timer = window.setTimeout(onClose, reduce ? EXIT_MS_REDUCED : EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [leaving, onClose, reduce]);

  // A navigation while open (back / forward) closes it.
  const firstKey = useRef(location.key);
  useEffect(() => {
    if (location.key !== firstKey.current) requestClose();
  }, [location.key, requestClose]);

  /* ---- position ---- */

  const placeAt = useCallback((index, behavior = 'auto') => {
    const track = trackRef.current;
    if (!track) return;
    const left = index * track.clientWidth;
    if (typeof track.scrollTo === 'function') {
      try {
        track.scrollTo({ left, behavior });
        return;
      } catch (e) {
        // fall through to the plain assignment
      }
    }
    track.scrollLeft = left;
  }, []);

  // Open on the photograph that was pressed, before the first paint.
  useIsoLayoutEffect(() => {
    placeAt(currentRef.current, 'auto');
  }, [placeAt]);

  // Keep the current photograph in place through a resize or a rotation.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver !== 'function') return undefined;
    const observer = new ResizeObserver(() => placeAt(currentRef.current, 'auto'));
    observer.observe(track);
    return () => observer.disconnect();
  }, [placeAt]);

  // The counter follows the scroll position (finger, buttons, keys).
  const frame = useRef(0);
  const onScroll = () => {
    if (frame.current) return;
    frame.current = window.requestAnimationFrame(() => {
      frame.current = 0;
      const track = trackRef.current;
      if (!track || !track.clientWidth) return;
      const index = clamp(Math.round(track.scrollLeft / track.clientWidth), count);
      if (index !== currentRef.current) setCurrent(index);
    });
  };
  useEffect(() => () => window.cancelAnimationFrame(frame.current), []);

  const go = useCallback(
    (index) => {
      const next = clamp(index, count);
      setCurrent(next);
      placeAt(next, reduce ? 'auto' : 'smooth');
    },
    [count, placeAt, reduce]
  );

  const onKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(currentRef.current + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(currentRef.current - 1);
    }
  };

  const counter = counterText(current, count);
  const atStart = current === 0;
  const atEnd = current === count - 1;

  return (
    <Portal tone="dark">
      <div
        ref={rootRef}
        className={styles.lightbox}
        role="dialog"
        aria-modal="true"
        aria-labelledby={LIGHTBOX_TITLE_ID}
        data-state={leaving ? 'leaving' : 'open'}
        data-shell-float=""
        data-ia-lightbox=""
        onKeyDown={onKeyDown}
      >
        <div className={styles.backdrop} aria-hidden="true" />

        <div className={styles.top}>
          <VisuallyHidden as="h2" id={LIGHTBOX_TITLE_ID}>
            {title}: photographs
          </VisuallyHidden>
          <IconButton ref={closeRef} label="Close photographs" icon="close" onClick={requestClose} className={styles.close} />
        </div>

        {/* A scroll region must be reachable by keyboard: the track is a
            focus stop, and the arrow keys move it one photograph. */}
        <div
          ref={trackRef}
          className={styles.track}
          onScroll={onScroll}
          tabIndex={count > 1 ? 0 : -1}
          role="group"
          aria-label={count > 1 ? 'Photographs — use the arrow keys to move' : 'Photograph'}
        >
          {items.map((item, i) => {
            const near = Math.abs(i - current) <= 1;
            return (
              <figure
                key={item.key}
                className={styles.slide}
                style={{ '--photo-ratio': item.ratio }}
                aria-hidden={i === current ? undefined : 'true'}
              >
                <div className={styles.stage}>
                  <Picture
                    image={item.key}
                    sizes={lightboxSizes(item.ratio)}
                    alt=""
                    loading={near ? 'eager' : undefined}
                    className={styles.picture}
                    imgClassName={styles.img}
                  />
                </div>
                <figcaption className={`ia-t-caption ${styles.caption}`}>{item.caption}</figcaption>
              </figure>
            );
          })}
        </div>

        <div className={styles.bottom} data-single={count < 2 ? '' : undefined}>
          {count > 1 && (
            <IconButton
              label="Previous photograph"
              icon="arrow-left"
              onClick={() => go(current - 1)}
              aria-disabled={atStart ? 'true' : undefined}
            />
          )}
          <p className={`ia-t-label ${styles.counter}`} aria-live="polite" aria-atomic="true">
            <span aria-hidden="true">{counter.visible}</span>
            <VisuallyHidden>{counter.spoken}</VisuallyHidden>
          </p>
          {count > 1 && (
            <IconButton
              label="Next photograph"
              icon="arrow-right"
              onClick={() => go(current + 1)}
              aria-disabled={atEnd ? 'true' : undefined}
            />
          )}
        </div>
      </div>
    </Portal>
  );
};

export default Lightbox;
