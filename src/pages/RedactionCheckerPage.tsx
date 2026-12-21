import { useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { SiteFooter, SiteHeader } from '../components/SiteChrome';
import { summarizePdfText, type PdfTextSummary } from '../lib/checker';
import { LoadedPdf } from '../lib/pdf';
import { Link } from '../lib/router';

type CheckState =
  | { status: 'idle' }
  | { status: 'checking'; name: string }
  | { status: 'done'; name: string; size: number; summary: PdfTextSummary }
  | { status: 'error'; message: string };

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function RedactionCheckerPage() {
  const [state, setState] = useState<CheckState>({ status: 'idle' });
  const [isOver, setIsOver] = useState(false);
  const [sampleLoading, setSampleLoading] = useState(false);
  const runId = useRef(0);

  useEffect(() => {
    document.title = 'PDF Redaction Checker — Is Your Redaction Real? | RedactDock';
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute(
        'content',
        'Check whether a PDF still contains selectable text after redaction. Free, in-browser, no upload. Learn what a black box hides and what it leaves behind.',
      );
    }
    return () => {
      runId.current += 1;
    };
  }, []);

  async function checkFile(file: File | undefined) {
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setState({ status: 'error', message: 'Please choose a PDF file.' });
      return;
    }
    if (file.size > 150 * 1024 * 1024) {
      setState({ status: 'error', message: 'That file is larger than the 150 MB limit.' });
      return;
    }
    const run = ++runId.current;
    setState({ status: 'checking', name: file.name });
    let pdf: LoadedPdf | null = null;
    try {
      pdf = await LoadedPdf.load(file.name, new Uint8Array(await file.arrayBuffer()));
      const pages = await pdf.getAllPageLines();
      if (run !== runId.current) return;
      setState({ status: 'done', name: file.name, size: file.size, summary: summarizePdfText(pages) });
    } catch (error) {
      if (run !== runId.current) return;
      const detail = error instanceof Error ? error.message : '';
      setState({
        status: 'error',
        message: /password|encrypted/i.test(detail)
          ? 'This PDF is password-protected. Remove its password first, then check it again.'
          : 'We could not read this PDF. It may be damaged or use an unsupported feature.',
      });
    } finally {
      await pdf?.close().catch(() => undefined);
    }
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsOver(false);
    void checkFile(event.dataTransfer.files[0]);
  }

  async function checkSample() {
    setSampleLoading(true);
    try {
      const response = await fetch('/sample-fake-redaction.pdf');
      if (!response.ok) throw new Error('Sample unavailable');
      const file = new File([await response.blob()], 'sample-fake-redaction.pdf', {
        type: 'application/pdf',
      });
      await checkFile(file);
    } catch {
      setState({
        status: 'error',
        message: 'The sample file could not be loaded. Check your connection and try again.',
      });
    } finally {
      setSampleLoading(false);
    }
  }

  const result = state.status === 'done' ? state.summary : null;
  const hasText = Boolean(result && result.textChars > 0);

  return (
    <div className="landing">
      <SiteHeader />
      <main className="checker-main">
        <header className="checker-hero">
          <p className="eyebrow">FREE · LOCAL · NO UPLOAD</p>
          <h1>Is your PDF redaction actually real?</h1>
          <p>
            Drop a PDF below to see whether its pages still contain selectable text. A black box drawn
            in an ordinary PDF editor can sit on top of the original words. This check shows you what
            the file still contains — without uploading it.
          </p>
          <p className="checker-privacy">The file is read in this tab. Nothing is uploaded or stored.</p>
        </header>

        <label
          className={`checker-drop${isOver ? ' is-over' : ''}`}
          onDragOver={(event) => {
            event.preventDefault();
            setIsOver(true);
          }}
          onDragLeave={() => setIsOver(false)}
          onDrop={handleDrop}
        >
          <input
            data-testid="checker-input"
            className="checker-file-input"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              void checkFile(file);
              event.currentTarget.value = '';
            }}
          />
          <span className="checker-drop-icon" aria-hidden="true">
            <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
              <rect x="8" y="4" width="22" height="30" rx="4" stroke="currentColor" strokeWidth="2" />
              <path d="M12 17h14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <path d="M12 24h9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <circle cx="30" cy="29" r="7" fill="#10231d" stroke="#f4efe4" strokeWidth="2" />
              <path d="m27 29 2 2 4-4" stroke="#d4ef6b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <strong>Choose a PDF to check</strong>
          <span>or drag and drop it here — free, no account</span>
        </label>

        <div className="checker-sample">
          <span>No PDF handy?</span>
          <button
            type="button"
            className="btn btn-small btn-outline"
            onClick={() => void checkSample()}
            disabled={state.status === 'checking' || sampleLoading}
          >
            {sampleLoading ? 'Loading sample…' : 'Try the fake-redaction sample'}
          </button>
        </div>

        {state.status === 'checking' ? (
          <div className="checker-result" role="status">
            <p className="eyebrow">READING LOCALLY</p>
            <h2>Checking the text layer…</h2>
            <p>Reading {state.name}. This happens inside your browser.</p>
          </div>
        ) : null}

        {state.status === 'error' ? (
          <div className="checker-result checker-result--error" role="alert">
            <p className="eyebrow">CHECK FAILED</p>
            <h2>We couldn’t check that file.</h2>
            <p>{state.message}</p>
          </div>
        ) : null}

        {state.status === 'done' && result ? (
          <div
            className={`checker-result ${hasText ? 'checker-result--text' : 'checker-result--clean'}`}
            data-testid="checker-result"
            aria-live="polite"
          >
            <p className="eyebrow">{hasText ? 'SELECTABLE TEXT FOUND' : 'NO TEXT LAYER FOUND'}</p>
            <h2>{hasText ? 'This PDF still contains selectable text.' : 'No extractable text found.'}</h2>
            {hasText ? (
              <p>
                We found <strong>{result.textChars.toLocaleString()}</strong> text characters across{' '}
                <strong>{result.pagesWithText.length}</strong> of {result.pageCount} pages ({result.pagesWithText.length === 1 ? 'page ' : 'pages '}{result.pagesWithText.join(', ')}). If
                that text includes sensitive details, a black rectangle may only be sitting on top of
                it. RedactDock rebuilds the page as an image with the boxes burned in, so the text
                underneath is not carried into the export.
              </p>
            ) : (
              <p>
                The PDF has {result.pageCount} page{result.pageCount === 1 ? '' : 's'} and no
                extractable text. That is what a flattened or scanned document looks like. This check
                cannot see what was covered — review the pages yourself before sending it.
              </p>
            )}
            <div className="result-actions">
              <Link to="/app" className="btn btn-primary">
                Redact a PDF — free
              </Link>
              <Link to="/guides/redact-pdf-without-uploading.html" className="btn btn-outline">
                How to verify a redaction
              </Link>
            </div>
            <p className="checker-result-meta">
              {state.name} · {formatBytes(state.size)} · Checked locally — we never display, store,
              or upload the text.
            </p>
          </div>
        ) : null}

        <section className="checker-section">
          <h2>Why a black box can fail</h2>
          <div className="checker-grid">
            <div className="checker-card">
              <p className="eyebrow">OFTEN NOT ENOUGH</p>
              <h3>A box on top</h3>
              <p>
                Many PDF editors draw a black rectangle as an annotation. The original characters stay
                in the file underneath: select-all can copy them, search can find them, and deleting
                the shape can bring them back.
              </p>
            </div>
            <div className="checker-card">
              <p className="eyebrow">WHAT REDACTDOCK DOES</p>
              <h3>Flattened, not covered</h3>
              <p>
                RedactDock re-renders each page with your boxes burned into the image, then builds a new
                PDF from those images. The original text layer and metadata are not copied over.
              </p>
            </div>
          </div>
        </section>

        <section className="checker-section">
          <h2>What this check can and cannot tell you</h2>
          <ul className="checker-list">
            <li>
              <strong>It detects a text layer.</strong> Selectable characters anywhere on a page are
              counted — including text hidden behind a rectangle.
            </li>
            <li>
              <strong>It does not read images.</strong> A scanned PDF has no text layer, so a
              &ldquo;clean&rdquo; result does not mean everything visible is safe to share. Look at the
              pages.
            </li>
            <li>
              <strong>It does not judge content.</strong> Finding no text proves only that the file is
              not text-searchable, not that every sensitive detail was redacted.
            </li>
            <li>
              <strong>Nothing leaves your browser.</strong> The PDF is parsed locally with PDF.js. We
              only show counts and page numbers, not the extracted text.
            </li>
          </ul>
        </section>

        <section className="checker-section">
          <h2>A quick checklist for a safer redaction</h2>
          <ol className="checker-steps">
            <li>Run the file through this checker before you send it.</li>
            <li>If text is still extractable, open the PDF in RedactDock and draw the boxes again.</li>
            <li>Export the flattened PDF, then run that exported file through this checker.</li>
            <li>Open the exported copy and inspect every page — check margins, footers, and page two.</li>
          </ol>
          <div className="checker-cta">
            <div>
              <h2>Redact it without uploading it.</h2>
              <p>Free manual redaction up to 2 pages. Pro is $19 once for unlimited pages and auto-detection.</p>
            </div>
            <Link to="/app" className="btn btn-primary">
              Open the redactor
            </Link>
          </div>
        </section>

        <section className="checker-section checker-faq">
          <h2>Redaction checker FAQ</h2>
          <details>
            <summary>How do I know if my redaction worked?</summary>
            <p>
              Select all the text in the exported PDF, search for a word that was under a box, or run
              the file through this checker. If the text was under a simple black shape, it may still
              be selectable. With RedactDock&rsquo;s flattened export, the page is an image and the
              checker should find no text layer.
            </p>
          </details>
          <details>
            <summary>Does a &ldquo;no text found&rdquo; result mean the PDF is safe?</summary>
            <p>
              No. It means the file has no selectable text layer — it could be scanned or flattened. You
              still need to look at every page to confirm the right information is hidden and the
              right information is visible.
            </p>
          </details>
          <details>
            <summary>Is the PDF uploaded to check it?</summary>
            <p>
              No. The check runs in your browser using PDF.js. There is no upload request; you can open
              DevTools and watch the Network tab or disconnect after the page loads.
            </p>
          </details>
          <details>
            <summary>Does the checker inspect metadata?</summary>
            <p>
              No. It counts extractable text. Use the{' '}
              <Link to="/pdf-metadata-remover">PDF metadata remover</Link> if you also need to inspect
              or clear title, author, and XMP fields. RedactDock&rsquo;s export builds a fresh PDF,
              leaving the original metadata behind.
            </p>
          </details>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
