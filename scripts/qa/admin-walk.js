#!/usr/bin/env node
/* ============================================
   admin-walk.js — the whole admin panel, end to end (final QA)
   --------------------------------------------
   node scripts/qa/admin-walk.js [--base http://127.0.0.1:8080]

   Runs against the production build served by PHP (see README.md), so the
   site, /api/leads.php and the admin share one origin. It seeds 27 leads
   through the public create action (lead_id prefix `qa-walk-`, a fresh
   random block of mobiles every run) and deletes every `qa-walk-` lead at
   the end, also when a step fails. Requests to the Iconify APIs are blocked:
   the admin draws its own IN-ARCH line icons since its redesign and asks
   them nothing, so the block only guards against a regression.

   1. Login: redirects while logged out, wrong credentials refused, "remember
      me" login, /admin/login and /admin redirect to the dashboard, the
      session survives a reload and a new page, logout locks the panel again.
   2. Dashboard: the four stat cards, the 14-day trend and the status
      breakdown agree with the store; the recent table leads with the newest
      seed; Refresh; Export CSV downloads a file holding the seeds.
   3. /admin/lms: search (name, mobile), every filter, Clear All, sorting on
      every sortable column both ways, pagination 10 / 25 / 50 and next page,
      selection, bulk status (checked through the API), bulk delete (cancel,
      then confirm — checked through the API), inline status, CSV export and
      re-import (duplicates skipped), single delete (cancel, then confirm).
   4. /admin/lms/lead/:id: every field, a note and a status change (both
      checked through the API), the timeline, delete with confirm, an
      unknown id.
   5. /admin/guideline: the password gate, a wrong password, the four tabs.
   6. Cross-tab: a status change in one page reaches a second page of the
      same browser without a reload (BroadcastChannel).
   7. Polling: a lead created through the public API reaches an open
      dashboard within 17 s, without a reload.
   8. 390 × 844: the card layout of /admin/lms, a card opens its lead, and
      the detail page's mobile footer.
   9. No uncaught page errors; console errors are listed.

   Known pre-existing race: right after login (or any direct load) the
   dashboard and the leads list can render 0 leads although the store sync
   succeeded. The script reloads such a page once and records that it did.

   Credentials (admin login, leads API key) are read from .env and the
   Guidelines password from src/admin/pages/Guideline.jsx at run time. They
   are never printed: every line this script writes goes through redact(),
   and screenshots hide the signed-in user name and every typed value.

   Exit code 1 on any failed check; screenshots go to qa-artifacts/admin-walk/.
   ============================================ */

const fs = require('fs');
const path = require('path');
const { ROOT, ARTIFACTS, parseArgs, requirePlaywright, readEnv, ensureDir, trackNetwork, projectSamples } = require('./_shared');

const args = parseArgs();
const BASE = String(args.base && args.base !== true ? args.base : 'http://127.0.0.1:8080').replace(/\/$/, '');
const OUT = path.join(ARTIFACTS, 'admin-walk');
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
const BLOCKED_HOSTS = ['api.iconify.design', 'api.simplesvg.com', 'api.unisvg.com'];
const PREFIX = 'qa-walk-';
const RUN = Date.now().toString(36);
const POLL_LIMIT_MS = 17000;

// ---------- secrets (read, never printed) ----------
const env = readEnv();
const ADMIN_USER = env.REACT_APP_ADMIN_USERNAME || '';
const ADMIN_PASS = env.REACT_APP_ADMIN_PASSWORD || '';
const ADMIN_KEY = env.REACT_APP_LEADS_ADMIN_KEY || '';
const readGuidelinePassword = () => {
  try {
    const src = fs.readFileSync(path.join(ROOT, 'src', 'admin', 'pages', 'Guideline.jsx'), 'utf8');
    const m = src.match(/GUIDELINE_PASSWORD\s*=\s*(['"`])(.*?)\1/);
    return m ? m[2] : '';
  } catch (err) {
    return '';
  }
};
const GUIDE_PASS = readGuidelinePassword();
const SECRETS = [ADMIN_USER, ADMIN_PASS, ADMIN_KEY, GUIDE_PASS].filter((s) => s && s.length >= 4).sort((a, b) => b.length - a.length);

/** Strip every secret (and any admin_key query value) from a string. */
const redact = (value) => {
  let s = String(value === undefined || value === null ? '' : value);
  s = s.replace(/admin_key=[^&\s"'<>)]*/gi, 'admin_key=[redacted]');
  SECRETS.forEach((secret) => {
    s = s.split(secret).join('[redacted]');
  });
  return s;
};
const say = (text) => console.log(redact(text));
const note = (text) => say(`    · ${text}`);

// ---------- data the admin is built on ----------
const readServiceTitles = () => {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'data', 'services.js'), 'utf8');
  return [...src.matchAll(/^\s+title:\s*'([^']+)',?\s*$/gm)].map((m) => m[1]);
};
const readStatuses = () => {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'admin', 'utils', 'leadStatus.js'), 'utf8');
  return [...src.matchAll(/\{\s*value:\s*"([^"]+)",\s*label:\s*"([^"]+)"/g)].map((m) => ({ value: m[1], label: m[2] }));
};
const SERVICE_TITLES = readServiceTitles();
const INTERESTS = [...SERVICE_TITLES, 'Something else'];
const STATUSES = readStatuses();
const LABEL = Object.fromEntries(STATUSES.map((s) => [s.value, s.label]));
const KEY_OF = Object.fromEntries(STATUSES.map((s) => [s.label, s.value]));

const firstProject = (projectSamples()[0] || {}).slug || 'sample';
// Sources the public site sends (openLeadModal(...) and the *_SOURCE constants in src/).
const SOURCES = [
  'home-hero', 'home-closing', 'dock-cta', 'footer-cta', 'contact-page', 'expertise-e01', 'expertise-e04',
  'expertise-closing', 'interiors-hero', 'interiors-closing', 'portfolio-invite', 'notfound', 'studio-closing',
  `project-${firstProject}`,
];
const pagePath = (source) => {
  if (source.startsWith('home-')) return '/';
  if (source === 'dock-cta' || source === 'portfolio-invite') return '/portfolio';
  if (source === 'footer-cta' || source === 'studio-closing') return '/about';
  if (source === 'contact-page') return '/contact';
  if (source.startsWith('expertise-')) return '/expertise';
  if (source.startsWith('interiors-')) return '/interior-design';
  if (source === 'notfound') return '/old-brochure';
  return `/portfolio/${firstProject}`;
};

const FROZEN_KEYS = [
  'lead_id', 'name', 'mobile', 'email', 'organization', 'service_interest', 'state', 'message', 'source',
  'status', 'submitted_at', 'updated_at', 'page_url', 'user_agent', 'utm_source', 'utm_medium',
  'utm_campaign', 'utm_term', 'utm_content', 'notes', 'activity',
];
const NAMES = [
  'Aarav', 'Bhavna', 'Chirag', 'Devika', 'Eshan', 'Farida', 'Gaurav', 'Harini', 'Ishaan', 'Jhanvi', 'Kabir',
  'Lavanya', 'Manav', 'Nandini', 'Omkar', 'Pallavi', 'Qasim', 'Rohini', 'Sameer', 'Tanvi', 'Udayan', 'Vrinda',
  'Waqar', 'Xenia', 'Yamini', 'Zubin', 'Anvesha',
];
const ORGS = ['Ganga Realty', 'Sone Hospitality', 'Kosi Schools'];
const RICH = 12; // the seed with UTMs, an organization and a context_label
// Roles of individual seeds (indexes into the seed list; all on page 1 of the default sort).
const ROLE = { crossTab: 0, bulkStatus: [1, 2, 3], mobileSearch: 3, inline: 5, singleDelete: 6, bulkDelete: [7, 8], nameSearch: 15, detailDelete: 20 };

const rand = String(Math.floor(Math.random() * 1e7)).padStart(7, '0');
const mobileFor = (i) => `9${rand}${String(i).padStart(2, '0')}`;

const makeLead = (i, name, now) => {
  const status = STATUSES[i % STATUSES.length].value;
  const service = INTERESTS[i % INTERESTS.length];
  const source = SOURCES[i % SOURCES.length];
  const submitted = new Date(now - (i * 18 * 60 + 5) * 60 * 1000).toISOString();
  const utm = i % 4 === 0;
  const activity = [{ action: 'Lead created', status: 'new', timestamp: submitted }];
  if (status !== 'new') {
    activity.push({
      action: `Status changed from "New" to "${LABEL[status]}"`,
      status,
      timestamp: new Date(Date.parse(submitted) + 60 * 60 * 1000).toISOString(),
    });
  }
  const lead = {
    lead_id: `${PREFIX}${RUN}-${String(i).padStart(2, '0')}`,
    name,
    mobile: mobileFor(i),
    email: `${name.toLowerCase()}.walk@example.com`,
    organization: i % 3 === 0 ? ORGS[(i / 3) % ORGS.length] : '',
    service_interest: service,
    state: '',
    message: `${name} would like to talk about ${service.toLowerCase()} for a new project.`,
    source,
    status,
    submitted_at: submitted,
    updated_at: submitted,
    page_url: `${BASE}${pagePath(source)}`,
    user_agent: 'Mozilla/5.0 (X11; Linux x86_64) admin-walk QA seed',
    utm_source: utm ? 'google' : '',
    utm_medium: utm ? 'cpc' : '',
    utm_campaign: utm ? `walkcampaign${i}` : '',
    utm_term: utm ? 'architect patna' : '',
    utm_content: utm ? `textad${i}` : '',
    notes: [],
    activity,
  };
  if (i === RICH) lead.context_label = 'Studio';
  return lead;
};

// ---------- a model of leadService.js, to compute what the UI must show ----------
const byDateDesc = (leads) => [...leads].sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));

const filterLeads = (all, f = {}) => {
  let leads = [...all];
  if (f.search) {
    const q = f.search.toLowerCase();
    leads = leads.filter(
      (l) =>
        (l.name || '').toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q) ||
        (l.mobile || '').includes(q) ||
        (l.organization || '').toLowerCase().includes(q) ||
        (l.service_interest || '').toLowerCase().includes(q) ||
        (l.state || '').toLowerCase().includes(q)
    );
  }
  if (f.status) leads = leads.filter((l) => (l.status || 'new') === f.status);
  if (f.interest) leads = leads.filter((l) => (l.service_interest || '') === f.interest);
  if (f.source) leads = leads.filter((l) => l.source === f.source);
  // A date field's "YYYY-MM-DD" is a calendar day in the browser's time zone
  // (the page runs in this machine's, TZ below), as getLeads() reads it since
  // the website check of 30 November 2026 — not UTC midnight.
  const localDay = (value) => {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  if (f.startDate) {
    const start = localDay(f.startDate);
    leads = leads.filter((l) => new Date(l.submitted_at) >= start);
  }
  if (f.endDate) {
    const end = localDay(f.endDate);
    end.setHours(23, 59, 59, 999);
    leads = leads.filter((l) => new Date(l.submitted_at) <= end);
  }
  return byDateDesc(leads);
};

const sortLeads = (leads, orderBy, order) =>
  [...leads].sort((a, b) => {
    let av = a[orderBy] || '';
    let bv = b[orderBy] || '';
    if (orderBy === 'submitted_at') {
      av = new Date(av).getTime();
      bv = new Date(bv).getTime();
    } else {
      av = String(av).toLowerCase();
      bv = String(bv).toLowerCase();
    }
    if (av < bv) return order === 'asc' ? -1 : 1;
    if (av > bv) return order === 'asc' ? 1 : -1;
    return 0;
  });

const statsOf = (leads, now = new Date()) => {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  weekStart.setHours(0, 0, 0, 0);
  const total = leads.length;
  const converted = leads.filter((l) => l.status === 'completed').length;
  const trend = [];
  for (let i = 13; i >= 0; i -= 1) {
    const dayStart = new Date(today);
    dayStart.setDate(today.getDate() - i);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayStart.getDate() + 1);
    trend.push(leads.filter((l) => new Date(l.submitted_at) >= dayStart && new Date(l.submitted_at) < dayEnd).length);
  }
  return {
    total,
    newToday: leads.filter((l) => new Date(l.submitted_at) >= today).length,
    week: leads.filter((l) => new Date(l.submitted_at) >= weekStart).length,
    conversion: `${total > 0 ? ((converted / total) * 100).toFixed(1) : '0'}%`,
    trend,
    breakdown: STATUSES.map((s) => ({ label: s.label, count: leads.filter((l) => (l.status || 'new') === s.value).length })),
    newest: byDateDesc(leads)[0],
  };
};

// ---------- results ----------
const results = [];
const races = [];
const pageErrors = [];
const consoleErrors = [];

const shotName = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
// Hide the signed-in user name / initial and every typed value before any screenshot.
const HIDE_CSS =
  '[class*="AdminTopbar_userName__"],[class*="AdminTopbar_mobileUserName__"],[class*="AdminTopbar_userAvatar__"]{visibility:hidden !important}' +
  'input,textarea{color:transparent !important;-webkit-text-security:disc !important}';
const shot = async (page, name) => {
  if (!page || page.isClosed()) return;
  try {
    ensureDir(OUT);
    await page.addStyleTag({ content: HIDE_CSS });
    await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });
  } catch (err) {
    /* best effort */
  }
};

const check = async (label, ok, evidence = '', page = null) => {
  results.push({ label, ok: Boolean(ok) });
  say(`${ok ? '  ✓' : '  ✗'} ${label}${evidence !== '' ? ` — ${evidence}` : ''}`);
  if (!ok && page) await shot(page, `fail-${String(results.length).padStart(2, '0')}-${shotName(label)}`);
  return Boolean(ok);
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** Re-run fn until ok(value) or the timeout; resolves to { ok, value, ms }. */
const poll = async (fn, ok, { timeout = 6000, interval = 150 } = {}) => {
  const start = Date.now();
  let value;
  for (;;) {
    try {
      value = await fn();
    } catch (err) {
      value = undefined;
    }
    if (ok(value)) return { ok: true, value, ms: Date.now() - start };
    if (Date.now() - start > timeout) return { ok: false, value, ms: Date.now() - start };
    await sleep(interval);
  }
};

// ---------- leads API ----------
const apiUrl = `${BASE}/api/leads.php`;
const api = async (action, { method = 'GET', body, key = true } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (key) headers['X-Admin-Key'] = ADMIN_KEY;
  const res = await fetch(`${apiUrl}?action=${action}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};
const apiLeads = async () => {
  const r = await api('list');
  if (r.status !== 200 || !Array.isArray(r.data.leads)) throw new Error(`list action answered ${r.status}`);
  return r.data.leads;
};
const apiWait = (pred, timeout = 8000) => poll(apiLeads, (leads) => Array.isArray(leads) && pred(leads), { timeout, interval: 300 });
const find = (leads, id) => (leads || []).find((l) => l.lead_id === id);

// ---------- page helpers ----------
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const watchPage = (page, tag) => {
  page.setDefaultTimeout(15000);
  page.on('pageerror', (err) => pageErrors.push(`${tag} ${page.url().replace(BASE, '')}: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const where = (msg.location() && msg.location().url) || '';
    let host = '';
    try {
      host = new URL(where).hostname;
    } catch (err) {
      host = '';
    }
    const text = msg.text();
    if (BLOCKED_HOSTS.includes(host) || BLOCKED_HOSTS.some((h) => text.includes(h))) return; // caused by our blocking
    consoleErrors.push(`${tag} ${page.url().replace(BASE, '')}: ${text}${where ? ` (${where.replace(BASE, '')})` : ''}`);
  });
  return page;
};

const newContext = async (browser, viewport, extra = {}) => {
  const mobile = viewport.width < 768;
  const context = await browser.newContext({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    timezoneId: TZ,
    acceptDownloads: true,
    ...extra,
  });
  await context.route((url) => BLOCKED_HOSTS.includes(url.hostname), (route) => route.abort('blockedbyclient'));
  return context;
};

const heading = (page, name) => page.getByRole('heading', { name, exact: true });

// Dashboard
const dashStats = (page) =>
  page.evaluate(() => {
    const out = {};
    document.querySelectorAll('[class*="Dashboard_statCard__"]').forEach((card) => {
      const label = card.querySelector('[class*="Dashboard_statLabel__"]');
      const value = card.querySelector('[class*="Dashboard_statValue__"]');
      if (label && value) out[label.textContent.trim()] = value.textContent.trim();
    });
    return out;
  });
const dashTotal = async (page) => {
  const s = await dashStats(page);
  return s['Total Enquiries'] === undefined ? null : Number(s['Total Enquiries']);
};

/**
 * Open (or reload into) the dashboard and wait for the stored total. If it
 * stays wrong — the known race renders 0 leads — reload once and record it.
 */
const settleDashboard = async (page, how, { navigate = true } = {}) => {
  const expected = (await apiLeads()).length;
  if (navigate) await page.goto(`${BASE}/admin/dashboard`);
  await page.locator('[class*="Dashboard_statCard__"]').first().waitFor();
  let r = await poll(() => dashTotal(page), (v) => v === expected, { timeout: 6000 });
  let raced = false;
  if (!r.ok) {
    raced = true;
    races.push(`dashboard (${how}): showed ${r.value} of ${expected} stored leads — reloaded once`);
    await page.reload();
    await page.locator('[class*="Dashboard_statCard__"]').first().waitFor();
    r = await poll(() => dashTotal(page), (v) => v === expected, { timeout: 6000 });
  }
  return { ok: r.ok, value: r.value, expected, raced };
};

// Leads list
const TABLE = '[class*="LeadManagement_desktopTable__"]';
const lmsRows = (page) => page.locator(`${TABLE} tbody tr`);
const rowByName = (page, name) => lmsRows(page).filter({ has: page.getByText(name, { exact: true }) });
const lmsCount = (page) =>
  page.evaluate(() => {
    const empty = [...document.querySelectorAll('p')].some((p) => p.textContent.trim() === 'No enquiry leads found');
    if (empty) return 0;
    const el = document.querySelector('.MuiTablePagination-displayedRows');
    if (!el) return null;
    const m = el.textContent.match(/of\s+(\d+)/);
    return m ? Number(m[1]) : null;
  });
const displayedRows = (page) => page.locator('.MuiTablePagination-displayedRows').first().innerText();
const firstRowName = (page) => lmsRows(page).first().locator('td').nth(1).innerText();
const waitCount = (page, expected, timeout = 6000) => poll(() => lmsCount(page), (v) => v === expected, { timeout });

const openLms = async (page, how) => {
  const expected = (await apiLeads()).length;
  await page.goto(`${BASE}/admin/lms`);
  await heading(page, 'Enquiry Leads').waitFor();
  let r = await waitCount(page, expected);
  let raced = false;
  if (!r.ok) {
    raced = true;
    races.push(`leads list (${how}): showed ${r.value} of ${expected} stored leads — reloaded once`);
    await page.reload();
    await heading(page, 'Enquiry Leads').waitFor();
    r = await waitCount(page, expected);
  }
  return { ok: r.ok, value: r.value, expected, raced };
};

/** An MUI filter select, found by its visible label (it has no accessible name). */
const filterSelect = (page, label) =>
  page
    .locator('.MuiFormControl-root')
    .filter({ has: page.locator('label', { hasText: new RegExp(`^${escapeRe(label)}$`) }) })
    .getByRole('combobox');

const choose = async (page, combo, optionName) => {
  await combo.click();
  const listbox = page.getByRole('listbox');
  await listbox.waitFor({ state: 'visible' });
  await listbox.getByRole('option', { name: optionName, exact: true }).click();
  await listbox.waitFor({ state: 'detached' });
};

const optionsOf = async (page, combo) => {
  await combo.click();
  const listbox = page.getByRole('listbox');
  await listbox.waitFor({ state: 'visible' });
  const texts = (await listbox.getByRole('option').allInnerTexts()).map((t) => t.trim());
  await page.keyboard.press('Escape');
  await listbox.waitFor({ state: 'detached' });
  return texts;
};

const snackbar = (page, text) => page.locator('.MuiSnackbar-root').filter({ hasText: text });
const seen = (locator, timeout = 6000) => locator.first().waitFor({ state: 'visible', timeout }).then(() => true, () => false);
const gone = (locator, timeout = 6000) => locator.first().waitFor({ state: 'detached', timeout }).then(() => true, () => false);

const clearAll = async (page) => {
  await page.locator('.MuiChip-root').filter({ hasText: /^Clear All$/ }).click();
  await gone(page.locator('[class*="LeadManagement_filterChips__"]'));
};

const download = async (page, trigger, file) => {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), trigger()]);
  ensureDir(OUT);
  const target = path.join(OUT, file);
  await dl.saveAs(target);
  return { name: dl.suggestedFilename(), text: fs.readFileSync(target, 'utf8'), path: target };
};

// ============================================
const main = async () => {
  const { chromium } = requirePlaywright();
  say(`admin-walk · ${BASE} · run ${RUN} · ${TZ}`);
  // Failure screenshots describe one run: drop the previous run's.
  if (fs.existsSync(OUT)) fs.readdirSync(OUT).filter((f) => /^fail-.*\.png$/.test(f)).forEach((f) => fs.unlinkSync(path.join(OUT, f)));

  const browser = await chromium.launch();
  const seeded = new Set();
  const seedMobiles = new Set();
  let seeds = [];
  let section = '';
  let current = null; // the page a failed section screenshots

  const run = async (title, fn) => {
    section = title;
    say(`\n${title}`);
    try {
      await fn();
    } catch (err) {
      await check(`${title}: the steps ran to the end`, false, err.message.split('\n')[0], current);
    }
  };

  try {
    // ---------- 0. Seed ----------
    await run('Seed', async () => {
      if (!ADMIN_KEY || !ADMIN_USER || !ADMIN_PASS) throw new Error('admin credentials / leads key missing from .env');
      await check('the seven service titles are read from src/data/services.js', SERVICE_TITLES.length === 7, `${SERVICE_TITLES.length} titles`);
      const before = await apiLeads();
      const stale = before.filter((l) => String(l.lead_id || '').startsWith(PREFIX)).map((l) => l.lead_id);
      if (stale.length) {
        await api('delete', { method: 'POST', body: { lead_ids: stale } });
        note(`removed ${stale.length} ${PREFIX} lead(s) left by an earlier run`);
      }
      const now = Date.now();
      seeds = NAMES.map((name, i) => makeLead(i, name, now));
      let stored = 0;
      let dup = 0;
      for (const lead of seeds) {
        const r = await api('create', { method: 'POST', body: { lead }, key: false });
        if (r.status === 200 && r.data.success && !r.data.duplicate) {
          stored += 1;
          seeded.add(lead.lead_id);
        } else if (r.data.duplicate) dup += 1;
        seedMobiles.add(lead.mobile);
      }
      const keysOk = seeds.every((l) => {
        const extra = Object.keys(l).filter((k) => !FROZEN_KEYS.includes(k));
        return FROZEN_KEYS.every((k) => k in l) && extra.every((k) => k === 'context_label');
      });
      const listed = await apiLeads();
      const others = listed.filter((l) => !seeded.has(l.lead_id)).length;
      await check(
        `${seeds.length} leads seeded through the public create action`,
        stored === seeds.length && keysOk,
        `${stored} stored, ${dup} duplicate; ${new Set(seeds.map((s) => s.source)).size} sources, ${new Set(seeds.map((s) => s.service_interest)).size} interests, ${new Set(seeds.map((s) => s.status)).size} statuses, one with context_label; store holds ${listed.length} (${others} other)`
      );
      if (stored !== seeds.length) throw new Error('seeding failed');
    });
    if (seeded.size !== NAMES.length) throw new Error('seeding failed — nothing else can be checked');

    // ---------- 1. Login ----------
    const ctx = await newContext(browser, DESKTOP);
    const page = watchPage(await ctx.newPage(), 'desktop');
    current = page;

    const login = async (p, remember) => {
      await p.locator('#username').fill(ADMIN_USER);
      await p.locator('#password').fill(ADMIN_PASS);
      if (remember) await p.locator('#remember').check();
      await p.locator('button[type="submit"]').click();
      await p.waitForURL(/\/admin\/dashboard$/, { timeout: 10000 });
    };

    await run('Login', async () => {
      await page.goto(`${BASE}/admin`);
      const redirected = await page.waitForURL(/\/admin\/login$/, { timeout: 10000 }).then(() => true, () => false);
      await page.locator('#username').waitFor();
      await check('/admin while logged out redirects to /admin/login', redirected, page.url().replace(BASE, ''), page);

      await page.locator('#username').fill('qa-walk-nobody');
      await page.locator('#password').fill('qa-walk-wrong-password');
      await page.locator('button[type="submit"]').click();
      const error = page.getByText('Invalid username or password');
      const refused = await seen(error);
      await check('wrong credentials show an error and stay on login', refused && /\/admin\/login$/.test(page.url()), refused ? `"${(await error.innerText()).trim()}"` : 'no error shown', page);

      await login(page, true);
      const auth = await page.evaluate(() => {
        try {
          const a = JSON.parse(localStorage.getItem('admin_auth'));
          return { rememberMe: a.rememberMe, hours: Math.round((a.expiresAt - a.loginTime) / 3600000) };
        } catch (err) {
          return null;
        }
      });
      await check('right credentials with "remember me" land on /admin/dashboard', /\/admin\/dashboard$/.test(page.url()) && auth && auth.rememberMe === true, `${page.url().replace(BASE, '')}, stored session rememberMe=${auth && auth.rememberMe}, ${auth && auth.hours} h`, page);
      const first = await settleDashboard(page, 'right after login', { navigate: false });
      await check('the dashboard shows the stored leads after login', first.ok, `total ${first.value} of ${first.expected}${first.raced ? ' (after one reload — race)' : ''}`, page);

      await page.goto(`${BASE}/admin/login`);
      const fromLogin = await page.waitForURL(/\/admin\/dashboard$/, { timeout: 10000 }).then(() => true, () => false);
      await check('/admin/login while logged in redirects to the dashboard', fromLogin, page.url().replace(BASE, ''), page);

      await page.goto(`${BASE}/admin`);
      const fromRoot = await page.waitForURL(/\/admin\/dashboard$/, { timeout: 10000 }).then(() => true, () => false);
      await check('/admin → /admin/dashboard', fromRoot, page.url().replace(BASE, ''), page);

      await page.reload();
      await page.locator('[class*="Dashboard_statCard__"]').first().waitFor();
      const afterReload = /\/admin\/dashboard$/.test(page.url());
      const other = watchPage(await ctx.newPage(), 'desktop-2');
      await other.goto(`${BASE}/admin/lms`);
      const inOther = await heading(other, 'Enquiry Leads').waitFor().then(() => /\/admin\/lms$/.test(other.url()), () => false);
      await check('the session persists after a reload and in a new page of the context', afterReload && inOther, `reload → ${page.url().replace(BASE, '')}; new page → ${other.url().replace(BASE, '')}`, page);
      await other.close();

      await page.getByRole('button', { name: /log ?out/i }).first().click();
      const out = await page.waitForURL(/\/admin\/login$/, { timeout: 10000 }).then(() => true, () => false);
      const locked = [];
      for (const route of ['/admin/lms', '/admin/dashboard', `/admin/lms/lead/${seeds[0].lead_id}`]) {
        await page.goto(`${BASE}${route}`);
        const back = await page.waitForURL(/\/admin\/login$/, { timeout: 10000 }).then(() => true, () => false);
        locked.push(`${route.replace(seeds[0].lead_id, ':id')} ${back ? '→ login' : `stayed (${page.url().replace(BASE, '')})`}`);
      }
      const stored = await page.evaluate(() => localStorage.getItem('admin_auth'));
      await check('logout returns to login and protected URLs redirect again', out && locked.every((l) => l.endsWith('→ login')) && stored === null, locked.join('; '), page);

      await page.locator('#username').waitFor();
      await login(page, false);
    });

    // ---------- 2. Dashboard ----------
    await run('Dashboard', async () => {
      const settled = await settleDashboard(page, 'after the second login', { navigate: false });
      const leads = await apiLeads();
      const exp = statsOf(leads);
      const shown = await dashStats(page);
      const pairs = [
        ['Total Enquiries', String(exp.total)],
        ['New Today', String(exp.newToday)],
        ['This Week', String(exp.week)],
        ['Conversion Rate', exp.conversion],
      ];
      const wrong = pairs.filter(([label, value]) => shown[label] !== value);
      await check(
        'the four stat cards agree with the store (every seed counted)',
        settled.ok && !wrong.length && leads.filter((l) => String(l.lead_id).startsWith(PREFIX)).length === seeds.length,
        pairs.map(([label, value]) => `${label} ${shown[label]}${shown[label] === value ? '' : ` (expected ${value})`}`).join(', ') + (settled.raced ? ' — after one reload (race)' : ''),
        page
      );

      const trend = await page.evaluate(() => {
        const svg = document.querySelector('svg[aria-label="Enquiries received over the last 14 days"]');
        if (!svg) return null;
        const bars = [...svg.querySelectorAll('rect')].map((r) => {
          const t = r.querySelector('title');
          const m = t && t.textContent.match(/:\s*(\d+)/);
          return m ? Number(m[1]) : null;
        });
        const card = svg.closest('[class*="Dashboard_insightCard__"]');
        const meta = card && card.querySelector('[class*="Dashboard_insightMeta__"]');
        return { bars, meta: meta ? meta.textContent.trim() : '' };
      });
      const expTrendTotal = exp.trend.reduce((a, b) => a + b, 0);
      await check(
        'the 14-day trend renders and matches the seeds',
        trend && trend.bars.length === 14 && JSON.stringify(trend.bars) === JSON.stringify(exp.trend) && trend.meta === `${expTrendTotal} in last 14 days`,
        trend ? `${trend.bars.length} bars [${trend.bars.join(' ')}], "${trend.meta}"` : 'no trend chart',
        page
      );

      const breakdown = await page.evaluate(() =>
        [...document.querySelectorAll('[class*="Dashboard_legendItem__"]')].map((el) => ({
          label: (el.querySelector('[class*="Dashboard_legendLabel__"]') || {}).textContent,
          count: Number((el.querySelector('[class*="Dashboard_legendCount__"]') || {}).textContent),
        }))
      );
      const segments = await page.locator('[class*="Dashboard_breakdownSegment__"]').count();
      const expSegments = exp.breakdown.filter((b) => b.count > 0).length;
      await check(
        'the status breakdown renders and matches the seeds',
        JSON.stringify(breakdown) === JSON.stringify(exp.breakdown) && segments === expSegments,
        `${breakdown.map((b) => `${b.label} ${b.count}`).join(', ')}; ${segments} bar segments`,
        page
      );

      const recentRows = page.locator('[class*="Dashboard_recentTable__"] tbody tr');
      const recentCount = await recentRows.count();
      const recentFirst = recentCount ? (await recentRows.first().locator('td').first().innerText()).trim() : '';
      await check('the recent enquiries table shows the newest seed first', recentFirst === exp.newest.name && recentCount === Math.min(5, exp.total), `${recentCount} rows, first "${recentFirst}"`, page);

      await page.getByRole('button', { name: 'Refresh enquiries' }).click();
      const refreshed = snackbar(page, /^Refreshed/);
      const refreshedOk = await seen(refreshed);
      const afterRefresh = await dashTotal(page);
      await check('the refresh button re-syncs', refreshedOk && afterRefresh === exp.total, refreshedOk ? `"${(await refreshed.first().innerText()).trim()}", total ${afterRefresh}` : 'no snackbar', page);

      const csv = await download(page, () => page.getByRole('button', { name: /export csv/i }).click(), 'dashboard-export.csv');
      // The file opens with a UTF-8 byte-order mark (so Excel reads it as
      // UTF-8; website check, 30 November 2026), then the header.
      const bom = csv.text.startsWith('\uFEFF');
      const lines = csv.text.replace(/^\uFEFF/, '').split('\n').filter((l) => l.trim());
      const header = lines[0] || '';
      const seedLine = lines.find((l) => l.startsWith(`${seeds[0].lead_id},`)) || '';
      await check(
        'Export CSV downloads a file whose rows include the seeds',
        bom && header.startsWith('Lead ID,Name,Mobile') && header.endsWith(',Notes,Message') && lines.length - 1 === exp.total && seedLine.includes(seeds[0].mobile) && seeds.every((s) => lines.some((l) => l.startsWith(`${s.lead_id},`))),
        `${csv.name}: ${lines.length - 1} rows, ${seeds.filter((s) => lines.some((l) => l.startsWith(`${s.lead_id},`))).length}/${seeds.length} seeds, UTF-8 BOM ${bom ? 'yes' : 'no'}, last column ${header.split(',').pop()}`,
        page
      );
      await shot(page, 'dashboard');

      // ---------- 7. Polling (here, while the dashboard is open) ----------
      say('\nPolling');
      await page.bringToFront();
      const before = await dashTotal(page);
      let navigations = 0;
      const onNav = (frame) => {
        if (frame === page.mainFrame()) navigations += 1;
      };
      page.on('framenavigated', onNav);
      const t = new Date().toISOString();
      const pollLead = {
        lead_id: `${PREFIX}${RUN}-poll`,
        name: 'Prerna',
        mobile: mobileFor(90),
        email: 'prerna.walk@example.com',
        organization: '',
        service_interest: SERVICE_TITLES[1],
        state: '',
        message: 'Created through the public API while the dashboard was open.',
        source: 'dock-cta',
        status: 'new',
        submitted_at: t,
        updated_at: t,
        page_url: `${BASE}/portfolio`,
        user_agent: 'Mozilla/5.0 (X11; Linux x86_64) admin-walk QA seed',
        utm_source: '',
        utm_medium: '',
        utm_campaign: '',
        utm_term: '',
        utm_content: '',
        notes: [],
        activity: [{ action: 'Lead created', status: 'new', timestamp: t }],
      };
      seedMobiles.add(pollLead.mobile);
      const created = await api('create', { method: 'POST', body: { lead: pollLead }, key: false });
      if (created.status === 200 && !created.data.duplicate) seeded.add(pollLead.lead_id);
      const grew = await poll(() => dashTotal(page), (v) => v === before + 1, { timeout: POLL_LIMIT_MS, interval: 250 });
      page.off('framenavigated', onNav);
      await check(
        `a lead created through the public API reaches the open dashboard within ${POLL_LIMIT_MS / 1000} s, no reload`,
        created.status === 200 && !created.data.duplicate && grew.ok && navigations === 0,
        `total ${before} → ${grew.value} after ${(grew.ms / 1000).toFixed(1)} s, ${navigations} navigations`,
        page
      );
    });

    // ---------- 3. Leads list ----------
    await run('Leads list (/admin/lms)', async () => {
      await page.getByRole('link', { name: 'Leads', exact: true }).click();
      await page.waitForURL(/\/admin\/lms$/);
      await heading(page, 'Enquiry Leads').waitFor();
      let all = await apiLeads();
      let opened = await waitCount(page, all.length);
      if (!opened.ok) {
        races.push(`leads list (from the nav link): showed ${opened.value} of ${all.length} — reloaded once`);
        opened = await openLms(page, 'reload after nav link');
      }
      await check('the list opens with every stored lead', opened.ok, `${await displayedRows(page)} (store ${all.length})`, page);

      // Search
      const search = page.getByPlaceholder(/^Search by name/);
      const byName = seeds[ROLE.nameSearch];
      await search.fill(byName.name);
      const expName = filterLeads(all, { search: byName.name });
      const nameRes = await waitCount(page, expName.length);
      const nameFirst = nameRes.ok ? await firstRowName(page) : '';
      await check('search by name narrows the rows', nameRes.ok && expName.length < all.length && nameFirst === byName.name, `"${byName.name}" → ${nameRes.value} row(s), first "${nameFirst}"`, page);
      const byMobile = seeds[ROLE.mobileSearch];
      await search.fill(byMobile.mobile);
      const mobRes = await waitCount(page, 1);
      const mobFirst = mobRes.ok ? await firstRowName(page) : '';
      await check('search by mobile narrows the rows', mobRes.ok && mobFirst === byMobile.name, `${byMobile.mobile} → ${mobRes.value} row(s), "${mobFirst}"`, page);
      await search.fill('');
      await waitCount(page, all.length);

      // Status filter
      const statusLabel = 'Proposal Sent';
      await choose(page, filterSelect(page, 'Status'), statusLabel);
      const expStatus = filterLeads(all, { status: KEY_OF[statusLabel] }).length;
      const stRes = await waitCount(page, expStatus);
      const stCells = await lmsRows(page).getByRole('combobox').allInnerTexts();
      await check('Status filter narrows to one status', stRes.ok && expStatus > 0 && stCells.every((c) => c.trim() === statusLabel), `${statusLabel} → ${stRes.value} (expected ${expStatus})`, page);
      await clearAll(page);
      await waitCount(page, all.length);

      // Interested In
      const interestCombo = filterSelect(page, 'Interested In');
      const offered = await optionsOf(page, interestCombo);
      const missingInterests = INTERESTS.filter((i) => !offered.includes(i));
      await check('Interested In offers the seven service titles and "Something else"', !missingInterests.length, missingInterests.length ? `missing: ${missingInterests.join(' | ')}` : `${offered.length - 1} options`, page);
      const interestCounts = [];
      let interestOk = true;
      for (const interest of INTERESTS) {
        await choose(page, interestCombo, interest);
        const expI = filterLeads(all, { interest }).length;
        const r = await waitCount(page, expI);
        interestCounts.push(`${interest.split(' ')[0]} ${r.value}${r.ok ? '' : `≠${expI}`}`);
        if (!r.ok || expI === 0) interestOk = false;
      }
      await check('each Interested In value filters to its seeds', interestOk, interestCounts.join(', '), page);
      await clearAll(page);
      await waitCount(page, all.length);

      // Source
      const sourceCombo = filterSelect(page, 'Source');
      const sources = await optionsOf(page, sourceCombo);
      const missingSources = SOURCES.filter((s) => !sources.includes(s));
      await check('Source offers every seeded source key', !missingSources.length, missingSources.length ? `missing: ${missingSources.join(', ')}` : `${SOURCES.length} seeded keys offered (${sources.length - 1} options)`, page);
      const pickSource = 'expertise-e01';
      await choose(page, sourceCombo, pickSource);
      const expSrc = filterLeads(all, { source: pickSource }).length;
      const srcRes = await waitCount(page, expSrc);
      await check('picking a source narrows to its seeds', srcRes.ok && expSrc > 0, `${pickSource} → ${srcRes.value} (expected ${expSrc})`, page);
      await clearAll(page);
      await waitCount(page, all.length);

      // Date range — a custom range that excludes the older seeds
      const day = (offset) => {
        const d = new Date();
        d.setDate(d.getDate() + offset);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      };
      const from = day(-7);
      const to = day(0);
      await choose(page, filterSelect(page, 'Date Range'), 'Custom Range');
      await page.getByLabel('Start Date').fill(from);
      await page.getByLabel('End Date').fill(to);
      const expDate = filterLeads(all, { startDate: from, endDate: to }).length;
      const dateRes = await waitCount(page, expDate);
      await check('a custom date range excludes the older seeds', dateRes.ok && expDate > 0 && expDate < all.length, `${from} → ${to}: ${dateRes.value} of ${all.length} (expected ${expDate})`, page);
      await choose(page, filterSelect(page, 'Date Range'), 'This Week');
      const now = new Date();
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay());
      weekStart.setHours(0, 0, 0, 0);
      const expWeek = all.filter((l) => new Date(l.submitted_at) >= weekStart).length;
      const weekRes = await waitCount(page, expWeek);
      await check('"This Week" keeps only this week\'s seeds', weekRes.ok && expWeek < all.length, `${weekRes.value} (expected ${expWeek})`, page);

      // Clear all, with several filters at once
      await search.fill('walk');
      await choose(page, filterSelect(page, 'Status'), 'New');
      await choose(page, filterSelect(page, 'Source'), 'dock-cta');
      const chipsBefore = await page.locator('[class*="LeadManagement_filterChips__"] .MuiChip-root').count();
      await clearAll(page);
      const cleared = await waitCount(page, all.length);
      const values = {
        search: await search.inputValue(),
        status: (await filterSelect(page, 'Status').innerText()).trim(),
        interest: (await filterSelect(page, 'Interested In').innerText()).trim(),
        source: (await filterSelect(page, 'Source').innerText()).trim(),
        date: (await filterSelect(page, 'Date Range').innerText()).trim(),
      };
      await check(
        'Clear All resets search and every filter',
        cleared.ok && values.search === '' && values.status === 'All Status' && values.interest === 'All Interests' && values.source === 'All Sources' && values.date === 'All Time' && (await page.getByLabel('Start Date').count()) === 0,
        `${chipsBefore} chips → ${cleared.value} rows; ${values.status} / ${values.interest} / ${values.source} / ${values.date}`,
        page
      );

      // Sorting — every sortable column, both directions
      const COLUMNS = [
        ['Name', 'name'], ['Mobile', 'mobile'], ['Email', 'email'], ['Organization', 'organization'],
        ['Interested In', 'service_interest'], ['Source', 'source'], ['Status', 'status'], ['Date', 'submitted_at'],
      ];
      const base = filterLeads(all, {});
      let orderBy = 'submitted_at';
      let order = 'desc';
      for (const [label, key] of COLUMNS) {
        const header = page.locator(`${TABLE} thead .MuiTableSortLabel-root`).filter({ hasText: new RegExp(`^${escapeRe(label)}$`, 'i') });
        const seenNames = [];
        let ok = true;
        for (let click = 0; click < 2; click += 1) {
          if (orderBy === key) order = order === 'asc' ? 'desc' : 'asc';
          else {
            orderBy = key;
            order = 'asc';
          }
          await header.click();
          const want = sortLeads(base, orderBy, order)[0].name;
          const r = await poll(() => firstRowName(page), (v) => v === want, { timeout: 4000 });
          seenNames.push(`${order === 'asc' ? '↑' : '↓'} ${r.value}${r.ok ? '' : ` (expected ${want})`}`);
          if (!r.ok) ok = false;
        }
        await check(`sort by ${label} both ways`, ok, seenNames.join(', '), page);
      }

      // Pagination
      const total = all.length;
      const rowsNow = () => lmsRows(page).count();
      const perPage = page.locator('.MuiTablePagination-root').getByRole('combobox');
      const next = page.getByRole('button', { name: 'Go to next page' });
      const pag = [];
      let pagOk = true;
      for (const size of [10, 25, 50]) {
        if (size !== 10 || (await perPage.innerText()).trim() !== '10') await choose(page, perPage, String(size));
        const r1 = await poll(rowsNow, (v) => v === Math.min(size, total), { timeout: 4000 });
        const text1 = await displayedRows(page);
        const nextEnabled = await next.isEnabled();
        let part = `${size}: ${r1.value} rows "${text1}"`;
        if (!r1.ok || text1 !== `1–${Math.min(size, total)} of ${total}`) pagOk = false;
        if (total > size) {
          await next.click();
          const want = Math.min(size, total - size);
          const r2 = await poll(rowsNow, (v) => v === want, { timeout: 4000 });
          const text2 = await displayedRows(page);
          part += `, next ${r2.value} rows "${text2}"`;
          if (!r2.ok || text2 !== `${size + 1}–${size + want} of ${total}`) pagOk = false;
          await page.getByRole('button', { name: 'Go to previous page' }).click();
          await poll(rowsNow, (v) => v === Math.min(size, total), { timeout: 4000 });
        } else {
          part += ', next disabled';
          if (nextEnabled) pagOk = false;
        }
        pag.push(part);
      }
      await check('pagination 10 / 25 / 50 and next page', pagOk, pag.join('; '), page);
      await choose(page, perPage, '10');
      await poll(rowsNow, (v) => v === Math.min(10, total), { timeout: 4000 });

      // Selection
      const bulkBar = page.locator('[class*="LeadManagement_bulkBar__"]');
      await lmsRows(page).first().locator('input[type="checkbox"]').check();
      const one = (await seen(bulkBar)) ? (await bulkBar.innerText()).split('\n')[0].trim() : '';
      const selectAll = page.locator(`${TABLE} thead input[type="checkbox"]`);
      await selectAll.click();
      const allText = (await bulkBar.innerText()).split('\n')[0].trim();
      const checkedRows = await lmsRows(page).locator('input[type="checkbox"]:checked').count();
      await selectAll.click();
      const cleared2 = await gone(bulkBar);
      await check('row selection and select-all', one === '1 lead selected' && allText === '10 leads selected' && checkedRows === 10 && cleared2, `"${one}", "${allText}" (${checkedRows} checked), unselected → bar ${cleared2 ? 'gone' : 'still shown'}`, page);

      // Bulk status change: a few chosen rows, then a whole page (select-all), as admins use it.
      // Each update request's HTTP status is recorded as evidence; the API list is the judge.
      const bulkChange = async (targets, label, select) => {
        const statuses = [];
        const onUpdate = (res) => {
          if (/[?&]action=update\b/.test(res.url()) && res.request().method() === 'POST') statuses.push(res.status());
        };
        page.on('response', onUpdate);
        const since = new Date(Date.now() - 1000).toISOString();
        // Stored = the status AND this change's own activity entry are on the server copy
        // (a lead that already had the status must not pass on a dropped request).
        const landed = (lead) =>
          Boolean(lead) &&
          lead.status === KEY_OF[label] &&
          (lead.activity || []).some((a) => a.status === KEY_OF[label] && a.timestamp >= since && a.action.endsWith(`to "${label}"`));
        try {
          await select();
          await bulkBar.getByRole('button', { name: /change status/i }).click();
          const menu = page.getByRole('menu');
          await menu.waitFor({ state: 'visible' });
          await menu.getByRole('menuitem', { name: label, exact: true }).click();
          await menu.waitFor({ state: 'detached' });
          const snack = await seen(snackbar(page, `Updated ${targets.length} leads to "${label}"`));
          const ui = await poll(
            async () => Promise.all(targets.map(async (t) => (await rowByName(page, t.name).getByRole('combobox').innerText()).trim())),
            (v) => v.every((x) => x === label),
            { timeout: 4000 }
          );
          const stored = await apiWait((leads) => targets.every((t) => landed(find(leads, t.lead_id))));
          await poll(async () => statuses.length, (n) => n >= targets.length, { timeout: 3000 });
          const lost = targets.filter((t) => !landed(find(stored.value, t.lead_id))).map((t) => t.name);
          const allOk = statuses.length === targets.length && statuses.every((c) => c >= 200 && c < 300);
          const codes = Object.entries(statuses.reduce((acc, c) => ({ ...acc, [c]: (acc[c] || 0) + 1 }), {})).map(([c, n]) => `${n}×${c}`).join(' ');
          return {
            ok: snack && ui.ok && stored.ok && allOk,
            evidence: `UI ${ui.ok ? `all ${targets.length} "${label}"` : `[${(ui.value || []).join(', ')}]`}; ${statuses.length} update requests (${codes || 'none'}); API ${targets.length - lost.length}/${targets.length} stored${lost.length ? `, lost: ${lost.join(', ')} (after ${(stored.ms / 1000).toFixed(1)} s)` : ''}`,
          };
        } finally {
          page.off('response', onUpdate);
        }
      };
      const few = ROLE.bulkStatus.map((i) => seeds[i]);
      const fewResult = await bulkChange(few, 'Not Interested', async () => {
        for (const t of few) await rowByName(page, t.name).locator('input[type="checkbox"]').check();
      });
      await check(`bulk status change of ${few.length} chosen leads is stored (API)`, fewResult.ok, fewResult.evidence, page);

      const pageNames = (await lmsRows(page).locator('td:nth-child(2)').allInnerTexts()).map((t) => t.trim());
      const pageLeads = pageNames.map((n) => (all.find((l) => l.name === n) || { name: n, lead_id: '?' }));
      const pageResult = await bulkChange(pageLeads, 'Follow-Up', async () => {
        await selectAll.click();
        await poll(async () => (await bulkBar.innerText()).split('\n')[0].trim(), (v) => v === `${pageLeads.length} leads selected`, { timeout: 4000 });
      });
      await check(`bulk status change of a whole page (select-all, ${pageLeads.length} leads) is stored (API)`, pageResult.ok, pageResult.evidence, page);

      // Bulk delete — cancel, then confirm
      all = await apiLeads();
      const delTargets = ROLE.bulkDelete.map((i) => seeds[i]);
      for (const s of delTargets) await rowByName(page, s.name).locator('input[type="checkbox"]').check();
      await bulkBar.getByRole('button', { name: /delete selected/i }).click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor({ state: 'visible' });
      const dialogText = (await dialog.innerText()).replace(/\s+/g, ' ');
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await dialog.waitFor({ state: 'detached' });
      const keptUi = await waitCount(page, all.length, 2000);
      const keptApi = (await apiLeads()).filter((l) => delTargets.some((s) => s.lead_id === l.lead_id)).length;
      await check('bulk delete: Cancel in the confirm keeps every lead', /delete 2 selected lead/.test(dialogText) && keptUi.ok && keptApi === 2, `dialog "${dialogText.slice(0, 70)}…"; ${keptUi.value} rows, ${keptApi}/2 still stored`, page);
      await bulkBar.getByRole('button', { name: /delete selected/i }).click();
      await dialog.waitFor({ state: 'visible' });
      await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
      await dialog.waitFor({ state: 'detached' });
      const delUi = await waitCount(page, all.length - 2);
      const delApi = await apiWait((leads) => delTargets.every((s) => !find(leads, s.lead_id)) && leads.length === all.length - 2);
      delTargets.forEach((s) => seeded.delete(s.lead_id));
      await check('bulk delete of two leads removes them (API)', delUi.ok && delApi.ok, `${delUi.value} rows; API ${delApi.value ? delApi.value.length : '?'} leads, targets ${delApi.ok ? 'gone' : 'still there'}`, page);

      // Inline status change
      const inline = seeds[ROLE.inline];
      // The app words the activity entry from the status the page shows, so read it there.
      const inlineFrom = (await rowByName(page, inline.name).getByRole('combobox').innerText()).trim();
      const inlineLabel = 'Contacted';
      await choose(page, rowByName(page, inline.name).getByRole('combobox'), inlineLabel);
      const inlineSnack = await seen(snackbar(page, `Status updated to "${inlineLabel}"`));
      const inlineApi = await apiWait((leads) => {
        const l = find(leads, inline.lead_id);
        return l && l.status === KEY_OF[inlineLabel] && (l.activity || []).some((a) => a.action === `Status changed from "${inlineFrom}" to "${inlineLabel}"`);
      });
      await check('inline status change is stored (API, with its activity entry)', inlineSnack && inlineApi.ok, `${inline.name}: ${inlineFrom} → ${(find(inlineApi.value, inline.lead_id) || {}).status}`, page);

      // CSV export, then re-import
      all = await apiLeads();
      const exported = await download(page, () => page.locator('[class*="LeadManagement_headerActions__"]').getByRole('button', { name: /export csv/i }).click(), 'lms-export.csv');
      const rows = exported.text.split('\n').filter((l) => l.trim()).length - 1;
      const exportSnack = await seen(snackbar(page, `Exported ${rows} leads`));
      const importQuiet = trackNetwork(page);
      await page.locator('input[type="file"][accept=".csv"]').setInputFiles(exported.path);
      const importMsg = `Imported 0 leads (${rows} duplicates skipped)`;
      const importSnack = snackbar(page, /^Imported/);
      const imported = await seen(importSnack, 10000);
      const importText = imported ? (await importSnack.first().innerText()).trim() : '';
      await importQuiet({ quietMs: 500 }); // any create an import sends has landed
      const afterImport = await apiLeads();
      await check(
        'CSV export then re-import skips every row as a duplicate',
        exportSnack && rows === all.length && importText === importMsg && afterImport.length === all.length && (await lmsCount(page)) === all.length,
        `${exported.name}: ${rows} rows; "${importText}"; store ${afterImport.length}`,
        page
      );

      // Single delete — cancel, then confirm
      const single = seeds[ROLE.singleDelete];
      const singleRow = rowByName(page, single.name);
      await singleRow.getByRole('button', { name: 'Delete' }).click();
      await dialog.waitFor({ state: 'visible' });
      const singleText = (await dialog.innerText()).replace(/\s+/g, ' ');
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await dialog.waitFor({ state: 'detached' });
      const stillRow = await singleRow.count();
      const stillApi = Boolean(find(await apiLeads(), single.lead_id));
      await check('single delete: Cancel keeps the lead', /delete this lead/.test(singleText) && stillRow === 1 && stillApi, `row ${stillRow ? 'kept' : 'gone'}, API ${stillApi ? 'kept' : 'gone'}`, page);
      await singleRow.getByRole('button', { name: 'Delete' }).click();
      await dialog.waitFor({ state: 'visible' });
      await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
      await dialog.waitFor({ state: 'detached' });
      const rowGone = await gone(singleRow);
      const singleApi = await apiWait((leads) => !find(leads, single.lead_id));
      seeded.delete(single.lead_id);
      await check('single delete: confirm removes it (UI and API)', rowGone && singleApi.ok, `row ${rowGone ? 'gone' : 'still shown'}, API ${singleApi.ok ? 'gone' : 'still stored'}; ${await lmsCount(page)} rows`, page);
      await shot(page, 'lms');
    });

    // ---------- 4. Lead detail ----------
    await run('Lead detail (/admin/lms/lead/:id)', async () => {
      const rich = seeds[RICH];
      await page.goto(`${BASE}/admin/lms/lead/${rich.lead_id}`);
      await heading(page, rich.name).waitFor();
      const main = page.locator('main');
      const text = (await main.textContent()) || '';
      const fields = {
        name: rich.name, mobile: rich.mobile, email: rich.email, organization: rich.organization,
        'interested in': rich.service_interest, message: rich.message, source: rich.source, 'page URL': rich.page_url,
        utm_source: rich.utm_source, utm_medium: rich.utm_medium, utm_campaign: rich.utm_campaign, utm_term: rich.utm_term,
        utm_content: rich.utm_content, 'lead id': rich.lead_id,
      };
      const missing = Object.entries(fields).filter(([, v]) => !v || !text.includes(v)).map(([k]) => k);
      await check('every field is shown', !missing.length, missing.length ? `missing: ${missing.join(', ')}` : `${Object.keys(fields).length}/${Object.keys(fields).length} (name, mobile, email, organization, interested-in, message, source, page URL, 5 UTMs, id)`, page);
      if (!text.includes(rich.context_label)) note(`context_label ("${rich.context_label}") is stored but not shown anywhere on the detail page`);

      const noteText = `Walk note ${RUN}`;
      await page.getByPlaceholder('Add notes...').fill(noteText);
      await page.getByRole('button', { name: /add note/i }).click();
      const noteShown = await seen(page.locator('[class*="LeadDetail_noteText__"]', { hasText: noteText }));
      const noteApi = await apiWait((leads) => ((find(leads, rich.lead_id) || {}).notes || []).some((n) => n.text === noteText));
      await check('a note is added and stored (API)', noteShown && noteApi.ok, `shown ${noteShown}, API notes ${((find(noteApi.value, rich.lead_id) || {}).notes || []).length}`, page);

      const fromLabel = LABEL[(find(await apiLeads(), rich.lead_id) || {}).status];
      const toLabel = 'Converted';
      await choose(page, main.getByRole('combobox').first(), toLabel);
      const action = `Status changed from "${fromLabel}" to "${toLabel}"`;
      const statusApi = await apiWait((leads) => {
        const l = find(leads, rich.lead_id);
        return l && l.status === KEY_OF[toLabel] && (l.activity || []).some((a) => a.action === action);
      });
      await check('a status change is stored (API)', statusApi.ok, `${fromLabel} → ${LABEL[(find(statusApi.value, rich.lead_id) || {}).status]}`, page);
      const timeline = page.locator('[class*="LeadDetail_timelineAction__"]');
      const timelineHas = await seen(timeline.filter({ hasText: action }));
      const firstEntry = timelineHas ? (await timeline.first().innerText()).trim() : '';
      await check('the activity timeline shows the change (newest first)', timelineHas && firstEntry === action, `first entry "${firstEntry}"`, page);
      await shot(page, 'detail');

      const missingId = `${PREFIX}${RUN}-missing`;
      const quiet = trackNetwork(page);
      await page.goto(`${BASE}/admin/lms/lead/${missingId}`);
      await quiet({ quietMs: 600 });
      const nf = await seen(heading(page, 'Lead not found'));
      await sleep(800); // a window for a late re-render that should not happen
      const stillNf = await heading(page, 'Lead not found').isVisible();
      await check('an unknown id shows the not-found state', nf && stillNf, nf ? '"Lead not found" after the store sync' : 'not shown', page);

      const victim = seeds[ROLE.detailDelete];
      await page.goto(`${BASE}/admin/lms/lead/${victim.lead_id}`);
      await heading(page, victim.name).waitFor();
      const dialog = page.getByRole('dialog');
      await page.getByRole('button', { name: /delete lead/i }).click();
      await dialog.waitFor({ state: 'visible' });
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await dialog.waitFor({ state: 'detached' });
      const kept = Boolean(find(await apiLeads(), victim.lead_id)) && (await heading(page, victim.name).isVisible());
      await page.getByRole('button', { name: /delete lead/i }).click();
      await dialog.waitFor({ state: 'visible' });
      await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
      const left = await page.waitForURL(/\/admin\/lms$/, { timeout: 10000 }).then(() => true, () => false);
      const removed = await apiWait((leads) => !find(leads, victim.lead_id));
      seeded.delete(victim.lead_id);
      await check('delete from the detail page (Cancel keeps, confirm removes)', kept && left && removed.ok, `cancel ${kept ? 'kept it' : 'lost it'}; confirm → ${page.url().replace(BASE, '')}, API ${removed.ok ? 'gone' : 'still stored'}`, page);
    });

    // ---------- 5. Guidelines ----------
    await run('Guidelines (/admin/guideline)', async () => {
      const g = watchPage(await ctx.newPage(), 'guideline');
      current = g;
      await g.goto(`${BASE}/admin/guideline`);
      const gate = await seen(heading(g, 'Restricted Access'), 10000);
      const input = g.getByPlaceholder('Enter password');
      await check('the password gate shows', gate && (await input.isVisible()), gate ? '"Restricted Access" with a password field' : 'no gate', g);
      await input.fill('qa-walk-wrong-password');
      await g.getByRole('button', { name: 'Unlock' }).click();
      const refused = await seen(g.getByText('Incorrect password. Please try again.'));
      await check('a wrong password is refused', refused && !(await heading(g, 'Setup Guidelines').isVisible()), refused ? '"Incorrect password. Please try again."' : 'no error', g);
      await input.fill(GUIDE_PASS);
      await g.getByRole('button', { name: 'Unlock' }).click();
      const opened = await seen(heading(g, 'Setup Guidelines'));
      await check('the right password opens the guidelines', opened, opened ? '"Setup Guidelines"' : 'still locked', g);
      const tabs = g.locator('[class*="Guideline_tabBar__"] button');
      const labels = (await tabs.allInnerTexts()).map((t) => t.trim());
      const contents = [];
      for (let i = 0; i < labels.length; i += 1) {
        await tabs.nth(i).click();
        const r = await poll(
          async () => (await g.locator('[class*="Guideline_tabContent__"]').textContent()) || '',
          (v) => v.length > 200 && !contents.some((c) => c.text === v),
          { timeout: 4000 }
        );
        const firstHeading = await g.evaluate(() => {
          const h = document.querySelector('[class*="Guideline_tabContent__"] h2');
          return h ? h.textContent.trim() : '';
        });
        contents.push({ label: labels[i], text: r.value || '', heading: firstHeading });
      }
      const distinct = new Set(contents.map((c) => c.text)).size;
      await check('four tabs, each with distinct content', labels.length === 4 && distinct === 4, contents.map((c) => `${c.label}: "${c.heading.slice(0, 32)}" (${c.text.length} chars)`).join('; '), g);
      await shot(g, 'guideline');
      await g.close();
      current = page;
    });

    // ---------- 6. Cross-tab ----------
    await run('Cross-tab (BroadcastChannel)', async () => {
      const a = page;
      const b = watchPage(await ctx.newPage(), 'tab-b');
      const ra = await openLms(a, 'tab A');
      const rb = await openLms(b, 'tab B');
      if (!ra.ok || !rb.ok) throw new Error(`lists did not load (A ${ra.value}, B ${rb.value} of ${ra.expected})`);
      const target = seeds[ROLE.crossTab];
      const from = (await rowByName(b, target.name).getByRole('combobox').innerText()).trim();
      const toLabel = 'Proposal Sent';
      let navigations = 0;
      b.on('framenavigated', (frame) => {
        if (frame === b.mainFrame()) navigations += 1;
      });
      await choose(a, rowByName(a, target.name).getByRole('combobox'), toLabel);
      const r = await poll(async () => (await rowByName(b, target.name).getByRole('combobox').innerText()).trim(), (v) => v === toLabel, { timeout: 6000, interval: 100 });
      await check('a status change in page A shows in page B without reload', r.ok && navigations === 0, `${target.name}: B showed "${from}" → "${r.value}" after ${(r.ms / 1000).toFixed(1)} s, ${navigations} navigations`, b);
      await b.close();
    });

    // ---------- 8. Mobile ----------
    await run('Mobile (390 × 844)', async () => {
      const storageState = await ctx.storageState();
      const mctx = await newContext(browser, MOBILE, { storageState });
      const m = watchPage(await mctx.newPage(), 'mobile');
      current = m;
      try {
        const r = await openLms(m, 'mobile');
        const cards = m.locator('[class*="LeadManagement_leadCard__"]');
        const cardCount = await cards.count();
        const tableShown = await m.locator(TABLE).isVisible();
        const all = await apiLeads();
        const expFirst = filterLeads(all, {})[0];
        const firstName = cardCount ? (await cards.first().locator('[class*="LeadManagement_leadCardName__"]').innerText()).trim() : '';
        const firstVisible = cardCount ? await cards.first().isVisible() : false;
        await check('the card layout renders (table hidden)', r.ok && firstVisible && !tableShown && cardCount === Math.min(10, all.length) && firstName === expFirst.name, `${cardCount} cards, first "${firstName}", table ${tableShown ? 'visible' : 'hidden'}`, m);
        await shot(m, 'mobile-lms');

        await cards.first().locator('[class*="LeadManagement_leadCardName__"]').click();
        await sleep(600); // a window for a navigation that should not happen
        if (/\/admin\/lms$/.test(m.url())) note('tapping a card\'s body does not open the lead; only its eye button does (the dashboard\'s cards open on tap)');
        await cards.first().locator('[class*="LeadManagement_leadCardActions__"] button').first().click();
        const toDetail = await m.waitForURL(new RegExp(`/admin/lms/lead/${escapeRe(expFirst.lead_id)}$`), { timeout: 10000 }).then(() => true, () => false);
        const named = toDetail && (await seen(heading(m, expFirst.name)));
        await check('a card opens its lead\'s detail page', toDetail && named, m.url().replace(BASE, ''), m);

        const footer = m.locator('[class*="LeadDetail_mobileFooter__"]');
        const footerShown = await seen(footer);
        const desktopActions = await m.locator('[class*="LeadDetail_desktopActions__"]').isVisible();
        let confirmOpens = false;
        if (footerShown) {
          await footer.getByRole('button', { name: /delete/i }).click();
          const dialog = m.getByRole('dialog');
          confirmOpens = await seen(dialog);
          if (confirmOpens) {
            await dialog.getByRole('button', { name: 'Cancel' }).click();
            await dialog.waitFor({ state: 'detached' });
          }
        }
        const stillThere = Boolean(find(await apiLeads(), expFirst.lead_id));
        await check('the detail page has its mobile footer actions', footerShown && !desktopActions && confirmOpens && stillThere, `footer ${footerShown ? 'shown' : 'missing'}, desktop actions ${desktopActions ? 'visible' : 'hidden'}, Delete opens the confirm: ${confirmOpens}, lead kept after Cancel: ${stillThere}`, m);
        await shot(m, 'mobile-detail');
      } finally {
        await mctx.close();
      }
    });

    await ctx.close();
  } catch (err) {
    await check(`${section || 'run'}: the walk ran to the end`, false, err.message.split('\n')[0]);
  } finally {
    // ---------- 9. Errors ----------
    say('\nErrors');
    await check('no uncaught page errors on any admin page', pageErrors.length === 0, pageErrors.length ? pageErrors.join(' | ') : '0 pageerror events');
    if (consoleErrors.length) {
      const counts = consoleErrors.reduce((acc, e) => acc.set(e, (acc.get(e) || 0) + 1), new Map());
      note(`${consoleErrors.length} console error(s), ${counts.size} distinct (Iconify requests blocked by this script are not counted):`);
      counts.forEach((n, e) => note(`  ×${n} ${e}`));
    } else note('no console errors (Iconify requests blocked by this script are not counted)');
    if (races.length) races.forEach((r) => note(`known race: ${r}`));
    else note('known race: not seen this run');

    // ---------- Clean up ----------
    say('\nClean up');
    try {
      const leads = await apiLeads();
      const ids = leads.filter((l) => String(l.lead_id || '').startsWith(PREFIX) || seedMobiles.has(l.mobile)).map((l) => l.lead_id);
      if (ids.length) await api('delete', { method: 'POST', body: { lead_ids: ids } });
      const left = (await apiLeads()).filter((l) => String(l.lead_id || '').startsWith(PREFIX) || seedMobiles.has(l.mobile));
      await check(`no ${PREFIX} lead remains (API)`, left.length === 0, `${ids.length} deleted, ${left.length} left`);
    } catch (err) {
      await check(`no ${PREFIX} lead remains (API)`, false, err.message);
    }
    await browser.close();
  }

  const failed = results.filter((r) => !r.ok);
  say(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
};

main().catch((err) => {
  console.error(redact(err && err.stack ? err.stack : err));
  process.exit(1);
});
