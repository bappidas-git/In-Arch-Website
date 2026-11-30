/* ============================================
   Case study / Gallery
   --------------------------------------------
   Every photograph of the project (`images`, cover photograph first), as
   Figures at their native ratio whose captions are the images' alt texts.
   The template adapts to one, two or three photographs:

   - one:   a single full-content-width figure. Never taller than the
            viewport above the dock: a square photograph narrows to fit and
            is centred, so it can always be seen whole.
   - two:   the first across columns 1–8, the second across columns 6–12,
            96 px below the first's bottom edge (tablet: 1–6 and 3–8, 64 px).
   - three: the first full width; then a pair, columns 1–6 and 8–12, the
            right one 96 px lower (tablet: 1–4 and 5–8, 64 px).
   - phones: every photograph full content width, 32 px apart, in order.

   Every photograph fits the height of the viewport above the dock (a
   landscape phone, a square or portrait frame on a short screen narrows
   it), so a focused photograph is never partly under the dock.

   No photograph is drawn wider than its largest file. A file under
   1080 px wide exists only because its source is soft (prompt 02 caps every
   file at the width its photograph is sharp to), so it is drawn at most
   half its width — 1:1 on a 2× screen: the side view of the graphite
   kitchen (`g-ph10`, 960 px) never exceeds 480 CSS px.

   Each photograph is a button that opens the lightbox at that image; the
   lightbox returns focus to it on close. The caption names the image, so
   the picture itself is alt="" and the button is "Enlarge photograph n of
   N", described by the caption.

   Motion: each frame opens with the shutter (data-m="shutter").
   ============================================ */

import React, { useCallback, useRef, useState } from 'react';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Figure from '../../../components/ui/Figure/Figure';
import Picture from '../../../components/ui/Picture/Picture';
import VisuallyHidden from '../../../components/ui/VisuallyHidden/VisuallyHidden';
import { image as imageEntry } from '../../../data/images';
import { useMotionScope } from '../../../motion';
import Lightbox from './Lightbox';
import styles from './ProjectGallery.module.css';

export const GALLERY_TITLE_ID = 'project-gallery-title';
export const GALLERY_HEADING = 'Photographs';

/** Files narrower than this are soft sources: drawn at half their width. */
export const SOFT_BELOW = 1080;

/** The widest a photograph may be drawn, in CSS px. */
export const imageCap = (entry) => (entry.width < SOFT_BELOW ? Math.round(entry.width / 2) : entry.width);

/** The gallery's photographs, in order, with what each figure needs. */
export const galleryItems = (project) =>
  project.images
    .map((key) => {
      const entry = imageEntry(key);
      if (!entry) return null;
      return { key, entry, caption: entry.alt, ratio: entry.width / entry.height, cap: imageCap(entry) };
    })
    .filter(Boolean);

// The content column: 100vw minus two gutters (0.5rem + 3.4vw), at most
// 1680 px (reached at 1774 px).
const CONTENT = 'calc(93.2vw - 1rem)';

// Each slot's rendered width per breakpoint, by layout: [≥1774, ≥1024, ≥768].
const SLOT_WIDTHS = {
  1: [['1680px', CONTENT, CONTENT]],
  2: [
    ['1106px', '61vw', '68vw'],
    ['963px', '53vw', '68vw'],
  ],
  3: [
    ['1680px', CONTENT, CONTENT],
    ['820px', '45vw', '44vw'],
    ['677px', '37vw', '44vw'],
  ],
};

// A photograph is never taller than the screen minus the dock's clearance
// and 32 px (`--photo-room` in the CSS: 100svh − 6rem − 2rem), so a square
// or upright one is narrowed by the viewport's HEIGHT (772 px at 1440 × 900
// for the square kitchen) — prompt 16.
const room = (ratio) => `calc((100vh - 8rem) * ${Number(ratio.toFixed(3))})`;

/**
 * `sizes` for the photograph in slot `i` of a `count`-image gallery.
 * With `ratio`, each width is also bounded by the height (`min()`); a
 * browser that cannot read `min()` in `sizes` skips those entries and uses
 * the plain ones that follow.
 */
export const slotSizes = (count, i, cap, ratio) => {
  const layout = SLOT_WIDTHS[Math.min(Math.max(count, 1), 3)];
  const [xl, lg, md] = layout[Math.min(i, layout.length - 1)];
  // A capped (soft) photograph is drawn at its cap wherever its slot is wider.
  if (cap < SOFT_BELOW) return `(min-width: 768px) ${cap}px, ${CONTENT}`;
  const plain = `(min-width: 1774px) ${xl}, (min-width: 1024px) ${lg}, (min-width: 768px) ${md}, ${CONTENT}`;
  if (!ratio) return plain;
  const fit = (slot) => `min(${slot}, ${room(ratio)})`;
  return `(min-width: 1774px) ${fit(xl)}, (min-width: 1024px) ${fit(lg)}, (min-width: 768px) ${fit(md)}, (min-width: 0px) ${fit(CONTENT)}, ${plain}`;
};

const ProjectGallery = ({ project }) => {
  const scope = useMotionScope();
  const items = galleryItems(project);
  const count = items.length;
  const [openAt, setOpenAt] = useState(null);
  const buttons = useRef([]);

  const close = useCallback(() => setOpenAt(null), []);
  const returnTo = useCallback((index) => buttons.current[index] || null, []);

  if (!count) return null;

  return (
    <Section ref={scope} tone="sand" className={styles.gallery} aria-labelledby={GALLERY_TITLE_ID}>
      <Container>
        <VisuallyHidden as="h2" id={GALLERY_TITLE_ID}>
          {GALLERY_HEADING}
        </VisuallyHidden>
        <ul className={`ia-grid ${styles.list}`} data-count={Math.min(count, 3)}>
          {items.map((item, i) => {
            const captionId = `project-photo-${i + 1}-caption`;
            return (
              <li
                key={item.key}
                className={styles.item}
                data-slot={i}
                style={{ '--photo-ratio': item.ratio, '--photo-cap': `${item.cap}px` }}
              >
                <Figure className={styles.figure}>
                  <button
                    type="button"
                    ref={(el) => {
                      buttons.current[i] = el;
                    }}
                    className={styles.open}
                    onClick={() => setOpenAt(i)}
                    aria-describedby={captionId}
                    aria-haspopup="dialog"
                  >
                    <span className={styles.frame} data-m="shutter">
                      <span className={styles.media} data-m-media="">
                        <Picture
                          image={item.key}
                          sizes={slotSizes(count, i, item.cap, item.ratio)}
                          alt=""
                          className={styles.picture}
                          imgClassName={styles.img}
                        />
                      </span>
                      <span className={styles.cover} data-m-cover="" aria-hidden="true" />
                    </span>
                    <VisuallyHidden>
                      Enlarge photograph {i + 1} of {count}
                    </VisuallyHidden>
                  </button>
                  <figcaption id={captionId} className={`ia-t-caption ${styles.caption}`}>
                    {item.caption}
                  </figcaption>
                </Figure>
              </li>
            );
          })}
        </ul>
      </Container>

      {openAt !== null && (
        <Lightbox items={items} start={openAt} title={project.title} onClose={close} returnTo={returnTo} />
      )}
    </Section>
  );
};

export default ProjectGallery;
