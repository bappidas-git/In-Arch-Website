/* ============================================
   Case study / Next project — the page's ending
   --------------------------------------------
   One full-bleed link, 60svh tall: the next project's cover under a forest
   overlay, the label "Next project", its title (display-lg, its last word
   the italic accent) and an arrow. The last project leads to the first, so
   following it visits all seven and returns.

   - The whole band is one link, named "Next project: {title}". It is the
     kit's link component, so it runs the page curtain and warms the route
     chunk on pointer-enter, focus and touch.
   - Hover (fine pointers) and focus-visible: the photograph scales to 1.04
     and the arrow swaps. The focus ring is drawn inside the band (it is
     full-bleed, so an outer ring would be cut by the screen's edges).
   - The photograph is the next page's own first screen: the same Picture —
     the 4:5 cover below 768 px, the 3:2 cover from 768, with the cover's
     own `sizes` — so the browser picks exactly the file the next cover will
     ask for (on a portrait screen that file is up to 1.45 × wider than the
     band draws it: the band is shorter than the cover). It is
     lazy, and pointer-enter / focus / touch switch it to eager, which
     preloads that file; the next page's cover then comes from the cache.
   ============================================ */

import React, { useState } from 'react';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Heading from '../../../components/ui/Heading/Heading';
import Picture from '../../../components/ui/Picture/Picture';
import ArrowSwap from '../../../components/ui/_shared/ArrowSwap';
import { useLinkComponent } from '../../../components/ui/LinkProvider/LinkProvider';
import { useMotionScope } from '../../../motion';
import { COVER_WIDE_SIZES, coverArt, titleParts } from './ProjectCover';
import styles from './NextProject.module.css';

export const NEXT_LABEL = 'Next project';

/** The link's accessible name. */
export const nextLabel = (project) => `${NEXT_LABEL}: ${project.title}`;

const NextProject = ({ project }) => {
  const scope = useMotionScope();
  const Link = useLinkComponent();
  const [warm, setWarm] = useState(false);
  const { lead, accent } = titleParts(project.title);
  const warmUp = () => setWarm(true);

  return (
    <Section ref={scope} tone="dark" rhythm="none" className={styles.next} aria-label={NEXT_LABEL}>
      <Link
        to={`/portfolio/${project.slug}`}
        className={styles.link}
        aria-label={nextLabel(project)}
        data-ia-swap=""
        onPointerEnter={warmUp}
        onFocus={warmUp}
        onTouchStart={warmUp}
      >
        <span className={styles.media} aria-hidden="true">
          <Picture
            image={project.cover.wide}
            art={coverArt(project)}
            sizes={COVER_WIDE_SIZES}
            alt=""
            loading={warm ? 'eager' : undefined}
            className={styles.picture}
            imgClassName={styles.img}
          />
        </span>
        <span className={styles.veil} aria-hidden="true" />
        <Container className={styles.copy}>
          <span className={`ia-t-label ${styles.label}`} data-m="rise">
            {NEXT_LABEL}
          </span>
          <span className={styles.titleRow} data-m="rise">
            <Heading as="h2" size="lg" className={styles.title}>
              {lead && (
                <>
                  {lead}{' '}
                </>
              )}
              <em>{accent}</em>
            </Heading>
            <ArrowSwap name="arrow-right" size={32} className={styles.arrow} />
          </span>
        </Container>
      </Link>
    </Section>
  );
};

export default NextProject;
