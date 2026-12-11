---
"bidi-overlay-kit": patch
---

Fix: menus and popovers no longer slide down from over the trigger when they open below it. Overlays are now positioned with `left`/`top` instead of a transform, and the bundled entry animation slides in towards the trigger from the final (flipped) side.
