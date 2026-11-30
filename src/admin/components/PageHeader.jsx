/* ============================================
   PageHeader — how every admin screen opens
   --------------------------------------------
   <PageHeader
     eyebrow="Leads"
     title={<>Enquiry <em className="ia-accent">Leads</em></>}
     lede="View and manage every enquiry from your website in one place."
     actions={<…buttons…/>}
     actionsClassName={styles.headerActions}
   />

   The public pages' opening, at admin scale: the kit's Eyebrow (label +
   hairline), one Fraunces h1 (display-md) with at most one italic
   terracotta phrase, a lede in ink-2, and the screen's actions on the right
   (below the title on phones). `before` renders above the eyebrow (the
   lead page's "Back to leads"); `aside` sits under the actions (the lead's
   status control).
   ============================================ */

import React from 'react';
import Eyebrow from '../../components/ui/Eyebrow/Eyebrow';
import styles from './PageHeader.module.css';

const PageHeader = ({ eyebrow, title, lede, actions, actionsClassName, before, className, titleClassName }) => (
  <header className={[styles.header, className].filter(Boolean).join(' ')}>
    {before && <div className={styles.before}>{before}</div>}
    <div className={styles.row}>
      <div className={styles.text}>
        {eyebrow && <Eyebrow className={styles.eyebrow}>{eyebrow}</Eyebrow>}
        <h1 className={['ia-t-display-md', styles.title, titleClassName].filter(Boolean).join(' ')}>{title}</h1>
        {lede && <p className={styles.lede}>{lede}</p>}
      </div>
      {actions && <div className={[styles.actions, actionsClassName].filter(Boolean).join(' ')}>{actions}</div>}
    </div>
  </header>
);

export default PageHeader;
