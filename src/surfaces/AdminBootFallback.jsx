/* ============================================
   AdminBootFallback — the admin's loading screen
   --------------------------------------------
   Shown by App while the AdminSurface chunk downloads (when neither the
   admin's CSS nor MUI is loaded), and inside the surface while the admin's
   route chunks download. It is the IN-ARCH splash of public/index.html
   (#ia-initial-loader) drawn again: forest ground, the ivory "IA" monogram
   56 px tall, a 120 px hairline filling in terracotta-300 below it.

   The splash fades out (400 ms) once React has mounted — over this screen,
   which sits exactly where the splash does, so the hand-over shows nothing
   moving: the admin boots on one continuous screen, the way the site does.

   Inline styles, an <img> the surface script has already preloaded
   (inarch-mark-on-dark-266.png) and keyframes of its own: it needs nothing
   that is not yet on the page. Under reduced motion the critical CSS in
   public/index.html turns the fill into one 0.01 ms run (it then rests at
   its end state).
   ============================================ */

import React from 'react';

export const BOOT_LABEL = 'Loading the admin';

const KEYFRAMES = `
@keyframes admin-boot-fill {
  from { transform: scaleX(0); }
  to { transform: scaleX(0.92); }
}`;

export const BOOT_BOX_STYLE = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 28,
  flex: '1 0 auto',
  minHeight: '100vh',
  width: '100%',
  background: '#161E19',
};

const markStyle = { display: 'block', width: 'auto', height: 56, aspectRatio: '266 / 190' };

const lineStyle = {
  position: 'relative',
  display: 'block',
  width: 120,
  height: 1,
  overflow: 'hidden',
  background: '#28342E',
};

const fillStyle = {
  position: 'absolute',
  inset: 0,
  display: 'block',
  background: '#DDA27F',
  transform: 'scaleX(0)',
  transformOrigin: '0 50%',
  animation: 'admin-boot-fill 2s 0.2s cubic-bezier(0.65, 0, 0.35, 1) forwards',
};

const AdminBootFallback = () => (
  <div style={BOOT_BOX_STYLE} role="progressbar" aria-label={BOOT_LABEL} aria-busy="true">
    <style>{KEYFRAMES}</style>
    <img src="/images/brand/inarch-mark-on-dark-266.png" alt="" width="266" height="190" style={markStyle} />
    <span style={lineStyle} aria-hidden="true">
      <span style={fillStyle} />
    </span>
  </div>
);

export default AdminBootFallback;
