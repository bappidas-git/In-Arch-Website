/* ============================================
   The admin on IN-ARCH — the parts its redesign added
   --------------------------------------------
   - the status palette: keys and labels unchanged (they are stored on every
     lead), one mark colour each, the pipeline stages an ordinal terracotta
     ramp that gets lighter stage by stage;
   - StatusTag: the label is the text, the colour only a decorative swatch;
   - TrendChart: one <rect> with a "<day>: <n> enquiries" title per day
     (scripts/qa/admin-walk.js reads exactly that), clean integer ticks and
     a table twin for assistive technology;
   - the lead service: a sync that changes the cache tells the views of this
     tab (the "0 leads right after login" race), and one that changes
     nothing stays quiet.
   ============================================ */

import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import { STATUS_OPTIONS, getStatusConfig } from '../utils/leadStatus';
import { syncLeadsFromServer, onLeadsChanged } from '../utils/leadService';
import StatusTag from '../components/StatusTag';
import TrendChart, { niceScale } from '../components/TrendChart';
import { ADMIN_ICON_NAMES } from '../components/AdminIcon';

/** WCAG relative luminance of a #rrggbb colour. */
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const PAPER = '#FAF7F2';

describe('the status palette', () => {
  test('keys and labels are the stored ones, in the pipeline order', () => {
    expect(STATUS_OPTIONS.map((s) => [s.value, s.label])).toEqual([
      ['new', 'New'],
      ['contacted', 'Contacted'],
      ['consultation_booked', 'Proposal Sent'],
      ['procedure_scheduled', 'Follow-Up'],
      ['completed', 'Converted'],
      ['not_interested', 'Not Interested'],
    ]);
  });

  test('every status has one mark colour; New is the brand terracotta-700', () => {
    STATUS_OPTIONS.forEach((s) => expect(s.color).toMatch(/^#[0-9A-F]{6}$/i));
    expect(new Set(STATUS_OPTIONS.map((s) => s.color)).size).toBe(STATUS_OPTIONS.length);
    expect(getStatusConfig('new').color).toBe('#8F4A2B');
  });

  test('the four pipeline stages lighten in order and the lightest still clears 2:1 on paper', () => {
    const ramp = STATUS_OPTIONS.slice(0, 4).map((s) => luminance(s.color));
    ramp.slice(1).forEach((l, i) => expect(l).toBeGreaterThan(ramp[i]));
    expect(contrast(STATUS_OPTIONS[3].color, PAPER)).toBeGreaterThanOrEqual(2);
    // Converted reads as a mark on paper (≥ 3:1).
    expect(contrast(getStatusConfig('completed').color, PAPER)).toBeGreaterThanOrEqual(3);
  });

  test('an unknown status falls back to New, never a raw key', () => {
    expect(getStatusConfig('archived').label).toBe('New');
    expect(getStatusConfig(undefined).value).toBe('new');
  });
});

describe('StatusTag', () => {
  test('the label is the text; the swatch is decorative and carries the colour', () => {
    const { container } = render(<StatusTag status="consultation_booked" />);
    const tag = container.firstChild;
    expect(tag).toHaveTextContent(/^Proposal Sent$/);
    expect(tag).toHaveAttribute('data-status', 'consultation_booked');
    const swatch = tag.querySelector('[aria-hidden="true"]');
    expect(swatch.style.background).toBe('rgb(198, 128, 91)');
  });
});

describe('TrendChart', () => {
  const days = (counts) =>
    counts.map((count, i) => ({ date: new Date(2026, 10, 17 + i).toISOString(), count }));

  test('niceScale gives clean integer ticks, at most five', () => {
    expect(niceScale(0)).toEqual({ top: 4, ticks: [0, 2, 4] });
    expect(niceScale(3)).toEqual({ top: 3, ticks: [0, 1, 2, 3] });
    expect(niceScale(7)).toEqual({ top: 8, ticks: [0, 2, 4, 6, 8] });
    expect(niceScale(37).ticks.length).toBeLessThanOrEqual(5);
  });

  test('one rect per day with its count in the title, and a table twin', () => {
    const counts = [0, 1, 0, 2, 0, 0, 3, 1, 0, 0, 1, 0, 2, 4];
    render(<TrendChart data={days(counts)} />);
    const svg = screen.getByRole('img', { name: 'Enquiries received over the last 14 days' });
    const rects = svg.querySelectorAll('rect');
    expect(rects).toHaveLength(14);
    const titled = Array.from(rects, (r) => Number(r.querySelector('title').textContent.match(/:\s*(\d+)/)[1]));
    expect(titled).toEqual(counts);
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(15);
    expect(svg).toHaveTextContent('Today');
  });
});

describe('the lead service', () => {
  const lead = {
    lead_id: 'test-sync-1',
    name: 'Asha Verma',
    mobile: '9876543210',
    email: '',
    organization: '',
    service_interest: 'Interior Design',
    state: '',
    message: '',
    source: 'contact-page',
    status: 'new',
    submitted_at: '2026-11-30T09:00:00.000Z',
    updated_at: '2026-11-30T09:00:00.000Z',
    notes: [],
    activity: [],
  };
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('a sync that changes the cache tells this tab; one that changes nothing stays quiet', async () => {
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ success: true, leads: [lead] }),
        text: () => Promise.resolve(JSON.stringify({ success: true, leads: [lead] })),
      })
    );
    const handler = jest.fn();
    const off = onLeadsChanged(handler);

    let result;
    await act(async () => {
      result = await syncLeadsFromServer();
    });
    expect(result).toMatchObject({ synced: 1, added: 1 });
    expect(handler).toHaveBeenCalledTimes(1);

    await act(async () => {
      result = await syncLeadsFromServer();
    });
    expect(result).toMatchObject({ added: 0, updated: 0, removed: 0 });
    expect(handler).toHaveBeenCalledTimes(1);
    off();
  });
});

test('the admin draws every glyph it names from its own set', () => {
  ['overview', 'leads', 'guide', 'logout', 'refresh', 'view', 'hide', 'trash', 'search', 'lock', 'inbox'].forEach((name) =>
    expect(ADMIN_ICON_NAMES).toContain(name)
  );
});
