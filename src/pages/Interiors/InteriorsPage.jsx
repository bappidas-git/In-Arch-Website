/* ============================================
   InteriorsPage — `/interior-design`
   --------------------------------------------
   The interiors destination, a top-level page with its own identity inside
   the brand: it leads with paper and sand (forest only twice), lets
   terracotta appear a little more often (numerals, captions, the drawn
   arch), and — on this page only — sets its photographs in arched frames,
   the motif of the studio's own arched-niche living room. Every
   photograph is the client's, and none appears twice.

     paper  InteriorsHero     "Interiors, composed." — the arch, one action
     sand   ScopeSection      what we design: four groups + renovation (#scope)
     paper  RoomStories       room by room: three picture-led stories
     dark   MaterialBoard     six texture swatches
     sand   InteriorProcess   the seven steps as a stepper (#process)
     paper  InteriorProjects  the three projects not pictured above (#projects)
     sand   InteriorFaq       five questions (#faq; FAQPage schema)
     dark   InteriorClosing   its own consultation CTA beside a drawn arch

   Every fact comes from src/data/ (`details of in-arch.pdf` §2, §4 B / G,
   §7, §8). The page tells the transition it is ready once the hero
   photograph has loaded (the provider never waits longer than 1200 ms), so
   the curtain lifts onto a finished first screen.
   ============================================ */

import React, { useCallback, useState } from 'react';
import usePageReady from '../../components/shell/transition/usePageReady';
import InteriorsHero from './sections/InteriorsHero';
import ScopeSection from './sections/ScopeSection';
import RoomStories from './sections/RoomStories';
import MaterialBoard from './sections/MaterialBoard';
import InteriorProcess from './sections/InteriorProcess';
import InteriorProjects from './sections/InteriorProjects';
import InteriorFaq from './sections/InteriorFaq';
import InteriorClosing from './sections/InteriorClosing';
import styles from './InteriorsPage.module.css';

const InteriorsPage = () => {
  const [heroReady, setHeroReady] = useState(false);
  const onHeroReady = useCallback(() => setHeroReady(true), []);
  usePageReady(heroReady);

  return (
    <div className={`ia ${styles.page}`}>
      <InteriorsHero onReady={onHeroReady} />
      <ScopeSection />
      <RoomStories />
      <MaterialBoard />
      <InteriorProcess />
      <InteriorProjects />
      <InteriorFaq />
      <InteriorClosing />
    </div>
  );
};

export default InteriorsPage;
