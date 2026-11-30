/* ============================================
   Portfolio / 01 — the header
   --------------------------------------------
   Words, not a photograph: the grid below is the picture. Eyebrow
   "Portfolio", the h1 "Selected *work.*", the lede, and the number of
   projects in `.ia-t-label` ("07 projects", zero-padded, derived from
   src/data/projects.js), right-aligned from 1024 px.

   It starts 112 px from the top on phones and 160 px on desktop, and stays
   short, so the first row of the grid is already on a 390 × 844 screen.
   Everything here plays with the page (`data-m-now`): it starts as the
   page curtain lifts.
   ============================================ */

import React from 'react';
import { projects } from '../../../data/projects';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Eyebrow from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import Lede from '../../../components/ui/Lede/Lede';
import { padIndex } from '../../../components/ui/Eyebrow/Eyebrow';
import { useMotionScope, HERO, delayAttr } from '../../../motion';
import styles from './PortfolioHeader.module.css';

export const HEADER_TITLE_ID = 'portfolio-title';

/** "07 projects" — the number of projects, zero-padded. */
export const projectCount = (n = projects.length) => `${padIndex(n)} ${n === 1 ? 'project' : 'projects'}`;

const PortfolioHeader = () => {
  const scope = useMotionScope();

  return (
    <Section ref={scope} tone="light" rhythm="none" className={styles.header} aria-labelledby={HEADER_TITLE_ID}>
      <Container className={styles.inner}>
        <div className={styles.copy}>
          <Eyebrow className={styles.eyebrow} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
            Portfolio
          </Eyebrow>
          <Heading as="h1" size="xl" lines id={HEADER_TITLE_ID} data-m-now="" data-m-delay={delayAttr(HERO.lines)}>
            Selected <em>work.</em>
          </Heading>
          <Lede className={styles.lede} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
            Interiors designed by the studio, shown as photographed.
          </Lede>
        </div>
        <p className={`ia-t-label ${styles.count}`} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
          {projectCount()}
        </p>
      </Container>
    </Section>
  );
};

export default PortfolioHeader;
