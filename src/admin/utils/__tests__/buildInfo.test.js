/* ============================================
   The login's build line (admin login fix, 30 November 2026)
   --------------------------------------------
   `npm run build` (scripts/build.js) stamps REACT_APP_BUILD_TIME and
   REACT_APP_BUILD_COMMIT; describeBuild() turns them into the line under
   the login's copyright, so a site says which build — and so which login —
   it holds. No stamp, no line.
   ============================================ */

import { describeBuild } from '../buildInfo';

// 09:15 UTC is 30 November in every time zone from UTC-9 to UTC+14.
const TIME = '2026-11-30T09:15:00.000Z';
const WHEN = /^30 Nov 2026, \d{2}:15 [ap]m$/i;

test('time and commit: "Built <date, time> · <commit>", in the viewer\'s time zone', () => {
  const line = describeBuild(TIME, '5d57bc0');
  expect(line.startsWith('Built ')).toBe(true);
  expect(line.endsWith(' · 5d57bc0')).toBe(true);
  expect(line.slice('Built '.length, -' · 5d57bc0'.length)).toMatch(WHEN);
});

test('a stamp without a commit (a build outside git) shows the time alone', () => {
  expect(describeBuild(TIME, '')).toMatch(/^Built 30 Nov 2026, \d{2}:15 [ap]m$/i);
  expect(describeBuild(TIME, undefined)).toMatch(/^Built 30 Nov 2026, \d{2}:15 [ap]m$/i);
});

test('no stamp, no line; a time that cannot be read is left out', () => {
  expect(describeBuild(undefined, undefined)).toBe('');
  expect(describeBuild('', '  ')).toBe('');
  expect(describeBuild('not a date', '')).toBe('');
  expect(describeBuild('not a date', 'abc1234')).toBe('Build abc1234');
});

test('reads the stamp the build compiled in', () => {
  const saved = [process.env.REACT_APP_BUILD_TIME, process.env.REACT_APP_BUILD_COMMIT];
  try {
    process.env.REACT_APP_BUILD_TIME = TIME;
    process.env.REACT_APP_BUILD_COMMIT = 'abc1234';
    expect(describeBuild()).toMatch(/^Built 30 Nov 2026, \d{2}:15 [ap]m · abc1234$/i);
    delete process.env.REACT_APP_BUILD_TIME;
    delete process.env.REACT_APP_BUILD_COMMIT;
    expect(describeBuild()).toBe('');
  } finally {
    [['REACT_APP_BUILD_TIME', saved[0]], ['REACT_APP_BUILD_COMMIT', saved[1]]].forEach(([key, value]) => {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    });
  }
});
