/* ============================================
   Interior Design / 02 — Materials and detail
   --------------------------------------------
   Six square swatches cut from the client's own photographs (texture
   crops, not repeats of a picture), each with a one-line caption that says
   only what is seen — no species, brand or supplier (src/data/interiors.js).
   The sentence under the heading is the PDF's "Attention to Detail"
   principle (§2, `studioContent.philosophy`), verbatim.

   - Phones: two columns, the right one 32 px lower.
   - Tablet: three across, the middle one 48 px lower.
   - Desktop: six across the grid (two columns each), alternating 0 / 48 px,
     each swatch drifting slightly as the board passes (data-m-parallax,
     3 to 7 — the whole swatch moves, so no edge of a crop ever shows; the
     motion hook caps it at 4 below 1024 px). Swatches are square: the
     arch is not used here.

   Motion: the heading rises line by line; the swatches open with a
   shutter; the captions rise.
   ============================================ */

import React from 'react';
import { materials } from '../../../data/interiors';
import { philosophy } from '../../../data/studioContent';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Eyebrow from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import Text from '../../../components/ui/Text/Text';
import Frame from '../../../components/ui/Frame/Frame';
import Picture from '../../../components/ui/Picture/Picture';
import cx from '../../../components/ui/_shared/cx';
import { useMotionScope } from '../../../motion';
import styles from './MaterialBoard.module.css';

export const MATERIALS_TITLE_ID = 'interiors-materials-title';

/** PDF §2, "Attention to Detail" — its sentence, verbatim. */
export const DETAIL_SENTENCE = (philosophy.find((p) => p.id === 'detail') || {}).text || '';

/** Each swatch's drift (data-m-parallax), between 3 and 7. */
export const DRIFT = [3, 6, 4, 7, 5, 3];

// Two of four columns on phones, a third on tablets, two of twelve on
// desktop (222 px at the 1680 px cap).
const SWATCH_SIZES = '(min-width: 1920px) 222px, (min-width: 1024px) 14vw, (min-width: 768px) 30vw, calc(50vw - 28px)';

const MaterialBoard = () => {
  const scope = useMotionScope();

  return (
    <Section ref={scope} tone="dark" className={styles.board} aria-labelledby={MATERIALS_TITLE_ID}>
      <Container>
        <Grid className={styles.head}>
          <Col span="full" md={{ span: 6 }} lg={{ start: 1, span: 7 }}>
            <Eyebrow index={2} className={styles.eyebrow}>
              Materials and detail
            </Eyebrow>
            <Heading as="h2" size="lg" lines id={MATERIALS_TITLE_ID}>
              The detail <em>is the design.</em>
            </Heading>
          </Col>
          <Col span="full" md={{ span: 6 }} lg={{ start: 9, span: 4 }} align="end" className={styles.textCol}>
            <Text muted className={styles.text} data-m="rise">
              {DETAIL_SENTENCE}
            </Text>
          </Col>
        </Grid>

        <ul className={styles.swatches}>
          {materials.map((material, i) => (
            <li key={material.id} className={styles.swatch} data-m-parallax={DRIFT[i % DRIFT.length]}>
              <figure className={styles.figure} data-m-media="">
                <Frame ratio="1/1" reveal>
                  <Picture image={material.image} sizes={SWATCH_SIZES} />
                </Frame>
                <figcaption className={cx('ia-t-label', styles.caption)} data-m="rise">
                  {material.label}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
};

export default MaterialBoard;
