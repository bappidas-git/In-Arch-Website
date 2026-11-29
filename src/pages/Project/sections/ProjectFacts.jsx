/* ============================================
   Case study / Facts and summary
   --------------------------------------------
   The project's two-sentence summary (body-lg, at most 56ch) and the facts
   rail: a FactList that renders only the pairs with a value, in this order
   — Category · Project type · Scope · Design focus · Location · Area ·
   Year · Client. Location, area, year and client are empty for every
   project today, so exactly four pairs show; nothing stands in for the
   missing ones (no "—", "N/A" or "On request"), and each appears by itself
   once src/data/projects.js gains it.

   Phones and tablets: the summary first, then the facts as stacked label /
   value rows between hairlines. From 1024: the facts in columns 1–4,
   sticky 120 px from the top, beside the summary in columns 6–11.

   The section is named by a visually hidden h2.
   ============================================ */

import React from 'react';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import FactList from '../../../components/ui/FactList/FactList';
import VisuallyHidden from '../../../components/ui/VisuallyHidden/VisuallyHidden';
import { useMotionScope } from '../../../motion';
import styles from './ProjectFacts.module.css';

export const FACTS_TITLE_ID = 'project-overview-title';
export const FACTS_HEADING = 'Project overview';

/** The facts rail, in its fixed order. Empty values are FactList's to drop. */
export const projectFacts = (project, category) => [
  { label: 'Category', value: category },
  { label: 'Project type', value: project.type },
  { label: 'Scope', value: project.scope },
  { label: 'Design focus', value: project.focus },
  { label: 'Location', value: project.location },
  { label: 'Area', value: project.area },
  { label: 'Year', value: project.year },
  { label: 'Client', value: project.client },
];

const ProjectFacts = ({ project, category }) => {
  const scope = useMotionScope();

  return (
    <Section ref={scope} tone="light" className={styles.facts} aria-labelledby={FACTS_TITLE_ID}>
      <Container>
        <VisuallyHidden as="h2" id={FACTS_TITLE_ID}>
          {FACTS_HEADING}
        </VisuallyHidden>
        <Grid className={styles.grid}>
          <Col span="full" md={{ span: 7 }} lg={{ start: 6, span: 6 }} className={styles.summaryCol}>
            <p className={`ia-t-body-lg ${styles.summary}`} data-m="rise">
              {project.summary}
            </p>
          </Col>
          <Col span="full" md={{ span: 6 }} lg={{ start: 1, span: 4 }} className={styles.railCol}>
            <div className={styles.rail} data-m="rise">
              <FactList items={projectFacts(project, category)} />
            </div>
          </Col>
        </Grid>
      </Container>
    </Section>
  );
};

export default ProjectFacts;
