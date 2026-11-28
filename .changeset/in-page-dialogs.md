---
"@open-document/core": patch
---

Rename and delete now ask in the page instead of through the browser's own confirm and prompt boxes, which a frame without `allow-modals` (VS Code's webviews, editor panels) never shows: there, deleting or renaming a document or an asset did nothing.
