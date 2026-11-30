#!/usr/bin/env node
/* ============================================
   Set the site's domain — scripts/set-site-url.js (prompt 18)
   --------------------------------------------
   npm run set-site-url -- https://www.example.com
   node scripts/set-site-url.js https://www.example.com [--dry-run] [--root <dir>]

   Owner decision D-05: until the studio's domain is known, run-time tags use
   the origin the site is served from, and the static files carry the
   placeholder origin https://SITE-URL-NOT-SET.invalid — a reserved top-level
   domain that can never resolve to anyone's site. This script writes the
   real origin into all four places in one step:

     src/data/siteConfig.js   studio.siteUrl ('' → 'https://…')
     public/index.html        canonical, og:url / twitter:url, og:image /
                              twitter:image and the five JSON-LD blocks
     public/sitemap.xml       every <loc>
     public/robots.txt        the Sitemap line

   It replaces the placeholder, or the value a previous run wrote (read from
   studio.siteUrl), wherever either appears in those files. It refuses
   anything that is not an absolute https:// origin (no path, query,
   fragment, credentials or port), and the placeholder itself. Rebuild
   (`npm run build`) afterwards; `npm test` checks that the four files agree.
   ============================================ */

const fs = require('fs');
const path = require('path');

const PLACEHOLDER = 'https://SITE-URL-NOT-SET.invalid';

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const option = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const rootOption = option('root');
const positional = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--root');

const ROOT = path.resolve(rootOption || path.join(__dirname, '..'));
const DRY_RUN = flag('dry-run');

const fail = (message) => {
  console.error(`set-site-url: ${message}`);
  process.exit(1);
};

/** The canonical origin of `input`, or a reason it is refused. */
const parseOrigin = (input) => {
  if (!input) return { error: 'give the site URL, e.g. `npm run set-site-url -- https://www.example.com`' };
  let url;
  try {
    url = new URL(input);
  } catch (err) {
    return { error: `"${input}" is not an absolute URL` };
  }
  if (url.protocol !== 'https:') return { error: `"${input}" must start with https://` };
  if (url.username || url.password) return { error: `"${input}" must not carry a user name or password` };
  if (url.port) return { error: `"${input}" must not name a port` };
  if (url.search || url.hash) return { error: `"${input}" must not carry a query or fragment` };
  if (url.pathname !== '/') return { error: `"${input}" must be the site's root, without a path` };
  const host = url.hostname;
  if (!host.includes('.') || host.endsWith('.')) return { error: `"${input}" needs a full domain name (e.g. www.example.com)` };
  if (/^\d+(\.\d+){3}$/.test(host) || host.startsWith('[')) return { error: `"${input}" must be a domain name, not an IP address` };
  if (/\.(invalid|localhost|local|test|example)$/i.test(host) || /^localhost$/i.test(host)) {
    return { error: `"${input}" is a reserved name, not the studio's domain` };
  }
  return { origin: `https://${host}` };
};

const FILES = {
  config: path.join(ROOT, 'src', 'data', 'siteConfig.js'),
  html: path.join(ROOT, 'public', 'index.html'),
  sitemap: path.join(ROOT, 'public', 'sitemap.xml'),
  robots: path.join(ROOT, 'public', 'robots.txt'),
};

const SITE_URL_RE = /(\n\s*siteUrl:\s*)'([^']*)'/;

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const main = () => {
  const parsed = parseOrigin(positional[0]);
  if (parsed.error) fail(parsed.error);
  const next = parsed.origin;

  Object.entries(FILES).forEach(([, file]) => {
    if (!fs.existsSync(file)) fail(`missing ${path.relative(ROOT, file)}`);
  });

  const config = fs.readFileSync(FILES.config, 'utf8');
  const match = SITE_URL_RE.exec(config);
  if (!match) fail('could not find `siteUrl: \'…\'` in src/data/siteConfig.js');
  const previous = match[2].replace(/\/+$/, '');

  // Every origin a static file may still carry: the placeholder and the
  // value of a previous run. Replace only whole origins (followed by a path,
  // a quote, `<` or the end of a line), never a longer host that starts the same.
  const olds = [...new Set([PLACEHOLDER, previous].filter((o) => o && o !== next))];
  const replaceOrigins = (text) =>
    olds.reduce(
      (out, old) => out.replace(new RegExp(`${escapeRe(old)}(?=[/"'<\\s]|$)`, 'gm'), next),
      text
    );

  const changes = [];
  const write = (file, before, after) => {
    if (before === after) return;
    const count = (before.match(new RegExp(olds.map(escapeRe).join('|') || '$^', 'g')) || []).length;
    changes.push(`${path.relative(ROOT, file)} (${count || 1} replacement${count === 1 ? '' : 's'})`);
    if (!DRY_RUN) fs.writeFileSync(file, after);
  };

  write(FILES.config, config, config.replace(SITE_URL_RE, `$1'${next}'`));
  ['html', 'sitemap', 'robots'].forEach((key) => {
    const before = fs.readFileSync(FILES[key], 'utf8');
    write(FILES[key], before, replaceOrigins(before));
  });

  // Nothing may still point at the placeholder or the previous origin.
  if (!DRY_RUN) {
    Object.values(FILES).forEach((file) => {
      const text = fs.readFileSync(file, 'utf8');
      olds.forEach((old) => {
        if (new RegExp(`${escapeRe(old)}(?=[/"'<\\s]|$)`, 'm').test(text)) {
          fail(`${path.relative(ROOT, file)} still contains ${old}`);
        }
      });
    });
  }

  if (!changes.length) {
    console.log(`set-site-url: already ${next}; nothing to change.`);
    return;
  }
  console.log(`set-site-url: ${DRY_RUN ? 'would set' : 'set'} the site URL to ${next}`);
  changes.forEach((c) => console.log(`  ${DRY_RUN ? '~' : '✓'} ${c}`));
  if (!DRY_RUN) console.log('Rebuild with `npm run build`, then run `npm test -- --watchAll=false`.');
};

if (require.main === module) main();

module.exports = { parseOrigin, PLACEHOLDER };
