/* ============================================
   Contact / Quick contact — for people who would rather talk
   --------------------------------------------
   <QuickContact layout="row" />    phones and tablets: side by side
   <QuickContact layout="stack" />  the desktop side column: stacked

   Two actions, a third only when an email address exists:
     Call +91 72928 31128   tel: (studioTelHref)
     WhatsApp               wa.me with the site's one greeting, new tab
     Email                  mailto: — only when `studio.email` is set (D-03)
   Each is a secondary `md` Button with its own glyph in place of the
   arrow; the page's one primary action is the form's "Send enquiry".

   Labels never wrap. On phones the two buttons share the row equally
   (about 152 px each at 360), which is too narrow for the number, so
   there the button shows "Call" and the number stays in its accessible
   name ("Call +91 72928 31128") — visually hidden, never removed. From
   768 px the number is shown.

   Every value comes from `studio` (src/data/siteConfig.js); the greeting is
   the dock's `WHATSAPP_GREETING`, so there is one greeting site-wide.
   ============================================ */

import React, { forwardRef } from 'react';
import { studio, studioMailHref, studioTelHref, studioWhatsAppHref } from '../../../data/siteConfig';
import { WHATSAPP_GREETING } from '../../../components/shell/Dock/Dock';
import Button from '../../../components/ui/Button/Button';
import VisuallyHidden from '../../../components/ui/VisuallyHidden/VisuallyHidden';
import cx from '../../../components/ui/_shared/cx';
import styles from './QuickContact.module.css';

/** The WhatsApp link with the site's greeting, or null without a number. */
export const whatsappHref = () => (studio.whatsapp ? studioWhatsAppHref(WHATSAPP_GREETING) : null);

const QuickContact = forwardRef(function QuickContact({ layout = 'row', className, ...rest }, ref) {
  const chat = whatsappHref();
  return (
    <div
      ref={ref}
      role="group"
      aria-label="Talk to the studio"
      data-track-source="contact-quick"
      className={cx(styles.quick, layout === 'stack' ? styles.stack : styles.row, className)}
      {...rest}
    >
      {studio.phone && (
        <Button variant="secondary" size="md" fullWidth href={studioTelHref} icon="phone" className={styles.action}>
          Call<span className={styles.number}> {studio.phoneDisplay}</span>
        </Button>
      )}
      {chat && (
        <Button variant="secondary" size="md" fullWidth href={chat} target="_blank" icon="chat" className={styles.action}>
          WhatsApp
          <VisuallyHidden> (opens in a new tab)</VisuallyHidden>
        </Button>
      )}
      {studioMailHref && (
        <Button variant="secondary" size="md" fullWidth href={studioMailHref} icon="mail" className={cx(styles.action, styles.mail)}>
          Email
        </Button>
      )}
    </div>
  );
});

export default QuickContact;
