/* ============================================
   Contact / 03 — what happens next
   --------------------------------------------
   The last hesitation, answered: three numbered steps, one sentence each,
   in the PDF's own process and FAQ words (`contactNextSteps`,
   src/data/studioContent.js). No timeframe is promised.

   An ordered list, as the other pages' step lists are; the visible numbers
   are decoration — the list itself carries the order. One column on
   phones; three columns divided by hairlines from 768.

   Motion: the heading's lines rise through masks, the steps rise in turn.
   ============================================ */

import React from 'react';
import { contactNextSteps } from '../../../data/studioContent';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Eyebrow, { padIndex } from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import cx from '../../../components/ui/_shared/cx';
import { useMotionScope } from '../../../motion';
import styles from './NextSteps.module.css';

export const NEXT_TITLE_ID = 'contact-next-title';

const NextSteps = () => {
  const scope = useMotionScope();

  return (
    <Section ref={scope} tone="sand" className={styles.next} aria-labelledby={NEXT_TITLE_ID}>
      <Container>
        <Eyebrow className={styles.eyebrow} data-m="rise">
          After you write
        </Eyebrow>
        <Heading as="h2" size="md" lines id={NEXT_TITLE_ID}>
          What happens <em>next.</em>
        </Heading>
        <ol className={styles.steps}>
          {contactNextSteps.map((step, i) => (
            <li key={step} className={styles.step} data-m="rise">
              <span className={cx('ia-t-label', styles.num)} aria-hidden="true">
                {padIndex(i + 1)}
              </span>
              <p className={cx('ia-t-body-lg', styles.text)}>{step}</p>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
};

export default NextSteps;
