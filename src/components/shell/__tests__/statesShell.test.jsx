/* ============================================
   The shell's error and loading states (prompt 14)
   ============================================ */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ErrorBoundary, { ERROR_TITLE } from '../ErrorBoundary';
import RouteFallback, { LOADING_TEXT } from '../RouteFallback';

let shouldThrow = true;
const Boom = () => {
  if (shouldThrow) throw new Error('boom');
  return <p>Recovered page</p>;
};

describe('ErrorBoundary', () => {
  let errorSpy;
  beforeEach(() => {
    shouldThrow = true;
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => errorSpy.mockRestore());

  const renderBoundary = () =>
    render(
      <MemoryRouter>
        <ErrorBoundary>
          <Boom />
        </ErrorBoundary>
      </MemoryRouter>
    );

  test('catches a render error, logs it and shows the IN-ARCH error state', () => {
    const { container } = renderBoundary();
    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('ia');
    expect(alert).toHaveAttribute('data-tone', 'light');
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(ERROR_TITLE);
    expect(screen.getByRole('heading', { level: 2 }).className).toMatch(/ia-t-display-md/);
    expect(screen.getByRole('img').getAttribute('src')).toBe('/images/inarch/illustrations/something-broke.svg');
    expect(screen.getByRole('link', { name: /Back to home/ })).toHaveAttribute('href', '/');
    expect(errorSpy.mock.calls.some((call) => call[0] === 'Section Error:')).toBe(true);
    // No MUI in the public error state.
    expect(container.querySelector('[class*="Mui"]')).toBeNull();
  });

  test('"Try again" clears the error and renders the route again', () => {
    renderBoundary();
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: /Try again/ }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Recovered page')).toBeInTheDocument();
  });

  test('renders its children untouched when nothing throws', () => {
    shouldThrow = false;
    renderBoundary();
    expect(screen.getByText('Recovered page')).toBeInTheDocument();
  });
});

describe('RouteFallback', () => {
  test('a light, busy, static skeleton with a hidden "Loading page"', () => {
    const { container } = render(<RouteFallback />);
    const root = container.firstChild;
    expect(root).toHaveClass('ia');
    expect(root).toHaveAttribute('data-tone', 'light');
    expect(root).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText(LOADING_TEXT)).toHaveClass('ia-visually-hidden');
    // a label bar, two heading bars, one 4:5 block — all hidden from AT
    const blocks = container.querySelectorAll('[aria-hidden="true"]');
    expect(blocks).toHaveLength(4);
    expect(Array.from(blocks).some((el) => el.style.aspectRatio === '4 / 5')).toBe(true);
    // no spinner
    expect(container.querySelector('[role="progressbar"], svg')).toBeNull();
  });
});

describe('Skeleton with a ratio', () => {
  test('its height is auto, so aspect-ratio decides it', () => {
    const { container } = render(<RouteFallback />);
    const block = Array.from(container.querySelectorAll('[aria-hidden="true"]')).find((el) => el.style.aspectRatio);
    expect(block.style.height).toBe('auto');
  });
});
