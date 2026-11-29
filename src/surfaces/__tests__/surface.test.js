import { getSurface } from '../surface';

describe('getSurface', () => {
  test.each([
    ['/admin', 'admin'],
    ['/admin/', 'admin'],
    ['/admin/login', 'admin'],
    ['/admin/lms/lead/abc', 'admin'],
    ['/', 'public'],
    ['/about', 'public'],
    ['/administrator', 'public'],
    ['/adminx/login', 'public'],
    ['/__lab', 'public'],
    ['', 'public'],
  ])('%s → %s', (pathname, surface) => {
    expect(getSurface(pathname)).toBe(surface);
  });

  // Must agree with the inline script in public/index.html.
  test('matches the boot-time regular expression', () => {
    const boot = (p) => (/^\/admin(\/|$)/.test(p) ? 'admin' : 'public');
    ['/admin', '/admin/x', '/', '/administrator', '/x/admin'].forEach((p) => expect(getSurface(p)).toBe(boot(p)));
  });
});

describe('restoreStylesheet', () => {
  // Imported here so the describe above stays a pure getSurface test.
  const { restoreStylesheet } = require('../surface');
  const lastLink = () => Array.from(document.head.querySelectorAll('link[rel="stylesheet"]')).pop();

  afterEach(() => {
    document.head.querySelectorAll('link[rel="stylesheet"]').forEach((link) => link.remove());
  });

  test('re-appends the chunk stylesheet with its path, the form webpack looks for', async () => {
    const done = restoreStylesheet('http://localhost/static/css/139.abc.chunk.css');
    const link = lastLink();
    expect(link.getAttribute('href')).toBe('/static/css/139.abc.chunk.css');
    Object.defineProperty(link, 'sheet', { value: { cssRules: { length: 12 } } });
    link.onerror(); // the @import inside failed again — the sheet's own rules are there
    await expect(done).resolves.toBe(link);
    expect(document.head.contains(link)).toBe(true);
  });

  test('a stylesheet that did not load at all is removed again and rejects', async () => {
    const done = restoreStylesheet('http://localhost/static/css/139.abc.chunk.css');
    const link = lastLink();
    Object.defineProperty(link, 'sheet', { value: null });
    link.onerror();
    await expect(done).rejects.toThrow(/did not load/);
    expect(document.head.contains(link)).toBe(false);
  });
});
