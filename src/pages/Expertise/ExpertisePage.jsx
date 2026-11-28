/* ============================================
   ExpertisePage — `/expertise`
   --------------------------------------------
   The seven services, why a client would choose the studio, the seven-step
   process and the eight questions — the site's reference page. It is dense
   with information, so its layouts are strict lists, not image
   compositions; every fact comes from src/data/ (`details of in-arch.pdf`
   §4, §6, §7, §8).

     sand   ExpertiseHero   "Seven services. One considered process."
     light  ServiceLedger   the seven services (#services; #e01 … #e07)
     dark   WhySection      the seven differentiators
     sand   ProcessSection  the seven steps (#process)
     light  FaqSection      the eight questions (#faq; FAQPage schema)
     dark   ChooserSection  eight chips into the form — how Expertise ends

   Deep links: `#e01` … `#e07` open their service and bring it into view
   (ServiceLedger); `#services`, `#process` and `#faq` are section ids that
   ScrollManager scrolls to. A hash that names nothing on this page is
   ignored — and when the page is arrived at with one (a retired `#e09`, say)
   it opens at the top rather than at whatever offset the previous page left
   behind: ScrollManager skips its top reset whenever a hash is present.

   The page is ready for the transition as soon as it has mounted: its first
   screen is type and a line drawing.
   ============================================ */

import React from 'react';
import { useLocation } from 'react-router-dom';
import usePageReady from '../../components/shell/transition/usePageReady';
import { useIsoLayoutEffect } from '../../components/ui/_shared/refs';
import { hashToId } from '../../utils/hashScroll';
import ExpertiseHero from './sections/ExpertiseHero';
import ServiceLedger from './sections/ServiceLedger';
import WhySection from './sections/WhySection';
import ProcessSection from './sections/ProcessSection';
import FaqSection from './sections/FaqSection';
import ChooserSection from './sections/ChooserSection';
import styles from './ExpertisePage.module.css';

/** Jump to the top without the document's smooth scroll-behavior. */
const jumpToTop = () => {
  try {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  } catch (err) {
    window.scrollTo(0, 0);
  }
};

const ExpertisePage = () => {
  usePageReady();
  const { hash } = useLocation();

  // On arrival only: a hash that names no element here is ignored, so the
  // page starts at its top. (Later in-page hash changes are left alone.)
  useIsoLayoutEffect(() => {
    const id = hashToId(hash);
    if (id && typeof document !== 'undefined' && !document.getElementById(id)) jumpToTop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`ia ${styles.page}`}>
      <ExpertiseHero />
      <ServiceLedger />
      <WhySection />
      <ProcessSection />
      <FaqSection />
      <ChooserSection />
    </div>
  );
};

export default ExpertisePage;
