/* ============================================
   What a non-API answer means — for the admin
   (lead capture fix, 1 December 2026)
   --------------------------------------------
   When /api/leads.php answers with something other than leads.php's JSON
   (src/utils/leadsApiAnswer.js), the admin used to show the browser's
   parse error: "Couldn't load the enquiries. Unexpected token '<',
   "<?php /* ="... is not valid JSON". describeNonApiAnswer() says instead
   what came back and what fixes it, in words the owner can act on. The
   admin shows it in its load notice, in a failed save and in a CSV import
   that stored nothing.

   It lives with the admin, not in the public bundle: a visitor never sees
   these sentences.
   ============================================ */

import { isHtmlPage, isPhpSource } from '../../utils/leadsApiAnswer';

const DEVELOPMENT = process.env.NODE_ENV === 'development';

// PHP's error output, as html_errors prints it ("<b>Warning</b>:") or not.
const PHP_ERROR = /(?:^|[\n>])\s*(?:PHP )?(?:Fatal error|Parse error|Warning|Notice|Deprecated)(?:<\/b>)?:/i;

/** The first words of an answer, without markup, for a message. */
const excerpt = (text) => {
  const plain = String(text)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > 160 ? `${plain.slice(0, 157)}…` : plain;
};

/** `<api>?action=health` on the API's own origin: the one-line check the messages point to. */
const healthUrl = (url) => {
  const api = url || '/api/leads.php';
  try {
    const base = typeof window !== 'undefined' && window.location ? window.location.href : 'http://localhost/';
    const target = new URL(api, base);
    target.search = '?action=health';
    target.hash = '';
    return target.href;
  } catch (err) {
    return `${api}?action=health`;
  }
};

const runPhp = (url) =>
  DEVELOPMENT
    ? 'Stop “npm start” and start it again: since this fix it answers /api/leads.php itself (src/setupProxy.js).'
    : 'The site has to be hosted where PHP 7.4 or newer runs .php files — Apache or LiteSpeed with PHP, as on cPanel or Hostinger hosting; a static host (Netlify, Vercel, GitHub Pages, “serve -s build”) cannot run it. ' +
      'On cPanel, open MultiPHP Manager and set a PHP version for this domain: that also puts back the PHP handler lines that uploading a new .htaccess can remove. ' +
      `Then ${healthUrl(url)} must show one line of JSON, not code.`;

const uploadApi = (url) =>
  DEVELOPMENT
    ? 'Stop “npm start” and start it again: it answers /api/leads.php itself (src/setupProxy.js).'
    : `Upload the api folder from build/ with the rest of the site, and the .htaccess from build/ (its /api/ rule keeps the lead API out of the page fallback). Then ${healthUrl(url)} must show one line of JSON.`;

/**
 * What a non-API answer means, as one or two sentences that name the fix.
 *
 * @param {{ status: number, text: string, url?: string }} answer
 * @returns {string}
 */
export const describeNonApiAnswer = ({ status, text, url }) => {
  const body = String(text || '').replace(/^﻿/, '');
  const http = `HTTP ${status}`;

  if (isPhpSource(body)) {
    return `The server sent back the code of api/leads.php instead of running it: PHP is not running for the lead API. ${runPhp(url)}`;
  }
  if (PHP_ERROR.test(body)) {
    return `PHP stopped with an error inside api/leads.php (${http}): “${excerpt(body)}”. The lead API needs PHP 7.4 or newer; the host’s PHP error log has the details.`;
  }
  if (status === 404) {
    return `The server has no api/leads.php (${http}). ${uploadApi(url)}`;
  }
  if (status === 405) {
    return `The server would not accept the request (${http}): it serves api/leads.php as a file instead of running it with PHP. ${runPhp(url)}`;
  }
  if (isHtmlPage(body)) {
    if (status >= 200 && status < 300) {
      return `The server answered with a web page instead of the lead API — the request for api/leads.php reached the site’s page, not PHP. ${uploadApi(url)}`;
    }
    if (status === 401 || status === 403) {
      return `The server refused the request with its own page (${http}) before the lead API could answer: a password, firewall or security rule on the host (e.g. mod_security) is blocking api/leads.php.`;
    }
    return `The server failed with its own error page (${http}) before the lead API could answer; the host’s error log says why.`;
  }
  if (body.trim() === '') {
    return status >= 200 && status < 300
      ? `The server’s answer was empty (${http}): api/leads.php did not run to the end. The host’s PHP error log says why.`
      : `The server answered ${http} with nothing in it, before the lead API could answer.`;
  }
  return `The server’s answer was not the lead API’s (${http}): “${excerpt(body)}”.`;
};
