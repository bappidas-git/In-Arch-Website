/* ============================================
   Portal — overlays rendered at the end of <body>
   --------------------------------------------
   <Portal tone="dark">
     <div role="dialog" aria-modal="true" aria-labelledby="…">…</div>
   </Portal>

   Renders its children into a <div class="ia" data-tone="…"> appended to
   document.body, so the tokens, the tone variables and the scoped base
   layer apply to overlays (the index overlay, the lead sheet, the
   lightbox). React context (router, modal, LinkProvider) flows through as
   usual.

   Timing, which the overlay hooks rely on:
   - the container is created with its class and tone already set, and the
     children render into it in the SAME commit as the Portal, so a ref to
     the dialog is filled when the parent's effects run;
   - the container is attached to <body> in a layout effect, i.e. before any
     passive effect (useFocusTrap, useScrollLock) runs, and removed on
     unmount. Tone lookups (Logo) work even before attachment, because the
     container itself carries data-tone;
   - the removal waits one microtask and is skipped if the effect has run
     again by then (1 December 2026). In development, StrictMode unmounts
     and remounts a new Portal at once, effects only. Removing the container
     there took the overlay out of the page for a moment: under `npm start`
     the lead sheet's heading, just focused by the trap of the still-mounted
     LeadModal, lost the focus to <body> and nothing put it back. A real
     unmount still removes the container, before anything is painted.

   | prop      | default | effect                              |
   |-----------|---------|-------------------------------------|
   | tone      | light   | data-tone on the container          |
   | className |         | extra classes on the container      |
   ============================================ */

import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useIsoLayoutEffect } from '../_shared/refs';

const scopeClass = (className) => ['ia', className].filter(Boolean).join(' ');

const Portal = ({ tone = 'light', className, children }) => {
  const [container] = useState(() => {
    if (typeof document === 'undefined') return null;
    const el = document.createElement('div');
    el.setAttribute('data-ia-portal', '');
    el.className = scopeClass(className);
    el.setAttribute('data-tone', tone);
    return el;
  });

  // True while the effect below is in place (see "Timing" above).
  const attached = useRef(false);

  useIsoLayoutEffect(() => {
    if (!container) return undefined;
    attached.current = true;
    // Still attached when StrictMode runs this again: appending would move
    // the container (a removal) and drop the focus inside it.
    if (container.parentNode !== document.body) document.body.appendChild(container);
    return () => {
      attached.current = false;
      // A promise, not queueMicrotask: Jest's fake timers can stub that.
      Promise.resolve().then(() => {
        if (!attached.current) container.remove();
      });
    };
  }, [container]);

  useIsoLayoutEffect(() => {
    if (!container) return;
    container.className = scopeClass(className);
    container.setAttribute('data-tone', tone);
  }, [container, tone, className]);

  if (!container) return null;
  return createPortal(children, container);
};

export default Portal;
