/* ============================================
   The admin and an answer that is not leads.php's — lead capture fix,
   1 December 2026
   --------------------------------------------
   Under `npm start`, or on a host that does not run PHP, /api/leads.php
   comes back as its own source. The dashboard and the leads page showed
   "Couldn't load the enquiries. Unexpected token '<', "<?php /* ="... is
   not valid JSON". They now say what happened and what fixes it; a write or
   an import that such a server "accepts" is reported as not saved.

   Each test loads a fresh copy of the service: its cache is module state.
   ============================================ */

import fs from 'fs';
import path from 'path';

const PHP_SOURCE = fs.readFileSync(path.join(__dirname, '..', '..', '..', '..', 'public', 'api', 'leads.php'), 'utf8');

const answer = (text, status = 200) =>
  Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(typeof text === 'string' ? text : JSON.stringify(text)),
  });

const flush = () => new Promise((r) => setTimeout(r, 0));

const lead = {
  lead_id: 'php-1',
  name: 'Asha Verma',
  mobile: '9876543210',
  email: '',
  organization: '',
  service_interest: 'Interior Design',
  status: 'new',
  submitted_at: '2026-12-01T05:00:00.000Z',
  updated_at: '2026-12-01T05:00:00.000Z',
  notes: [],
  activity: [],
};

let service;
const originalFetch = global.fetch;

beforeEach(() => {
  jest.resetModules();
  service = require('../leadService');
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
});

describe('loading the enquiries', () => {
  test('leads.php’s source: the reason names PHP and its fix, never the JSON parse error', async () => {
    global.fetch = jest.fn(() => answer(PHP_SOURCE));
    const result = await service.syncLeadsFromServer();
    expect(result.error).toMatch(/^The server sent back the code of api\/leads\.php instead of running it/);
    expect(result.error).not.toMatch(/Unexpected token/);
    expect(service.getLeadSyncState()).toEqual({ loaded: false, error: result.error });
    expect(service.getLeads()).toEqual([]);
  });

  test('the site’s page instead of the API, and a 200 without the list, are errors — never an empty inbox', async () => {
    global.fetch = jest.fn(() => answer('<!doctype html><html lang="en">'));
    expect((await service.syncLeadsFromServer()).error).toMatch(/web page instead of the lead API/);

    global.fetch = jest.fn(() => answer({ success: true }));
    expect((await service.syncLeadsFromServer()).error).toMatch(/without the list of enquiries/);
    expect(service.getLeadSyncState().loaded).toBe(false);
  });

  test('the API’s own failure keeps its reason', async () => {
    global.fetch = jest.fn(() => answer({ error: 'Lead store unreadable' }, 500));
    expect((await service.syncLeadsFromServer()).error).toBe('Server returned 500 — Lead store unreadable');
  });

  test('the API’s list still loads', async () => {
    global.fetch = jest.fn(() => answer({ success: true, leads: [lead] }));
    const result = await service.syncLeadsFromServer();
    expect(result).toEqual({ synced: 1, added: 1, updated: 0, removed: 0 });
    expect(service.getLeadSyncState()).toEqual({ loaded: true, error: '' });
  });
});

describe('saving', () => {
  test('a status change "accepted" with leads.php’s source is reported as not saved', async () => {
    global.fetch = jest.fn(() => answer({ success: true, leads: [lead] }));
    await service.syncLeadsFromServer();

    const failures = [];
    const stop = service.onLeadWriteFailed((detail) => failures.push(detail));
    global.fetch = jest.fn((url) => (/action=list/.test(url) ? answer({ success: true, leads: [lead] }) : answer(PHP_SOURCE)));
    service.updateLeadStatus('php-1', 'contacted');
    await flush();
    await flush();
    stop();

    expect(failures).toEqual([{ action: 'update', error: expect.stringMatching(/PHP is not running for the lead API/) }]);
    // The reconcile puts back what the server really holds.
    await flush();
    expect(service.getLeadById('php-1').status).toBe('new');
  });

  test('a CSV import that such a server "accepts" stores nothing and says why', async () => {
    global.fetch = jest.fn(() => answer({ success: true, leads: [] }));
    await service.syncLeadsFromServer();

    global.fetch = jest.fn((url) => (/action=list/.test(url) ? new Promise(() => {}) : answer(PHP_SOURCE)));
    const result = await service.importLeadsCSV('Name,Mobile\nRavi Shankar,9000000001\nMeera Jha,9000000002\n');
    expect(result).toMatchObject({ imported: 0, duplicates: 0, failed: 2 });
    expect(result.error).toMatch(/^The server sent back the code of api\/leads\.php/);
    expect(service.getLeads()).toEqual([]);
  });
});
