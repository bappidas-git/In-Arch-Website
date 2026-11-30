/* ============================================
   Interior Design / Closing — how this page ends
   --------------------------------------------
   The page ends on its own motif, drawn rather than photographed: an empty
   arched outline (1 px, terracotta-300, 4:5; 220 px wide on phones, 320 px
   from 1024), decorative and hidden from assistive technology — so no
   photograph is shown a second time. Beside it, "Planning an interior?",
   one line, the primary "Book an interior consultation"
   (`interiors-closing`, Interior Design pre-selected) and a WhatsApp link
   that opens with this page's own line, "Hello IN-ARCH, I would like to
   discuss an interior project." (prompt 19).

   - Phones: the arch first, at the right, then the copy at the left.
   - Tablet: the copy in columns 1–5, the arch in 6–8.
   - Desktop: the copy in columns 1–7, the arch in 9–12.

   While the button is in view the dock steps down to its secondary style
   (`data-primary-cta`). The band's bottom padding clears the dock.

   Motion: the outline fades in; the headline rises line by line; the line,
   the button and the link rise.
   ============================================ */

import React from 'react';
import { useModal } from '../../../context/ModalContext';
import { studio, studioWhatsAppHref } from '../../../data/siteConfig';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Heading from '../../../components/ui/Heading/Heading';
import Text from '../../../components/ui/Text/Text';
import Button from '../../../components/ui/Button/Button';
import TextLink from '../../../components/ui/TextLink/TextLink';
import VisuallyHidden from '../../../components/ui/VisuallyHidden/VisuallyHidden';
import { whatsappGreetings } from '../../../data/enquiry';
import { useMotionScope } from '../../../motion';
import { leadArgs } from './InteriorsHero';
import styles from './InteriorClosing.module.css';

export const CLOSING_TITLE_ID = 'interiors-closing-title';

const InteriorClosing = () => {
  const scope = useMotionScope();
  const { openLeadModal } = useModal();

  return (
    <Section
      ref={scope}
      tone="dark"
      className={styles.closing}
      aria-labelledby={CLOSING_TITLE_ID}
      data-track-source="interiors-closing"
    >
      <Container className={styles.inner}>
        <Grid className={styles.grid}>
          <Col span="full" md={{ start: 6, span: 3 }} lg={{ start: 9, span: 4 }} className={styles.archCol}>
            <span className={styles.arch} data-m="fade" aria-hidden="true" />
          </Col>

          <Col span="full" md={{ start: 1, span: 5 }} lg={{ start: 1, span: 7 }} className={styles.copy}>
            <Heading as="h2" size="lg" lines id={CLOSING_TITLE_ID} className={styles.title}>
              Planning an <em>interior?</em>
            </Heading>
            <Text size="lg" muted className={styles.text} data-m="rise">
              Tell us about the rooms, the area and what you would like to change.
            </Text>
            <div className={styles.action} data-m="rise">
              <Button size="lg" data-primary-cta="" onClick={() => openLeadModal(...leadArgs('closing'))}>
                Book an interior consultation
              </Button>
            </div>
            {studio.whatsapp && (
              <div className={styles.links} data-m="rise">
                <TextLink href={studioWhatsAppHref(whatsappGreetings.interiors)} target="_blank" arrow="external">
                  WhatsApp
                  <VisuallyHidden> (opens in a new tab)</VisuallyHidden>
                </TextLink>
              </div>
            )}
          </Col>
        </Grid>
      </Container>
    </Section>
  );
};

export default InteriorClosing;
