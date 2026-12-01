/**
 * @jest-environment node
 */
/* ============================================
   The lead API under `npm start` (scripts/dev-leads-api.js, mounted by
   src/setupProxy.js) — lead capture fix, 1 December 2026
   --------------------------------------------
   The development server used to serve public/api/leads.php as a file: the
   admin's list read PHP source ("Unexpected token '<'") and the form's POST
   was answered 404. The middleware answers the requests leads.php answers,
   the same way. Each test talks to it over real HTTP with a fresh store.
   ============================================ */

const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const { createDevLeadsApi } = require('../../scripts/dev-leads-api');

const KEY = 'test-admin-key-0123456789';

let dataDir;
let server;
let base;
let passedOn;

const start = (options = {}) =>
  new Promise((resolve) => {
    const api = createDevLeadsApi({ dataDir, adminKey: KEY, ...options });
    server = http.createServer((req, res) => {
      api(req, res, () => {
        passedOn.push(req.url);
        res.statusCode = 418;
        res.end('not the API');
      });
    });
    server.listen(0, '127.0.0.1', () => {
      base = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

/** One request; resolves to { status, headers, text, body } (body: parsed JSON or null). */
const call = (method, url, { body, headers = {} } = {}) =>
  new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body);
    const req = http.request(
      `${base}${url}`,
      {
        method,
        headers: {
          ...(payload !== undefined ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers,
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let parsed = null;
          try {
            parsed = JSON.parse(text);
          } catch (err) {
            parsed = null;
          }
          resolve({ status: res.statusCode, headers: res.headers, text, body: parsed });
        });
      }
    );
    req.on('error', reject);
    if (payload !== undefined) req.write(payload);
    req.end();
  });

const API = '/api/leads.php';
const admin = { 'X-Admin-Key': KEY };
const create = (lead) => call('POST', `${API}?action=create`, { body: { lead } });
const list = (headers = admin) => call('GET', `${API}?action=list`, { headers });
const update = (body, headers = admin) => call('POST', `${API}?action=update`, { body, headers });
const remove = (body, headers = admin) => call('POST', `${API}?action=delete`, { body, headers });

const lead = (overrides = {}) => ({
  lead_id: 'dev-1',
  name: 'Asha Verma',
  mobile: '9876543210',
  email: '',
  organization: '',
  service_interest: 'Interior Design',
  state: '',
  message: 'A 3BHK in Patna',
  source: 'contact-page',
  status: 'new',
  submitted_at: '2026-12-01T05:00:00.000Z',
  updated_at: '2026-12-01T05:00:00.000Z',
  page_url: 'http://localhost:3000/contact',
  user_agent: 'jest',
  utm_source: '',
  utm_medium: '',
  utm_campaign: '',
  utm_term: '',
  utm_content: '',
  notes: [],
  activity: [{ action: 'Lead created', status: 'new', timestamp: '2026-12-01T05:00:00.000Z' }],
  ...overrides,
});

beforeEach(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'inarch-dev-leads-'));
  passedOn = [];
  await start();
});

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(dataDir, { recursive: true, force: true });
});

describe('the development lead API answers like leads.php', () => {
  test('list answers JSON — not the PHP source the development server used to send', async () => {
    const res = await list();
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/json');
    expect(res.headers['cache-control']).toMatch(/no-store/);
    expect(res.text.startsWith('<?php')).toBe(false);
    expect(res.body).toEqual({ success: true, leads: [] });
  });

  test('an enquiry is stored and the admin reads it back, extra keys and all', async () => {
    const sent = lead({ context_label: 'Home — hero', budget_range: '10–20 lakh' });
    const created = await create(sent);
    expect(created.status).toBe(200);
    expect(created.body).toEqual({ success: true });

    const res = await list();
    expect(res.body.leads).toEqual([sent]);
    expect(JSON.parse(fs.readFileSync(path.join(dataDir, 'leads.json'), 'utf8'))).toEqual([sent]);
  });

  test('the same lead_id, or the same mobile (spaces aside), is a duplicate and stores nothing', async () => {
    await create(lead());
    expect((await create(lead({ name: 'Again' }))).body).toEqual({ success: true, duplicate: true });
    expect((await create(lead({ lead_id: 'dev-2', mobile: ' 9876543210 ' }))).body).toEqual({ success: true, duplicate: true });
    expect((await create(lead({ lead_id: 'dev-3', mobile: '9000000003' }))).body).toEqual({ success: true });
    expect((await list()).body.leads.map((l) => l.lead_id)).toEqual(['dev-1', 'dev-3']);
  });

  test('a lead without a usable lead_id is refused (400); a body over 64 KB is refused (413)', async () => {
    expect((await create({ name: 'No id' })).status).toBe(400);
    expect((await create(lead({ lead_id: '' }))).body).toEqual({ error: 'Invalid lead payload' });
    expect((await create(lead({ lead_id: 'x'.repeat(129) }))).status).toBe(400);
    const big = await create(lead({ message: 'x'.repeat(70000) }));
    expect(big.status).toBe(413);
    expect(big.body).toEqual({ error: 'Payload too large' });
    expect((await list()).body.leads).toEqual([]);
  });

  test('list, update and delete need the admin key — header, query parameter or body field', async () => {
    await create(lead());
    expect((await list({})).status).toBe(401);
    expect((await list({ 'X-Admin-Key': 'wrong' })).body).toEqual({ error: 'Unauthorized' });
    expect((await call('GET', `${API}?action=list&admin_key=${KEY}`)).status).toBe(200);
    expect((await update({ lead_id: 'dev-1', patch: { status: 'contacted' } }, {})).status).toBe(401);
    expect((await update({ lead_id: 'dev-1', patch: { status: 'contacted' }, admin_key: KEY }, {})).status).toBe(200);
    expect((await remove({ lead_ids: ['dev-1'] }, {})).status).toBe(401);
  });

  test('update replaces plain fields and unions notes and activity (a stale copy erases nothing)', async () => {
    await create(lead());
    const noteA = { id: 'n1', text: 'Called', timestamp: '2026-12-01T06:00:00.000Z' };
    const noteB = { id: 'n2', text: 'Site visit booked', timestamp: '2026-12-01T05:30:00.000Z' };
    expect((await update({ lead_id: 'dev-1', patch: { status: 'contacted', notes: [noteA] } })).body).toEqual({ success: true });
    // A second tab that never saw noteA sends its own copy.
    await update({ lead_id: 'dev-1', patch: { notes: [noteB] } });
    const [stored] = (await list()).body.leads;
    expect(stored.status).toBe('contacted');
    expect(stored.notes).toEqual([noteB, noteA]);

    expect((await update({ lead_id: 'nobody', patch: { status: 'contacted' } })).status).toBe(404);
    expect((await update({ lead_id: 'dev-1' })).body).toEqual({ error: 'Missing lead_id or patch' });
  });

  test('delete removes the given leads and says how many', async () => {
    await create(lead());
    await create(lead({ lead_id: 'dev-2', mobile: '9000000002' }));
    expect((await remove({ lead_ids: ['dev-1', 'unknown'] })).body).toEqual({ success: true, removed: 1 });
    expect((await list()).body.leads.map((l) => l.lead_id)).toEqual(['dev-2']);
    expect((await remove({ lead_ids: [] })).body).toEqual({ error: 'Missing lead_ids' });
  });

  test('health reports the key and the store without lead data', async () => {
    const res = await call('GET', `${API}?action=health`, { headers: admin });
    expect(res.body).toEqual({
      success: true,
      version: 2,
      keySource: 'dev',
      keyFingerprint: crypto.createHash('sha256').update(KEY).digest('hex').slice(0, 8),
      receivedKey: true,
      keyMatches: true,
      storeWritable: true,
    });
    const anonymous = await call('GET', `${API}?action=health`);
    expect(anonymous.body).toMatchObject({ receivedKey: false, keyMatches: false });
  });

  test('a store that cannot be parsed is reported, and never written over', async () => {
    const file = path.join(dataDir, 'leads.json');
    fs.writeFileSync(file, '{"broken": ');
    expect((await list()).status).toBe(500);
    expect((await list()).body).toEqual({ error: 'Lead store unreadable' });
    expect((await create(lead())).status).toBe(500);
    expect(fs.readFileSync(file, 'utf8')).toBe('{"broken": ');
  });

  test('preflight, unknown actions and other paths', async () => {
    const preflight = await call('OPTIONS', `${API}?action=create`);
    expect(preflight.status).toBe(200);
    expect(preflight.headers['access-control-allow-headers']).toBe('Content-Type, X-Admin-Key');
    expect((await call('GET', `${API}?action=create`)).body).toEqual({ error: 'Unknown action' });
    expect((await call('POST', `${API}?action=nope`, { body: {} })).status).toBe(400);

    const other = await call('GET', '/api/other.php');
    expect(other.status).toBe(418);
    expect(passedOn).toEqual(['/api/other.php']);
  });

  test('without an admin key the admin actions are 503, as on a server with none', async () => {
    await new Promise((resolve) => server.close(resolve));
    await start({ adminKey: '' });
    expect((await list()).status).toBe(503);
    expect((await create(lead())).body).toEqual({ success: true });
  });
});

describe('src/setupProxy.js', () => {
  test('mounts the API on `npm start` with the admin build key, storing outside public/', () => {
    jest.isolateModules(() => {
      const createDevLeadsApi = jest.fn(() => 'middleware');
      jest.doMock('../../scripts/dev-leads-api', () => ({ createDevLeadsApi, API_PATH: '/api/leads.php' }));
      const log = jest.spyOn(console, 'log').mockImplementation(() => {});
      const previous = process.env.REACT_APP_LEADS_ADMIN_KEY;
      process.env.REACT_APP_LEADS_ADMIN_KEY = 'compiled-key';
      try {
        const app = { use: jest.fn() };
        require('../setupProxy')(app);
        expect(app.use).toHaveBeenCalledWith('middleware');
        const [options] = createDevLeadsApi.mock.calls[0];
        expect(options.adminKey).toBe('compiled-key');
        expect(options.dataDir).toBe(path.resolve(__dirname, '..', '..', 'dev-data'));
        expect(path.relative(path.resolve(__dirname, '..', '..', 'public'), options.dataDir).startsWith('..')).toBe(true);
      } finally {
        if (previous === undefined) delete process.env.REACT_APP_LEADS_ADMIN_KEY;
        else process.env.REACT_APP_LEADS_ADMIN_KEY = previous;
        log.mockRestore();
        jest.dontMock('../../scripts/dev-leads-api');
      }
    });
  });
});
