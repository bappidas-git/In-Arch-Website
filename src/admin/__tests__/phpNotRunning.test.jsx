/* ============================================
   "Couldn't load the enquiries." when PHP is not running
   — lead capture fix, 1 December 2026
   --------------------------------------------
   The owner's screenshot: the dashboard and the leads page read
     Couldn't load the enquiries.
     Unexpected token '<', "<?php /* ="... is not valid JSON
   because the server sent leads.php's source instead of running it (under
   `npm start`, or on a host without PHP). The notice now says that, and
   how to fix it; "Try again" loads the lead once the API answers.
   ============================================ */

import fs from 'fs';
import path from 'path';
import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LeadDetail from '../pages/LeadDetail';

const PHP_SOURCE = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'public', 'api', 'leads.php'), 'utf8');

const answer = (text, status = 200) =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, text: () => Promise.resolve(text) });

const lead = {
  lead_id: 'php-ui-1',
  name: 'Meera Jha',
  mobile: '9000000011',
  email: '',
  organization: '',
  service_interest: 'Interior Design',
  status: 'new',
  submitted_at: '2026-12-01T05:00:00.000Z',
  updated_at: '2026-12-01T05:00:00.000Z',
  notes: [],
  activity: [],
};

const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
});

test('the notice names PHP and the fix — not a JSON parse error — and "Try again" recovers', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  global.fetch = jest.fn(() => answer(PHP_SOURCE));
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={['/admin/lms/lead/php-ui-1']}>
      <Routes>
        <Route path="/admin/lms/lead/:leadId" element={<LeadDetail />} />
      </Routes>
    </MemoryRouter>
  );

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('Couldn’t load the enquiries.');
  expect(alert).toHaveTextContent('The server sent back the code of api/leads.php instead of running it: PHP is not running for the lead API.');
  expect(alert).not.toHaveTextContent('Unexpected token');

  global.fetch = jest.fn(() => answer(JSON.stringify({ success: true, leads: [lead] })));
  await user.click(within(alert).getByRole('button', { name: /^Try again/ }));
  expect(await screen.findByRole('heading', { level: 1, name: 'Meera Jha' })).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
