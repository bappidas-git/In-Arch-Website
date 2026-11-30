/* ============================================
   NotFoundPage — the 404 (prompt 14)
   --------------------------------------------
   Rendered by the `*` route inside the shell, and by /portfolio/:slug for
   a slug that names no project (ProjectPage renders this component).
   SEOHead gives both `pages.notFound`: noindex, no canonical, no schemas.

   One light screen. The `not-found` drawing (140 px on phones, 200 px from
   768), the eyebrow "404", the h1 "Page not *found.*", one sentence, the
   primary "Back to home" (data-primary-cta, so the dock steps down while
   it is in view), and three quiet ways on: Portfolio, Contact and "Start
   a project", which opens the enquiry sheet with `source: "notfound"`.

   Phones: left-aligned, the drawing above the words. From 1024 px the
   words sit in columns 2–7 and the drawing in columns 9–11, both centred
   on the screen's height.
   ============================================ */

import React from 'react';
import { useModal } from '../../context/ModalContext';
import usePageReady from '../../components/shell/transition/usePageReady';
import Section from '../../components/ui/Section/Section';
import Container from '../../components/ui/Container/Container';
import Grid, { Col } from '../../components/ui/Grid/Grid';
import Eyebrow from '../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../components/ui/Heading/Heading';
import Text from '../../components/ui/Text/Text';
import Button from '../../components/ui/Button/Button';
import TextLink from '../../components/ui/TextLink/TextLink';
import Illustration from '../../components/ui/Illustration/Illustration';
import { useMotionScope, HERO, delayAttr } from '../../motion';
import styles from './NotFoundPage.module.css';

export const NOT_FOUND_TITLE_ID = 'not-found-title';
export const NOT_FOUND_SOURCE = 'notfound';
export const NOT_FOUND_TEXT = 'The page you were looking for does not exist or has moved.';
export const NOT_FOUND_ART_TITLE = 'The number 404 drawn in front of hills, a low sun and a small plant';

/** openLeadModal() arguments for "Start a project". */
export const notFoundLeadArgs = () => [NOT_FOUND_SOURCE, { context: { label: 'Page not found' } }];

const NotFoundPage = () => {
  const { openLeadModal } = useModal();
  const scope = useMotionScope();
  usePageReady();

  return (
    <div className={`ia ${styles.page}`}>
      <Section
        ref={scope}
        tone="light"
        rhythm="none"
        minHeight="screen"
        className={styles.band}
        aria-labelledby={NOT_FOUND_TITLE_ID}
      >
        <Container className={styles.container}>
          <Grid className={styles.grid}>
            <Col span="full" lg={{ start: 9, span: 3 }} className={styles.artCol}>
              <Illustration
                name="not-found"
                title={NOT_FOUND_ART_TITLE}
                className={styles.art}
                loading="eager"
                data-m="rise"
                data-m-now=""
                data-m-delay={delayAttr(HERO.image)}
              />
            </Col>

            <Col span="full" md={{ start: 1, span: 7 }} lg={{ start: 2, span: 6 }} className={styles.copyCol}>
              <Eyebrow className={styles.eyebrow} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
                404
              </Eyebrow>
              <Heading
                as="h1"
                size="xl"
                lines
                id={NOT_FOUND_TITLE_ID}
                className={styles.title}
                data-m-now=""
                data-m-delay={delayAttr(HERO.lines)}
              >
                Page not <em>found.</em>
              </Heading>
              <Text size="lg" className={styles.text} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
                {NOT_FOUND_TEXT}
              </Text>

              <div className={styles.actions} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
                <Button to="/" data-primary-cta="">
                  Back to home
                </Button>
                <div className={styles.links}>
                  <TextLink to="/portfolio" arrow>
                    Portfolio
                  </TextLink>
                  <TextLink to="/contact" arrow>
                    Contact
                  </TextLink>
                  <TextLink arrow accent onClick={() => openLeadModal(...notFoundLeadArgs())}>
                    Start a project
                  </TextLink>
                </div>
              </div>
            </Col>
          </Grid>
        </Container>
      </Section>
    </div>
  );
};

export default NotFoundPage;
