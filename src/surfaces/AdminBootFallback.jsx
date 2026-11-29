/* ============================================
   AdminBootFallback — the admin's first instant (prompt 14)
   --------------------------------------------
   Shown by App for the moment before the AdminSurface chunk arrives, when
   neither MUI nor the legacy CSS is loaded. It is a visual replica of the
   spinner the admin showed there before the split (SectionLoader's
   `default` variant, now AdminSpinner in ./AdminSurface), built from inline
   styles and an inline SVG only, so it needs nothing that is not yet on
   the page.

   Measured on the baseline build (cc2fc52), with /admin/login's chunks
   held back so that spinner stayed on screen:
   - box: display flex, centred both ways, min-height 400 px, full width,
     background linear-gradient(180deg, #F5F5F6 0%, #FFFFFF 100%);
   - spinner root: a 40 × 40 <span role="progressbar">, colour #0B0B0C,
     running `fadeIn 0.3s ease` once — the sx `animation` replaces MUI's
     own 1.4 s rotation, so the root does NOT spin. `fadeIn` resolved to
     App.css's keyframes (opacity 0 → 1 and translateY(10px) → 0);
   - <svg viewBox="22 22 44 44">, display block, 40 × 40;
   - <circle cx="44" cy="44" r="20.5" fill="none" stroke-width="3">,
     stroke currentColor, dash 80px 200px at rest, running MUI's dash
     keyframes 1.4s ease-in-out infinite.
   Both keyframes are defined inline below under names of their own.
   Under reduced motion the critical CSS in public/index.html shortens
   every animation to one 0.01 ms run here, exactly as it did for MUI's.
   ============================================ */

import React from 'react';

const KEYFRAMES = `
@keyframes admin-boot-fade {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes admin-boot-dash {
  0% { stroke-dasharray: 1px, 200px; stroke-dashoffset: 0; }
  50% { stroke-dasharray: 100px, 200px; stroke-dashoffset: -15px; }
  100% { stroke-dasharray: 100px, 200px; stroke-dashoffset: -125px; }
}`;

export const BOOT_BOX_STYLE = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  minHeight: 400,
  width: '100%',
  background: 'linear-gradient(180deg, #F5F5F6 0%, #FFFFFF 100%)',
};

const rootStyle = {
  display: 'inline-block',
  width: 40,
  height: 40,
  color: '#0B0B0C',
  animation: 'admin-boot-fade 0.3s ease',
};

const svgStyle = { display: 'block', width: 40, height: 40 };

const circleStyle = {
  stroke: 'currentColor',
  strokeDasharray: '80px, 200px',
  strokeDashoffset: 0,
  animation: 'admin-boot-dash 1.4s ease-in-out infinite',
};

const AdminBootFallback = () => (
  <div style={BOOT_BOX_STYLE}>
    <style>{KEYFRAMES}</style>
    <span role="progressbar" style={rootStyle}>
      <svg viewBox="22 22 44 44" style={svgStyle} aria-hidden="true" focusable="false">
        <circle cx="44" cy="44" r="20.5" fill="none" strokeWidth="3" style={circleStyle} />
      </svg>
    </span>
  </div>
);

export default AdminBootFallback;
