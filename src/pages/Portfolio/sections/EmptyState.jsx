/* ============================================
   Portfolio / 05 — the empty state
   --------------------------------------------
   Shown when the filter in the URL yields nothing: a real category that
   has no project yet (`?category=landscape-outdoor-spaces`) or a value
   that names no category (`?category=nonsense`). The `nothing-here`
   illustration at 160 px, one sentence, and a Chip "Show all work" that
   clears the parameter (the page then moves focus to the "All" chip, so
   it is not lost with this block). The live region in the filter bar
   announces it; the invitation tile is not shown beside it.
   ============================================ */

import React from 'react';
import Chip from '../../../components/ui/Chip/Chip';
import Illustration from '../../../components/ui/Illustration/Illustration';
import styles from './EmptyState.module.css';

export const EMPTY_TEXT = 'Nothing to show in this category yet.';

const EmptyState = ({ onShowAll }) => (
  <div className={styles.empty}>
    <Illustration name="nothing-here" size={160} title="Two blank clipboards" className={styles.art} />
    <p className={`ia-t-display-sm ${styles.text}`}>{EMPTY_TEXT}</p>
    <Chip onClick={onShowAll}>Show all work</Chip>
  </div>
);

export default EmptyState;
