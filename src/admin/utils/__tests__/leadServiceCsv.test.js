/* ============================================
   The admin's CSV export and import — formula injection
   (website audit, 30 November 2026)
   --------------------------------------------
   A value that begins with = + - @ (or a tab / carriage return) would run
   as a formula in a spreadsheet. The export prefixes such cells with an
   apostrophe; the import removes it again, so a round trip is lossless.
   ============================================ */

import { exportLeadsCSV, importLeadsCSV } from '../leadService';

describe('exportLeadsCSV', () => {
  let written;
  const OriginalBlob = global.Blob;

  beforeEach(() => {
    written = '';
    global.Blob = function CapturingBlob(parts, options) {
      written = parts.join('');
      return new OriginalBlob(parts, options);
    };
    global.URL.createObjectURL = jest.fn(() => 'blob:test');
    global.URL.revokeObjectURL = jest.fn();
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  afterEach(() => {
    global.Blob = OriginalBlob;
    jest.restoreAllMocks();
  });

  const lead = (overrides) => ({
    lead_id: 'qa-csv-1',
    name: 'Asha Verma',
    mobile: '9876543210',
    email: 'asha@example.com',
    organization: '',
    service_interest: 'Interior Design',
    source: 'contact-page',
    status: 'new',
    submitted_at: '2026-11-30T10:00:00.000Z',
    page_url: 'https://example.com/contact',
    utm_source: '',
    utm_medium: '',
    utm_campaign: '',
    utm_term: '',
    utm_content: '',
    notes: [],
    ...overrides,
  });

  test('neutralises every formula-leading cell and leaves ordinary values alone', () => {
    exportLeadsCSV([
      lead({
        name: '=HYPERLINK("http://example.invalid","open")',
        utm_campaign: '+SUM(1,1)',
        utm_term: '-2+3',
        utm_content: '@cmd',
        organization: '\tTabbed',
      }),
    ]);
    const row = written.split('\n')[1];
    expect(row).toContain(`"'=HYPERLINK(""http://example.invalid"",""open"")"`);
    expect(row).toContain(`"'+SUM(1,1)"`);
    expect(row).toContain("'-2+3");
    expect(row).toContain("'@cmd");
    expect(row).toContain("'\tTabbed");
    // Ordinary values are exported exactly as stored.
    expect(row).toContain(',9876543210,');
    expect(row).toContain(',asha@example.com,');
    expect(row).not.toMatch(/'9876543210|'asha/);
  });
});

describe('importLeadsCSV', () => {
  const OriginalFetch = global.fetch;
  const OriginalCrypto = global.crypto;

  beforeEach(() => {
    global.fetch = jest.fn(() =>
      Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ success: true }), text: () => Promise.resolve('{"success":true}') })
    );
    // The browser's crypto.randomUUID, which the import uses for lead ids.
    if (!global.crypto || !global.crypto.randomUUID) global.crypto = require('crypto').webcrypto;
  });

  afterEach(() => {
    global.fetch = OriginalFetch;
    global.crypto = OriginalCrypto;
  });

  test("drops the export's apostrophe, so a round trip is lossless", async () => {
    const csv = ['Name,Mobile,Email,Source', "'=Formula Person,9123456780,,'+campaign", 'Plain Person,9123456781,,contact-page'].join(
      '\n'
    );
    const result = await importLeadsCSV(csv);
    expect(result.imported).toBe(2);
    // The create requests only: the import re-reads the store afterwards.
    const bodies = global.fetch.mock.calls
      .filter(([url]) => /action=create/.test(String(url)))
      .map(([, init]) => JSON.parse(init.body).lead);
    const byMobile = Object.fromEntries(bodies.map((l) => [l.mobile, l]));
    expect(byMobile['9123456780'].name).toBe('=Formula Person');
    expect(byMobile['9123456780'].source).toBe('+campaign');
    expect(byMobile['9123456781'].name).toBe('Plain Person');
  });
});
