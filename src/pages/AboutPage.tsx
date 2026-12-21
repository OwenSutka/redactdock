import { useEffect } from 'react';
import { GITHUB_URL } from '../components/Brand';
import { SiteFooter, SiteHeader } from '../components/SiteChrome';
import { Link } from '../lib/router';

export function AboutPage() {
  useEffect(() => {
    document.title = 'About RedactDock — built in public by Owen Sutka';
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute(
        'content',
        'RedactDock is an independent, self-funded browser PDF redactor built in public by Owen Sutka. Files are never uploaded.',
      );
    }
  }, []);
  return (
    <div className="landing">
      <SiteHeader />
      <main className="legal-main">
        <div className="legal-head">
          <p className="eyebrow">ABOUT</p>
          <h1>Built in public. Private by default.</h1>
          <p>Last updated: December 21, 2026</p>
        </div>
        <div className="legal-body">
          <p>
            RedactDock is an independent, self-funded tool for redacting PDFs without uploading them.
            It exists because sharing a bank statement, an ID, or a contract should not mean handing
            the original document to a converter you have never heard of.
          </p>
          <h2>Who builds it</h2>
          <p>
            RedactDock is built and maintained in public by Owen Sutka. The source code, tests, and
            commit history are available on{' '}
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
            . There are no investors, advertisers, trackers, or affiliate links on this site.
          </p>
          <h2>How it is funded</h2>
          <p>
            The free tier is genuinely free for documents up to two pages: manual redaction boxes,
            flattened export, no watermark, and no account. Pro is a one-time $19 purchase that adds
            unlimited pages, automatic sensitive-data detection, and redact-all-matches. It is not a
            subscription, and it funds the work.
          </p>
          <h2>How privacy works here</h2>
          <p>
            PDF rendering, text extraction, redaction, and export all run in your browser. Our server
            has no PDF upload endpoint; it handles only order and license information. After one visit,
            the app caches itself so the full open–redact–export flow can run offline. You can inspect
            the Network tab or read the source to verify it.
          </p>
          <h2>Guides and limits</h2>
          <p>
            The guides on this site are general informational content, not legal advice. Automatic
            detection can miss information, and scanned pages need manual boxes. Always review the
            exported PDF before sharing it.
          </p>
          <h2>Feedback and issues</h2>
          <p>
            RedactDock is a self-serve product with no support team. If something is broken, open an
            issue on the public GitHub repository with the steps to reproduce it. Do not attach the
            sensitive document itself — a synthetic sample or description is enough.
          </p>
        </div>
        <div className="result-actions">
          <Link to="/app" className="btn btn-primary">
            Open the redactor
          </Link>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="btn btn-outline">
            View source on GitHub
          </a>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
