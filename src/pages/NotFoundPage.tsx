import { SiteFooter, SiteHeader } from '../components/SiteChrome';
import { Link } from '../lib/router';

export function NotFoundPage() {
  return (
    <div className="landing">
      <SiteHeader />
      <main className="subpage-main">
        <div className="simple-page-card">
          <p className="eyebrow">404</p>
          <h1>This page slipped into the redaction box.</h1>
          <p>The page you were looking for doesn&apos;t exist — but the redactor is one click away.</p>
          <div className="result-actions">
            <Link to="/app" className="btn btn-primary">
              Open the redactor
            </Link>
            <Link to="/" className="btn btn-outline">
              Back home
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
