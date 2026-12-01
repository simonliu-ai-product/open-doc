# @open-document/mcp

## 0.11.2

### Patch Changes

- Updated dependencies [[`47083f4`](https://github.com/simonliu-ai-product/open-doc/commit/47083f46413259f471c8053a9e4bc2b6dac080ad)]:
  - @open-document/core@0.18.0

## 0.11.1

### Patch Changes

- [#106](https://github.com/simonliu-ai-product/open-doc/pull/106) [`0aba872`](https://github.com/simonliu-ai-product/open-doc/commit/0aba872e0e150eb9dd1082482051755f2b355381) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - Update the MCP SDK: `@modelcontextprotocol/server` 2.4 and `@modelcontextprotocol/node` 2.1.2.
- Updated dependencies [[`1fb5896`](https://github.com/simonliu-ai-product/open-doc/commit/1fb58966409843965021403feea3875ea00c722a), [`1fb5896`](https://github.com/simonliu-ai-product/open-doc/commit/1fb58966409843965021403feea3875ea00c722a)]:
  - @open-document/core@0.17.1

## 0.11.0

### Minor Changes

- [#102](https://github.com/simonliu-ai-product/open-doc/pull/102) [`bcff0ed`](https://github.com/simonliu-ai-product/open-doc/commit/bcff0edce7cb4c3c2cc93eb1ea9603ea012c4ddd) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - Help for the chores nobody wants to do by hand. `open-doc check --max-pages N` (and `check_layout` with `maxPages`) fails a document that runs over a page limit and says how many pages must go and how many each top-level section takes. Translations are tracked: a document with `meta.translationOf` names its source, `meta.translatedAt` the source commit it matches, and `open-doc translations` (MCP `translation_status`, `mark_translated`) lists the ones that fell behind with the source's commits, changed files and diff. New skills walk an agent through each job: `fit-pages`, `refresh-report` (new period's data, with a list of every number that changed), `proofread`, `sync-translation` and `import-document` (Word, PDF or Markdown in).

- [#102](https://github.com/simonliu-ai-product/open-doc/pull/102) [`bcff0ed`](https://github.com/simonliu-ai-product/open-doc/commit/bcff0edce7cb4c3c2cc93eb1ea9603ea012c4ddd) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - Import Word documents. `open-doc import form.docx` turns a `.docx` into an ordinary open-doc document that looks like the Word page: the paper size and margins, centred and right-aligned lines, indents and hanging indents, paragraph spacing and line height, fonts (Ming and Kai faces print in a serif, Hei and Arial-like faces in a sans), sizes, bold, italic, underline and colours all come across. Tables keep their column widths, merged cells, borders and grey shading; underlined blanks such as `姓名：____` stay blanks to write on; Word's page and section breaks start a new page, and a label just above a table stays with it. There is no added cover — the first page is the first page Word printed. Paragraphs in Word's heading styles are still real headings, so the outline, the inspector and the design panel work as on any document, and a long table without merged rows breaks across pages by rows.
  
  Add `--plain` (MCP `plain: true`) to import only the structure in the house style instead, like Markdown import: headings, lists, tables and links, with a cover from Word's Title and Subtitle.
  
  Either way, embedded pictures are copied into the document's `assets/`, the language is detected as for Markdown, and what a document cannot hold is reported instead of silently lost: footnotes print at the foot of their page and endnotes after the text, tracked changes are accepted, and comments, charts and EMF/WMF pictures are listed as warnings in the command's output.
  
  AI agents get the same through the new `import_docx` MCP tool. Documents can also use `useTableSlice` from `@open-document/core` to print only a split table's rows on each page.
  
  Markdown import also names a document after its file when the title has no Latin letters to make an id from (a Chinese title used to give `document`), and text that looks like an HTML entity (`&copy;`) now stays as written.
  
  Word files from any producer come in: Strict OOXML, LibreOffice, Google Docs, WPS and older Word files, `.docm` and `.dotx` templates. Nothing is lost on the way — ruby (注音) over Chinese characters, content controls and checkboxes, fields, symbol-font boxes (☐ ☑), drop caps, internal links, right-to-left text, multi-column sections, table-style header rows and banding, grouped and old-style text boxes placed where Word put them, and line spacing that follows the font as Word's does (標楷體 and 新細明體 on a line grid). Headers and footers print in the margin band of every page with live page numbers (`Page 3 of 9`), including a different first page, and a header taller than its margin pushes the text down as Word does. A picture or chart that cannot come across keeps a labelled frame of its size, hidden text is reported, a long table or row breaks across pages, and a password-protected file or an old `.doc` is refused with a message saying what to do.
  
  Imported forms are ready for an agent to fill in: underlined blanks — and the spaces a form leaves for a date (`　　年　　月`) — are marked `data-od-blank`, named for their label (`data-od-field="填表日期.月"`) and widen to fit what is typed into them, and ☐ boxes become the new `<Checkbox>` component — drawn, so `<Checkbox checked />` keeps its size in any font. The new `fill-form` skill walks an agent through filling a form in place and checking it still prints the same.
  
  Fonts a Word file embeds are unscrambled into the document's assets and registered under their own names, so its text sets in Word's type on any machine.

- [#102](https://github.com/simonliu-ai-product/open-doc/pull/102) [`bcff0ed`](https://github.com/simonliu-ai-product/open-doc/commit/bcff0edce7cb4c3c2cc93eb1ea9603ea012c4ddd) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - New `open-doc proofread [ids…] [--json]` and MCP tool `proofread_document`: read the text a document prints and report the slips a copy editor would mark — full-width letters and digits (`Ａ１`), punctuation of the wrong width for the language (`中文,中文` in Chinese or Japanese, `word，word` elsewhere), Simplified characters in a Traditional Chinese document or the reverse, doubled words (`the the`, `的的`), and one term capitalised two ways (`GitHub` / `Github`). Each finding carries the page, a snippet and the source `line:column`. Code, URLs, email addresses and emoticons are left alone. It is advice: every finding is a warning and the command always exits 0.

### Patch Changes

- Updated dependencies [[`bcff0ed`](https://github.com/simonliu-ai-product/open-doc/commit/bcff0edce7cb4c3c2cc93eb1ea9603ea012c4ddd), [`bcff0ed`](https://github.com/simonliu-ai-product/open-doc/commit/bcff0edce7cb4c3c2cc93eb1ea9603ea012c4ddd), [`bcff0ed`](https://github.com/simonliu-ai-product/open-doc/commit/bcff0edce7cb4c3c2cc93eb1ea9603ea012c4ddd), [`bcff0ed`](https://github.com/simonliu-ai-product/open-doc/commit/bcff0edce7cb4c3c2cc93eb1ea9603ea012c4ddd), [`6c4f70d`](https://github.com/simonliu-ai-product/open-doc/commit/6c4f70d7a5221a2d819584f20f2f492c8f0692ae)]:
  - @open-document/core@0.17.0

## 0.10.0

### Minor Changes

- [#97](https://github.com/simonliu-ai-product/open-doc/pull/97) [`ece70c6`](https://github.com/simonliu-ai-product/open-doc/commit/ece70c6e1d189c6e9f222f1096e7e96f6c5a47f0) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - Work on part of a long document without reading it whole: `outline_document` (line count, top-level blocks with their line ranges, h1–h3 with their lines), `read_document` with `fromLine`/`toLine`, `search_document` (every line containing some text) and `edit_document` (exact find-and-replace, within `fromLine`/`toLine` when the same text appears elsewhere, `all` for every occurrence; text copied with its JSON escapes still matches). Whatever an agent reads is sent again on each later model call, so this cuts its token use on long documents. `read_document` without a range still returns the whole file.

### Patch Changes

- Updated dependencies [[`ece70c6`](https://github.com/simonliu-ai-product/open-doc/commit/ece70c6e1d189c6e9f222f1096e7e96f6c5a47f0), [`ece70c6`](https://github.com/simonliu-ai-product/open-doc/commit/ece70c6e1d189c6e9f222f1096e7e96f6c5a47f0), [`ece70c6`](https://github.com/simonliu-ai-product/open-doc/commit/ece70c6e1d189c6e9f222f1096e7e96f6c5a47f0), [`ece70c6`](https://github.com/simonliu-ai-product/open-doc/commit/ece70c6e1d189c6e9f222f1096e7e96f6c5a47f0)]:
  - @open-document/core@0.16.0

## 0.9.0

### Minor Changes

- [#94](https://github.com/simonliu-ai-product/open-doc/pull/94) [`c2fb00d`](https://github.com/simonliu-ai-product/open-doc/commit/c2fb00db3f976e7c545027dbf180542567bee81f) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - Add an `open-doc-mcp` bin that serves the same tools over stdio, for clients that launch their own MCP servers — the open-doc plugin in `plugins/open-doc` among them, which installs into Antigravity (`agy plugin install https://github.com/simonliu-ai-product/open-doc`) and Claude Code (`/plugin install open-doc --marketplace simonliu-ai-product/open-doc`). It works on the workspace given by `--cwd`, else the client's roots, else the launch directory or one of its parents, and every tool refuses until it finds one. The `doc-authoring` skill moves its runtime feature list and its diagram guide into `references/runtime.md` and `references/diagrams.md`, so the skill body fits what Antigravity loads.

### Patch Changes

- Updated dependencies [[`c2fb00d`](https://github.com/simonliu-ai-product/open-doc/commit/c2fb00db3f976e7c545027dbf180542567bee81f)]:
  - @open-document/core@0.15.1

## 0.8.3

### Patch Changes

- Updated dependencies [[`764d411`](https://github.com/simonliu-ai-product/open-doc/commit/764d411c950106fc3b4fd6e59b98af58a84cb20f)]:
  - @open-document/core@0.15.0

## 0.8.2

### Patch Changes

- Updated dependencies [[`a7e5c5a`](https://github.com/simonliu-ai-product/open-doc/commit/a7e5c5aebd7ed817651105e11144b6b1866c91dc), [`5a12c25`](https://github.com/simonliu-ai-product/open-doc/commit/5a12c25e15a5c1724d8228802b91a571631f7193)]:
  - @open-document/core@0.14.0

## 0.8.1

### Patch Changes

- [#76](https://github.com/simonliu-ai-product/open-doc/pull/76) [`bb9b64f`](https://github.com/simonliu-ai-product/open-doc/commit/bb9b64f65938e60af5441498dda99f3e626c00e7) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - Add per-file async write queue (`withFileLock`) and SHA-256 optimistic concurrency control (`hashSource` / `expectedHash`) across document, text, comment, design, and folder operations to prevent concurrent write clobbering on local and GCS FUSE storage.
- Updated dependencies [[`bb9b64f`](https://github.com/simonliu-ai-product/open-doc/commit/bb9b64f65938e60af5441498dda99f3e626c00e7)]:
  - @open-document/core@0.13.1

## 0.8.0

### Minor Changes

- [#74](https://github.com/simonliu-ai-product/open-doc/pull/74) [`f1fea7b`](https://github.com/simonliu-ai-product/open-doc/commit/f1fea7bf9ad94958f72e91d0b26d80f1c97406c1) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - Add v2 document layout, charts, diagrams, rich primitives, layout diagnostics, and Google Cloud Run + GCS deployment (`open-doc deploy gcp`):
  
  - **Layout & Pagination Engine**: Multi-column `flow(children, { columns, columnGap })` with full-width column-spanning headings (`data-od-column-span="all"`), and automatic row-level multi-page splitting for `<DataTable splittable />` with repeated `<thead>` and continuation captions.
  - **Charts & Diagrams**: Mermaid `subgraph ... end` clusters and `sequenceDiagram` support (`participant`, message arrows, `Note`); `<Chart type="area" | "horizontal-bar" />`; inline `<Sparkline />`; and `<DataTable>` `summaryRow` (`'sum' | 'avg'` or per-column record), `dataBar`, `'currency'`, and `'delta'` formatters.
  - **Rich Document Primitives**: `<Cite>` and `<Bibliography>` for automatic academic/report citation numbering, `<CodeBlock>` with zero-dependency syntax highlighting (`lineNumbers`, `highlightLines`, figure captioning), `<Callout>`, and `meta.watermark` across viewer and exports.
  - **Layout Diagnostics**: Detect duplicate element IDs (`duplicate-id`) and skipped heading levels (`heading-skip`) in `open-doc check` and MCP `check_layout`.
  - **Cloud Deployment (`open-doc deploy gcp`)**: Deploy and manage live open-doc workspaces on Google Cloud Run backed by Google Cloud Storage FUSE (`up`, `check`, `status`, `pull`, `push`, `stop`, `start`, `down`), with Bearer token authentication for remote MCP editing (`/mcp`) and instant WebSocket HMR.

### Patch Changes

- Updated dependencies [[`f1fea7b`](https://github.com/simonliu-ai-product/open-doc/commit/f1fea7bf9ad94958f72e91d0b26d80f1c97406c1)]:
  - @open-document/core@0.13.0

## 0.7.0

### Minor Changes

- [#69](https://github.com/simonliu-ai-product/open-doc/pull/69) [`35d4fad`](https://github.com/simonliu-ai-product/open-doc/commit/35d4fad0bb8d2310cc743bbab87e346b45c97568) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - Set Chinese, Japanese and Korean properly. A document declares its language with `meta.lang` (`'zh-Hant-TW'`, `'ja'`…), and every sheet — in the viewer, the thumbnails, the flow measurement and the PDF, HTML, PNG and Word exports — carries it, so glyphs and line-breaking follow the document rather than the reader's interface language (which used to leak into the page). The sheet's base style adds strict kinsoku and an eighth-em gap where CJK meets Latin letters or digits, and phrase-aware breaks in Japanese headings. HTML exports declare the document's language instead of always `en`, and Word files set the East Asian language. Markdown import takes `--lang` (and `lang` in front matter or over MCP), and detects Traditional or Simplified Chinese, Japanese and Korean when it is not given.

- [#70](https://github.com/simonliu-ai-product/open-doc/pull/70) [`1c4b665`](https://github.com/simonliu-ai-product/open-doc/commit/1c4b665963a79d058ff7b1f2988d8499be7117f6) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - Print one document per row of data. A document that does `export const records = rows` (an imported `.csv`) is laid out once per row: pages read the row with `useRecord()` or print a value with `<Field name="…" />`, the viewer gets a record picker (and `?record=` to open on a row), and `open-doc export <id> --each` writes one file per row, named by `meta.recordName` (`'certificate-{name}'`, `{#}` for the row number) or `--name`. MCP's `export_document` takes `each` and `name`. A `certificate` template shows the whole thing.
  
  Also fixes a flow-layout bug: a block that rendered nothing was measured as a page break glued to the next block, so a conditional block could push everything after it onto a new page.
  
  Also fixes a race in flow measurement: the offscreen render was left to React's schedule, and on a slow machine it could still be empty when it was measured, so a flow section packed as no pages. The measuring render now commits synchronously and is checked for every block before it is read. And when the viewer is sent to a document the dev server's watcher has not noticed yet, it rescans the docs folder instead of reporting it missing.

- [#68](https://github.com/simonliu-ai-product/open-doc/pull/68) [`19634aa`](https://github.com/simonliu-ai-product/open-doc/commit/19634aaa32f311319f6f5663a5993f67bd5aecfd) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - Start documents from templates. open-doc ships `report`, `proposal`, `meeting-notes`, `letter` and `blank`, and a workspace can add its own under `templates/<name>/` (an `index.tsx`, plus an optional `template.json` with a title, description, category and the placeholder title to replace).
  
  - `open-doc templates` lists every template with the name to use; `open-doc new <id> --template <name> --title "…"` creates a document from one, retitled where the title prints and dated today.
  - The document browser has a **New document** button: a gallery of the templates, each showing its name, and a title field. A document created inside a folder view is filed into that folder.
  - `npx @open-document/cli templates` lists them, and `init --template <name>` starts the workspace with that document.
  - MCP: `list_templates` and `create_from_template`.

### Patch Changes

- Updated dependencies [[`8a51291`](https://github.com/simonliu-ai-product/open-doc/commit/8a51291b525c7abda3d2646f9220d155e87461a7), [`35d4fad`](https://github.com/simonliu-ai-product/open-doc/commit/35d4fad0bb8d2310cc743bbab87e346b45c97568), [`1c4b665`](https://github.com/simonliu-ai-product/open-doc/commit/1c4b665963a79d058ff7b1f2988d8499be7117f6), [`19634aa`](https://github.com/simonliu-ai-product/open-doc/commit/19634aaa32f311319f6f5663a5993f67bd5aecfd), [`dc4cb10`](https://github.com/simonliu-ai-product/open-doc/commit/dc4cb10c1a3aaab5c0aebd33dec5e6fccd57edf1), [`6dca67e`](https://github.com/simonliu-ai-product/open-doc/commit/6dca67e853dfc5b2ee38dc43d00c608fc06ddc24), [`df270dc`](https://github.com/simonliu-ai-product/open-doc/commit/df270dcb160fcc4b54cd439dcafde67d8f6060ff)]:
  - @open-document/core@0.12.0

## 0.6.1

### Patch Changes

- Updated dependencies [[`a25f0b5`](https://github.com/simonliu-ai-product/open-doc/commit/a25f0b501796819eeb0df09f88cab556a528c07c)]:
  - @open-document/core@0.11.0

## 0.6.0

### Minor Changes

- [#57](https://github.com/simonliu-ai-product/open-doc/pull/57) [`33b5688`](https://github.com/simonliu-ai-product/open-doc/commit/33b5688136d31545cf953a5b8d9e7737392556e2) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - `open-doc diff <id> --since <rev>` shows what changed in a document since a
  git revision (default `HEAD`), page by page. MCP exposes the same thing as the
  `diff_document` tool.
  
  - **Rendering.** It renders the current version and the version at the
    revision through the same print pipeline as `export`. The old version is
    checked out temporarily inside the workspace, so both versions use the same
    installed packages.
  - **Page pairing.** Pages are paired by content, so a page inserted in the
    middle shows as one new page rather than as every later page having changed.
    Each page is reported as same, changed, added or removed, with the lines of
    text added and removed.
  - **Report.** It writes `out/<id>-diff.html`, a self-contained report: before
    and after side by side, changed regions outlined, the text changes beneath.
    You can send it to a reviewer who has neither the repository nor open-doc.
  - **Scaffolded projects** now ignore `out/` and `.open-doc-diff/`.

### Patch Changes

- Updated dependencies [[`28b56fb`](https://github.com/simonliu-ai-product/open-doc/commit/28b56fbd4120790d6b15bfada9761baa0761409b), [`b91e939`](https://github.com/simonliu-ai-product/open-doc/commit/b91e939390b9082f1fcd72abd13d8377cd7911cb), [`bb8e505`](https://github.com/simonliu-ai-product/open-doc/commit/bb8e50591d1b7d65eefc4e15d711a5a1d75391db), [`a95ec73`](https://github.com/simonliu-ai-product/open-doc/commit/a95ec7355aeefcf8916b7774436e5cf6f6ab8b9f), [`33b5688`](https://github.com/simonliu-ai-product/open-doc/commit/33b5688136d31545cf953a5b8d9e7737392556e2), [`235c055`](https://github.com/simonliu-ai-product/open-doc/commit/235c0554668a41a69487d3efb89a767b731df4a1), [`112c286`](https://github.com/simonliu-ai-product/open-doc/commit/112c286823ee9b4b2594ef82c0cb1cd0a2a8948e), [`1cf458d`](https://github.com/simonliu-ai-product/open-doc/commit/1cf458d80d13aeb090bdb5983b1f0fb7bef28fda), [`2727875`](https://github.com/simonliu-ai-product/open-doc/commit/27278756c9ad5959dc392813d9aa943957d5290d), [`112c286`](https://github.com/simonliu-ai-product/open-doc/commit/112c286823ee9b4b2594ef82c0cb1cd0a2a8948e), [`9b946d0`](https://github.com/simonliu-ai-product/open-doc/commit/9b946d071b9ceb35362a23428222a9356041b4bd), [`b2b2096`](https://github.com/simonliu-ai-product/open-doc/commit/b2b2096ff6954bb1299be46e4167bd697048a2b5)]:
  - @open-document/core@0.10.0

## 0.5.0

### Minor Changes

- [#43](https://github.com/simonliu-ai-product/open-doc/pull/43) [`c598b3b`](https://github.com/simonliu-ai-product/open-doc/commit/c598b3bc0cc76f5fc0e53b03d65ec09a3fd73b73) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - Export to Word (`.docx`), for review that runs in Word — track changes, Word
  comments, pasting a section into someone else's template.
  
  ```bash
  open-doc export my-report --format docx
  ```
  
  and **Word (DOCX)** in the viewer's Download menu, with the same page range
  prompt as the other formats. MCP's `export_document` takes `docx` too.
  
  The output is structure that Word lays out itself, not a picture of the pages —
  Word repaginates the moment anyone edits:
  
  - Page size, orientation and margins from the document; each fixed page starts
    a new Word page, and a `flow()` section's pages continue one another. A fixed
    page keeps where it placed its words — a cover's title low on the sheet, a
    closing line centred — and sits in a section without the flow's footer.
  - Headings become Word's Heading styles, so the navigation pane works; the
    cover's title becomes Title, and a heading kept out of the outline ("Contents")
    becomes TOC Heading.
  - `<TableOfContents />` becomes a TOC field Word updates when the file opens;
    `<ListOfFigures />` and `<ListOfTables />` point at bookmarked captions with
    `PAGEREF` fields, dot leaders and all.
  - Bold, italic, underline, strikethrough, colour, size, code and links are read
    from the rendered page's own styles; line breaks, lists (each ordered list
    counting on its own) and code blocks with their indentation survive. A code
    block's panel and a quote's rule come across as a shaded, bordered box, and
    code is kept out of the spelling check.
  - Tables keep their column widths, cell borders and a header row that repeats
    across pages; captions use the Caption style.
  - `<Footnote>` becomes a real Word footnote.
  - A `flow()` footer becomes the Word footer, with `PAGE` and `NUMPAGES` fields
    where the page numbers were.
  - Fonts come from the design: the first real family in each stack, and a CJK
    family anywhere in it as the East Asian font (`w:eastAsia`), so Word does not
    substitute one and change the line breaks. A font table names a stand-in of
    the same kind for each, so code stays monospaced where the web font is not
    installed.
  - Images are embedded; anything drawn rather than written — a chart made of
    boxes, a compiled diagram — is placed as a picture.
  
  Not carried over: decoration drawn with no text (a coloured band), running
  lines drawn inside fixed pages, rounded corners, and page-for-page breaks.
  
  Also fixes PNG and SVG downloads from the viewer laying a page out against no
  height: anything placed against the foot of the sheet — a footer, a cover's
  title, a centred closing page — moved up to the top.

### Patch Changes

- Updated dependencies [[`c598b3b`](https://github.com/simonliu-ai-product/open-doc/commit/c598b3bc0cc76f5fc0e53b03d65ec09a3fd73b73)]:
  - @open-document/core@0.9.0

## 0.4.1

### Patch Changes

- Updated dependencies [[`0e8f077`](https://github.com/simonliu-ai-product/open-doc/commit/0e8f077bd6a30f342d5df97eb1a1311f73a317aa)]:
  - @open-document/core@0.8.0

## 0.4.0

### Minor Changes

- [#39](https://github.com/simonliu-ai-product/open-doc/pull/39) [`1996ca7`](https://github.com/simonliu-ai-product/open-doc/commit/1996ca7bf212b58b1e736e83f6eb4a7026983ff3) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - `read_text` and `write_text` understand formatted text and component props.
  
  - `read_text` returns `segments` for a run that carries bold, italic, code,
    links or line breaks; `write_text` takes `segments` to write it back with its
    formatting. Plain text over a formatted run is refused rather than stripping
    the formatting.
  - Both take a `prop` path — `caption`, `columns.2.label` — for words a
    component prints from an attribute, as the rendered element's
    `data-od-prop` names it.

### Patch Changes

- Updated dependencies [[`1996ca7`](https://github.com/simonliu-ai-product/open-doc/commit/1996ca7bf212b58b1e736e83f6eb4a7026983ff3), [`1996ca7`](https://github.com/simonliu-ai-product/open-doc/commit/1996ca7bf212b58b1e736e83f6eb4a7026983ff3), [`1996ca7`](https://github.com/simonliu-ai-product/open-doc/commit/1996ca7bf212b58b1e736e83f6eb4a7026983ff3), [`1996ca7`](https://github.com/simonliu-ai-product/open-doc/commit/1996ca7bf212b58b1e736e83f6eb4a7026983ff3), [`1996ca7`](https://github.com/simonliu-ai-product/open-doc/commit/1996ca7bf212b58b1e736e83f6eb4a7026983ff3), [`1996ca7`](https://github.com/simonliu-ai-product/open-doc/commit/1996ca7bf212b58b1e736e83f6eb4a7026983ff3), [`1996ca7`](https://github.com/simonliu-ai-product/open-doc/commit/1996ca7bf212b58b1e736e83f6eb4a7026983ff3)]:
  - @open-document/core@0.7.0

## 0.3.2

### Patch Changes

- Updated dependencies [[`906390b`](https://github.com/simonliu-ai-product/open-doc/commit/906390bf466f723721debf659374691222a97a45)]:
  - @open-document/core@0.6.0

## 0.3.1

### Patch Changes

- Updated dependencies [[`a08c7f9`](https://github.com/simonliu-ai-product/open-doc/commit/a08c7f9b23a5ef730e113e4be94c12fd629b017e)]:
  - @open-document/core@0.5.0

## 0.3.0

### Minor Changes

- [#28](https://github.com/simonliu-ai-product/open-doc/pull/28) [`f9d35f2`](https://github.com/simonliu-ai-product/open-doc/commit/f9d35f288a589eb51cf7a465d97d38df939b0c4f) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - Restrict page sizes to A4, B4 and A3, portrait or landscape — and fix the landscape `@page` descriptor
  
  A document could previously be laid out on A4, Letter, A5 or Legal. The set is
  now A4, JIS B4 (257 × 364mm) and A3 — six sheets counting orientation, all
  metric, all sold by the same print shop.
  
  `PAGE_SIZE_NAMES` is exported as the single source of truth and `PageSizeName`
  is derived from it, so the CLI's `--page-size`, the MCP `import_markdown`
  schema, and `ops/import.ts` all read one list instead of restating it.
  `open-doc import` also gained `--orientation`, and `import_markdown` an
  `orientation` argument; both reject a size or orientation off the list, as does
  a `pageSize:` in imported Markdown frontmatter.
  
  Landscape documents printed at the wrong sheet size. `resolvePageGeometry()`
  emitted `@page { size: 210mm 297mm landscape }`, but the `landscape` keyword is
  only valid beside a page-size *name* — Chromium dropped the whole descriptor and
  printed at whatever the dialog defaulted to, while the content was laid out
  1123 × 794. The descriptor now carries the swapped millimetres (`297mm 210mm`),
  which Chromium accepts.
  
  `PAGE_SIZES` entries therefore expose `mm: [width, height]` (portrait) in place
  of the old pre-rendered `css` string; `resolvePageGeometry().css` is unchanged
  as the way to get an `@page` descriptor.
  
  `resolvePageGeometry()` still falls back to portrait A4 for an unrecognised
  value, so a document that already says `pageSize: 'Letter'` renders as A4
  rather than breaking — but the type no longer accepts it.

### Patch Changes

- Updated dependencies [[`f9d35f2`](https://github.com/simonliu-ai-product/open-doc/commit/f9d35f288a589eb51cf7a465d97d38df939b0c4f), [`f9d35f2`](https://github.com/simonliu-ai-product/open-doc/commit/f9d35f288a589eb51cf7a465d97d38df939b0c4f), [`f9d35f2`](https://github.com/simonliu-ai-product/open-doc/commit/f9d35f288a589eb51cf7a465d97d38df939b0c4f), [`f9d35f2`](https://github.com/simonliu-ai-product/open-doc/commit/f9d35f288a589eb51cf7a465d97d38df939b0c4f), [`f9d35f2`](https://github.com/simonliu-ai-product/open-doc/commit/f9d35f288a589eb51cf7a465d97d38df939b0c4f), [`f9d35f2`](https://github.com/simonliu-ai-product/open-doc/commit/f9d35f288a589eb51cf7a465d97d38df939b0c4f)]:
  - @open-document/core@0.4.0

## 0.2.0

### Minor Changes

- [#19](https://github.com/simonliu-ai-product/open-doc/pull/19) [`7040726`](https://github.com/simonliu-ai-product/open-doc/commit/7040726f2ecf431a6e4750f216ce4903f3c9ccc9) Thanks [@LiuYuWei](https://github.com/LiuYuWei)! - Give agents eyes, a headless renderer, and a Markdown front door.
  
  - **`open-doc check`** renders every sheet at true page size and reports the layout faults an agent writing React cannot see — content clipped by the page edge, blank sheets, headings stranded at the foot of a page, type too small to print, images that never loaded — each with the `line:column` in the source. Exits non-zero, so it works as a CI gate. Same report as the new `check_layout` MCP tool; `render_page` returns a PNG of one sheet.
  - **`open-doc export [ids…] --format pdf|html|png`** produces the Download menu's output from a script. It drives the real viewer in headless Chromium, so nothing about layout is re-implemented on the Node side. Playwright is an optional peer, not a dependency.
  - **`open-doc import <file.md>`** turns Markdown into a real document — `flow()` body, cover, self-filling contents, GFM tables, local images copied into the document's `assets/`. The output is ordinary authored TSX, so the outline, the inspector, and the design panel all work on it. Also available as the `import_markdown` tool.
  - **Fixed:** the flow packer's `measuring` flag read false for one commit after a document loaded, so anything reading the page list in that window — the outline scan, thumbnails, the page counter — saw an unpaginated flow section as a single page.

### Patch Changes

- Updated dependencies [[`7040726`](https://github.com/simonliu-ai-product/open-doc/commit/7040726f2ecf431a6e4750f216ce4903f3c9ccc9), [`7040726`](https://github.com/simonliu-ai-product/open-doc/commit/7040726f2ecf431a6e4750f216ce4903f3c9ccc9), [`7040726`](https://github.com/simonliu-ai-product/open-doc/commit/7040726f2ecf431a6e4750f216ce4903f3c9ccc9), [`7040726`](https://github.com/simonliu-ai-product/open-doc/commit/7040726f2ecf431a6e4750f216ce4903f3c9ccc9)]:
  - @open-document/core@0.3.0

## 0.1.1

### Patch Changes

- Updated dependencies [[`fa2f15f`](https://github.com/simonliu-ai-product/open-doc/commit/fa2f15f7ae284b3020be0fb90979ac28288ffeec), [`d70eafe`](https://github.com/simonliu-ai-product/open-doc/commit/d70eafe811dd8334334c403672c69e38b055a5ad), [`40e8f98`](https://github.com/simonliu-ai-product/open-doc/commit/40e8f9810b3d8f51264b72974af10e8a3d137cab)]:
  - @open-document/core@0.2.0
