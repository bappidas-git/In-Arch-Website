#!/usr/bin/env node
/* ============================================
   npm run build — react-scripts build, with the admin login checked first
   (admin login fix, 30 November 2026)
   --------------------------------------------
   The admin's username and password are compiled into its JavaScript at
   build time, so a site keeps the login it was built with. Twice the
   login in .env was right while the admin being tested refused it: that
   admin had been built with other values, and nothing said so. This script
   says so, before and after the upload:

   1. It reads REACT_APP_ADMIN_USERNAME / _PASSWORD exactly as Create React
      App will — with its own loader, react-scripts/config/env.js: the shell
      environment first, then .env.production.local, .env.local,
      .env.production and .env (the first one that sets a variable wins),
      `$` expanded — and prints the username the build will accept and where
      each value comes from. It never prints the password.
      - Either one missing or empty: the build stops. Such an admin refuses
        every login (src/admin/utils/adminAuth.js has no fallback).
      - A value that `$` expansion changes: the build stops. The admin would
        expect something other than what is written. A literal $ is \$.
      - A value from anywhere but .env: a warning. It overrides the
        committed one, so the admin will not accept what .env says.
   2. It stamps the build with its time and commit (REACT_APP_BUILD_TIME,
      REACT_APP_BUILD_COMMIT). The admin login shows them under the
      copyright line (src/admin/utils/buildInfo.js), so the live login says
      which build — and so which login — the site holds.

   Then it runs react-scripts' own build script with the environment it was
   given plus the two stamp values, and exits with its code. Arguments are
   passed through (npm run build -- --stats). After a successful build it
   says where build/ has to be served: somewhere PHP runs api/leads.php —
   not `serve -s build`, which Create React App suggests and which cannot.
   ============================================ */

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
// Create React App finds the project (and its .env files) from the working
// directory.
process.chdir(ROOT);

const LOGIN = ['REACT_APP_ADMIN_USERNAME', 'REACT_APP_ADMIN_PASSWORD'];
// Create React App's order for a production build (react-scripts/config/env.js).
const ENV_FILES = ['.env.production.local', '.env.local', '.env.production', '.env'];

let craBuild;
let dotenv;
try {
  craBuild = require.resolve('react-scripts/scripts/build');
  dotenv = require('dotenv');
} catch {
  console.error('react-scripts is not installed. Run `npm ci` first, then `npm run build`.');
  process.exit(1);
}

const given = { ...process.env };
const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

/** The variables a .env file sets, as written (unexpanded); {} when there is no such file. */
const readEnvFile = (file) => {
  const full = path.join(ROOT, file);
  return fs.existsSync(full) ? dotenv.parse(fs.readFileSync(full)) : {};
};

/** Where a variable comes from — the shell or the first file that sets it — and its text there. */
const sourceOf = (key) => {
  if (has(given, key)) return { from: 'the environment', raw: given[key] };
  for (const file of ENV_FILES) {
    const parsed = readEnvFile(file);
    if (has(parsed, key)) return { from: file, raw: parsed[key] };
  }
  return { from: null, raw: undefined };
};

/** A value as Create React App reads it when no `$` in it is a variable: \$ is a literal $. */
const literal = (raw) => raw.replace(/\\\$/g, '$');

// What the build will compile in: Create React App's own loader, run here.
// The build itself runs in a child process with the environment as given.
process.env.NODE_ENV = 'production';
require('react-scripts/config/env');

const committed = readEnvFile('.env');
const problems = [];
const warnings = [];
const sources = {};
LOGIN.forEach((key) => {
  const { from, raw } = sourceOf(key);
  const value = process.env[key];
  sources[key] = from;
  if (!value || !value.trim()) {
    problems.push(
      from
        ? `${key} is empty (in ${from}).`
        : `${key} is not set: .env is missing, or does not define it.`
    );
    return;
  }
  if (typeof raw === 'string' && value !== literal(raw)) {
    problems.push(
      `${key} (in ${from}) contains a "$" that Create React App reads as a variable, ` +
        'so the admin would expect something other than what is written. Write a literal $ as \\$.'
    );
    return;
  }
  // An override of .env only matters when it changes the login.
  if (from !== '.env') {
    if (!has(committed, key)) {
      warnings.push(`${key} comes from ${from}; .env does not set it.`);
    } else if (value !== literal(committed[key])) {
      warnings.push(`${key} comes from ${from}, which overrides .env: the admin will accept that value, not the one in .env.`);
    }
  }
});

console.log('');
if (problems.length) {
  console.error('npm run build stopped before building — the admin login is not usable:');
  problems.forEach((line) => console.error(`  x ${line}`));
  console.error('Correct the admin login in .env (CUSTOMIZATION_GUIDE.md §8), then build again.');
  process.exit(1);
}

const commit = (() => {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return ''; // not a git checkout, or no git: the stamp carries the time only
  }
})();
const stamp = { REACT_APP_BUILD_TIME: new Date().toISOString(), REACT_APP_BUILD_COMMIT: commit };

console.log('Admin login compiled into this build:');
console.log(`  username  ${JSON.stringify(process.env.REACT_APP_ADMIN_USERNAME.trim())}  (from ${sources.REACT_APP_ADMIN_USERNAME})`);
console.log(`  password  not shown  (from ${sources.REACT_APP_ADMIN_PASSWORD})`);
warnings.forEach((line) => console.log(`  ! ${line}`));
console.log(`Build stamp: ${stamp.REACT_APP_BUILD_TIME}${commit ? ` · ${commit}` : ''} — shown under the admin login once uploaded.`);
console.log('');

const result = spawnSync(process.execPath, [craBuild, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...given, ...stamp },
});
if (result.error) {
  console.error(result.error);
  process.exit(1);
}
if (result.signal) {
  console.error(`The build was stopped (${result.signal}).`);
  process.exit(1);
}
if (result.status === 0) {
  // Create React App ends by suggesting `serve -s build`. That server cannot
  // run PHP: it hands out api/leads.php as a file, every enquiry fails and
  // the admin cannot load the enquiries (lead capture fix, 1 December 2026).
  console.log('');
  console.log('The enquiry form and the admin need api/leads.php to run with PHP. Serve build/ where PHP runs:');
  console.log('  - live: upload the contents of build/ (.htaccess included) to an Apache or LiteSpeed host with PHP 7.4+;');
  console.log('  - here: php -S 127.0.0.1:8080 -t build scripts/dev-router.php');
  console.log('`serve -s build` (suggested above) and static hosts such as Netlify, Vercel or GitHub Pages cannot run it.');
  console.log('After uploading, /api/leads.php?action=health must answer one line of JSON, not code.');
}
process.exit(result.status === null ? 1 : result.status);
