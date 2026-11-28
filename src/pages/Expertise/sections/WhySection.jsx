/* ============================================
   Expertise / 02 — Why IN-ARCH
   --------------------------------------------
   PDF §6: its heading, "Spaces designed around you.", in sentence case;
   the paragraph under it as the lede, verbatim
   (`studioContent.differentiatorsIntro.text`); and the seven key
   differentiators, title and sentence verbatim
   (`studioContent.differentiators`), as one numbered list.

   - Phones and tablets: one column, hairlines between.
   - From 1024: two columns, the first holding 01–04 and the second 05–07,
     the second starting 96 px lower (a relative offset on its items, so
     the rows of the two columns stay one grid and nothing is measured).

   Numbers in terracotta-300, titles in display-sm, sentences in body.
   Motion: the heading rises line by line; the lede and the items rise.
   ============================================ */

import React from 'react';
import { differentiators, differentiatorsIntro } from '../../../data/studioContent';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Eyebrow from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import Lede from '../../../components/ui/Lede/Lede';
import cx from '../../../components/ui/_shared/cx';
import { useMotionScope } from '../../../motion';
import styles from './WhySection.module.css';

export const WHY_TITLE_ID = 'expertise-why-title';

/** How many differentiators the first desktop column holds (4 + 3). */
export const FIRST_COLUMN = Math.ceil(differentiators.length / 2);

const WhySection = () => {
  const scope = useMotionScope();

  return (
    <Section ref={scope} tone="dark" className={styles.why} aria-labelledby={WHY_TITLE_ID}>
      <Container>
        <Grid className={styles.grid}>
          <Col span="full" md={{ span: 7 }} lg={{ span: 7 }} className={styles.head}>
            <Eyebrow index={2} className={styles.eyebrow}>
              Why IN-ARCH
            </Eyebrow>
            <Heading as="h2" size="lg" lines id={WHY_TITLE_ID} className={styles.title}>
              Spaces designed <em>around you.</em>
            </Heading>
            <Lede className={styles.lede} data-m="rise">
              {differentiatorsIntro.text}
            </Lede>
          </Col>

          <Col span="full" className={styles.listCol}>
            <ol className={styles.list} style={{ '--why-rows': FIRST_COLUMN }}>
              {differentiators.map((item, i) => (
                <li
                  key={item.num}
                  className={cx(styles.item, i >= FIRST_COLUMN && styles.second)}
                  data-m="rise"
                >
                  <span className={cx('ia-t-label', styles.num)} aria-hidden="true">
                    {item.num}
                  </span>
                  <h3 className={cx('ia-t-display-sm', styles.itemTitle)}>{item.title}</h3>
                  <p className={cx('ia-t-body', styles.text)}>{item.text}</p>
                </li>
              ))}
            </ol>
          </Col>
        </Grid>
      </Container>
    </Section>
  );
};

export default WhySection;
