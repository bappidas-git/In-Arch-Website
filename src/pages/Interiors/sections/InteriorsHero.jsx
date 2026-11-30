/* ============================================
   Interior Design / Hero — "Interiors, composed."
   --------------------------------------------
   The page opens on paper with its own motif: the client's arched-niche
   living room (`interiors-hero-tall`, ph01) in a frame with a fully rounded
   top — the arch appears on this page only. The lede is service e02's
   description (PDF §4 B), verbatim. One primary action, "Plan your
   interior" (`interiors-hero`), and a text link down to the projects.

   - Phones: the copy first (112 px from the top, clear of the 72 px
     masthead), then the actions, then the arched frame at full content
     width; its top curve crests above the fold, so the shape is seen at
     once.
   - Tablet: the copy in columns 1–5 of 8, the frame in 5–8 — the two share
     column 5, the frame over it; the lede and actions stay within 1–4.
   - Desktop: an 88svh band; the copy in columns 1–6, vertically centred;
     the arch in 8–12, as tall as the band allows (≤ 78svh); a second,
     smaller arch (`interiors-inset`, ph10 — never wider than 200 px, its
     source is only sharp at small sizes) overlaps the big one's lower-left
     corner by one column and drifts (`data-m-parallax="7"`).

   Motion: the h1 rises line by line on load; the big arch opens with the
   shutter; the small one rises 40 px 0.2 s after it. All of it waits for
   the page curtain (data-m-now).
   ============================================ */

import React, { useRef } from 'react';
import { useModal } from '../../../context/ModalContext';
import { getService } from '../../../data/services';
import { intro } from '../../../data/interiors';
import { NAV_LINKS } from '../../../data/navigation';
import { whatsappGreetings } from '../../../data/enquiry';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Eyebrow from '../../../components/ui/Eyebrow/Eyebrow';
import Heading from '../../../components/ui/Heading/Heading';
import Lede from '../../../components/ui/Lede/Lede';
import Button from '../../../components/ui/Button/Button';
import TextLink from '../../../components/ui/TextLink/TextLink';
import Frame from '../../../components/ui/Frame/Frame';
import Picture from '../../../components/ui/Picture/Picture';
import { useIsoLayoutEffect } from '../../../components/ui/_shared/refs';
import { useMotionScope, HERO, STAGGER, delayAttr } from '../../../motion';
import styles from './InteriorsHero.module.css';

export const HERO_TITLE_ID = 'interiors-hero-title';

/** The service these CTAs pre-select: service e02's own title. */
export const INTERIOR_SERVICE = getService('e02').title;

/** The page's name, as the navigation shows it. */
export const PAGE_LABEL = (NAV_LINKS.find((link) => link.to === '/interior-design') || {}).label || INTERIOR_SERVICE;

/**
 * openLeadModal() arguments for one of the page's two enquiry CTAs
 * (`interiors-hero`, `interiors-closing`): the service pre-selected, a
 * context line naming where the enquiry came from, and the page's own
 * WhatsApp line for the sheet's WhatsApp links (prompt 19).
 */
export const leadArgs = (place) => [
  `interiors-${place}`,
  {
    service_interest: INTERIOR_SERVICE,
    context: { label: `${INTERIOR_SERVICE} — ${place}`, greeting: whatsappGreetings.interiors },
  },
];

// Rendered widths: the content column on phones (the 20–34 px gutters),
// 4 of 8 columns on tablets, at most 5 of 12 on desktop (616 px at the
// 1680 px cap) — narrower when the band's height limits the arch.
const HERO_SIZES = '(min-width: 1920px) 616px, (min-width: 1024px) 37vw, (min-width: 768px) 44vw, calc(100vw - 40px)';
// The inset (from 1024 px only): two hero columns, at most 200 px, less its
// 6 px paper ring — 118 px at 1024, 176 at 1440, 188 from about 1540
// (prompt 16; it asked for 200 px everywhere and fetched a file twice too big).
const INSET_SIZES = '(min-width: 1540px) 188px, 12.2vw';

const InteriorsHero = ({ onReady }) => {
  const scope = useMotionScope();
  const { openLeadModal } = useModal();
  const heroRef = useRef(null);

  // A cached photograph may be complete before React can hear its load
  // event: report it at once.
  useIsoLayoutEffect(() => {
    const img = heroRef.current && heroRef.current.querySelector('img');
    if (img && img.complete && onReady) onReady();
  }, [onReady]);

  return (
    <Section ref={scope} tone="paper" rhythm="none" className={styles.hero} aria-labelledby={HERO_TITLE_ID}>
      <Container className={styles.inner}>
        <Grid className={styles.grid}>
          <Col span="full" md={{ start: 1, span: 5 }} lg={{ start: 1, span: 6 }} className={styles.copy}>
            <Eyebrow className={styles.eyebrow} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
              {PAGE_LABEL}
            </Eyebrow>
            <Heading as="h1" size="xl" lines data-m-now="" data-m-delay={delayAttr(HERO.lines)} id={HERO_TITLE_ID} className={styles.title}>
              Interiors, <em>composed.</em>
            </Heading>
            <Lede className={styles.lede} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
              {intro}
            </Lede>
            <div className={styles.actions} data-m="rise" data-m-now="" data-m-delay={delayAttr(HERO.after)}>
              <Button size="lg" data-primary-cta="" onClick={() => openLeadModal(...leadArgs('hero'))}>
                Plan your interior
              </Button>
              <TextLink to="#projects" arrow="arrow-down">
                See interior projects
              </TextLink>
            </div>
          </Col>

          <Col span="full" md={{ start: 5, span: 4 }} lg={{ start: 8, span: 5 }} className={styles.visual}>
            <div className={styles.stage}>
              <Frame
                ref={heroRef}
                ratio="4/5"
                arch
                reveal
                data-m-now=""
                data-m-delay={delayAttr(HERO.image)}
                className={styles.arch}
              >
                <Picture image="interiors-hero-tall" sizes={HERO_SIZES} priority onLoad={onReady} onError={onReady} />
              </Frame>

              {/* The inset drifts as a whole (its own [data-m-media] layer) and
                  opens with a shutter, like every photograph, one step
                  (STAGGER.items) after the big arch. */}
              <div className={styles.inset} data-m-parallax="7">
                <div data-m-media="">
                  <Frame ratio="4/5" arch reveal data-m-now="" data-m-delay={delayAttr(HERO.image + STAGGER.items)}>
                    <Picture image="interiors-inset" sizes={INSET_SIZES} />
                  </Frame>
                </div>
              </div>
            </div>
          </Col>
        </Grid>
      </Container>
    </Section>
  );
};

export default InteriorsHero;
