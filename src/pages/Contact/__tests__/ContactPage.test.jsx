/* ============================================
   Contact (prompt 13): the page at /contact and its sections
   ============================================ */

import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import {
  studio,
  studioAddressLines,
  studioMapsHref,
  studioTelHref,
  studioWhatsAppHref,
} from '../../../data/siteConfig';
import { contactInvitation, contactNextSteps } from '../../../data/studioContent';
import { WHATSAPP_GREETING } from '../../../components/shell/Dock/Dock';
import { submitLeadToWebhook } from '../../../utils/webhookSubmit';
import { seoConfig } from '../../../config/seo';
import { resolvePage } from '../../../components/common/SEO/SEOHead';
import ContactPage from '../ContactPage';
import ContactHeader from '../sections/ContactHeader';
import QuickContact, { whatsappHref } from '../sections/QuickContact';
import EnquirySection, { addressLine, phoneLabel, studioFacts } from '../sections/EnquirySection';
import NextSteps from '../sections/NextSteps';
import FindUs, { MapFacade, addressParts, mapEmbedSrc, mapTitle } from '../sections/FindUs';

jest.mock('../../../utils/webhookSubmit', () => ({
  submitLeadToWebhook: jest.fn(),
}));

jest.mock('../../../components/shell/transition/usePageReady', () => () => {});

beforeAll(() => {
  jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterAll(() => {
  window.scrollTo.mockRestore();
});

beforeEach(() => {
  submitLeadToWebhook.mockReset();
  window.sessionStorage.clear();
});

const renderInScope = (ui) =>
  render(
    <MemoryRouter>
      <div className="ia">{ui}</div>
    </MemoryRouter>
  );

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/contact']}>
      <ContactPage />
    </MemoryRouter>
  );

const squash = (text) => text.replace(/\s+/g, ' ').trim();

describe('ContactPage', () => {
  test('one ia root, one h1, four bands in the planned tones, #enquiry and #find-us', () => {
    const { container } = renderPage();
    const root = container.firstChild;
    expect(root).toHaveClass('ia');
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    const bands = Array.from(root.children);
    expect(bands.map((band) => band.getAttribute('data-tone'))).toEqual(['light', 'light', 'sand', 'dark']);
    expect(bands.every((band) => band.tagName === 'SECTION')).toBe(true);
    expect(container.querySelector('#enquiry')).toBe(bands[1]);
    expect(container.querySelector('#find-us')).toBe(bands[3]);
    bands.forEach((band) => {
      const id = band.getAttribute('aria-labelledby');
      expect(id).toBeTruthy();
      expect(document.getElementById(id).textContent.trim()).toBeTruthy();
    });
    // Headings in order: h1, then h2s, with h3s only below an h2.
    const levels = Array.from(container.querySelectorAll('h1, h2, h3')).map((h) => Number(h.tagName[1]));
    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((level, i) => expect(level - levels[i]).toBeLessThanOrEqual(1));
  });

  test('one photograph, lazy and small; no first-screen image competes with the form', () => {
    const { container } = renderPage();
    const imgs = container.querySelectorAll('img');
    expect(imgs).toHaveLength(1);
    expect(imgs[0]).toHaveAttribute('loading', 'lazy');
    expect(imgs[0]).toHaveAttribute('sizes', '240px');
    expect(imgs[0].getAttribute('src')).toMatch(/contact-nook-/);
    expect(imgs[0].getAttribute('alt')).toBeTruthy();
    expect(container.querySelector('[fetchpriority]')).toBeNull();
  });

  test('exactly one primary action: the form\'s "Send enquiry"', () => {
    const { container } = renderPage();
    const primaries = container.querySelectorAll('[data-primary-cta]');
    expect(primaries).toHaveLength(1);
    expect(primaries[0]).toHaveAttribute('type', 'submit');
    expect(primaries[0]).toHaveTextContent('Send enquiry');
    expect(primaries[0].closest('form')).toHaveAttribute('id', 'contact-page');
  });

  test('says nothing the client did not supply', () => {
    const { container } = renderPage();
    const text = container.textContent;
    // The previous brand and its promises (written as classes so a plain grep of this folder stays empty).
    expect(text).not.toMatch(/du[l]cey|within a d[a]y|one business d[a]y|usually repl[y]/i);
    expect(text).not.toMatch(/rating|review|testimonial|award|years? of experience|established|since \d{4}/i);
    // No email while studio.email is empty (D-03), no PIN code (D-04), no closing time or days (D-14).
    expect(studio.email).toBe('');
    expect(container.querySelector('a[href^="mailto:"]')).toBeNull();
    expect(text).not.toMatch(/\b\d{6}\b/);
    expect(text).not.toMatch(/Monday|Saturday|Sunday|PM\b|closes|until/);
    // No Google request before "Show map".
    expect(container.querySelector('iframe')).toBeNull();
    expect(container.innerHTML).not.toMatch(/maps\/embed|output=embed/);
  });

  test('the SEO entry, built from studio', () => {
    const { contact: entry } = seoConfig.pages;
    expect(resolvePage('/contact')).toBe(entry);
    expect(resolvePage('/contact/')).toBe(entry);
    expect(entry.path).toBe('/contact');
    expect(entry.title).toBe('Contact In-Arch Architects, Patna');
    expect(entry.description).toBe(
      'Contact In-Arch Architects & Interior Designer, Boring Road, Patna. Call or WhatsApp +91 72928 31128, or send a project enquiry to arrange a consultation.'
    );
    expect(entry.description).toContain(studio.phoneDisplay);
    expect(entry.breadcrumb).toBe('Contact');
    expect(entry.robots).toBe('index, follow');
    expect(`${entry.title} ${entry.description} ${entry.keywords}`).not.toMatch(/du[l]cey|business consult/i);
  });
});

describe('ContactHeader', () => {
  test('the eyebrow, the h1 with one accent, and the PDF sentence as the lede', () => {
    renderInScope(<ContactHeader />);
    const region = screen.getByRole('region', { name: /Let's create something meaningful\./ });
    expect(region).toHaveAttribute('data-tone', 'light');
    const h1 = within(region).getByRole('heading', { level: 1 });
    expect(squash(h1.textContent)).toBe("Let's create something meaningful.");
    expect(h1.querySelectorAll('em')).toHaveLength(1);
    expect(h1.querySelector('em').textContent).toBe('meaningful.');
    expect(within(region).getByText('Contact')).toBeInTheDocument();
    expect(within(region).getByText(contactInvitation.text)).toBeInTheDocument();
    expect(contactInvitation.text).toBe(
      'Whether you are planning a new home, developing a commercial property or transforming an existing interior, In-Arch Architects & Interior Designer is ready to discuss your project.'
    );
  });
});

describe('QuickContact', () => {
  test('call and WhatsApp, well-formed, the number always in the call button\'s name', () => {
    renderInScope(<QuickContact />);
    const group = screen.getByRole('group', { name: 'Talk to the studio' });
    const call = within(group).getByRole('link', { name: `Call ${studio.phoneDisplay}` });
    expect(call).toHaveAttribute('href', 'tel:+917292831128');
    expect(call).toHaveAttribute('href', studioTelHref);
    const chat = within(group).getByRole('link', { name: /^WhatsApp \(opens in a new tab\)$/ });
    expect(chat).toHaveAttribute('href', studioWhatsAppHref('Hello IN-ARCH, I would like to discuss a project.'));
    expect(chat.getAttribute('href')).toBe(
      'https://wa.me/917292831128?text=Hello%20IN-ARCH%2C%20I%20would%20like%20to%20discuss%20a%20project.'
    );
    expect(whatsappHref()).toBe(studioWhatsAppHref(WHATSAPP_GREETING));
    expect(chat).toHaveAttribute('target', '_blank');
    // No email button while no address is supplied.
    expect(within(group).getAllByRole('link')).toHaveLength(2);
    // Secondary md buttons only.
    within(group)
      .getAllByRole('link')
      .forEach((link) => expect(link).not.toHaveAttribute('data-primary-cta'));
  });
});

describe('EnquirySection', () => {
  test('#enquiry holds quick contact for phones and for desktop, the form and the studio\'s details', () => {
    const { container } = renderInScope(<EnquirySection />);
    const region = screen.getByRole('region', { name: 'Tell us about your project' });
    expect(region).toHaveAttribute('id', 'enquiry');
    expect(region).toHaveAttribute('data-tone', 'light');
    // The two copies (CSS shows one per breakpoint), the phone row first in the markup.
    const groups = within(region).getAllByRole('group', { name: 'Talk to the studio' });
    expect(groups).toHaveLength(2);
    const form = container.querySelector('form#contact-page');
    expect(groups[0].compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(form.compareDocumentPosition(groups[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The panel: paper, the h2 and its line.
    const h2 = within(region).getByRole('heading', { level: 2, name: 'Tell us about your project' });
    expect(h2.closest('[data-tone="paper"]')).toBeTruthy();
    // What is required, said plainly (prompt 19: a hint must not read as a requirement it is not).
    expect(screen.getByText('Your name, phone and what you need are enough to start; the rest helps us prepare.')).toHaveClass(
      'ia-t-small'
    );
    // The form's first field is the first text field in #enquiry (the dock focuses it).
    expect(region.querySelector('input:not([type="hidden"]), textarea, select')).toHaveAttribute('id', 'contact-page-name');
  });

  test('the studio\'s details: from studio, empty values silent', () => {
    renderInScope(<EnquirySection />);
    const list = document.querySelector('dl');
    const terms = Array.from(list.querySelectorAll('dt')).map((dt) => dt.textContent);
    expect(terms).toEqual(['Studio', 'Address', 'Hours', 'Phone and WhatsApp']);
    const values = Array.from(list.querySelectorAll('dd')).map((dd) => squash(dd.textContent));
    expect(values).toEqual([
      studio.fullName,
      'Boring Road, Patna, Bihar, India',
      'From 10:00 AM',
      studio.phoneDisplay,
    ]);
    // Plain text: the call link is the quick-contact button.
    expect(within(list).queryByRole('link')).toBeNull();
    expect(addressLine()).toBe(studioAddressLines.join(', '));
    expect(phoneLabel()).toBe('Phone and WhatsApp');
    // The principal moved from the facts to one line of attribution (prompt 19).
    expect(
      screen.getByText(
        'Projects are led by Ar. Mohammad Hassanuddin, Principal Architect, registered with the Council of Architecture, India.'
      )
    ).toHaveClass('ia-t-small');
    // D-12: no review link while no Google Business Profile is supplied.
    expect(screen.queryByText(/reviews on google/i)).toBeNull();
    // The email pair exists but renders nothing while empty.
    expect(studioFacts().find((f) => f.label === 'Email').value).toBe('');
    expect(screen.getByRole('heading', { level: 3, name: 'The studio' })).toBeInTheDocument();
  });

  test('the inline form sends a contact-page lead with its context and shows success in place', async () => {
    submitLeadToWebhook.mockResolvedValue({ success: true, message: 'ok' });
    const user = userEvent.setup();
    renderInScope(<EnquirySection />);
    await user.type(screen.getByLabelText(/^your name/i), 'Asha Verma');
    await user.type(screen.getByLabelText(/^phone/i), '9876501234');
    await user.selectOptions(screen.getByLabelText(/^what do you need/i), 'Interior Design');
    await user.click(screen.getByRole('button', { name: /send enquiry/i }));
    const heading = await screen.findByRole('heading', { name: 'Thank you, Asha.' });
    expect(heading).toHaveFocus();
    expect(submitLeadToWebhook).toHaveBeenCalledTimes(1);
    const lead = submitLeadToWebhook.mock.calls[0][0];
    expect(lead.source).toBe('contact-page');
    expect(lead.context_label).toBe('Contact page');
    expect(lead.service_interest).toBe('Interior Design');
    expect(lead.mobile).toBe('9876501234');
    // The page keeps its band; no navigation.
    expect(screen.getByRole('region', { name: 'Tell us about your project' })).toBeInTheDocument();
  });
});

describe('NextSteps', () => {
  test('three numbered steps, one sentence each, in an ordered list', () => {
    renderInScope(<NextSteps />);
    const region = screen.getByRole('region', { name: /What happens next\./ });
    expect(region).toHaveAttribute('data-tone', 'sand');
    const h2 = within(region).getByRole('heading', { level: 2 });
    expect(h2.querySelectorAll('em')).toHaveLength(1);
    expect(within(region).getByText('After you write')).toBeInTheDocument();
    const items = within(region.querySelector('ol')).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    items.forEach((item, i) => {
      expect(within(item).getByText(contactNextSteps[i])).toBeInTheDocument();
      expect(item.querySelector('[aria-hidden="true"]').textContent).toBe(`0${i + 1}`);
    });
    expect(contactNextSteps).toEqual([
      'We call you to arrange an initial consultation.',
      'We understand your requirements, objectives, budget, site conditions and expectations.',
      'We study the site and its context, and outline how the project can proceed.',
    ]);
  });
});

describe('FindUs', () => {
  test('the address as it stands, the hours and directions in a new tab', () => {
    renderInScope(<FindUs />);
    const region = screen.getByRole('region', { name: 'Find us' });
    expect(region).toHaveAttribute('id', 'find-us');
    expect(region).toHaveAttribute('data-tone', 'dark');
    expect(squash(region.querySelector('address').textContent)).toBe('Boring Road, Patna, Bihar, India');
    expect(addressParts()).toEqual(['Boring Road', 'Patna, Bihar, India']);
    expect(within(region).getByText('From 10:00 AM')).toBeInTheDocument();
    const directions = within(region).getByRole('link', { name: 'Get directions (opens in a new tab)' });
    expect(directions).toHaveAttribute('href', studioMapsHref);
    expect(directions).toHaveAttribute('target', '_blank');
    expect(directions).toHaveAttribute('rel', 'noopener');
    expect(studioMapsHref).toBe(
      'https://www.google.com/maps/search/?api=1&query=In-Arch%20Architects%20%26%20Interior%20Designer%2C%20Boring%20Road%2C%20Patna%2C%20Bihar'
    );
    const open = within(region).getByRole('link', { name: 'Open in Google Maps (opens in a new tab)' });
    expect(open).toHaveAttribute('href', studioMapsHref);
  });

  test('the facade makes no request until "Show map", then the map takes its place and focus', () => {
    const { container } = renderInScope(<MapFacade />);
    expect(container.querySelector('iframe')).toBeNull();
    expect(screen.getByText('Map')).toHaveClass('ia-t-label');
    fireEvent.click(screen.getByRole('button', { name: 'Show map' }));
    const frame = container.querySelector('iframe');
    expect(frame).not.toBeNull();
    expect(frame).toHaveAttribute('title', 'Map showing IN-ARCH on Boring Road, Patna');
    expect(frame).toHaveAttribute('title', mapTitle());
    expect(frame).toHaveAttribute('loading', 'lazy');
    expect(frame).toHaveAttribute('referrerpolicy', 'no-referrer-when-downgrade');
    expect(frame).toHaveAttribute('allowfullscreen');
    expect(frame).toHaveAttribute(
      'src',
      'https://www.google.com/maps?q=In-Arch%20Architects%20%26%20Interior%20Designer%2C%20Boring%20Road%2C%20Patna%2C%20Bihar&z=16&output=embed'
    );
    expect(frame).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Show map' })).toBeNull();
  });

  test('an owner-supplied embed link wins over the name search', () => {
    expect(mapEmbedSrc({ query: 'x', embedUrl: 'https://www.google.com/maps/embed?pb=abc' })).toBe(
      'https://www.google.com/maps/embed?pb=abc'
    );
    expect(mapEmbedSrc({ query: 'A & B', embedUrl: '' })).toBe('https://www.google.com/maps?q=A%20%26%20B&z=16&output=embed');
  });
});

describe('page load', () => {
  test('renders without act warnings when the map is shown inside the page', async () => {
    renderPage();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Show map' }));
    });
    expect(document.querySelector('#find-us iframe')).not.toBeNull();
  });
});
