/* ============================================
   Contact / 02 — the enquiry (#enquiry)
   --------------------------------------------
   The page's one job: the full lead form, on a paper panel, with calling
   and WhatsApp one tap away and the studio's details beside it.

   - Phones: quick contact (two buttons side by side) → the form panel →
     the studio's details → the photograph.
   - Tablets: the same order; the details and the photograph side by side.
   - Desktop (≥ 1024): the form panel in columns 1–7 (never wider than
     760 px) and a sticky side column in 9–12 holding, in order: quick
     contact (stacked), the studio's details, the photograph.

   Quick contact therefore appears twice in the markup — the phone row
   above the form and the desktop stack in the side column — and CSS shows
   exactly one (`display: none` on the other, so it is never announced
   twice). Keeping each in its own place keeps the reading and focus order
   identical to what is seen at every width.

   The form is the one `UnifiedLeadForm` (prompt 05), unchanged in its
   behaviour: `source="contact-page"`, `formId="contact-page"` (the ids
   lead-flow.js drives), the context label "Contact page", and `primaryCta`
   so its "Send enquiry" carries data-primary-cta — the page's primary
   action; the dock steps down while it is in view. The dock's "Write to
   us" scrolls to this section's id and focuses the first field.

   The side column rests 120 px from the top. When it is taller than the
   room above the dock (a 1440 × 900 laptop, for instance), it scrolls with
   the page until its foot is in view and then stays, so nothing in it is
   ever held under the dock: its height is measured (ResizeObserver) into
   --side-h, and the sticky offset is min(120 px, 100svh − height − dock
   clearance). It releases at the end of the band, before the next section.

   The details are a FactList, so an empty value (email, PIN code, opening
   days) renders nothing. Under them, one line says who leads the projects
   and that he is a registered architect (studioContent.principalAttribution;
   prompt 19 moved the principal here from the facts so his name is not
   said twice), and — only once the owner supplies the profile (D-12) —
   "Read our reviews on Google", with no rating. The photograph is the
   page's only one — small, lazy, never competing with the form.
   ============================================ */

import React, { useEffect, useRef } from 'react';
import { studio, studioAddressLines, studioHoursLabel, studioReviewsHref } from '../../../data/siteConfig';
import { principalAttribution } from '../../../data/studioContent';
import UnifiedLeadForm from '../../../components/common/UnifiedLeadForm/UnifiedLeadForm';
import Section from '../../../components/ui/Section/Section';
import Container from '../../../components/ui/Container/Container';
import Grid, { Col } from '../../../components/ui/Grid/Grid';
import Heading from '../../../components/ui/Heading/Heading';
import FactList from '../../../components/ui/FactList/FactList';
import Frame from '../../../components/ui/Frame/Frame';
import Picture from '../../../components/ui/Picture/Picture';
import VisuallyHidden from '../../../components/ui/VisuallyHidden/VisuallyHidden';
import TextLink from '../../../components/ui/TextLink/TextLink';
import cx from '../../../components/ui/_shared/cx';
import { useMotionScope, HERO, STAGGER, delayAttr } from '../../../motion';
import QuickContact from './QuickContact';
import styles from './EnquirySection.module.css';

// The first screen's own rises follow the header's lede (HERO.after) by one
// step; the hook staggers them in reading order (prompt 16).
const WAVE = delayAttr(HERO.after + STAGGER.items);

export const ENQUIRY_ID = 'enquiry';
export const ENQUIRY_TITLE_ID = 'contact-enquiry-title';
export const DETAILS_TITLE_ID = 'contact-details-title';
export const FORM_SOURCE = 'contact-page';
export const FORM_ID = 'contact-page';
export const FORM_CONTEXT = Object.freeze({ label: 'Contact page' });
export const NOOK_SIZES = '240px';
/** The panel's one line of guidance: what is required, and that the rest is optional. */
export const PANEL_HINT = 'Your name, phone and what you need are enough to start; the rest helps us prepare.';

/** One line for the address: "Boring Road, Patna, Bihar, India" (a PIN code joins it once supplied). */
export const addressLine = () => studioAddressLines.join(', ');

/** "Phone and WhatsApp" only when both are the same number. */
export const phoneLabel = () =>
  studio.whatsapp && studio.phone.replace(/^\+/, '') === studio.whatsapp ? 'Phone and WhatsApp' : 'Phone';

/**
 * The studio's details, in the order the side column shows them. Empty
 * values (no email yet, no opening days) are dropped by FactList. The
 * number and the address are plain text here: the call, WhatsApp and email
 * links are the quick-contact buttons right above (desktop) and the form's
 * own "Prefer to talk?" row right before (phones).
 */
export const studioFacts = () => [
  { label: 'Studio', value: studio.fullName },
  { label: 'Address', value: addressLine() },
  { label: 'Hours', value: studioHoursLabel },
  { label: phoneLabel(), value: studio.phoneDisplay },
  { label: 'Email', value: studio.email },
];

/** Writes the element's height into a custom property on itself. */
const useHeightVar = (ref, name) => {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver !== 'function') return undefined;
    const write = () => el.style.setProperty(name, `${Math.ceil(el.getBoundingClientRect().height)}px`);
    const observer = new ResizeObserver(write);
    observer.observe(el);
    write();
    return () => observer.disconnect();
  }, [ref, name]);
};

const EnquirySection = () => {
  const scope = useMotionScope();
  const sideRef = useRef(null);
  useHeightVar(sideRef, '--side-h');

  return (
    <Section
      ref={scope}
      tone="light"
      rhythm="none"
      id={ENQUIRY_ID}
      className={styles.enquiry}
      aria-labelledby={ENQUIRY_TITLE_ID}
    >
      <Container>
        <Grid className={styles.layout}>
          <Col span="full" className={styles.quickPhone}>
            <QuickContact layout="row" data-m="rise" data-m-now="" data-m-delay={WAVE} />
          </Col>

          <Col span="full" lg={{ start: 1, span: 7 }} className={styles.main}>
            <div className={styles.panel} data-tone="paper" data-m="rise" data-m-now="" data-m-delay={WAVE}>
              <div className={styles.panelHead}>
                <Heading as="h2" size="sm" id={ENQUIRY_TITLE_ID}>
                  Tell us about your project
                </Heading>
                <p className={cx('ia-t-small', styles.panelSub)}>{PANEL_HINT}</p>
              </div>
              <UnifiedLeadForm
                variant="full"
                source={FORM_SOURCE}
                formId={FORM_ID}
                context={FORM_CONTEXT}
                primaryCta
              />
            </div>
          </Col>

          <Col ref={sideRef} span="full" lg={{ start: 9, span: 4 }} className={styles.sideCol}>
            <div className={styles.side}>
              <QuickContact layout="stack" className={styles.quickDesk} data-m="rise" data-m-now="" data-m-delay={WAVE} />
              <div className={styles.details} data-m="rise">
                <VisuallyHidden as="h3" id={DETAILS_TITLE_ID}>
                  The studio
                </VisuallyHidden>
                <FactList items={studioFacts()} />
                <p className={cx('ia-t-small', styles.attribution)}>{principalAttribution}</p>
                {studioReviewsHref && (
                  <p className={cx('ia-t-small', styles.reviews)} data-track-source="contact-reviews">
                    <TextLink href={studioReviewsHref} target="_blank" arrow="external">
                      Read our reviews on Google
                      <VisuallyHidden> (opens in a new tab)</VisuallyHidden>
                    </TextLink>
                  </p>
                )}
              </div>
              <Frame ratio="4/5" className={styles.nook} data-m="rise">
                <Picture image="contact-nook" sizes={NOOK_SIZES} />
              </Frame>
            </div>
          </Col>
        </Grid>
      </Container>
    </Section>
  );
};

export default EnquirySection;
