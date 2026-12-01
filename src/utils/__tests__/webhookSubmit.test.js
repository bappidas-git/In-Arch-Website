/* ============================================
   submitLeadToWebhook — lead capture fix, 1 December 2026
   --------------------------------------------
   An enquiry counts as sent only when leads.php says it stored it. The
   form used to take any 2xx as stored, so a server that answers with
   leads.php's source, or with a page, would have thanked the visitor for
   an enquiry that was never saved. The reason for a failure is logged.
   ============================================ */

import fs from 'fs';
import path from 'path';
import { submitLeadToWebhook } from '../webhookSubmit';

const PHP_SOURCE = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'public', 'api', 'leads.php'), 'utf8');

const answer = (text, status = 200) =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, text: () => Promise.resolve(text) });

const enquiry = {
  name: 'Asha Verma',
  mobile: '9876543210',
  email: '',
  organization: '',
  service_interest: 'Interior Design',
  state: '',
  message: '',
  source: 'home-hero',
};

const originalFetch = global.fetch;
let logged;

beforeEach(() => {
  logged = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
});

test('stored: the API’s { success: true }', async () => {
  global.fetch = jest.fn(() => answer('{"success":true}'));
  await expect(submitLeadToWebhook(enquiry)).resolves.toEqual({ success: true, message: 'Lead submitted successfully' });
  const [url, init] = global.fetch.mock.calls[0];
  expect(url).toBe('/api/leads.php?action=create');
  expect(init.method).toBe('POST');
  expect(JSON.parse(init.body).lead).toMatchObject({ ...enquiry, status: 'new' });
});

test('a duplicate is still answered as one', async () => {
  global.fetch = jest.fn(() => answer('{"success":true,"duplicate":true}'));
  await expect(submitLeadToWebhook(enquiry)).resolves.toMatchObject({ success: true, duplicate: true });
});

test('a 200 with leads.php’s source is NOT a stored enquiry, and the console says PHP is not running', async () => {
  global.fetch = jest.fn(() => answer(PHP_SOURCE));
  const result = await submitLeadToWebhook(enquiry);
  expect(result.success).toBe(false);
  expect(result.message).toMatch(/^We couldn't submit your enquiry right now\. Please try again or call us at /);
  expect(logged).toHaveBeenCalledWith(
    '[LeadsAPI] create failed:',
    'the server sent back the code of api/leads.php instead of running it: PHP is not running for the lead API. Check /api/leads.php?action=health — it must answer one line of JSON.'
  );
});

test('a 200 with a web page is not a stored enquiry either', async () => {
  global.fetch = jest.fn(() => answer('<!doctype html><html><head><title>IN-ARCH</title>'));
  expect((await submitLeadToWebhook(enquiry)).success).toBe(false);
  expect(logged).toHaveBeenCalledWith('[LeadsAPI] create failed:', expect.stringMatching(/^the server answered with a web page \(HTTP 200\), not the lead API\./));
});

test('the development server’s 404 and the API’s own refusal are failures with their reason logged', async () => {
  global.fetch = jest.fn(() => answer('<!DOCTYPE html><pre>Cannot POST /api/leads.php</pre>', 404));
  expect((await submitLeadToWebhook(enquiry)).success).toBe(false);
  expect(logged).toHaveBeenLastCalledWith('[LeadsAPI] create failed:', expect.stringMatching(/^the server answered with a web page \(HTTP 404\), not the lead API\./));

  global.fetch = jest.fn(() => answer('{"error":"Failed to save lead"}', 500));
  expect((await submitLeadToWebhook(enquiry)).success).toBe(false);
  expect(logged).toHaveBeenLastCalledWith('[LeadsAPI] create failed:', 'HTTP 500 — Failed to save lead');
});

test('no network: a failure that says so', async () => {
  global.fetch = jest.fn(() => Promise.reject(new TypeError('Failed to fetch')));
  const result = await submitLeadToWebhook(enquiry);
  expect(result.success).toBe(false);
  expect(result.message).toMatch(/^Network error\./);
});
