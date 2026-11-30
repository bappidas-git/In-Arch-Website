/* ============================================
   LottieIcon — an animated content icon, played once
   --------------------------------------------
   <LottieIcon name="process-03-concept" size={48} />
   <LottieIcon name="status-done" icon="status-done" size={96} title="Sent" />

   - Shows the matching static SVG (LineIcon `icon`, default = `name`) first.
   - Loads the player (lottie-web's light build, through a dynamic import,
     so it never enters the main bundle) and the JSON
     (public/images/inarch/lottie/<name>.json) only when the icon comes
     within 200 px of the viewport.
   - Plays once when at least half of it is visible, then stays on its last
     frame. If the player is ready while the icon is still off-screen, it
     waits on its blank first frame (armed), so the icon draws itself on
     arrival like any reveal; if the icon is already in view, the static
     drawing fades out (400 ms) while the line draws over it — never a jump
     from the finished icon to an empty frame (prompt 16).
   - Every line is 1.5 CSS px at every size, like the static set
     (vector-effect: non-scaling-stroke on the player's paths).
   - Keeps the static SVG on error, under reduced motion (the player is
     never requested) and where IntersectionObserver does not exist.

   The animations are drawn on a 48 px canvas; the CSS keeps their stroke at
   1.5 px at any size (32, 48, 96 …).
   ============================================ */

import React, { forwardRef, useEffect, useRef, useState } from 'react';
import cx from '../_shared/cx';
import { useMergedRef } from '../_shared/refs';
import { useReducedMotion } from '../../../motion/reducedMotion';
import LineIcon from '../LineIcon/LineIcon';
import styles from './LottieIcon.module.css';

export const lottieUrl = (name) => `/images/inarch/lottie/${name}.json`;

const LottieIcon = forwardRef(function LottieIcon({ name, icon, size = 48, title, className, style, ...rest }, forwardedRef) {
  const root = useRef(null);
  const host = useRef(null);
  const ref = useMergedRef(forwardedRef, root);
  const reduced = useReducedMotion();
  // 'still' (the static drawing) · 'armed' (off-screen, the player waits on
  // its blank first frame) · 'playing'
  const [phase, setPhase] = useState('still');

  useEffect(() => {
    const el = root.current;
    if (reduced || !el || typeof IntersectionObserver === 'undefined') return undefined;
    let anim = null;
    let half = null;
    let cancelled = false;

    const start = () =>
      import('lottie-web/build/player/lottie_light')
        .then(({ default: lottie }) => {
          if (cancelled || !host.current) return;
          anim = lottie.loadAnimation({
            container: host.current,
            renderer: 'svg',
            loop: false,
            autoplay: false,
            path: lottieUrl(name),
            rendererSettings: { progressiveLoad: true },
          });
          anim.addEventListener('data_failed', () => {
            if (!cancelled) setPhase('still');
          });
          anim.addEventListener('DOMLoaded', () => {
            if (cancelled) return;
            half = new IntersectionObserver(
              ([entry]) => {
                if (!entry) return;
                if (entry.intersectionRatio >= 0.5) {
                  half.disconnect();
                  setPhase('playing');
                  anim.goToAndPlay(0, true);
                } else if (!entry.isIntersecting) {
                  // Nobody sees the swap: wait on the blank first frame.
                  setPhase((p) => (p === 'still' ? 'armed' : p));
                }
              },
              { threshold: [0, 0.5] }
            );
            half.observe(el);
          });
        })
        .catch(() => {
          if (!cancelled) setPhase('still');
        });

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry || !entry.isIntersecting) return;
        near.disconnect();
        start();
      },
      { rootMargin: '200px 0px' }
    );
    near.observe(el);

    return () => {
      cancelled = true;
      near.disconnect();
      if (half) half.disconnect();
      if (anim) anim.destroy();
      setPhase('still');
    };
  }, [name, reduced]);

  const active = reduced ? 'still' : phase;

  return (
    <span
      ref={ref}
      className={cx(styles.lottie, className)}
      style={{ width: size, height: size, ...style }}
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      data-lottie={name}
      data-phase={active}
      {...rest}
    >
      <LineIcon name={icon || name} size={size} className={styles.still} />
      {!reduced && <span ref={host} className={styles.player} />}
    </span>
  );
});

export default LottieIcon;
