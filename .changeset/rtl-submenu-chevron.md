---
"bidi-overlay-kit": patch
---

Fix: the submenu chevron in `styles.css` now points left in right-to-left menus. It is drawn from the Lucide chevron icons instead of a `›` glyph, which the bidi algorithm mirrored the wrong way.
