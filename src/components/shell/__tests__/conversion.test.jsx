/* ============================================
   Shell CTAs — context, greetings and the review link (prompt 19)
   ============================================ */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { studio, studioReviewsHref } from '../../../data/siteConfig';
import { projects } from '../../../data/projects';
import { pageLabel, shellLeadExtras } from '../pageLabel';
import { WHATSAPP_GREETING } from '../Dock/Dock';
import Footer from '../Footer/Footer';

const mockOpen = jest.fn();
jest.mock('../../../context/ModalContext', () => ({
  useModal: () => ({ openLeadModal: mockOpen, isModalOpen: false }),
}));

beforeEach(() => mockOpen.mockReset());

describe('pageLabel', () => {
  test('names the page in the navigation’s own words, and a case study by its title', () => {
    expect(pageLabel('/')).toBe('Home');
    expect(pageLabel('/about')).toBe('Studio');
    expect(pageLabel('/expertise/')).toBe('Expertise');
    expect(pageLabel('/interior-design')).toBe('Interior Design');
    expect(pageLabel('/contact')).toBe('Contact');
    expect(pageLabel(`/portfolio/${projects[0].slug}`)).toBe(`Portfolio — ${projects[0].title}`);
    expect(pageLabel('/portfolio/does-not-exist')).toBe('');
    expect(pageLabel('/nonsense')).toBe('');
  });

  test('a shell CTA passes a context label only for a known page', () => {
    expect(shellLeadExtras('/about')).toEqual({ context: { label: 'Studio' } });
    expect(shellLeadExtras('/nonsense')).toEqual({});
  });
});

describe('Footer CTAs', () => {
  const renderAt = (path) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <Footer />
      </MemoryRouter>
    );

  test('"Start a project" opens the sheet with the page as its context', () => {
    renderAt('/about');
    fireEvent.click(screen.getByRole('button', { name: /start a project/i }));
    expect(mockOpen).toHaveBeenCalledWith('footer-cta', { context: { label: 'Studio' } });
  });

  test('WhatsApp opens with the generic greeting', () => {
    const { container } = renderAt('/');
    const link = container.querySelector(`a[href^="https://wa.me/${studio.whatsapp}"]`);
    expect(decodeURIComponent(link.getAttribute('href').split('?text=')[1])).toBe(WHATSAPP_GREETING);
    expect(WHATSAPP_GREETING).toBe('Hello IN-ARCH, I would like to discuss a project.');
  });

  test('no review link while no Google Business Profile is supplied (D-12), and never a rating', () => {
    expect(studio.social.googleBusiness).toBe('');
    expect(studioReviewsHref).toBeNull();
    const { container } = renderAt('/');
    expect(container.querySelector('[data-footer-reviews]')).toBeNull();
    expect(container.textContent).not.toMatch(/review|rating|★|\d(\.\d)?\s*stars?/i);
  });

  test('is a contact_click source', () => {
    renderAt('/');
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-track-source', 'footer');
  });
});
