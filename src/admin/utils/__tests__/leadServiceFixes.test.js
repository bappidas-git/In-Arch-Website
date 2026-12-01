/* ============================================
   The lead service — website check, 30 November 2026
   --------------------------------------------
   - CSV import parses quoted cells (commas, doubled quotes, line breaks, a
     byte-order mark) instead of splitting every line on every comma, turns
     the exported notes back into notes and a status label into its key,
     stores a mobile as its 10 digits, and counts what the server answered
     (a duplicate it knows of, a refusal) instead of assuming success;
   - the export starts with a byte-order mark and carries the message;
   - a custom date range is read as calendar days in the browser's time zone
     (it began at UTC midnight — 05:30 in India);
   - a write the server refuses is reported, and the cache is re-read;
   - a list answer that a write overtook does not undo that write;
   - the load state tells "not loaded yet" and "could not load" apart from
     "no leads".

   Each test loads a fresh copy of the service: its cache is module state.
   The date tests hold in any time zone, and fail on the old code wherever
   the zone is not UTC (run the suite with TZ=Asia/Kolkata to see it).
   ============================================ */

const LIST_URL = /action=list/;

const response = (body, { ok = true, status = 200 } = {}) => ({
  ok,
  status,
  json: () => Promise.resolve(body),
  text: () => Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)),
});
const respond = (body, options) => Promise.resolve(response(body, options));

/** A promise the test settles by hand. */
const deferred = () => {
  let resolve;
  const promise = new Promise((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

/** Let every pending promise callback run. */
const flush = () => new Promise((r) => setTimeout(r, 0));

/** A list call that never answers: the reconcile after an import stays out of the way. */
const never = () => new Promise(() => {});

const baseLead = (overrides = {}) => ({
  lead_id: 'fix-1',
  name: 'Asha Verma',
  mobile: '9876543210',
  email: 'asha@example.com',
  organization: '',
  service_interest: 'Interior Design',
  state: '',
  message: '',
  source: 'contact-page',
  status: 'new',
  submitted_at: '2026-11-25T09:00:00.000Z',
  updated_at: '2026-11-25T09:00:00.000Z',
  notes: [],
  activity: [],
  ...overrides,
});

let service;
const originalFetch = global.fetch;
const originalCrypto = global.crypto;

beforeEach(() => {
  jest.resetModules();
  service = require('../leadService');
  if (!global.crypto || !global.crypto.randomUUID) global.crypto = require('crypto').webcrypto;
  // The failures below are logged on purpose.
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  global.fetch = originalFetch;
  global.crypto = originalCrypto;
  jest.restoreAllMocks();
});

/** Fill the service's cache through a (mocked) list call. */
const load = async (leads) => {
  global.fetch = jest.fn(() => respond({ success: true, leads }));
  const result = await service.syncLeadsFromServer();
  expect(result.error).toBeUndefined();
};

describe('parseCSV', () => {
  test('quoted cells keep their commas, doubled quotes and line breaks', () => {
    const text = '﻿Name,Note\r\n"Sharma, Rakesh","said ""hi""\nthen left"\r\nPlain,\n';
    expect(service.parseCSV(text)).toEqual([
      ['Name', 'Note'],
      ['Sharma, Rakesh', 'said "hi"\nthen left'],
      ['Plain', ''],
    ]);
  });

  test('a lone CR ends a row too, and an unterminated last row is kept', () => {
    expect(service.parseCSV('a,b\rc,d')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });
});

describe('importLeadsCSV', () => {
  const creates = () =>
    global.fetch.mock.calls
      .filter(([url]) => /action=create/.test(String(url)))
      .map(([, init]) => JSON.parse(init.body).lead);

  test('a value with a comma no longer shifts the columns after it', async () => {
    await load([]);
    global.fetch = jest.fn((url) => (LIST_URL.test(url) ? never() : respond({ success: true })));
    const csv = [
      'Lead ID,Name,Mobile,Email,Organization,Interested In,Source,Status,Submitted At,Page URL,UTM Source,UTM Medium,UTM Campaign,UTM Term,UTM Content,Notes,Message',
      'imp-1,"Sharma, Rakesh",+91 91111 11101,rakesh@example.com,"Sharma & Sons, Patna",Interior Design,import,Proposal Sent,2026-11-25T10:00:00.000Z,https://x.test/a,google,cpc,"winter, 2026",,,"Called once, will call back | Wants 3BHK","A 3BHK, about 1,400 sq. ft."',
    ].join('\r\n');

    const result = await service.importLeadsCSV(csv);

    expect(result).toEqual({ imported: 1, duplicates: 0, failed: 0 });
    const [lead] = creates();
    expect(lead).toMatchObject({
      lead_id: 'imp-1',
      name: 'Sharma, Rakesh',
      mobile: '9111111101',
      email: 'rakesh@example.com',
      organization: 'Sharma & Sons, Patna',
      service_interest: 'Interior Design',
      source: 'import',
      status: 'consultation_booked',
      submitted_at: '2026-11-25T10:00:00.000Z',
      page_url: 'https://x.test/a',
      utm_campaign: 'winter, 2026',
      message: 'A 3BHK, about 1,400 sq. ft.',
    });
    expect(lead.notes.map((n) => n.text)).toEqual(['Called once, will call back', 'Wants 3BHK']);
    expect(lead.notes.every((n) => n.id && n.timestamp)).toBe(true);
    expect(lead.activity).toEqual([expect.objectContaining({ action: 'Imported from CSV', status: 'consultation_booked' })]);
    expect(service.getLeadById('imp-1')).toMatchObject({ name: 'Sharma, Rakesh' });
  });

  test('export then import reproduces the lead (quotes, commas, line breaks, notes, message)', async () => {
    const original = baseLead({
      lead_id: 'round-1',
      name: 'Anand "Andy" Rai',
      organization: 'Rai, Rai & Co',
      status: 'procedure_scheduled',
      message: 'Line one,\nline two.',
      notes: [
        { id: 'n1', text: 'First, call', timestamp: '2026-11-25T10:00:00.000Z' },
        { id: 'n2', text: 'Second', timestamp: '2026-11-25T11:00:00.000Z' },
      ],
    });
    let written = '';
    const OriginalBlob = global.Blob;
    global.Blob = function CapturingBlob(parts, options) {
      written = parts.join('');
      return new OriginalBlob(parts, options);
    };
    global.URL.createObjectURL = jest.fn(() => 'blob:test');
    global.URL.revokeObjectURL = jest.fn();
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      service.exportLeadsCSV([original]);
    } finally {
      global.Blob = OriginalBlob;
      click.mockRestore();
    }
    expect(written.startsWith('﻿Lead ID,')).toBe(true);
    expect(written.split('\n')[0]).toMatch(/,Notes,Message$/);

    await load([]);
    global.fetch = jest.fn((url) => (LIST_URL.test(url) ? never() : respond({ success: true })));
    expect(await service.importLeadsCSV(written)).toEqual({ imported: 1, duplicates: 0, failed: 0 });
    const [lead] = creates();
    ['lead_id', 'name', 'mobile', 'email', 'organization', 'service_interest', 'source', 'status', 'submitted_at', 'message'].forEach(
      (key) => expect(lead[key]).toBe(original[key])
    );
    expect(lead.notes.map((n) => n.text)).toEqual(['First, call', 'Second']);
  });

  test('duplicates are skipped by id, mobile and email, and by what the server answers', async () => {
    await load([baseLead({ lead_id: 'held-1', mobile: '9000000001', email: 'held@example.com' })]);
    global.fetch = jest.fn((url, init) => {
      if (LIST_URL.test(url)) return never();
      const { lead } = JSON.parse(init.body);
      if (lead.mobile === '9000000004') return respond({ success: true, duplicate: true });
      if (lead.mobile === '9000000005') return respond({ error: 'Failed to save lead' }, { ok: false, status: 500 });
      return respond({ success: true });
    });
    const csv = [
      'Lead ID,Name,Mobile,Email',
      'held-1,Same Id,9000000009,',
      ',Same Mobile,90000 00001,',
      ',Same Email,,HELD@example.com',
      ',Server Knows,9000000004,',
      ',Server Refuses,9000000005,',
      ',New Person,9000000006,',
      ',,,',
    ].join('\n');

    const result = await service.importLeadsCSV(csv);

    expect(result).toEqual({ imported: 1, duplicates: 4, failed: 1 });
    const names = service.getLeads().map((l) => l.name);
    expect(names).toContain('New Person');
    expect(names).not.toContain('Server Knows');
    expect(names).not.toContain('Server Refuses');
  });

  test('a file without a Name, Mobile or Email column is refused, not imported as junk', async () => {
    await load([]);
    global.fetch = jest.fn(() => respond({ success: true }));
    const result = await service.importLeadsCSV('Date,Amount\n2026-11-25,100\n');
    expect(result.imported).toBe(0);
    expect(result.error).toMatch(/No Name, Mobile or Email column/);
    expect(creates()).toHaveLength(0);
  });

  test('an unknown status becomes "new"; a missing or unreadable date becomes the import time', async () => {
    await load([]);
    global.fetch = jest.fn((url) => (LIST_URL.test(url) ? never() : respond({ success: true })));
    await service.importLeadsCSV('Name,Mobile,Status,Submitted At\nA Person,9000000011,archived,not a date\n');
    const [lead] = creates();
    expect(lead.status).toBe('new');
    expect(Number.isNaN(Date.parse(lead.submitted_at))).toBe(false);
  });
});

describe('custom date range', () => {
  test('startOfLocalDay reads "YYYY-MM-DD" as that day in the local time zone', () => {
    expect(service.startOfLocalDay('2026-11-29').getTime()).toBe(new Date(2026, 10, 29).getTime());
    expect(service.startOfLocalDay('')).toBeNull();
    expect(service.startOfLocalDay('29/11/2026')).toBeNull();
  });

  test('a range keeps whole local days: the small hours of the first, the last minutes of the last', async () => {
    const at = (y, m, d, h, min) => new Date(y, m - 1, d, h, min).toISOString();
    await load([
      baseLead({ lead_id: 'before', submitted_at: at(2026, 11, 28, 23, 30) }),
      baseLead({ lead_id: 'early', submitted_at: at(2026, 11, 29, 0, 30) }),
      baseLead({ lead_id: 'late', submitted_at: at(2026, 11, 30, 23, 30) }),
      baseLead({ lead_id: 'after', submitted_at: at(2026, 12, 1, 0, 30) }),
    ]);
    const ids = service
      .getLeads({ dateRange: 'custom', startDate: '2026-11-29', endDate: '2026-11-30' })
      .map((l) => l.lead_id)
      .sort();
    expect(ids).toEqual(['early', 'late']);
  });
});

describe('writes', () => {
  test('a refused status change is reported, and the cache is re-read from the server', async () => {
    await load([baseLead()]);
    const failures = [];
    const off = service.onLeadWriteFailed((detail) => failures.push(detail));
    global.fetch = jest.fn((url) =>
      LIST_URL.test(url)
        ? respond({ success: true, leads: [baseLead()] })
        : respond({ error: 'Failed to save lead' }, { ok: false, status: 500 })
    );

    service.updateLeadStatus('fix-1', 'completed');
    expect(service.getLeadById('fix-1').status).toBe('completed'); // optimistic
    await flush();
    await flush();

    expect(failures).toEqual([{ action: 'update', error: 'Server returned 500 — Failed to save lead' }]);
    expect(global.fetch.mock.calls.some(([url]) => LIST_URL.test(url))).toBe(true);
    expect(service.getLeadById('fix-1').status).toBe('new'); // what the server holds
    off();
  });

  test('a network failure on delete is reported and the lead comes back', async () => {
    await load([baseLead()]);
    const failures = [];
    const off = service.onLeadWriteFailed((detail) => failures.push(detail));
    global.fetch = jest.fn((url) =>
      LIST_URL.test(url) ? respond({ success: true, leads: [baseLead()] }) : Promise.reject(new TypeError('Failed to fetch'))
    );

    service.deleteLead('fix-1');
    expect(service.getLeadById('fix-1')).toBeNull();
    await flush();
    await flush();

    expect(failures).toEqual([{ action: 'delete', error: 'Failed to fetch' }]);
    expect(service.getLeadById('fix-1')).not.toBeNull();
    off();
  });

  test('a list answer that a write overtook does not undo the write', async () => {
    await load([baseLead()]);
    const list = deferred();
    const update = deferred();
    global.fetch = jest.fn(() => list.promise);

    const poll = service.syncLeadsFromServer(); // sent before the change
    global.fetch = jest.fn((url) =>
      LIST_URL.test(url) ? respond({ success: true, leads: [baseLead({ status: 'contacted' })] }) : update.promise
    );
    service.updateLeadStatus('fix-1', 'contacted');

    list.resolve(response({ success: true, leads: [baseLead()] }));
    expect(await poll).toMatchObject({ stale: true });
    expect(service.getLeadById('fix-1').status).toBe('contacted');

    update.resolve(response({ success: true }));
    await flush();
    await flush();
    // The sync after the last write brings the server's copy.
    expect(global.fetch.mock.calls.filter(([url]) => LIST_URL.test(url))).toHaveLength(1);
    expect(service.getLeadById('fix-1').status).toBe('contacted');
  });
});

describe('load state', () => {
  test('not loaded until a list call succeeds; a failure is kept apart from "no leads"', async () => {
    expect(service.getLeadSyncState()).toEqual({ loaded: false, error: '' });
    const changes = jest.fn();
    const off = service.onLeadSyncState(changes);

    global.fetch = jest.fn(() => respond({ error: 'Lead store unreadable' }, { ok: false, status: 500 }));
    await service.syncLeadsFromServer();
    // With the server's own reason since the lead capture fix (1 December 2026).
    expect(service.getLeadSyncState()).toEqual({ loaded: false, error: 'Server returned 500 — Lead store unreadable' });

    global.fetch = jest.fn(() => respond({ success: true, leads: [] }));
    await service.syncLeadsFromServer();
    expect(service.getLeadSyncState()).toEqual({ loaded: true, error: '' });

    global.fetch = jest.fn(() => Promise.reject(new TypeError('Failed to fetch')));
    await service.syncLeadsFromServer();
    expect(service.getLeadSyncState()).toEqual({ loaded: true, error: 'Failed to fetch' });

    expect(changes).toHaveBeenCalledTimes(3);
    off();
  });
});
