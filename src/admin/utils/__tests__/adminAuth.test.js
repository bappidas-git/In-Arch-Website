/* ============================================
   The admin login's credential check (credentials rotated for IN-ARCH,
   30 November 2026)
   --------------------------------------------
   validateCredentials accepts REACT_APP_ADMIN_USERNAME / _PASSWORD and
   nothing else. A build without them — or with one empty, as .env.example
   ships the password — used to accept the public built-in default
   (dulecyadmin / Dulecy@Admin2026); it now accepts no login at all.
   ============================================ */

import { validateCredentials } from '../adminAuth';

const USER = 'test-admin';
const PASS = 'test-password-0123456789';
const OLD_DEFAULT = ['dulecyadmin', 'Dulecy@Admin2026'];
const KEYS = ['REACT_APP_ADMIN_USERNAME', 'REACT_APP_ADMIN_PASSWORD'];

const configure = (username, password) => {
  [username, password].forEach((value, i) => {
    if (value === undefined) delete process.env[KEYS[i]];
    else process.env[KEYS[i]] = value;
  });
};

let saved;
beforeEach(() => {
  saved = KEYS.map((key) => process.env[key]);
});
afterEach(() => {
  configure(...saved);
});

test('accepts the configured username and password, and nothing else', () => {
  configure(USER, PASS);
  expect(validateCredentials(USER, PASS)).toBe(true);
  expect(validateCredentials(USER, `${PASS}x`)).toBe(false);
  expect(validateCredentials(`${USER}x`, PASS)).toBe(false);
  expect(validateCredentials(...OLD_DEFAULT)).toBe(false);
});

test.each([
  ['unset', undefined],
  ['empty', ''],
])('a build whose credentials are %s accepts no login, the old default included', (_, missing) => {
  configure(missing, missing);
  expect(validateCredentials(...OLD_DEFAULT)).toBe(false);
  expect(validateCredentials('', '')).toBe(false);

  configure(USER, missing);
  expect(validateCredentials(USER, OLD_DEFAULT[1])).toBe(false);
  expect(validateCredentials(USER, '')).toBe(false);

  configure(missing, PASS);
  expect(validateCredentials(OLD_DEFAULT[0], PASS)).toBe(false);
  expect(validateCredentials('', PASS)).toBe(false);
});
