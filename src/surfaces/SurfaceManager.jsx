/* ============================================
   SurfaceManager
   --------------------------------------------
   Keeps `document.documentElement.dataset.surface` in step with the router,
   in a layout effect so the attribute is correct before the incoming route
   paints. Must sit inside <BrowserRouter>.

   One surface per document (prompt 14). The public site and the admin
   load different global CSS (the admin's lives in the lazy AdminSurface
   chunk), and the two must never meet in one document. The first inline
   script in public/index.html fixes the document's surface from the URL it
   was loaded at. If a client-side navigation would take this document to
   the other surface (public ↔ admin), the router is not allowed to render
   it: SurfaceManager renders nothing in place of its children and loads
   the target URL as a new document instead. There are no links between
   the two today, so this is a guard, not a feature.

   - Wrap the routes: <SurfaceManager><Routes>…</Routes></SurfaceManager>.
     Without children it renders nothing, as before.
   - The router has already written the target URL into the current
     history entry, so the new document *replaces* that entry: Back then
     returns to the page the visitor came from, not to a blank copy of
     this document.
   - A document restored from the back / forward cache at an entry of the
     other surface reloads, for the same reason.
   ============================================ */

import { useEffect, useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getSurface, hardNavigate } from './surface';

// Same guard as ScrollManager in src/App.jsx: keeps the module importable
// from a Node test renderer.
const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** The surface this document was loaded for (set by public/index.html). */
const readDocumentSurface = (pathname) =>
  (typeof document !== 'undefined' && document.documentElement.dataset.surface) || getSurface(pathname);

const SurfaceManager = ({ children = null }) => {
  const { pathname, search, hash } = useLocation();
  const [documentSurface] = useState(() => readDocumentSurface(pathname));
  const surface = getSurface(pathname);
  const crossing = surface !== documentSurface;

  useIsomorphicLayoutEffect(() => {
    if (crossing) {
      hardNavigate(`${pathname}${search}${hash}`);
      return;
    }
    if (document.documentElement.dataset.surface !== surface) {
      document.documentElement.dataset.surface = surface;
    }
  }, [crossing, surface, pathname, search, hash]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onPageShow = (event) => {
      if (event.persisted && getSurface(window.location.pathname) !== documentSurface) {
        window.location.reload();
      }
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [documentSurface]);

  return crossing ? null : children;
};

export default SurfaceManager;
