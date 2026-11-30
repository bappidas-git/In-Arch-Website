/* ============================================
   AdminLoader — loading inside an admin screen
   --------------------------------------------
   Shown while a page's chunk downloads under the top bar. A 120 px
   hairline on which a short terracotta stroke travels, and a visually
   hidden "Loading" — no spinner, nothing that shouts. Under reduced motion
   the stroke rests in the middle.
   ============================================ */

import React from 'react';
import styles from './AdminLoader.module.css';

const AdminLoader = ({ label = 'Loading', className }) => (
  <div className={[styles.loader, className].filter(Boolean).join(' ')} role="status" aria-live="polite">
    <span className={styles.line} aria-hidden="true">
      <span className={styles.stroke} />
    </span>
    <span className="ia-visually-hidden">{label}</span>
  </div>
);

export default AdminLoader;
