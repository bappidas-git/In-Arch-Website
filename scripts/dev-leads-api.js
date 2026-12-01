/* ============================================
   The lead API for `npm start` — development only
   (lead capture fix, 1 December 2026)
   --------------------------------------------
   The enquiry form and the admin call /api/leads.php on their own origin.
   On the live Apache host that file is run by PHP. Create React App's
   development server cannot run PHP: it served public/api/leads.php as a
   plain file — its source code. So under `npm start` the admin showed
     Couldn't load the enquiries.
     Unexpected token '<', "<?php /* ="... is not valid JSON
   and every enquiry's POST was answered 404, so the form said "Your
   enquiry has not been sent." Nothing was stored, and nothing on screen
   said why.

   src/setupProxy.js puts this middleware in front of the development
   server's static files, so `npm start` answers /api/leads.php itself, with
   the requests and answers of public/api/leads.php:

     OPTIONS              200, empty (CORS preflight)
     GET  ?action=health  public diagnostic: the key's source and fingerprint,
                          whether this request's key matched, whether the
                          store is writable — no lead data
     GET  ?action=list    admin key → { success, leads }
     POST ?action=create  public → { success } or { success, duplicate }:
                          a lead whose lead_id or mobile is already stored
                          is not stored again; bodies over 64 KB → 413
     POST ?action=update  admin key → the patch merged into the lead (notes
                          and activity are a union, the rest is replaced)
     POST ?action=delete  admin key → { success, removed }
     anything else        400 { error: "Unknown action" }

   The admin key is read, as there, from the X-Admin-Key header, then an
   admin_key query parameter, then an admin_key body field. The key it
   expects is REACT_APP_LEADS_ADMIN_KEY — the value `npm start` compiles into
   the admin — so the two always agree in development.

   Leads are kept in dev-data/leads.json at the project root (git-ignored),
   deliberately not under public/: `npm run build` copies everything in
   public/ into build/, so a store there would be uploaded to the live site,
   test enquiries and all.

   This is a stand-in for development. It is never built or deployed: the
   live site's lead store is public/api/leads.php, on a host that runs PHP.
   Keep the two in step — a change to leads.php's requests or answers
   belongs here too (src/__tests__/devLeadsApi.test.js covers this one).
   To try the real PHP endpoint with `npm start`, run it with PHP and point
   the app at it with REACT_APP_LEADS_API_URL in .env.development.local
   (README, "Hot reload"); the app then calls PHP directly and this stays
   idle.
   ============================================ */

'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const API_PATH = '/api/leads.php';
const MAX_CREATE_BYTES = 65536;

// PHP's trim() removes exactly these; String.prototype.trim() removes more.
const phpTrim = (value) => value.replace(/^[ \t\n\r\0\x0B]+|[ \t\n\r\0\x0B]+$/g, '');

const isScalar = (value) => ['string', 'number', 'boolean'].includes(typeof value);

/** PHP's (string) cast for a scalar: true is "1", false is "". */
const phpString = (value) => (typeof value === 'boolean' ? (value ? '1' : '') : String(value));

/** PHP's empty() for a value decoded from JSON. */
const phpEmpty = (value) =>
  value === undefined ||
  value === null ||
  value === false ||
  value === 0 ||
  value === '' ||
  value === '0' ||
  (Array.isArray(value) && value.length === 0);

/** PHP's is_array() for a value decoded from JSON: a list or an object. */
const isPhpArray = (value) => value !== null && typeof value === 'object';

const sha256 = (text) => crypto.createHash('sha256').update(String(text)).digest('hex');

/** hash_equals(): constant time (equal-length digests, so it never throws on a length difference). */
const keysMatch = (expected, provided) =>
  crypto.timingSafeEqual(Buffer.from(sha256(expected), 'hex'), Buffer.from(sha256(provided), 'hex'));

/**
 * merge_lead_array() in leads.php: notes and activity coming from different
 * admin tabs or devices are a union — de-duplicated by a stable key and
 * sorted by timestamp — so a stale copy never erases another's entries.
 */
const mergeLeadArray = (existing, incoming, type) => {
  const byKey = new Map();
  [...(Array.isArray(existing) ? existing : []), ...(Array.isArray(incoming) ? incoming : [])].forEach((item) => {
    if (!isPhpArray(item)) return;
    let key;
    if (type === 'notes') {
      key =
        item.id !== undefined && item.id !== null && item.id !== ''
          ? `id:${item.id}`
          : `t:${item.timestamp ?? ''}|${item.text ?? ''}`;
    } else {
      key = `${item.timestamp ?? ''}|${item.action ?? ''}`;
    }
    if (!byKey.has(key)) byKey.set(key, item);
  });
  // ISO 8601 timestamps sort correctly as plain strings (strcmp there).
  return [...byKey.values()].sort((a, b) => {
    const x = String(a.timestamp ?? '');
    const y = String(b.timestamp ?? '');
    if (x < y) return -1;
    return x > y ? 1 : 0;
  });
};

/** The admin key a request carries: header, then query parameter, then body field. */
const readAdminKey = (req, query, input) => {
  const header = req.headers['x-admin-key'];
  if (typeof header === 'string' && header !== '') return header;
  const fromQuery = query.get('admin_key');
  if (typeof fromQuery === 'string' && fromQuery !== '') return fromQuery;
  const fromBody = input.admin_key;
  if (typeof fromBody === 'string' && fromBody !== '') return fromBody;
  return '';
};

const readBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });

const send = (res, status, body) => {
  res.statusCode = status;
  // leads.php's headers.
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Key');
  res.end(body === undefined ? '' : JSON.stringify(body));
};

/**
 * A Connect / Express middleware that answers /api/leads.php and passes
 * every other request on.
 *
 * @param {object} options
 * @param {string} options.dataDir   where leads.json is kept
 * @param {string} [options.adminKey] the key list / update / delete require
 * @param {string} [options.keySource] what `health` reports as the key's source
 */
function createDevLeadsApi({ dataDir, adminKey = '', keySource = 'dev' } = {}) {
  if (!dataDir) throw new Error('createDevLeadsApi: dataDir is required');
  const dataFile = path.join(dataDir, 'leads.json');

  // load_leads(): [] when there is no store yet; null when one exists but
  // cannot be read or parsed — a write then refuses rather than save over it.
  const loadLeads = () => {
    if (!fs.existsSync(dataFile)) return [];
    let raw;
    try {
      raw = fs.readFileSync(dataFile, 'utf8');
    } catch (err) {
      return null;
    }
    if (raw.trim() === '') return [];
    try {
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : null;
    } catch (err) {
      return null;
    }
  };

  // save_leads(): written beside the store and renamed over it. Node runs one
  // request's read-change-save without interruption (every call is
  // synchronous), so no lock file is needed here.
  const saveLeads = (leads) => {
    const json = JSON.stringify(leads);
    fs.mkdirSync(dataDir, { recursive: true });
    const tmp = path.join(dataDir, `.leads-${process.pid}-${Date.now()}.tmp`);
    try {
      fs.writeFileSync(tmp, json);
      fs.renameSync(tmp, dataFile);
    } catch (err) {
      // Windows can refuse the rename while another program holds the file
      // open: fall back to rewriting it in place.
      try {
        fs.unlinkSync(tmp);
      } catch (e) {
        /* already gone */
      }
      fs.writeFileSync(dataFile, json);
    }
  };

  const storeWritable = () => {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      fs.accessSync(dataDir, fs.constants.W_OK);
      if (fs.existsSync(dataFile)) fs.accessSync(dataFile, fs.constants.W_OK);
      return true;
    } catch (err) {
      return false;
    }
  };

  /** 503 / 401 as require_admin_auth() answers them; true when the key is right. */
  const authorised = (res, provided) => {
    if (!adminKey) {
      send(res, 503, { error: 'Admin API key not configured on server' });
      return false;
    }
    if (typeof provided !== 'string' || provided === '' || !keysMatch(adminKey, provided)) {
      send(res, 401, { error: 'Unauthorized' });
      return false;
    }
    return true;
  };

  const handle = async (req, res, url) => {
    const method = req.method;
    if (method === 'OPTIONS') {
      send(res, 200);
      return;
    }

    const query = url.searchParams;
    const raw = method === 'GET' || method === 'HEAD' ? '' : await readBody(req);
    let input = {};
    try {
      const parsed = raw ? JSON.parse(raw) : null;
      if (isPhpArray(parsed)) input = parsed;
    } catch (err) {
      input = {};
    }
    const action = query.has('action') ? query.get('action') : input.action ?? '';

    if (action === 'create' && Buffer.byteLength(raw, 'utf8') > MAX_CREATE_BYTES) {
      send(res, 413, { error: 'Payload too large' });
      return;
    }

    if (action === 'health') {
      const provided = readAdminKey(req, query, input);
      send(res, 200, {
        success: true,
        version: 2,
        keySource,
        keyFingerprint: sha256(adminKey).slice(0, 8),
        receivedKey: provided !== '',
        keyMatches: provided !== '' && adminKey !== '' && keysMatch(adminKey, provided),
        storeWritable: storeWritable(),
      });
      return;
    }

    if (method === 'GET' && (action === '' || action === 'list')) {
      if (!authorised(res, readAdminKey(req, query, input))) return;
      const leads = loadLeads();
      if (leads === null) {
        send(res, 500, { error: 'Lead store unreadable' });
        return;
      }
      send(res, 200, { success: true, leads });
      return;
    }

    if (method === 'POST' && action === 'create') {
      const lead = input.lead;
      if (
        !isPhpArray(lead) ||
        phpEmpty(lead.lead_id) ||
        !isScalar(lead.lead_id) ||
        phpString(lead.lead_id).length > 128
      ) {
        send(res, 400, { error: 'Invalid lead payload' });
        return;
      }
      const leads = loadLeads();
      if (leads === null) {
        send(res, 500, { error: 'Failed to save lead' });
        return;
      }
      // The same applicant again — same lead_id, or the same mobile from any
      // browser — is a duplicate: answered as such, and not stored.
      const incomingMobile = isScalar(lead.mobile) ? phpTrim(phpString(lead.mobile)) : '';
      const duplicate = leads.some((existing) => {
        if (!isPhpArray(existing)) return false;
        if ((existing.lead_id ?? null) === lead.lead_id) return true;
        const existingMobile = isScalar(existing.mobile) ? phpTrim(phpString(existing.mobile)) : '';
        return incomingMobile !== '' && existingMobile === incomingMobile;
      });
      if (duplicate) {
        send(res, 200, { success: true, duplicate: true });
        return;
      }
      leads.push(lead);
      try {
        saveLeads(leads);
      } catch (err) {
        send(res, 500, { error: 'Failed to save lead' });
        return;
      }
      send(res, 200, { success: true });
      return;
    }

    if (method === 'POST' && action === 'update') {
      if (!authorised(res, readAdminKey(req, query, input))) return;
      const id = input.lead_id ?? '';
      const patch = input.patch ?? null;
      if (phpEmpty(id) || !isPhpArray(patch)) {
        send(res, 400, { error: 'Missing lead_id or patch' });
        return;
      }
      const leads = loadLeads();
      if (leads === null) {
        send(res, 500, { error: 'Failed to save lead' });
        return;
      }
      const index = leads.findIndex((lead) => isPhpArray(lead) && (lead.lead_id ?? null) === id);
      if (index === -1) {
        send(res, 404, { error: 'Lead not found' });
        return;
      }
      const lead = { ...leads[index] };
      Object.entries(patch).forEach(([key, value]) => {
        lead[key] =
          (key === 'notes' || key === 'activity') && isPhpArray(value)
            ? mergeLeadArray(lead[key], Array.isArray(value) ? value : Object.values(value), key)
            : value;
      });
      leads[index] = lead;
      try {
        saveLeads(leads);
      } catch (err) {
        send(res, 500, { error: 'Failed to save lead' });
        return;
      }
      send(res, 200, { success: true });
      return;
    }

    if (method === 'POST' && action === 'delete') {
      if (!authorised(res, readAdminKey(req, query, input))) return;
      const given = input.lead_ids ?? [];
      const list = Array.isArray(given) ? given : isPhpArray(given) ? Object.values(given) : [];
      const ids = new Set(list.filter((id) => typeof id === 'string'));
      if (ids.size === 0) {
        send(res, 400, { error: 'Missing lead_ids' });
        return;
      }
      const leads = loadLeads();
      if (leads === null) {
        send(res, 500, { error: 'Failed to delete leads' });
        return;
      }
      const remaining = leads.filter((lead) => {
        const lid = isPhpArray(lead) ? lead.lead_id : undefined;
        return typeof lid !== 'string' || !ids.has(lid);
      });
      if (remaining.length !== leads.length) {
        try {
          saveLeads(remaining);
        } catch (err) {
          send(res, 500, { error: 'Failed to delete leads' });
          return;
        }
      }
      send(res, 200, { success: true, removed: leads.length - remaining.length });
      return;
    }

    send(res, 400, { error: 'Unknown action' });
  };

  return function devLeadsApi(req, res, next) {
    let url;
    try {
      url = new URL(req.url, 'http://localhost');
    } catch (err) {
      next();
      return;
    }
    if (url.pathname !== API_PATH) {
      next();
      return;
    }
    handle(req, res, url).catch((err) => {
      // eslint-disable-next-line no-console
      console.error('[dev lead API]', err);
      if (!res.headersSent) send(res, 500, { error: 'Development lead API failed' });
      else res.end();
    });
  };
}

module.exports = { createDevLeadsApi, mergeLeadArray, API_PATH };
