import { useEffect } from 'react';
import { Logo } from '../components/Brand';
import { Redactor } from '../components/Redactor';
import { Link } from '../lib/router';

export function AppPage() {
  useEffect(() => {
    document.title = 'Redact a PDF — RedactDock';
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute(
        'content',
        'Open your PDF and redact it privately in your browser. Nothing is uploaded.',
      );
    }
  }, []);
  return (
    <div className="app-shell">
      <header className="app-header">
        <Logo />
        <div className="app-header-right">
          <span className="local-pill">
            <span className="local-dot" aria-hidden="true" /> Local-only processing
          </span>
          <nav className="app-header-links" aria-label="Secondary">
            <Link to="/">Home</Link>
            <Link to="/privacy">Privacy</Link>
          </nav>
        </div>
      </header>
      <main className="app-main">
        <Redactor />
      </main>
    </div>
  );
}
