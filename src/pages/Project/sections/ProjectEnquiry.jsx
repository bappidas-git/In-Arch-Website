/* ============================================
   Case study / Enquire about something similar
   --------------------------------------------
   One quiet line under a hairline: "Planning something similar?" and a
   secondary button, "Discuss a project like this", which opens the lead
   sheet with the project as its context:

     openLeadModal('project-<slug>', {
       service_interest: 'Interior Design',          // service e02's own title
       context: { label: 'Portfolio — <title>' },    // "From: Portfolio — …"
     })

   Not marked data-primary-cta: the dock keeps the primary action on this
   page. The heading is display-sm, which is 22 px below 600 px, so it
   carries no italic accent (terracotta-500 needs 24 px on light tones).
   ============================================ */

import React from 'react';
import { useModal } from '../../../context/ModalContext';
import { getService } from '../../../data/services';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Heading from '../../../components/ui/Heading/Heading';
import Button from '../../../components/ui/Button/Button';
import { useMotionScope } from '../../../motion';
import { PORTFOLIO_LABEL } from './ProjectCover';
import styles from './ProjectEnquiry.module.css';

export const ENQUIRY_TITLE_ID = 'project-enquiry-title';

/** The service a case-study enquiry is filed under: Interior Design (e02). */
export const PROJECT_SERVICE = getService('e02').title;

/** The lead source for a case study: "project-<slug>". */
export const projectSource = (project) => `project-${project.slug}`;

/** The arguments the button passes to openLeadModal. */
export const enquiryArgs = (project) => [
  projectSource(project),
  { service_interest: PROJECT_SERVICE, context: { label: `${PORTFOLIO_LABEL} — ${project.title}` } },
];

const ProjectEnquiry = ({ project }) => {
  const scope = useMotionScope();
  const { openLeadModal } = useModal();

  return (
    <Section ref={scope} tone="light" rhythm="compact" className={styles.enquiry} aria-labelledby={ENQUIRY_TITLE_ID}>
      <Container>
        <div className={styles.line} data-m="rise">
          <Heading as="h2" size="sm" id={ENQUIRY_TITLE_ID} className={styles.heading}>
            Planning something similar?
          </Heading>
          <Button variant="secondary" onClick={() => openLeadModal(...enquiryArgs(project))}>
            Discuss a project like this
          </Button>
        </div>
      </Container>
    </Section>
  );
};

export default ProjectEnquiry;
