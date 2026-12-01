/* ============================================
   describeNonApiAnswer — lead capture fix, 1 December 2026
   --------------------------------------------
   A server that does not run PHP sends leads.php's source: the admin showed
   "Unexpected token '<', "<?php /* ="... is not valid JSON". Every answer
   that is not the API's JSON now gets a sentence naming the cause and the
   fix.
   ============================================ */

import fs from 'fs';
import path from 'path';
import { describeNonApiAnswer } from '../leadsApiProblem';

// Exactly what a server that does not run PHP sends for /api/leads.php.
const PHP_SOURCE = fs.readFileSync(path.join(__dirname, '..', '..', '..', '..', 'public', 'api', 'leads.php'), 'utf8');

test('leads.php served as a file: the reason names PHP and the host-side fix, not a JSON parse error', () => {
  const message = describeNonApiAnswer({ status: 200, text: PHP_SOURCE, url: '/api/leads.php' });
  expect(message).toMatch(/^The server sent back the code of api\/leads\.php instead of running it: PHP is not running for the lead API\. /);
  expect(message).toMatch(/MultiPHP Manager/);
  expect(message).toContain('Netlify, Vercel, GitHub Pages, “serve -s build”');
  // Plain text in the notice: no markdown backticks.
  expect(message).not.toContain('`');
  expect(message).toContain('http://localhost/api/leads.php?action=health');
  expect(message).not.toMatch(/Unexpected token/);
});

test('a POST that a static server will not take (405) or does not know (404)', () => {
  expect(describeNonApiAnswer({ status: 405, text: '' })).toMatch(/^The server would not accept the request \(HTTP 405\): it serves api\/leads\.php as a file/);
  expect(describeNonApiAnswer({ status: 404, text: '<!DOCTYPE html><title>Error</title><pre>Cannot POST /api/leads.php</pre>' })).toMatch(
    /^The server has no api\/leads\.php \(HTTP 404\)\. Upload the api folder from build\//
  );
});

test('the site’s page, or the host’s own error page, where the API should answer', () => {
  expect(describeNonApiAnswer({ status: 200, text: '<!doctype html><html lang="en"><head>' })).toMatch(
    /^The server answered with a web page instead of the lead API/
  );
  expect(describeNonApiAnswer({ status: 403, text: '<html><body>Forbidden</body></html>' })).toMatch(/security rule/);
  expect(describeNonApiAnswer({ status: 500, text: '<!DOCTYPE html><html>' })).toMatch(/its own error page \(HTTP 500\)/);
});

test('PHP’s own error output, quoted without its markup', () => {
  const text = "<br />\n<b>Parse error</b>:  syntax error, unexpected '?' in <b>/home/site/api/leads.php</b> on line <b>130</b><br />";
  const message = describeNonApiAnswer({ status: 200, text });
  expect(message).toMatch(/^PHP stopped with an error inside api\/leads\.php \(HTTP 200\)/);
  expect(message).toContain("“Parse error: syntax error, unexpected '?' in /home/site/api/leads.php on line 130”");
  expect(message).toMatch(/PHP 7\.4 or newer/);
});

test('empty and other answers', () => {
  expect(describeNonApiAnswer({ status: 200, text: '' })).toMatch(/answer was empty \(HTTP 200\)/);
  expect(describeNonApiAnswer({ status: 502, text: '' })).toMatch(/HTTP 502 with nothing in it/);
  expect(describeNonApiAnswer({ status: 200, text: 'OK' })).toBe('The server’s answer was not the lead API’s (HTTP 200): “OK”.');
  expect(describeNonApiAnswer({ status: 200, text: 'x'.repeat(400) })).toContain(`“${'x'.repeat(157)}…”`);
});

test('under `npm start` the fix is a restart, not the host', () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'development';
  try {
    jest.isolateModules(() => {
      const dev = require('../leadsApiProblem');
      const message = dev.describeNonApiAnswer({ status: 200, text: PHP_SOURCE });
      expect(message).toContain('Stop “npm start” and start it again');
      expect(message).not.toMatch(/MultiPHP/);
      expect(dev.describeNonApiAnswer({ status: 404, text: '' })).toContain('Stop “npm start” and start it again');
    });
  } finally {
    process.env.NODE_ENV = previous;
  }
});
