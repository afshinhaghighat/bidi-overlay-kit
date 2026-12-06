# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Demo: refreshed color palette (lapis and saffron) and typography (Open Sans).
- Demo: Persian text now uses the Lahzeh variable typeface, self-hosted and scoped to Persian characters.
- Demo: icons now come from Lucide.
- Submenu indicator is now a Lucide chevron drawn with a CSS mask (follows the item's text color and mirrors in RTL), replacing the `›`/`‹` glyphs.
- Demo: every right-to-left sample is now Persian; the Hebrew samples were removed.

## [0.1.0] - 2026-12-03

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

[0.1.0]: https://github.com/afshinhaghighat/bidi-overlay-kit/releases/tag/v0.1.0
