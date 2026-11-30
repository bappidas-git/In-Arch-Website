/* ============================================
   Case study (prompt 12): the page at /portfolio/:slug and its sections
   ============================================ */

import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { projects } from '../../../data/projects';
import { materials } from '../../../data/interiors';
import ProjectPage from '../ProjectPage';
import { projectFacts } from '../sections/ProjectFacts';
import { galleryItems, imageCap, slotSizes } from '../sections/ProjectGallery';
import { projectSwatches } from '../sections/ProjectDetails';
import { enquiryArgs, PROJECT_SERVICE } from '../sections/ProjectEnquiry';
import { titleParts } from '../sections/ProjectCover';
import { counterText, lightboxSizes } from '../sections/Lightbox';

const mockOpen = jest.fn();
jest.mock('../../../context/ModalContext', () => ({
  useModal: () => ({ openLeadModal: mockOpen }),
}));

jest.mock('../../../components/shell/transition/usePageReady', () => () => {});

// Motion is checked in the browser (jsdom has no layout; see the Interiors
// page test). A plain ref keeps the markup.
jest.mock('../../../motion', () => {
  const actual = jest.requireActual('../../../motion');
  const { createRef } = jest.requireActual('react');
  return { ...actual, useMotionScope: () => createRef(), useReducedMotion: () => true };
});

beforeAll(() => {
  jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterAll(() => {
  window.scrollTo.mockRestore();
});

beforeEach(() => {
  mockOpen.mockClear();
});

const renderAt = (slug) =>
  render(
    <MemoryRouter initialEntries={[`/portfolio/${slug}`]}>
      <Routes>
        <Route path="/portfolio/:slug" element={<ProjectPage />} />
      </Routes>
    </MemoryRouter>
  );

const bySlug = (slug) => projects.find((p) => p.slug === slug);

describe('ProjectPage', () => {
  test.each(projects.map((p) => [p.slug]))('%s: one h1, the title, the eyebrow number and category', (slug) => {
    const project = bySlug(slug);
    const { container } = renderAt(slug);
    const h1s = container.querySelectorAll('h1');
    expect(h1s).toHaveLength(1);
    expect(h1s[0].textContent.replace(/\s+/g, ' ').trim()).toBe(project.title);
    expect(h1s[0].querySelectorAll('em')).toHaveLength(1);
    const number = String(projects.indexOf(project) + 1).padStart(2, '0');
    expect(container.textContent).toContain(number);
    expect(screen.getByRole('link', { name: /Portfolio/ })).toHaveAttribute('href', '/portfolio');
    // Root scope and the tone rhythm.
    expect(container.firstChild).toHaveClass('ia');
    const tones = Array.from(container.querySelectorAll('section[data-tone]')).map((s) => s.getAttribute('data-tone'));
    const expected = ['dark', 'light', 'sand', ...(project.swatches ? ['light'] : []), 'light', 'dark'];
    expect(tones).toEqual(expected);
    // Every section is named.
    container.querySelectorAll('section').forEach((s) => {
      expect(s.getAttribute('aria-labelledby') || s.getAttribute('aria-label')).toBeTruthy();
    });
  });

  test('the facts rail shows exactly the four known pairs, in order, and nothing for the empty ones', () => {
    const project = bySlug('walnut-and-marble-living-hall');
    const { container } = renderAt(project.slug);
    const terms = Array.from(container.querySelectorAll('dt')).map((dt) => dt.textContent);
    expect(terms).toEqual(['Category', 'Project type', 'Scope', 'Design focus']);
    const values = Array.from(container.querySelectorAll('dd')).map((dd) => dd.textContent);
    expect(values).toEqual(['Interior Design', project.type, project.scope, project.focus]);
    expect(container.textContent).not.toMatch(/N\/A|On request|Location|Client|Year|Area\b/);
    expect(container.textContent).toContain(project.summary);
  });

  test('facts appear by themselves, in order, once the data has them', () => {
    const project = { ...bySlug('ivory-kitchen'), location: 'Boring Road', year: '2024' };
    const pairs = projectFacts(project, 'Modular Kitchens').filter((f) => f.value);
    expect(pairs.map((f) => f.label)).toEqual(['Category', 'Project type', 'Scope', 'Design focus', 'Location', 'Year']);
  });

  test('the gallery shows every photograph, captioned with its alt text; the count picks the layout', () => {
    [
      ['black-and-veined-stone-kitchen', 1],
      ['ivory-kitchen', 1],
      ['graphite-gloss-kitchen', 2],
      ['arched-niche-living-room', 3],
      ['prayer-units', 3],
    ].forEach(([slug, count]) => {
      const { container, unmount } = renderAt(slug);
      const list = container.querySelector('ul[data-count]');
      expect(list.getAttribute('data-count')).toBe(String(count));
      const items = galleryItems(bySlug(slug));
      expect(list.querySelectorAll('li')).toHaveLength(count);
      const captions = Array.from(list.querySelectorAll('figcaption')).map((c) => c.textContent);
      expect(captions).toEqual(items.map((i) => i.caption));
      const buttons = within(list).getAllByRole('button');
      expect(buttons).toHaveLength(count);
      buttons.forEach((b, i) => expect(b).toHaveAccessibleName(`Enlarge photograph ${i + 1} of ${count}`));
      unmount();
    });
  });

  test('no photograph is drawn wider than its file; the soft g-ph10 never above 480 px', () => {
    const items = galleryItems(bySlug('graphite-gloss-kitchen'));
    const side = items.find((i) => i.key === 'g-ph10');
    expect(side.cap).toBe(480);
    expect(slotSizes(2, 1, side.cap)).toBe('(min-width: 768px) 480px, calc(93.2vw - 1rem)');
    projects.forEach((p) => galleryItems(p).forEach((i) => expect(i.cap).toBeLessThanOrEqual(i.entry.width)));
    expect(imageCap({ width: 1920 })).toBe(1920);
  });

  test('details: the swatches with the material board captions, and none for projects without', () => {
    expect(projectSwatches(bySlug('graphite-gloss-kitchen'))).toEqual([]);
    const { container, unmount } = renderAt('graphite-gloss-kitchen');
    expect(screen.queryByRole('heading', { name: 'Details' })).toBeNull();
    unmount();
    renderAt('arched-niche-living-room');
    const details = screen.getByRole('region', { name: 'Details' });
    const captions = Array.from(details.querySelectorAll('figcaption')).map((c) => c.textContent);
    expect(captions).toEqual(['Fluted panelling', 'Buttoned upholstery']);
    expect(container).toBeTruthy();
  });

  test('every swatch belongs to the project its photograph was cut from', () => {
    projects.forEach((p) =>
      (p.swatches || []).forEach((key) => {
        const material = materials.find((m) => m.image === key);
        expect(material).toBeDefined();
        expect(material.project).toBe(p.slug);
      })
    );
  });

  test('the enquiry opens the sheet with the project as its context; not a primary CTA', () => {
    const project = bySlug('prayer-units');
    const { container } = renderAt(project.slug);
    const button = screen.getByRole('button', { name: /Discuss a project like this/ });
    expect(button).not.toHaveAttribute('data-primary-cta');
    expect(container.querySelector('[data-primary-cta]')).toBeNull();
    fireEvent.click(button);
    expect(mockOpen).toHaveBeenCalledWith('project-prayer-units', {
      service_interest: 'Interior Design',
      context: {
        label: 'Portfolio — Made-to-Measure Prayer Units',
        greeting: 'Hello IN-ARCH, I am interested in a project like Made-to-Measure Prayer Units.',
      },
    });
    // Beside it, WhatsApp opens with the project's own line (prompt 19).
    const whatsapp = screen.getByRole('link', { name: /^WhatsApp/ });
    expect(whatsapp).toHaveAttribute('target', '_blank');
    expect(decodeURIComponent(whatsapp.getAttribute('href').split('?text=')[1])).toBe(
      'Hello IN-ARCH, I am interested in a project like Made-to-Measure Prayer Units.'
    );
    expect(PROJECT_SERVICE).toBe('Interior Design');
    expect(enquiryArgs(project)[0]).toBe('project-prayer-units');
  });

  test('the next project is one link to the successor; the last leads to the first', () => {
    projects.forEach((project, i) => {
      const next = projects[(i + 1) % projects.length];
      const { unmount } = renderAt(project.slug);
      // Named by its visible text (prompt 18, WCAG 2.5.3).
      const link = screen.getByRole('link', { name: `Next project ${next.title}` });
      expect(link).toHaveAttribute('href', `/portfolio/${next.slug}`);
      unmount();
    });
  });

  test('an unknown slug renders the not-found content, not a redirect', () => {
    const { container } = renderAt('does-not-exist');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Page not found');
    // The IN-ARCH 404 (prompt 14), not a case study.
    expect(screen.getByRole('link', { name: /Back to home/ })).toHaveAttribute('href', '/');
    expect(container.querySelector('[data-tone="light"]')).not.toBeNull();
    expect(screen.queryByRole('link', { name: /Next project/ })).toBeNull();
  });

  test('nothing unknown is shown: no verified badge, no invented facts', () => {
    const { container } = renderAt('panelled-living-hall');
    expect(container.textContent).not.toMatch(/verified|sq\.? ?ft|lakh|crore|client:|20\d\d/i);
  });
});

describe('Lightbox', () => {
  test('opens at the pressed photograph, moves with the buttons and arrow keys, closes on Escape', () => {
    jest.useFakeTimers();
    renderAt('prayer-units');
    const gallery = document.querySelector('ul[data-count]');
    const openers = within(gallery).getAllByRole('button');
    openers[1].focus();
    fireEvent.click(openers[1]);

    const dialog = screen.getByRole('dialog', { name: /Made-to-Measure Prayer Units: photographs/ });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByText('2 / 3')).toBeInTheDocument();
    expect(within(dialog).getByText('Photograph 2 of 3')).toBeInTheDocument();
    expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Close photographs' }));
    expect(document.body.style.position).toBe('fixed');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Next photograph' }));
    expect(within(dialog).getByText('3 / 3')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Next photograph' })).toHaveAttribute('aria-disabled', 'true');
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
    expect(within(dialog).getByText('1 / 3')).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(within(dialog).getByText('2 / 3')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.body.style.position).toBe('');
    expect(document.activeElement).toBe(openers[1]);
    act(() => {
      jest.runOnlyPendingTimers();
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    jest.useRealTimers();
  });

  test('a single photograph has no previous / next buttons', () => {
    renderAt('ivory-kitchen');
    fireEvent.click(within(document.querySelector('ul[data-count]')).getByRole('button'));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).queryByRole('button', { name: /Next photograph|Previous photograph/ })).toBeNull();
    expect(within(dialog).getByText('1 / 1')).toBeInTheDocument();
  });

  test('helpers: the counter and the sizes that fit the viewport', () => {
    expect(counterText(0, 3)).toEqual({ visible: '1 / 3', spoken: 'Photograph 1 of 3' });
    expect(lightboxSizes(0.8)).toBe('(min-aspect-ratio: 800/1000) calc((100vh - 96px) * 0.800), 100vw');
    expect(titleParts('Graphite Gloss Kitchen')).toEqual({ lead: 'Graphite Gloss', accent: 'Kitchen' });
    expect(titleParts('Kitchen')).toEqual({ lead: '', accent: 'Kitchen' });
  });
});

describe('the cover preload in public/index.html', () => {
  const fs = require('fs');
  const path = require('path');
  const { image: manifestImage, srcSet } = require('../../../data/images');
  const { COVER_TALL_SIZES, COVER_WIDE_SIZES, coverArt } = require('../sections/ProjectCover');
  const html = fs.readFileSync(path.join(__dirname, '../../../../public/index.html'), 'utf8');
  const block = html.slice(html.indexOf('LCP image preload — /portfolio/<slug>'));
  const script = block.slice(0, block.indexOf('</script>'));
  const covers = JSON.parse(script.match(/var covers = (\{.*\});/)[1]);

  test('covers every project, and only the projects', () => {
    expect(Object.keys(covers).sort()).toEqual(projects.map((p) => p.slug).sort());
  });

  test('each entry builds exactly the cover sets the page will pick from', () => {
    const build = (key, widths) => widths.map((w) => `/images/inarch/${key}-${w}.avif ${w}w`).join(', ');
    projects.forEach((p) => {
      const [prefix, tall, wide] = covers[p.slug];
      expect(`${prefix}-tall`).toBe(p.cover.tall);
      expect(`${prefix}-wide`).toBe(p.cover.wide);
      expect(build(p.cover.tall, tall)).toBe(srcSet(manifestImage(p.cover.tall), 'avif'));
      expect(build(p.cover.wide, wide)).toBe(srcSet(manifestImage(p.cover.wide), 'avif'));
    });
  });

  test('uses the cover\'s sizes and breakpoint', () => {
    // Height-aware since prompt 16: the preload must ask for the same file.
    expect(script).toContain(`sizes: "${COVER_TALL_SIZES}"`);
    expect(script.replace(/\s+/g, ' ')).toContain(`sizes: "${COVER_WIDE_SIZES}"`);
    expect(script).toContain('link.setAttribute("imagesizes", crops[j].sizes)');
    expect(coverArt(projects[0])[0].sizes).toBe(COVER_TALL_SIZES);
    expect(coverArt(projects[0])[0].media).toBe('(max-width: 767px)');
    expect(script).toContain('media: "(max-width: 767px)"');
    expect(script).toContain('media: "(min-width: 768px)"');
  });
});
