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

  // Since the admin's redesign on IN-ARCH, both surfaces use the
  // self-hosted Fraunces and Manrope: nothing anywhere asks Google Fonts.
  test('no script opens a connection to Google Fonts, on either surface', () => {
    scripts.forEach((code) => expect(code).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com|family=/));
    const first = scripts[0];
    expect(first).toMatch(/data-surface/);
    expect(first).not.toMatch(/createElement/);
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

  test('the surface script preloads the IN-ARCH faces and the splash mark on every surface', () => {
    const surface = scripts.find((code) => code.includes('manrope-v1-latin.woff2'));
    expect(surface).toBeDefined();
    // No surface branch: the admin preloads what the public site does.
    expect(surface).not.toMatch(/data-surface|=== "admin"|!== "admin"/);
    expect(surface).toMatch(/"manrope-v1-latin\.woff2", "fraunces-v1-latin\.woff2"/);
    expect(surface).toMatch(/crossOrigin = "anonymous"/);
    expect(surface).toMatch(/inarch-mark-on-dark-266\.png/);
    // The title and the toolbar colour are never rewritten by a script.
    scripts.forEach((code) => expect(code).not.toMatch(/document\.title\s*=/));
    scripts.forEach((code) => expect(code).not.toMatch(/theme-color/));
  });

  test('the toolbar colour is forest on every surface; the admin\'s #0B0B0C is gone', () => {
    const colours = Array.from(markupOnly.matchAll(/<meta\s+name="theme-color"\s+content="([^"]+)"/g), (m) => m[1]);
    expect(colours).toEqual(['#161E19', '#161E19']);
    expect(markupOnly).not.toMatch(/#0B0B0C/i);
    scripts.forEach((code) => expect(code).not.toMatch(/#0B0B0C/i));
  });

  test('every surface\'s first paint is IN-ARCH: ivory, espresso, Manrope', () => {
    expect(html).toMatch(
      /\n      body \{\s*font-family: "Manrope", "Manrope Fallback", system-ui, sans-serif;[^}]*background-color: #f4efe7;\s*color: #231b15;/
    );
    expect(html).not.toMatch(/Archivo|"Inter"/);
  });
});
