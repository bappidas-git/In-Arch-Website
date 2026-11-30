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

   Beside it, a WhatsApp link that opens with the project's own line —
   "Hello IN-ARCH, I am interested in a project like {title}." — which the
   sheet's WhatsApp links use too (`context.greeting`; prompt 19).

   Not marked data-primary-cta: the dock keeps the primary action on this
   page. The heading is display-sm, which is 22 px below 600 px, so it
   carries no italic accent (terracotta-500 needs 24 px on light tones).
   ============================================ */

import React from 'react';
import { useModal } from '../../../context/ModalContext';
import { getService } from '../../../data/services';
import { whatsappGreetings } from '../../../data/enquiry';
import { studio, studioWhatsAppHref } from '../../../data/siteConfig';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Heading from '../../../components/ui/Heading/Heading';
import Button from '../../../components/ui/Button/Button';
import TextLink from '../../../components/ui/TextLink/TextLink';
import VisuallyHidden from '../../../components/ui/VisuallyHidden/VisuallyHidden';
import { useMotionScope } from '../../../motion';
import { PORTFOLIO_LABEL } from './ProjectCover';
import styles from './ProjectEnquiry.module.css';

export const ENQUIRY_TITLE_ID = 'project-enquiry-title';

/** The service a case-study enquiry is filed under: Interior Design (e02). */
export const PROJECT_SERVICE = getService('e02').title;

/** The lead source for a case study: "project-<slug>". */
export const projectSource = (project) => `project-${project.slug}`;

/** "Hello IN-ARCH, I am interested in a project like {title}." */
export const projectGreeting = (project) => whatsappGreetings.project(project.title);

/** The arguments the button passes to openLeadModal. */
export const enquiryArgs = (project) => [
  projectSource(project),
  {
    service_interest: PROJECT_SERVICE,
    context: { label: `${PORTFOLIO_LABEL} — ${project.title}`, greeting: projectGreeting(project) },
  },
];

const ProjectEnquiry = ({ project }) => {
  const scope = useMotionScope();
  const { openLeadModal } = useModal();

  return (
    <Section
      ref={scope}
      tone="light"
      rhythm="compact"
      className={styles.enquiry}
      aria-labelledby={ENQUIRY_TITLE_ID}
      data-track-source={projectSource(project)}
    >
      <Container>
        <div className={styles.line} data-m="rise">
          <Heading as="h2" size="sm" id={ENQUIRY_TITLE_ID} className={styles.heading}>
            Planning something similar?
          </Heading>
          <div className={styles.actions}>
            <Button variant="secondary" onClick={() => openLeadModal(...enquiryArgs(project))}>
              Discuss a project like this
            </Button>
            {studio.whatsapp && (
              <TextLink href={studioWhatsAppHref(projectGreeting(project))} target="_blank" arrow="external">
                WhatsApp
                <VisuallyHidden> (opens in a new tab)</VisuallyHidden>
              </TextLink>
            )}
          </div>
        </div>
      </Container>
    </Section>
  );
};

export default ProjectEnquiry;
