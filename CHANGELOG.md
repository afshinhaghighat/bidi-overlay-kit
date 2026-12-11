# Changelog

All notable changes to this project are recorded here, one entry per release. Versions follow [Semantic Versioning](https://semver.org): fixes are patch releases and new features are minor releases. While the version is 0.x, breaking changes bump the minor version and are marked **Breaking:**. How releases are made is described in [RELEASING.md](RELEASING.md).

## [0.1.1](https://github.com/afshinhaghighat/bidi-overlay-kit/releases/tag/v0.1.1) - 2026-12-11

### Fixes and improvements

- Demo: every right-to-left sample is now Persian; the Hebrew samples were removed. ([#6](https://github.com/afshinhaghighat/bidi-overlay-kit/pull/6))

- Demo: Persian text now uses the Lahzeh variable typeface, self-hosted and scoped to Persian characters. ([#6](https://github.com/afshinhaghighat/bidi-overlay-kit/pull/6))

- Demo: refreshed color palette (lapis and saffron) and typography (Open Sans). ([#6](https://github.com/afshinhaghighat/bidi-overlay-kit/pull/6))

- Fix: menus and popovers no longer slide down from over the trigger when they open below it. Overlays are now positioned with `left`/`top` instead of a transform, and the bundled entry animation slides in towards the trigger from the final (flipped) side. ([#7](https://github.com/afshinhaghighat/bidi-overlay-kit/pull/7))

- Fix: the submenu chevron in `styles.css` now points left in right-to-left menus. It is drawn from the Lucide chevron icons instead of a `›` glyph, which the bidi algorithm mirrored the wrong way. ([#7](https://github.com/afshinhaghighat/bidi-overlay-kit/pull/7))

## [0.1.0](https://github.com/afshinhaghighat/bidi-overlay-kit/releases/tag/v0.1.0) - 2026-12-03

### Added

- `useBidiFloating` hook: logical placements (`block-end-start`, `inline-end`, …)
  resolved to physical coordinates at render time from the trigger's computed
  direction, with flip, shift, viewport fitting and auto-update on scroll/resize.
- `Menu`, `MenuTrigger`, `MenuList`, `MenuItem`, `MenuSeparator`, `MenuGroup`:
  WAI-ARIA menu button with nested submenus, mirrored arrow keys in RTL,
  type-ahead, Escape-per-level and a documented Tab exit model.
- `Popover`, `PopoverTrigger`, `PopoverContent`: non-modal dialog using the same
  placement model.
- Framework-agnostic core (`bidi-overlay-kit/core`): `toPhysicalPlacement`,
  `toLogicalPlacement`, `getDirection`, `observeDirection`, key helpers.
- Optional stylesheet `bidi-overlay-kit/styles.css` built with CSS logical properties.
- Demo site with Persian, Hebrew, English and mixed-direction fixtures, plus a
  browser acceptance suite and a clean-consumer install smoke test.
