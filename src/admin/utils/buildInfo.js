/* ============================================
   The build stamp (admin login fix, 30 November 2026)
   --------------------------------------------
   The admin login is compiled into the JavaScript at build time, so a site
   keeps the login it was built with until it is rebuilt and uploaded again
   — and nothing on screen said which build a site was running. Twice the
   login in .env was right while the site being tested refused it.

   `npm run build` (scripts/build.js) now compiles the time of the build and
   the commit it was made from into REACT_APP_BUILD_TIME and
   REACT_APP_BUILD_COMMIT, and the login shows them under the copyright
   line: "Built 30 Nov 2026, 02:45 pm · 5d57bc0", in the viewer's time zone.
   A login without that line was not built by `npm run build` from this
   version: `npm start`, the tests, or an older build.
   ============================================ */

const TIME_FORMAT = {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
};

/**
 * The login's build line — "Built <date and time> · <commit>" — or '' for a
 * build with no stamp. A time that cannot be read is left out.
 */
export const describeBuild = (
  time = process.env.REACT_APP_BUILD_TIME,
  commit = process.env.REACT_APP_BUILD_COMMIT
) => {
  const date = time ? new Date(time) : null;
  const when = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('en-IN', TIME_FORMAT) : '';
  const id = typeof commit === 'string' ? commit.trim() : '';
  if (when) return id ? `Built ${when} · ${id}` : `Built ${when}`;
  return id ? `Build ${id}` : '';
};
