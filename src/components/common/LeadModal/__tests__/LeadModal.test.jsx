import React from 'react';
import { act, render as rtlRender, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import LeadModal from '../LeadModal';

jest.mock('../../../../utils/webhookSubmit', () => ({ submitLeadToWebhook: jest.fn() }));

// The form links to the Expertise FAQ (prompt 19), a router link: render
// inside a router, as the site always does.
const render = (ui, options) => rtlRender(ui, { wrapper: MemoryRouter, ...options });

describe('LeadModal', () => {
  const realScrollTo = window.scrollTo;
  beforeAll(() => {
    window.scrollTo = jest.fn(); // jsdom does not implement it; useScrollLock restores the offset with it
  });
  afterAll(() => {
    window.scrollTo = realScrollTo;
  });
  beforeEach(() => window.sessionStorage.clear());

  it('is a named modal dialog, focuses its heading and shows the CTA context', async () => {
    const onClose = jest.fn();
    render(
      <LeadModal
        isOpen
        onClose={onClose}
        source="project-graphite-kitchen"
        serviceInterest="Interior Design"
        context={{ label: 'Portfolio — Graphite Gloss Kitchen', ref: 'graphite-kitchen' }}
      />
    );
    const dialog = screen.getByRole('dialog', { name: 'Tell us about your space.' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.closest('.ia')).toHaveAttribute('data-tone', 'paper');
    expect(screen.getByRole('heading', { name: 'Tell us about your space.' })).toHaveFocus();
    expect(dialog).toHaveTextContent('Enquiring about: Interior Design');
    expect(dialog).toHaveTextContent('From: Portfolio — Graphite Gloss Kitchen');
    // the compact form, pre-selected, with the modal's formId
    expect(screen.getByLabelText(/^what do you need/i)).toHaveValue('Interior Design');
    expect(screen.getByLabelText(/^your name/i)).toHaveAttribute('id', 'modal-project-graphite-kitchen-name');
    expect(document.body.style.position).toBe('fixed');

    const user = userEvent.setup();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(screen.getAllByRole('button', { name: 'Close' })[0]);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('keeps focus on its heading when it opens under StrictMode, as under `npm start`', () => {
    // The site renders LeadModal once, closed, and opens it later. Only the
    // Portal is new then, and StrictMode (development only) unmounts and
    // remounts it at once: its container must stay in the page, or the
    // heading the focus trap has just focused is dropped to <body>.
    const StrictRouter = ({ children }) => (
      <React.StrictMode>
        <MemoryRouter>{children}</MemoryRouter>
      </React.StrictMode>
    );
    const { rerender } = rtlRender(<LeadModal isOpen={false} onClose={() => {}} />, { wrapper: StrictRouter });
    act(() => {
      rerender(<LeadModal isOpen onClose={() => {}} />);
    });
    expect(screen.getByRole('heading', { name: 'Tell us about your space.' })).toHaveFocus();
    expect(document.querySelectorAll('[data-ia-portal]')).toHaveLength(1);
  });

  it('ignores a service that is not an option and shows no context line without context', () => {
    render(<LeadModal isOpen onClose={() => {}} source="expertise-e03" serviceInterest="HR & People Management" />);
    const dialog = screen.getByRole('dialog');
    expect(dialog).not.toHaveTextContent('Enquiring about');
    expect(dialog).not.toHaveTextContent('From:');
    expect(screen.getByLabelText(/^what do you need/i)).toHaveValue('');
  });

  it('renders nothing while closed and releases the scroll lock', () => {
    const { rerender } = render(<LeadModal isOpen onClose={() => {}} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    act(() => {
      rerender(<LeadModal isOpen={false} onClose={() => {}} />);
    });
    expect(document.body.style.position).toBe('');
  });

  it('names who leads the projects and reports each opening once (prompt 19)', () => {
    window.dataLayer = [];
    const { rerender } = render(<LeadModal isOpen onClose={() => {}} source="studio-closing" context={{ label: 'Studio' }} />);
    expect(screen.getByRole('dialog')).toHaveTextContent(
      'Projects are led by Ar. Mohammad Hassanuddin, Principal Architect, registered with the Council of Architecture, India.'
    );
    rerender(<LeadModal isOpen onClose={() => {}} source="studio-closing" context={{ label: 'Studio' }} />);
    expect(window.dataLayer).toEqual([{ event: 'lead_modal_open', source: 'studio-closing' }]);
    delete window.dataLayer;
  });
});
