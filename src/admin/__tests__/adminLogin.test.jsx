/* ============================================
   The admin login screen (admin login fix, 30 November 2026)
   --------------------------------------------
   The owner was refused with the right username and password twice:
   the site being tested had been built with another login, and nothing on
   screen said so. The login now:
   - ignores spaces around what is typed (a pasted or autofilled trailing
     space was refused as "Invalid username or password"), and stores the
     username without them;
   - shows the build's date and commit under the copyright line, so a site
     says which build — and so which login — it holds; no stamp, no line.
   ============================================ */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AdminLoginRoute from '../components/AdminLoginRoute';
import { AUTH_STORAGE_KEY } from '../utils/adminAuth';

const USER = 'test-admin';
const PASS = 'test-password@123';
const KEYS = ['REACT_APP_ADMIN_USERNAME', 'REACT_APP_ADMIN_PASSWORD', 'REACT_APP_BUILD_TIME', 'REACT_APP_BUILD_COMMIT'];

const originalCrypto = global.crypto;
beforeAll(() => {
  // The browser's crypto.getRandomValues (the session token); jsdom has none.
  if (!global.crypto || !global.crypto.getRandomValues) global.crypto = require('crypto').webcrypto;
});
afterAll(() => {
  global.crypto = originalCrypto;
});

let saved;
beforeEach(() => {
  saved = KEYS.map((key) => process.env[key]);
  process.env.REACT_APP_ADMIN_USERNAME = USER;
  process.env.REACT_APP_ADMIN_PASSWORD = PASS;
  delete process.env.REACT_APP_BUILD_TIME;
  delete process.env.REACT_APP_BUILD_COMMIT;
  localStorage.clear();
});
afterEach(() => {
  KEYS.forEach((key, i) => {
    if (saved[i] === undefined) delete process.env[key];
    else process.env[key] = saved[i];
  });
  localStorage.clear();
});

const renderLogin = () =>
  render(
    <MemoryRouter initialEntries={['/admin/login']}>
      <Routes>
        <Route path="/admin/login" element={<AdminLoginRoute />} />
        <Route path="/admin/dashboard" element={<p>The dashboard</p>} />
      </Routes>
    </MemoryRouter>
  );

const signIn = async (username, password) => {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Username'), username);
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: /sign in/i }));
};

test('the right login with spaces around it signs in, and the username is stored without them', async () => {
  renderLogin();
  await signIn(` ${USER} `, `${PASS} `);

  expect(await screen.findByText('The dashboard')).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)).username).toBe(USER);
});

test('a wrong password is still refused, and no session is stored', async () => {
  renderLogin();
  await signIn(USER, `${PASS}x`);

  expect(await screen.findByText('Invalid username or password')).toBeInTheDocument();
  expect(screen.queryByText('The dashboard')).not.toBeInTheDocument();
  expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
});

test('a stamped build shows its date and commit under the copyright line', () => {
  process.env.REACT_APP_BUILD_TIME = '2026-11-30T09:15:00.000Z';
  process.env.REACT_APP_BUILD_COMMIT = 'abc1234';
  renderLogin();

  const line = screen.getByText(/^Built 30 Nov 2026, \d{2}:15 [ap]m · abc1234$/i);
  expect(line.closest('p')).toHaveTextContent(/^© \d{4} .+Built 30 Nov 2026/);
});

test('a build without a stamp (npm start, an older build) shows no build line', async () => {
  renderLogin();
  await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Welcome back.'));
  expect(screen.queryByText(/^Built /)).not.toBeInTheDocument();
  expect(screen.queryByText(/^Build /)).not.toBeInTheDocument();
});
