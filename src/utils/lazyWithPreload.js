/* ============================================
   lazyWithPreload — the route table's lazy components (src/App.jsx)
   --------------------------------------------
   Moved out of App.jsx in prompt 14, when it gained `retry()`.
   ============================================ */

import React, { lazy } from 'react';

/**
 * `React.lazy` with a `preload()` handle. The import runs once: preloading
 * and rendering share the same promise, so a warmed chunk is never fetched
 * twice.
 *
 * `retry()` (prompt 14): React.lazy remembers a rejected import for good, so
 * a route whose chunk failed to load (a dropped connection) could never
 * render again without a reload. After a failure, `retry()` swaps in a fresh
 * lazy component, and the next render imports the chunk afresh. The error
 * state's "Try again" calls it (`lazyRoute` passes it as `onRetry`); it does
 * nothing when the import did not fail (a page that threw while rendering).
 */
const lazyWithPreload = (factory) => {
  let pending = null;
  let failed = false;
  const load = () => {
    if (!pending) {
      pending = factory().catch((error) => {
        pending = null; // a failed chunk may be retried (ErrorBoundary)
        failed = true;
        throw error;
      });
    }
    return pending;
  };
  let Lazy = lazy(load);
  const Component = (props) => <Lazy {...props} />;
  Component.preload = load;
  Component.retry = () => {
    if (!failed) return;
    failed = false;
    Lazy = lazy(load);
  };
  return Component;
};

export default lazyWithPreload;
