/* ============================================
   Portfolio (prompt 11): the page at /portfolio, its filter and grid
   ============================================ */

import fs from 'fs';
import path from 'path';
import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { categories, projects } from '../../../data/projects';
import PortfolioPage from '../PortfolioPage';
import { FILTER_GROUP_LABEL } from '../sections/FilterBar';
import { INVITE_CONTEXT, INVITE_SOURCE } from '../sections/InviteTile';
import { projectCount } from '../sections/PortfolioHeader';
import { deskShape, deskSlot, phoneShape, shapeAt, tileLayout, tileSizes } from '../sections/ProjectGrid';
import { image as manifestImage, srcSet } from '../../../data/images';

const mockOpen = jest.fn();
jest.mock('../../../context/ModalContext', () => ({
  useModal: () => ({ openLeadModal: mockOpen }),
}));

jest.mock('../../../components/shell/transition/usePageReady', () => () => {});

// Motion is checked in the browser (jsdom has no layout; see the Interior
// Design page test for why ScrollTrigger cannot run here).
jest.mock('../../../motion', () => {
  const actual = jest.requireActual('../../../motion');
  const { createRef } = jest.requireActual('react');
  return { ...actual, useMotionScope: () => createRef() };
});

// The re-flow is checked in Chromium. jsdom reports no 3D-transform
// support, which sends GSAP down a transform path that Flip cannot drive
// there, so these tests run as a reduced-motion visitor (the grid simply
// re-renders — which is also what that visitor gets).
jest.mock('../../../motion/reducedMotion', () => ({
  prefersReducedMotion: () => true,
  useReducedMotion: () => true,
}));

let location;
const LocationProbe = () => {
  location = useLocation();
  return null;
};

const renderAt = (url = '/portfolio') =>
  render(
    <MemoryRouter initialEntries={['/', url]} initialIndex={1}>
      <PortfolioPage />
      <LocationProbe />
    </MemoryRouter>
  );

const visibleCells = (container) => Array.from(container.querySelectorAll('li[data-slug]')).filter((li) => !li.hidden);
const visibleSlugs = (container) => visibleCells(container).map((li) => li.getAttribute('data-slug'));
const chips = () => within(screen.getByRole('group', { name: FILTER_GROUP_LABEL })).getAllByRole('button');
const pressed = () => chips().filter((chip) => chip.getAttribute('aria-pressed') === 'true');

beforeAll(() => {
  jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterAll(() => {
  window.scrollTo.mockRestore();
});

beforeEach(() => mockOpen.mockClear());

describe('PortfolioPage', () => {
  test('one ia root, one h1, the header copy and the project count from the data', () => {
    const { container } = renderAt();
    expect(container.querySelectorAll('.ia')).toHaveLength(1);
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Selected work.');
    expect(screen.getByText('Interiors designed by the studio, shown as photographed.')).toBeInTheDocument();
    expect(screen.getByText('07 projects')).toBeInTheDocument();
    expect(projectCount(7)).toBe('07 projects');
    expect(projectCount(1)).toBe('01 project');
    // Two named bands, each a Section with a tone; the second has an h2.
    const bands = container.querySelectorAll('section[data-tone]');
    expect(bands).toHaveLength(2);
    bands.forEach((band) => expect(band.getAttribute('data-tone')).toBe('light'));
    expect(screen.getByRole('heading', { level: 2, name: 'Projects' })).toBeInTheDocument();
  });

  test('All: every project as a tile linking to its case study, then the invitation', () => {
    const { container } = renderAt();
    expect(visibleSlugs(container)).toEqual([...projects.map((p) => p.slug), '__invite']);
    projects.forEach((project, i) => {
      const link = container.querySelector(`a[href="/portfolio/${project.slug}"]`);
      expect(link).not.toBeNull();
      expect(link.textContent).toContain(String(i + 1).padStart(2, '0'));
      expect(within(link).getByRole('heading', { level: 3 }).textContent).toBe(project.title);
    });
    // No location, year, area or client on any tile.
    expect(container.textContent).not.toMatch(/\b(19|20)\d{2}\b|sq\.? ?ft|Client/);
  });

  test('chips: All and only the categories with projects, with counts; exactly one pressed', () => {
    renderAt();
    expect(chips().map((chip) => chip.textContent)).toEqual(['All7', 'Interior Design4', 'Modular Kitchens3']);
    expect(pressed().map((chip) => chip.textContent)).toEqual(['All7']);
    const empty = categories.filter((c) => !projects.some((p) => p.category === c.id));
    expect(empty).toHaveLength(4);
    empty.forEach((c) => expect(screen.queryByRole('button', { name: new RegExp(c.title) })).toBeNull());
  });

  test('pressing a chip filters, writes the URL (replace, keep scroll) and announces the result', () => {
    const { container } = renderAt('/portfolio?utm_source=test');
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('Showing all 7 projects');

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /Modular Kitchens/ }));
    });
    expect(location.search).toBe('?utm_source=test&category=modular-kitchens');
    expect(location.state).toEqual({ preserveScroll: true });
    expect(visibleSlugs(container)).toEqual([
      'graphite-gloss-kitchen',
      'black-and-veined-stone-kitchen',
      'ivory-kitchen',
      '__invite',
    ]);
    expect(pressed().map((chip) => chip.textContent)).toEqual(['Modular Kitchens3']);
    expect(status.textContent).toBe('Showing 3 projects in Modular Kitchens');

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /^All/ }));
    });
    expect(location.search).toBe('?utm_source=test');
    expect(visibleCells(container)).toHaveLength(8);
  });

  test('a direct URL applies the filter; the invitation takes the next slot', () => {
    const { container } = renderAt('/portfolio?category=interior-design');
    const cells = visibleCells(container);
    expect(cells.map((li) => li.getAttribute('data-slug'))).toEqual([
      'walnut-and-marble-living-hall',
      'arched-niche-living-room',
      'panelled-living-hall',
      'prayer-units',
      '__invite',
    ]);
    expect(cells.map((li) => li.getAttribute('data-slot'))).toEqual(['a', 'b', 'c', 'd', 'a']);
    expect(screen.getByRole('status').textContent).toBe('Showing 4 projects in Interior Design');
  });

  test.each([['/portfolio?category=landscape-outdoor-spaces'], ['/portfolio?category=nonsense']])(
    '%s: the empty state, no chip pressed, no invitation; "Show all work" clears it',
    (url) => {
      const { container } = renderAt(url);
      expect(screen.getByText('Nothing to show in this category yet.', { selector: 'p:not([role])' })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Two blank clipboards' })).toBeInTheDocument();
      expect(screen.getByRole('status').textContent).toBe('Nothing to show in this category yet.');
      expect(pressed()).toHaveLength(0);
      expect(visibleCells(container)).toHaveLength(0);

      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Show all work' }));
      });
      expect(location.search).toBe('');
      expect(visibleCells(container)).toHaveLength(8);
      expect(screen.queryByText('Show all work')).toBeNull();
      expect(document.activeElement).toBe(screen.getByRole('button', { name: /^All/ }));
    }
  );

  test('the invitation tile opens the sheet with its source and context', () => {
    renderAt();
    const button = screen.getByRole('button', { name: 'Start a project' });
    expect(button).toHaveAttribute('data-primary-cta');
    expect(screen.getByRole('heading', { level: 3, name: 'Your space, next.' })).toBeInTheDocument();
    fireEvent.click(button);
    expect(mockOpen).toHaveBeenCalledWith(INVITE_SOURCE, INVITE_CONTEXT);
    expect(mockOpen).toHaveBeenCalledWith('portfolio-invite', { context: { label: 'Portfolio' } });
  });

  const tileImages = (container) =>
    visibleCells(container)
      .map((li) => li.querySelector('img'))
      .filter(Boolean);

  test('only the first tile has priority; from 768 px the second loads eagerly; the rest are lazy', () => {
    const original = window.matchMedia;
    window.matchMedia = (query) => ({ ...original(query), matches: query === '(min-width: 768px)' });
    try {
      const imgs = tileImages(renderAt().container);
      expect(imgs).toHaveLength(7);
      expect(imgs[0]).toHaveAttribute('fetchpriority', 'high');
      expect(imgs[0]).toHaveAttribute('loading', 'eager');
      expect(imgs[1]).toHaveAttribute('loading', 'eager');
      expect(imgs[1]).not.toHaveAttribute('fetchpriority');
      imgs.slice(2).forEach((img) => expect(img).toHaveAttribute('loading', 'lazy'));
    } finally {
      window.matchMedia = original;
    }
  });

  test('on phones the second tile is below the fold: lazy', () => {
    const imgs = tileImages(renderAt().container);
    expect(imgs[0]).toHaveAttribute('loading', 'eager');
    imgs.slice(1).forEach((img) => expect(img).toHaveAttribute('loading', 'lazy'));
  });
});

describe('the grid pattern', () => {
  test('desktop A · B · C · D repeats; A and D are 3:2, B and C 4:5', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(deskSlot).join('')).toBe('abcdabcd');
    expect([0, 1, 2, 3].map(deskShape)).toEqual(['wide', 'tall', 'tall', 'wide']);
  });

  test('phones alternate 4:5 and 3:2; tablets are 4:5 throughout', () => {
    expect([0, 1, 2, 3].map(phoneShape)).toEqual(['tall', 'wide', 'tall', 'wide']);
    expect([0, 1, 2, 3].map((i) => shapeAt(i, 'tablet'))).toEqual(['tall', 'tall', 'tall', 'tall']);
  });

  test('each slot gets the matching cover crop per breakpoint', () => {
    const project = projects[0];
    const a = tileLayout(project, 0);
    expect(a).toMatchObject({ image: project.cover.tall, ratio: '4/5', ratioMd: '4/5', ratioLg: '3/2' });
    expect(a.art[0].image).toBe(project.cover.wide);
    const b = tileLayout(project, 1);
    expect(b).toMatchObject({ image: project.cover.wide, ratio: '3/2', ratioLg: '4/5' });
    expect(b.art.map((x) => x.image)).toEqual([project.cover.tall, project.cover.tall]);
  });
});

describe('the first tile preload in public/index.html', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../../../public/index.html'), 'utf8');
  const block = html.slice(html.indexOf('LCP image preload — /portfolio'));
  const script = block.slice(0, block.indexOf('</script>'));

  test('uses the first tile\'s sizes, so it fetches what the tile will pick', () => {
    expect(script).toContain(`"${tileSizes(0)}"`);
  });

  test('carries the first project\'s two cover crops, as in the manifest', () => {
    const first = projects[0];
    expect(script).toContain(`"${srcSet(manifestImage(first.cover.tall), 'avif')}"`);
    expect(script).toContain(`"${srcSet(manifestImage(first.cover.wide), 'avif')}"`);
    // phones and tablets 4:5, desktop 3:2 — the first tile's shapes
    expect(phoneShape(0)).toBe('tall');
    expect(shapeAt(0, 'tablet')).toBe('tall');
    expect(deskShape(0)).toBe('wide');
  });
});
