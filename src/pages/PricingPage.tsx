import { useEffect } from 'react';
import { FAQSection, PricingSection } from '../components/MarketingSections';
import { SiteFooter, SiteHeader } from '../components/SiteChrome';

export function PricingPage() {
  useEffect(() => {
    document.title = 'Pricing — RedactDock';
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute(
        'content',
        'RedactDock pricing: free manual PDF redaction up to 2 pages; Pro is $19 once for unlimited pages, auto-detection and redact-all-matches.',
      );
    }
  }, []);
  const canceled = new URLSearchParams(window.location.search).get('checkout') === 'cancelled';
  return (
    <div className="landing">
      <SiteHeader />
      <main className="subpage-main">
        {canceled && (
          <div className="inline-banner" role="status">
            Checkout was cancelled. No charge was made — your license status is unchanged.
          </div>
        )}
        <PricingSection />
        <FAQSection />
      </main>
      <SiteFooter />
    </div>
  );
}
