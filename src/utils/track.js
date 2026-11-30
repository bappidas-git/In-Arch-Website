/* ============================================
   track — the measurement hook (prompt 19, owner decision D-18)
   --------------------------------------------
   No analytics is installed. `track(event, data)` pushes
   `{ event, ...data }` onto `window.dataLayer` when that array exists —
   which is what a tag manager creates once the owner attaches one — and
   otherwise does nothing: no script is loaded, no cookie is set, no
   network request is made, and nothing throws.

   The events (and only these fields; never a name, number or message):
     lead_modal_open        { source }                    the sheet opened
     lead_submit_success    { source, service_interest }  the store took it
     lead_submit_duplicate  { source, service_interest }  a known number
     lead_submit_error      { source, service_interest }  not sent
     contact_click          { channel, source }           a call, WhatsApp,
                            email or directions link was followed
                            (channel: call | whatsapp | email | directions)

   `contact_click` is collected by one delegated listener that the public
   shell installs (`listenForContactClicks`), so every tel:, wa.me,
   mailto: and Google Maps link on the site is counted without wiring each
   one. Its `source` is the nearest `data-track-source` attribute (the
   dock, the masthead, the index overlay, the footer, the form, or the
   page section the link sits in), else the page's path.
   ============================================ */

/**
 * Push one event onto `window.dataLayer`, if a tag manager made one.
 *
 * @param {string} event - the event name
 * @param {Object} [data] - extra fields, spread into the pushed object
 * @returns {boolean} whether anything was pushed
 */
export const track = (event, data = {}) => {
  if (!event || typeof window === 'undefined') return false;
  const layer = window.dataLayer;
  if (!Array.isArray(layer)) return false;
  try {
    layer.push({ event, ...(data && typeof data === 'object' ? data : {}) });
    return true;
  } catch (err) {
    return false;
  }
};

/**
 * The contact channel a link opens, or null for any other link.
 *
 * @example contactChannel('tel:+917292831128') // 'call'
 * @example contactChannel('https://wa.me/917292831128?text=Hello') // 'whatsapp'
 */
export const contactChannel = (href) => {
  if (typeof href !== 'string' || !href) return null;
  const value = href.trim().toLowerCase();
  if (value.startsWith('tel:')) return 'call';
  if (value.startsWith('mailto:')) return 'email';
  if (/^https?:\/\/(api\.)?(wa\.me|whatsapp\.com)\//.test(value)) return 'whatsapp';
  if (/^https?:\/\/(www\.)?google\.[a-z.]+\/maps\b/.test(value) || /^https?:\/\/maps\.google\.[a-z.]+\//.test(value)) {
    return 'directions';
  }
  return null;
};

/** Where a link sits: the nearest `data-track-source`, else the page path. */
export const contactSource = (el) => {
  const holder = el && typeof el.closest === 'function' ? el.closest('[data-track-source]') : null;
  const named = holder && holder.getAttribute('data-track-source');
  if (named) return named;
  return typeof window !== 'undefined' && window.location ? window.location.pathname : '';
};

/** Click handler: counts a followed contact link as `contact_click`. */
export const handleContactClick = (event) => {
  const target = event && event.target;
  const link = target && typeof target.closest === 'function' ? target.closest('a[href]') : null;
  if (!link) return;
  const channel = contactChannel(link.getAttribute('href'));
  if (!channel) return;
  track('contact_click', { channel, source: contactSource(link) });
};

/**
 * Listen for contact clicks on `target` (the document by default), in the
 * capture phase so nothing can stop it. Returns the function that stops.
 */
export const listenForContactClicks = (target = typeof document !== 'undefined' ? document : null) => {
  if (!target || typeof target.addEventListener !== 'function') return () => {};
  target.addEventListener('click', handleContactClick, true);
  return () => target.removeEventListener('click', handleContactClick, true);
};

export default track;
