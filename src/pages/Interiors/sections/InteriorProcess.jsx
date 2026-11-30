/* ============================================
   Interior Design / 03 — How it runs (#process)
   --------------------------------------------
   The seven steps of src/data/process.js (PDF §7, titles and descriptions
   verbatim) as a compact stepper, then two one-sentence notes taken from
   the FAQ answers (src/data/interiors.js → processNotes).

   - Phones and tablets: a row the finger scrolls natively, snapping one
     step at a time (cards 78vw). Underneath, a "3 / 7" counter (announced
     politely as "Step 3 of 7") and previous / next buttons. The row itself
     takes keyboard focus: ← / → move one step, Home / End go to the ends.
     It only ever scrolls sideways — vertical page scrolling passes through,
     and nothing traps the page.
   - Desktop (≥ 1024): seven columns in one row; the numerals above one
     continuous hairline (drawn from the left, column by column), static
     line icons at 32 px, then each title and description. No row, no
     buttons.

   Motion: the heading rises line by line; the hairline draws; the steps
   and notes rise.
   ============================================ */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { processSteps } from '../../../data/process';
import { processNotes } from '../../../data/interiors';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Eyebrow from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import Text from '../../../components/ui/Text/Text';
import IconButton from '../../../components/ui/IconButton/IconButton';
import LineIcon from '../../../components/ui/LineIcon/LineIcon';
import VisuallyHidden from '../../../components/ui/VisuallyHidden/VisuallyHidden';
import cx from '../../../components/ui/_shared/cx';
import useMatchMedia from '../../../components/shell/useMatchMedia';
import { useMotionScope } from '../../../motion';
import { GROUP, MQ, delayAttr, staggerFor } from '../../../motion/tokens';
import { prefersReducedMotion } from '../../../motion/reducedMotion';
import styles from './InteriorProcess.module.css';

// The seven rules draw left to right as one group, within GROUP.rule (prompt
// 16: a 0.9 s rule drawn 0.48 s late was still moving 1.38 s in).
const RULE_STEP = staggerFor(processSteps.length, GROUP.rule);

export const PROCESS_TITLE_ID = 'interiors-process-title';
const ROW_ID = 'interiors-process-row';

/** The counter's two readings: what is shown, and what is announced. */
export const stepCounter = (index, total = processSteps.length) => ({
  shown: `${index + 1} / ${total}`,
  spoken: `Step ${index + 1} of ${total}`,
});

/** The row's scroll position for each step, never past the end. */
const snapTargets = (row) => {
  const items = Array.from(row.querySelectorAll('[data-step]'));
  if (!items.length) return [];
  const origin = items[0].offsetLeft;
  const max = Math.max(0, row.scrollWidth - row.clientWidth);
  return items.map((item) => Math.min(item.offsetLeft - origin, max));
};

const nearest = (targets, x) =>
  targets.reduce((best, t, i) => (Math.abs(t - x) < Math.abs(targets[best] - x) ? i : best), 0);

const KEY_STEPS = { ArrowRight: 1, ArrowLeft: -1 };

const InteriorProcess = () => {
  const scope = useMotionScope();
  const rowRef = useRef(null);
  const [current, setCurrent] = useState(0);
  const desktop = useMatchMedia(MQ.desktop);
  const last = processSteps.length - 1;

  // The counter follows the row however it was moved: finger, buttons,
  // keys or a resize.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      setCurrent(nearest(snapTargets(row), row.scrollLeft));
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    row.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      row.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const goTo = useCallback((index) => {
    const row = rowRef.current;
    if (!row) return;
    const targets = snapTargets(row);
    const next = Math.max(0, Math.min(targets.length - 1, index));
    row.scrollTo({ left: targets[next], behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    setCurrent(next);
  }, []);

  const go = (step) => {
    const next = Math.max(0, Math.min(last, current + step));
    if (next !== current) goTo(next);
  };

  const onRowKeyDown = (event) => {
    if (desktop) return;
    if (KEY_STEPS[event.key]) {
      event.preventDefault();
      go(KEY_STEPS[event.key]);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      goTo(event.key === 'Home' ? 0 : last);
    }
  };

  const counter = stepCounter(current);
  // Below 1024 px the row is a scroller with its own keys; from 1024 it is
  // a plain list of seven columns.
  const rowProps = desktop
    ? {}
    : { tabIndex: 0, role: 'group', 'aria-label': 'Process steps — use the arrow keys to move one step', onKeyDown: onRowKeyDown };

  return (
    <Section ref={scope} tone="sand" id="process" className={styles.process} aria-labelledby={PROCESS_TITLE_ID}>
      <Container>
        <header className={styles.header}>
          <Eyebrow index={3} className={styles.eyebrow}>
            How it runs
          </Eyebrow>
          <Heading as="h2" size="md" lines id={PROCESS_TITLE_ID} className={styles.title}>
            From first conversation to <em>completed room.</em>
          </Heading>
        </header>

        <div className={styles.row} id={ROW_ID} ref={rowRef} {...rowProps}>
          <ol className={styles.steps}>
            {processSteps.map((step, i) => (
              <li key={step.id} className={styles.step} data-step="" data-tone="paper">
                <span className={cx('ia-t-label', styles.num)} aria-hidden="true">
                  {step.num}
                </span>
                <span className={styles.rule} data-m="rule" data-m-delay={delayAttr(i * RULE_STEP)} aria-hidden="true" />
                <LineIcon name={step.icon} size={32} className={styles.icon} />
                <h3 className={cx('ia-t-display-sm', styles.stepTitle)}>{step.title}</h3>
                <p className={cx('ia-t-small', styles.stepText)}>{step.description}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className={styles.controls}>
          <p className={cx('ia-t-label', styles.counter)} aria-live="polite" aria-atomic="true">
            <span aria-hidden="true">{counter.shown}</span>
            <VisuallyHidden>{counter.spoken}</VisuallyHidden>
          </p>
          <div className={styles.buttons}>
            <IconButton
              label="Previous step"
              icon="arrow-left"
              aria-controls={ROW_ID}
              aria-disabled={current === 0 ? 'true' : undefined}
              onClick={() => go(-1)}
            />
            <IconButton
              label="Next step"
              icon="arrow-right"
              aria-controls={ROW_ID}
              aria-disabled={current === last ? 'true' : undefined}
              onClick={() => go(1)}
            />
          </div>
        </div>

        <ul className={styles.notes}>
          {processNotes.map((note) => (
            <li key={note} data-m="rise">
              <Text muted className={styles.note}>
                {note}
              </Text>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
};

export default InteriorProcess;
