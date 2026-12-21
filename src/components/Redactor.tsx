import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useApp } from '../context/AppContext';
import { findSensitiveInLines, findTermInLines, type Box, type LineMap } from '../lib/detect';
import { formatBytes, isUsableRect, makeRect, pointerToNormalized, type Rect } from '../lib/geometry';
import { LoadedPdf, bytesFromFile, downloadPdf, exportRedactedPdf } from '../lib/pdf';
import {
  addWithoutDuplicates,
  initialRedactionState,
  redactionReducer,
  type Redaction,
  type RedactionSource,
} from '../lib/redactions';

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function LockIcon({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden="true">
      <rect x="4.2" y="8.6" width="11.6" height="8.2" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.8 8.6V6.4a3.2 3.2 0 016.4 0v2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
      <path d="M7 4.5h12.2l5.8 5.8V27.5H7z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M19.2 4.5v5.8H25" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <rect x="10.5" y="18.5" width="11" height="3" rx="1" fill="currentColor" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d="M4 10h11M11 5.5l4.5 4.5-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

interface ScanFinding {
  page: number;
  box: Box;
  label: string;
  type: string;
  value: string;
}

export function Redactor() {
  const { licenseStatus, openCheckout, config } = useApp();
  const isPro = licenseStatus === 'pro';
  const freePageLimit = config?.freePageLimit ?? 2;

  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [fileSize, setFileSize] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [history, dispatch] = useReducer(redactionReducer, undefined, initialRedactionState);
  const redactions = history.present;
  const redactionsRef = useRef(redactions);
  const [draft, setDraft] = useState<Rect | null>(null);
  const [working, setWorking] = useState<'scan' | 'search' | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportLabel, setExportLabel] = useState('');
  const [rendering, setRendering] = useState(false);
  const [viewerWidth, setViewerWidth] = useState(0);
  const [term, setTerm] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const canvasHolderRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const drawStartRef = useRef<{ x: number; y: number } | null>(null);
  const draftRef = useRef<Rect | null>(null);
  const linesCacheRef = useRef<LineMap[][] | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 5000);
  }, []);

  useEffect(() => {
    redactionsRef.current = redactions;
  }, [redactions]);

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    },
    [],
  );

  useEffect(
    () => () => {
      if (pdf) void pdf.close();
    },
    [pdf],
  );

  useEffect(() => {
    const element = viewerRef.current;
    if (!element) return;
    const measure = () => setViewerWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [pdf]);

  const pageMeta = pdf ? pdf.pages[pageNumber - 1] : null;
  const fitScale = useMemo(() => {
    if (!pageMeta || !viewerWidth) return 1;
    return Math.min(1.3, Math.max(0.35, (viewerWidth - 40) / pageMeta.width));
  }, [pageMeta, viewerWidth]);
  const displayScale = fitScale * zoom;
  const displayWidth = pageMeta ? Math.round(pageMeta.width * displayScale) : 0;
  const displayHeight = pageMeta ? Math.round(pageMeta.height * displayScale) : 0;

  useEffect(() => {
    if (!pdf || !pageMeta || displayWidth <= 0 || displayHeight <= 0) return;
    let cancelled = false;
    setRendering(true);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const renderScale = Math.max(0.1, (displayWidth / pageMeta.width) * dpr);
    pdf
      .renderPage(pageNumber, renderScale)
      .then((canvas) => {
        if (cancelled) {
          canvas.width = 0;
          canvas.height = 0;
          return;
        }
        canvas.className = 'pdf-canvas';
        canvas.style.width = `${displayWidth}px`;
        canvas.style.height = `${displayHeight}px`;
        canvasHolderRef.current?.replaceChildren(canvas);
        setRendering(false);
      })
      .catch(() => {
        if (cancelled) return;
        setRendering(false);
        setError('This page could not be rendered. Try reopening the PDF.');
      });
    return () => {
      cancelled = true;
    };
  }, [pdf, pageMeta, pageNumber, displayWidth, displayHeight]);

  const pageRedactions = useMemo(
    () => redactions.filter((redaction) => redaction.page === pageNumber),
    [redactions, pageNumber],
  );

  function commit(updater: Redaction[] | ((current: Redaction[]) => Redaction[])) {
    dispatch({ type: 'commit', updater });
  }

  function clearDocumentState() {
    dispatch({ type: 'reset' });
    linesCacheRef.current = null;
    setPageNumber(1);
    setZoom(1);
    setDraft(null);
    draftRef.current = null;
    drawStartRef.current = null;
    setTerm('');
    setWorking(null);
    setExporting(false);
    setExportLabel('');
    setError(null);
    setToast(null);
  }

  async function openFile(file: File) {
    if (loading) return;
    setError(null);
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please choose a PDF file.');
      return;
    }
    if (file.size === 0) {
      setError('That file is empty. Choose another PDF.');
      return;
    }
    if (file.size > 150 * 1024 * 1024) {
      setError('That PDF is larger than 150 MB. Choose a smaller file.');
      return;
    }
    setLoading(true);
    try {
      const bytes = await bytesFromFile(file);
      const loaded = await LoadedPdf.load(file.name, bytes);
      await pdf?.close();
      clearDocumentState();
      setFileSize(file.size);
      setPdf(loaded);
    } catch (caught) {
      const name = caught instanceof Error ? caught.name : '';
      if (name === 'PasswordException') {
        setError('This PDF is password-protected. Remove its password, then try again.');
      } else if (name === 'InvalidPDFException') {
        setError('That file does not look like a valid PDF.');
      } else if (caught instanceof Error && caught.message.includes('worker')) {
        setError('The PDF engine could not start. Refresh the page and try again.');
      } else {
        setError('We could not open that PDF. It may be damaged or password-protected.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadSample() {
    if (loading) return;
    setError(null);
    try {
      const response = await fetch('/sample-bank-statement.pdf');
      if (!response.ok) throw new Error('Sample unavailable');
      const blob = await response.blob();
      await openFile(new File([blob], 'sample-bank-statement.pdf', { type: 'application/pdf' }));
    } catch {
      setError('The sample PDF could not be loaded. Choose a PDF from your device instead.');
    }
  }

  async function resetDocument() {
    if (exporting) return;
    await pdf?.close();
    setPdf(null);
    setFileSize(0);
    clearDocumentState();
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function getAllLines(): Promise<LineMap[][]> {
    if (!pdf) return [];
    if (!linesCacheRef.current) linesCacheRef.current = await pdf.getAllPageLines();
    return linesCacheRef.current;
  }

  async function handleScan() {
    if (!pdf || working || exporting) return;
    setWorking('scan');
    setError(null);
    try {
      const lines = await getAllLines();
      const findings: ScanFinding[] = [];
      lines.forEach((pageLines, pageIndex) => {
        for (const finding of findSensitiveInLines(pageLines)) {
          findings.push({
            page: pageIndex + 1,
            box: finding.box,
            label: finding.label,
            type: finding.type,
            value: finding.value,
          });
        }
      });
      if (findings.length === 0) {
        showToast('No structured identifiers were found in this PDF’s text layer. Try manual boxes or search.');
        return;
      }
      if (!isPro) {
        openCheckout(
          `We found ${findings.length} likely sensitive item${
            findings.length === 1 ? '' : 's'
          } in this document. Pro finds and redacts them all in one click.`,
        );
        return;
      }
      const additions: Redaction[] = findings.map((finding) => ({
        id: makeId(),
        page: finding.page,
        ...finding.box,
        label: finding.label,
        source: 'auto',
      }));
      const current = redactionsRef.current;
      const next = addWithoutDuplicates(current, additions);
      const added = next.length - current.length;
      if (added > 0) {
        redactionsRef.current = next;
        commit(next);
      }
      setPageNumber(findings[0].page);
      showToast(
        added > 0
          ? `Added ${added} automatic redaction${added === 1 ? '' : 's'}. Review every page before exporting.`
          : 'Those items were already marked. Review the boxes on the page.',
      );
    } catch {
      setError('Could not scan this PDF. Try again, or use manual redaction boxes.');
    } finally {
      setWorking(null);
    }
  }

  async function handleTermSubmit(event: FormEvent) {
    event.preventDefault();
    if (!pdf || working || exporting) return;
    const query = term.trim();
    if (query.length < 2) {
      showToast('Enter at least two characters to redact.');
      return;
    }
    if (!isPro) {
      openCheckout(
        'Redact every mention of a name, address, or account number across every page with Pro.',
      );
      return;
    }
    setWorking('search');
    setError(null);
    try {
      const lines = await getAllLines();
      const boxes: Array<{ page: number; box: Box }> = [];
      lines.forEach((pageLines, pageIndex) => {
        for (const box of findTermInLines(pageLines, query)) {
          boxes.push({ page: pageIndex + 1, box });
        }
      });
      if (boxes.length === 0) {
        showToast(`No matches for “${query}” in this PDF’s text layer.`);
        return;
      }
      const additions: Redaction[] = boxes.map(({ page, box }) => ({
        id: makeId(),
        page,
        ...box,
        label: `“${query.length > 28 ? `${query.slice(0, 25)}…` : query}”`,
        source: 'term',
      }));
      const current = redactionsRef.current;
      const next = addWithoutDuplicates(current, additions);
      const added = next.length - current.length;
      if (added > 0) {
        redactionsRef.current = next;
        commit(next);
      }
      setPageNumber(boxes[0].page);
      setTerm('');
      showToast(
        added > 0
          ? `Redacted ${added} match${added === 1 ? '' : 'es'} for “${query}”.`
          : `All matches for “${query}” are already marked.`,
      );
    } catch {
      setError('Could not search this PDF. Try again.');
    } finally {
      setWorking(null);
    }
  }

  function removeRedaction(id: string) {
    commit((current) => current.filter((redaction) => redaction.id !== id));
  }

  function goToPage(nextPage: number) {
    if (!pdf) return;
    const clamped = Math.min(pdf.pageCount, Math.max(1, nextPage));
    if (clamped === pageNumber) return;
    drawStartRef.current = null;
    draftRef.current = null;
    setDraft(null);
    setPageNumber(clamped);
  }

  function changeZoom(direction: 1 | -1) {
    setZoom((current) =>
      Math.min(2.4, Math.max(0.6, Math.round((current + direction * 0.1) * 10) / 10)),
    );
  }

  function handleOverlayPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const point = pointerToNormalized(event.clientX, event.clientY, rect);
    drawStartRef.current = point;
    const initial = { x: point.x, y: point.y, w: 0, h: 0 };
    draftRef.current = initial;
    setDraft(initial);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort; drafting still works while the pointer stays over the page.
    }
  }

  function handleOverlayPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const start = drawStartRef.current;
    if (!start) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const point = pointerToNormalized(event.clientX, event.clientY, rect);
    const next = makeRect(start.x, start.y, point.x, point.y);
    draftRef.current = next;
    setDraft(next);
  }

  function finishDraft(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drawStartRef.current) return;
    const rect = draftRef.current;
    drawStartRef.current = null;
    draftRef.current = null;
    setDraft(null);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Capture might already be released after a pointercancel.
    }
    if (!rect || !isUsableRect(rect)) return;
    commit((current) => [
      ...current,
      { id: makeId(), page: pageNumber, ...rect, source: 'manual' as RedactionSource },
    ]);
  }

  function cancelDraft(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drawStartRef.current) return;
    drawStartRef.current = null;
    draftRef.current = null;
    setDraft(null);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Nothing to release.
    }
  }

  async function handleExport() {
    if (!pdf || exporting) return;
    if (redactions.length === 0) {
      showToast('Add at least one redaction box before exporting.');
      return;
    }
    if (!isPro && pdf.pageCount > freePageLimit) {
      openCheckout(
        `Free exports cover documents up to ${freePageLimit} pages. This PDF has ${pdf.pageCount} pages. Pro exports every page in one flattened file.`,
      );
      return;
    }
    setExporting(true);
    setError(null);
    setExportLabel('Preparing…');
    try {
      const bytes = await exportRedactedPdf(pdf, redactions, {
        scale: 2,
        jpegQuality: 0.92,
        onProgress: (done, total) => {
          setExportLabel(done < total ? `Securing page ${done + 1} of ${total}…` : 'Finishing…');
        },
      });
      downloadPdf(bytes, pdf.fileName);
      showToast(
        `Redacted PDF downloaded. ${redactions.length} redaction${
          redactions.length === 1 ? '' : 's'
        } permanently burned in.`,
      );
    } catch {
      setError('Export failed. Try a smaller PDF or close some tabs and try again.');
    } finally {
      setExporting(false);
      setExportLabel('');
    }
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!loading) setDragOver(true);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    if (loading) return;
    const file = event.dataTransfer.files?.[0];
    if (file) void openFile(file);
  }

  const totalCount = redactions.length;
  const freeOrProLabel = isPro ? 'Pro unlocked' : `Free plan · PDFs up to ${freePageLimit} pages`;

  if (!pdf) {
    return (
      <div className="redactor-empty">
        <div className="redactor-empty-copy">
          <p className="eyebrow">PRIVATE PDF REDACTION</p>
          <h1>
            Black out anything.
            <br />
            <em>Upload nothing.</em>
          </h1>
          <p className="empty-lede">
            Redact bank statements, IDs, and contracts right in your browser. Nothing is sent to a
            server — not the file, not the text, not a page image.
          </p>
          <div
            className={`dropzone${dragOver ? ' is-over' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            data-testid="dropzone"
          >
            <div className="drop-icon">
              <FileIcon />
            </div>
            <div>
              <strong>Drop a PDF here</strong>
              <span>or choose one from your device</span>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
            >
              {loading ? 'Opening PDF…' : 'Choose a PDF'}
            </button>
            <input
              ref={fileInputRef}
              className="sr-only"
              type="file"
              accept="application/pdf,.pdf"
              aria-label="Choose a PDF"
              data-testid="pdf-input"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void openFile(file);
                event.target.value = '';
              }}
            />
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="empty-links">
            <button type="button" className="text-button" onClick={() => void loadSample()} disabled={loading}>
              Try a sample bank statement
            </button>
            <span className="privacy-inline">
              <LockIcon /> Processing stays on this device
            </span>
          </div>
          <div className="empty-plan-note">
            {freeOrProLabel} · no account · no watermark ·{' '}
            {isPro ? (
              <span>lifetime license active</span>
            ) : (
              <button type="button" className="text-button" onClick={() => openCheckout()}>
                Unlock unlimited pages for $19
              </button>
            )}
          </div>
        </div>
        <div className="empty-art" aria-hidden="true">
          <div className="mock-sheet mock-sheet-back" />
          <div className="mock-sheet mock-sheet-front">
            <div className="mock-head">
              <span>MONTHLY STATEMENT</span>
              <span>PAGE 1 / 4</span>
            </div>
            <div className="mock-title-line" />
            <div className="mock-row">
              <span className="mock-label-line w40" />
              <span className="mock-redact-line w32" />
            </div>
            <div className="mock-row">
              <span className="mock-label-line w55" />
              <span className="mock-redact-line w26" />
            </div>
            <div className="mock-table">
              <div className="mock-table-head" />
              {[42, 60, 34, 50, 46, 58, 38].map((width, index) => (
                <div className="mock-table-row" key={index}>
                  <span className="mock-label-line" style={{ width: `${width}%` }} />
                  <span className="mock-value-line" />
                </div>
              ))}
            </div>
            <div className="mock-row mock-total">
              <span className="mock-label-line w26" />
              <span className="mock-redact-line w22" />
            </div>
          </div>
          <div className="float-card float-card-top">
            <span className="float-dot" />
            <div>
              <strong>0 bytes uploaded</strong>
              <span>your file never leaves this tab</span>
            </div>
          </div>
          <div className="float-card float-card-bottom">
            <span className="float-check">✓</span>
            <div>
              <strong>Flattened on export</strong>
              <span>no hidden text under the boxes</span>
            </div>
          </div>
        </div>
        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="redactor-editor">
      <div className="editor-topbar">
        <div className="file-meta">
          <span className="file-icon">
            <FileIcon />
          </span>
          <div>
            <strong data-testid="file-name">{pdf.fileName}</strong>
            <span>
              {pdf.pageCount} page{pdf.pageCount === 1 ? '' : 's'} · {formatBytes(fileSize)} · processed
              locally
            </span>
          </div>
        </div>
        <div className="editor-topbar-actions">
          {isPro ? (
            <span className="pill pill-pro">
              <span className="pro-dot" /> Pro unlocked
            </span>
          ) : (
            <button type="button" className="btn btn-small btn-primary" onClick={() => openCheckout()}>
              Unlock Pro — $19
            </button>
          )}
          <button
            type="button"
            className="btn btn-small btn-ghost"
            onClick={() => void resetDocument()}
            disabled={exporting}
          >
            New file
          </button>
        </div>
      </div>

      <div className="editor-layout">
        <aside className="editor-side">
          <section className="tool-card">
            <h2>Redact text everywhere</h2>
            <p>Type a name, address, or account number. Every exact match across all pages gets a box.</p>
            <form className="term-form" onSubmit={handleTermSubmit}>
              <label className="sr-only" htmlFor="redact-term">
                Text to redact on every page
              </label>
              <input
                id="redact-term"
                type="text"
                placeholder="e.g. Jane Doe"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                disabled={working !== null || exporting}
                data-testid="term-input"
              />
              <button type="submit" className="btn btn-small btn-primary" disabled={working !== null || exporting}>
                {working === 'search' ? 'Finding…' : 'Redact all'}
                {!isPro && <LockIcon size={12} />}
              </button>
            </form>
            <button
              type="button"
              className="btn btn-outline btn-wide scan-button"
              onClick={() => void handleScan()}
              disabled={working !== null || exporting}
              data-testid="scan-button"
            >
              {working === 'scan' ? 'Scanning pages…' : 'Find sensitive data'}
              {!isPro && <LockIcon size={12} />}
            </button>
            <p className="tool-hint">
              Detects SSNs, account and routing numbers, card numbers, IBANs, emails, phone numbers,
              and dates of birth in the PDF&apos;s text layer.
            </p>
          </section>

          <section className="tool-card stats-card">
            <h2>Redactions</h2>
            <div className="stat-row">
              <div>
                <strong data-testid="redaction-count">{totalCount}</strong>
                <span>total</span>
              </div>
              <div>
                <strong>{pageRedactions.length}</strong>
                <span>this page</span>
              </div>
            </div>
            <div className="history-buttons">
              <button
                type="button"
                className="btn btn-small btn-ghost"
                onClick={() => dispatch({ type: 'undo' })}
                disabled={history.past.length === 0 || exporting}
              >
                ↶ Undo
              </button>
              <button
                type="button"
                className="btn btn-small btn-ghost"
                onClick={() => dispatch({ type: 'redo' })}
                disabled={history.future.length === 0 || exporting}
              >
                ↷ Redo
              </button>
            </div>
          </section>

          {!isPro ? (
            <section className="upsell-card">
              <p className="eyebrow">REDACTDOCK PRO</p>
              <h2>Need more than 2 pages?</h2>
              <p>One payment of $19 unlocks unlimited pages, automatic detection, and redact-every-match.</p>
              <button type="button" className="btn btn-small btn-primary btn-wide" onClick={() => openCheckout()}>
                Unlock Pro — $19 once
              </button>
            </section>
          ) : (
            <section className="tool-card pro-tip-card">
              <h2>Quick tips</h2>
              <ul className="tip-list">
                <li>Draw a box anywhere on the page to hide something manually.</li>
                <li>Auto-detect works on text; scanned pages can still be redacted by hand.</li>
                <li>Review every page before exporting. A redaction covers everything under its box.</li>
              </ul>
            </section>
          )}
        </aside>

        <section className="editor-viewer" aria-label="PDF workspace">
          <div className="viewer-toolbar">
            <div className="toolbar-group page-controls">
              <button
                type="button"
                className="icon-button"
                onClick={() => goToPage(pageNumber - 1)}
                disabled={pageNumber <= 1}
                aria-label="Previous page"
              >
                ←
              </button>
              <span className="page-indicator" data-testid="page-indicator">
                Page {pageNumber} of {pdf.pageCount}
              </span>
              <button
                type="button"
                className="icon-button"
                onClick={() => goToPage(pageNumber + 1)}
                disabled={pageNumber >= pdf.pageCount}
                aria-label="Next page"
              >
                →
              </button>
            </div>
            <div className="toolbar-group zoom-controls">
              <button
                type="button"
                className="icon-button"
                onClick={() => changeZoom(-1)}
                disabled={zoom <= 0.6}
                aria-label="Zoom out"
              >
                −
              </button>
              <span className="zoom-indicator" aria-label="Zoom level">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                className="icon-button"
                onClick={() => changeZoom(1)}
                disabled={zoom >= 2.4}
                aria-label="Zoom in"
              >
                +
              </button>
            </div>
            <button
              type="button"
              className="btn btn-export"
              onClick={() => void handleExport()}
              disabled={exporting || working !== null || rendering}
              data-testid="export-button"
            >
              {exporting ? exportLabel || 'Preparing…' : 'Export redacted PDF'}
              {!exporting && <ArrowIcon />}
            </button>
          </div>

          <div className="viewer-area" ref={viewerRef}>
            <div className="viewer-helper">
              <span className="helper-swatch" aria-hidden="true" />
              Drag anywhere on the page to black something out. Click a box&apos;s × to remove it.
            </div>
            <div className="viewer-scroll">
              <div
                className="page-frame"
                style={{ width: displayWidth || undefined, height: displayHeight || undefined }}
                data-testid="page-frame"
              >
                <div ref={canvasHolderRef} className="canvas-holder" />
                <div
                  ref={overlayRef}
                  className="redaction-overlay"
                  data-testid="redaction-overlay"
                  onPointerDown={handleOverlayPointerDown}
                  onPointerMove={handleOverlayPointerMove}
                  onPointerUp={finishDraft}
                  onPointerCancel={cancelDraft}
                >
                  {pageRedactions.map((redaction) => (
                    <div
                      key={redaction.id}
                      className="redaction-box"
                      data-testid="redaction-box"
                      data-source={redaction.source}
                      style={{
                        left: `${redaction.x * 100}%`,
                        top: `${redaction.y * 100}%`,
                        width: `${redaction.w * 100}%`,
                        height: `${redaction.h * 100}%`,
                      }}
                      title={redaction.label || 'Redaction'}
                      onPointerDown={(event) => event.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="redaction-remove"
                        aria-label="Remove redaction"
                        onClick={(event) => {
                          event.stopPropagation();
                          removeRedaction(redaction.id);
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {draft && (
                    <div
                      className="redaction-box redaction-draft"
                      style={{
                        left: `${draft.x * 100}%`,
                        top: `${draft.y * 100}%`,
                        width: `${draft.w * 100}%`,
                        height: `${draft.h * 100}%`,
                      }}
                    />
                  )}
                </div>
                {rendering && <div className="page-rendering">Rendering page…</div>}
              </div>
            </div>
            {pdf.pageCount > 1 && pdf.pageCount <= 12 && (
              <div className="page-dots" aria-label="Pages">
                {Array.from({ length: pdf.pageCount }, (_, index) => (
                  <button
                    key={index}
                    type="button"
                    className={`page-dot${pageNumber === index + 1 ? ' is-active' : ''}${
                      redactions.some((redaction) => redaction.page === index + 1) ? ' has-marks' : ''
                    }`}
                    onClick={() => goToPage(index + 1)}
                    aria-label={`Go to page ${index + 1}`}
                    aria-current={pageNumber === index + 1 ? 'page' : undefined}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="viewer-footer-note">
            <LockIcon />
            <span>
              Rendering and export happen in this tab. Exported pages are rebuilt as images with your
              boxes burned in, so hidden text and metadata are left behind.
            </span>
          </div>
        </section>
      </div>
      {error && (
        <div className="editor-error" role="alert">
          {error}
          <button type="button" className="text-button" onClick={() => setError(null)}>
            Dismiss
          </button>
        </div>
      )}
      {toast && (
        <div className="toast" role="status" data-testid="toast">
          {toast}
        </div>
      )}
    </div>
  );
}
