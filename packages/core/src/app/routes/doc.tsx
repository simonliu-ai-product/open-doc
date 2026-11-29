import appConfig from 'virtual:open-doc/config';
import {
  ArrowDownToLine,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  Download,
  Ellipsis,
  Eye,
  FileCode2,
  FileImage,
  FileText,
  FileType2,
  GitCompare,
  Hash,
  Image,
  LayoutGrid,
  Link2,
  Loader2,
  Maximize,
  MessageSquare,
  Minimize,
  Minus,
  MoveHorizontal,
  MoveVertical,
  Palette,
  Pencil,
  Plus,
  Rows3,
  Sparkles,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { applyCommentsPrompt } from '../../agent/prompt';
import type { AgentTurnContext } from '../../agent/types';
import { AgentDockFrame } from '../components/agent/agent-dock';
import { AgentPanel } from '../components/agent/agent-panel';
import { AgentPresence } from '../components/agent/agent-presence';
import { ChangesOverlay, elementsOf } from '../components/changes/changes-overlay';
import { ChangesPanel } from '../components/changes/changes-panel';
import { type ChangeItem, itemsOf, useChanges } from '../components/changes/use-changes';
import { CommandPaletteProvider, type PaletteItem } from '../components/command-palette';
import { CommentsOverlay } from '../components/comments/comments-overlay';
import { CommentsPanel } from '../components/comments/comments-panel';
import { type DocComment, useComments } from '../components/comments/use-comments';
import { DesignPanel } from '../components/design-panel/design-panel';
import { DesignProvider } from '../components/design-panel/design-provider';
import { DocSearch } from '../components/doc-search';
import { DocSidebar } from '../components/doc-sidebar';
import { HistoryProvider } from '../components/history-provider';
import { Inspector, type InspectorControls } from '../components/inspector/inspector';
import { PageFrame } from '../components/page-frame';
import { elementsAtLoc, usePlacement } from '../components/page-placement';
import { browserItems } from '../components/palette-items';
import { EditSaveCard } from '../components/panel/edit-save-card';
import { RecordPicker } from '../components/record-picker';
import { ThemeToggle } from '../components/theme-toggle';
import { Menu, MenuItem } from '../components/ui/menu';
import {
  requestAgent,
  setDockOpen as setAgentDockOpen,
  useAgentActivity,
  useAgentDock,
  useAgentStatus,
} from '../lib/agent/use-agent';
import { useAgentBridge } from '../lib/agent-bridge';
import { copyText } from '../lib/clipboard';
import { exportDocAsDocx } from '../lib/export-docx';
import { downloadBlob, downloadName } from '../lib/export-dom';
import { exportDocAsHtml } from '../lib/export-html';
import { exportDocAsImages } from '../lib/export-image';
import { exportDocAsPdf, PrintBlockedError } from '../lib/export-pdf';
import { getHost, hostCan } from '../lib/host';
import { useLocale, useT } from '../lib/i18n';
import { type OutlineEntry, useDocOutline } from '../lib/outline';
import {
  describeSelection,
  formatPages,
  type PageSelection,
  resolveSelection,
} from '../lib/page-range';
import { nextFrame, waitForFonts } from '../lib/print-ready';
import { markDocOpened } from '../lib/recent-docs';
import { getRecordState, setRecords, useRecordIndex } from '../lib/records';
import { scanDocument } from '../lib/scan';
import { pageLang, resolvePageGeometry } from '../lib/sdk';
import { toast } from '../lib/toast';
import { useDocModule } from '../lib/use-doc-module';
import { useDocPages } from '../lib/use-doc-pages';
import { cn } from '../lib/utils';
import {
  fitWidthScale as fitScale,
  pageAtMarker,
  readViewMode,
  type ViewMode,
  writeViewMode,
} from '../lib/view-mode';

type PickedElement = { loc: string; tag: string; text?: string };

type DownloadFormat = 'pdf' | 'html' | 'png' | 'svg' | 'docx';

const DOWNLOAD_LABEL: Record<DownloadFormat, string> = {
  pdf: 'PDF',
  html: 'HTML',
  png: 'PNG',
  svg: 'SVG',
  docx: 'Word',
};

/**
 * Grouped by what the file is for rather than listed by type: the reader is
 * choosing between "send it", "edit it" and "drop it in a slide", and the
 * extension on the right says what lands in their downloads folder.
 */
const DOWNLOAD_GROUPS = [
  {
    label: 'Print & share',
    formats: [
      {
        format: 'pdf' as const,
        label: 'PDF',
        hint: 'True page size, print-ready',
        ext: '.pdf',
        icon: FileText,
      },
      {
        format: 'html' as const,
        label: 'HTML',
        hint: 'One self-contained file',
        ext: '.html',
        icon: FileCode2,
      },
    ],
  },
  {
    label: 'Edit',
    formats: [
      {
        format: 'docx' as const,
        label: 'Word',
        hint: 'Editable; Word lays out the pages',
        ext: '.docx',
        icon: FileType2,
      },
    ],
  },
  {
    label: 'Images',
    formats: [
      {
        format: 'png' as const,
        label: 'PNG',
        hint: 'Pixels at 2×, for slides and chat',
        ext: '.png',
        icon: Image,
      },
      {
        format: 'svg' as const,
        label: 'SVG',
        hint: 'Vector, text stays text',
        ext: '.svg',
        icon: FileImage,
      },
    ],
  },
];

const GUTTER = 48;
/** Breathing room left above a heading the outline jumped to. */
const HEADING_TOP_INSET = 28;
const MIN_SCALE = 0.25;
const MAX_SCALE = 2;
const PAGE_GAP = 24;

const BACK_CLASS =
  'flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground';

/**
 * `config.home` leaves the router on purpose. A `<Link>` resolves inside the
 * app's basename, which is exactly wrong when the viewer is mounted under a
 * larger site and "back" means that site.
 *
 * With no `home` and no document browser there is nowhere to go: `/` renders
 * "not found". A control that leads nowhere is worse than no control, and a
 * host that mounts the viewer this way is providing its own way back.
 */
const HeaderBackLink = () => {
  const t = useT();
  if (appConfig.home !== undefined) {
    return (
      <a href={appConfig.home} className={BACK_CLASS} aria-label={t('Back to workspace')}>
        <ArrowLeft className="size-4" />
      </a>
    );
  }
  if (!appConfig.build.showDocBrowser) return null;
  return (
    <Link to="/" className={BACK_CLASS} aria-label={t('Back to documents')}>
      <ArrowLeft className="size-4" />
    </Link>
  );
};

const EDITING_KEY = 'open-doc:editing';

function readEditing(): boolean {
  if (!import.meta.env.DEV) return false;
  try {
    return sessionStorage.getItem(EDITING_KEY) === '1';
  } catch {
    return false;
  }
}

export function Doc() {
  const { docId } = useParams<{ docId: string }>();
  const state = useDocModule(docId);
  const doc = state.doc;
  const t = useT();
  const { locale, setLocale } = useLocale();

  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState({ width: 0, height: 0 });
  const [zoomMode, setZoomMode] = useState<'auto' | 'fit-width' | 'fit-page'>('auto');
  const [manualScale, setManualScale] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [download, setDownload] = useState<{ format: DownloadFormat; percent: number } | null>(
    null,
  );
  const [downloaded, setDownloaded] = useState<DownloadFormat | null>(null);
  const [selection, setSelection] = useState<PageSelection>({ kind: 'all' });
  const [customRange, setCustomRange] = useState('');
  // One dock on the right, one panel in it at a time; the element panel takes
  // it back whenever an element is picked.
  // The agent's half of it is app-wide, as in open-slide: the comments panel,
  // a new document and a reload all open it from outside this route.
  const [panel, setPanel] = useState<'design' | 'changes' | 'comments' | null>(null);
  const { open: agentOpen } = useAgentDock();
  const dock = agentOpen ? 'agent' : panel;
  const designOpen = dock === 'design';
  const changesOpen = dock === 'changes';
  const commentsOpen = dock === 'comments';
  const setDock = useCallback((next: 'design' | 'changes' | 'comments' | 'agent' | null) => {
    setAgentDockOpen(next === 'agent');
    setPanel(next === 'agent' ? null : next);
  }, []);
  const toggleDock = useCallback(
    (next: 'design' | 'changes' | 'comments' | 'agent') => setDock(dock === next ? null : next),
    [dock, setDock],
  );
  const closeDock = useCallback(() => setDock(null), [setDock]);
  const [editing, setEditingState] = useState(readEditing);
  // The dev server reloads every open viewer when a document is added or
  // removed anywhere in the workspace. Edit mode is per tab and survives that.
  const setEditing = useCallback((next: boolean) => {
    setEditingState(next);
    try {
      if (next) sessionStorage.setItem(EDITING_KEY, '1');
      else sessionStorage.removeItem(EDITING_KEY);
    } catch {}
  }, []);
  const leaveEditRef = useRef<(() => void) | null>(null);
  const editControlsRef = useRef<InspectorControls | null>(null);
  const [textPending, setTextPending] = useState(0);
  const [cardShown, setCardShown] = useState(false);
  const [unsaved, setUnsaved] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewModeState] = useState<ViewMode>(() => readViewMode(docId));
  // The page the reader was on when the layout changed, to put back in view.
  const keepPageRef = useRef<number | null>(null);
  // The page last jumped to, reported while it shares the row in view.
  const jumpedRef = useRef<number | null>(null);

  const geometry = useMemo(() => resolvePageGeometry(doc?.meta), [doc?.meta]);
  // The rows this document prints for. Set before the pages measure, and kept
  // on the same row across a reload — an edit should not jump the preview
  // back to the first one. `?record=` opens on a given row.
  useLayoutEffect(() => {
    const fromUrl = Number(new URLSearchParams(window.location.search).get('record'));
    const keep = getRecordState().records.length > 0 ? getRecordState().index : fromUrl - 1;
    setRecords(doc?.records, Number.isFinite(keep) ? keep : 0);
  }, [doc]);
  useEffect(() => () => setRecords(undefined), []);

  const { pages, measuring, overflowing } = useDocPages(doc, geometry);

  const loaded = Boolean(doc);
  useEffect(() => {
    if (loaded && docId) markDocOpened(docId);
  }, [loaded, docId]);

  const docTitle = doc ? (doc.meta?.title ?? docId) : undefined;
  const showPage = pages.length > 1 && !measuring;
  // biome-ignore lint/correctness/useExhaustiveDependencies: `t` keeps one identity across languages, so `locale` re-runs it
  useEffect(() => {
    if (!docTitle) return;
    const page = showPage ? ` · ${t('p. {page}', { page: currentPage })}` : '';
    document.title = `${unsaved ? '● ' : ''}${docTitle}${page}`;
  }, [docTitle, showPage, currentPage, unsaved, t, locale]);
  useEffect(
    () => () => {
      document.title = 'open-doc';
    },
    [],
  );

  const recordIndex = useRecordIndex();

  // Read again on every reload of the document, so what an agent just wrote
  // shows up in the count and on the page without being asked for.
  const changes = useChanges(docId, doc, import.meta.env.DEV);
  const changeItems = useMemo(() => itemsOf(changes.state), [changes.state]);
  const changeTargets = useMemo(
    () =>
      changeItems.map((item) => ({
        id: item.hunk.id,
        locs: item.hunk.targets.map((target) => target.loc),
      })),
    [changeItems],
  );
  const placement = usePlacement(changesOpen ? scrollRef.current : null, changeTargets);
  const changedPages = useMemo(() => new Set([...placement.values()].flat()), [placement]);

  const comments = useComments(docId, doc, import.meta.env.DEV);
  const commentList = useMemo(
    () => (comments.state.status === 'ready' ? comments.state.comments : []),
    [comments.state],
  );
  const commentTargets = useMemo(
    () =>
      commentList.map((comment) => ({ id: comment.id, locs: comment.loc ? [comment.loc] : [] })),
    [commentList],
  );
  const commentPlacement = usePlacement(commentsOpen ? scrollRef.current : null, commentTargets);
  const commentPages = useMemo(
    () => new Set([...commentPlacement.values()].flat()),
    [commentPlacement],
  );
  // The agent's dock exists whenever the dev server answers for it; until an
  // agent is connected it explains how to connect one.
  const agentStatus = useAgentStatus();
  const agentAvailable = agentStatus.enabled;
  const [pickedElement, setPickedElement] = useState<PickedElement | null>(null);
  const agentContext = useMemo<AgentTurnContext>(() => {
    const [line, column] = (pickedElement?.loc ?? '').split(':').map(Number);
    return {
      ...(docId ? { docId } : {}),
      ...(doc?.meta?.title ? { docTitle: doc.meta.title } : {}),
      ...(pages.length > 0 ? { pageNumber: currentPage, totalPages: pages.length } : {}),
      pendingComments: commentList.length,
      selection:
        pickedElement && line && column !== undefined && !Number.isNaN(column)
          ? { line, column, tagName: pickedElement.tag, text: pickedElement.text ?? '' }
          : null,
    };
  }, [docId, doc?.meta?.title, pages.length, currentPage, commentList.length, pickedElement]);
  // While an agent writes this document section by section, follow the pages
  // as they appear so the reader watches it grow.
  const scrollToPageRef = useRef<(page: number) => void>(() => {});
  const agentActivity = useAgentActivity(docId ?? '');
  const agentWriting = agentActivity !== null;
  const seenPageCount = useRef(pages.length);
  useEffect(() => {
    if (agentWriting && pages.length > seenPageCount.current) scrollToPageRef.current(pages.length);
    seenPageCount.current = pages.length;
  }, [agentWriting, pages.length]);
  const [activeComment, setActiveComment] = useState<string | null>(null);
  const selectComment = useCallback((comment: DocComment) => {
    setActiveComment(comment.id);
    const container = scrollRef.current;
    const first = container && comment.loc ? elementsAtLoc(container, comment.loc)[0] : undefined;
    first?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, []);
  // "New comment" is a picking state: the panel stays, the page waits for an
  // element, and the element panel then opens on the note, focused. Pressing
  // it again, or Esc, cancels.
  const [commentFirst, setCommentFirst] = useState(false);
  const [picking, setPicking] = useState(false);
  const startComment = useCallback(() => {
    if (picking) {
      setPicking(false);
      return;
    }
    setCommentFirst(true);
    setPicking(true);
    setEditing(true);
  }, [picking, setEditing]);
  const pickElement = useCallback(() => {
    setDock(null);
    setPicking(false);
  }, [setDock]);
  const cancelPick = useCallback(() => setPicking(false), []);
  useEffect(() => {
    if (!editing) {
      setCommentFirst(false);
      setPicking(false);
    }
  }, [editing]);
  const [activeChange, setActiveChange] = useState<string | null>(null);
  const selectChange = useCallback((item: ChangeItem) => {
    setActiveChange(item.hunk.id);
    const container = scrollRef.current;
    const first = container ? elementsOf(container, item)[0]?.el : undefined;
    first?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, []);
  const outline = useDocOutline();

  useAgentBridge({
    docId: docId ?? '',
    doc,
    pages,
    geometry,
    measuring,
    oversized: overflowing,
    record: recordIndex,
  });

  const clamp = (value: number) => Math.max(MIN_SCALE, Math.min(MAX_SCALE, value));
  // Every fit is of the unit the mode lays side by side — a sheet, a spread,
  // a row of the grid — so zoom and view mode compose instead of fighting.
  const widthFit = fitScale(viewMode, available.width, geometry.width, PAGE_GAP);
  const fitWidthScale = available.width ? clamp(widthFit) : 1;
  // Fit page is bounded by both axes so the whole unit lands inside the pane.
  const fitPageScale = available.height
    ? clamp(Math.min(widthFit, available.height / geometry.height))
    : 1;
  // Auto keeps a page at its true size unless the window is too narrow to hold
  // it; the explicit fit modes may go past 100%.
  const scale =
    manualScale ??
    (zoomMode === 'fit-width'
      ? fitWidthScale
      : zoomMode === 'fit-page'
        ? fitPageScale
        : Math.min(1, fitWidthScale));

  // biome-ignore lint/correctness/useExhaustiveDependencies: state.status re-runs this once the scroll container mounts — during loading the ref is null and nothing measures.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth - GUTTER * 2;
      const height = el.clientHeight - GUTTER * 2;
      if (width > 0 && height > 0) setAvailable({ width, height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [geometry.width, geometry.height, state.status]);

  // Headings only exist once the pages are in the DOM at their final metrics,
  // so the scan waits for fonts — a late-loading face reflows headings and
  // would otherwise strand the outline on stale text.
  useEffect(() => {
    if (state.status !== 'ready' || measuring) return;
    let cancelled = false;
    (async () => {
      await nextFrame();
      await waitForFonts();
      await nextFrame();
      const root = pagesRef.current;
      if (cancelled || !root) return;
      scanDocument(root, doc?.meta);
    })();
    return () => {
      cancelled = true;
    };
  }, [state.status, doc, measuring]);

  // A full-size page is taller than the viewport, so intersection ratios never
  // cross a useful threshold. Track the page that owns the top third of the
  // viewport instead — that's the sheet the reader is on.
  // biome-ignore lint/correctness/useExhaustiveDependencies: zooming changes every page's offsetTop, so `scale` forces a re-measure of which page owns the marker.
  useEffect(() => {
    const root = scrollRef.current;
    const container = pagesRef.current;
    if (!root || !container || pages.length === 0) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const marker = root.scrollTop + root.clientHeight / 3;
      const frames = Array.from(container.children) as HTMLElement[];
      setCurrentPage(
        pageAtMarker(
          frames.map((el) => el.offsetTop),
          marker,
          jumpedRef.current,
        ),
      );
    };
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };

    update();
    root.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      root.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pages.length, scale, viewMode]);

  useEffect(() => setViewModeState(readViewMode(docId)), [docId]);

  const setViewMode = (mode: ViewMode) => {
    if (mode === viewMode) return;
    keepPageRef.current = currentPage;
    setViewModeState(mode);
    writeViewMode(docId, mode);
  };

  // Changing the layout moves every sheet. Without this the reader lands on
  // whatever page now sits where their scroll position happens to be.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per layout change, after the sheets have moved.
  useLayoutEffect(() => {
    const page = keepPageRef.current;
    keepPageRef.current = null;
    const root = scrollRef.current;
    const frame = pagesRef.current?.children[page === null ? -1 : page - 1] as
      | HTMLElement
      | undefined;
    if (!root || !frame) return;
    // Keep the gutter above the sheet, as a fresh document opens with, rather
    // than butting its top edge against the toolbar.
    root.scrollTop = Math.max(0, frame.offsetTop - GUTTER);
  }, [viewMode]);

  const scrollToPage = useCallback((page: number) => {
    jumpedRef.current = page;
    const frame = pagesRef.current?.children[page - 1];
    frame?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);
  scrollToPageRef.current = scrollToPage;

  // Land the heading near the top of the reading pane, not centred — the reader
  // wants what follows the heading, and centring buries half of it.
  const scrollToEntry = useCallback((entry: OutlineEntry) => {
    const root = scrollRef.current;
    const target = root?.querySelector<HTMLElement>(`#${CSS.escape(entry.id)}`);
    if (root && target) {
      const offset = target.getBoundingClientRect().top - root.getBoundingClientRect().top;
      root.scrollTo({ top: root.scrollTop + offset - HEADING_TOP_INSET, behavior: 'smooth' });
      return;
    }
    const frame = pagesRef.current?.children[entry.page - 1];
    frame?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const activeOutlineId = useMemo(() => {
    const onPage = outline.filter((entry) => entry.page === currentPage);
    return onPage[0]?.id ?? null;
  }, [outline, currentPage]);

  /*
   * A frame that may not print (VS Code's webviews) gets the PDF the CLI makes, from the
   * dev server. It renders the whole document: the server has no page range to obey.
   */
  const pdfFromServer = async (partial: boolean): Promise<boolean> => {
    if (!doc || !docId) return false;
    // A host that can open the page in the person's browser turns the failure into one click.
    const host = getHost();
    const inBrowser =
      host?.openInBrowser && hostCan(host, 'openInBrowser')
        ? {
            label: t('Open in browser'),
            onClick: () => host.openInBrowser?.(window.location.href),
          }
        : undefined;
    if (!import.meta.env.DEV) {
      toast.error(t('This window cannot print'), {
        description: t('Open the document in a browser to save a PDF.'),
        ...(inBrowser ? { action: inBrowser } : {}),
      });
      return false;
    }
    const res = await fetch(`/__docs/${encodeURIComponent(docId)}/pdf`, { method: 'POST' });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      toast.error(t('Could not make the PDF'), {
        description: inBrowser
          ? t('Open the document in your browser and save the PDF there.')
          : (body.error ?? res.statusText),
        ...(inBrowser ? { action: inBrowser } : {}),
      });
      return false;
    }
    downloadBlob(await res.blob(), `${downloadName(doc, docId)}.pdf`);
    if (partial) {
      toast.success(t('Saved the whole document'), {
        description: t('This window cannot print a page range.'),
      });
    }
    return true;
  };

  const runDownload = async (format: DownloadFormat) => {
    if (!doc || !docId || download) return;

    /*
     * The pages are chosen here, once, and every exporter is handed the subset
     * rather than the whole document plus a range to obey. An exporter that has
     * to remember to filter is an exporter that will one day forget.
     */
    const wanted = resolveSelection(
      selection.kind === 'custom' ? { kind: 'custom', text: customRange } : selection,
      pages.length,
      currentPage,
    );
    if (!wanted) return;
    const chosen = wanted.map((index) => pages[index]).filter((page) => page !== undefined);
    if (chosen.length === 0) return;

    setDownload({ format, percent: 0 });
    try {
      if (format === 'pdf') {
        try {
          await exportDocAsPdf(doc, docId, chosen, (progress) =>
            setDownload({ format, percent: progress.percent }),
          );
        } catch (err) {
          if (!(err instanceof PrintBlockedError)) throw err;
          if (!(await pdfFromServer(chosen.length < pages.length))) return;
        }
      } else if (format === 'html') {
        await exportDocAsHtml(doc, docId, chosen);
      } else if (format === 'docx') {
        await exportDocAsDocx(doc, docId, chosen);
      } else {
        await exportDocAsImages(doc, docId, chosen, format, (progress) =>
          setDownload({ format, percent: progress.percent }),
        );
      }
      setDownloaded(format);
      setTimeout(() => setDownloaded(null), 2000);
    } finally {
      setDownload(null);
    }
  };

  /* What the menu is about to do, so nobody has to count commas themselves. */
  const chosenPages = describeSelection(
    selection.kind === 'custom' ? { kind: 'custom', text: customRange } : selection,
    pages.length,
    currentPage,
  );

  const zoom = (delta: number) => {
    setManualScale((prev) =>
      Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(((prev ?? scale) + delta).toFixed(2)))),
    );
  };

  const fitTo = (mode: 'fit-width' | 'fit-page') => {
    setManualScale(null);
    setZoomMode(mode);
  };

  const setZoom = (value: number) => {
    setZoomMode('auto');
    setManualScale(Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(value.toFixed(2)))));
  };

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    void rootRef.current?.requestFullscreen?.().catch(() => {});
  }, []);

  const navigate = useNavigate();
  const { setTheme } = useTheme();
  const paletteItems = (query: string): PaletteItem[] => {
    const items: PaletteItem[] = [];
    const wanted = Number(query.replace(/^(p|page)\.?\s*/i, ''));
    if (Number.isInteger(wanted) && wanted >= 1 && wanted <= pages.length) {
      items.push({
        id: 'page',
        group: t('This document'),
        label: t('Go to page {page}', { page: wanted }),
        keywords: query,
        pinned: true,
        icon: ArrowDownToLine,
        run: () => scrollToPage(wanted),
      });
    }
    for (const entry of outline) {
      items.push({
        id: `section:${entry.id}`,
        group: t('Sections'),
        label: entry.text,
        hint: t('p. {page}', { page: entry.page }),
        icon: Hash,
        run: () => scrollToEntry(entry),
      });
    }
    for (const group of DOWNLOAD_GROUPS) {
      for (const { format, label, icon } of group.formats) {
        items.push({
          id: `download:${format}`,
          group: t('Actions'),
          label: t('Download as {format}', { format: t(label) }),
          keywords: `export ${format}`,
          icon,
          run: () => void runDownload(format),
        });
      }
    }
    items.push(
      {
        id: 'layout:continuous',
        group: t('Actions'),
        label: t('Continuous layout'),
        keywords: 'view pages',
        icon: Rows3,
        run: () => setViewMode('continuous'),
      },
      {
        id: 'layout:spread',
        group: t('Actions'),
        label: t('Two-up layout'),
        keywords: 'view spread pages',
        icon: BookOpen,
        run: () => setViewMode('spread'),
      },
      {
        id: 'layout:grid',
        group: t('Actions'),
        label: t('Grid layout'),
        keywords: 'view overview pages',
        icon: LayoutGrid,
        run: () => setViewMode('grid'),
      },
      {
        id: 'fullscreen',
        group: t('Actions'),
        label: t('Fullscreen'),
        hint: 'F',
        icon: Maximize,
        run: toggleFullscreen,
      },
    );
    if (import.meta.env.DEV) {
      items.push(
        editing
          ? {
              id: 'mode:preview',
              group: t('Actions'),
              label: t('Leave edit mode'),
              keywords: 'preview read',
              icon: Eye,
              run: () => (leaveEditRef.current ? leaveEditRef.current() : setEditing(false)),
            }
          : {
              id: 'mode:edit',
              group: t('Actions'),
              label: t('Edit on the page'),
              keywords: 'edit mode text',
              icon: Pencil,
              run: () => setEditing(true),
            },
        {
          id: 'design',
          group: t('Actions'),
          label: designOpen ? t('Close the design panel') : t('Open the design panel'),
          hint: 'D',
          keywords: 'design colours fonts',
          icon: Palette,
          run: () => toggleDock('design'),
        },
        {
          id: 'changes',
          group: t('Actions'),
          label: changesOpen
            ? t('Close the changes panel')
            : t('Show changes since the last commit'),
          hint: 'C',
          keywords: 'changes diff git review agent revert',
          icon: GitCompare,
          run: () => toggleDock('changes'),
        },
        {
          id: 'comments',
          group: t('Actions'),
          label: commentsOpen ? t('Close the comments panel') : t('Show comments'),
          hint: 'M',
          keywords: 'comments review notes agent',
          icon: MessageSquare,
          run: () => toggleDock('comments'),
        },
        ...(agentAvailable
          ? [
              {
                id: 'agent',
                group: t('Actions'),
                label: agentOpen ? t('Close the agent panel') : t('Ask the agent'),
                hint: 'A',
                keywords: 'agent codex ai chat',
                icon: Sparkles,
                run: () => toggleDock('agent'),
              },
            ]
          : []),
      );
    }
    return [
      ...items,
      ...browserItems({ navigate, manifest: null, setTheme, setLocale, exclude: docId, t }),
    ];
  };

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // Tell the dev server where the reader is, so an agent can resolve "this
  // page" from node_modules/.open-doc/current.json. See vite/current-plugin.ts.
  useEffect(() => {
    if (!import.meta.hot) return;
    // Not while the flow sections are still being measured: the page count
    // then is the unpaginated one, and an agent reading it would act on it.
    if (!docId || !doc || pages.length === 0 || measuring) return;
    import.meta.hot.send('open-doc:current', {
      docId,
      pageIndex: currentPage - 1,
      totalPages: pages.length,
      docTitle: doc.meta?.title ?? docId,
    });
  }, [docId, doc, currentPage, pages.length, measuring]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable]')) return;
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (import.meta.env.DEV && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        toggleDock('design');
      } else if (import.meta.env.DEV && (e.key === 'c' || e.key === 'C')) {
        e.preventDefault();
        toggleDock('changes');
      } else if (import.meta.env.DEV && (e.key === 'm' || e.key === 'M')) {
        e.preventDefault();
        toggleDock('comments');
      } else if (agentAvailable && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        toggleDock('agent');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleFullscreen, toggleDock, agentAvailable]);

  if (state.status === 'error') {
    return (
      <Centered>
        <p className="font-medium text-sm">{t('Could not load “{id}”.', { id: docId ?? '' })}</p>
        <p className="mt-1 text-muted-foreground text-xs">{state.error.message}</p>
        <BackLink />
      </Centered>
    );
  }

  if (state.status === 'loading' || !doc) {
    return (
      <Centered>
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
      </Centered>
    );
  }

  const view = (
    <CommandPaletteProvider
      items={paletteItems}
      placeholder={t('Search sections, pages, actions and documents')}
    >
      <div ref={rootRef} className="flex h-screen flex-col bg-background text-foreground">
        {/* Equal `1fr` rails put the title at the true centre of the bar rather
          than the centre of what is left over, which is where a flex row would
          drop it — the control cluster is many times wider than the back link.
          The control rail keeps its automatic minimum — no `min-w-0` — so when
          it outgrows its share the title truncates and slides instead of being
          overlapped by it. */}
        {/* Three rails by job: where you are (back, title), how you are looking
          (page, zoom, layout, fullscreen), and what you do to the document
          (search, edit, design, download). The middle rail is `auto` between
          two equal `1fr` rails, so it sits at the true centre of the bar while
          the title truncates before anything is overlapped. Below xl the bar is
          a plain row: the title takes what is left, the view controls drop out
          by width (zoom and layout below lg, the page counter below sm), labels
          fold to icons, and below sm Changes, Comments and Copy link move into
          a More menu, so nothing is pushed off the edge. */}
        <header className="flex h-12 flex-none items-center gap-2 border-b border-border px-3 xl:grid xl:grid-cols-[1fr_auto_1fr] xl:gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <HeaderBackLink />
            <h1 className="truncate font-medium text-sm">{doc.meta?.title ?? docId}</h1>
            {doc.records && doc.records.length > 0 && (
              <RecordPicker records={doc.records} labelKey={doc.meta?.recordLabel} />
            )}
          </div>

          <div className="hidden flex-none items-center gap-2 sm:flex">
            <PageJump page={currentPage} total={pages.length} onJump={scrollToPage} />
            <div className="hidden items-center gap-2 lg:flex">
              <Divider />
              <ZoomControl
                scale={scale}
                fit={manualScale === null ? zoomMode : null}
                onStep={zoom}
                onSet={setZoom}
                onFit={fitTo}
              />
              <Divider />
              <fieldset className="flex items-center gap-0.5">
                <legend className="sr-only">{t('Page layout')}</legend>
                <IconButton
                  label={t('Continuous')}
                  active={viewMode === 'continuous'}
                  onClick={() => setViewMode('continuous')}
                >
                  <Rows3 className="size-3.5" />
                </IconButton>
                <IconButton
                  label={t('Two-up')}
                  active={viewMode === 'spread'}
                  onClick={() => setViewMode('spread')}
                >
                  <BookOpen className="size-3.5" />
                </IconButton>
                <IconButton
                  label={t('Grid')}
                  active={viewMode === 'grid'}
                  onClick={() => setViewMode('grid')}
                >
                  <LayoutGrid className="size-3.5" />
                </IconButton>
              </fieldset>
              {document.fullscreenEnabled && (
                <IconButton
                  label={isFullscreen ? t('Exit fullscreen (F)') : t('Fullscreen (F)')}
                  onClick={toggleFullscreen}
                >
                  {isFullscreen ? (
                    <Minimize className="size-3.5" />
                  ) : (
                    <Maximize className="size-3.5" />
                  )}
                </IconButton>
              )}
            </div>
          </div>

          <div className="flex flex-none items-center justify-end gap-1.5 sm:gap-2">
            <DocSearch scrollRef={scrollRef} pagesRef={pagesRef} onFoundPage={setCurrentPage} />

            {import.meta.env.DEV && (
              // Same two modes as open-slide: reading the document, or editing it
              // where it is printed. Leaving edit mode saves unsaved text first.
              <fieldset className="flex items-center gap-0.5 rounded-md border border-border px-1 py-0.5">
                <legend className="sr-only">{t('Mode')}</legend>
                <IconButton
                  label={t('Preview')}
                  active={!editing}
                  onClick={() =>
                    leaveEditRef.current ? leaveEditRef.current() : setEditing(false)
                  }
                >
                  <Eye className="size-3.5" />
                </IconButton>
                <IconButton label={t('Edit')} active={editing} onClick={() => setEditing(true)}>
                  <Pencil className="size-3.5" />
                </IconButton>
              </fieldset>
            )}
            {import.meta.env.DEV && (
              <button
                type="button"
                aria-pressed={designOpen}
                aria-label={t('Design')}
                aria-keyshortcuts="D"
                title={t('Design tokens (D)')}
                onClick={() => toggleDock('design')}
                className={cn(
                  'flex flex-none items-center gap-1.5 whitespace-nowrap rounded-md border border-border px-2.5 py-1.5 text-xs transition-colors hover:bg-accent',
                  designOpen && 'bg-accent',
                )}
              >
                <Palette className="size-3.5" />
                <span className="hidden lg:inline">{t('Design')}</span>
                <kbd
                  aria-hidden
                  className="hidden rounded-sm bg-foreground/10 px-1 font-mono text-[9.5px] text-muted-foreground lg:inline"
                >
                  D
                </kbd>
              </button>
            )}
            {import.meta.env.DEV && (
              <button
                type="button"
                aria-pressed={changesOpen}
                aria-label={
                  changeItems.length > 0
                    ? t('Changes ({count})', { count: changeItems.length })
                    : t('Changes')
                }
                aria-keyshortcuts="C"
                title={`${t('Changes since the last commit')} (C)`}
                onClick={() => toggleDock('changes')}
                className={cn(
                  'hidden flex-none sm:flex items-center gap-1.5 whitespace-nowrap rounded-md border border-border px-2.5 py-1.5 text-xs transition-colors hover:bg-accent',
                  changesOpen && 'bg-accent',
                )}
              >
                <GitCompare className="size-3.5" />
                <span className="hidden xl:inline">{t('Changes')}</span>
                {changeItems.length > 0 && (
                  <span
                    aria-hidden
                    className="min-w-4 rounded-full px-1 text-center font-mono text-[10px] text-background tabular-nums"
                    style={{ background: 'var(--change-changed)' }}
                  >
                    {changeItems.length}
                  </span>
                )}
              </button>
            )}
            {import.meta.env.DEV && (
              <button
                type="button"
                aria-pressed={commentsOpen}
                aria-label={
                  commentList.length > 0
                    ? t('Comments ({count})', { count: commentList.length })
                    : t('Comments')
                }
                aria-keyshortcuts="M"
                title={`${t('Comments')} (M)`}
                onClick={() => toggleDock('comments')}
                className={cn(
                  'hidden flex-none sm:flex items-center gap-1.5 whitespace-nowrap rounded-md border border-border px-2.5 py-1.5 text-xs transition-colors hover:bg-accent',
                  commentsOpen && 'bg-accent',
                )}
              >
                <MessageSquare className="size-3.5" />
                <span className="hidden xl:inline">{t('Comments')}</span>
                {commentList.length > 0 && (
                  <span
                    aria-hidden
                    className="min-w-4 rounded-full px-1 text-center font-mono text-[10px] text-white tabular-nums"
                    style={{ background: 'var(--comment-pin)' }}
                  >
                    {commentList.length}
                  </span>
                )}
              </button>
            )}
            {agentAvailable && (
              <button
                type="button"
                aria-pressed={agentOpen}
                aria-label={t('Agent')}
                aria-keyshortcuts="A"
                title={`${t('Agent')} (A)`}
                onClick={() => toggleDock('agent')}
                className="flex size-8 flex-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground aria-pressed:bg-accent aria-pressed:text-foreground"
              >
                <Sparkles
                  className={cn(
                    'size-4',
                    agentWriting && 'animate-pulse motion-reduce:animate-none',
                  )}
                />
              </button>
            )}

            <div className="hidden sm:contents">
              <CopyLink />
            </div>
            <MoreMenu
              changes={
                import.meta.env.DEV
                  ? {
                      open: changesOpen,
                      count: changeItems.length,
                      toggle: () => toggleDock('changes'),
                    }
                  : null
              }
              comments={
                import.meta.env.DEV
                  ? {
                      open: commentsOpen,
                      count: commentList.length,
                      toggle: () => toggleDock('comments'),
                    }
                  : null
              }
            />

            {/* The document browser normally carries this. A viewer mounted with
            `showDocBrowser: false` never shows that shell, and without it a
            reader has no way to change the theme at all. */}
            {!appConfig.build.showDocBrowser && <ThemeToggle />}

            <Menu
              className="w-[300px] p-1.5"
              trigger={(props) => (
                <button
                  type="button"
                  disabled={download !== null}
                  aria-label={download ? undefined : t('Download')}
                  title={t('Download')}
                  className="flex flex-none items-center gap-1.5 whitespace-nowrap rounded-md bg-primary px-2.5 py-1.5 text-primary-foreground text-xs transition-opacity hover:opacity-90 disabled:opacity-70 aria-expanded:opacity-90"
                  {...props}
                >
                  {download ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : downloaded ? (
                    <Check className="size-3.5" />
                  ) : (
                    <Download className="size-3.5" />
                  )}
                  {download ? (
                    `${t(DOWNLOAD_LABEL[download.format])} ${Math.round(download.percent)}%`
                  ) : (
                    <span className="hidden md:inline">{t('Download')}</span>
                  )}
                </button>
              )}
            >
              {(close) => (
                <>
                  {/* Which pages, before which format. A reader who picks PDF and
                    then discovers they exported forty pages has already waited
                    for all forty. */}
                  <PageChoice
                    selection={selection}
                    custom={customRange}
                    currentPage={currentPage}
                    total={pages.length}
                    onSelection={setSelection}
                    onCustom={setCustomRange}
                  />
                  {DOWNLOAD_GROUPS.map((group) => (
                    <fieldset key={group.label}>
                      <legend className={MENU_LABEL}>{t(group.label)}</legend>
                      {group.formats.map(({ format, label, hint, ext, icon: Icon }) => (
                        <MenuItem
                          key={format}
                          disabled={!chosenPages.valid}
                          onClick={() => {
                            close();
                            void runDownload(format);
                          }}
                        >
                          <Icon className="size-4 flex-none text-muted-foreground" />
                          <span className="min-w-0 flex-1">
                            <span className="block font-medium">{t(label)}</span>
                            <span className="block truncate text-[10.5px] text-muted-foreground">
                              {t(hint)}
                            </span>
                          </span>
                          <span className="flex-none font-mono text-[10px] text-muted-foreground">
                            {ext}
                          </span>
                        </MenuItem>
                      ))}
                    </fieldset>
                  ))}
                </>
              )}
            </Menu>
          </div>
        </header>

        {/* Positioned: below md the right dock floats over the pages from here. */}
        <div className="relative flex min-h-0 flex-1">
          <DocSidebar
            docId={docId ?? ''}
            pages={pages}
            geometry={geometry}
            design={doc.design}
            lang={pageLang(doc.meta)}
            currentPage={currentPage}
            entries={outline}
            activeId={activeOutlineId}
            onSelectPage={scrollToPage}
            onSelectEntry={scrollToEntry}
            {...(changesOpen ? { changedPages } : {})}
            {...(commentsOpen ? { commentPages } : {})}
          />
          <div className="relative flex min-w-0 flex-1">
            <div
              ref={scrollRef}
              data-od-viewer
              className="relative min-w-0 flex-1 overflow-auto bg-canvas md:my-2 md:mr-2 md:rounded-xl md:border md:border-border"
            >
              <div
                ref={pagesRef}
                data-od-view={viewMode}
                className={cn(
                  viewMode === 'continuous' && 'flex flex-col items-center',
                  // Facing pages as a bound document is read: page 1 alone on
                  // the right, then 2–3, 4–5.
                  viewMode === 'spread' && 'grid justify-center [&>:first-child]:col-start-2',
                  // A contact sheet: columns that line up, the last row starting
                  // under the first sheet rather than centred in the gap.
                  viewMode === 'grid' && 'grid content-start justify-center',
                )}
                style={{
                  gap: PAGE_GAP,
                  padding: `${GUTTER}px ${GUTTER}px ${GUTTER * 1.5}px`,
                  ...(viewMode === 'spread'
                    ? { gridTemplateColumns: `repeat(2, ${geometry.width * scale}px)` }
                    : viewMode === 'grid'
                      ? { gridTemplateColumns: `repeat(auto-fill, ${geometry.width * scale}px)` }
                      : {}),
                }}
              >
                {pages.map((page, index) => (
                  <PageFrame
                    key={page.key}
                    index={index}
                    total={pages.length}
                    geometry={page.geometry ?? geometry}
                    scale={scale}
                    design={doc.design}
                    lang={pageLang(doc.meta)}
                    watermark={doc.meta?.watermark}
                  >
                    {page.content}
                  </PageFrame>
                ))}
              </div>
            </div>
            {commentsOpen && scrollRef.current && (
              <CommentsOverlay
                container={scrollRef.current}
                comments={commentList}
                activeId={activeComment}
              />
            )}
            {changesOpen && scrollRef.current && (
              <ChangesOverlay
                container={scrollRef.current}
                items={changeItems}
                activeId={activeChange}
              />
            )}
            {import.meta.env.DEV && docId && (
              <EditSaveCard
                textCount={textPending}
                controlsRef={editControlsRef}
                onShownChange={setCardShown}
                onUnsavedChange={setUnsaved}
              />
            )}
            {agentActivity && (
              // Over the pages, not in their scroll: the ring and the pill stay put
              // while the reader scrolls through what the agent writes.
              <div
                data-agent-provider={agentActivity.provider}
                className="pointer-events-none absolute inset-0 md:my-2 md:mr-2 md:rounded-xl [&_button]:pointer-events-auto"
              >
                <AgentPresence activity={agentActivity} revision={pages} />
              </div>
            )}
          </div>
          {editing && docId && (
            // Keyed by document: a selection, or an editor carried across a
            // reload by source location, must never follow into another
            // document where the same line:column is something else entirely.
            <Inspector
              key={docId}
              docId={docId}
              containerRef={scrollRef}
              panelHidden={dock !== null}
              onPick={pickElement}
              commentFirst={commentFirst}
              picking={picking}
              onCancelPick={cancelPick}
              quiet={cardShown}
              onExit={() => setEditing(false)}
              exitRef={leaveEditRef}
              controlsRef={editControlsRef}
              onPendingChange={setTextPending}
              onSelectionChange={setPickedElement}
            />
          )}
          {designOpen && <DesignPanel onClose={closeDock} />}
          {agentOpen && (
            <AgentDockFrame>
              <AgentPanel context={agentContext} onClose={closeDock} />
            </AgentDockFrame>
          )}
          {commentsOpen && docId && (
            <CommentsPanel
              docId={docId}
              state={comments.state}
              placement={commentPlacement}
              excerpts={
                new Map(
                  commentList.map((comment) => {
                    const el =
                      scrollRef.current && comment.loc
                        ? elementsAtLoc(scrollRef.current, comment.loc)[0]
                        : undefined;
                    const text = (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
                    return [comment.id, text.length > 90 ? `${text.slice(0, 89)}…` : text];
                  }),
                )
              }
              activeId={activeComment}
              onSelect={selectComment}
              onResolve={comments.resolve}
              onNew={startComment}
              picking={picking}
              onClose={closeDock}
              {...(agentStatus.connected && agentStatus.providerName
                ? {
                    agentName: agentStatus.providerName,
                    onApplyWithAgent: () => requestAgent({ text: applyCommentsPrompt(docId) }),
                  }
                : {})}
            />
          )}
          {changesOpen && (
            <ChangesPanel
              state={changes.state}
              items={changeItems}
              placement={placement}
              since={changes.since}
              revisions={changes.revisions}
              activeId={activeChange}
              onSince={changes.setSince}
              onSelect={selectChange}
              onRevert={changes.revert}
              onClose={closeDock}
            />
          )}
        </div>
      </div>
    </CommandPaletteProvider>
  );

  // The design panel writes back to source through the dev server, so it only
  // exists while `open-doc dev` is running. The history is per document: an
  // undo step from one must never replay onto another.
  if (!import.meta.env.DEV || !docId) return view;
  return (
    <HistoryProvider key={docId}>
      <DesignProvider docId={docId}>{view}</DesignProvider>
    </HistoryProvider>
  );
}

/**
 * 全部／此頁／自訂 —— 和列印對話框問的是同一件事，因為那是使用者已經會的問法。
 *
 * 自訂欄位只在被選中時出現。三個選項配一個永遠佔著位置的空欄位，會讓人以為那是
 * 必填的。
 */
const MENU_LABEL = 'px-2 pt-2 pb-1 text-[10px] text-muted-foreground uppercase tracking-wide';

function PageChoice({
  selection,
  custom,
  currentPage,
  total,
  onSelection,
  onCustom,
}: {
  selection: PageSelection;
  custom: string;
  currentPage: number;
  total: number;
  onSelection: (selection: PageSelection) => void;
  onCustom: (text: string) => void;
}) {
  const t = useT();
  const rangeRef = useRef<HTMLInputElement>(null);
  const options = [
    { kind: 'all' as const, label: t('All'), count: total },
    { kind: 'current' as const, label: t('This page'), count: currentPage },
    { kind: 'custom' as const, label: t('Range'), count: null },
  ];
  const current =
    selection.kind === 'custom' ? { kind: 'custom' as const, text: custom } : selection;
  const pages = resolveSelection(current, total, currentPage);

  // Choosing a range is choosing to type one.
  useEffect(() => {
    if (selection.kind === 'custom') rangeRef.current?.focus();
  }, [selection.kind]);

  const summary =
    pages === null
      ? selection.kind === 'custom' && custom.trim() !== ''
        ? t('No such pages — this document has {total}', { total })
        : t('Type pages, like 1-3, 6')
      : selection.kind === 'all'
        ? total === 1
          ? t('All 1 page')
          : t('All {count} pages', { count: total })
        : pages.length === 1
          ? t('Page {pages} · 1 page', { pages: formatPages(pages) })
          : t('Pages {pages} · {count} pages', {
              pages: formatPages(pages),
              count: pages.length,
            });

  return (
    <fieldset className="border-border border-b pb-2">
      <legend className={MENU_LABEL}>{t('Pages')}</legend>
      {/* One row of equal segments; labels never wrap, so a two-word option
          doesn't stand taller than its neighbours. */}
      <div
        role="radiogroup"
        aria-label={t('Pages to download')}
        className="mx-1 grid grid-cols-3 gap-0.5 rounded-md bg-muted p-0.5"
      >
        {options.map((option) => {
          const active = selection.kind === option.kind;
          return (
            <button
              key={option.kind}
              type="button"
              aria-pressed={active}
              onClick={(event) => {
                event.stopPropagation();
                onSelection(
                  option.kind === 'custom'
                    ? { kind: 'custom', text: custom }
                    : { kind: option.kind },
                );
              }}
              className={cn(
                'flex h-7 items-center justify-center gap-1 whitespace-nowrap rounded px-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground',
                active && 'bg-background text-foreground shadow-sm',
              )}
            >
              {option.label}
              {option.count !== null && (
                <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                  {option.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {selection.kind === 'custom' && (
        <input
          ref={rangeRef}
          value={custom}
          onChange={(event) => onCustom(event.target.value)}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
          placeholder="1-3, 6"
          aria-label={t('Page range')}
          aria-invalid={pages === null && custom.trim() !== ''}
          aria-describedby="od-download-pages"
          className="mx-1 mt-1.5 h-7 w-[calc(100%-0.5rem)] rounded border border-border bg-background px-2 font-mono text-[11px] outline-none placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-primary/30 aria-invalid:border-foreground/60"
        />
      )}
      <p
        id="od-download-pages"
        aria-live="polite"
        className="px-2 pt-1.5 text-[10.5px] text-muted-foreground"
      >
        {summary}
      </p>
    </fieldset>
  );
}

/**
 * 頁碼既是顯示也是輸入。
 *
 * 只在編輯時才變成受控欄位：一直受控的話，讀者捲動時每一次頁碼更新都會把游標推
 * 回去，打到一半的數字就消失了。
 */
function PageJump({
  page,
  total,
  onJump,
}: {
  page: number;
  total: number;
  onJump: (page: number) => void;
}) {
  const t = useT();
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (raw: string) => {
    const wanted = Number(raw.replace(/[０-９]/g, (d) => String(d.charCodeAt(0) - 0xff10)));
    setDraft(null);
    if (!Number.isFinite(wanted) || wanted < 1) return;
    onJump(Math.min(total, Math.round(wanted)));
  };

  return (
    <span className="flex items-center whitespace-nowrap font-mono text-muted-foreground text-xs tabular-nums">
      {/* A bordered field, not bare digits: a number that looks like a label
          reads as one, and nobody thinks to type into it. */}
      <input
        value={draft ?? String(page)}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => {
          setDraft(String(page));
          event.target.select();
        }}
        onBlur={(event) => commit(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.blur();
          }
          if (event.key === 'Escape') {
            setDraft(null);
            event.currentTarget.blur();
          }
        }}
        aria-label={t('Page number, {total} pages', { total })}
        title={t('Go to page')}
        inputMode="numeric"
        className={FIELD_CLASS}
        style={{ width: `${Math.max(2, String(total).length) + 2}ch` }}
      />
      <span className="px-1">/</span>
      <span>{total}</span>
    </span>
  );
}

const FIELD_CLASS =
  'h-6 rounded border border-border bg-background px-1 text-center text-foreground outline-none transition-colors hover:border-muted-foreground/50 focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-primary/30';

function Divider() {
  return <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />;
}

const ZOOM_PRESETS = [50, 75, 100, 125, 150, 200];

/**
 * The zoom as a field you can type into, with the fits and common sizes one
 * menu away. It replaces a read-only percentage beside three icon buttons —
 * fit width, fit page, and actual size — the last of which did exactly what
 * clicking the percentage already did.
 */
function ZoomControl({
  scale,
  fit,
  onStep,
  onSet,
  onFit,
}: {
  scale: number;
  /** The fit in force, or null once the reader has set a size by hand. */
  fit: 'auto' | 'fit-width' | 'fit-page' | null;
  onStep: (delta: number) => void;
  onSet: (scale: number) => void;
  onFit: (mode: 'fit-width' | 'fit-page') => void;
}) {
  const t = useT();
  const [draft, setDraft] = useState<string | null>(null);
  const percent = Math.round(scale * 100);

  const commit = (raw: string) => {
    setDraft(null);
    const digits = raw.replace(/[０-９]/g, (d) => String(d.charCodeAt(0) - 0xff10));
    const wanted = Number.parseFloat(digits.replace(/[%\s]/g, ''));
    if (Number.isFinite(wanted) && wanted > 0) onSet(wanted / 100);
  };

  return (
    <div className="flex items-center gap-0.5">
      <IconButton label={t('Zoom out')} onClick={() => onStep(-0.1)}>
        <Minus className="size-3.5" />
      </IconButton>
      <input
        value={draft ?? `${percent}%`}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => {
          setDraft(String(percent));
          requestAnimationFrame(() => event.target.select());
        }}
        onBlur={(event) => commit(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.blur();
          }
          if (event.key === 'Escape') {
            setDraft(null);
            event.currentTarget.blur();
          }
        }}
        aria-label={t('Zoom level, percent')}
        title={t('Type a zoom level')}
        inputMode="decimal"
        className={cn(FIELD_CLASS, 'w-[6ch] font-mono text-xs tabular-nums')}
      />
      <IconButton label={t('Zoom in')} onClick={() => onStep(0.1)}>
        <Plus className="size-3.5" />
      </IconButton>
      <Menu
        placement="bottom-start"
        trigger={(props) => (
          <button
            type="button"
            aria-label={t('Zoom options')}
            title={t('Zoom options')}
            className="flex h-6 w-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground aria-expanded:bg-accent aria-expanded:text-foreground"
            {...props}
          >
            <ChevronDown className="size-3.5" />
          </button>
        )}
      >
        {(close) => (
          <>
            <MenuItem
              active={fit === 'fit-width'}
              onClick={() => {
                onFit('fit-width');
                close();
              }}
            >
              <MoveHorizontal className="size-3.5" />
              {t('Fit width')}
            </MenuItem>
            <MenuItem
              active={fit === 'fit-page'}
              onClick={() => {
                onFit('fit-page');
                close();
              }}
            >
              <MoveVertical className="size-3.5" />
              {t('Fit page')}
            </MenuItem>
            <div aria-hidden className="my-1 h-px bg-border" />
            {ZOOM_PRESETS.map((value) => (
              <MenuItem
                key={value}
                active={fit === null && percent === value}
                onClick={() => {
                  onSet(value / 100);
                  close();
                }}
              >
                <span className="w-3.5" />
                {value === 100 ? t('Actual size (100%)') : `${value}%`}
              </MenuItem>
            ))}
          </>
        )}
      </Menu>
    </div>
  );
}

/** The page as it is — document, and the reader's place in it — on the clipboard. */
type DockToggle = { open: boolean; count: number; toggle: () => void } | null;

/** Below sm the header has no room for Changes, Comments and Copy link; they live here. */
function MoreMenu({ changes, comments }: { changes: DockToggle; comments: DockToggle }) {
  const t = useT();
  const item = 'size-4 flex-none text-muted-foreground';
  return (
    <div className="sm:hidden">
      <Menu
        className="w-48 p-1.5"
        trigger={(props) => (
          <button
            type="button"
            aria-label={t('More')}
            title={t('More')}
            className="flex size-8 flex-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground aria-expanded:bg-accent aria-expanded:text-foreground"
            {...props}
          >
            <Ellipsis className="size-4" />
          </button>
        )}
      >
        {(close) => (
          <>
            {changes && (
              <MenuItem
                active={changes.open}
                onClick={() => {
                  close();
                  changes.toggle();
                }}
              >
                <GitCompare className={item} />
                <span className="flex-1">{t('Changes')}</span>
                {changes.count > 0 && (
                  <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                    {changes.count}
                  </span>
                )}
              </MenuItem>
            )}
            {comments && (
              <MenuItem
                active={comments.open}
                onClick={() => {
                  close();
                  comments.toggle();
                }}
              >
                <MessageSquare className={item} />
                <span className="flex-1">{t('Comments')}</span>
                {comments.count > 0 && (
                  <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                    {comments.count}
                  </span>
                )}
              </MenuItem>
            )}
            <MenuItem
              onClick={() => {
                close();
                const href = window.location.href;
                void copyText(href).then(
                  (ok) => ok || toast.error(t('Copying is blocked here'), { description: href }),
                );
              }}
            >
              <Link2 className={item} />
              <span className="flex-1">{t('Copy link')}</span>
            </MenuItem>
          </>
        )}
      </Menu>
    </div>
  );
}

function CopyLink() {
  const t = useT();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={copied ? t('Link copied') : t('Copy link')}
      title={t('Copy link')}
      onClick={async () => {
        const href = window.location.href;
        if (!(await copyText(href))) {
          toast.error(t('Copying is blocked here'), { description: href });
          return;
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      {copied ? <Check className="size-4" /> : <Link2 className="size-4" />}
    </button>
  );
}

function IconButton({
  label,
  onClick,
  active = false,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={onClick}
      className={cn(
        'flex size-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
        active && 'bg-accent text-foreground',
      )}
    >
      {children}
    </button>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid h-screen place-items-center bg-background text-center text-foreground">
      <div>{children}</div>
    </div>
  );
}

function BackLink() {
  const t = useT();
  const className = 'mt-4 inline-block text-muted-foreground text-xs underline';
  return appConfig.home === undefined ? (
    <Link to="/" className={className}>
      {t('Back to documents')}
    </Link>
  ) : (
    <a href={appConfig.home} className={className}>
      {t('Back to workspace')}
    </a>
  );
}
