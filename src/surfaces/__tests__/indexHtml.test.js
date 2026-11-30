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
    expect(noscript).toMatch(/\.ia-initial-loader \{\s*display: none !important;/);
  });

  // Prompt 15 (owner decisions D-01, D-24): one boot screen and one icon set
  // for the whole origin; only the admin's toolbar colour stays its own.
  test('the previous client\'s splash, mark and tab icons are gone', () => {
    expect(html).not.toMatch(/id="initial-loader"|\.initial-loader\b/);
    expect(html).not.toMatch(/dls-mark|dulcey|legacy-icons/i);
    expect(html).not.toMatch(/Dulcey/);
  });

  test('the IN-ARCH splash shows on every surface until it is hidden', () => {
    expect(html).toMatch(/\.ia-initial-loader \{[^}]*display: flex;/);
    expect(html).not.toMatch(/html\[data-surface="(admin|public)"\] \.ia-initial-loader/);
    expect(markupOnly).toMatch(/id="ia-initial-loader"/);
  });

  test('the surface script keeps only the admin\'s theme-color and never sets the title', () => {
    const surface = scripts.find((code) => code.includes('theme-color'));
    expect(surface).toBeDefined();
    const admin = surface.slice(surface.indexOf('=== "admin"'), surface.indexOf('} else {'));
    expect(admin).toMatch(/setAttribute\("content", "#0B0B0C"\)/);
    expect(admin).not.toMatch(/icon|fonts\//);
    scripts.forEach((code) => expect(code).not.toMatch(/document\.title\s*=/));
    // The mark is preloaded on both surfaces, outside the branch.
    expect(surface.lastIndexOf('inarch-mark-on-dark-266.png')).toBeGreaterThan(surface.indexOf('} else {'));
  });
});
