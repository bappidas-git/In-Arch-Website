/* ============================================
   Expertise / 04 — Questions (#faq)
   --------------------------------------------
   All eight FAQs (src/data/faqs.js, PDF §8), questions and answers
   verbatim, in a multi-open Accordion that starts with every item closed.
   Questions in display-sm (h3 inside the header button), answers in body,
   at most 62ch. On desktop the heading sits in columns 1–4 and the list in
   columns 6–12.

   The same eight questions and answers are emitted as FAQPage JSON-LD on
   this route (`pages.expertise.faq` → injectPageSchemas): the schema
   mirrors visible content, which is why it is allowed here.

   Each item's id is `faq-<id>`, so `#faq-q3` opens that question on
   arrival. Every toggle refreshes ScrollTrigger (the chooser below has
   reveals).
   ============================================ */

import React from 'react';
import { faqs } from '../../../data/faqs';
import { scheduleRefresh } from '../../../animations/gsapSetup';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Eyebrow from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import Accordion, { AccordionItem } from '../../../components/ui/Accordion/Accordion';
import cx from '../../../components/ui/_shared/cx';
import { useMotionScope } from '../../../motion';
import styles from './FaqSection.module.css';

export const FAQ_TITLE_ID = 'expertise-faq-title';

/** The DOM id of a question's item. */
export const faqItemId = (faq) => `faq-${faq.id}`;

/**
 * A question with its hyphenated words ("In-Arch") kept on one line: a
 * balanced display heading would otherwise break them at the hyphen.
 * The words themselves are unchanged.
 */
export const keepHyphenated = (text) =>
  text.split(/(\S*\w-\w\S*)/).map((part, i) =>
    i % 2 ? (
      // eslint-disable-next-line react/no-array-index-key
      <span key={i} className={styles.nowrap}>
        {part}
      </span>
    ) : (
      part
    )
  );

const FaqSection = () => {
  const scope = useMotionScope();

  return (
    <Section ref={scope} tone="light" id="faq" className={styles.faq} aria-labelledby={FAQ_TITLE_ID}>
      <Container>
        <Grid className={styles.grid}>
          <Col span="full" md={{ span: 6 }} lg={{ start: 1, span: 4 }} className={styles.head}>
            <Eyebrow index={4} className={styles.eyebrow}>
              Questions
            </Eyebrow>
            <Heading as="h2" size="lg" lines id={FAQ_TITLE_ID} className={styles.title}>
              Before we <em>begin.</em>
            </Heading>
          </Col>

          <Col span="full" lg={{ start: 6, span: 7 }} className={styles.listCol}>
            <Accordion multiple onToggle={() => scheduleRefresh()} data-m="fade">
              {faqs.map((faq) => (
                <AccordionItem key={faq.id} id={faqItemId(faq)} title={keepHyphenated(faq.question)}>
                  <p className={cx('ia-t-body', styles.answer)}>{faq.answer}</p>
                </AccordionItem>
              ))}
            </Accordion>
          </Col>
        </Grid>
      </Container>
    </Section>
  );
};

export default FaqSection;
