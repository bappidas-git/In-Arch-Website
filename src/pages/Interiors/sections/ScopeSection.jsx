/* ============================================
   Interior Design / 01 — What we design (#scope)
   --------------------------------------------
   Service e02's twelve scope items (PDF §4 B, verbatim) in the four groups
   of src/data/interiors.js — Living spaces, Kitchens and bathrooms,
   Workplaces and retail, Detail and finish — each with a numeral, its
   name and its items as a plain list. Beneath a hairline, a fifth block
   for renovation: service e07's sentence and list (PDF §4 G, verbatim).

   - Phones: four stacked blocks with hairlines between, then the fifth.
   - Tablet: two by two.
   - Desktop: two by two on the 12-column grid (columns 1–5 and 7–12), the
     right-hand column starting 64 px lower than the left; the renovation
     block's sentence in 1–5 and its list in 7–12.

   The numerals are terracotta (display size) and decorative: the blocks
   are an ordered list.

   Motion: the heading rises line by line; the blocks and the hairline
   follow.
   ============================================ */

import React from 'react';
import { scopeGroups, renovation } from '../../../data/interiors';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Eyebrow, { padIndex } from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import Text from '../../../components/ui/Text/Text';
import cx from '../../../components/ui/_shared/cx';
import { useMotionScope } from '../../../motion';
import styles from './ScopeSection.module.css';

export const SCOPE_TITLE_ID = 'interiors-scope-title';
const RENOVATION_TITLE_ID = 'interiors-renovation-title';

/** The fifth block's heading (the page's wording for service e07). */
export const RENOVATION_HEADING = 'Renovation and upgrades';

const ScopeSection = () => {
  const scope = useMotionScope();

  return (
    <Section ref={scope} tone="sand" id="scope" className={styles.scope} aria-labelledby={SCOPE_TITLE_ID}>
      <Container>
        <header className={styles.header}>
          <Eyebrow index={1} className={styles.eyebrow}>
            What we design
          </Eyebrow>
          <Heading as="h2" size="lg" lines id={SCOPE_TITLE_ID}>
            Every room, <em>considered.</em>
          </Heading>
        </header>

        <ol className={styles.groups}>
          {scopeGroups.map((group, i) => (
            <li key={group.id} className={styles.group} data-m="rise">
              <span className={cx('ia-t-display-md', styles.num)} aria-hidden="true">
                {padIndex(i + 1)}
              </span>
              <h3 className={cx('ia-t-display-sm', styles.groupTitle)}>{group.title}</h3>
              <ul className={styles.items}>
                {group.items.map((item) => (
                  <li key={item} className="ia-t-body">
                    {item}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        <div className={styles.renovation} aria-labelledby={RENOVATION_TITLE_ID} role="group">
          <span className={styles.rule} data-m="rule" aria-hidden="true" />
          <Grid className={styles.renovationGrid}>
            <Col span="full" md={{ span: 4 }} lg={{ start: 1, span: 5 }} className={styles.renovationHead} data-m="rise">
              <span className={cx('ia-t-display-md', styles.num)} aria-hidden="true">
                {padIndex(scopeGroups.length + 1)}
              </span>
              <h3 id={RENOVATION_TITLE_ID} className={cx('ia-t-display-sm', styles.groupTitle)}>
                {RENOVATION_HEADING}
              </h3>
              <Text muted className={styles.renovationText}>
                {renovation.description}
              </Text>
            </Col>
            <Col span="full" md={{ start: 5, span: 4 }} lg={{ start: 7, span: 6 }} data-m="rise">
              <ul className={cx(styles.items, styles.renovationItems)}>
                {renovation.items.map((item) => (
                  <li key={item} className="ia-t-body">
                    {item}
                  </li>
                ))}
              </ul>
            </Col>
          </Grid>
        </div>
      </Container>
    </Section>
  );
};

export default ScopeSection;
