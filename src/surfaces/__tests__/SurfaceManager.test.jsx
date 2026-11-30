/* ============================================
   One surface per document (prompt 14)
   ============================================ */

import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import SurfaceManager from '../SurfaceManager';
import AdminBootFallback, { BOOT_BOX_STYLE, BOOT_LABEL } from '../AdminBootFallback';
import { hardNavigate } from '../surface';

jest.mock('../surface', () => ({
  ...jest.requireActual('../surface'),
  hardNavigate: jest.fn(),
}));

let navigate;
const Navigator = () => {
  navigate = useNavigate();
  return null;
};

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Navigator />
      <SurfaceManager>
        <Routes>
          <Route path="/" element={<p>Public home</p>} />
          <Route path="/about" element={<p>Public about</p>} />
          <Route path="/admin/*" element={<p>Admin screen</p>} />
        </Routes>
      </SurfaceManager>
    </MemoryRouter>
  );

beforeEach(() => {
  hardNavigate.mockClear();
  delete document.documentElement.dataset.surface;
});

describe('SurfaceManager', () => {
  test('renders nothing without children, as before', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <SurfaceManager />
      </MemoryRouter>
    );
    expect(container.innerHTML).toBe('');
    expect(document.documentElement.dataset.surface).toBe('public');
  });

  test('a navigation within the surface renders normally', () => {
    document.documentElement.dataset.surface = 'public';
    renderAt('/');
    act(() => navigate('/about'));
    expect(screen.getByText('Public about')).toBeInTheDocument();
    expect(hardNavigate).not.toHaveBeenCalled();
    expect(document.documentElement.dataset.surface).toBe('public');
  });

  test('public → admin: nothing of the admin renders; the URL loads as a new document', () => {
    document.documentElement.dataset.surface = 'public';
    renderAt('/');
    act(() => navigate('/admin/login?x=1#top'));
    expect(screen.queryByText('Admin screen')).toBeNull();
    expect(screen.queryByText('Public home')).toBeNull();
    expect(hardNavigate).toHaveBeenCalledWith('/admin/login?x=1#top');
    // The document keeps its own surface until the new one loads.
    expect(document.documentElement.dataset.surface).toBe('public');
  });

  test('admin → public: the same, the other way', () => {
    document.documentElement.dataset.surface = 'admin';
    renderAt('/admin/dashboard');
    expect(screen.getByText('Admin screen')).toBeInTheDocument();
    act(() => navigate('/'));
    expect(screen.queryByText('Public home')).toBeNull();
    expect(hardNavigate).toHaveBeenCalledWith('/');
    expect(document.documentElement.dataset.surface).toBe('admin');
  });
});

describe('AdminBootFallback', () => {
  test('the IN-ARCH splash drawn again: forest, the ivory mark, a hairline that fills', () => {
    const { container } = render(<AdminBootFallback />);
    const box = screen.getByRole('progressbar', { name: BOOT_LABEL });
    expect(box).toBe(container.firstChild);
    expect(box).toHaveAttribute('aria-busy', 'true');
    // The splash's ground and box (public/index.html, .ia-initial-loader).
    expect(BOOT_BOX_STYLE.background).toBe('#161E19');
    expect(box.style.minHeight).toBe('100vh');
    expect(box.style.display).toBe('flex');
    // The ivory monogram the surface script preloads, decorative.
    const mark = box.querySelector('img');
    expect(mark).toHaveAttribute('src', '/images/brand/inarch-mark-on-dark-266.png');
    expect(mark).toHaveAttribute('alt', '');
    expect(mark.style.height).toBe('56px');
    // The 120 px hairline and its terracotta-300 fill, on keyframes of its own.
    const fill = box.querySelector('span[aria-hidden="true"] > span');
    expect(fill.style.animation).toMatch(/admin-boot-fill 2s 0.2s/);
    expect(container.querySelector('style').textContent).toMatch(/@keyframes admin-boot-fill/);
    // Self-contained: inline styles only, nothing from MUI or a stylesheet.
    expect(container.querySelector('[class]')).toBeNull();
  });
});
