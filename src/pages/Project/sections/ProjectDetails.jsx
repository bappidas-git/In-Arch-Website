/* ============================================
   Case study / Details — only for a project with `swatches`
   --------------------------------------------
   The label "Details", then the project's one to three square texture
   swatches (240 px; 44vw on phones), each with its one-line caption — the
   same caption the Interior Design page's material board gives it
   (src/data/interiors.js `materials`). A swatch is cut from the project's
   own photographs (src/data/projects.js). A project without swatches
   renders nothing here.

   The label is the section's h2, set as a label.
   ============================================ */

import React from 'react';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Picture from '../../../components/ui/Picture/Picture';
import { materials } from '../../../data/interiors';
import { useMotionScope } from '../../../motion';
import styles from './ProjectDetails.module.css';

export const DETAILS_TITLE_ID = 'project-details-title';
export const DETAILS_HEADING = 'Details';
export const SWATCH_SIZES = '(min-width: 768px) 240px, 44vw';

/** The project's swatches with their captions; [] when it has none. */
export const projectSwatches = (project) =>
  (project.swatches || [])
    .map((key) => materials.find((m) => m.image === key))
    .filter(Boolean)
    .slice(0, 3);

const ProjectDetails = ({ project }) => {
  const swatches = projectSwatches(project);
  const scope = useMotionScope({ disabled: !swatches.length });
  if (!swatches.length) return null;

  return (
    <Section ref={scope} tone="light" rhythm="compact" className={styles.details} aria-labelledby={DETAILS_TITLE_ID}>
      <Container>
        <h2 id={DETAILS_TITLE_ID} className={`ia-t-label ${styles.label}`} data-m="rise">
          {DETAILS_HEADING}
        </h2>
        <ul className={styles.list}>
          {swatches.map((swatch) => (
            <li key={swatch.id} className={styles.item} data-m="rise">
              <figure className={styles.figure}>
                <div className={styles.frame}>
                  <Picture image={swatch.image} sizes={SWATCH_SIZES} alt="" className={styles.picture} imgClassName={styles.img} />
                </div>
                <figcaption className={`ia-t-caption ${styles.caption}`}>{swatch.label}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
};

export default ProjectDetails;
