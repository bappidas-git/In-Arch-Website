/* ============================================
   Expertise / The chooser — how Expertise ends
   --------------------------------------------
   "Not sure which service you need?" and eight chips: the seven service
   titles (src/data/services.js) and "Something else". Pressing one opens
   the enquiry form with that value selected:
     openLeadModal('expertise-closing',
       { service_interest: value, context: { label: 'Expertise — chooser' } })

   There is no separate button: the chips are the action. None carries
   data-primary-cta, so the dock keeps its primary "Start a project".
   Below them, for a visitor not ready to choose, "View the portfolio" —
   the one link on this page to the studio's real work (prompt 19: every
   page but Contact shows or links to a real project photograph; this
   page's only photograph sits in the closed Interior Design item).

   - Phones: the chips two to a row (equal widths, long titles wrap inside
     their chip), each at least 44 px tall.
   - From 768: the chips wrap at their own width.
   - From 1024: the heading and sentence in columns 1–6, the chips in
     columns 1–10 below.

   The bottom padding keeps the last row clear of the floating dock.
   Motion: the heading rises line by line; the sentence and the chips rise.
   ============================================ */

import React from 'react';
import { serviceTitles, SOMETHING_ELSE } from '../../../data/services';
import { useModal } from '../../../context/ModalContext';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Heading from '../../../components/ui/Heading/Heading';
import Text from '../../../components/ui/Text/Text';
import Chip from '../../../components/ui/Chip/Chip';
import TextLink from '../../../components/ui/TextLink/TextLink';
import { useMotionScope } from '../../../motion';
import styles from './ChooserSection.module.css';

export const CHOOSER_TITLE_ID = 'expertise-chooser-title';
export const CHOOSER_SOURCE = 'expertise-closing';

/** The eight choices, in order. */
export const CHOICES = [...serviceTitles, SOMETHING_ELSE];

/** The lead context of one chip (prompt 05's contract). */
export const chooserArgs = (value) => [
  CHOOSER_SOURCE,
  { service_interest: value, context: { label: 'Expertise — chooser' } },
];

const ChooserSection = () => {
  const scope = useMotionScope();
  const { openLeadModal } = useModal();

  return (
    <Section ref={scope} tone="dark" className={styles.chooser} aria-labelledby={CHOOSER_TITLE_ID}>
      <Container>
        <Grid className={styles.grid}>
          <Col span="full" md={{ span: 7 }} lg={{ span: 6 }} className={styles.head}>
            <Heading as="h2" size="md" lines id={CHOOSER_TITLE_ID} className={styles.title}>
              Not sure which service <em>you need?</em>
            </Heading>
            <Text className={styles.text} data-m="rise">
              Choose the closest one — we will work out the rest together.
            </Text>
          </Col>

          <Col span="full" lg={{ span: 10 }} className={styles.chipsCol}>
            <ul className={styles.chips} data-m="rise">
              {CHOICES.map((value) => (
                <li key={value} className={styles.choice}>
                  <Chip className={styles.chip} onClick={() => openLeadModal(...chooserArgs(value))}>
                    {value}
                  </Chip>
                </li>
              ))}
            </ul>
            <p className={styles.more} data-m="rise">
              <TextLink to="/portfolio" arrow>
                View the portfolio
              </TextLink>
            </p>
          </Col>
        </Grid>
      </Container>
    </Section>
  );
};

export default ChooserSection;
