#!/usr/bin/env node
/* ============================================
   final-check.js — every QA check, in order, with one summary
   --------------------------------------------
   node scripts/qa/final-check.js [--base http://127.0.0.1:8080]
                                  [--parity-ref http://127.0.0.1:8081]
                                  [--skip tests,perf,…] [--matrix]

   Run it against the production build served with PHP (README.md, "Run
   it"). In order:

     tests        npm test -- --watchAll=false
     frozen       the frozen files have no diff against the baseline commit
                  (git; needs the baseline in the clone's history): the
                  lead API's config template and the committed .env files.
                  public/api/leads.php is left out since the website audit
                  of 30 November 2026 fixed its concurrent-write data loss
                  (same requests, same responses); its contract is checked
                  by `api` below and by api-concurrency.js. The admin's own
                  files were frozen until the admin was redesigned on IN-ARCH
                  (30 November 2026); since then `admin` (admin-walk.js) is
                  their proof: every screen and behaviour, end to end.
     api          scripts/qa/api-check.js
     public       scripts/qa/public-check.js (seven widths + reduced motion;
                  --matrix runs the 16-viewport device matrix instead)
     walk         scripts/qa/public-walk.js
     leads-390    scripts/qa/lead-flow.js --width 390
     leads-1440   scripts/qa/lead-flow.js --width 1440
     admin        scripts/qa/admin-walk.js
     contrast     scripts/qa/photo-contrast.js (text over the hero and the
                  case-study covers, AA on the lightest pixel)
     perf         scripts/qa/perf-check.js
     parity       scripts/qa/parity.js --suite admin, only with
                  --parity-ref <reference server> (the admin freeze commit's
                  build; scripts/qa/README.md explains how to serve it).
                  It resets the lead store of both servers.

   --skip takes the names above. Each step's own output is streamed as it
   runs; the summary at the end lists every step with its result and time.
   Exit code 1 if any step failed.
   ============================================ */

const { spawnSync } = require('child_process');
const path = require('path');
const { ROOT, parseArgs } = require('./_shared');

const args = parseArgs();
const BASE = (args.base || 'http://127.0.0.1:8080').replace(/\/$/, '');
const skip = new Set(String(args.skip || '').split(',').map((s) => s.trim()).filter(Boolean));
const node = process.execPath;
const qa = (file) => path.join(ROOT, 'scripts', 'qa', file);

const BASELINE = 'cc2fc52d90987adcf62a5c286c4eb87d155fc3f3';
// What must never change by accident: the lead API (its contract is
// checked by `api`; leads.php itself was fixed by the audit) and the
// committed credentials. The admin's UI files left this list when the admin
// was redesigned on IN-ARCH; admin-walk.js (`admin`) proves its behaviour.
const FROZEN = ['public/api', ':(exclude)public/api/leads.php', '.env', '.env.example'];

const steps = [
  { name: 'tests', cmd: process.platform === 'win32' ? 'npm.cmd' : 'npm', argv: ['test', '--', '--watchAll=false'], env: { CI: 'true' } },
  { name: 'frozen', run: () => {
    const res = spawnSync('git', ['diff', '--stat', BASELINE, '--', ...FROZEN], { cwd: ROOT, encoding: 'utf8' });
    if (res.status !== 0) {
      console.log(`  git diff failed (is ${BASELINE.slice(0, 7)} in this clone? run: git fetch --unshallow origin)`);
      return false;
    }
    const out = res.stdout.trim();
    console.log(out ? out : '  (no diff)');
    return out === '';
  } },
  { name: 'api', argv: [qa('api-check.js'), '--base', BASE] },
  { name: 'public', argv: [qa('public-check.js'), '--base', BASE, ...(args.matrix ? ['--matrix', 'full', '--concurrency', '4'] : [])] },
  { name: 'walk', argv: [qa('public-walk.js'), '--base', BASE] },
  { name: 'leads-390', argv: [qa('lead-flow.js'), '--base', BASE, '--width', '390'] },
  { name: 'leads-1440', argv: [qa('lead-flow.js'), '--base', BASE, '--width', '1440'] },
  { name: 'admin', argv: [qa('admin-walk.js'), '--base', BASE] },
  { name: 'contrast', argv: [qa('photo-contrast.js'), '--base', BASE] },
  { name: 'perf', argv: [qa('perf-check.js'), '--base', BASE] },
  ...(args['parity-ref']
    ? [{ name: 'parity', argv: [qa('parity.js'), '--a', String(args['parity-ref']).replace(/\/$/, ''), '--b', BASE, '--suite', 'admin'] }]
    : []),
];

const summary = [];
for (const step of steps) {
  if (skip.has(step.name)) {
    summary.push({ name: step.name, result: 'skipped', seconds: 0 });
    continue;
  }
  console.log(`\n════════ ${step.name} ════════`);
  const started = Date.now();
  let ok;
  if (step.run) {
    ok = step.run();
  } else {
    const res = spawnSync(step.cmd || node, step.argv, {
      cwd: ROOT,
      stdio: 'inherit',
      env: { ...process.env, ...(step.env || {}) },
    });
    ok = res.status === 0;
  }
  summary.push({ name: step.name, result: ok ? 'pass' : 'FAIL', seconds: Math.round((Date.now() - started) / 1000) });
}

console.log('\n════════ summary ════════');
for (const s of summary) console.log(`  ${s.result.padEnd(7)} ${s.name.padEnd(11)} ${s.seconds ? `${s.seconds} s` : ''}`);
const failed = summary.filter((s) => s.result === 'FAIL');
console.log(failed.length ? `\n${failed.length} step(s) failed: ${failed.map((s) => s.name).join(', ')}` : '\nEvery step passed.');
process.exit(failed.length ? 1 : 0);
