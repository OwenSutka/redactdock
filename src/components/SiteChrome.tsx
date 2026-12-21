import { useApp } from '../context/AppContext';
import { Link } from '../lib/router';
import { GITHUB_URL, Logo } from './Brand';

export function SiteHeader() {
  const { licenseStatus, openCheckout } = useApp();
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Logo />
        <nav className="site-nav" aria-label="Primary">
          <a href="/#how">How it works</a>
          <a href="/#privacy">Privacy</a>
          <Link to="/pricing">Pricing</Link>
          <a href="/guides/">Guides</a>
          <Link to="/redaction-checker">Checker</Link>
          <a href="/#faq">FAQ</a>
        </nav>
        <div className="site-header-actions">
          {licenseStatus === 'pro' ? (
            <button type="button" className="btn btn-small btn-ghost pro-chip" onClick={() => openCheckout()}>
              <span className="pro-dot" /> Pro unlocked
            </button>
          ) : null}
          <Link to="/app" className="btn btn-small btn-primary">
            Open the redactor
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-brand">
          <Logo light />
          <p>Redact the PDF. Not your privacy.</p>
          <span className="footer-small">Files stay in your browser. Always.</span>
        </div>
        <div className="footer-col">
          <h3>Product</h3>
          <Link to="/app">Redact a PDF</Link>
          <Link to="/pricing">Pricing</Link>
          <Link to="/#how">How it works</Link>
          <Link to="/redaction-checker">Redaction checker</Link>
          <Link to="/pdf-metadata-remover">PDF metadata remover</Link>
          <a href="/guides/">Redaction guides</a>
          <a href="/sample-bank-statement.pdf" download>
            Sample bank statement
          </a>
        </div>
        <div className="footer-col">
          <h3>Company</h3>
          <Link to="/about">About</Link>
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/terms">Terms of use</Link>
          <Link to="/refunds">Refund policy</Link>
        </div>
        <div className="footer-col">
          <h3>Source</h3>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">
            GitHub repository
          </a>
          <a href="/llms.txt">llms.txt</a>
          <a href="/robots.txt">robots.txt</a>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} RedactDock. No trackers. No cookies. No document uploads.</span>
        <span>Made for documents you shouldn&apos;t send anywhere.</span>
      </div>
    </footer>
  );
}
