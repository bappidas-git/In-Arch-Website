/* ============================================
   The lead sheet opened from the index overlay gives focus back to Menu
   --------------------------------------------
   The real shell (PublicLayout: the dock, the index overlay) with the real
   lead sheet (App's LeadModalWrapper, ModalContext, LeadModal), at phone
   width. The overlay's "Start a project" closes the overlay as it opens
   the sheet, so the sheet cannot give focus back to that button; closing
   the sheet must not leave focus on <body> (WCAG 2.4.3).

   jsdom has no layout and ignores `inert`, and the bug lives in exactly
   those two, so both are given here the way a browser has them:
   - `offsetParent` is the parent element for an element in the document,
     and null inside `notRendered` (a selector standing for display: none —
     the dock's phone bar from 1024 px);
   - `focus()` does nothing on an element inside [inert].
   Two more gaps only need stand-ins: `:focus-visible`, which jsdom 16's
   selector engine rejects (the dock asks it on focusin; it answers "no",
   as after a pointer), and `elementsFromPoint` (the dock's tone).
   ============================================ */

import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ModalProvider } from '../../../context/ModalContext';
import PublicLayout from '../../layout/PublicLayout/PublicLayout';
import { LeadModalWrapper } from '../../../App';

jest.mock('../../../utils/webhookSubmit', () => ({ submitLeadToWebhook: jest.fn() }));

let notRendered = null;
const realOffsetParent = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetParent');
const realFocus = HTMLElement.prototype.focus;
const realMatches = Element.prototype.matches;
const realScrollTo = window.scrollTo;

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
    configurable: true,
    get() {
      if (!this.isConnected || (notRendered && this.closest(notRendered))) return null;
      return this.parentElement;
    },
  });
  HTMLElement.prototype.focus = function focus(...args) {
    if (this.closest('[inert]')) return;
    realFocus.apply(this, args);
  };
  Element.prototype.matches = function matches(selector) {
    if (selector === ':focus-visible') return false;
    return realMatches.call(this, selector);
  };
  document.elementsFromPoint = () => [];
  window.scrollTo = jest.fn(); // the scroll lock puts the page back with it
});

afterAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'offsetParent', realOffsetParent);
  HTMLElement.prototype.focus = realFocus;
  Element.prototype.matches = realMatches;
  delete document.elementsFromPoint;
  window.scrollTo = realScrollTo;
});

beforeEach(() => {
  notRendered = null;
  window.sessionStorage.clear();
});

const renderShell = () =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <ModalProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<h1>Home</h1>} />
          </Route>
        </Routes>
        <LeadModalWrapper />
      </ModalProvider>
    </MemoryRouter>
  );

const dock = () => screen.getByRole('navigation', { name: 'Primary' });

/** Menu → the overlay's "Start a project": the sheet opens with its heading focused. */
const openSheetFromOverlay = async (user) => {
  const menu = within(dock()).getByRole('button', { name: 'Menu' });
  await user.click(menu);
  const overlay = screen.getByRole('navigation', { name: 'Site index' });
  expect(overlay.contains(document.activeElement)).toBe(true);
  await user.click(within(overlay).getByRole('button', { name: /start a project/i }));
  expect(overlay).toHaveAttribute('inert');
  expect(screen.getByRole('heading', { name: 'Tell us about your space.' })).toHaveFocus();
  return menu;
};

const closeWith = {
  Escape: (user) => user.keyboard('{Escape}'),
  'the Close button': (user) => user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' })),
  'a backdrop click': (user) => user.click(screen.getByRole('dialog').previousElementSibling),
};

describe('the lead sheet opened from the index overlay', () => {
  test.each(Object.keys(closeWith))('closed with %s, it gives focus back to the dock’s Menu button', async (how) => {
    const user = userEvent.setup();
    renderShell();
    const menu = await openSheetFromOverlay(user);
    await closeWith[how](user);
    expect(document.querySelector('[data-open] > [role="dialog"]')).toBeNull(); // closed (it may still be leaving)
    expect(menu).toHaveFocus();
    expect(dock()).not.toHaveAttribute('inert');
  });

  test('from 1024 px, where the dock has no Menu button, focus goes to the desktop dock’s first control', async () => {
    const user = userEvent.setup();
    renderShell();
    await openSheetFromOverlay(user);
    notRendered = '.compact'; // the phone bar is display: none from 1024 px
    await user.keyboard('{Escape}');
    expect(within(dock()).getByRole('link', { name: /— home$/ })).toHaveFocus();
  });
});

describe('every other opener keeps its own focus return', () => {
  test('the dock’s "Start a project" gets focus back itself', async () => {
    const user = userEvent.setup();
    renderShell();
    const cta = within(dock()).getAllByRole('button', { name: /start a project/i })[0];
    await user.click(cta);
    expect(screen.getByRole('heading', { name: 'Tell us about your space.' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(cta).toHaveFocus();
  });

  test('Escape in the overlay itself still returns focus to Menu', async () => {
    const user = userEvent.setup();
    renderShell();
    const menu = within(dock()).getByRole('button', { name: 'Menu' });
    await user.click(menu);
    const overlay = screen.getByRole('navigation', { name: 'Site index' });
    await user.keyboard('{Escape}');
    expect(overlay).not.toHaveAttribute('data-open');
    expect(menu).toHaveFocus();
  });
});
