---
"@open-document/core": patch
---

When an editor's frame cannot make a PDF (printing is blocked and the dev server has no headless browser), and the host app offers the open-x host protocol's new `openInBrowser`, the message comes with an Open in browser button: the document opens in the person's own browser, where Download → PDF prints as usual.
