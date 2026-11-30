/* ============================================
   Surfaces
   --------------------------------------------
   The site has two surfaces that share one HTML document: the public site
   and the admin (`/admin`, `/admin/*`). The current surface is written to
   `<html data-surface="public | admin">` — first by the inline script in
   public/index.html (before any CSS applies), then kept in sync on
   client-side navigation by SurfaceManager. Document-level public styles
   (prompt 04 onwards) are scoped under html[data-surface="public"] so they
   can never reach the admin.

   Keep this test identical to the regular expression in public/index.html:
   /^\/admin(\/|$)/
   ============================================ */

export const SURFACES = Object.freeze({ PUBLIC: 'public', ADMIN: 'admin' });

/**
 * @param {string} pathname e.g. `location.pathname`
 * @returns {'admin' | 'public'}
 */
export const getSurface = (pathname = '') =>
  pathname === '/admin' || pathname.startsWith('/admin/')
    ? SURFACES.ADMIN
    : SURFACES.PUBLIC;

/**
 * Load `url` as a new document, replacing the current history entry.
 * SurfaceManager uses it when a client-side navigation would cross from
 * one surface to the other (one surface per document, prompt 14). Its own
 * export, so tests can replace it.
 *
 * @param {string} url a same-origin path with its search and hash
 */
export const hardNavigate = (url) => {
  if (typeof window !== 'undefined') window.location.replace(url);
};

/**
 * Put back a lazy chunk's stylesheet that webpack dropped although its own
 * rules loaded.
 *
 * Written for the admin's former legacy CSS, which began with an
 * `@import` of Google Fonts: when that import failed (fonts blocked by a
 * network, an extension or the QA harness), Chrome reported the whole
 * stylesheet as failed, webpack's CSS loader removed the <link> and
 * rejected the chunk — and the admin rendered nothing, although the
 * stylesheet's own rules had loaded. The admin's IN-ARCH stylesheet imports
 * nothing, so this is now only a safety net for the same failure mode.
 *
 * This appends a <link rel="stylesheet"> with the chunk's path (the form
 * webpack looks for, so a retried import() treats the chunk as loaded) and
 * resolves once the browser has its rules. If the stylesheet itself did
 * not load, the link is removed again and the promise rejects.
 *
 * @param {string} request the URL webpack reports on the chunk error
 * @returns {Promise<HTMLLinkElement>}
 */
export const restoreStylesheet = (request) =>
  new Promise((resolve, reject) => {
    if (typeof document === 'undefined' || !request) {
      reject(new Error('restoreStylesheet: nothing to restore'));
      return;
    }
    const url = new URL(request, window.location.href);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.setAttribute('href', `${url.pathname}${url.search}`);
    const settle = () => {
      link.onload = null;
      link.onerror = null;
      let rules = 0;
      try {
        rules = link.sheet ? link.sheet.cssRules.length : 0;
      } catch (error) {
        rules = 0;
      }
      if (rules > 0) {
        resolve(link);
      } else {
        link.remove();
        reject(new Error(`restoreStylesheet: ${url.pathname} did not load`));
      }
    };
    link.onload = settle;
    link.onerror = settle;
    document.head.appendChild(link);
  });
