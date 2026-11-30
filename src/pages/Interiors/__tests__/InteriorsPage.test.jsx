/* ============================================
   Interior Design (prompt 10): the page at /interior-design and its sections
   ============================================ */

import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { getService } from '../../../data/services';
import { processSteps } from '../../../data/process';
import { faqsById } from '../../../data/faqs';
import { projects } from '../../../data/projects';
import { philosophy } from '../../../data/studioContent';
import {
  interiorFaqIds,
  interiorProjectSlugs,
  materials,
  processNotes,
  renovation,
  roomStories,
  scopeGroups,
} from '../../../data/interiors';
import { seoConfig } from '../../../config/seo';
import InteriorsPage from '../InteriorsPage';
import InteriorsHero, { INTERIOR_SERVICE, leadArgs, PAGE_LABEL } from '../sections/InteriorsHero';
import RoomStories, { storyLinks } from '../sections/RoomStories';
import MaterialBoard, { DETAIL_SENTENCE, DRIFT } from '../sections/MaterialBoard';
import InteriorProcess, { stepCounter } from '../sections/InteriorProcess';
import InteriorProjects, { interiorTiles } from '../sections/InteriorProjects';
import InteriorFaq, { interiorFaqs } from '../sections/InteriorFaq';
import InteriorClosing from '../sections/InteriorClosing';

const mockOpen = jest.fn();
jest.mock('../../../context/ModalContext', () => ({
  useModal: () => ({ openLeadModal: mockOpen }),
}));

jest.mock('../../../components/shell/transition/usePageReady', () => () => {});

// Motion is checked in the browser, not here. In jsdom every box is 0 px, so
// each ScrollTrigger's end is 0 (falsy) and ScrollTrigger re-enters its own
// refresh while `once` triggers that have "already passed" kill themselves —
// an artifact of the missing layout that, with this page's mix of
// immediate and scroll-driven motion, throws. A plain ref keeps the markup.
jest.mock('../../../motion', () => {
  const actual = jest.requireActual('../../../motion');
  const { createRef } = jest.requireActual('react');
  return { ...actual, useMotionScope: () => createRef() };
});

const mockMedia = { desktop: false };
jest.mock('../../../components/shell/useMatchMedia', () => () => mockMedia.desktop);

// LineIcon fetches its SVG; no network in tests (CRA polyfills fetch with XHR).
const realFetch = global.fetch;

beforeAll(() => {
  jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
  global.fetch = () => Promise.resolve({ ok: false, text: () => Promise.resolve('') });
});

afterAll(() => {
  window.scrollTo.mockRestore();
  global.fetch = realFetch;
});

beforeEach(() => {
  mockOpen.mockClear();
  mockMedia.desktop = false;
});

const renderAt = (ui, entry = '/interior-design') =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <div className="ia">{ui}</div>
    </MemoryRouter>
  );

const squash = (text) => text.replace(/\s+/g, ' ').trim();

/** Image keys the rendered tree requests, read from the AVIF srcsets. */
const renderedKeys = (container) =>
  Array.from(container.querySelectorAll('source[type="image/avif"]')).map((source) =>
    source.getAttribute('srcset').split(' ')[0].replace(/^\/images\/inarch\//, '').replace(/-\d+\.avif$/, '')
  );

describe('InteriorsPage', () => {
  test('one ia root, one h1, eight bands in the planned tones, named, with the anchors', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/interior-design']}>
        <InteriorsPage />
      </MemoryRouter>
    );
    const root = container.firstChild;
    expect(root).toHaveClass('ia');
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    const bands = Array.from(root.children);
    expect(bands.map((band) => band.getAttribute('data-tone'))).toEqual([
      'paper',
      'sand',
      'paper',
      'dark',
      'sand',
      'paper',
      'sand',
      'dark',
    ]);
    expect(bands.every((band) => band.tagName === 'SECTION')).toBe(true);
    expect(bands.filter((band) => band.getAttribute('data-tone') === 'dark')).toHaveLength(2);
    expect(container.querySelector('#scope')).toBe(bands[1]);
    expect(container.querySelector('#process')).toBe(bands[4]);
    expect(container.querySelector('#projects')).toBe(bands[5]);
    expect(container.querySelector('#faq')).toBe(bands[6]);
    bands.forEach((band) => {
      const id = band.getAttribute('aria-labelledby');
      const heading = id && container.querySelector(`#${id}`);
      expect(heading).toBeTruthy();
      expect(['H1', 'H2']).toContain(heading.tagName);
    });
    // Headings in order: h1, then h2s, with h3s only below an h2.
    const levels = Array.from(container.querySelectorAll('h1, h2, h3, h4')).map((h) => Number(h.tagName[1]));
    levels.reduce((prev, level) => {
      expect(level - prev).toBeLessThanOrEqual(1);
      return level;
    });
    // Every headline carries exactly one accent phrase.
    container.querySelectorAll('h1, h2').forEach((h) => expect(h.querySelectorAll('em')).toHaveLength(1));
  });

  test('ten different photographs, none twice; only the hero is eager', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/interior-design']}>
        <InteriorsPage />
      </MemoryRouter>
    );
    const keys = renderedKeys(container).filter((key) => !key.startsWith('sw-'));
    // The stories' first photographs are in the DOM twice (the desktop frame
    // and the phone layout); CSS shows exactly one of them per width.
    expect(new Set(keys)).toEqual(
      new Set([
        'interiors-hero-tall',
        'interiors-inset',
        'interiors-living',
        'interiors-kitchen',
        'interiors-detail-c',
        'interiors-detail-a',
        'interiors-detail-b',
        'pr-walnut-cover-tall',
        'pr-panelled-cover-tall',
        'pr-graphite-cover-tall',
      ])
    );
    const imgs = Array.from(container.querySelectorAll('img'));
    const eager = imgs.filter((img) => img.getAttribute('loading') === 'eager');
    expect(eager).toHaveLength(1);
    expect(eager[0].getAttribute('fetchpriority')).toBe('high');
    expect(eager[0].getAttribute('srcset')).toMatch(/interiors-hero-tall/);
    imgs.forEach((img) => {
      expect(img).toHaveAttribute('width');
      expect(img).toHaveAttribute('height');
      expect(img).toHaveAttribute('sizes');
    });
    // Only this page uses the arch: hero, inset and story frames.
    expect(container.querySelectorAll('[data-m-media]').length).toBeGreaterThan(0);
  });
});

describe('InteriorsHero', () => {
  test('the h1, the lede verbatim, one primary action into the modal with context', () => {
    renderAt(<InteriorsHero />);
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(squash(h1.textContent)).toBe('Interiors, composed.');
    expect(h1.querySelector('em').textContent).toBe('composed.');
    expect(screen.getByText(getService('e02').description)).toBeInTheDocument();
    expect(PAGE_LABEL).toBe('Interior Design');
    const button = screen.getByRole('button', { name: /Plan your interior/ });
    expect(button).toHaveAttribute('data-primary-cta');
    fireEvent.click(button);
    expect(mockOpen).toHaveBeenCalledWith('interiors-hero', {
      service_interest: 'Interior Design',
      context: { label: 'Interior Design — hero', greeting: 'Hello IN-ARCH, I would like to discuss an interior project.' },
    });
    expect(screen.getByRole('link', { name: /See interior projects/ })).toHaveAttribute('href', '/interior-design#projects');
  });

  test('the lead arguments name the service by its own title', () => {
    expect(INTERIOR_SERVICE).toBe(getService('e02').title);
    expect(leadArgs('closing')).toEqual([
      'interiors-closing',
      {
        service_interest: 'Interior Design',
        context: { label: 'Interior Design — closing', greeting: 'Hello IN-ARCH, I would like to discuss an interior project.' },
      },
    ]);
  });

  test('the inset is the graphite kitchen, at most 200 px', () => {
    const { container } = renderAt(<InteriorsHero />);
    const inset = Array.from(container.querySelectorAll('img')).find((img) => /interiors-inset/.test(img.srcset));
    // Its drawn width (two hero columns less the ring), never above 188 px
    // — the 200 px box minus its 6 px paper ring (prompt 16).
    expect(inset.getAttribute('sizes')).toBe('(min-width: 1540px) 188px, 12.2vw');
    expect(inset.getAttribute('loading')).toBe('lazy');
  });
});

describe('ScopeSection', () => {
  test('four groups and the renovation block, items verbatim', async () => {
    const { default: ScopeSection } = await import('../sections/ScopeSection');
    const { container } = renderAt(<ScopeSection />);
    scopeGroups.forEach((group) => {
      expect(screen.getByRole('heading', { level: 3, name: group.title })).toBeInTheDocument();
      group.items.forEach((item) => expect(screen.getAllByText(item).length).toBeGreaterThan(0));
    });
    expect(screen.getByRole('heading', { level: 3, name: 'Renovation and upgrades' })).toBeInTheDocument();
    expect(screen.getByText(renovation.description)).toBeInTheDocument();
    renovation.items.forEach((item) => expect(screen.getByText(item)).toBeInTheDocument());
    expect(renovation.description).toBe(
      'We help transform existing spaces through thoughtful renovation, improved planning and contemporary design interventions.'
    );
    expect(squash(container.querySelector('h2').textContent)).toBe('Every room, considered.');
  });
});

describe('RoomStories', () => {
  test('three stories with the prompt wording and their project links', () => {
    renderAt(<RoomStories />);
    expect(roomStories.map((s) => s.title)).toEqual(['Living spaces', 'Kitchens', 'Made to measure']);
    roomStories.forEach((story) => {
      expect(screen.getByRole('heading', { level: 3, name: story.title })).toBeInTheDocument();
      expect(screen.getByText(story.text)).toBeInTheDocument();
    });
    // One "See this project" for a single project; both kitchens by title.
    expect(storyLinks(roomStories[0])).toEqual([
      { to: '/portfolio/arched-niche-living-room', label: 'See this project', hidden: 'Living Room with Arched Niches' },
    ]);
    expect(storyLinks(roomStories[1]).map((l) => l.label)).toEqual([
      'Black Kitchen with a Veined Splashback',
      'Ivory Kitchen with a Dark Worktop',
    ]);
    expect(screen.getByRole('link', { name: /^See this project ?: Living Room with Arched Niches$/ })).toHaveAttribute(
      'href',
      '/portfolio/arched-niche-living-room'
    );
    expect(screen.getByRole('link', { name: /Ivory Kitchen with a Dark Worktop/ })).toHaveAttribute(
      'href',
      '/portfolio/ivory-kitchen'
    );
  });
});

describe('MaterialBoard', () => {
  test('six square swatches with the given captions and the PDF sentence', () => {
    const { container } = renderAt(<MaterialBoard />);
    expect(DETAIL_SENTENCE).toBe(philosophy.find((p) => p.id === 'detail').text);
    expect(screen.getByText(DETAIL_SENTENCE)).toBeInTheDocument();
    expect(materials.map((m) => m.label)).toEqual([
      'Fluted panelling',
      'Veined stone-look surfaces',
      'Lattice-cut screens',
      'High-gloss cabinetry',
      'Framed wall mouldings',
      'Buttoned upholstery',
    ]);
    const captions = Array.from(container.querySelectorAll('figcaption')).map((c) => c.textContent);
    expect(captions).toEqual(materials.map((m) => m.label));
    const drifts = Array.from(container.querySelectorAll('[data-m-parallax]')).map((el) => Number(el.getAttribute('data-m-parallax')));
    expect(drifts).toHaveLength(6);
    drifts.forEach((d) => expect(d >= 3 && d <= 7).toBe(true));
    expect(DRIFT).toContain(7);
  });
});

describe('InteriorProcess', () => {
  test('seven steps verbatim, a counter, buttons and the two notes', () => {
    const { container } = renderAt(<InteriorProcess />);
    processSteps.forEach((step) => {
      expect(screen.getByRole('heading', { level: 3, name: step.title })).toBeInTheDocument();
      expect(screen.getByText(step.description)).toBeInTheDocument();
    });
    processNotes.forEach((note) => expect(screen.getByText(note)).toBeInTheDocument());
    expect(stepCounter(2)).toEqual({ shown: '3 / 7', spoken: 'Step 3 of 7' });
    expect(screen.getByText('Step 1 of 7')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous step' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Next step' })).not.toHaveAttribute('aria-disabled');
    // Below 1024 the row is focusable and named; from 1024 it is a plain list.
    expect(container.querySelector('#interiors-process-row')).toHaveAttribute('tabindex', '0');
  });

  test('from 1024 px the row is not a focus stop', () => {
    mockMedia.desktop = true;
    const { container } = renderAt(<InteriorProcess />);
    expect(container.querySelector('#interiors-process-row')).not.toHaveAttribute('tabindex');
  });
});

describe('InteriorProjects', () => {
  test('the three projects not pictured above, linking to their case studies', () => {
    renderAt(<InteriorProjects />);
    expect(interiorTiles().map((t) => t.slug)).toEqual(interiorProjectSlugs);
    interiorTiles().forEach((tile) => {
      const link = screen.getByRole('link', { name: new RegExp(tile.title) });
      expect(link).toHaveAttribute('href', tile.to);
    });
    // "all seven projects" is true of the data.
    expect(projects).toHaveLength(7);
    expect(screen.getByRole('link', { name: /Open the portfolio — all seven projects/ })).toHaveAttribute(
      'href',
      '/portfolio'
    );
  });
});

describe('InteriorFaq', () => {
  test('the five questions verbatim, all closed, multi-open; the schema lists the same five', () => {
    const { container } = renderAt(<InteriorFaq />);
    expect(interiorFaqs.map((f) => f.id)).toEqual(['q3', 'q4', 'q6', 'q7', 'q8']);
    expect(seoConfig.pages.interiors.faq).toEqual(interiorFaqIds);
    const headers = Array.from(container.querySelectorAll('[data-accordion-header]'));
    expect(headers).toHaveLength(5);
    headers.forEach((h) => expect(h).toHaveAttribute('aria-expanded', 'false'));
    fireEvent.click(headers[0]);
    fireEvent.click(headers[1]);
    expect(headers[0]).toHaveAttribute('aria-expanded', 'true');
    expect(headers[1]).toHaveAttribute('aria-expanded', 'true');
    faqsById(interiorFaqIds).forEach((faq) => {
      expect(container.querySelector(`#faq-${faq.id}`)).not.toBeNull();
      expect(squash(container.querySelector(`#faq-${faq.id}-header`).textContent)).toContain(squash(faq.question));
      expect(within(container).getByText(faq.answer, { exact: true, ignore: false })).toBeTruthy();
    });
  });
});

describe('InteriorClosing', () => {
  test('the drawn arch, the closing copy and its CTA', () => {
    const { container } = renderAt(<InteriorClosing />);
    expect(squash(screen.getByRole('heading', { level: 2 }).textContent)).toBe('Planning an interior?');
    expect(screen.getByText('Tell us about the rooms, the area and what you would like to change.')).toBeInTheDocument();
    expect(container.querySelector('[aria-hidden="true"][data-m="fade"]')).not.toBeNull();
    expect(container.querySelectorAll('img')).toHaveLength(0);
    const button = screen.getByRole('button', { name: /Book an interior consultation/ });
    expect(button).toHaveAttribute('data-primary-cta');
    fireEvent.click(button);
    expect(mockOpen).toHaveBeenCalledWith('interiors-closing', {
      service_interest: 'Interior Design',
      context: { label: 'Interior Design — closing', greeting: 'Hello IN-ARCH, I would like to discuss an interior project.' },
    });
    const whatsapp = screen.getByRole('link', { name: /WhatsApp/ });
    expect(whatsapp.getAttribute('href')).toMatch(/^https:\/\/wa\.me\//);
    // The page's own WhatsApp line (prompt 19).
    expect(decodeURIComponent(whatsapp.getAttribute('href').split('?text=')[1])).toBe('Hello IN-ARCH, I would like to discuss an interior project.');
    expect(whatsapp).toHaveAttribute('target', '_blank');
  });
});

describe('copy is truthful', () => {
  test('no fee, duration, warranty, rating or superlative on the page', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/interior-design']}>
        <InteriorsPage />
      </MemoryRouter>
    );
    const text = container.textContent;
    expect(text).not.toMatch(/₹|\bwarrant|guarantee|rating|award|best\b|leading|years? of|within \d|\d+ (days|weeks)/i);
  });
});
