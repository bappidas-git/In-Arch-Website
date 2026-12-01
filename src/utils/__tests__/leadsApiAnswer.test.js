/* ============================================
   readLeadsApiAnswer — lead capture fix, 1 December 2026
   --------------------------------------------
   Only leads.php's own JSON with `success: true` means "done". A server
   that does not run PHP answers with the file's source (200 for a GET, and
   on some hosts for a POST too): the form used to thank the visitor for an
   enquiry that was never stored.
   ============================================ */

import fs from 'fs';
import path from 'path';
import { isHtmlPage, isPhpSource, nonApiSummary, readLeadsApiAnswer } from '../leadsApiAnswer';

const PHP_SOURCE = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'public', 'api', 'leads.php'), 'utf8');

const response = (text, { status = 200 } = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  text: () => Promise.resolve(text),
});

test('leads.php’s source is not the API’s answer, whatever the status', async () => {
  expect(await readLeadsApiAnswer(response(PHP_SOURCE))).toEqual({ ok: false, status: 200, data: null, text: PHP_SOURCE });
  expect(isPhpSource(PHP_SOURCE)).toBe(true);
  expect(isPhpSource(`﻿  <?php echo 1;`)).toBe(true);
  expect(isPhpSource('{"success":true}')).toBe(false);
});

test('the API’s success is ok; its refusals are its own answer, not success', async () => {
  expect(await readLeadsApiAnswer(response('{"success":true}'))).toEqual({ ok: true, status: 200, data: { success: true }, text: '' });
  expect(await readLeadsApiAnswer(response('{"success":true,"duplicate":true}'))).toMatchObject({ ok: true, data: { duplicate: true } });
  expect(await readLeadsApiAnswer(response('{"error":"Unauthorized"}', { status: 401 }))).toEqual({
    ok: false,
    status: 401,
    data: { error: 'Unauthorized' },
    text: '',
  });
  // JSON without success: true is not a stored lead; neither is a JSON list.
  expect(await readLeadsApiAnswer(response('{}'))).toMatchObject({ ok: false, data: {} });
  expect(await readLeadsApiAnswer(response('[1]'))).toMatchObject({ ok: false, data: null });
  expect(await readLeadsApiAnswer(response('﻿{"success":true}'))).toMatchObject({ ok: true });
});

test('a body that cannot be read is not success, and does not throw', async () => {
  const broken = { ok: true, status: 200, text: () => Promise.reject(new Error('aborted')) };
  expect(await readLeadsApiAnswer(broken)).toEqual({ ok: false, status: 200, data: null, text: '' });
});

test('the one-line summary the public form logs', () => {
  expect(nonApiSummary({ status: 200, text: PHP_SOURCE })).toBe(
    'the server sent back the code of api/leads.php instead of running it: PHP is not running for the lead API'
  );
  expect(isHtmlPage('<!doctype html><html>')).toBe(true);
  expect(nonApiSummary({ status: 200, text: '<!doctype html><html>' })).toBe('the server answered with a web page (HTTP 200), not the lead API');
  expect(nonApiSummary({ status: 405, text: '' })).toBe("HTTP 405, and not the lead API's answer");
});
