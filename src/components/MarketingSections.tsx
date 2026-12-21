import { useApp } from '../context/AppContext';
import { Link } from '../lib/router';

function CheckMark() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function MinusMark() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
      <path d="M5 10h10" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

const FREE_FEATURES = [
  { text: 'Draw unlimited manual redaction boxes', included: true },
  { text: 'Flattened, permanent PDF export', included: true },
  { text: 'Documents up to 2 pages', included: true },
  { text: 'No account, no watermark, no upload', included: true },
  { text: 'Automatic sensitive-data detection', included: false },
  { text: 'Redact every mention of a term across all pages', included: false },
];

const PRO_FEATURES = [
  'Everything in Free',
  'Unlimited pages on every PDF',
  'Automatic detection of SSNs, account and routing numbers, cards, IBANs, emails, phones, dates of birth',
  'Redact every exact mention of a name, address, or account number across all pages',
  'Lifetime license key — restore it on another browser anytime',
  'No subscription, no auto-renewal, no account',
];

export function PricingSection() {
  const { config, licenseStatus, openCheckout } = useApp();
  const priceLabel = config ? `$${(config.priceCents / 100).toFixed(2)}` : '$19';
  const methods = config?.stripe.enabled
    ? config.crypto.enabled
      ? 'Card or USDC on Base'
      : 'Card via Stripe'
    : config?.crypto.enabled
      ? 'USDC on Base'
      : 'Checkout coming online';
  return (
    <section className="pricing-section" id="pricing">
      <div className="section-heading centered">
        <p className="eyebrow">PRICING</p>
        <h2>
          Free to try.
          <br />
          <em>One price to stop counting pages.</em>
        </h2>
        <p className="section-lede">
          No subscription. No per-seat maths. Pro is a one-time purchase that stays yours.
        </p>
      </div>
      <div className="pricing-grid">
        <article className="price-card">
          <div className="price-head">
            <div>
              <p className="plan-name">Free</p>
              <p className="plan-for">For a quick, private redaction.</p>
            </div>
            <div className="price-number">
              <span className="currency">$</span>
              <span className="amount">0</span>
            </div>
          </div>
          <ul className="plan-list">
            {FREE_FEATURES.map((feature) => (
              <li key={feature.text} className={feature.included ? '' : 'is-muted'}>
                <span className="plan-check">{feature.included ? <CheckMark /> : <MinusMark />}</span>
                {feature.text}
              </li>
            ))}
          </ul>
          <Link to="/app" className="btn btn-outline btn-wide">
            Start redacting free
          </Link>
          <p className="plan-footnote">No signup. No card. No watermark.</p>
        </article>

        <article className="price-card price-card-pro">
          <div className="pro-ribbon">ONE-TIME PURCHASE</div>
          <div className="price-head">
            <div>
              <p className="plan-name">Pro</p>
              <p className="plan-for">For documents that matter.</p>
            </div>
            <div className="price-number">
              <span className="currency">$</span>
              <span className="amount">{config ? (config.priceCents / 100).toFixed(0) : '19'}</span>
            </div>
          </div>
          <ul className="plan-list">
            {PRO_FEATURES.map((feature) => (
              <li key={feature}>
                <span className="plan-check">
                  <CheckMark />
                </span>
                {feature}
              </li>
            ))}
          </ul>
          {licenseStatus === 'pro' ? (
            <button type="button" className="btn btn-light btn-wide" onClick={() => openCheckout()}>
              Pro unlocked — view license
            </button>
          ) : (
            <button type="button" className="btn btn-accent btn-wide" onClick={() => openCheckout()}>
              Get Pro — {priceLabel} once
            </button>
          )}
          <p className="plan-footnote plan-footnote-light">
            {methods} · one payment · no renewal
          </p>
        </article>
      </div>
      <p className="pricing-caption">
        Prices in USD. Need to redact something extremely sensitive? Disconnect from the internet after
        this page loads — the redactor needs no network to process your PDF.
      </p>
    </section>
  );
}

const FAQS = [
  {
    question: 'Is my PDF uploaded?',
    answer:
      'No. The PDF is opened, rendered, redacted, and exported inside your browser tab. Our server has no endpoint that accepts a PDF and never receives your file, its text, or page images. You can verify this in DevTools → Network while you work.',
  },
  {
    question: 'Does the exported redaction really remove the text underneath?',
    answer:
      'Yes. Export rebuilds every page as a new image with your black boxes drawn on it, then wraps those images in a fresh PDF. The original text layer, hidden metadata, comments, and attachments are not copied into the output. The trade-off is that exported pages are not selectable or searchable.',
  },
  {
    question: 'Can I redact a scanned PDF?',
    answer:
      'Yes, by drawing boxes manually on the rendered page. Automatic detection and text search only match text that exists in the PDF’s text layer. A scanned page is just an image, so it will not produce automatic matches.',
  },
  {
    question: 'What exactly does Pro unlock?',
    answer:
      'Unlimited pages, automatic detection of common sensitive identifiers, and “Redact all” for any name, address, or account number across the whole document. Free is limited to documents up to 2 pages and manual boxes. Both plans export flattened PDFs with no watermark.',
  },
  {
    question: 'How does payment work?',
    answer:
      'Pro is a one-time purchase with no auto-renewal. After a verified payment, you receive a license key that is stored in this browser. You can copy the key and restore it on another browser. We do not collect your name or email, so save your key somewhere safe.',
  },
  {
    question: 'What files can I open?',
    answer:
      'Standard PDFs up to 150 MB. Password-protected PDFs must have their password removed first. Very large, image-heavy PDFs take longer to export because each page is re-rendered at full resolution in your browser.',
  },
  {
    question: 'How is RedactDock different from a free online PDF redactor?',
    answer:
      'Many online redactors upload your PDF to their servers; some browser tools offer only manual boxes. RedactDock keeps the PDF in your browser and pairs manual redaction with optional automatic detection and redact-all-matches across pages. The free tier is enough for short documents; the one-time Pro license is for longer files and for people who want the detector to find common identifiers. You can test the workflow on the synthetic sample before deciding.',
  },
  {
    question: 'Can I use it offline?',
    answer:
      'Yes. After one online visit, RedactDock caches its app shell, PDF engine, and fonts in your browser via a service worker. Disconnect and keep redacting — opening, redacting, and exporting do not need a network connection. Your PDF data is still never uploaded.',
  },
  {
    question: 'Is redacting a document with this tool legally sufficient?',
    answer:
      'RedactDock produces a flattened visual redaction, but you are responsible for checking every page of the exported file before sharing it and for any legal, contractual, or regulatory requirements that apply to you. When in doubt, have a qualified professional review the document.',
  },
];

export function FAQSection() {
  return (
    <section className="faq-section" id="faq">
      <div className="section-heading">
        <p className="eyebrow">QUESTIONS, ANSWERED</p>
        <h2>
          No fine print.
          <br />
          <em>Just the facts.</em>
        </h2>
      </div>
      <div className="faq-list">
        {FAQS.map((item, index) => (
          <details key={item.question} open={index === 0}>
            <summary>
              <span>{item.question}</span>
              <span className="faq-plus" aria-hidden="true" />
            </summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
