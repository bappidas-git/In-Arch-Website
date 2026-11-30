/* ============================================
   StatusTag — a lead's status, never in colour alone
   --------------------------------------------
   <StatusTag status="consultation_booked" />            → ■ Proposal Sent
   <StatusTag status="new" variant="plain" />            (no box: inside selects)

   The status's mark colour (src/admin/utils/leadStatus.js) is a small
   square swatch; the label beside it stays in the ink colour, so the state
   reads by its word first and its colour second (dataviz: text never wears
   the data colour). The swatch is decorative.

   | variant | look                                              |
   |---------|---------------------------------------------------|
   | boxed   | a 2 px-radius box with a hairline (tables, cards) |
   | plain   | swatch + label only (select values, menu items)   |
   ============================================ */

import React from 'react';
import { getStatusConfig } from '../utils/leadStatus';
import styles from './StatusTag.module.css';

const StatusTag = ({ status, variant = 'boxed', className }) => {
  const config = getStatusConfig(status);
  return (
    <span
      className={[styles.tag, variant === 'plain' ? styles.plain : styles.boxed, className].filter(Boolean).join(' ')}
      data-status={config.value}
    >
      <span className={styles.swatch} style={{ background: config.color }} aria-hidden="true" />
      <span className={styles.label}>{config.label}</span>
    </span>
  );
};

export default StatusTag;
