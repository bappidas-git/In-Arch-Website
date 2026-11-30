/* ============================================
   scripts/set-site-url.js (prompt 18, owner decision D-05)
   --------------------------------------------
   Runs the script for real against a copy of the four files it edits.
   ============================================ */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

const ROOT = path.join(__dirname, '..', '..', '..');
const SCRIPT = path.join(ROOT, 'scripts', 'set-site-url.js');
const FILES = [
  ['src', 'data', 'siteConfig.js'],
  ['public', 'index.html'],
  ['public', 'sitemap.xml'],
  ['public', 'robots.txt'],
];
const PLACEHOLDER = 'https://SITE-URL-NOT-SET.invalid';

const { parseOrigin } = require('../../../scripts/set-site-url');

let dir;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ia-site-url-'));
  FILES.forEach((parts) => {
    fs.mkdirSync(path.join(dir, ...parts.slice(0, -1)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, ...parts), path.join(dir, ...parts));
  });
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

const run = (...args) => execFileSync('node', [SCRIPT, ...args, '--root', dir], { encoding: 'utf8', stdio: 'pipe' });
const read = (parts) => fs.readFileSync(path.join(dir, ...parts), 'utf8');

describe('parseOrigin', () => {
  test('accepts an absolute https origin, with or without the trailing slash', () => {
    expect(parseOrigin('https://www.inarch.example.in')).toEqual({ origin: 'https://www.inarch.example.in' });
    expect(parseOrigin('https://inarch.in/')).toEqual({ origin: 'https://inarch.in' });
    expect(parseOrigin('HTTPS://InArch.IN')).toEqual({ origin: 'https://inarch.in' });
  });

  test.each([
    [''],
    ['inarch.in'],
    ['//inarch.in'],
    ['http://inarch.in'],
    ['ftp://inarch.in'],
    ['https://inarch.in/home'],
    ['https://inarch.in/?a=1'],
    ['https://inarch.in/#top'],
    ['https://user:pw@inarch.in'],
    ['https://inarch.in:8443'],
    ['https://localhost'],
    ['https://127.0.0.1'],
    ['https://SITE-URL-NOT-SET.invalid'],
    ['https://inarch'],
  ])('refuses %p', (input) => {
    expect(parseOrigin(input).error).toBeTruthy();
  });
});

describe('the script', () => {
  test('writes the origin into all four files, and a second run replaces the first', () => {
    // The copy starts from the repository's files: the placeholder (or a set URL).
    run('https://www.inarch-studio.in');
    FILES.forEach((parts) => {
      const text = read(parts);
      expect(text).not.toContain(PLACEHOLDER);
    });
    expect(read(FILES[0])).toMatch(/\n\s*siteUrl: 'https:\/\/www\.inarch-studio\.in',/);
    expect(read(FILES[1])).toContain('<link rel="canonical" href="https://www.inarch-studio.in/"');
    expect(read(FILES[1])).toContain('"@id": "https://www.inarch-studio.in/#organization"');
    expect(read(FILES[2])).toContain('<loc>https://www.inarch-studio.in/portfolio</loc>');
    expect(read(FILES[3])).toContain('Sitemap: https://www.inarch-studio.in/sitemap.xml');

    run('https://inarch.in/');
    FILES.forEach((parts) => expect(read(parts)).not.toContain('inarch-studio.in'));
    expect(read(FILES[0])).toMatch(/siteUrl: 'https:\/\/inarch\.in',/);
    expect(read(FILES[2])).toContain('<loc>https://inarch.in/</loc>');

    // Idempotent.
    expect(run('https://inarch.in')).toMatch(/nothing to change/);
  });

  test('refuses a bad value and changes nothing', () => {
    const before = FILES.map(read);
    expect(() => run('http://inarch.in')).toThrow();
    expect(FILES.map(read)).toEqual(before);
  });

  test('--dry-run reports and changes nothing', () => {
    const before = FILES.map(read);
    expect(run('https://inarch.in', '--dry-run')).toMatch(/would set/);
    expect(FILES.map(read)).toEqual(before);
  });
});
