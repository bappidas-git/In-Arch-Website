/* ============================================
   lazyWithPreload (prompt 14): preload once, retry after a failed import
   ============================================ */

import React, { Suspense } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import lazyWithPreload from '../lazyWithPreload';
import ErrorBoundary from '../../components/shell/ErrorBoundary';

const Page = () => <p>The page</p>;

describe('lazyWithPreload', () => {
  let errorSpy;
  beforeEach(() => {
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => errorSpy.mockRestore());

  test('preload and render share one import', async () => {
    const factory = jest.fn(() => Promise.resolve({ default: Page }));
    const Lazy = lazyWithPreload(factory);
    await Lazy.preload();
    await act(async () => {
      render(
        <Suspense fallback={<p>Loading</p>}>
          <Lazy />
        </Suspense>
      );
    });
    expect(await screen.findByText('The page')).toBeInTheDocument();
    expect(factory).toHaveBeenCalledTimes(1);
  });

  test('a failed chunk shows the error state, and "Try again" imports it afresh', async () => {
    let attempt = 0;
    const factory = jest.fn(() => {
      attempt += 1;
      return attempt === 1
        ? Promise.reject(Object.assign(new Error('Loading chunk 1 failed.'), { name: 'ChunkLoadError' }))
        : Promise.resolve({ default: Page });
    });
    const Lazy = lazyWithPreload(factory);
    await act(async () => {
      render(
        <MemoryRouter>
          <ErrorBoundary onRetry={Lazy.retry}>
            <Suspense fallback={<p>Loading</p>}>
              <Lazy />
            </Suspense>
          </ErrorBoundary>
        </MemoryRouter>
      );
    });
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(factory).toHaveBeenCalledTimes(1);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Try again/ }));
    });
    expect(await screen.findByText('The page')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(factory).toHaveBeenCalledTimes(2);
  });

  test('retry() does nothing when the import did not fail', async () => {
    const factory = jest.fn(() => Promise.resolve({ default: Page }));
    const Lazy = lazyWithPreload(factory);
    await Lazy.preload();
    Lazy.retry();
    await act(async () => {
      render(
        <Suspense fallback={<p>Loading</p>}>
          <Lazy />
        </Suspense>
      );
    });
    expect(await screen.findByText('The page')).toBeInTheDocument();
    expect(factory).toHaveBeenCalledTimes(1);
  });
});
