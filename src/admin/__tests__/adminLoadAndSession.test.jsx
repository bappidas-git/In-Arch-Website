/* ============================================
   Admin load state, failed saves and the session
   — website check, 30 November 2026
   --------------------------------------------
   - A lead's page shows a loader while the store loads — never "Lead not
     found" for a lead that is about to appear — and, when the store cannot
     be read, the reason with "Try again".
   - A status change the server refuses is reported (it used to read
     "Status updated"), and the page shows the server's status again.
   - "Remember me" keeps a session for 30 days (24 hours without it), and a
     browser that refuses storage still signs in.
   - Signing out in another tab signs this one out (the `storage` event).
   The tests in this file share one copy of the lead service and run in
   order: the first one starts with nothing loaded.
   ============================================ */

import React from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LeadDetail from '../pages/LeadDetail';
import { AdminAuthProvider, useAdminAuth } from '../context/AdminAuthContext';
import {
  AUTH_STORAGE_KEY,
  REMEMBER_TIMEOUT,
  SESSION_TIMEOUT,
  setStoredAuth,
} from '../utils/adminAuth';

const lead = {
  lead_id: 'load-1',
  name: 'Ravi Shankar',
  mobile: '9876543210',
  email: '',
  organization: '',
  service_interest: 'Interior Design',
  state: '',
  message: 'A 3BHK flat.',
  source: 'contact-page',
  status: 'new',
  submitted_at: '2026-11-30T09:00:00.000Z',
  updated_at: '2026-11-30T09:00:00.000Z',
  notes: [],
  activity: [],
};

// Real responses carry their body as text (src/utils/leadsApiAnswer.js reads it so).
const answer = (ok, status, body) =>
  Promise.resolve({ ok, status, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) });
const ok = (body) => answer(true, 200, body);
const fail = (status, error) => answer(false, status, { error });

const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

const renderDetail = () =>
  render(
    <MemoryRouter initialEntries={['/admin/lms/lead/load-1']}>
      <Routes>
        <Route path="/admin/lms/lead/:leadId" element={<LeadDetail />} />
        <Route path="/admin/lms" element={<p>The leads list</p>} />
      </Routes>
    </MemoryRouter>
  );

describe('a lead’s page before and after the store loads', () => {
  test('loader while loading, the error and "Try again" when it fails, then the lead — never "Lead not found"', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    let settle;
    global.fetch = jest.fn(
      () =>
        new Promise((resolve) => {
          settle = resolve;
        })
    );
    const user = userEvent.setup();
    renderDetail();

    expect(screen.getByRole('status')).toHaveTextContent('Loading enquiry');
    expect(screen.queryByText('Lead not found')).not.toBeInTheDocument();

    // The list call fails: say so, with the reason, instead of "not found".
    await act(async () => {
      settle(fail(500, 'Lead store unreadable'));
    });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Couldn’t load the enquiries.');
    expect(alert).toHaveTextContent('Server returned 500');
    expect(screen.queryByText('Lead not found')).not.toBeInTheDocument();

    // "Try again" with the server back.
    global.fetch = jest.fn(() => ok({ success: true, leads: [lead] }));
    await user.click(within(alert).getByRole('button', { name: /^Try again/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Ravi Shankar' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    console.error.mockRestore();
  });

  test('a status change the server refuses is reported, and the server’s status comes back', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch = jest.fn((url) =>
      /action=list/.test(url) ? ok({ success: true, leads: [lead] }) : fail(500, 'Failed to save lead')
    );
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole('heading', { level: 1, name: 'Ravi Shankar' });

    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Converted' }));

    expect(
      await screen.findByText(
        'Couldn’t save the change (Server returned 500 — Failed to save lead). The lead has been reloaded from the server.'
      )
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('combobox')).toHaveTextContent('New'));
    console.error.mockRestore();
  });

  test('"Delete" hands the confirmation to the leads list', async () => {
    global.fetch = jest.fn(() => ok({ success: true, leads: [lead] }));
    const user = userEvent.setup();
    let seenState = null;
    const List = () => {
      const { useLocation } = require('react-router-dom');
      seenState = useLocation().state;
      return <p>The leads list</p>;
    };
    render(
      <MemoryRouter initialEntries={['/admin/lms/lead/load-1']}>
        <Routes>
          <Route path="/admin/lms/lead/:leadId" element={<LeadDetail />} />
          <Route path="/admin/lms" element={<List />} />
        </Routes>
      </MemoryRouter>
    );
    await screen.findByRole('heading', { level: 1, name: 'Ravi Shankar' });
    await user.click(screen.getAllByRole('button', { name: 'Delete Lead' })[0]);
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('The leads list')).toBeInTheDocument();
    expect(seenState).toEqual({ flash: 'Lead deleted' });
  });
});

describe('the session', () => {
  const originalCrypto = global.crypto;
  beforeAll(() => {
    // The browser's crypto.getRandomValues (the session token); jsdom has none.
    if (!global.crypto || !global.crypto.getRandomValues) global.crypto = require('crypto').webcrypto;
  });
  afterAll(() => {
    global.crypto = originalCrypto;
  });
  afterEach(() => {
    window.localStorage.clear();
    jest.restoreAllMocks();
  });

  test('"Remember me" keeps it for 30 days; without it, 24 hours', () => {
    const remembered = setStoredAuth('admin', true);
    expect(remembered.expiresAt - remembered.loginTime).toBe(REMEMBER_TIMEOUT);
    expect(REMEMBER_TIMEOUT).toBe(30 * 24 * 60 * 60 * 1000);
    expect(JSON.parse(window.localStorage.getItem(AUTH_STORAGE_KEY)).rememberMe).toBe(true);

    const plain = setStoredAuth('admin', false);
    expect(plain.expiresAt - plain.loginTime).toBe(SESSION_TIMEOUT);
    expect(SESSION_TIMEOUT).toBe(24 * 60 * 60 * 1000);
  });

  test('a browser that refuses storage still signs in, for this page', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const session = setStoredAuth('admin', false);
    expect(session).toMatchObject({ username: 'admin', persisted: false });
  });

  test('signing out in another tab signs this tab out', async () => {
    setStoredAuth('admin', false);
    const Who = () => {
      const { user, isLoading } = useAdminAuth();
      if (isLoading) return null;
      return <p>{user ? `Signed in as ${user.username}` : 'Signed out'}</p>;
    };
    render(
      <AdminAuthProvider>
        <Who />
      </AdminAuthProvider>
    );
    expect(await screen.findByText('Signed in as admin')).toBeInTheDocument();

    // Another tab removes the session: this tab hears it through `storage`.
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: AUTH_STORAGE_KEY }));
    });
    expect(screen.getByText('Signed out')).toBeInTheDocument();
  });
});
