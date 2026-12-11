# Bidi Overlay Kit

[![CI](https://github.com/afshinhaghighat/bidi-overlay-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/afshinhaghighat/bidi-overlay-kit/actions/workflows/ci.yml)
[![license](https://img.shields.io/github/license/afshinhaghighat/bidi-overlay-kit)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/types-TypeScript-3178c6)](./docs/API.md)
[![demo](https://github.com/afshinhaghighat/bidi-overlay-kit/actions/workflows/pages.yml/badge.svg)](https://afshinhaghighat.github.io/bidi-overlay-kit/)

**React menus and popovers that position and navigate correctly in RTL, LTR and mixed-direction pages.**

**▶ Live demo: [afshinhaghighat.github.io/bidi-overlay-kit](https://afshinhaghighat.github.io/bidi-overlay-kit/)**

[![Bidi Overlay Kit demo: the same menu component open in a Persian toolbar set in Lahzeh, cascading its submenu to the left](./docs/images/demo-hero-v2.png)](https://afshinhaghighat.github.io/bidi-overlay-kit/)

You describe where an overlay goes in *logical* terms, such as `block-end-start` ("below the trigger,
aligned to its start edge"). The kit reads each trigger's computed text direction and turns that
into physical coordinates at render time. A Persian menu inside an English page opens to the right
place, cascades its submenus to the left, and uses <kbd>←</kbd> to open them. The English menu next
to it cascades right and uses <kbd>→</kbd>. You write the same component for both.

```tsx
<div dir="rtl">
  <Menu placement="block-end-start">
    <MenuTrigger>پرونده</MenuTrigger>
    <MenuList>
      <MenuItem onSelect={save}>ذخیره</MenuItem>
      <Menu>                                  {/* nested = submenu, opens towards inline-end */}
        <MenuTrigger>اشتراک‌گذاری</MenuTrigger>
        <MenuList>
          <MenuItem onSelect={email}>ایمیل</MenuItem>
        </MenuList>
      </Menu>
    </MenuList>
  </Menu>
</div>
```

---

## Why

Most overlay libraries assume one page-wide direction, or they take it from the *floating* element.
Real products mix directions: a Persian comment thread in an English dashboard, a Persian toolbar in a
CMS, or an English code menu inside Persian docs. Overlays are usually portaled to `<body>`, which
cuts them off from the trigger's DOM ancestors. Then:

- `bottom-start` lines up with the trigger's **left** edge even when the trigger is RTL;
- submenus open to the right, *away* from the reading direction;
- <kbd>→</kbd> opens a submenu that sits on the left;
- the portaled list loses `dir`, so its Persian text and punctuation render in LTR order.

![A typical overlay next to Bidi Overlay Kit in the same RTL container](./docs/images/before-after-v2.png)

Bidi Overlay Kit fixes these by keeping direction **per trigger**:

| You write | LTR trigger | RTL trigger |
| --- | --- | --- |
| `placement="block-end-start"` | below, left edges aligned | below, **right** edges aligned |
| `placement="inline-end-start"` (submenu default) | to the right, tops aligned | to the **left**, tops aligned |
| Open submenu key | <kbd>→</kbd> | <kbd>←</kbd> |
| Close submenu key | <kbd>←</kbd> | <kbd>→</kbd> |
| Portaled list | `dir="ltr"` | `dir="rtl"` (copied from the trigger) |

## Features

- **Logical placements:** 12 placements (`block-start`, `block-end-end`, `inline-end-start`, …) that mirror with direction.
- **Direction per trigger:** read from the trigger's *computed* `direction`, so it respects `dir` on any ancestor, `dir="auto"` and CSS. It updates live when a `dir` attribute changes.
- **Collision handling:** flip and shift through [Floating UI](https://floating-ui.com). The list stays inside the viewport near either edge, and max-height fits the space left.
- **Live repositioning:** scroll (including nested scroll containers), resize and layout shifts recompute placement.
- **Accessible menus:** WAI-ARIA menu button pattern, nested submenus, mirrored arrow keys, Home/End, type-ahead, Escape per level, and a documented Tab model.
- **Popover:** a non-modal dialog with the same placement model and focus handling.
- **Low-level hook:** `useBidiFloating` lets you build your own tooltips, comboboxes and toolbars.
- **Framework-agnostic core:** `bidi-overlay-kit/core` holds the pure placement math and direction helpers.
- **Unstyled by default:** an optional theme (`styles.css`) built only from CSS logical properties, with dark mode.
- **Ships everything:** ESM, CJS and TypeScript types. About 7 kB gzipped plus Floating UI. Supports React 18 and 19.

## Install

```bash
npm install bidi-overlay-kit
# or
pnpm add bidi-overlay-kit
# or
yarn add bidi-overlay-kit
```

Peer dependencies: `react` and `react-dom` 18 or newer. The only runtime dependency is Floating UI.

## Quickstart

```tsx
import { Menu, MenuTrigger, MenuList, MenuItem, MenuSeparator } from 'bidi-overlay-kit';
import 'bidi-overlay-kit/styles.css'; // optional default theme

export function FileMenu() {
  return (
    <Menu>
      <MenuTrigger>File</MenuTrigger>
      <MenuList>
        <MenuItem onSelect={() => console.log('new')}>New</MenuItem>
        <Menu>
          <MenuTrigger>Share</MenuTrigger>
          <MenuList>
            <MenuItem onSelect={() => console.log('email')}>Email</MenuItem>
            <MenuItem onSelect={() => console.log('link')}>Copy link</MenuItem>
          </MenuList>
        </Menu>
        <MenuSeparator />
        <MenuItem disabled>Delete</MenuItem>
      </MenuList>
    </Menu>
  );
}

// Same component, both directions:
<>
  <section dir="ltr"><FileMenu /></section>
  <section dir="rtl" lang="fa"><FileMenu /></section>
</>
```

### Worked example and expected output

Put the menu in an RTL container, open it with the keyboard and check what the DOM reports:

```tsx
<div dir="rtl">
  <Menu placement="block-end-start">
    <MenuTrigger>پرونده</MenuTrigger>
    <MenuList>
      <MenuItem>سند جدید</MenuItem>
      <Menu>
        <MenuTrigger>اشتراک‌گذاری</MenuTrigger>
        <MenuList><MenuItem>ایمیل</MenuItem></MenuList>
      </Menu>
    </MenuList>
  </Menu>
</div>
```

1. Focus the trigger and press <kbd>↓</kbd>. The list opens and "سند جدید" gets focus. The list is
   portaled to `<body>` and rendered as:

   ```html
   <div role="menu" dir="rtl" data-placement="block-end-start"
        data-physical-placement="bottom-end" aria-labelledby="…" …>
   ```

   On screen its **right** edge lines up with the trigger's right edge. That is the logical start in RTL.
2. Press <kbd>↓</kbd> to reach "اشتراک‌گذاری", then <kbd>←</kbd>. The submenu opens on the **left**
   (`data-placement="inline-end-start"`, `data-physical-placement="left-start"`), and focus moves to "ایمیل".
   <kbd>→</kbd> closes it again.
3. Put the trigger against the left edge of the window and open it again. The list shifts so it stays
   8 px inside the viewport. If there is no room below, it flips above and reports
   `data-placement="block-start-start"`.

The [demo playground](https://afshinhaghighat.github.io/bidi-overlay-kit/#playground) shows these
values live while you change direction, edge position and placement.

### Popover

```tsx
import { Popover, PopoverTrigger, PopoverContent } from 'bidi-overlay-kit';

<Popover placement="block-end-start">
  <PopoverTrigger>Order details</PopoverTrigger>
  <PopoverContent aria-label="Order details">
    <p>Ships by Thursday.</p>
    <button>Change address</button>
  </PopoverContent>
</Popover>
```

### Your own overlay with the hook

```tsx
import { useBidiFloating } from 'bidi-overlay-kit';

function Tooltip({ label, children }) {
  const [open, setOpen] = useState(false);
  const f = useBidiFloating({ placement: 'inline-end', open, offset: 8 });
  return (
    <>
      <span ref={f.setReference} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
        {children}
      </span>
      {open && (
        <div role="tooltip" ref={f.setFloating} dir={f.dir} style={f.floatingStyles}>
          {label}
        </div>
      )}
    </>
  );
}
```

## How it works

```
 trigger element ──getComputedStyle().direction──▶ dir ('ltr' | 'rtl')
                                                     │
 logical placement ('block-end-start') ──────────────┤ toPhysicalPlacement()
                                                     ▼
                                   physical placement ('bottom-end')
                                                     │ Floating UI: offset → flip → shift → size
                                                     ▼
                     x / y + final physical placement ('top-end' if flipped)
                                                     │ toLogicalPlacement()
                                                     ▼
          <div dir="rtl" data-placement="block-start-start" style="transform: translate(x, y)">
```

1. **Direction per trigger.** `getDirection(trigger)` reads the computed `direction`. A
   `MutationObserver` watches `dir`, `class` and `style` changes up the tree, so flipping a section
   from LTR to RTL re-renders an open overlay right away.
2. **Store logical, compute physical.** The placement you pass stays logical. It is mapped to a
   physical Floating UI placement on every render. Floating UI's own RTL heuristic is turned off,
   because it looks at the *floating* element and would mirror a second time.
3. **Collision handling.** `flip` moves to the opposite side when space runs out, `shift` slides
   along the cross axis to stay inside the viewport (8 px padding), and `size` caps `max-height` and
   exposes `--bok-available-height` / `--bok-available-width`.
4. **Auto-update.** Floating UI's `autoUpdate` recomputes on scroll in every scroll ancestor, on
   resize, and on layout shifts of either element.
5. **Report back in logical terms.** The final placement, after any flip, is converted back to
   logical form and exposed as `data-placement`. The physical form is in `data-physical-placement`,
   along with a matching `transform-origin`.
6. **Direction inheritance across portals.** Lists render into `document.body` by default. That
   escapes `overflow: hidden` and stacking contexts, but it also drops the inherited `dir`. Each
   overlay therefore sets `dir` from its trigger, and nested submenus inherit through their own
   triggers.

## Keyboard and interaction model

| Key (LTR) | Key (RTL) | Where | Action |
| --- | --- | --- | --- |
| <kbd>Enter</kbd> <kbd>Space</kbd> <kbd>↓</kbd> | same | trigger | Open and focus the first item |
| <kbd>↑</kbd> | same | trigger | Open and focus the last item |
| <kbd>↓</kbd> <kbd>↑</kbd> | same | list | Next / previous item (wraps, skips disabled) |
| <kbd>Home</kbd> <kbd>End</kbd> | same | list | First / last item |
| <kbd>→</kbd> | <kbd>←</kbd> | submenu trigger | Open the submenu, focus its first item |
| <kbd>←</kbd> | <kbd>→</kbd> | submenu | Close it, return focus to its trigger |
| <kbd>Esc</kbd> | same | any list | Close **this level** only, return focus to its trigger |
| <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd> | same | any list | Close the **whole tree**, focus the control after / before the root trigger |
| letters | letters | list | Type-ahead to the next matching item (works for Persian and any other script) |
| <kbd>Enter</kbd> <kbd>Space</kbd> / click | same | item | `onSelect`, then close everything and refocus the root trigger |

Pointer users get hover-to-open submenus after 120 ms, and hovering an item focuses it. A
pointer-down outside the trigger and every list in the tree closes the menu.

**Popover:** opening moves focus to the first tabbable element. <kbd>Esc</kbd> closes it and
refocuses the trigger. <kbd>Tab</kbd> past the last element closes it and continues to the control
after the trigger, and <kbd>Shift</kbd>+<kbd>Tab</kbd> from the first element closes it and
refocuses the trigger.

## API

The full reference is in **[docs/API.md](./docs/API.md)**. It covers every prop and return value,
the alignment table with diagrams, styling hooks, and notes on portals and direction inheritance.

| Export | What it is |
| --- | --- |
| `Menu`, `MenuTrigger`, `MenuList`, `MenuItem`, `MenuSeparator`, `MenuGroup` | Menu button with nested submenus |
| `Popover`, `PopoverTrigger`, `PopoverContent` | Non-modal popover dialog |
| `useBidiFloating(options)` | Low-level positioning hook |
| `toPhysicalPlacement`, `toLogicalPlacement`, `getDirection`, `observeDirection`, … | Pure helpers (also at `bidi-overlay-kit/core`) |
| `bidi-overlay-kit/styles.css` | Optional theme using logical properties |

## Styling

Components render unstyled `div`s with stable class names (`bok-menu`, `bok-menu-item`,
`bok-popover`, `bok-menu-separator`, `bok-menu-label`) and data attributes: `data-state`,
`data-placement`, `data-physical-placement`, `data-depth` and `data-disabled`. Pass `className`
to replace the default class. To use the bundled theme, import the stylesheet and override its
custom properties:

```css
:root {
  --bok-bg: #fff;
  --bok-fg: #111;
  --bok-highlight-bg: #0a7cff;
  --bok-radius: 8px;
}
```

Write your own styles with logical properties (`padding-inline`, `margin-inline-start`,
`text-align: start`) and they will work in both directions with no `[dir=rtl]` overrides.

## Demo and local development

```bash
git clone https://github.com/afshinhaghighat/bidi-overlay-kit.git
cd bidi-overlay-kit
npm install
npm run dev            # demo at http://localhost:5173/bidi-overlay-kit/
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Demo site with hot reload (imports the library from `src/`) |
| `npm test` | Unit and interaction tests (Vitest + Testing Library, 65 tests) |
| `npm run typecheck` | `tsc --noEmit` over library, tests and demo |
| `npm run build` | Library build to `dist/` (ESM, CJS, `.d.ts`, `styles.css`) |
| `npm run demo:build` | Static demo build to `demo/dist/` (deployed to GitHub Pages) |
| `npm run test:acceptance` | Browser geometry checks against `demo/dist` (Playwright + Chromium) |
| `npm run smoke` | Pack the library and install it into a clean consumer project |

The demo has four fixture groups:

- a **playground** where you pick direction, language, edge position and placement;
- a **mixed-direction page** with a Persian toolbar in an English article, and an English toolbar inside a Persian paragraph;
- **scroll containers** with Persian, English and mixed fixtures;
- **popovers** and the **hook**.

A bare [acceptance fixtures page](https://afshinhaghighat.github.io/bidi-overlay-kit/fixtures.html)
is what the browser suite drives.

## Reproducing the acceptance checks

From a clean checkout:

```bash
npm ci
npm run typecheck && npm test         # 65 unit/interaction tests
npm run demo:build
npx playwright install chromium       # first time only
npm run test:acceptance               # 30 checks at 1280×800 and 375×740
npm run build && npm run smoke        # install into a clean consumer
```

Expected output of `npm run test:acceptance` (desktop part shown, the phone run follows):

```
— desktop 1280×800
✔ A1 [desktop] RTL menu inherits dir="rtl" from its trigger  (dir=rtl)
✔ A1 [desktop] RTL menu aligns to its logical start (right edges match)  (menu.right=1272.0 trigger.right=1280.0)
✔ A1 [desktop] menu stays inside the viewport at the start edge  (left=1080.0 right=1272.0 vw=1280)
✔ A1 [desktop] menu stays inside the viewport at the end edge  (left=8.0 right=200.0)
✔ A2 [desktop] LTR: left edges aligned  (menu.left=611.0 trigger.left=610.7)
✔ A2 [desktop] RTL: right edges aligned (mirrored)  (menu.right=677.0 trigger.right=677.1)
✔ A2 [desktop] RTL: ArrowRight does not open the submenu
✔ A2 [desktop] RTL: focus moved into the submenu  (focus in toggle-submenu)
✔ A2 [desktop] RTL: items stay selectable (Enter selects and closes)
✔ A3 [desktop] scrolling the container recomputes placement  (trigger moved 40.0px, menu moved 40.0px)
✔ A3 [desktop] Tab closes the menu and focuses the next control after the trigger  (focus=after-scroller)
✔ A3 [desktop] resizing the window recomputes placement  (menu.right=1072.0 trigger.right=1080.0)
…
30/30 acceptance checks passed
```

The trigger in the first fixture sits flush against the window edge, so the menu's right edge is
1272 rather than 1280. It keeps the 8 px viewport padding.

| Acceptance criterion | Covered by |
| --- | --- |
| An RTL menu aligns to its logical start and stays inside the viewport near either edge | `A1` checks in `scripts/acceptance.mjs`, `test/menu.test.tsx` → "copies the trigger direction…" |
| Changing a trigger from LTR to RTL mirrors alignment without losing access to its items | `A2` checks, `test/menu.test.tsx` → "keeps items reachable after the trigger flips…" |
| Scroll/resize recompute, Tab exits per the documented model | `A3` checks, `test/menu.test.tsx` → "Tab closes the whole tree…" |
| Quickstart works from a clean install | `scripts/smoke.mjs` (ESM, CJS, SSR, TypeScript consumer) |

To check by hand, open the demo, switch the playground to **RTL** with **Inline end**, open the menu,
and watch the readout while you resize the window.

## Known limitations

- **Horizontal writing modes only.** `block-*` always maps to top/bottom. Vertical writing modes
  (`writing-mode: vertical-rl`) are not mapped yet.
- **Direction is read, not guessed.** If the trigger's computed direction is wrong, for example
  RTL text with no `dir` attribute, the overlay will be wrong too. Use `dir="auto"` or pass
  `dir="rtl"` to force it.
- **Stylesheet-only direction changes** (a class that sets `direction: rtl`) are picked up when a
  `class`/`style`/`dir` attribute changes in the tree or when the overlay reopens, but not when a
  stylesheet is swapped.
- **No pointer "safe triangle".** Moving the pointer diagonally from a submenu trigger to its submenu
  across sibling items can close it. Keyboard and straight paths work fine.
- **Menus only, no menubar.** `menubar`, `menuitemcheckbox` and `menuitemradio` helpers are not
  included yet. You can pass `role` to `MenuItem` and manage `aria-checked` yourself.
- **Non-modal popover.** It does not trap focus or make the page inert. Use a dialog library for
  modal flows.

## Browser support

Evergreen browsers (Chrome/Edge 105+, Firefox 110+, Safari 16.4+). The optional stylesheet uses
`:dir()` to point the submenu chevron towards the inline end (left in RTL), with a `[dir]` fallback
for browsers that lack it. Everything else works without the stylesheet.

## Contributing

Issues and PRs are welcome. Run `npm test`, `npm run typecheck` and `npm run test:acceptance` before
opening a PR, and add an entry to [CHANGELOG.md](./CHANGELOG.md).

## Credits

Persian text in the demo is set in [Lahzeh](https://fontiran.com) by Hossein Heidari, a
variable Persian-Latin typeface used under license and self-hosted in `demo/public/fonts/lahzeh/`.
The font is only part of the demo site, not the npm package.

## Changelog and versions

Every merged change is logged in [CHANGELOG.md](CHANGELOG.md), and each version is tagged with a [GitHub release](https://github.com/afshinhaghighat/bidi-overlay-kit/releases). Fixes are patch releases and new features are minor releases; while the version is 0.x, a breaking change is a minor release marked **Breaking:** in the changelog. Each pull request adds a changeset (`npx changeset`); see [RELEASING.md](RELEASING.md).

## License

[MIT](./LICENSE) © [Afshin Haghighatnia](https://afshin.dev)
