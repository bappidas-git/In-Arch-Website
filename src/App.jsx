/* ============================================
   App Component
   --------------------------------------------
   The public site shares one shell, `PublicLayout` (IN-ARCH, prompt 04:
   masthead, Index Dock, index overlay, footer, page transitions), plus the
   `/admin/*` routes and a `*` catch-all.

   Public routes: / · /about (the Studio page) · /expertise · /interior-design
   (the Interior Design page) · /portfolio (the Portfolio listing) ·
   /portfolio/:slug (one case study per project, prompt 12) · /industries
   (forwards to /portfolio, owner decision D-17) · /contact · * (the 404).

   The public routes sit inside the lead modal's provider, TransitionProvider
   (the page curtain) and the kit's LinkProvider, which renders every kit
   link as the transition-aware TLink. Every lazy route has a `preload()`
   handle, which TLink calls on hover / focus / touch so the chunk is
   usually ready before the curtain has covered. Each lazy public route is
   wrapped in the shell's ErrorBoundary (outside) and a Suspense whose
   fallback is RouteFallback (inside).

   Two surfaces, one per document (prompt 14). Nothing here imports MUI,
   Emotion or the legacy global CSS: the admin routes load them through the
   lazy AdminSurface chunk, which also renders the admin's
   `div.app#app-root` wrapper. On public routes PublicLayout's root is
   `#app-root`. SurfaceManager reloads the document instead of rendering a
   route of the other surface.
   ============================================ */

import React, { Suspense, lazy, useEffect, useLayoutEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigationType, matchPath } from 'react-router-dom';

// Context Providers (public surface; the admin's live in AdminSurface)
import { ModalProvider, useModal } from './context/ModalContext';

// Shell + eager (critical-path) route
import PublicLayout from './components/layout/PublicLayout/PublicLayout';
import HomePage from './pages/Home/HomePage';
import LeadModal from './components/common/LeadModal/LeadModal';
import SEOHead from './components/common/SEO/SEOHead';
import SurfaceManager from './surfaces/SurfaceManager';
import { restoreStylesheet } from './surfaces/surface';
import lazyWithPreload from './utils/lazyWithPreload';
import AdminBootFallback from './surfaces/AdminBootFallback';
import ErrorBoundary from './components/shell/ErrorBoundary';
import RouteFallback from './components/shell/RouteFallback';
import TransitionProvider from './components/shell/transition/TransitionProvider';
import TLink from './components/shell/transition/TLink';
import { RouteMounted } from './components/shell/transition/usePageReady';
import { LinkProvider } from './components/ui/LinkProvider/LinkProvider';

// Shared #hash → scroll helper (also used by the /expertise accordion)
import { hashToId, scrollToHash } from './utils/hashScroll';

// Pages (Lazy loaded)
const StudioPage = lazyWithPreload(() => import('./pages/Studio/StudioPage'));
const ExpertisePage = lazyWithPreload(() => import('./pages/Expertise/ExpertisePage'));
const InteriorsPage = lazyWithPreload(() => import('./pages/Interiors/InteriorsPage'));
const PortfolioPage = lazyWithPreload(() => import('./pages/Portfolio/PortfolioPage'));
const ContactPage = lazyWithPreload(() => import('./pages/Contact/ContactPage'));
const NotFoundPage = lazyWithPreload(() => import('./pages/NotFound/NotFoundPage'));
// One case study per project; an unknown slug renders the 404 content itself.
const ProjectPage = lazyWithPreload(() => import('./pages/Project/ProjectPage'));

// IN-ARCH Design Lab — development only. In a production build the condition
// is a constant `false`, so webpack drops the import and emits no Lab chunk.
const LabPage =
  process.env.NODE_ENV === 'development' ? lazyWithPreload(() => import('./lab/LabPage')) : null;

// Admin — lazy, so nothing under /admin ships in the public bundle
// (Prompt 12). The auth provider is pulled in through this same boundary
// by `AdminGate` below rather than imported at module scope.
//
// AdminSurface (prompt 14) carries the legacy global CSS, the MUI theme
// and CssBaseline, ThemeContext and the admin's `div.app#app-root`. Its
// module is kept once it has loaded, so AdminSpinner — its MUI spinner —
// can be rendered from here: it only ever renders inside <AdminSurface>,
// i.e. after that module has resolved.
//
// Its stylesheet carries global.css's `@import` of Google Fonts. If that
// import fails (fonts blocked), the browser reports the whole stylesheet as
// failed and webpack drops it, although its own rules loaded — the admin
// would render nothing. `restoreStylesheet` puts it back and the import is
// retried once (see src/surfaces/surface.js). Any other failure is thrown.
let adminSurfaceModule = null;
const importAdminSurface = () => import('./surfaces/AdminSurface');
const AdminSurface = lazy(() =>
  importAdminSurface()
    .catch((error) => {
      if (!error || error.code !== 'CSS_CHUNK_LOAD_FAILED' || !error.request) throw error;
      return restoreStylesheet(error.request).then(importAdminSurface, () => {
        throw error;
      });
    })
    .then((module) => {
      adminSurfaceModule = module;
      return module;
    })
);
const AdminSpinner = () => {
  const { AdminSpinner: Spinner } = adminSurfaceModule;
  return <Spinner />;
};

const AdminLayout = lazyWithPreload(() => import('./admin/components/AdminLayout'));
const AdminLoginRoute = lazyWithPreload(() => import('./admin/components/AdminLoginRoute'));
const AdminProtectedShell = lazyWithPreload(() =>
  import('./admin/components/AdminProtectedShell')
);

// Public path → its chunk's preload(), for TLink's warm-up. Home is eager.
// Keep in step with the <Route> table below.
const ROUTE_PRELOADS = [
  { path: '/about', preload: StudioPage.preload },
  { path: '/expertise', preload: ExpertisePage.preload },
  { path: '/interior-design', preload: InteriorsPage.preload },
  { path: '/portfolio', preload: PortfolioPage.preload },
  { path: '/portfolio/:slug', preload: ProjectPage.preload },
  // /industries only forwards to /portfolio: warm the page it lands on.
  { path: '/industries', preload: PortfolioPage.preload },
  { path: '/contact', preload: ContactPage.preload },
];

/** Preload the chunk for a public pathname; unknown paths get the 404's. */
const preloadRoute = (pathname) => {
  if (pathname === '/') return undefined;
  const hit = ROUTE_PRELOADS.find((route) => matchPath(route.path, pathname));
  return (hit ? hit.preload : NotFoundPage.preload)();
};

// Wraps a lazy route element in the shared ErrorBoundary + Suspense pattern
// (src/components/shell/: the IN-ARCH error and loading states, prompt 14).
// RouteFallback holds a whole viewport while the chunk loads (prompt 12: a
// shorter placeholder let the footer show on a tall screen, and the page
// arriving then pushed it away). `RouteMounted` sits inside the boundary,
// so it only commits once the route's chunk has resolved — the page
// transition's "this route is on screen" signal for pages that do not call
// usePageReady().
const lazyRoute = (element) => (
  <ErrorBoundary onRetry={element.type && element.type.retry}>
    <Suspense fallback={<RouteFallback />}>
      {element}
      <RouteMounted />
    </Suspense>
  </ErrorBoundary>
);

// The eager Home route gets the same signal.
const eagerRoute = (element) => (
  <>
    {element}
    <RouteMounted />
  </>
);

/**
 * `/industries` — the old sector page — forwards to the portfolio
 * (owner decision D-17), for a direct load, an old bookmark and an in-app
 * link alike. `replace`, so the back button does not bounce through it;
 * the query and fragment travel with it, so a campaign link's utm_* values
 * still reach a lead sent from the page it lands on.
 */
const ForwardToPortfolio = () => {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: '/portfolio', search, hash }} replace />;
};

// ===========================================
// Scroll Manager
// Route changes jump to the top; a hash instead scrolls to its target,
// polling until the element exists (pages/sections may be lazy).
// ===========================================

/**
 * Jump to the top with no animation.
 *
 * `html { scroll-behavior: smooth }` (src/styles/global.css) applies to
 * programmatic scrolls too, so a plain `scrollTo(0, 0)` animates the reset —
 * gliding the visitor down through the whole outgoing page instead of
 * placing them at the top of the new one. GSAP neutralises that with an
 * inline `scroll-behavior: auto`, but only once ScrollTrigger has built its
 * first scroller, which has not happened on the first navigation of a
 * session. `behavior: 'instant'` is the explicit opt-out; engines that
 * predate the enum reject the dictionary, so fall back to the positional
 * form there.
 */
const jumpToTop = () => {
  if (typeof window === 'undefined') return;
  try {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  } catch (err) {
    window.scrollTo(0, 0);
  }
};

// `useLayoutEffect` is the whole point of the reset below, but React warns
// when it runs without a DOM. The app is client-only (CRA), so this guard is
// purely so the module stays importable from a Node test renderer.
const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// How long to keep holding the incoming route at the top (ms). Long enough
// to cover a lazy chunk mounting plus its fonts and images laying out; short
// enough that it is over before anyone reaches for the scrollbar.
const SETTLE_MS = 1000;

// Events that mean the *visitor* wants to move. A programmatic scroll — ours,
// the browser re-clamping the offset when the document shrinks, or a stale
// offset being written back — fires `scroll` but none of these, so they are
// what tells the settle pass below to stop re-asserting the top and get out
// of the way.
//
// `scroll` is deliberately NOT in this set. It is the one event every
// programmatic scroll fires too, so treating it as intent would hand control
// straight back to whatever the pass exists to guard against.
const USER_SCROLL_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'];

/**
 * Hold the document at the top until the incoming route has settled.
 *
 * Two different things move the scroll off the top in the moments after a
 * navigation, and neither of them is the visitor:
 *
 * 1. **The browser re-clamping.** A route commits before its lazy chunk's
 *    images and fonts have laid out, and `<Suspense>` can commit a shorter
 *    fallback in a separate commit first — so the document height keeps
 *    changing for several frames afterwards. Every change re-clamps the
 *    offset, and on a short route the clamp lands in the footer.
 * 2. **A stale offset being written back.** The enquiry modal's scroll lock
 *    restores the offset it captured when it opened, and GSAP's
 *    ScrollTrigger re-applies the position it recorded around a `refresh()`.
 *    Both are one-shot writes of a number measured on a *different* page,
 *    and neither changes the document height, so watching the box alone
 *    cannot catch them.
 *
 * So watch both: the document box (via ResizeObserver) *and* the scroll
 * position itself. Anything that moves us off the top without the visitor
 * asking is undone. Guarding the position rather than each known culprit is
 * the point — it holds for the next one too.
 *
 * @returns {Function} cancel — stops the pass; use as effect cleanup.
 */
const pinToTopUntilSettled = () => {
  if (typeof window === 'undefined') return () => {};

  let observer = null;
  let timer = 0;
  let stopped = false;

  // Undoing our own scroll is a no-op, so the `scroll` this fires simply
  // re-enters once and finds nothing to do — it cannot loop.
  const reassert = () => {
    if (!stopped && window.scrollY !== 0) jumpToTop();
  };

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (observer) observer.disconnect();
    window.clearTimeout(timer);
    window.removeEventListener('scroll', reassert);
    USER_SCROLL_EVENTS.forEach((type) =>
      window.removeEventListener(type, stop)
    );
  };

  if (typeof ResizeObserver === 'function') {
    // `documentElement` is height:auto, so its box tracks the document — this
    // fires on exactly the height changes that trigger a re-clamp. It also
    // covers a scroll lock lifting: `position: fixed` on the body collapses
    // the document to zero height, so releasing it is a height change too.
    observer = new ResizeObserver(reassert);
    observer.observe(document.documentElement);
  }

  window.addEventListener('scroll', reassert, { passive: true });

  timer = window.setTimeout(stop, SETTLE_MS);
  USER_SCROLL_EVENTS.forEach((type) =>
    window.addEventListener(type, stop, { passive: true })
  );

  return stop;
};

const ScrollManager = () => {
  const location = useLocation();
  const navigationType = useNavigationType();

  // Keyed on `location.key` — the identity of the history entry — rather
  // than the pathname. Every navigation mints a new key, including one to
  // the route already on screen, so the footer's / mobile menu's / header's
  // "Contact" link still resets the scroll when the visitor is already on
  // /contact. Keyed on the pathname, that click changed neither dependency,
  // so the effect never re-ran and left them parked exactly where they had
  // clicked from: inside the footer.
  //
  // A LAYOUT effect, not a passive one. Passive effects flush after the
  // browser has painted, so the incoming route always got at least one
  // painted frame at the *outgoing* scroll offset. React clamps nothing —
  // the browser does: when the new page is shorter than that offset, the
  // offset is clamped to the new maximum, and on the shortest route on the
  // site that maximum IS the footer. Arriving on /contact from anywhere
  // scrolled past ~1900px therefore painted the footer first. On a fast
  // desktop that is one subliminal frame; on a phone, where React yields for
  // hundreds of milliseconds while the route chunk mounts, it is the page
  // visibly "opening in the footer" before snapping to the top. Running it
  // in the commit phase means the clamped position is never painted at all.
  //
  // This also covers the first paint of the session (`location.key` is set on
  // mount too), which is why App no longer duplicates the reset.
  //
  // One exception: a navigation that only changes the page's own state in
  // the URL — the portfolio filter, which navigates with `{ replace: true,
  // state: { preserveScroll: true } }` — keeps the scroll position. Only
  // for that navigation itself: a back / forward (POP) onto such an entry
  // is a page change like any other and still starts at the top.
  useIsomorphicLayoutEffect(() => {
    if (location.hash) return undefined;
    if (location.state && location.state.preserveScroll && navigationType !== 'POP') return undefined;
    jumpToTop();
    return pinToTopUntilSettled();
  }, [location.key, location.hash]);

  // A hash scrolls to its target instead — polling while lazy
  // pages/sections mount, and cancelling any pending retry on unmount.
  useEffect(
    () => scrollToHash(hashToId(location.hash)),
    [location.key, location.hash]
  );

  return null;
};

// ===========================================
// Lead Modal Wrapper
// ===========================================
const LeadModalWrapper = () => {
  const { isModalOpen, modalConfig, closeLeadModal } = useModal();

  return (
    <LeadModal
      isOpen={isModalOpen}
      onClose={closeLeadModal}
      source={modalConfig.source}
      serviceInterest={modalConfig.service_interest}
      context={modalConfig.context}
    />
  );
};

// The public shell: the lead modal's provider and the modal itself, page
// transitions, and every kit link rendered as TLink. Public-only since
// prompt 14 — the admin never mounts any of it. The modal stays outside the
// transition and link providers, where it sat before.
const publicShell = (
  <ModalProvider>
    <TransitionProvider preload={preloadRoute}>
      <LinkProvider component={TLink}>
        <PublicLayout />
      </LinkProvider>
    </TransitionProvider>

    {/* Enquiry modal — available on every public route */}
    <LeadModalWrapper />
  </ModalProvider>
);

// The admin surface: its own boot fallback until the AdminSurface chunk has
// arrived, then MUI's spinner while the admin's route chunks load.
const adminRoute = (element) => (
  <Suspense fallback={<AdminBootFallback />}>
    <AdminSurface>
      <Suspense fallback={<AdminSpinner />}>{element}</Suspense>
    </AdminSurface>
  </Suspense>
);

// ===========================================
// Main App Component
// ===========================================
const App = () => {
  // Hide initial loader after mount
  useEffect(() => {
    const initialLoader = document.getElementById('initial-loader');
    if (initialLoader) {
      initialLoader.classList.add('hidden');
      setTimeout(() => {
        initialLoader.style.display = 'none';
      }, 400); // matches the CSS transition duration
    }

    // The IN-ARCH splash (public surface), the same way.
    const iaLoader = document.getElementById('ia-initial-loader');
    if (iaLoader) {
      iaLoader.classList.add('hidden');
      setTimeout(() => {
        iaLoader.style.display = 'none';
      }, 400);
    }
  }, []);

  // Scroll restoration is manual — ScrollManager owns route scrolling, first
  // paint included. The mode itself is claimed in public/index.html and
  // re-asserted by src/motion/gsapSetup.js; setting it from here would be
  // both too late to beat the browser's restore and immediately reverted by
  // the next ScrollTrigger.refresh(). The first-paint reset that used to live
  // here is gone: ScrollManager's layout effect runs on mount as well, and
  // runs before paint rather than after it.

  return (
    <BrowserRouter>
      {/* SEO Head — manages meta tags and schemas per route */}
      <SEOHead />

      {/* Route-change scrolling (top, or to a #hash target) */}
      <ScrollManager />

      {/* Keeps <html data-surface="public | admin"> in step with the route,
          and reloads the document rather than render the other surface */}
      <SurfaceManager>
        <Routes>
          {/* Public site — one shared IN-ARCH shell */}
          <Route element={publicShell}>
            <Route path="/" element={eagerRoute(<HomePage />)} />
            <Route path="/about" element={lazyRoute(<StudioPage />)} />
            <Route
              path="/expertise"
              element={lazyRoute(<ExpertisePage />)}
            />
            <Route
              path="/interior-design"
              element={lazyRoute(<InteriorsPage />)}
            />
            <Route path="/portfolio" element={lazyRoute(<PortfolioPage />)} />
            <Route
              path="/portfolio/:slug"
              element={lazyRoute(<ProjectPage />)}
            />
            <Route path="/industries" element={<ForwardToPortfolio />} />
            <Route path="/contact" element={lazyRoute(<ContactPage />)} />
            {LabPage && <Route path="/__lab" element={lazyRoute(<LabPage />)} />}
            <Route path="*" element={lazyRoute(<NotFoundPage />)} />
          </Route>

          {/* Admin Routes — inside the lazy AdminSurface, then each behind
              its own Suspense boundary so the admin chunk (auth context,
              MUI tables, Iconify) is only fetched once someone actually
              navigates to /admin. */}
          <Route
            path="/admin/login"
            element={adminRoute(<AdminLoginRoute />)}
          />
          <Route
            path="/admin/*"
            element={adminRoute(
              <AdminProtectedShell>
                <AdminLayout />
              </AdminProtectedShell>
            )}
          />
        </Routes>
      </SurfaceManager>
    </BrowserRouter>
  );
};

export default App;
