#!/usr/bin/env node
/* ============================================
   Lead store under parallel writes — scripts/qa/api-concurrency.js
   --------------------------------------------
   node scripts/qa/api-concurrency.js [--base http://127.0.0.1:8090] [--rounds 5]

   Proves that `public/api/leads.php` keeps every write when requests
   overlap. Run it against a server that handles requests IN PARALLEL —
   PHP's single-worker development server serialises everything and hides
   the problem — e.g.:

     PHP_CLI_SERVER_WORKERS=8 php -S 127.0.0.1:8090 -t build scripts/dev-router.php

   Each round:
     1. creates 20 leads at once (distinct mobiles) → all 20 must be stored;
     2. changes the status of all 20 at once (one `update` each, as the
        admin's bulk status change does) → all 20 must hold the new status;
     3. creates 10 more while 10 updates run → none of the 30 may be lost;
     4. deletes them in two simultaneous batches → none may remain.
   The leads carry the `qa-conc-` id prefix and are deleted at the end, also
   when a check fails. The admin key is read from .env and never printed.
   Local servers only (it writes to the store). Exit code 1 on any failure.
   ============================================ */

const { parseArgs, readEnv } = require('./_shared');

const args = parseArgs();
const BASE = String(args.base && args.base !== true ? args.base : 'http://127.0.0.1:8090').replace(/\/$/, '');
const ROUNDS = Math.max(1, Number(args.rounds) || 5);
const API = `${BASE}/api/leads.php`;

if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(BASE)) {
  console.error('api-concurrency writes to the lead store: local servers only.');
  process.exit(2);
}

const env = readEnv();
const KEY = env.REACT_APP_LEADS_ADMIN_KEY || '';

const post = async (action, body, admin = false) => {
  const res = await fetch(`${API}?action=${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(admin ? { 'X-Admin-Key': KEY } : {}) },
    body: JSON.stringify(body),
  });
  let json = {};
  try {
    json = await res.json();
  } catch (err) {
    json = {};
  }
  return { status: res.status, json };
};

const list = async () => {
  const res = await fetch(`${API}?action=list`, { headers: { 'X-Admin-Key': KEY } });
  const json = await res.json();
  if (!json || !Array.isArray(json.leads)) throw new Error(`list failed: HTTP ${res.status}`);
  return json.leads;
};

const ours = (leads) => leads.filter((l) => String(l.lead_id || '').startsWith('qa-conc-'));

const lead = (round, i) => {
  const now = new Date().toISOString();
  return {
    lead_id: `qa-conc-${round}-${i}-${Math.random().toString(36).slice(2, 8)}`,
    name: `QA Concurrency ${i}`,
    // 6xxxxxxxxx: a valid Indian mobile shape, unique per lead and run.
    mobile: `6${String(Date.now() % 1e5).padStart(5, '0')}${String(round * 100 + i).padStart(4, '0')}`,
    email: '',
    organization: '',
    service_interest: 'Interior Design',
    state: '',
    message: 'Automated concurrency check',
    source: 'qa-concurrency',
    status: 'new',
    submitted_at: now,
    updated_at: now,
    notes: [],
    activity: [{ action: 'Lead created', status: 'new', timestamp: now }],
  };
};

let failures = 0;
const check = (ok, label) => {
  console.log(`  ${ok ? '✓' : '✗'} ${label}`);
  if (!ok) failures += 1;
};

const cleanup = async () => {
  const left = ours(await list()).map((l) => l.lead_id);
  if (left.length) await post('delete', { lead_ids: left }, true);
  return left.length;
};

(async () => {
  console.log(`api-concurrency → ${API} (${ROUNDS} rounds)`);
  try {
    await cleanup();
    for (let round = 1; round <= ROUNDS; round += 1) {
      console.log(`Round ${round}`);
      const first = Array.from({ length: 20 }, (_, i) => lead(round, i));
      const created = await Promise.all(first.map((l) => post('create', { lead: l })));
      check(created.every((r) => r.status === 200 && r.json.success && !r.json.duplicate), '20 simultaneous creates all answered success');
      check(ours(await list()).length === 20, `20 of 20 stored (found ${ours(await list()).length})`);

      const updated = await Promise.all(
        first.map((l) =>
          post('update', { lead_id: l.lead_id, patch: { status: 'contacted', updated_at: new Date().toISOString() } }, true)
        )
      );
      check(updated.every((r) => r.status === 200), `20 simultaneous updates all answered 200 (${updated.filter((r) => r.status !== 200).length} did not)`);
      const afterUpdate = ours(await list());
      const contacted = afterUpdate.filter((l) => l.status === 'contacted').length;
      check(contacted === 20, `20 of 20 hold the new status (found ${contacted})`);

      const more = Array.from({ length: 10 }, (_, i) => lead(round, 50 + i));
      await Promise.all([
        ...more.map((l) => post('create', { lead: l })),
        ...first.slice(0, 10).map((l) => post('update', { lead_id: l.lead_id, patch: { status: 'completed' } }, true)),
      ]);
      const mixed = ours(await list());
      check(mixed.length === 30, `creates racing updates: 30 of 30 kept (found ${mixed.length})`);

      const ids = mixed.map((l) => l.lead_id);
      await Promise.all([
        post('delete', { lead_ids: ids.slice(0, 15) }, true),
        post('delete', { lead_ids: ids.slice(15) }, true),
      ]);
      check(ours(await list()).length === 0, 'two simultaneous deletes leave none behind');
    }
  } catch (err) {
    console.error(err);
    failures += 1;
  } finally {
    const left = await cleanup().catch(() => -1);
    if (left > 0) console.log(`  (cleanup removed ${left} leftover test leads)`);
  }
  console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
  process.exit(failures ? 1 : 0);
})();
