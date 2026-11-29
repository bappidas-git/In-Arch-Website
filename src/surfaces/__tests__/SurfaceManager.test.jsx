/* ============================================
   One surface per document (prompt 14)
   ============================================ */

import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import SurfaceManager from '../SurfaceManager';
import AdminBootFallback, { BOOT_BOX_STYLE } from '../AdminBootFallback';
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
  test('a self-contained replica: inline styles, an inline SVG and its own keyframes', () => {
    const { container } = render(<AdminBootFallback />);
    const box = container.firstChild;
    expect(box.style.minHeight).toBe('400px');
    expect(box.style.display).toBe('flex');
    // jsdom cannot parse a gradient, so read the value React is given.
    expect(BOOT_BOX_STYLE.background).toBe('linear-gradient(180deg, #F5F5F6 0%, #FFFFFF 100%)');
    const root = screen.getByRole('progressbar');
    expect(root.style.width).toBe('40px');
    expect(root.style.animation).toMatch(/admin-boot-fade 0.3s ease/);
    const svg = root.querySelector('svg');
    expect(svg.getAttribute('viewBox')).toBe('22 22 44 44');
    const circle = svg.querySelector('circle');
    expect(circle.getAttribute('r')).toBe('20.5');
    expect(circle.getAttribute('stroke-width')).toBe('3');
    expect(circle.style.animation).toMatch(/admin-boot-dash 1.4s ease-in-out infinite/);
    const css = container.querySelector('style').textContent;
    expect(css).toMatch(/@keyframes admin-boot-fade/);
    expect(css).toMatch(/@keyframes admin-boot-dash/);
    // Nothing from MUI.
    expect(container.querySelector('[class]')).toBeNull();
  });
});
