/* ============================================
   Expertise (prompt 09): the page at /expertise and its six sections
   ============================================ */

import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { studio } from '../../../data/siteConfig';
import { services, serviceTitles, SOMETHING_ELSE } from '../../../data/services';
import { processSteps } from '../../../data/process';
import { faqs } from '../../../data/faqs';
import { differentiators, differentiatorsIntro } from '../../../data/studioContent';
import ExpertisePage from '../ExpertisePage';
import ExpertiseHero, { heroLede, JUMP_LINKS, PLAN, lineStyle } from '../sections/ExpertiseHero';
import ServiceLedger, { DEFAULT_OPEN_ID, discussArgs, serviceIdFromHash } from '../sections/ServiceLedger';
import WhySection, { FIRST_COLUMN } from '../sections/WhySection';
import ProcessSection, { stepCount } from '../sections/ProcessSection';
import FaqSection, { faqItemId } from '../sections/FaqSection';
import ChooserSection, { CHOICES, CHOOSER_SOURCE, chooserArgs } from '../sections/ChooserSection';

const mockOpen = jest.fn();
jest.mock('../../../context/ModalContext', () => ({
  useModal: () => ({ openLeadModal: mockOpen }),
}));

jest.mock('../../../components/shell/transition/usePageReady', () => () => {});

// The ledger's index exists from 1024 px only; tests choose the width.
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

// The ledger lands on an item with a smooth scroll (hashScroll); ScrollTrigger's
// own refresh in jsdom calls scrollTo(0, 0), which is not a landing.
const LANDING = expect.objectContaining({ behavior: 'smooth' });

beforeEach(() => {
  mockOpen.mockClear();
  window.scrollTo.mockClear();
  mockMedia.desktop = false;
});

const renderAt = (ui, entry = '/expertise') =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <div className="ia">{ui}</div>
    </MemoryRouter>
  );

const oneAccent = (heading) => expect(heading.querySelectorAll('em')).toHaveLength(1);
const squash = (text) => text.replace(/\s+/g, ' ').trim();
const openIds = (container) =>
  Array.from(container.querySelectorAll('#services [data-accordion-header][aria-expanded="true"]')).map((b) =>
    b.id.replace(/-header$/, '')
  );

describe('ExpertisePage', () => {
  test('one ia root, one h1, six bands in the planned tones, the anchors Home links to', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/expertise']}>
        <ExpertisePage />
      </MemoryRouter>
    );
    const root = container.firstChild;
    expect(root).toHaveClass('ia');
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    const bands = Array.from(root.children);
    expect(bands.map((band) => band.getAttribute('data-tone'))).toEqual(['sand', 'light', 'dark', 'sand', 'light', 'dark']);
    expect(bands.every((band) => band.tagName === 'SECTION')).toBe(true);
    expect(container.querySelector('#services')).toBe(bands[1]);
    expect(container.querySelector('#process')).toBe(bands[3]);
    expect(container.querySelector('#faq')).toBe(bands[4]);
    services.forEach((service) => expect(container.querySelector(`#${service.id}`)).not.toBeNull());
    bands.forEach((band) => {
      const id = band.getAttribute('aria-labelledby');
      expect(id && container.querySelector(`#${id}`)).toBeTruthy();
    });
    // Headings in order: h1, then h2s, with h3s only below an h2.
    const levels = Array.from(container.querySelectorAll('h1, h2, h3')).map((h) => Number(h.tagName[1]));
    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((level, i) => expect(level - levels[i]).toBeLessThanOrEqual(1));
    // Every h2 carries at most one accent phrase.
    container.querySelectorAll('h1, h2').forEach((h) => expect(h.querySelectorAll('em').length).toBeLessThanOrEqual(1));
  });

  test('no in-page primary: the dock keeps the primary action', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/expertise']}>
        <ExpertisePage />
      </MemoryRouter>
    );
    expect(container.querySelectorAll('[data-primary-cta]')).toHaveLength(0);
  });

  test('says nothing the client did not supply: no fee, timeline, team, guarantee or invented trust', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/expertise']}>
        <ExpertisePage />
      </MemoryRouter>
    );
    const text = container.textContent;
    expect(text).not.toMatch(/["“”]/);
    expect(text).not.toMatch(/₹|rupee|per sq|weeks?\b|months?\b|team of|guarantee|award|rating|testimonial|years? of experience|since \d{4}|best\b/i);
    expect(text).not.toMatch(/dulcey|pharma|consulting/i);
  });

  test('a hash that names nothing on the page sends the arrival to the top; a known one does not', () => {
    render(
      <MemoryRouter initialEntries={['/expertise#e09']}>
        <ExpertisePage />
      </MemoryRouter>
    );
    expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
    window.scrollTo.mockClear();
    render(
      <MemoryRouter initialEntries={['/expertise#process']}>
        <ExpertisePage />
      </MemoryRouter>
    );
    expect(window.scrollTo).not.toHaveBeenCalledWith(expect.objectContaining({ top: 0, behavior: 'instant' }));
  });
});

describe('ExpertiseHero', () => {
  test('h1, lede with the place from studio, and the three in-page links', () => {
    renderAt(<ExpertiseHero />);
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(squash(h1.textContent)).toBe('Seven services. One considered process.');
    oneAccent(h1);
    expect(h1.querySelector('em')).toHaveTextContent('One considered process.');
    // "Seven" is the prompt's word: it must stay true of the data.
    expect(services).toHaveLength(7);
    expect(heroLede()).toBe(
      `Architectural design, residential planning, interior design, 3D visualisation and project consultancy in ${studio.address.city}, ${studio.address.region}.`
    );
    expect(screen.getByText(heroLede())).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'On this page' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['Services', 'Process', 'Questions']);
    expect(links.map((a) => a.getAttribute('href'))).toEqual(JUMP_LINKS.map((l) => `/expertise#${l.id}`));
  });

  test('the drawing is decorative, one terracotta line, every line drawn from an end', () => {
    const { container } = renderAt(<ExpertiseHero />);
    const plan = container.querySelector('[aria-hidden="true"] [data-m="rule"]').parentElement;
    expect(plan).toHaveAttribute('aria-hidden', 'true');
    expect(plan.children).toHaveLength(PLAN.length);
    expect(PLAN.filter((line) => line.accent)).toHaveLength(1);
    Array.from(plan.children).forEach((el, i) => {
      const { d, from } = PLAN[i];
      expect(el).toHaveAttribute('data-m-origin', from);
      expect(d === 'h' ? ['left', 'right'] : ['top', 'bottom']).toContain(from);
      expect(el).toHaveAttribute('data-m-now');
    });
    // Every line stays inside its 3:2 box.
    PLAN.forEach((line) => {
      const style = lineStyle(line);
      const end = parseFloat(line.d === 'h' ? style.left : style.top) + parseFloat(line.d === 'h' ? style.width : style.height);
      expect(end).toBeLessThanOrEqual(100);
    });
  });
});

describe('ServiceLedger', () => {
  test('seven items e01–e07, numbers, titles and taglines; e01 open on arrival', () => {
    const { container } = renderAt(<ServiceLedger />);
    const headers = container.querySelectorAll('[data-accordion-header]');
    expect(headers).toHaveLength(7);
    services.forEach((service, i) => {
      const header = headers[i];
      expect(header.closest('[data-accordion-item]')).toHaveAttribute('id', service.id);
      expect(header.textContent).toContain(service.num);
      expect(header.textContent).toContain(service.title);
      expect(header.textContent).toContain(service.tagline);
      expect(header.parentElement.tagName).toBe('H3');
      expect(header).toHaveAttribute('aria-controls', `${service.id}-panel`);
    });
    expect(DEFAULT_OPEN_ID).toBe('e01');
    expect(openIds(container)).toEqual(['e01']);
    expect(window.scrollTo).not.toHaveBeenCalledWith(LANDING);
  });

  test('each panel: description and scope verbatim, labelled scope list, one secondary button', () => {
    const { container } = renderAt(<ServiceLedger />);
    services.forEach((service) => {
      const panel = container.querySelector(`#${service.id}-panel`);
      expect(panel).toHaveAttribute('role', 'region');
      expect(panel.textContent).toContain(service.description);
      const list = panel.querySelector('ul');
      expect(list).toHaveAttribute('aria-labelledby', `${service.id}-scope`);
      expect(Array.from(list.children).map((li) => li.textContent)).toEqual(service.scope);
      expect(within(panel).getByRole('button', { name: /Discuss this service/, hidden: true })).toBeInTheDocument();
    });
  });

  test('e02 only: the interiors photograph and the link to the Interior Design page', () => {
    const { container } = renderAt(<ServiceLedger />);
    services.forEach((service) => {
      const panel = container.querySelector(`#${service.id}-panel`);
      const link = within(panel).queryByRole('link', { name: /See the Interior Design page/, hidden: true });
      expect(Boolean(link)).toBe(service.id === 'e02');
      expect(Boolean(panel.querySelector('img'))).toBe(service.id === 'e02');
    });
    const e02 = container.querySelector('#e02-panel');
    expect(within(e02).getByRole('link', { name: /See the Interior Design page/, hidden: true })).toHaveAttribute(
      'href',
      '/interior-design'
    );
  });

  test('single-open; the open item closes; every toggle keeps aria in step', () => {
    const { container } = renderAt(<ServiceLedger />);
    const header = (id) => container.querySelector(`#${id}-header`);
    fireEvent.click(header('e03'));
    expect(openIds(container)).toEqual(['e03']);
    expect(container.querySelector('#e01-panel')).toHaveAttribute('hidden');
    expect(container.querySelector('#e03-panel')).not.toHaveAttribute('hidden');
    fireEvent.click(header('e03'));
    expect(openIds(container)).toEqual([]);
    fireEvent.click(header('e07'));
    expect(openIds(container)).toEqual(['e07']);
  });

  test('"Discuss this service" opens the form with the service and its context', () => {
    const { container } = renderAt(<ServiceLedger />);
    ['e02', 'e06'].forEach((id) => {
      fireEvent.click(container.querySelector(`#${id}-header`));
      const service = services.find((s) => s.id === id);
      fireEvent.click(within(container.querySelector(`#${id}-panel`)).getByRole('button', { name: /Discuss this service/ }));
      expect(mockOpen).toHaveBeenLastCalledWith(`expertise-${id}`, {
        service_interest: service.title,
        context: { label: `Expertise — ${service.title}` },
      });
    });
    expect(discussArgs(services[0])[0]).toBe('expertise-e01');
  });

  test.each(['#e01', '#e04', '#e07'])('the hash %s opens its service and scrolls to it, after the refresh', async (hash) => {
    const { container } = renderAt(<ServiceLedger />, `/expertise${hash}`);
    expect(openIds(container)).toEqual([hash.slice(1)]);
    // Not in the same frame: the toggle's ScrollTrigger refresh comes first.
    expect(window.scrollTo).not.toHaveBeenCalledWith(LANDING);
    await waitFor(() => expect(window.scrollTo).toHaveBeenCalledWith(LANDING));
  });

  test.each(['#e09', '#e08', '#nonsense', '#process', '#%E0%A4%A'])('the hash %s is ignored: e01 open, no scroll', async (hash) => {
    const { container } = renderAt(<ServiceLedger />, `/expertise${hash}`);
    expect(openIds(container)).toEqual(['e01']);
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(window.scrollTo).not.toHaveBeenCalledWith(LANDING);
  });

  test('following service links while on the page re-opens, even the same one twice', async () => {
    let go;
    const Nav = () => {
      go = useNavigate();
      return null;
    };
    const { container } = renderAt(
      <>
        <Nav />
        <ServiceLedger />
      </>
    );
    act(() => go('/expertise#e05'));
    expect(openIds(container)).toEqual(['e05']);
    fireEvent.click(container.querySelector('#e05-header'));
    expect(openIds(container)).toEqual([]);
    window.scrollTo.mockClear();
    act(() => go('/expertise#e05'));
    expect(openIds(container)).toEqual(['e05']);
    await waitFor(() => expect(window.scrollTo).toHaveBeenCalledWith(LANDING));
  });

  test('hash helpers', () => {
    expect(serviceIdFromHash('#e03')).toBe('e03');
    expect(serviceIdFromHash('#e10')).toBe('');
    expect(serviceIdFromHash('')).toBe('');
    expect(serviceIdFromHash('#%E0%A4%A')).toBe('');
  });

  test('the index: absent below 1024; from 1024, 01–07 with short titles and the open one current', () => {
    const { container, unmount } = renderAt(<ServiceLedger />);
    expect(screen.queryByRole('navigation', { name: 'Services index' })).toBeNull();
    unmount();
    mockMedia.desktop = true;
    const view = renderAt(<ServiceLedger />);
    const nav = screen.getByRole('navigation', { name: 'Services index' });
    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(7);
    services.forEach((service, i) => {
      expect(links[i]).toHaveAttribute('href', `/expertise#${service.id}`);
      expect(links[i].textContent).toBe(`${service.num}${service.shortTitle}`);
    });
    expect(links.filter((a) => a.getAttribute('aria-current') === 'true')).toEqual([links[0]]);
    fireEvent.click(view.container.querySelector('#e04-header'));
    expect(links[3]).toHaveAttribute('aria-current', 'true');
    expect(links[0]).not.toHaveAttribute('aria-current');
    fireEvent.click(links[5]);
    expect(openIds(view.container)).toEqual(['e06']);
    expect(container).toBeTruthy();
  });
});

describe('WhySection', () => {
  test('the PDF heading, its paragraph and the seven differentiators, verbatim', () => {
    renderAt(<WhySection />);
    const h2 = screen.getByRole('heading', { level: 2 });
    expect(squash(h2.textContent)).toBe('Spaces designed around you.');
    oneAccent(h2);
    expect(squash(h2.textContent).toLowerCase()).toBe(`${differentiatorsIntro.title.toLowerCase()}.`);
    expect(screen.getByText(differentiatorsIntro.text)).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(7);
    differentiators.forEach((d, i) => {
      expect(within(items[i]).getByRole('heading', { level: 3 })).toHaveTextContent(d.title);
      expect(items[i]).toHaveTextContent(d.text);
      expect(items[i]).toHaveTextContent(d.num);
    });
    expect(FIRST_COLUMN).toBe(4);
  });
});

describe('ProcessSection', () => {
  test('seven steps verbatim, an animated icon each; the panel hidden from assistive technology', () => {
    const { container } = renderAt(<ProcessSection />);
    const section = container.querySelector('#process');
    expect(squash(screen.getByRole('heading', { level: 2 }).textContent)).toBe('Seven steps, in order.');
    const steps = section.querySelectorAll('ol > li');
    expect(steps).toHaveLength(7);
    processSteps.forEach((step, i) => {
      expect(within(steps[i]).getByRole('heading', { level: 3 })).toHaveTextContent(step.title);
      expect(steps[i]).toHaveTextContent(step.description);
      expect(steps[i].querySelector(`[data-lottie="${step.lottie}"]`)).not.toBeNull();
    });
    const panel = section.querySelector('[aria-hidden="true"] .ia-t-display-2xl').closest('[aria-hidden="true"]');
    expect(panel.querySelectorAll('.ia-t-display-2xl')).toHaveLength(7);
    // Only the first step's panel icon is animated until its step is reached.
    expect(panel.querySelectorAll('[data-lottie]')).toHaveLength(1);
    expect(stepCount(2)).toBe('03 / 07');
  });
});

describe('FaqSection', () => {
  test('all eight, verbatim, all closed, more than one may be open', () => {
    const { container } = renderAt(<FaqSection />);
    expect(squash(screen.getByRole('heading', { level: 2 }).textContent)).toBe('Before we begin.');
    const headers = container.querySelectorAll('[data-accordion-header]');
    expect(headers).toHaveLength(8);
    faqs.forEach((faq, i) => {
      expect(headers[i]).toHaveTextContent(faq.question);
      expect(headers[i]).toHaveAttribute('aria-expanded', 'false');
      expect(container.querySelector(`#${faqItemId(faq)}-panel`)).toHaveTextContent(faq.answer);
    });
    fireEvent.click(headers[0]);
    fireEvent.click(headers[4]);
    expect(headers[0]).toHaveAttribute('aria-expanded', 'true');
    expect(headers[4]).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('ChooserSection', () => {
  test('eight chips: the seven titles and "Something else", each opening the form pre-selected', () => {
    renderAt(<ChooserSection />);
    expect(squash(screen.getByRole('heading', { level: 2 }).textContent)).toBe('Not sure which service you need?');
    expect(screen.getByText('Choose the closest one — we will work out the rest together.')).toBeInTheDocument();
    expect(CHOICES).toEqual([...serviceTitles, SOMETHING_ELSE]);
    const chips = screen.getAllByRole('button');
    expect(chips.map((c) => c.textContent)).toEqual(CHOICES);
    chips.forEach((chip) => expect(chip).not.toHaveAttribute('data-primary-cta'));
    fireEvent.click(chips[3]);
    expect(mockOpen).toHaveBeenLastCalledWith('expertise-closing', {
      service_interest: serviceTitles[3],
      context: { label: 'Expertise — chooser' },
    });
    fireEvent.click(chips[7]);
    expect(mockOpen).toHaveBeenLastCalledWith(...chooserArgs(SOMETHING_ELSE));
    expect(CHOOSER_SOURCE).toBe('expertise-closing');
  });
});
