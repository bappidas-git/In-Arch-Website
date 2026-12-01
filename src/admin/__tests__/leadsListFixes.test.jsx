/* ============================================
   The leads list — website check, 30 November 2026
   --------------------------------------------
   - The header checkbox reflects the leads on the CURRENT page: page 2 no
     longer reads "all selected" after page 1 was selected, and unticking it
     leaves page 1's selection alone.
   - A lead that a search takes off the list leaves the selection, so a bulk
     delete can only reach what is on screen.
   - Deleting the last lead of the last page moves back a page instead of
     leaving an empty table ("11–10 of 10").
   The real lead service runs against a mocked fetch.
   ============================================ */

import React from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LeadManagement from '../pages/LeadManagement';
import { syncLeadsFromServer } from '../utils/leadService';

const NAMES = ['Aarti', 'Bhavesh', 'Chetan', 'Divya', 'Eklavya', 'Farhan', 'Gauri', 'Harsh', 'Ishita', 'Jatin', 'Kavya', 'Lalit'];

const makeLeads = (count) =>
  NAMES.slice(0, count).map((name, i) => ({
    lead_id: `list-${i}`,
    name,
    mobile: `90000000${String(i).padStart(2, '0')}`,
    email: `${name.toLowerCase()}@example.com`,
    organization: '',
    service_interest: 'Interior Design',
    state: '',
    message: '',
    source: 'contact-page',
    status: 'new',
    // Newest first in the table: Aarti is the newest.
    submitted_at: new Date(Date.UTC(2026, 10, 30, 12 - i)).toISOString(),
    updated_at: new Date(Date.UTC(2026, 10, 30, 12 - i)).toISOString(),
    notes: [],
    activity: [],
  }));

let serverLeads = [];
const originalFetch = global.fetch;

beforeEach(async () => {
  global.fetch = jest.fn((url, init) => {
    if (/action=delete/.test(url)) {
      const { lead_ids: ids } = JSON.parse(init.body);
      serverLeads = serverLeads.filter((l) => !ids.includes(l.lead_id));
    }
    const body = /action=list/.test(url) ? { success: true, leads: serverLeads } : { success: true };
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) });
  });
});

afterEach(() => {
  global.fetch = originalFetch;
});

const renderList = async (count) => {
  serverLeads = makeLeads(count);
  await act(async () => {
    await syncLeadsFromServer();
  });
  render(
    <MemoryRouter initialEntries={['/admin/lms']}>
      <Routes>
        <Route path="/admin/lms" element={<LeadManagement />} />
      </Routes>
    </MemoryRouter>
  );
  const table = await screen.findByRole('table');
  return table;
};

const headerBox = () => screen.getByRole('checkbox', { name: 'Select every lead on this page' });
const selectionBar = () => screen.queryByText(/leads? selected$/);
const rowNames = (table) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[1].textContent);

test('the header checkbox follows the current page, and keeps the other pages’ selection', async () => {
  const user = userEvent.setup();
  await renderList(12);

  await user.click(headerBox());
  expect(selectionBar()).toHaveTextContent('10 leads selected');

  await user.click(screen.getByRole('button', { name: 'Go to next page' }));
  expect(headerBox()).not.toBeChecked();
  expect(headerBox()).toHaveAttribute('data-indeterminate', 'false');
  expect(selectionBar()).toHaveTextContent('10 leads selected');

  await user.click(headerBox());
  expect(selectionBar()).toHaveTextContent('12 leads selected');
  await user.click(headerBox());
  expect(selectionBar()).toHaveTextContent('10 leads selected');
});

test('a lead a search hides leaves the selection; a bulk delete reaches only what is shown', async () => {
  const user = userEvent.setup();
  const table = await renderList(12);

  await user.click(within(table).getByRole('checkbox', { name: 'Select Aarti' }));
  await user.click(within(table).getByRole('checkbox', { name: 'Select Bhavesh' }));
  expect(selectionBar()).toHaveTextContent('2 leads selected');

  await user.type(screen.getByRole('textbox', { name: 'Search leads' }), 'Chetan');
  expect(selectionBar()).not.toBeInTheDocument();

  await user.click(within(screen.getByRole('table')).getByRole('checkbox', { name: 'Select Chetan' }));
  expect(selectionBar()).toHaveTextContent('1 lead selected');
  await user.click(screen.getByRole('button', { name: /delete selected/i }));
  const dialog = await screen.findByRole('dialog');
  expect(dialog).toHaveTextContent('Delete 1 lead?');
  await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

  await waitFor(() => expect(serverLeads.map((l) => l.name)).not.toContain('Chetan'));
  expect(serverLeads.map((l) => l.name)).toEqual(expect.arrayContaining(['Aarti', 'Bhavesh']));
});

test('deleting the only lead on the last page moves back to the page before', async () => {
  const user = userEvent.setup();
  await renderList(11);

  await user.click(screen.getByRole('button', { name: 'Go to next page' }));
  expect(rowNames(screen.getByRole('table'))).toEqual(['Kavya']);

  await user.click(within(screen.getByRole('table')).getByRole('button', { name: 'Delete Kavya' }));
  await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));

  await waitFor(() => expect(rowNames(screen.getByRole('table')))
    .toHaveLength(10));
  expect(screen.getByText('1–10 of 10')).toBeInTheDocument();
});
