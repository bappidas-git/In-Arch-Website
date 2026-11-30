/* ============================================
   Case study / Cover
   --------------------------------------------
   The project's own photograph, full-bleed, with its title at the bottom:
   the 4:5 cover (`cover.tall`) below 768 px and the 3:2 cover
   (`cover.wide`) from 768, as one art-directed Picture with `priority`.
   76svh on phones, 72svh on tablets, 88svh from 1024 (never below 560 px).

   Bottom-left, above the dock: a "Portfolio" link back to the listing, the
   eyebrow "01 — Interior Design" (the number is the project's position in
   the data, the same number its portfolio tile shows) and the h1, the
   project's descriptive title with its last word as the one italic accent.

   The overlay sits only where text sits: the specified forest gradient
   (dense at the foot, a light band at the top for the masthead), plus a
   scrim anchored to the copy block itself, so the text keeps its contrast
   over the brightest pixel of every photograph at any viewport height
   (the client's interiors have white ceilings and lit panels).

   Motion: the photograph settles 1.08 → 1 on load and drifts on scroll
   (data-m-parallax 6; the hook caps it at 4 below 1024); the title lines
   rise through their masks; the link and the eyebrow rise first. Under
   reduced motion everything is simply there.
   ============================================ */

import React, { useRef } from 'react';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Eyebrow from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import TextLink from '../../../components/ui/TextLink/TextLink';
import Picture from '../../../components/ui/Picture/Picture';
import { useIsoLayoutEffect } from '../../../components/ui/_shared/refs';
import { NAV_LINKS } from '../../../data/navigation';
import { useMotionScope, HERO, delayAttr } from '../../../motion';
import styles from './ProjectCover.module.css';

export const COVER_TITLE_ID = 'project-title';

/** The listing's visible name, from the navigation ("Portfolio"). */
export const PORTFOLIO_LABEL = (NAV_LINKS.find((link) => link.to === '/portfolio') || {}).label || 'Portfolio';

/*
 * The cover's sizes (prompt 16). Full-bleed, but the photograph covers a
 * drift layer 14 % taller than the cover, so its HEIGHT usually sets the
 * drawn width: 584 px at 390 × 844, 1261 at 768 × 1024, 1157 at 1024 × 768.
 * Keep both strings in step with public/index.html (the test checks it).
 *
 * Tall 4:5 crop (below 768): max(100vw, 0.912 × cover), the cover being
 *   max(76svh, 480px).
 * Wide 3:2 crop: max(100vw, 1.71 × cover), the cover being max(72svh, 560px)
 *   on tablets and max(88svh, 560px) from 1024.
 */
export const COVER_TALL_SIZES = '(min-aspect-ratio: 693/1000) 100vw, (max-height: 631px) 438px, 70vh';
export const COVER_WIDE_SIZES =
  '(min-width: 1024px) and (min-aspect-ratio: 1505/1000) 100vw, (min-width: 1024px) 151vh, (min-aspect-ratio: 1231/1000) 100vw, (max-height: 777px) 958px, 124vh';

/** The art-directed crop below 768 px. Keep in step with public/index.html. */
export const coverArt = (project, sizes = COVER_TALL_SIZES) => [
  { media: '(max-width: 767px)', image: project.cover.tall, sizes },
];

/**
 * A descriptive title as display text with one accent: its last word.
 * "Graphite Gloss Kitchen" → { lead: 'Graphite Gloss', accent: 'Kitchen' }.
 * Nothing is added or removed; a one-word title is all accent.
 */
export const titleParts = (title = '') => {
  const words = String(title).trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return { lead: '', accent: words.join('') };
  return { lead: words.slice(0, -1).join(' '), accent: words[words.length - 1] };
};

// The link and the eyebrow rise first; the title lines start just after.
const RISE = { 'data-m': 'rise', 'data-m-now': '', 'data-m-rise': '24', 'data-m-delay': delayAttr(HERO.after) };

const ProjectCover = ({ project, number, category, onReady }) => {
  const scope = useMotionScope();
  const pictureRef = useRef(null);
  const { lead, accent } = titleParts(project.title);

  // A cached (or preloaded) photograph may be complete before React can
  // hear its load event: report it straight away.
  useIsoLayoutEffect(() => {
    const img = pictureRef.current && pictureRef.current.querySelector('img');
    if (img && img.complete && onReady) onReady();
  }, [onReady]);

  return (
    <Section ref={scope} tone="dark" rhythm="none" className={styles.cover} aria-labelledby={COVER_TITLE_ID}>
      <div className={styles.media} data-m-parallax="6">
        <div className={styles.drift} data-m-media="">
          <div className={styles.settle} data-m="settle" data-m-now="">
            <Picture
              ref={pictureRef}
              image={project.cover.wide}
              art={coverArt(project)}
              sizes={COVER_WIDE_SIZES}
              priority
              className={styles.picture}
              imgClassName={styles.img}
              onLoad={onReady}
              onError={onReady}
            />
          </div>
        </div>
        <div className={styles.veil} aria-hidden="true" />
      </div>

      <Container className={styles.copy}>
        <TextLink to="/portfolio" arrow="arrow-left" className={styles.back} {...RISE}>
          {PORTFOLIO_LABEL}
        </TextLink>
        <Eyebrow index={number} className={styles.eyebrow} {...RISE}>
          {category}
        </Eyebrow>
        <Heading
          as="h1"
          size="xl"
          lines
          id={COVER_TITLE_ID}
          className={styles.title}
          data-m-now=""
          data-m-delay={delayAttr(HERO.lines)}
        >
          {lead && (
            <>
              {lead}{' '}
            </>
          )}
          <em>{accent}</em>
        </Heading>
      </Container>
    </Section>
  );
};

export default ProjectCover;
