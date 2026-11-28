---
"@open-document/core": patch
---

The viewer works inside an editor webview (VS Code and the editors built on it), whose frame may not print, copy through `navigator.clipboard` or go fullscreen. Download → PDF no longer hangs at 99% there: the dev server renders the PDF headless, as `open-doc export` does, and the browser saves it. Copy buttons fall back to the older selection copy and, failing that, show the text to copy by hand. The fullscreen button is hidden where fullscreen is not allowed.
