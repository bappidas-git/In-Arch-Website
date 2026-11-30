/* ============================================
   Contact / 01 — the header
   --------------------------------------------
   Words, not a photograph: the eyebrow "Contact", the h1 "Let's create
   something *meaningful.*" (the PDF's §9 contact line, through
   `contactHeadline`) and the PDF's invitation sentence as the lede,
   verbatim (`contactInvitation.text`).

   It starts 112 px from the top on phones (136 from 768, 160 from 1024)
   and stays short, so on a 390 × 844 screen the quick-contact row that
   opens the enquiry band is already in view. Everything here plays with
   the page (`data-m-now`): it starts as the page curtain lifts.
   ============================================ */

import React from 'react';
import { contactHeadline, contactInvitation } from '../../../data/studioContent';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Eyebrow from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import Lede from '../../../components/ui/Lede/Lede';
import { useMotionScope, HERO, delayAttr } from '../../../motion';
import styles from './ContactHeader.module.css';

export const HEADER_TITLE_ID = 'contact-title';

const ContactHeader = () => {
  const scope = useMotionScope();

  return (
    <Section ref={scope} tone="light" rhythm="none" className={styles.header} aria-labelledby={HEADER_TITLE_ID}>
      <Container>
        <Eyebrow className={styles.eyebrow} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
          Contact
        </Eyebrow>
        <Heading as="h1" size="xl" lines id={HEADER_TITLE_ID} className={styles.title} data-m-now="" data-m-delay={delayAttr(HERO.lines)}>
          {contactHeadline.lead} <em>{contactHeadline.accent}</em>
        </Heading>
        <Lede className={styles.lede} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
          {contactInvitation.text}
        </Lede>
      </Container>
    </Section>
  );
};

export default ContactHeader;
