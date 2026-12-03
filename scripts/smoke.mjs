#!/usr/bin/env node
/**
 * Install smoke test in a clean consumer.
 *
 *   npm run build && npm run smoke
 *
 * 1. `npm pack` the library exactly as it would be published.
 * 2. Create an empty project in a temp dir and install the tarball plus React.
 * 3. Import it via ESM and CommonJS, server-render a menu, and type-check a
 *    TSX consumer against the shipped .d.ts files.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();

const work = mkdtempSync(join(tmpdir(), 'bok-smoke-'));
try {
  console.log('• packing');
  const packOut = run('npm', ['pack', '--json', '--pack-destination', work], root);
  const tarball = join(work, JSON.parse(packOut)[0].filename);
  const files = JSON.parse(packOut)[0].files.map((f) => f.path);
  console.log(`  ${files.length} files: ${files.join(', ')}`);
  for (const required of ['dist/index.js', 'dist/index.cjs', 'dist/index.d.ts', 'dist/styles.css', 'README.md', 'LICENSE', 'CHANGELOG.md']) {
    if (!files.includes(required)) throw new Error(`tarball is missing ${required}`);
  }

  const app = join(work, 'consumer');
  execFileSync('mkdir', ['-p', app]);
  writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'consumer', private: true, type: 'module' }, null, 2));
  console.log('• installing tarball into a clean consumer');
  run('npm', ['install', '--no-audit', '--no-fund', '--silent', tarball, 'react@19', 'react-dom@19', 'typescript@5', '@types/react@19', '@types/react-dom@19'], app);

  writeFileSync(
    join(app, 'esm.mjs'),
    `import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { Menu, MenuTrigger, MenuList, MenuItem, toPhysicalPlacement } from 'bidi-overlay-kit';
import { toLogicalPlacement } from 'bidi-overlay-kit/core';
const html = renderToString(
  h('div', { dir: 'rtl' }, h(Menu, null, h(MenuTrigger, null, 'پرونده'), h(MenuList, null, h(MenuItem, null, 'ذخیره')))),
);
if (!html.includes('aria-haspopup="menu"')) throw new Error('trigger did not render: ' + html);
if (toPhysicalPlacement('block-end-start', 'rtl') !== 'bottom-end') throw new Error('placement mapping broken');
if (toLogicalPlacement('left-start', 'rtl') !== 'inline-end-start') throw new Error('core entry broken');
console.log('  ESM ok:', html);
`,
  );
  writeFileSync(
    join(app, 'cjs.cjs'),
    `const kit = require('bidi-overlay-kit');
if (typeof kit.Menu !== 'function' || kit.toPhysicalPlacement('inline-end', 'rtl') !== 'left') throw new Error('CJS broken');
console.log('  CJS ok:', Object.keys(kit).length, 'exports');
`,
  );
  writeFileSync(
    join(app, 'consumer.tsx'),
    `import { Menu, MenuTrigger, MenuList, MenuItem, Popover, PopoverTrigger, PopoverContent, useBidiFloating, type LogicalPlacement } from 'bidi-overlay-kit';
import 'bidi-overlay-kit/styles.css';
const placement: LogicalPlacement = 'block-end-start';
export function App() {
  const f = useBidiFloating({ placement: 'inline-end', open: true });
  return (
    <div dir="rtl">
      <Menu placement={placement} onOpenChange={(open: boolean) => void open}>
        <MenuTrigger>پرونده</MenuTrigger>
        <MenuList>
          <MenuItem onSelect={(e) => e.preventDefault()}>ذخیره</MenuItem>
        </MenuList>
      </Menu>
      <Popover><PopoverTrigger>i</PopoverTrigger><PopoverContent aria-label="info">…</PopoverContent></Popover>
      <span ref={f.setReference} />
      <div ref={f.setFloating} dir={f.dir} style={f.floatingStyles} data-placement={f.placement} />
    </div>
  );
}
`,
  );
  writeFileSync(join(app, 'css.d.ts'), `declare module '*.css';\n`);
  writeFileSync(
    join(app, 'tsconfig.json'),
    JSON.stringify(
      { compilerOptions: { strict: true, jsx: 'react-jsx', module: 'NodeNext', moduleResolution: 'NodeNext', noEmit: true, skipLibCheck: false, types: [] }, files: ['consumer.tsx', 'css.d.ts'] },
      null,
      2,
    ),
  );

  console.log('• running ESM import + SSR');
  console.log(run('node', ['esm.mjs'], app));
  console.log('• running CommonJS require');
  console.log(run('node', ['cjs.cjs'], app));
  console.log('• type-checking a TSX consumer against the shipped types');
  run('npx', ['tsc', '-p', '.'], app);
  console.log('  types ok');
  console.log('\n✔ smoke test passed');
} finally {
  if (!process.env.KEEP_SMOKE) rmSync(work, { recursive: true, force: true });
  else console.log('kept', work, readdirSync(work));
}
