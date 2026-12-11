# Changelog

All notable changes to this project are recorded here, one entry per release. Versions follow [Semantic Versioning](https://semver.org): fixes are patch releases and new features are minor releases. While the version is 0.x, breaking changes bump the minor version and are marked **Breaking:**. How releases are made is described in [RELEASING.md](RELEASING.md).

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
