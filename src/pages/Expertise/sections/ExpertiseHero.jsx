/* ============================================
   Expertise / Hero — "Seven services. One considered process."
   --------------------------------------------
   A short typographic opening on sand: the eyebrow, the h1 (its accent
   phrase always starts a line of its own), the lede (the
   list in the PDF's own meta description) and a row of in-page links
   (Services · Process · Questions) under a hairline.

   The visual is an in-house line drawing, because the optional open-licence
   photograph (`expertise-atmosphere`) was never obtained (prompt 02): an
   abstract plan of 1 px lines in --ia-line-strong with one terracotta line —
   the way in, through the gap in the front wall. Each line draws from one
   of its ends (scaleX / scaleY through `data-m="rule"`, never
   stroke-dashoffset). It is decorative (`aria-hidden`).

   - Phones: content height; the copy, then the drawing below it (3:2).
   - From 1024: about 70 svh; the copy in columns 1–7, the drawing in
     columns 8–12, both resting on the hero's foot.

   Motion: everything is first-screen (`data-m-now`), so after a page
   transition it waits for the curtain. Reduced motion: it is simply there.
   ============================================ */

import React from 'react';
import { studio } from '../../../data/siteConfig';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Eyebrow from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import Lede from '../../../components/ui/Lede/Lede';
import TextLink from '../../../components/ui/TextLink/TextLink';
import cx from '../../../components/ui/_shared/cx';
import { useMotionScope, HERO, GROUP, staggerFor, delayAttr } from '../../../motion';
import styles from './ExpertiseHero.module.css';

export const HERO_TITLE_ID = 'expertise-hero-title';

/** The in-page links: label → section id on this page. */
export const JUMP_LINKS = [
  { id: 'services', label: 'Services' },
  { id: 'process', label: 'Process' },
  { id: 'faq', label: 'Questions' },
];

/*
 * The plan, on a 36 × 24 unit box (3:2). The walls enclose x 4–32, y 4–20;
 * the front wall has a gap at x 15–19, which the accent line passes through.
 * `h` lines run along x from (x, y); `v` lines along y. `from` is the end a
 * line draws from. In drawing order: walls, partitions, a dimension line with
 * its two ticks, then the accent.
 */
const BOX = { w: 36, h: 24 };
export const PLAN = [
  { d: 'h', x: 4, y: 4, len: 28, from: 'left' },
  { d: 'v', x: 32, y: 4, len: 16, from: 'top' },
  { d: 'h', x: 19, y: 20, len: 13, from: 'right' },
  { d: 'h', x: 4, y: 20, len: 11, from: 'left' },
  { d: 'v', x: 4, y: 4, len: 16, from: 'bottom' },
  { d: 'v', x: 14, y: 4, len: 6, from: 'top' },
  { d: 'v', x: 14, y: 13, len: 7, from: 'bottom' },
  { d: 'h', x: 4, y: 11, len: 6, from: 'left' },
  { d: 'h', x: 22, y: 11, len: 10, from: 'right' },
  { d: 'v', x: 22, y: 11, len: 5, from: 'top' },
  { d: 'h', x: 4, y: 1.75, len: 10, from: 'left' },
  { d: 'v', x: 4, y: 1, len: 1.5, from: 'top' },
  { d: 'v', x: 14, y: 1, len: 1.5, from: 'top' },
  { d: 'v', x: 17, y: 14, len: 9, from: 'bottom', accent: true },
];

/** "Patna, Bihar", from `studio.address` (never typed here). */
const place = () => [studio.address.city, studio.address.region].filter(Boolean).join(', ');

/** The lede: the subjects of the PDF's own meta description, and the place. */
export const heroLede = (where = place()) =>
  `Architectural design, residential planning, interior design, 3D visualisation and project consultancy${
    where ? ` in ${where}` : ''
  }.`;

const pct = (value, of) => `${((value / of) * 100).toFixed(3)}%`;

/** Absolute placement of one line inside the box. */
export const lineStyle = (line) =>
  line.d === 'h'
    ? { left: pct(line.x, BOX.w), top: pct(line.y, BOX.h), width: pct(line.len, BOX.w) }
    : { left: pct(line.x, BOX.w), top: pct(line.y, BOX.h), height: pct(line.len, BOX.h) };

// The drawing is this hero's picture, so it starts first (HERO.image), the
// headline's lines follow and the text after them (prompt 16). Its fourteen
// lines draw in order — walls, partitions, the dimension line, the accent
// last — spread over at most GROUP.max (0.046 s apart).
const DRAW_STEP = staggerFor(PLAN.length, GROUP.max);

const PlanDrawing = () => (
  <div className={styles.plan} aria-hidden="true">
    {PLAN.map((line, i) => (
      <span
        // eslint-disable-next-line react/no-array-index-key
        key={i}
        className={cx(styles.line, line.d === 'h' ? styles.h : styles.v, line.accent && styles.accent)}
        style={lineStyle(line)}
        data-m="rule"
        data-m-origin={line.from}
        data-m-now=""
        data-m-delay={delayAttr(HERO.image + i * DRAW_STEP)}
      />
    ))}
  </div>
);

const ExpertiseHero = () => {
  const scope = useMotionScope();

  return (
    <Section ref={scope} tone="sand" rhythm="none" className={styles.hero} aria-labelledby={HERO_TITLE_ID}>
      <Container>
        <Grid className={styles.grid}>
          <Col span="full" md={{ span: 7 }} lg={{ start: 1, span: 7 }} className={styles.copy}>
            <Eyebrow className={styles.eyebrow} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
              Expertise
            </Eyebrow>
            <Heading
              as="h1"
              size="xl"
              lines
              id={HERO_TITLE_ID}
              className={styles.title}
              data-m-now=""
              data-m-delay={delayAttr(HERO.lines)}
            >
              Seven services. <br />
              <em>One considered process.</em>
            </Heading>
            <Lede className={styles.lede} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
              {heroLede()}
            </Lede>
            <nav aria-label="On this page" className={styles.jump} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
              <ul className={styles.jumpList}>
                {JUMP_LINKS.map((link) => (
                  <li key={link.id}>
                    <TextLink to={`#${link.id}`} className={cx('ia-t-label', styles.jumpLink)}>
                      {link.label}
                    </TextLink>
                  </li>
                ))}
              </ul>
            </nav>
          </Col>

          <Col span="full" md={{ span: 6 }} lg={{ start: 8, span: 5 }} align="end" className={styles.visual}>
            <PlanDrawing />
          </Col>
        </Grid>
      </Container>
    </Section>
  );
};

export default ExpertiseHero;
