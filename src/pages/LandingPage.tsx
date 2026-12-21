import { useEffect } from 'react';
import { FAQSection, PricingSection } from '../components/MarketingSections';
import { SiteFooter, SiteHeader } from '../components/SiteChrome';
import { GITHUB_URL } from '../components/Brand';
import { Link } from '../lib/router';

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d="M4 10h11M11 5.5l4.5 4.5-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function Lock() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
      <rect x="4.2" y="8.6" width="11.6" height="8.2" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.8 8.6V6.4a3.2 3.2 0 016.4 0v2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function useMeta(title: string, description: string) {
  useEffect(() => {
    document.title = title;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', description);
  }, [title, description]);
}

const DOC_ROWS = [
  { label: 'Account holder', width: '58%', redact: '34%' },
  { label: 'Account number', width: '44%', redact: '42%' },
  { label: 'Routing number', width: '50%', redact: '30%' },
];

const TABLE_ROWS = [
  { name: 48, amount: 18 },
  { name: 62, amount: 22 },
  { name: 38, amount: 16 },
  { name: 56, amount: 24 },
  { name: 44, amount: 19 },
  { name: 60, amount: 21 },
];

const USE_CASES = [
  {
    tag: '01',
    title: 'Bank statements',
    body: 'Loan officers, landlords, and accountants rarely need your account number. Black it out before the statement leaves your hands.',
  },
  {
    tag: '02',
    title: 'Rental & loan packets',
    body: 'Share proof of income without sharing every transaction, employer detail, or account digit.',
  },
  {
    tag: '03',
    title: 'Contracts & HR files',
    body: 'Send an agreement or personnel letter to a counterparty without exposing unrelated client names, pay figures, or signatures.',
  },
  {
    tag: '04',
    title: 'Tax & identity records',
    body: 'Redact SSNs, dates of birth, and addresses from tax returns, IDs, and statements before uploading them anywhere else.',
  },
];

export function LandingPage() {
  useMeta(
    'RedactDock — Redact PDFs in your browser. Nothing is uploaded.',
    'Permanently redact bank statements, IDs, and contracts in your browser. Files never leave your device. Free up to 2 pages; Pro is $19 once.',
  );

  return (
    <div className="landing">
      <SiteHeader />
      <main>
        <section className="hero">
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="eyebrow">
                <span className="eyebrow-dot" /> PRIVATE BY ARCHITECTURE
              </p>
              <h1>
                Redact the PDF.
                <br />
                <em>Not your privacy.</em>
              </h1>
              <p className="hero-lede">
                Black out bank statements, IDs, and contracts right in your browser.{' '}
                <strong>Your file never leaves this device.</strong>
              </p>
              <div className="hero-actions">
                <Link to="/app" className="btn btn-primary btn-large">
                  Redact a PDF — free <Arrow />
                </Link>
                <a href="#how" className="btn btn-text btn-large">
                  See how it works
                </a>
              </div>
              <ul className="hero-points" aria-label="Highlights">
                <li>
                  <span className="tick">✓</span> No upload
                </li>
                <li>
                  <span className="tick">✓</span> No account
                </li>
                <li>
                  <span className="tick">✓</span> No watermark
                </li>
                <li>
                  <span className="tick">✓</span> Works offline
                </li>
              </ul>
            </div>

            <div className="hero-art" aria-hidden="true">
              <div className="hero-glow" />
              <div className="hero-sheet hero-sheet-back" />
              <div className="hero-sheet hero-sheet-front">
                <div className="sheet-topline">
                  <span>MONTHLY STATEMENT</span>
                  <span>NOV 2026</span>
                </div>
                <div className="sheet-heading">
                  <div>
                    <span className="sheet-kicker">Ending balance</span>
                    <strong>$14,280.19</strong>
                  </div>
                  <span className="sheet-chip">PDF</span>
                </div>
                <div className="sheet-divider" />
                <div className="sheet-rows">
                  {DOC_ROWS.map((row) => (
                    <div className="sheet-row" key={row.label}>
                      <span className="sheet-label">{row.label}</span>
                      <span className="sheet-value-line" style={{ width: row.width }} />
                      <span className="sheet-redact" style={{ width: row.redact }}>
                        REDACTED
                      </span>
                    </div>
                  ))}
                </div>
                <div className="sheet-table">
                  <div className="sheet-table-head">
                    <span>DATE</span>
                    <span>DESCRIPTION</span>
                    <span>AMOUNT</span>
                  </div>
                  {TABLE_ROWS.map((row, index) => (
                    <div className="sheet-table-row" key={index}>
                      <span className="sheet-date" />
                      <span className="sheet-value-line" style={{ width: `${row.name}%` }} />
                      <span className="sheet-amount">{row.amount}</span>
                    </div>
                  ))}
                  <div className="sheet-table-row sheet-table-total">
                    <span />
                    <span className="sheet-label">Total</span>
                    <span className="sheet-redact sheet-redact-small">REDACTED</span>
                  </div>
                </div>
              </div>
              <div className="hero-badge hero-badge-upload">
                <span className="badge-icon">
                  <Lock />
                </span>
                <span>
                  <strong>0 bytes uploaded</strong>
                  <small>stays in this tab</small>
                </span>
              </div>
              <div className="hero-badge hero-badge-flat">
                <span className="badge-icon badge-icon-green">✓</span>
                <span>
                  <strong>Permanent on export</strong>
                  <small>not just a black rectangle</small>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="proof-strip" aria-label="At a glance">
          <div className="proof-item">
            <strong>0</strong>
            <span>bytes of your PDF uploaded</span>
          </div>
          <div className="proof-item">
            <strong>2 pages</strong>
            <span>free, with no account or watermark</span>
          </div>
          <div className="proof-item">
            <strong>$19 once</strong>
            <span>for unlimited pages and auto-detection</span>
          </div>
          <div className="proof-item">
            <strong>Offline</strong>
            <span>after one visit — the PDF engine is cached locally</span>
          </div>
        </section>

        <section className="how-section" id="how">
          <div className="section-heading centered">
            <p className="eyebrow">HOW IT WORKS</p>
            <h2>
              Three steps.
              <br />
              <em>Zero uploads.</em>
            </h2>
            <p className="section-lede">
              Opening, rendering, redacting, and exporting all happen in your browser using the PDF you
              selected. No document data is sent anywhere.
            </p>
          </div>
          <div className="steps-grid">
            <article className="step-card">
              <span className="step-number">01</span>
              <div className="step-visual step-visual-pick">
                <div className="mini-page">
                  <span className="mini-line w70" />
                  <span className="mini-line w45" />
                  <span className="mini-line w60" />
                  <span className="mini-line w35" />
                </div>
                <span className="step-cursor">+</span>
              </div>
              <h3>Choose a PDF</h3>
              <p>Drag in a statement, ID, or contract. It opens straight in your tab — there is no upload step.</p>
            </article>
            <article className="step-card">
              <span className="step-number">02</span>
              <div className="step-visual step-visual-redact">
                <div className="mini-page">
                  <span className="mini-line w70" />
                  <span className="mini-redact-bar w48">REDACTED</span>
                  <span className="mini-line w60" />
                  <span className="mini-redact-bar w62">REDACTED</span>
                  <span className="mini-line w35" />
                </div>
              </div>
              <h3>Draw boxes, or let Pro find them</h3>
              <p>Drag over anything sensitive. Pro can also detect common identifiers and every mention of a name or term.</p>
            </article>
            <article className="step-card">
              <span className="step-number">03</span>
              <div className="step-visual step-visual-export">
                <div className="mini-page mini-page-export">
                  <span className="mini-line w70" />
                  <span className="mini-redact-bar w48">REDACTED</span>
                  <span className="mini-line w60" />
                  <span className="mini-redact-bar w62">REDACTED</span>
                </div>
                <span className="export-check">✓</span>
              </div>
              <h3>Export a flattened PDF</h3>
              <p>
                Each page is rebuilt as an image with your boxes burned in. Original text, hidden layers,
                and metadata don&apos;t come along.
              </p>
            </article>
          </div>
        </section>

        <section className="use-section">
          <div className="use-inner">
            <div className="section-heading">
              <p className="eyebrow">BUILT FOR SENSITIVE PAPERWORK</p>
              <h2>
                If you wouldn&apos;t email it to a stranger,
                <br />
                <em>don&apos;t upload it to a redaction site.</em>
              </h2>
            </div>
            <div className="use-grid">
              {USE_CASES.map((useCase) => (
                <article className="use-card" key={useCase.tag}>
                  <span className="use-tag">{useCase.tag}</span>
                  <h3>{useCase.title}</h3>
                  <p>{useCase.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="privacy-section" id="privacy">
          <div className="privacy-inner">
            <div className="privacy-copy">
              <p className="eyebrow eyebrow-light">PRIVACY YOU CAN VERIFY</p>
              <h2>
                Most PDF tools ask you to trust them.
                <br />
                <em>This one asks you to check.</em>
              </h2>
              <p className="privacy-lede">
                RedactDock was built around one architectural rule: your document never goes to our
                servers. Not for processing, not for storage, not “just to convert it.”
              </p>
              <ul className="privacy-list">
                <li>
                  <span className="privacy-check">✓</span>
                  <div>
                    <strong>No upload endpoint exists.</strong>
                    <span>Our server handles orders and license keys only. It has no PDF upload route.</span>
                  </div>
                </li>
                <li>
                  <span className="privacy-check">✓</span>
                  <div>
                    <strong>Watch the Network tab.</strong>
                    <span>Open DevTools while you redact and export. Your PDF never appears in a request.</span>
                  </div>
                </li>
                <li>
                  <span className="privacy-check">✓</span>
                  <div>
                    <strong>Real removal, not a sticker.</strong>
                    <span>Export rasterizes every page and burns the boxes into the image, dropping the original text and metadata.</span>
                  </div>
                </li>
                <li>
                  <span className="privacy-check">✓</span>
                  <div>
                    <strong>Read the code.</strong>
                    <span>
                      The source is public on{' '}
                      <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                        GitHub
                      </a>
                      , so you don&apos;t have to take our word for it.
                    </span>
                  </div>
                </li>
                <li>
                  <span className="privacy-check">✓</span>
                  <div>
                    <strong>Works without Wi-Fi.</strong>
                    <span>After one online visit, the app shell, PDF engine, and fonts are cached so redacting and exporting continue offline.</span>
                  </div>
                </li>
              </ul>
            </div>
            <div className="flow-card" aria-label="What leaves your browser">
              <div className="flow-head">
                <span>WHAT LEAVES YOUR BROWSER</span>
                <span className="flow-live">
                  <span className="flow-live-dot" /> DURING REDACTION
                </span>
              </div>
              <div className="flow-columns">
                <div className="flow-col flow-col-browser">
                  <span className="flow-col-title">Your browser tab</span>
                  <div className="flow-item">
                    <span className="flow-file-icon">PDF</span>
                    <div>
                      <strong>Your document</strong>
                      <small>rendered, boxed, exported here</small>
                    </div>
                    <span className="flow-stays">STAYS HERE</span>
                  </div>
                  <div className="flow-item">
                    <span className="flow-file-icon flow-file-icon-alt">TXT</span>
                    <div>
                      <strong>Extracted text</strong>
                      <small>used only for local search &amp; detection</small>
                    </div>
                    <span className="flow-stays">STAYS HERE</span>
                  </div>
                  <div className="flow-bar">
                    <span className="flow-bar-fill" />
                  </div>
                  <small className="flow-caption">The local processing boundary</small>
                </div>
                <div className="flow-col flow-col-server">
                  <span className="flow-col-title">Our server</span>
                  <div className="flow-empty">
                    <span className="flow-empty-mark">0</span>
                    <strong>document requests</strong>
                    <small>No PDF, page image, filename, or extracted text is received.</small>
                  </div>
                </div>
              </div>
              <div className="flow-footer">
                <span className="flow-footer-dot" /> License keys and order metadata are the only things
                our server ever sees.
              </div>
            </div>
          </div>
        </section>

        <PricingSection />
        <FAQSection />

        <section className="final-cta">
          <div className="final-cta-inner">
            <p className="eyebrow">READY WHEN YOU ARE</p>
            <h2>
              The safest document is the one
              <br />
              <em>you never uploaded.</em>
            </h2>
            <p>Open the redactor, drop in a PDF, and watch nothing leave your browser.</p>
            <Link to="/app" className="btn btn-primary btn-large">
              Redact a PDF — free <Arrow />
            </Link>
            <span className="final-note">No signup · Free up to 2 pages · No watermark</span>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
