/* ============================================
   Reading an answer from the lead API
   (lead capture fix, 1 December 2026)
   --------------------------------------------
   leads.php always answers JSON: `{ success: true, … }` when it did what it
   was asked, `{ error }` with a 4xx / 5xx status when it did not. Any other
   answer means the request never reached a running leads.php, and the code
   used to misread those:

   - a server that does not run PHP sends the file's source code, and the
     admin showed the browser's own parse error — "Unexpected token '<',
     "<?php /* ="... is not valid JSON" — which names neither the cause nor
     the fix;
   - the enquiry form, the CSV import and the admin's writes counted any 2xx
     as done, so a host that answers a POST with 200 and the file (or a
     page) thanked the visitor for an enquiry that was never stored.

   readLeadsApiAnswer(response) reads the body once and returns
     { ok, status, data, text }
   - ok    2xx and the API's own JSON with `success: true` — the only answer
           that means "done";
   - data  the parsed JSON object, or null when the body is not the API's;
   - text  that body, when data is null ('' otherwise).

   This file is in the public bundle, so it stays small: the admin turns a
   non-API answer into an explanation with its fix
   (src/admin/utils/leadsApiProblem.js); the public form only logs
   nonApiSummary().
   ============================================ */

// leads.php's own source, when the server hands out the file instead of
// running it (PHP's opening tag, after any byte-order mark).
const PHP_SOURCE = /^\s*<\?(?:php\b|=)/i;
const HTML_PAGE = /^\s*(?:<!doctype html|<html[\s>]|<head[\s>]|<body[\s>]|<title[\s>])/i;

const withoutBom = (text) => String(text || '').replace(/^﻿/, '');

/** The body is leads.php's PHP source: the server does not run PHP for it. */
export const isPhpSource = (text) => PHP_SOURCE.test(withoutBom(text));

/** The body is an HTML page (the site's index.html, a server error page, …). */
export const isHtmlPage = (text) => HTML_PAGE.test(withoutBom(text));

/** One line on a non-API answer, for the console. */
export const nonApiSummary = ({ status, text }) => {
  if (isPhpSource(text)) {
    return 'the server sent back the code of api/leads.php instead of running it: PHP is not running for the lead API';
  }
  if (isHtmlPage(text)) return `the server answered with a web page (HTTP ${status}), not the lead API`;
  return `HTTP ${status}, and not the lead API's answer`;
};

/**
 * Read a fetch() Response from the lead API.
 *
 * @param {Response} response
 * @returns {Promise<{ ok: boolean, status: number, data: object|null, text: string }>}
 */
export const readLeadsApiAnswer = async (response) => {
  const status = response.status;
  let text = '';
  try {
    text = await response.text();
  } catch (err) {
    return { ok: false, status, data: null, text: '' };
  }
  let data = null;
  try {
    data = JSON.parse(withoutBom(text));
  } catch (err) {
    data = null;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, status, data: null, text: String(text) };
  }
  return { ok: response.ok && data.success === true, status, data, text: '' };
};
