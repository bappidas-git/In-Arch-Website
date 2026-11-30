#!/usr/bin/env node
/* ============================================
   api-check.js — the lead API by direct requests
   --------------------------------------------
   node scripts/qa/api-check.js [--base http://127.0.0.1:8080]

   Talks to /api/leads.php the way the site and the admin do, without a
   browser, and checks the frozen contract (prompts/00_INDEX.md, "API"):
     - `health` answers;
     - `list` is 401 without the admin key and with a wrong one;
     - `create` stores a lead with all 21 frozen keys, keeping extra keys
       intact; a repeated mobile, and a repeated lead_id, are answered
       { duplicate: true } and store nothing;
     - `update` and `delete` are refused without the key and work with it;
       `update` of an unknown lead is 404.
   The admin key is read from .env (REACT_APP_LEADS_ADMIN_KEY) at run time
   and never printed. The test lead (lead_id "qa-api-…") is deleted at the
   end, also when a check fails. Exit code 1 on any failure.
   ============================================ */

const { parseArgs, readEnv } = require('./_shared');

const args = parseArgs();
const BASE = (args.base || 'http://127.0.0.1:8080').replace(/\/$/, '');
const API = `${BASE}/api/leads.php`;
const KEY = readEnv().REACT_APP_LEADS_ADMIN_KEY;

if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(BASE)) {
  console.error('api-check writes to the lead store: point it at a local server (127.0.0.1 or localhost).');
  process.exit(1);
}

const FROZEN_KEYS = [
  'lead_id', 'name', 'mobile', 'email', 'organization', 'service_interest', 'state', 'message', 'source', 'status',
  'submitted_at', 'updated_at', 'page_url', 'user_agent', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term',
  'utm_content', 'notes', 'activity',
];

const results = [];
const check = (name, ok, evidence = '') => {
  results.push({ name, ok: !!ok });
  console.log(`  ${ok ? '✓' : '✗'} ${name}${evidence ? ` — ${evidence}` : ''}`);
};

const request = async (url, options = {}) => {
  const res = await fetch(url, options);
  let body = null;
  try {
    body = await res.json();
  } catch (err) {
    body = null;
  }
  return { status: res.status, body };
};
const post = (action, payload, key) =>
  request(`${API}?action=${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { 'X-Admin-Key': key } : {}) },
    body: JSON.stringify(payload),
  });
const list = (key) => request(`${API}?action=list`, key ? { headers: { 'X-Admin-Key': key } } : {});

(async () => {
  const id = `qa-api-${Date.now()}`;
  try {
    console.log(`api-check → ${API}\n`);
    if (!KEY) check('REACT_APP_LEADS_ADMIN_KEY is present in .env', false);

    const health = await request(`${API}?action=health`);
    check('health answers', health.status === 200 && health.body && health.body.success === true, `HTTP ${health.status}, store writable: ${health.body && health.body.storeWritable}`);

    const noKey = await list();
    check('list without the key is 401', noKey.status === 401, `HTTP ${noKey.status}`);
    const wrongKey = await list('qa-wrong-key');
    check('list with a wrong key is 401', wrongKey.status === 401, `HTTP ${wrongKey.status}`);

    const now = new Date().toISOString();
    const mobile = `9${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;
    const lead = Object.fromEntries(FROZEN_KEYS.map((k) => [k, '']));
    Object.assign(lead, {
      lead_id: id,
      name: 'Qa Api',
      mobile,
      service_interest: 'Interior Design',
      source: 'qa-api',
      status: 'new',
      submitted_at: now,
      updated_at: now,
      page_url: `${BASE}/qa`,
      user_agent: 'api-check',
      notes: [],
      activity: [{ action: 'Lead created', timestamp: now }],
      context_label: 'QA extra key',
      budget_range: 'Not sure yet',
    });

    const created = await post('create', { lead });
    check('create stores a lead', created.status === 200 && created.body && created.body.success === true && !created.body.duplicate, `HTTP ${created.status}, ${JSON.stringify(created.body)}`);

    const listed = await list(KEY);
    const stored = listed.body && Array.isArray(listed.body.leads) ? listed.body.leads.find((l) => l.lead_id === id) : null;
    check('list with the key returns it', listed.status === 200 && !!stored, `HTTP ${listed.status}`);
    check(
      'the 21 frozen keys and the extra keys are kept intact',
      !!stored && FROZEN_KEYS.every((k) => k in stored) && stored.context_label === 'QA extra key' && stored.budget_range === 'Not sure yet' && stored.mobile === mobile,
      stored ? `${FROZEN_KEYS.filter((k) => k in stored).length}/21 frozen keys, context_label and budget_range kept` : 'not stored'
    );

    const dupMobile = await post('create', { lead: { ...lead, lead_id: `${id}-b` } });
    const afterDup = await list(KEY);
    const secondStored = afterDup.body.leads.some((l) => l.lead_id === `${id}-b`);
    check('a repeated mobile is a duplicate and stores nothing', dupMobile.body && dupMobile.body.duplicate === true && !secondStored, `${JSON.stringify(dupMobile.body)}, second record stored: ${secondStored}`);
    const dupId = await post('create', { lead: { ...lead, mobile: '' } });
    check('a repeated lead_id is a duplicate', dupId.body && dupId.body.duplicate === true, JSON.stringify(dupId.body));

    const updNoKey = await post('update', { lead_id: id, patch: { status: 'contacted' } });
    check('update without the key is refused', updNoKey.status === 401, `HTTP ${updNoKey.status}`);
    const upd = await post('update', { lead_id: id, patch: { status: 'contacted', notes: [{ text: 'api-check note', timestamp: now }] } }, KEY);
    const afterUpd = (await list(KEY)).body.leads.find((l) => l.lead_id === id);
    check('update with the key works', upd.status === 200 && afterUpd && afterUpd.status === 'contacted' && afterUpd.notes.length === 1, `HTTP ${upd.status}, status ${afterUpd && afterUpd.status}, notes ${afterUpd && afterUpd.notes.length}`);
    const updUnknown = await post('update', { lead_id: 'qa-api-none', patch: { status: 'contacted' } }, KEY);
    check('update of an unknown lead is 404', updUnknown.status === 404, `HTTP ${updUnknown.status}`);

    const delNoKey = await post('delete', { lead_ids: [id] });
    check('delete without the key is refused', delNoKey.status === 401, `HTTP ${delNoKey.status}`);
    const del = await post('delete', { lead_ids: [id] }, KEY);
    check('delete with the key works', del.status === 200 && del.body && del.body.removed === 1, `HTTP ${del.status}, ${JSON.stringify(del.body)}`);
  } catch (err) {
    check('api-check completed', false, err.message);
  } finally {
    if (KEY) {
      await post('delete', { lead_ids: [id, `${id}-b`] }, KEY).catch(() => {});
      const left = await list(KEY).catch(() => null);
      const remaining = left && left.body && Array.isArray(left.body.leads) ? left.body.leads.filter((l) => /^qa-api-/.test(l.lead_id)).length : -1;
      check('no test lead left in the store', remaining === 0, `${remaining} left`);
    }
  }
  const passed = results.filter((r) => r.ok).length;
  console.log(`\n${passed}/${results.length} checks passed`);
  process.exit(passed === results.length ? 0 : 1);
})();
