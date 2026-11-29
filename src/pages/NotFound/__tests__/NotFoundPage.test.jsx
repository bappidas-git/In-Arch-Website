/* ============================================
   The 404 (prompt 14)
   ============================================ */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NotFoundPage, { NOT_FOUND_SOURCE, NOT_FOUND_TEXT, notFoundLeadArgs } from '../NotFoundPage';

const mockOpen = jest.fn();
jest.mock('../../../context/ModalContext', () => ({
  useModal: () => ({ openLeadModal: mockOpen }),
}));

jest.mock('../../../components/shell/transition/usePageReady', () => () => {});

jest.mock('../../../motion', () => {
  const actual = jest.requireActual('../../../motion');
  const { createRef } = jest.requireActual('react');
  return { ...actual, useMotionScope: () => createRef(), useReducedMotion: () => true };
});

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/nonsense']}>
      <NotFoundPage />
    </MemoryRouter>
  );

beforeEach(() => mockOpen.mockClear());

describe('NotFoundPage', () => {
  test('one light band: the eyebrow, one h1 with one accent, the sentence', () => {
    const { container } = renderPage();
    expect(container.querySelector('.ia [data-tone="light"]')).not.toBeNull();
    const h1s = container.querySelectorAll('h1');
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent('Page not found.');
    expect(h1s[0].className).toMatch(/ia-t-display-xl/);
    expect(h1s[0].querySelectorAll('em')).toHaveLength(1);
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByText(NOT_FOUND_TEXT)).toBeInTheDocument();
  });

  test('the drawing has real alternative text', () => {
    renderPage();
    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('src', '/images/inarch/illustrations/not-found.svg');
    expect(img.getAttribute('alt')).toMatch(/404/);
  });

  test('"Back to home" is the page primary, and the quiet links lead on', () => {
    renderPage();
    const home = screen.getByRole('link', { name: /Back to home/ });
    expect(home).toHaveAttribute('href', '/');
    expect(home).toHaveAttribute('data-primary-cta');
    expect(screen.getByRole('link', { name: /Portfolio/ })).toHaveAttribute('href', '/portfolio');
    expect(screen.getByRole('link', { name: /Contact/ })).toHaveAttribute('href', '/contact');
  });

  test('"Start a project" opens the enquiry sheet with source "notfound"', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Start a project/ }));
    expect(mockOpen).toHaveBeenCalledTimes(1);
    expect(mockOpen).toHaveBeenCalledWith(...notFoundLeadArgs());
    expect(mockOpen.mock.calls[0][0]).toBe('notfound');
    expect(NOT_FOUND_SOURCE).toBe('notfound');
  });

  test('no Dulcey residue and no legacy classes', () => {
    const { container } = renderPage();
    expect(container.textContent).not.toMatch(/dulcey/i);
    expect(container.querySelector('.btn, .btn--primary, .display--sm')).toBeNull();
  });
});
