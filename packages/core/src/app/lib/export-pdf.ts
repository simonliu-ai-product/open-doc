import { createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { PageErrorBoundary } from '../components/page-error-boundary';
import { SheetWatermark } from '../components/page-frame';
import { designToCssVars } from './design';
import { downloadName } from './export-dom';
import { PAGE_ATTR, PAGE_INDEX_ATTR } from './outline';
import { DocPageProvider } from './page-context';
import { nextFrame, sleep, waitForDataWaitfor, waitForFonts, waitForImages } from './print-ready';
import { captureScan, restoreScan, scanDocument } from './scan';
import { type DocModule, resolvePageGeometry, turnGeometry } from './sdk';
import { scopeSvgIds } from './svg-ids';
import type { ExpandedPage } from './use-doc-pages';

export const PRINT_ROOT_ID = 'od-print-root';
export const PRINT_PAGE_CLASS = 'od-print-page';
const PRINT_STYLE_ID = 'od-print-style';
/** On a print page whose sheet is turned from the document's. */
export const TURNED_ATTR = 'data-od-turned';

function printStyles(geometry: { width: number; height: number; css: string }): string {
  const turned = turnGeometry(geometry);
  return `
@page { size: ${geometry.css}; margin: 0; }
/* A landscape section's sheets inside a portrait document, or the reverse. */
@page od-turned { size: ${turned.css}; margin: 0; }

@media screen {
  #${PRINT_ROOT_ID} {
    position: fixed !important;
    left: -99999px !important;
    top: 0 !important;
    pointer-events: none !important;
  }
}

@media print {
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #fff !important;
  }
  body > *:not(#${PRINT_ROOT_ID}) { display: none !important; }
  #${PRINT_ROOT_ID} {
    position: static !important;
    left: 0 !important;
    top: 0 !important;
    display: block !important;
    pointer-events: auto !important;
    background: #fff !important;
  }
  #${PRINT_ROOT_ID} .${PRINT_PAGE_CLASS} {
    width: ${geometry.width}px !important;
    height: ${geometry.height}px !important;
    overflow: hidden;
    position: relative;
    background: #fff;
    color: #000;
    page-break-after: always;
    break-after: page;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  #${PRINT_ROOT_ID} .${PRINT_PAGE_CLASS}[${TURNED_ATTR}] {
    width: ${turned.width}px !important;
    height: ${turned.height}px !important;
    page: od-turned;
  }
  #${PRINT_ROOT_ID} .${PRINT_PAGE_CLASS}:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  /* Chromium serializes box-shadow as a PDF transparency group, which makes
     macOS Preview re-composite on every page turn. Paper shadows are chrome,
     not content — drop them for the printed copy. */
  #${PRINT_ROOT_ID} * { box-shadow: none !important; }
}
`;
}

export type PdfExportProgress = {
  phase: 'rendering' | 'printing' | 'done';
  current: number;
  total: number;
  /** 0–99 while rendering, 99 during printing, 100 when done. */
  percent: number;
};

export type PrintCopy = {
  /** The offscreen container holding one `.od-print-page` per sheet, at true size. */
  root: HTMLElement;
  dispose: () => void;
};

/**
 * Renders every page into an offscreen copy laid out at the real sheet size,
 * with the print stylesheet installed. Callers decide what to do with it —
 * hand it to the print engine, screenshot it, or measure it — and must call
 * `dispose()` when done.
 */
export async function mountPrintCopy(
  doc: DocModule,
  docId: string,
  pages: ExpandedPage[],
  onProgress?: (progress: PdfExportProgress) => void,
): Promise<PrintCopy> {
  const total = pages.length;
  const geometry = resolvePageGeometry(doc.meta);
  onProgress?.({ phase: 'rendering', current: 0, total, percent: 0 });

  const style = document.createElement('style');
  style.id = PRINT_STYLE_ID;
  style.textContent = printStyles(geometry);
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = PRINT_ROOT_ID;
  root.setAttribute('aria-hidden', 'true');
  document.body.appendChild(root);

  const designVars = doc.design ? designToCssVars(doc.design) : null;
  const reactRoots: Root[] = [];

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    if (!page) continue;
    const host = document.createElement('div');
    host.className = PRINT_PAGE_CLASS;
    host.setAttribute(PAGE_ATTR, '');
    host.setAttribute(PAGE_INDEX_ATTR, String(i));
    const sheet = page.geometry ?? geometry;
    host.style.width = `${sheet.width}px`;
    host.style.height = `${sheet.height}px`;
    if (page.geometry) host.setAttribute(TURNED_ATTR, '');
    if (designVars) {
      for (const [k, v] of Object.entries(designVars)) host.style.setProperty(k, v);
      host.style.background = 'var(--od-bg)';
      host.style.color = 'var(--od-text)';
    }
    root.appendChild(host);
    const r = createRoot(host);
    r.render(
      createElement(
        DocPageProvider,
        { index: i, total },
        createElement(PageErrorBoundary, { index: i }, page.content),
        createElement(SheetWatermark, { text: doc.meta?.watermark }),
      ),
    );
    reactRoots.push(r);
    onProgress?.({
      phase: 'rendering',
      current: i + 1,
      total,
      percent: Math.min(90, ((i + 1) / total) * 90),
    });
  }

  const previousTitle = document.title;
  const previousScan = captureScan();
  document.title = downloadName(doc, docId);

  const dispose = () => {
    document.title = previousTitle;
    for (const r of reactRoots) r.unmount();
    root.remove();
    style.remove();
    restoreScan(previousScan);
  };

  try {
    await nextFrame();
    await waitForFonts();
    await waitForImages(root);
    await waitForDataWaitfor(root);

    // A `<TableOfContents>`, a `<Ref>`, a figure's number: all of them read a
    // store that only a DOM scan fills. Scan the print copy and let React commit
    // the resolved values before handing the pages to whoever asked for them.
    scanDocument(root, doc.meta);
    await nextFrame();
    await sleep(50);
    // Last, once React has drawn every page: a page still rendering has no ids
    // to rename yet.
    Array.from(root.children).forEach((host, i) => {
      scopeSvgIds(host, `print-${i}`);
    });
  } catch (err) {
    dispose();
    throw err;
  }

  return { root, dispose };
}

/** The page is in a frame that may not print; the caller can make the PDF another way. */
export class PrintBlockedError extends Error {
  constructor() {
    super('printing is blocked in this frame');
    this.name = 'PrintBlockedError';
  }
}

export async function exportDocAsPdf(
  doc: DocModule,
  docId: string,
  pages: ExpandedPage[],
  onProgress?: (progress: PdfExportProgress) => void,
): Promise<void> {
  if (pages.length === 0) return;

  const total = pages.length;
  const copy = await mountPrintCopy(doc, docId, pages, onProgress);

  try {
    onProgress?.({ phase: 'printing', current: total, total, percent: 99 });
    // A frame without `allow-modals` ignores print() without a word: no beforeprint, no
    // afterprint, and the export would wait for a dialog that never opens.
    let started = false;
    const onBefore = () => {
      started = true;
    };
    window.addEventListener('beforeprint', onBefore, { once: true });
    const printDone = waitForAfterPrint();
    window.print();
    await new Promise((resolve) => setTimeout(resolve, 50));
    window.removeEventListener('beforeprint', onBefore);
    if (!started) throw new PrintBlockedError();
    await printDone;
  } finally {
    onProgress?.({ phase: 'done', current: total, total, percent: 100 });
    copy.dispose();
  }
}

function waitForAfterPrint(timeoutMs = 60_000): Promise<void> {
  return new Promise((resolve) => {
    const cleanup = () => {
      window.removeEventListener('afterprint', onAfter);
      clearTimeout(timer);
      resolve();
    };
    const onAfter = () => cleanup();
    const timer = setTimeout(cleanup, timeoutMs);
    window.addEventListener('afterprint', onAfter, { once: true });
  });
}
