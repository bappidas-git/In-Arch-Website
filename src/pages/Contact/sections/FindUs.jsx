/* ============================================
   Contact / 04 — find us (#find-us), how Contact ends
   --------------------------------------------
   Left: the label "Find us" (the section's h2), the address as it stands
   (owner decision D-04 — nothing more until the building and PIN code are
   supplied), "From 10:00 AM" (D-14) and "Get directions", a plain link to
   the name-based Google Maps search (D-16) in a new tab.

   Right: the map facade. At rest it is a dark panel — 4:3 on phones, 16:9
   from 768 — holding only the label "Map" and "Show map": no map, no
   drawing of streets, and no request to any third party. Pressing "Show
   map" swaps the panel's content for Google's embedded map (`studio.map.
   embedUrl` once the owner supplies one, else the name-based query) and
   moves focus to it. The panel keeps its size, so nothing shifts, and the
   "Open in Google Maps" link below it is there before and after.

   The bottom padding clears the floating dock; only the footer follows.
   ============================================ */

import React, { useEffect, useRef, useState } from 'react';
import { studio, studioAddressLines, studioHoursLabel, studioMapsHref } from '../../../data/siteConfig';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Button from '../../../components/ui/Button/Button';
import TextLink from '../../../components/ui/TextLink/TextLink';
import VisuallyHidden from '../../../components/ui/VisuallyHidden/VisuallyHidden';
import cx from '../../../components/ui/_shared/cx';
import { useMotionScope } from '../../../motion';

import styles from './FindUs.module.css';

export const FIND_US_ID = 'find-us';
export const FIND_US_TITLE_ID = 'contact-find-us-title';

/**
 * The address in two phrases that each stay whole where they fit — the
 * street, then the rest: ["Boring Road", "Patna, Bihar, India"] — so a
 * narrow column breaks after the street, never inside "Boring Road".
 */
export const addressParts = () => {
  const [street, ...rest] = studioAddressLines;
  return rest.length ? [street, rest.join(', ')] : [street];
};

/** The iframe's title, from `studio`: "Map showing IN-ARCH on Boring Road, Patna". */
export const mapTitle = () => `Map showing ${studio.name} on ${studio.address.line1}, ${studio.address.city}`;

/**
 * The embed's address: the owner's own embed link when supplied (D-16),
 * otherwise Google's embed of the name-based query, at street zoom.
 */
export const mapEmbedSrc = (map = studio.map) =>
  map.embedUrl || `https://www.google.com/maps?q=${encodeURIComponent(map.query)}&z=16&output=embed`;

const NEW_TAB = <VisuallyHidden> (opens in a new tab)</VisuallyHidden>;

export const MapFacade = () => {
  const [shown, setShown] = useState(false);
  const frameRef = useRef(null);

  // "Show map" unmounts with the facade: focus follows to the map itself.
  useEffect(() => {
    if (shown && frameRef.current) frameRef.current.focus();
  }, [shown]);

  return (
    <div className={styles.map} data-map={shown ? 'shown' : 'facade'}>
      {shown ? (
        <iframe
          ref={frameRef}
          className={styles.frame}
          title={mapTitle()}
          src={mapEmbedSrc()}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      ) : (
        <div className={styles.facade}>
          <p className={cx('ia-t-label', styles.mapLabel)}>Map</p>
          <Button variant="secondary" size="md" icon="pin" onClick={() => setShown(true)}>
            Show map
          </Button>
        </div>
      )}
    </div>
  );
};

const FindUs = () => {
  const scope = useMotionScope();

  return (
    <Section
      ref={scope}
      tone="dark"
      id={FIND_US_ID}
      className={styles.findUs}
      aria-labelledby={FIND_US_TITLE_ID}
      data-track-source="contact-find-us"
    >
      <Container>
        <Grid className={styles.grid}>
          <Col span="full" lg={{ start: 1, span: 5 }} className={styles.info}>
            <h2 id={FIND_US_TITLE_ID} className={cx('ia-t-label', styles.label)} data-m="rise">
              Find us
            </h2>
            <address className={cx('ia-t-display-md', styles.address)} data-m="rise">
              {addressParts().map((part, i, all) => (
                <React.Fragment key={part}>
                  <span className={styles.part}>{i < all.length - 1 ? `${part},` : part}</span>
                  {i < all.length - 1 ? ' ' : null}
                </React.Fragment>
              ))}
            </address>
            {studioHoursLabel && (
              <p className={cx('ia-t-body', styles.hours)} data-m="rise">
                {studioHoursLabel}
              </p>
            )}
            <div className={styles.action} data-m="rise">
              <Button variant="secondary" href={studioMapsHref} target="_blank" rel="noopener" icon="arrow-up-right">
                Get directions
                {NEW_TAB}
              </Button>
            </div>
          </Col>

          <Col span="full" lg={{ start: 7, span: 6 }} className={styles.mapCol} data-m="rise">
            <MapFacade />
            <div className={styles.open}>
              <TextLink href={studioMapsHref} target="_blank" rel="noopener" arrow="external">
                Open in Google Maps
                {NEW_TAB}
              </TextLink>
            </div>
          </Col>
        </Grid>
      </Container>
    </Section>
  );
};

export default FindUs;
