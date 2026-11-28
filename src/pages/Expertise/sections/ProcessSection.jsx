/* ============================================
   Expertise / 03 — The process (#process)
   --------------------------------------------
   The seven steps (src/data/process.js, PDF §7), titles and descriptions
   verbatim, as one ordered list.

   - Phones and tablets: a vertical timeline. A 1 px line runs down the
     left from icon to icon (one segment per step, drawn downwards as the
     step arrives); each step has its animated icon on the line
     (LottieIcon, 32 px, played once as it comes into view), its numeral,
     its title (display-sm) and its description.
   - From 1024: scroll-led with CSS sticky — nothing is pinned. The left
     column (1–5) stays in view and shows the active step: its numeral at
     display-2xl, "03 / 07", and its icon at 96 px. The right column (7–12)
     lists the steps, about 45 vh each; the active step changes as each one
     crosses the middle of the viewport (an IntersectionObserver, no scroll
     listener) with an opacity cross-fade. Each panel icon plays once, the first time its step
     becomes active; until then it is the static drawing.
   - The panel repeats the list, so it is hidden from assistive technology.

   The Lottie player and files load only as an icon comes near the viewport
   (LottieIcon), so never on first load; a hidden icon (the list's icons on
   desktop, the panel below 1024) never loads at all. Every icon is drawn
   with a 1.5 px line at every size, like the static set.

   Reduced motion: static icons (no player is requested), and the panel's
   step switches without fading.
   ============================================ */

import React, { useEffect, useRef, useState } from 'react';
import { processSteps } from '../../../data/process';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Eyebrow, { padIndex } from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import LottieIcon from '../../../components/ui/LottieIcon/LottieIcon';
import LineIcon from '../../../components/ui/LineIcon/LineIcon';
import cx from '../../../components/ui/_shared/cx';
import { useMotionScope } from '../../../motion';
import styles from './ProcessSection.module.css';

export const PROCESS_TITLE_ID = 'expertise-process-title';

const TOTAL = padIndex(processSteps.length);

/** "03 / 07". */
export const stepCount = (index) => `${padIndex(index + 1)} / ${TOTAL}`;

/**
 * The active step: the last one whose top has passed the middle line of the
 * viewport (the first step until then). An IntersectionObserver on the top
 * half of the viewport calls back whenever a step's top crosses the middle,
 * and the answer is recomputed from all the steps, so a jump (a keyboard
 * End, a deep link) that skips steps entirely still lands on the right one.
 */
const useCurrentStep = (listRef) => {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof window === 'undefined' || typeof window.IntersectionObserver !== 'function') return undefined;
    const items = Array.from(list.children);
    const measure = () => {
      const middle = window.innerHeight / 2;
      let next = 0;
      items.forEach((item, i) => {
        if (item.getBoundingClientRect().top <= middle) next = i;
      });
      setCurrent(next);
    };
    const observer = new window.IntersectionObserver(measure, { rootMargin: '0px 0px -50% 0px', threshold: 0 });
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [listRef]);

  return current;
};

const ProcessSection = () => {
  const scope = useMotionScope();
  const listRef = useRef(null);
  const current = useCurrentStep(listRef);

  // Panel icons that have been active once: each becomes its animated
  // version then (and stays on its last frame), so each plays only once.
  const [activated, setActivated] = useState(() => new Set([0]));
  useEffect(() => {
    setActivated((seen) => (seen.has(current) ? seen : new Set(seen).add(current)));
  }, [current]);

  return (
    <Section ref={scope} tone="sand" id="process" className={styles.process} aria-labelledby={PROCESS_TITLE_ID}>
      <Container>
        <Grid className={styles.grid}>
          <Col span="full" md={{ span: 7 }} lg={{ span: 8 }} className={styles.head}>
            <Eyebrow index={3} className={styles.eyebrow}>
              The process
            </Eyebrow>
            <Heading as="h2" size="lg" lines id={PROCESS_TITLE_ID} className={styles.title}>
              Seven steps, <em>in order.</em>
            </Heading>
          </Col>

          {/* Desktop only (display: none below 1024 px). */}
          <Col span="full" lg={{ span: 5 }} className={styles.panelCol}>
            <div className={styles.panel} aria-hidden="true">
              {processSteps.map((step, i) => (
                <div key={step.id} className={styles.slide} data-current={i === current ? '' : undefined}>
                  <span className={cx('ia-t-display-2xl', styles.numeral)}>{step.num}</span>
                  <span className={cx('ia-t-label', styles.count)}>{stepCount(i)}</span>
                  <span className={styles.panelIcon}>
                    {activated.has(i) ? (
                      <LottieIcon name={step.lottie} icon={step.icon} size={96} />
                    ) : (
                      <LineIcon name={step.icon} size={96} />
                    )}
                  </span>
                </div>
              ))}
            </div>
          </Col>

          <Col span="full" lg={{ start: 7, span: 6 }} className={styles.listCol}>
            <ol ref={listRef} className={styles.steps}>
                {processSteps.map((step, i) => (
                  <li
                    key={step.id}
                    className={styles.step}
                    data-current={i === current ? '' : undefined}
                    data-m="rise"
                  >
                    {i < processSteps.length - 1 && (
                      <span className={styles.segment} data-m="rule" data-m-origin="top" aria-hidden="true" />
                    )}
                    <span className={styles.stepIcon}>
                      <LottieIcon name={step.lottie} icon={step.icon} size={32} />
                    </span>
                    <span className={cx('ia-t-label', styles.stepNum)} aria-hidden="true">
                      {step.num}
                    </span>
                    <h3 className={cx('ia-t-display-sm', styles.stepTitle)}>{step.title}</h3>
                    <p className={cx('ia-t-body', styles.stepText)}>{step.description}</p>
                  </li>
                ))}
            </ol>
          </Col>
        </Grid>
      </Container>
    </Section>
  );
};

export default ProcessSection;
