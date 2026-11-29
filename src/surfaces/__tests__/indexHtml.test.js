/* ============================================
   public/index.html after the surface split (prompt 14)
   ============================================ */

const fs = require('fs');
const path = require('path');
const { studio } = require('../../data/siteConfig');

const html = fs.readFileSync(path.resolve(__dirname, '..', '..', '..', 'public', 'index.html'), 'utf8');
const markupOnly = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script>[\s\S]*?<\/script>/g, '');
const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), (m) => m[1]);

describe('public/index.html', () => {
  test('no static tag opens a connection to Google Fonts', () => {
    expect(markupOnly).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/);
  });

  test('the admin fonts are created by the first inline script, on the admin surface only', () => {
    const first = scripts[0];
    expect(first).toMatch(/data-surface/);
    const guard = first.indexOf('!== "admin") return;');
    expect(guard).toBeGreaterThan(-1);
    ['https://fonts.googleapis.com', 'https://fonts.gstatic.com', 'family=Archivo', 'family=Inter'].forEach((needle) => {
      const at = first.indexOf(needle);
      expect(at).toBeGreaterThan(guard);
    });
    expect(first).toMatch(/rel = "preconnect"/);
    expect(first).toMatch(/rel = "stylesheet"/);
    // No other script mentions them.
    scripts.slice(1).forEach((code) => expect(code).not.toMatch(/fonts\.googleapis\.com/));
  });

  test('the public document is ivory from the first paint', () => {
    expect(html).toMatch(
      /html\[data-surface="public"\] body \{\s*background: #f4efe7;\s*color: #231b15;\s*font-family: "Manrope", "Manrope Fallback", system-ui, sans-serif;\s*\}/
    );
  });

  test('the no-JavaScript message keeps its words and gives the studio phone number', () => {
    const noscript = Array.from(html.matchAll(/<noscript>([\s\S]*?)<\/noscript>/g), (m) => m[1]).join('\n');
    expect(noscript).toMatch(/JavaScript Required/);
    expect(noscript).toMatch(/You need to enable JavaScript to run this app\./);
    expect(noscript).toMatch(/Please enable JavaScript in your browser settings and refresh the\s+page\./);
    expect(noscript).toContain(`href="tel:${studio.phone}"`);
    expect(noscript).toContain(`>${studio.phoneDisplay}<`);
    expect(noscript).toMatch(/\.initial-loader,\s*\.ia-initial-loader \{\s*display: none !important;/);
  });
});
