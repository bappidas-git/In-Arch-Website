/* ============================================
   hashScroll — hashToId never throws (prompt 09)
   ============================================ */

import { hashToId } from '../hashScroll';

describe('hashToId', () => {
  test('returns the decoded id', () => {
    expect(hashToId('#e07')).toBe('e07');
    expect(hashToId('#faq-q3')).toBe('faq-q3');
    expect(hashToId('#caf%C3%A9')).toBe('café');
  });

  test("returns '' for no hash", () => {
    expect(hashToId('')).toBe('');
    expect(hashToId(undefined)).toBe('');
  });

  test("returns '' for a malformed escape instead of throwing", () => {
    expect(() => hashToId('#%E0%A4%A')).not.toThrow();
    expect(hashToId('#%E0%A4%A')).toBe('');
    expect(hashToId('#%')).toBe('');
  });
});
