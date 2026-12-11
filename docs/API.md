# API reference

- [Logical placements](#logical-placements)
- [`<Menu>` family](#menu)
- [`<Popover>` family](#popover)
- [`useBidiFloating`](#usebidifloating)
- [Core helpers (`bidi-overlay-kit/core`)](#core-helpers)
- [Portals and direction inheritance](#portals-and-direction-inheritance)
- [Styling hooks](#styling-hooks)
- [SSR](#ssr)

---

## Logical placements

```ts
type LogicalSide = 'block-start' | 'block-end' | 'inline-start' | 'inline-end';
type LogicalPlacement = LogicalSide | `${LogicalSide}-${'start' | 'end'}`;
```

The **side** says which edge of the trigger the overlay attaches to. The optional **alignment**
says which edge of the trigger it lines up with along the other axis.

- For `block-*` sides the alignment axis is the **inline** axis, so it **mirrors** with direction.
- For `inline-*` sides the alignment axis is the **block** axis (top/bottom), so it does **not** mirror.

### Supported alignment examples

![All 12 logical placements around one RTL trigger](./images/placement-compass-v2.png)

| Logical | LTR | RTL | Picture (T = trigger, ▭ = overlay) |
| --- | --- | --- | --- |
| `block-end-start` *(menu default)* | `bottom-start` | `bottom-end` | LTR: `T` over `▭` with left edges flush · RTL: right edges flush |
| `block-end-end` | `bottom-end` | `bottom-start` | LTR: right edges flush · RTL: left edges flush |
| `block-end` | `bottom` | `bottom` | centred under the trigger |
| `block-start-start` | `top-start` | `top-end` | above, start edges flush |
| `block-start-end` | `top-end` | `top-start` | above, end edges flush |
| `block-start` | `top` | `top` | centred above |
| `inline-end-start` *(submenu default)* | `right-start` | `left-start` | beside the trigger towards reading direction, tops flush |
| `inline-end-end` | `right-end` | `left-end` | beside, bottoms flush |
| `inline-end` | `right` | `left` | beside, vertically centred |
| `inline-start-start` | `left-start` | `right-start` | beside, against reading direction, tops flush |
| `inline-start-end` | `left-end` | `right-end` | beside, bottoms flush |
| `inline-start` | `left` | `right` | beside, vertically centred |

When there is not enough room, the overlay **flips** to the opposite side (`block-end` → `block-start`,
`inline-end` → `inline-start`). If neither side fits, it falls back to the perpendicular axis, then
**shifts** along the cross axis to stay `padding` px inside the viewport. The placement actually
used is reported in logical form as `data-placement`.

---

## Menu

```tsx
<Menu placement? dir? open? defaultOpen? onOpenChange? portal? loop? offset? flip? shift? padding? fitViewport? strategy? middleware?>
  <MenuTrigger>…</MenuTrigger>
  <MenuList>
    <MenuItem onSelect? disabled? textValue?>…</MenuItem>
    <MenuSeparator />
    <MenuGroup label="…">…</MenuGroup>
    <Menu>               {/* nested → submenu */}
      <MenuTrigger>…</MenuTrigger>
      <MenuList>…</MenuList>
    </Menu>
  </MenuList>
</Menu>
```

### `<Menu>` props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `placement` | `LogicalPlacement` | `'block-end-start'` (root), `'inline-end-start'` (submenu) | Preferred placement. Mirrored per trigger direction. |
| `dir` | `'ltr' \| 'rtl'` | *derived from trigger* | Force a direction. Rarely needed. |
| `open` | `boolean` | — | Controlled open state. **Root menus only.** Submenu state is managed by the parent. |
| `defaultOpen` | `boolean` | `false` | Uncontrolled initial state. |
| `onOpenChange` | `(open: boolean) => void` | — | Called on every open/close request. |
| `portal` | `boolean \| HTMLElement \| () => HTMLElement \| null` | `true` | `true` = `document.body`, `false` = render in place, or a container. |
| `loop` | `boolean` | `true` | Wrap arrow-key focus from last to first and back. |
| `offset` | `number` | `4` (root), `2` (submenu) | Gap between trigger and list, in px. |
| `flip` | `boolean` | `true` | Flip to the opposite side when space runs out. |
| `shift` | `boolean` | `true` | Shift along the cross axis to stay in view. |
| `padding` | `number` | `8` | Minimum distance from the viewport edge. |
| `fitViewport` | `boolean` | `true` | Cap `max-height` to the available space and set `--bok-available-*`. |
| `strategy` | `'absolute' \| 'fixed'` | `'absolute'` | Use `'fixed'` inside fixed headers or when `portal={false}` in a transformed parent. |
| `middleware` | `Middleware[]` | — | Extra Floating UI middleware, appended after the built-ins (e.g. `arrow`). |

### `<MenuTrigger>`

- At the root it renders a `<button type="button">` with `aria-haspopup="menu"`,
  `aria-expanded`, `aria-controls` and `data-state`.
- Inside a `<MenuList>` (a submenu) it renders a `<div role="menuitem" aria-haspopup="menu">`.
  It opens on click, <kbd>Enter</kbd>, <kbd>Space</kbd>, the inline-end arrow, or after 120 ms of hover.
- Accepts all button/div HTML props. Your own `onClick`/`onKeyDown` run first, and calling
  `event.preventDefault()` cancels the built-in behaviour.

### `<MenuList>`

`<div role="menu" aria-orientation="vertical">`, positioned and portaled. Renders nothing while closed. Sets:

| Attribute | Example | Meaning |
| --- | --- | --- |
| `dir` | `rtl` | Copied from the trigger |
| `data-placement` | `block-start-start` | Final logical placement (after flip) |
| `data-physical-placement` | `top-end` | Final physical placement |
| `data-depth` | `0`, `1`, … | Nesting level |
| `data-state` | `open` | For animations |
| `aria-labelledby` | trigger id | Unless you pass `aria-label` |

### `<MenuItem>`

| Prop | Type | Notes |
| --- | --- | --- |
| `onSelect` | `(event) => void` | Click, <kbd>Enter</kbd> or <kbd>Space</kbd>. The tree closes and focus returns to the root trigger, unless you call `event.preventDefault()`. |
| `disabled` | `boolean` | Sets `aria-disabled` and `data-disabled`. Skipped by arrow keys and type-ahead. |
| `textValue` | `string` | Type-ahead text when the children are not plain text. |

### `<MenuSeparator>` / `<MenuGroup label>`

`role="separator"` and `role="group"` (labelled by `label`) respectively.

### Menu interaction model

See the [keyboard table in the README](../README.md#keyboard-and-interaction-model). In short:

- Arrows move vertically. The **inline-end** arrow opens a submenu and the **inline-start** arrow
  closes it. In RTL that is <kbd>←</kbd> to open and <kbd>→</kbd> to close.
- <kbd>Esc</kbd> closes one level.
- <kbd>Tab</kbd> closes the whole tree and moves focus as if the menu were not there: to the next
  or previous tabbable element relative to the **root trigger**, not relative to the portaled list
  at the end of `<body>`.
- Only one submenu per level is open at a time. Hovering or focusing a sibling item closes it.

---

## Popover

```tsx
<Popover placement? dir? open? defaultOpen? onOpenChange? portal? …positioning props>
  <PopoverTrigger>…</PopoverTrigger>
  <PopoverContent aria-label? autoFocus?>…</PopoverContent>
</Popover>
```

`Popover` takes the same positioning props as `Menu` (`placement`, `offset`, `flip`, `shift`,
`padding`, `fitViewport`, `strategy`, `middleware`, `portal`, `dir`), plus controlled and
uncontrolled `open` state.

- `PopoverTrigger` renders a `<button aria-haspopup="dialog" aria-expanded aria-controls>` that toggles on click.
- `PopoverContent` renders a `<div role="dialog">` with the same `dir` and `data-*` attributes as
  `MenuList`. `autoFocus` (default `true`) focuses the first tabbable element on open.

Interaction model:

| Action | Result |
| --- | --- |
| Click trigger | Toggle |
| <kbd>Esc</kbd> inside | Close, focus trigger |
| <kbd>Tab</kbd> from the last tabbable element | Close, focus the element after the trigger |
| <kbd>Shift</kbd>+<kbd>Tab</kbd> from the first tabbable element | Close, focus trigger |
| Pointer-down outside trigger and content | Close, focus stays where the pointer put it |

---

## useBidiFloating

```ts
function useBidiFloating(options?: UseBidiFloatingOptions): UseBidiFloatingReturn;
```

### Options

| Option | Type | Default |
| --- | --- | --- |
| `placement` | `LogicalPlacement` | `'block-end-start'` |
| `open` | `boolean` | `true` |
| `dir` | `'ltr' \| 'rtl'` | derived from the reference element |
| `offset` | `number` | `4` |
| `flip` | `boolean` | `true` |
| `shift` | `boolean` | `true` |
| `padding` | `number` | `8` |
| `fitViewport` | `boolean` | `true` |
| `strategy` | `'absolute' \| 'fixed'` | `'absolute'` |
| `middleware` | `Middleware[]` | — |

### Return value

| Field | Type | Notes |
| --- | --- | --- |
| `setReference` | `(node) => void` | Callback ref for the trigger. Virtual elements work too, but then pass `dir`. |
| `setFloating` | `(node) => void` | Callback ref for the overlay |
| `floatingStyles` | `CSSProperties` | Spread onto the overlay (`position`, `left`, `top`; no `transform`, so your own `transform`/`scale` animations are free) |
| `dir` | `'ltr' \| 'rtl'` | Put it on the overlay as `dir={f.dir}` |
| `placement` | `LogicalPlacement` | Final placement after flip, in logical terms |
| `physicalPlacement` | `PhysicalPlacement` | Final Floating UI placement |
| `transformOrigin` | `string` | Points at the trigger, handy for scale animations |
| `isPositioned` | `boolean` | `false` until the first computation of an open cycle |
| `update` | `() => void` | Force a recompute |
| `reference`, `floating` | elements | Current nodes |

---

## Core helpers

Import them from `bidi-overlay-kit` or, without any React code, from `bidi-overlay-kit/core`.

| Function | Signature | Example |
| --- | --- | --- |
| `toPhysicalPlacement` | `(p: LogicalPlacement, dir) => PhysicalPlacement` | `('block-end-start', 'rtl') → 'bottom-end'` |
| `toLogicalPlacement` | `(p: PhysicalPlacement, dir) => LogicalPlacement` | `('left-start', 'rtl') → 'inline-end-start'` |
| `toPhysicalSide` | `(side: LogicalSide, dir) => PhysicalSide` | `('inline-end', 'rtl') → 'left'` |
| `parseLogicalPlacement` | `(p) => { side, alignment }` | `('inline-end-start') → { side: 'inline-end', alignment: 'start' }` |
| `isLogicalPlacement` | `(v: unknown) => v is LogicalPlacement` | type guard |
| `oppositeLogicalSide` | `(side) => LogicalSide` | `'block-end' → 'block-start'` |
| `transformOrigin` | `(p: PhysicalPlacement) => string` | `'bottom-end' → 'right top'` |
| `getDirection` | `(el) => 'ltr' \| 'rtl'` | computed direction of an element |
| `observeDirection` | `(el, cb) => unsubscribe` | calls `cb` when the computed direction changes |
| `inlineEndKey` / `inlineStartKey` | `(dir) => 'ArrowRight' \| 'ArrowLeft'` | `inlineEndKey('rtl') → 'ArrowLeft'` |
| `getTabbables` / `focusAdjacentTabbable` | focus utilities used by the Tab model | |
| `LOGICAL_PLACEMENTS` | `readonly LogicalPlacement[]` | all 12 |

---

## Portals and direction inheritance

- **Default:** lists and popovers render into `document.body`. That avoids clipping by
  `overflow: hidden` ancestors and z-index fights inside stacking contexts.
- **Direction does not inherit through a portal**, because the browser resolves `direction` from
  DOM ancestors and the portaled node's ancestor is `<body>`. The kit therefore sets `dir` on every
  overlay, taken from its trigger. Content inside the overlay, such as Persian digits, punctuation
  and mixed Latin words, lays out in the trigger's direction.
- **`lang` is not copied.** If your fonts or hyphenation depend on `:lang()`, pass `lang` to
  `MenuList` / `PopoverContent` yourself (`<MenuList lang="fa">`).
- **Nested submenus** derive their direction from their own trigger, which sits inside the parent
  list and so has the parent's `dir`. A tree is consistent by construction. You can still force
  any level with `dir`.
- **`portal={false}`** renders in place. Direction then inherits normally (the kit still sets
  `dir`), but the list can be clipped by scroll containers. Combine it with `strategy="fixed"` if
  needed.
- **Custom container:** `portal={() => document.getElementById('overlays')}`. Use this for shadow
  roots or for apps that keep a dedicated overlay layer.
- **React events bubble through portals** along the React tree. The kit ignores keyboard events
  that come from a nested list, so each level handles only its own keys.

---

## Styling hooks

| Selector | Element |
| --- | --- |
| `.bok-menu` | `MenuList` (default class) |
| `.bok-menu-item` | `MenuItem` and submenu `MenuTrigger` |
| `.bok-menu-separator`, `.bok-menu-group`, `.bok-menu-label` | Structure |
| `.bok-popover` | `PopoverContent` |
| `[data-state="open"]` | Open trigger, list, or submenu trigger |
| `[data-placement^="block-start"]` | Overlays that ended up above, e.g. to flip an arrow |
| `[data-disabled]` / `[aria-disabled="true"]` | Disabled items |
| `--bok-available-height` / `--bok-available-width` | Space left in the viewport, set on the overlay |

Theme variables in `styles.css`: `--bok-bg`, `--bok-fg`, `--bok-muted`, `--bok-border`,
`--bok-highlight-bg`, `--bok-highlight-fg`, `--bok-radius`, `--bok-shadow`, `--bok-font`, `--bok-z`.

---

## SSR

Everything renders on the server: triggers render, and closed overlays render nothing. Direction
detection runs in a layout effect after hydration. Overlays only open after interaction, so there
is no hydration mismatch. The smoke test renders a menu with `react-dom/server` on every release.
