/* ============================================
   ToolButton — an icon-only action
   --------------------------------------------
   <Tooltip title="Refresh leads">
     <ToolButton label="Refresh leads" icon="refresh" spinning={busy} onClick={…} />
   </Tooltip>

   The kit's round control (src/components/ui/IconButton) for the admin's
   own glyphs: a circle with a 1 px border, a fill that wipes up on hover
   and keyboard focus, a 0.98 press. `label` is the accessible name and is
   required. `size` 44 (default) or 36 for dense table rows (the row keeps
   44 px of height around it). `tone="danger"` fills in the error colour
   (delete). `spinning` turns the icon while a refresh runs.
   ============================================ */

import React, { forwardRef } from 'react';
import AdminIcon from './AdminIcon';
import styles from './ToolButton.module.css';

const ToolButton = forwardRef(function ToolButton(
  { label, icon, size = 44, tone = 'default', spinning = false, className, type = 'button', ...rest },
  ref
) {
  // `label` is applied after the other props: a wrapping MUI Tooltip injects
  // its (shorter) title as aria-label, and the button's own name must win.
  return (
    <button
      ref={ref}
      type={type}
      {...rest}
      aria-label={label}
      className={[styles.tool, size === 36 ? styles.small : null, tone === 'danger' ? styles.danger : null, className]
        .filter(Boolean)
        .join(' ')}
    >
      <span className={styles.fill} aria-hidden="true" />
      <AdminIcon name={icon} size={size === 36 ? 18 : 20} className={spinning ? styles.spin : styles.icon} />
    </button>
  );
});

export default ToolButton;
