/* ============================================
   The surface split (prompt 14), checked statically
   --------------------------------------------
   Walks the import graph from src/index.js — static imports and dynamic
   import()s alike — stopping only at the admin's lazy boundary (the
   AdminSurface chunk and the admin's own route chunks). Whatever is left
   is what a public visitor can ever load: it must contain no MUI, no
   Emotion, no sweetalert2, none of the admin's stylesheets and none of the
   admin-only modules. The static part alone is the main bundle.
   ============================================ */

const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '..', '..');
const ENTRY = path.join(SRC, 'index.js');

const stripComments = (code) =>
  code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\w])\/\/[^\n]*/g, '$1');

const STATIC = /(?:^|[;\n])\s*(?:import|export)\s+(?:[^'";]*?\sfrom\s*)?['"]([^'"]+)['"]/g;
const DYNAMIC = /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g;

const resolveFile = (from, spec) => {
  const base = path.resolve(path.dirname(from), spec);
  const candidates = [base, `${base}.js`, `${base}.jsx`, path.join(base, 'index.js'), path.join(base, 'index.jsx')];
  return candidates.find((file) => fs.existsSync(file) && fs.statSync(file).isFile()) || null;
};

const isAdminBoundary = (file) =>
  file.startsWith(path.join(SRC, 'admin') + path.sep) || file === path.join(SRC, 'surfaces', 'AdminSurface.jsx');

/** @returns {{ files: Set<string>, packages: Set<string> }} */
const walk = ({ followDynamic }) => {
  const files = new Set();
  const packages = new Set();
  const queue = [ENTRY];
  while (queue.length) {
    const file = queue.shift();
    if (files.has(file)) continue;
    files.add(file);
    if (!/\.(js|jsx)$/.test(file)) continue;
    const code = stripComments(fs.readFileSync(file, 'utf8'));
    const visit = (spec, dynamic) => {
      if (!spec.startsWith('.')) {
        packages.add(spec);
        return;
      }
      const target = resolveFile(file, spec);
      if (!target) throw new Error(`Cannot resolve ${spec} from ${path.relative(SRC, file)}`);
      if (dynamic && isAdminBoundary(target)) return;
      queue.push(target);
    };
    for (const m of code.matchAll(STATIC)) visit(m[1], false);
    if (followDynamic) for (const m of code.matchAll(DYNAMIC)) visit(m[1], true);
  }
  return { files, packages };
};

const rel = (set) => Array.from(set, (f) => path.relative(SRC, f).split(path.sep).join('/'));

// The previous admin's legacy stylesheets were deleted with its redesign on
// IN-ARCH; the admin's own layer lives under admin/ (covered by ADMIN_ONLY).
const LEGACY_CSS = ['styles/variables.css', 'styles/global.css', 'styles/animations.css', 'styles/responsive.css', 'styles/dulcey.css', 'App.css'];
const ADMIN_ONLY = ['theme/muiTheme.js', 'surfaces/AdminSurface.jsx'];

describe.each([
  ['the main bundle (static imports from src/index.js)', false],
  ['everything a public route can load (static + dynamic, up to the admin boundary)', true],
])('%s', (_label, followDynamic) => {
  const { files, packages } = walk({ followDynamic });
  const reached = rel(files);

  test('no MUI, Emotion or sweetalert2', () => {
    const bad = Array.from(packages).filter((p) => /^@mui\/|^@emotion\/|^sweetalert2/.test(p));
    expect(bad).toEqual([]);
  });

  test('none of the legacy global stylesheets', () => {
    expect(reached.filter((f) => LEGACY_CSS.includes(f))).toEqual([]);
  });

  test('none of the admin-only modules', () => {
    expect(reached.filter((f) => ADMIN_ONLY.includes(f) || f.startsWith('admin/'))).toEqual([]);
  });

  test('none of the retired legacy code', () => {
    expect(reached.filter((f) => /^animations\/|layout\.module\.css$|swalHelper|industriesData/.test(f))).toEqual([]);
  });
});

test('the admin boundary is where the admin\'s stylesheet and MUI load', () => {
  const surface = fs.readFileSync(path.join(SRC, 'surfaces', 'AdminSurface.jsx'), 'utf8');
  const order = Array.from(surface.matchAll(/^import '([^']+\.css)';$/gm), (m) => m[1]);
  expect(order).toEqual(['../admin/styles/admin.css']);
  expect(surface).toMatch(/from '@mui\/material\/styles'/);
  expect(surface).toMatch(/import CssBaseline from '@mui\/material\/CssBaseline'/);
  // The admin root is an IN-ARCH scope.
  expect(surface).toMatch(/className="ia ia-admin" id="app-root" data-tone="light"/);
  const app = fs.readFileSync(path.join(SRC, 'App.jsx'), 'utf8');
  // Only ever reached through a dynamic import, behind React.lazy.
  expect(app).toMatch(/import\('\.\/surfaces\/AdminSurface'\)/);
  expect(app).toMatch(/const AdminSurface = lazy\(/);
  expect(app).not.toMatch(/^import [^;]*'\.\/surfaces\/AdminSurface'/m);
});

test('the previous admin\'s legacy stylesheets and ThemeContext stay deleted', () => {
  [...LEGACY_CSS, 'context/ThemeContext.jsx'].forEach((file) => {
    expect(fs.existsSync(path.join(SRC, file))).toBe(false);
  });
});
