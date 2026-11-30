/* ============================================
   Interior Design / Room by room
   --------------------------------------------
   Three short stories from src/data/interiors.js — Living spaces, Kitchens,
   Made to measure — each a heading, its sentence, one or two of the
   client's photographs in arched frames and a link to the project the
   photographs come from (the kitchens story links to both kitchens, by
   title). No photograph here appears anywhere else on the page.

   - Phones and tablets: each story is its picture(s), then its text. A
     story with two photographs shows them side by side at 3:4.
   - Desktop: scroll-led, CSS sticky only — nothing is pinned. Columns 1–6
     hold one arched frame that stays in view (120 px from the top, sized
     to fit above the dock); columns 8–12 list the stories with about 70vh
     each. As a story's top passes the middle of the viewport the frame
     cross-fades to that story's first photograph (opacity, 400 ms; under
     reduced motion it simply switches), and the story's second photograph
     sits in the text column.

   Each photograph is rendered where it is shown: the frame's three
   layers exist only from 1024 px and the stories' first photographs only
   below it (display: none — the files are lazy, so a hidden copy is never
   requested). Which story is current is read with an IntersectionObserver
   on the top half of the viewport — no scroll listener, no tween.

   Motion: the heading rises line by line; the frames open with a shutter;
   the text rises.
   ============================================ */

import React, { useEffect, useRef, useState } from 'react';
import { roomStories } from '../../../data/interiors';
import { getProject } from '../../../data/projects';
import { image as imageEntry } from '../../../data/images';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Heading from '../../../components/ui/Heading/Heading';
import Text from '../../../components/ui/Text/Text';
import TextLink from '../../../components/ui/TextLink/TextLink';
import Frame from '../../../components/ui/Frame/Frame';
import Picture from '../../../components/ui/Picture/Picture';
import VisuallyHidden from '../../../components/ui/VisuallyHidden/VisuallyHidden';
import cx from '../../../components/ui/_shared/cx';
import { useMotionScope } from '../../../motion';
import styles from './RoomStories.module.css';

export const STORIES_TITLE_ID = 'interiors-stories-title';

/*
 * `sizes` (prompt 16). The frames are portrait (4:5, or 3:4 in a pair) and
 * most of these crops are landscape, so object-fit: cover fills a frame by
 * its HEIGHT: a 3:2 crop is drawn 1.875 × a 4:5 frame's width, a 16:9 crop
 * 2.37 × a 3:4 frame's. Each photograph's `sizes` is therefore its frame's
 * width times that factor (`coverFactor`), from the manifest's ratio.
 */
const FRAME_RATIO = { '4/5': 4 / 5, '3/4': 3 / 4 };

// The arch frames measure a little taller than their nominal ratio (their
// ring and rounding): 3 % of headroom keeps the pick from landing just under.
const HEADROOM = 1.03;

/** How many frame-widths wide a crop of `key` is drawn in a frame of `frame`. */
export const coverFactor = (key, frame) => {
  const entry = imageEntry(key);
  if (!entry) return 1;
  return Math.max(1, entry.width / entry.height / FRAME_RATIO[frame]) * HEADROOM;
};

const n = (value) => Number(value.toFixed(1));

// The sticky frame (desktop only): at most 6 of 12 columns, usually limited
// by the viewport's height — 80vh − 173 px (441 px at 1024 × 768, 547 at
// 1440 × 900, 691 at 1920 × 1080); on a portrait screen by the column (40vw).
export const panelSizes = (key) => {
  const f = coverFactor(key, '4/5');
  return `(max-aspect-ratio: 1/1) ${n(40 * f)}vw, calc(${n(80 * f)}vh - ${Math.round(173 * f)}px)`;
};
// A story shown alone (4:5): the content column on phones, 4 of 8 columns
// on tablets. (From 1024 px it is the frame's layer instead.)
export const singleSizes = (key) => {
  const f = coverFactor(key, '4/5');
  return `(min-width: 1024px) ${n(40 * f)}vw, (min-width: 768px) ${n(44 * f)}vw, calc(${n(100 * f)}vw - ${Math.round(40 * f)}px)`;
};
// One of a pair (3:4): half the column on phones, 4 of 8 on tablets, two
// thirds of the text column (columns 8–12) on desktop.
export const pairSizes = (key) => {
  const f = coverFactor(key, '3/4');
  return `(min-width: 1920px) ${Math.round(410 * f)}px, (min-width: 1024px) ${n(24 * f)}vw, (min-width: 768px) ${n(44 * f)}vw, calc(${n(50 * f)}vw - ${Math.round(28 * f)}px)`;
};

/** Where each photograph's crop sits inside a taller frame (object-position class). */
const FOCUS = {
  'interiors-living': 'focusLiving', // the green fluted arch, not the shelving's edge
  'interiors-detail-c': 'focusRight', // the hob and the wall units, clear of the glazed cabinets
};
const focusClass = (key) => (FOCUS[key] ? styles[FOCUS[key]] : undefined);

/** A story's project links: one "See this project", or each project by title. */
export const storyLinks = (story) => {
  const found = story.projects.map(getProject).filter(Boolean);
  if (found.length === 1) {
    return [{ to: `/portfolio/${found[0].slug}`, label: 'See this project', hidden: found[0].title }];
  }
  return found.map((project) => ({ to: `/portfolio/${project.slug}`, label: project.title }));
};

/**
 * The index of the last story whose top has passed the middle of the
 * viewport (0 before the first does). An observer on the top half of the
 * viewport calls back whenever a story crosses that line; the answer is
 * recomputed from every story, so an instant jump lands on the right one.
 */
const useCurrentStory = (listRef, count) => {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof window === 'undefined' || typeof window.IntersectionObserver !== 'function') return undefined;
    const items = Array.from(list.querySelectorAll('[data-story]'));
    const update = () => {
      const middle = window.innerHeight / 2;
      let next = 0;
      items.forEach((item, i) => {
        if (item.getBoundingClientRect().top <= middle) next = i;
      });
      setCurrent(next);
    };
    const observer = new window.IntersectionObserver(update, { rootMargin: '0px 0px -50% 0px', threshold: [0, 1] });
    items.forEach((item) => observer.observe(item));
    update();
    return () => observer.disconnect();
  }, [listRef, count]);

  return current;
};

const RoomStories = () => {
  const scope = useMotionScope();
  const listRef = useRef(null);
  const current = useCurrentStory(listRef, roomStories.length);

  return (
    <Section ref={scope} tone="paper" className={styles.stories} aria-labelledby={STORIES_TITLE_ID}>
      <Container>
        <Heading as="h2" size="md" lines id={STORIES_TITLE_ID} className={styles.title}>
          Room by <em>room.</em>
        </Heading>

        <Grid className={styles.grid}>
          <Col span="full" lg={{ start: 1, span: 6 }} className={styles.panelCol}>
            <div className={styles.panel}>
              <Frame ratio="4/5" arch reveal className={styles.panelFrame}>
                {roomStories.map((story, i) => (
                  <Picture
                    key={story.id}
                    image={story.images[0]}
                    sizes={panelSizes(story.images[0])}
                    className={styles.layer}
                    imgClassName={focusClass(story.images[0])}
                    data-current={i === current ? '' : undefined}
                    // Only the photograph on show is announced (prompt 18):
                    // the other two layers sit at opacity 0 behind it.
                    aria-hidden={i === current ? undefined : true}
                  />
                ))}
              </Frame>
            </div>
          </Col>

          <Col span="full" lg={{ start: 8, span: 5 }}>
            <ol ref={listRef} className={styles.list}>
              {roomStories.map((story) => {
                const pair = story.images.length > 1;
                return (
                  <li key={story.id} className={styles.story} data-story="">
                    <div className={cx(styles.media, pair && styles.pair)}>
                      {story.images.map((key, j) => (
                        <div key={key} className={cx(styles.figure, j === 0 && styles.first)}>
                          <Frame ratio={pair ? '3/4' : '4/5'} arch reveal>
                            <Picture
                              image={key}
                              sizes={pair ? pairSizes(key) : singleSizes(key)}
                              imgClassName={focusClass(key)}
                            />
                          </Frame>
                        </div>
                      ))}
                    </div>
                    <div className={styles.body} data-m="rise">
                      <h3 className={cx('ia-t-display-sm', styles.storyTitle)}>{story.title}</h3>
                      <Text muted className={styles.text}>
                        {story.text}
                      </Text>
                      <ul className={styles.links}>
                        {storyLinks(story).map((link) => (
                          <li key={link.to}>
                            <TextLink to={link.to} arrow>
                              {link.label}
                              {link.hidden && <VisuallyHidden>: {link.hidden}</VisuallyHidden>}
                            </TextLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Col>
        </Grid>
      </Container>
    </Section>
  );
};

export default RoomStories;
