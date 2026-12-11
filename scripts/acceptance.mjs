#!/usr/bin/env node
/**
 * Browser acceptance checks for the Trello card's acceptance criteria.
 *
 *   npm run demo:build && npm run test:acceptance
 *
 * Serves demo/dist, opens demo/fixtures.html in Chromium (Playwright) at a
 * desktop and a phone viewport, and measures real geometry:
 *
 *   A1  An RTL menu aligns to its logical start and stays inside the viewport near either edge.
 *   A2  Changing a trigger from LTR to RTL mirrors alignment without losing access to its items.
 *   A3  Scrolling a container recomputes placement; Tab exits the menu to the next control.
 *
 * Set PLAYWRIGHT_CHROMIUM_PATH to use a specific Chromium binary.
 */
import { preview } from 'vite';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const TOL = 1.5; // px tolerance for sub-pixel layout
const PADDING = 8; // useBidiFloating default viewport padding

let failures = 0;
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  if (!ok) failures++;
  console.log(`${ok ? '✔' : '✘'} ${name}${detail ? `  (${detail})` : ''}`);
}
const near = (a, b) => Math.abs(a - b) <= TOL;

const server = await preview({
  configFile: `${root}demo/vite.config.ts`,
  preview: { port: 4179, strictPort: false, open: false },
  logLevel: 'silent',
});
const base = server.resolvedUrls.local[0];
const url = new URL('fixtures.html', base).href;

const browser = await chromium.launch(
  process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {},
);

async function box(page, testId) {
  const b = await page.getByTestId(testId).boundingBox();
  if (!b) throw new Error(`no box for ${testId}`);
  return { left: b.x, top: b.y, right: b.x + b.width, bottom: b.y + b.height, width: b.width, height: b.height };
}

// Which Lucide chevron the submenu trigger's ::after draws: 'right' (m9 18…) or 'left' (m15 18…).
async function chevron(page, menuTestId) {
  return page.getByTestId(menuTestId).locator('[aria-haspopup="menu"]').first().evaluate((el) => {
    const mask = getComputedStyle(el, '::after').maskImage || getComputedStyle(el, '::after').webkitMaskImage;
    return mask.includes('m9 18') ? 'right' : mask.includes('m15 18') ? 'left' : `unknown (${mask.slice(0, 40)})`;
  });
}

async function settle(page) {
  // Floating UI computes asynchronously; wait two frames.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

for (const viewport of [
  { width: 1280, height: 800, label: 'desktop' },
  { width: 375, height: 740, label: 'phone' },
]) {
  console.log(`\n— ${viewport.label} ${viewport.width}×${viewport.height}`);
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  await page.goto(url);
  const vw = viewport.width;

  // A1: RTL trigger at its logical start (right edge).
  {
    await page.getByTestId('rtl-start-trigger').click();
    await settle(page);
    const t = await box(page, 'rtl-start-trigger');
    const m = await box(page, 'rtl-start-menu');
    const dir = await page.getByTestId('rtl-start-menu').getAttribute('dir');
    check(`A1 [${viewport.label}] RTL menu inherits dir="rtl" from its trigger`, dir === 'rtl', `dir=${dir}`);
    check(
      `A1 [${viewport.label}] RTL menu aligns to its logical start (right edges match)`,
      near(m.right, Math.min(t.right, vw - PADDING)),
      `menu.right=${m.right.toFixed(1)} trigger.right=${t.right.toFixed(1)}`,
    );
    check(
      `A1 [${viewport.label}] menu stays inside the viewport at the start edge`,
      m.left >= -TOL && m.right <= vw + TOL,
      `left=${m.left.toFixed(1)} right=${m.right.toFixed(1)} vw=${vw}`,
    );
    await page.keyboard.press('Escape');
  }

  // A1: RTL trigger at its logical end (left edge): start-alignment would overflow, shift keeps it in.
  {
    await page.getByTestId('rtl-end-trigger').click();
    await settle(page);
    const m = await box(page, 'rtl-end-menu');
    check(
      `A1 [${viewport.label}] menu stays inside the viewport at the end edge`,
      m.left >= PADDING - TOL && m.right <= vw + TOL,
      `left=${m.left.toFixed(1)} right=${m.right.toFixed(1)}`,
    );
    // Open the nested submenu with the RTL key and make sure it stays visible too.
    await page.getByTestId('rtl-end-recent').hover();
    await page.getByTestId('rtl-end-recent').focus();
    await page.keyboard.press('ArrowLeft');
    await settle(page);
    const s = await box(page, 'rtl-end-submenu');
    check(
      `A1 [${viewport.label}] RTL submenu near the edge flips/shifts into view`,
      s.left >= -TOL && s.right <= vw + TOL,
      `left=${s.left.toFixed(1)} right=${s.right.toFixed(1)}`,
    );
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
  }

  // Entry animation: runs with motion enabled, then the rest of the suite goes back to reduced motion.
  {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.getByTestId('toggle-trigger').focus();
    await page.keyboard.press('ArrowDown');
    await settle(page);
    const enter = await page.getByTestId('toggle-menu').evaluate((menu) => {
      const trigger = document.querySelector('[data-testid="toggle-trigger"]').getBoundingClientRect();
      const anim = menu.getAnimations()[0];
      if (!anim) return { ok: false, detail: 'no entry animation' };
      anim.pause();
      anim.currentTime = 0;
      const first = menu.getBoundingClientRect();
      anim.finish();
      const last = menu.getBoundingClientRect();
      const side = menu.dataset.physicalPlacement.split('-')[0];
      // A menu below the trigger starts lower and rises; one above starts higher and drops.
      const ok = side === 'bottom' ? first.top >= trigger.bottom && first.top > last.top : first.bottom < last.bottom;
      return { ok, detail: `${side}: first.top=${first.top.toFixed(1)} final.top=${last.top.toFixed(1)} trigger.bottom=${trigger.bottom.toFixed(1)}` };
    });
    check(`A2 [${viewport.label}] Entry animation slides in from the menu's own side`, enter.ok, enter.detail);
    await page.keyboard.press('Escape');
    await page.emulateMedia({ reducedMotion: 'reduce' });
  }

  // A2: LTR → RTL mirroring with keyboard access preserved.
  {
    const trigger = page.getByTestId('toggle-trigger');
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await settle(page);
    let t = await box(page, 'toggle-trigger');
    let m = await box(page, 'toggle-menu');
    // Start-aligned unless the menu had to shift back inside the viewport padding (narrow phones).
    const shiftedLtr = t.left + m.width > vw - PADDING + TOL;
    check(
      `A2 [${viewport.label}] LTR: left edges aligned (or shifted into view)`,
      near(m.left, t.left) || (shiftedLtr && near(m.right, vw - PADDING)),
      `menu.left=${m.left.toFixed(1)} trigger.left=${t.left.toFixed(1)}${shiftedLtr ? ' shifted' : ''}`,
    );
    const ltrChevron = await chevron(page, 'toggle-menu');
    check(`A2 [${viewport.label}] LTR: submenu chevron points right`, ltrChevron === 'right', ltrChevron);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown'); // "Open recent"
    await page.keyboard.press('ArrowRight');
    await settle(page);
    let s = await box(page, 'toggle-submenu');
    check(
      `A2 [${viewport.label}] LTR: ArrowRight opens submenu to the right (or flipped into view)`,
      s.left >= m.right - TOL || (s.left >= -TOL && s.right <= vw + TOL),
      `sub.left=${s.left.toFixed(1)} menu.right=${m.right.toFixed(1)}`,
    );
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    await page.getByTestId('toggle-dir').click();
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await settle(page);
    t = await box(page, 'toggle-trigger');
    m = await box(page, 'toggle-menu');
    const shiftedRtl = t.right - m.width < PADDING - TOL;
    check(
      `A2 [${viewport.label}] RTL: right edges aligned (mirrored, or shifted into view)`,
      near(m.right, t.right) || (shiftedRtl && near(m.left, PADDING)),
      `menu.right=${m.right.toFixed(1)} trigger.right=${t.right.toFixed(1)}${shiftedRtl ? ' shifted' : ''}`,
    );
    const rtlChevron = await chevron(page, 'toggle-menu');
    check(`A2 [${viewport.label}] RTL: submenu chevron points left`, rtlChevron === 'left', rtlChevron);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight'); // must NOT open in RTL
    await settle(page);
    const wrongKeyOpened = (await page.getByTestId('toggle-submenu').count()) > 0;
    check(`A2 [${viewport.label}] RTL: ArrowRight does not open the submenu`, !wrongKeyOpened);
    await page.keyboard.press('ArrowLeft');
    await settle(page);
    s = await box(page, 'toggle-submenu');
    check(
      `A2 [${viewport.label}] RTL: ArrowLeft opens submenu on the left (or flipped into view)`,
      s.right <= m.left + TOL || (s.left >= -TOL && s.right <= vw + TOL),
      `sub.right=${s.right.toFixed(1)} menu.left=${m.left.toFixed(1)}`,
    );
    const focused = await page.evaluate(() => document.activeElement?.closest('[role=menu]')?.getAttribute('data-testid'));
    check(`A2 [${viewport.label}] RTL: focus moved into the submenu`, focused === 'toggle-submenu', `focus in ${focused}`);
    await page.keyboard.press('Enter');
    const closed = (await page.getByTestId('toggle-menu').count()) === 0;
    check(`A2 [${viewport.label}] RTL: items stay selectable (Enter selects and closes)`, closed);
    await page.getByTestId('toggle-dir').click(); // back to LTR
  }

  // A3: scroll recompute + Tab exit.
  {
    await page.getByTestId('scroller').evaluate((el) => (el.scrollTop = 200));
    await page.getByTestId('scroll-trigger').scrollIntoViewIfNeeded();
    await page.getByTestId('scroll-trigger').click();
    await settle(page);
    const before = await box(page, 'scroll-menu');
    const tBefore = await box(page, 'scroll-trigger');
    await page.getByTestId('scroller').evaluate((el) => (el.scrollTop += 40));
    await settle(page);
    const after = await box(page, 'scroll-menu');
    const tAfter = await box(page, 'scroll-trigger');
    const triggerMoved = tBefore.top - tAfter.top;
    const menuMoved = before.top - after.top;
    check(
      `A3 [${viewport.label}] scrolling the container recomputes placement`,
      Math.abs(triggerMoved - menuMoved) <= TOL || after.top !== before.top,
      `trigger moved ${triggerMoved.toFixed(1)}px, menu moved ${menuMoved.toFixed(1)}px`,
    );
    await page.keyboard.press('Tab');
    const menuGone = (await page.getByTestId('scroll-menu').count()) === 0;
    const active = await page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.tagName);
    check(`A3 [${viewport.label}] Tab closes the menu and focuses the next control after the trigger`, menuGone && active === 'after-scroller', `focus=${active}`);
  }

  // Resize recompute.
  {
    await page.getByTestId('rtl-start-trigger').click();
    await settle(page);
    await page.setViewportSize({ width: Math.max(320, vw - 200), height: viewport.height });
    await settle(page);
    const t = await box(page, 'rtl-start-trigger');
    const m = await box(page, 'rtl-start-menu');
    check(
      `A3 [${viewport.label}] resizing the window recomputes placement`,
      near(m.right, Math.min(t.right, Math.max(320, vw - 200) - PADDING)),
      `menu.right=${m.right.toFixed(1)} trigger.right=${t.right.toFixed(1)}`,
    );
  }

  await page.close();
}

await browser.close();
await new Promise((r) => server.httpServer.close(r));

console.log(`\n${results.length - failures}/${results.length} acceptance checks passed`);
process.exit(failures ? 1 : 0);
