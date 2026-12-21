import { useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { SiteFooter, SiteHeader } from '../components/SiteChrome';
import { readPdfMetadata, removePdfMetadata, type PdfMetadataReport } from '../lib/metadata';
import { Link } from '../lib/router';

type MetadataState =
  | { status: 'idle' }
  | { status: 'checking'; name: string }
  | { status: 'done'; name: string; size: number; bytes: Uint8Array; report: PdfMetadataReport }
  | { status: 'error'; message: string };

function cleanFileName(name: string): string {
  return `${name.replace(/\.pdf$/i, '')}-metadata-removed.pdf`;
}

export function PdfMetadataPage() {
  const [state, setState] = useState<MetadataState>({ status: 'idle' });
  const [isOver, setIsOver] = useState(false);
  const [working, setWorking] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const runId = useRef(0);

  useEffect(() => {
    document.title = 'PDF Metadata Remover — Local, Free, No Upload | RedactDock';
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute(
        'content',
        'Inspect and remove author, title, producer, dates, and XMP metadata from a PDF in your browser. Free, no upload, no account.',
      );
    }
    return () => {
      runId.current += 1;
    };
  }, []);

  async function inspectFile(file: File | undefined) {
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
    setDownloaded(false);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const report = await readPdfMetadata(bytes);
      if (run !== runId.current) return;
      setState({ status: 'done', name: file.name, size: file.size, bytes, report });
    } catch (error) {
      if (run !== runId.current) return;
      const detail = error instanceof Error ? error.message : '';
      setState({
        status: 'error',
        message: /password|encrypted/i.test(detail)
          ? 'This PDF is password-protected. Remove its password first, then try again.'
          : 'We could not read this PDF. It may be damaged or use an unsupported feature.',
      });
    }
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsOver(false);
    void inspectFile(event.dataTransfer.files[0]);
  }

  async function trySample() {
    try {
      const response = await fetch('/sample-bank-statement.pdf');
      if (!response.ok) throw new Error('Sample unavailable');
      await inspectFile(
        new File([await response.blob()], 'sample-bank-statement.pdf', { type: 'application/pdf' }),
      );
    } catch {
      setState({ status: 'error', message: 'The sample could not be loaded. Check your connection.' });
    }
  }

  async function downloadCleanCopy() {
    if (state.status !== 'done' || working) return;
    setWorking(true);
    try {
      const clean = await removePdfMetadata(state.bytes);
      const report = await readPdfMetadata(clean);
      const blob = new Blob([clean.slice().buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = cleanFileName(state.name);
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setState({ ...state, bytes: clean, report });
      setDownloaded(true);
    } catch {
      setState({
        status: 'error',
        message: 'The clean copy could not be created. The PDF may be damaged or encrypted.',
      });
    } finally {
      setWorking(false);
    }
  }

  const report = state.status === 'done' ? state.report : null;
  const hasMetadata = Boolean(report && (report.entries.length > 0 || report.hasXmp));

  return (
    <div className="landing">
      <SiteHeader />
      <main className="checker-main">
        <header className="checker-hero">
          <p className="eyebrow">FREE · LOCAL · NO UPLOAD</p>
          <h1>Remove metadata from a PDF.</h1>
          <p>
            Author names, titles, software, dates, and XMP fields can travel inside a PDF without
            appearing on the page. Inspect that metadata and download a clean copy — without uploading
            the file.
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
            data-testid="metadata-input"
            className="checker-file-input"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              void inspectFile(file);
              event.currentTarget.value = '';
            }}
          />
          <span className="checker-drop-icon" aria-hidden="true">
            <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
              <rect x="8" y="4" width="22" height="30" rx="4" stroke="currentColor" strokeWidth="2" />
              <path d="M13 12h12M13 18h12M13 24h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <circle cx="30" cy="29" r="7" fill="#10231d" stroke="#f4efe4" strokeWidth="2" />
              <path d="M27 29h6M30 26v6" stroke="#d4ef6b" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </span>
          <strong>Choose a PDF to inspect</strong>
          <span>or drag and drop it here — free, no account</span>
        </label>

        <div className="checker-sample">
          <span>No PDF handy?</span>
          <button type="button" className="btn btn-small btn-outline" onClick={() => void trySample()}>
            Try the sample bank statement
          </button>
        </div>

        {state.status === 'checking' ? (
          <div className="checker-result" role="status">
            <p className="eyebrow">READING LOCALLY</p>
            <h2>Checking document properties…</h2>
            <p>Reading {state.name} inside your browser.</p>
          </div>
        ) : null}

        {state.status === 'error' ? (
          <div className="checker-result checker-result--error" role="alert">
            <p className="eyebrow">COULD NOT INSPECT</p>
            <h2>We couldn’t read that file.</h2>
            <p>{state.message}</p>
          </div>
        ) : null}

        {state.status === 'done' && report ? (
          <div
            className={`checker-result ${hasMetadata ? 'checker-result--text' : 'checker-result--clean'}`}
            data-testid="metadata-result"
            aria-live="polite"
          >
            <p className="eyebrow">{downloaded ? 'CLEAN COPY DOWNLOADED' : hasMetadata ? 'METADATA FOUND' : 'NO COMMON METADATA FOUND'}</p>
            <h2>
              {downloaded
                ? 'Done — the metadata was cleared.'
                : hasMetadata
                  ? 'This PDF carries document metadata.'
                  : 'No common metadata fields were found.'}
            </h2>
            <p>
              {downloaded
                ? `Your clean copy was downloaded as ${cleanFileName(state.name)}. This page now shows the properties of that new file; keep the original if you need it.`
                : hasMetadata
                  ? `We found ${report.entries.length + (report.hasXmp ? 1 : 0)} metadata ${report.entries.length + (report.hasXmp ? 1 : 0) === 1 ? 'field' : 'fields'} on this ${report.pageCount}-page PDF. They may identify the author, the software used, or when the file was created.`
                  : `This ${report.pageCount}-page PDF has none of the common author, title, producer, date, or XMP fields. You can still download a clean copy with its Info dictionary cleared.`}
            </p>
            {report.entries.length > 0 ? (
              <dl className="metadata-values">
                {report.entries.map((entry) => (
                  <div key={entry.label}>
                    <dt>{entry.label}</dt>
                    <dd>{entry.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {report.hasXmp ? <p className="metadata-xmp">XMP metadata stream: present</p> : null}
            <div className="result-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void downloadCleanCopy()}
                disabled={working}
              >
                {working ? 'Removing metadata…' : 'Download a copy with metadata removed'}
              </button>
              <Link to="/guides/redact-pdf-without-uploading.html" className="btn btn-outline">
                What metadata does not hide
              </Link>
            </div>
            <p className="checker-result-meta">
              {state.name} · {Math.max(1, Math.round(state.size / 1024))} KB · Processed locally; never uploaded.
            </p>
          </div>
        ) : null}

        <section className="checker-section">
          <h2>What metadata can reveal about you</h2>
          <div className="checker-grid">
            <div className="checker-card">
              <p className="eyebrow">PEOPLE AND PLACES</p>
              <h3>Author and title</h3>
              <p>
                Files made in Word or a PDF editor often keep the author name, company, title, and
                subject in the document properties — even after you save them under a different file
                name.
              </p>
            </div>
            <div className="checker-card">
              <p className="eyebrow">SOFTWARE AND HISTORY</p>
              <h3>Creator, producer, dates</h3>
              <p>
                Creator and producer identify the application that made the file. Created and modified
                dates can show when it was originally written. XMP streams can carry even more.
              </p>
            </div>
          </div>
        </section>

        <section className="checker-section">
          <h2>What this tool removes — and what it does not</h2>
          <ul className="checker-list">
            <li>
              <strong>Removed:</strong> Title, Author, Subject, Keywords, Creator, Producer, Created,
              Modified, other Info dictionary entries, and the XMP metadata stream.
            </li>
            <li>
              <strong>Kept:</strong> Page content, images, text, annotations, comments, attachments,
              and form fields. This is a metadata tool, not a redactor.
            </li>
            <li>
              <strong>If you need to hide visible details</strong>, use the{' '}
              <Link to="/app">RedactDock redactor</Link>. It rebuilds pages as images with the boxes
              burned in, which also leaves the original metadata behind.
            </li>
          </ul>
        </section>

        <section className="checker-section">
          <h2>How to remove PDF metadata in your browser</h2>
          <ol className="checker-steps">
            <li>Choose a PDF above, or try the synthetic sample.</li>
            <li>Review the properties this page finds. Nothing is sent to a server.</li>
            <li>Click “Download a copy with metadata removed” and keep the original separately.</li>
            <li>Open the clean copy and check its properties again before sharing it.</li>
          </ol>
          <div className="checker-cta">
            <div>
              <h2>Need to hide what is on the page?</h2>
              <p>Redact text, boxes, and entire phrases locally. Free up to 2 pages; Pro is $19 once.</p>
            </div>
            <Link to="/app" className="btn btn-primary">
              Open the redactor
            </Link>
          </div>
        </section>

        <section className="checker-section checker-faq">
          <h2>PDF metadata FAQ</h2>
          <details>
            <summary>Is the PDF uploaded to inspect or clean it?</summary>
            <p>
              No. Reading the metadata and writing the clean copy both happen in your browser. There is
              no upload request.
            </p>
          </details>
          <details>
            <summary>Does removing metadata make a PDF safe to share?</summary>
            <p>
              No. It removes document properties, not visible information. The page may still show
              names, account numbers, or signatures. Use a real redaction and review every page.
            </p>
          </details>
          <details>
            <summary>Can it remove comments, hidden text, or attachments?</summary>
            <p>
              No. This tool clears the Info dictionary and the XMP metadata stream only. Comments,
              attachments, and hidden text are not removed. RedactDock’s flattened export rebuilds
              pages as new images, so those original PDF objects are not carried over.
            </p>
          </details>
          <details>
            <summary>Why does XMP matter?</summary>
            <p>
              XMP is an XML metadata format that can hold author, title, copyright, edit history, and
              other information. Clearing the document info fields alone would not remove it, so this
              tool removes the XMP stream too.
            </p>
          </details>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
