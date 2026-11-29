/* ============================================
   Interior Design / 05 — Questions (#faq)
   --------------------------------------------
   The five FAQs this page shows (src/data/interiors.js → interiorFaqIds:
   q3, q4, q6, q7, q8), questions and answers verbatim from PDF §8, in a
   multi-open Accordion that starts closed. The same five are emitted as
   FAQPage JSON-LD on this route (`pages.interiors.faq` in
   src/config/seo.js, the same list): the schema mirrors what is shown.

   - Phones and tablets: the heading, then the list.
   - Desktop: the heading in columns 1–5 beside the list in 7–12.

   Each item's id is `faq-<id>`, so `#faq-q7` opens that question on
   arrival. Every toggle refreshes ScrollTrigger (the closing below has
   reveals).
   ============================================ */

import React from 'react';
import { faqsById } from '../../../data/faqs';
import { interiorFaqIds } from '../../../data/interiors';
import { scheduleRefresh } from '../../../animations/gsapSetup';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Eyebrow from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import Accordion, { AccordionItem } from '../../../components/ui/Accordion/Accordion';
import cx from '../../../components/ui/_shared/cx';
import { useMotionScope } from '../../../motion';
import styles from './InteriorFaq.module.css';

export const FAQ_TITLE_ID = 'interiors-faq-title';

/** The questions shown here, in order. */
export const interiorFaqs = faqsById(interiorFaqIds);

/** The DOM id of a question's item. */
export const faqItemId = (faq) => `faq-${faq.id}`;

/**
 * A question with its hyphenated words ("In-Arch") kept on one line, so a
 * balanced heading never breaks them at the hyphen. The words are unchanged.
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

const InteriorFaq = () => {
  const scope = useMotionScope();

  return (
    <Section ref={scope} tone="sand" id="faq" className={styles.faq} aria-labelledby={FAQ_TITLE_ID}>
      <Container>
        <Grid className={styles.grid}>
          <Col span="full" md={{ span: 6 }} lg={{ start: 1, span: 5 }} className={styles.head}>
            <Eyebrow index={5} className={styles.eyebrow}>
              Questions
            </Eyebrow>
            <Heading as="h2" size="md" lines id={FAQ_TITLE_ID} className={styles.title}>
              About interior <em>projects.</em>
            </Heading>
          </Col>

          <Col span="full" lg={{ start: 7, span: 6 }} className={styles.listCol}>
            <Accordion multiple onToggle={() => scheduleRefresh()} data-m="fade">
              {interiorFaqs.map((faq) => (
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

export default InteriorFaq;
