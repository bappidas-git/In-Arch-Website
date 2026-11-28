/* ============================================
   Expertise / 01 — The service ledger (#services)
   --------------------------------------------
   The seven services (src/data/services.js, PDF §4 A–G) as a single-open
   Accordion whose items carry the ids `e01` … `e07`.

   - Header (always visible, the whole header is the button, ≥ 72 px):
     number · title (display-sm; display-md from 1024) · tagline (small,
     under the title on phones, beside it from 1024) · the plus.
   - Panel: the service's icon at 48 px, its description (verbatim, body-lg),
     "Scope includes" and the scope list (verbatim; one column on phones,
     two from 768), and "Discuss this service", which opens the form with
     the service selected. Interior Design (e02) also shows
     `expertise-interiors` (4:5, beside the text from 1024) and links to the
     Interior Design page.
   - From 1024: a sticky index in columns 1–3 (01–07 and each service's
     short title); the open item carries the terracotta dot and
     aria-current; pressing an entry opens its item and brings it into view.
     Below 1024 the index is not rendered at all.

   Behaviour carried over from the old accordion, unchanged in meaning:
   - single-open; `e01` is open on arrival unless the hash names another
     service, which then opens and is scrolled into view (`scrollToHash`,
     keyed on `location.key` so following the same link twice still works;
     it waits for a ScrollTrigger refresh to finish, which would otherwise
     cancel the scroll);
   - pressing the open item closes it — all closed is a legal state;
   - every toggle calls `scheduleRefresh()`, so reveals further down keep
     their measured start positions;
   - a hash that names no service (a retired `#e08`–`#e10`, `#nonsense`) is
     ignored.

   Motion: the rows fade in as they arrive (opacity only — a transform on a
   row would skew the deep-link measurement of where it sits).
   ============================================ */

import React, { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { services } from '../../../data/services';
import { NAV_LINKS } from '../../../data/navigation';
import { useModal } from '../../../context/ModalContext';
import { ScrollTrigger, scheduleRefresh } from '../../../animations/gsapSetup';
import { hashToId, scrollToHash } from '../../../utils/hashScroll';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Eyebrow from '../../../components/ui/Eyebrow/Eyebrow';
import VisuallyHidden from '../../../components/ui/VisuallyHidden/VisuallyHidden';
import Accordion, { AccordionItem } from '../../../components/ui/Accordion/Accordion';
import Button from '../../../components/ui/Button/Button';
import TextLink from '../../../components/ui/TextLink/TextLink';
import LineIcon from '../../../components/ui/LineIcon/LineIcon';
import Frame from '../../../components/ui/Frame/Frame';
import Picture from '../../../components/ui/Picture/Picture';
import { useLinkComponent } from '../../../components/ui/LinkProvider/LinkProvider';
import cx from '../../../components/ui/_shared/cx';
import useMatchMedia from '../../../components/shell/useMatchMedia';
import { useMotionScope, MQ } from '../../../motion';
import styles from './ServiceLedger.module.css';

export const LEDGER_TITLE_ID = 'expertise-services-title';

/** The item open on arrival when the hash names no service. */
export const DEFAULT_OPEN_ID = services[0].id;

/** The Interior Design page, from the navigation (its path is never typed). */
const INTERIORS_PATH = (NAV_LINKS.find((link) => link.label === 'Interior Design') || {}).to || '/interior-design';

// From 1024 the image is beside the text inside the panel (about a fifth of
// the viewport); below, it is at most 20rem wide under the text.
const MEDIA_SIZES = '(min-width: 1920px) 360px, (min-width: 1024px) 20vw, 320px';

// How long to wait for that refresh before landing anyway (a hidden tab,
// or no ScrollTrigger at all).
const LAND_FALLBACK_MS = 250;

/** The service a `#hash` names, or '' when it names anything else. */
export const serviceIdFromHash = (hash) => {
  const id = hashToId(hash);
  return services.some((service) => service.id === id) ? id : '';
};

/** The lead context of "Discuss this service" (prompt 05's contract). */
export const discussArgs = (service) => [
  `expertise-${service.id}`,
  { service_interest: service.title, context: { label: `Expertise — ${service.title}` } },
];

/** The header text: title and tagline (the kit adds the number and the plus). */
const ServiceHeader = ({ service }) => (
  <span className={styles.head}>
    <span className={styles.headTitle}>{service.title}</span>
    <span className={cx('ia-t-small', styles.tagline)}>{service.tagline}</span>
  </span>
);

const ServicePanel = ({ service, open, onDiscuss }) => {
  const scopeId = `${service.id}-scope`;
  const isInteriors = service.id === 'e02';

  return (
    <div className={cx(styles.panel, service.image && styles.withMedia)}>
      <div className={styles.body}>
        {/* Rendered once the item is open: a closed panel requests nothing. */}
        <span className={styles.iconSlot}>{open && <LineIcon name={service.icon} size={48} />}</span>
        <p className={cx('ia-t-body-lg', styles.description)}>{service.description}</p>
        {isInteriors && (
          <TextLink to={INTERIORS_PATH} arrow className={styles.pageLink}>
            See the Interior Design page
          </TextLink>
        )}
        <p id={scopeId} className={cx('ia-t-label', styles.scopeLabel)}>
          Scope includes
        </p>
        <ul className={styles.scope} aria-labelledby={scopeId}>
          {service.scope.map((item) => (
            <li key={item} className={cx('ia-t-body', styles.scopeItem)}>
              {item}
            </li>
          ))}
        </ul>
        <Button variant="secondary" size="md" className={styles.discuss} onClick={() => onDiscuss(service)}>
          Discuss this service
        </Button>
      </div>
      {service.image && (
        <Frame ratio="4/5" className={styles.media}>
          <Picture image={service.image} sizes={MEDIA_SIZES} />
        </Frame>
      )}
    </div>
  );
};

/** The sticky index (≥ 1024 px only): 01–07, the open one marked. */
const LedgerIndex = ({ openId }) => {
  const Link = useLinkComponent();
  return (
    <nav aria-label="Services index" className={styles.index}>
      <ol className={styles.indexList}>
        {services.map((service) => {
          const current = openId === service.id;
          return (
            <li key={service.id}>
              <Link
                to={`#${service.id}`}
                className={styles.indexLink}
                aria-current={current ? 'true' : undefined}
                data-current={current ? '' : undefined}
              >
                <span className={cx('ia-t-label', styles.indexNum)}>{service.num}</span>
                <span className={cx('ia-t-small', styles.indexTitle)}>{service.shortTitle}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

const ServiceLedger = () => {
  const scope = useMotionScope();
  const location = useLocation();
  const { openLeadModal } = useModal();
  const desktop = useMatchMedia(MQ.desktop);
  const hashId = serviceIdFromHash(location.hash);

  // Single-open: one item id, or null once the open one is closed.
  const [openId, setOpenId] = useState(() => hashId || DEFAULT_OPEN_ID);
  // The deep link still waiting to be scrolled to, if any.
  const [pendingScroll, setPendingScroll] = useState(null);

  // Deep links — `/expertise#e07` on arrival, and service links followed
  // while already here (the footer, the index). `location.key` changes on
  // every navigation, so the same link can be followed twice and still
  // re-open its item.
  useEffect(() => {
    if (!hashId) return;
    setOpenId(hashId);
    setPendingScroll({ id: hashId, key: location.key });
  }, [hashId, location.key]);

  // A toggle changes the page height: every ScrollTrigger below re-measures
  // (one coalesced refresh on the next frame, after the commit).
  useEffect(() => {
    scheduleRefresh();
  }, [openId]);

  // …then land on the deep-linked item, now that its open state has
  // rendered (an open panel above it changes where it sits) — and only after
  // a ScrollTrigger refresh has run, one frame later. A refresh ends by
  // putting back the scroll position it recorded (an instant scroll): it
  // stops any scroll already under way, and Chromium can drop a smooth
  // scroll requested in the same task as that instant one.
  useEffect(() => {
    if (!pendingScroll) return undefined;
    let landed = false;
    let fallback = 0;
    let frame = 0;
    let cancelScroll = null;
    const land = () => {
      if (landed) return;
      landed = true;
      ScrollTrigger.removeEventListener('refresh', land);
      window.clearTimeout(fallback);
      frame = window.requestAnimationFrame(() => {
        cancelScroll = scrollToHash(pendingScroll.id);
      });
    };
    ScrollTrigger.addEventListener('refresh', land);
    fallback = window.setTimeout(land, LAND_FALLBACK_MS);
    scheduleRefresh();
    return () => {
      landed = true;
      ScrollTrigger.removeEventListener('refresh', land);
      window.clearTimeout(fallback);
      window.cancelAnimationFrame(frame);
      if (cancelScroll) cancelScroll();
    };
  }, [pendingScroll]);

  const handleToggle = useCallback((id, isOpen, next) => setOpenId(next), []);
  const discuss = useCallback((service) => openLeadModal(...discussArgs(service)), [openLeadModal]);

  return (
    <Section
      ref={scope}
      tone="light"
      id="services"
      className={styles.ledger}
      aria-labelledby={LEDGER_TITLE_ID}
    >
      <Container>
        <Grid className={styles.grid}>
          <Col span="full" className={styles.headRow}>
            <Eyebrow index={1} aria-hidden="true" className={styles.eyebrow}>
              Services
            </Eyebrow>
            <VisuallyHidden as="h2" id={LEDGER_TITLE_ID}>
              Services
            </VisuallyHidden>
          </Col>

          {desktop && (
            <Col span="full" lg={{ start: 1, span: 3 }} className={styles.indexCol}>
              <LedgerIndex openId={openId} />
            </Col>
          )}

          <Col span="full" lg={{ start: 4, span: 9 }} className={styles.listCol}>
            <Accordion openId={openId} onToggle={handleToggle} openOnHash={false} className={styles.accordion}>
              {services.map((service) => (
                <AccordionItem
                  key={service.id}
                  id={service.id}
                  index={service.num}
                  title={<ServiceHeader service={service} />}
                  data-m="fade"
                >
                  <ServicePanel service={service} open={openId === service.id} onDiscuss={discuss} />
                </AccordionItem>
              ))}
            </Accordion>
          </Col>
        </Grid>
      </Container>
    </Section>
  );
};

export default ServiceLedger;
