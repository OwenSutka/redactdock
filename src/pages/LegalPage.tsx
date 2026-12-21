import { useEffect, type ReactNode } from 'react';
import { SiteFooter, SiteHeader } from '../components/SiteChrome';
import { Link, usePathname } from '../lib/router';

interface LegalContent {
  title: string;
  description: string;
  updated: string;
  body: ReactNode;
}

const LEGAL_PAGES: Record<string, LegalContent> = {
  '/privacy': {
    title: 'Privacy Policy — RedactDock',
    description: 'How RedactDock handles your documents and data: PDFs stay in your browser.',
    updated: 'December 21, 2026',
    body: (
      <>
        <div className="legal-callout">
          <strong>The short version:</strong> your PDFs are processed entirely in your browser. We never
          receive your document, its text, its page images, or your redaction choices. No account is
          required.
        </div>
        <h2>1. Your documents</h2>
        <p>
          When you choose a PDF, it is opened with a PDF renderer running inside your browser tab. Page
          images, extracted text, search terms, and redaction boxes stay in that tab. Our server has no
          endpoint for uploading documents and does not receive them.
        </p>
        <p>
          Redacting and exporting can run without any network connection after the page has loaded.
          Export rebuilds every page as a new image inside a fresh PDF; original text layers and metadata
          are not included.
        </p>
        <h2>2. Information we do receive</h2>
        <p>
          Like most websites, our hosting server receives standard request information such as your IP
          address, browser user agent, requested path, timestamp, and response status. We use this only
          to deliver the site, prevent abuse, and keep the service reliable. We do not run advertising
          trackers or third-party analytics.
        </p>
        <h2>3. Orders and licenses</h2>
        <p>
          If you buy Pro, we create an order record containing an order ID, payment method, amount,
          status, timestamps, and the payment provider&apos;s transaction or blockchain transaction
          identifier. We also store your license key so it can be shown on your checkout screen and a
          one-way hash of the key to validate it later. We do not ask for or store your name, email
          address, or card details.
        </p>
        <p>
          Card payments are processed by Stripe. Cryptocurrency payments settle on a public blockchain;
          the receiving address and transaction are publicly visible by design. We do not control those
          third parties&apos; privacy practices.
        </p>
        <h2>4. Storage on your device</h2>
        <p>
          Your browser&apos;s local storage keeps your Pro license key and the time it was last verified.
          We do not set advertising cookies or use cross-site tracking. Clearing site data removes the
          saved key from that browser; keep a copy of your key if you want to restore it.
        </p>
        <h2>5. Retention and choices</h2>
        <p>
          Order and license records are kept as long as needed to honor a lifetime license and meet
          accounting and fraud-prevention obligations. Server request logs are rotated on a short
          schedule. You may ask us to delete order records that are not needed for those purposes by
          opening an issue on our public GitHub repository.
        </p>
        <h2>6. Security</h2>
        <p>
          We use TLS on the public site, restrict server access, and keep the payment server&apos;s
          credentials out of the browser. No method of transmission or storage is completely secure, so
          you should still review every exported PDF before sharing it.
        </p>
        <h2>7. Changes</h2>
        <p>
          We may update this policy as the product changes. The date at the top shows the latest version.
        </p>
      </>
    ),
  },
  '/terms': {
    title: 'Terms of Use — RedactDock',
    description: 'Terms for using RedactDock’s in-browser PDF redaction tool and Pro license.',
    updated: 'December 21, 2026',
    body: (
      <>
        <h2>1. The service</h2>
        <p>
          RedactDock is a browser-based PDF redaction tool. The free tier lets you manually redact and
          export PDFs up to two pages. Pro is a one-time license that unlocks unlimited pages and
          automatic detection features for the features described on the site at the time of purchase.
        </p>
        <h2>2. Your documents and your responsibility</h2>
        <p>
          You keep all rights to the documents you process. You are responsible for having the right to
          modify and share each document, for placing redaction boxes over everything that must be
          removed, and for reviewing every page of the exported file before sharing it. Automatic
          detection can miss information, and text embedded in images cannot be detected automatically.
        </p>
        <p>
          Redaction works by rendering each page to an image and drawing the boxes into that image. The
          exported PDF is therefore not searchable or selectable. RedactDock does not provide legal,
          compliance, or professional advice.
        </p>
        <h2>3. License key</h2>
        <p>
          A Pro purchase gives you a personal, non-exclusive, non-transferable license to use the Pro
          features for your own work or internal business use on devices you control. Keep your license
          key confidential; do not publish it or resell access. You can restore your key on another
          browser by entering it in the checkout window.
        </p>
        <h2>4. Acceptable use</h2>
        <p>
          Do not use RedactDock to alter documents for unlawful or fraudulent purposes, to violate
          another person&apos;s rights, to attack or overload the service, to probe or bypass our
          security, or to resell or redistribute the service or its source code as a competing hosted
          product. The public source code may be used under the license included with that repository.
        </p>
        <h2>5. Payments</h2>
        <p>
          Pro is a one-time purchase in US dollars. No subscription is created and nothing renews
          automatically. Card payments are processed by Stripe; cryptocurrency payments are verified on
          the public blockchain shown at checkout. You are responsible for any taxes that apply to your
          purchase.
        </p>
        <h2>6. Disclaimers and limitation of liability</h2>
        <p>
          The service is provided “as is” and “as available” without warranties of any kind, express or
          implied, including fitness for a particular purpose. We do not warrant that automatic detection
          will find every sensitive item or that the service will be uninterrupted or error-free. To the
          fullest extent permitted by law, RedactDock will not be liable for indirect, incidental, or
          consequential damages, or for lost profits or data, arising from your use of the service.
        </p>
        <h2>7. Changes and termination</h2>
        <p>
          We may improve, change, or discontinue parts of the service. If we discontinue Pro entirely, we
          will make reasonable efforts to keep existing lifetime licenses working or provide a
          replacement. We may suspend access for violations of these terms.
        </p>
        <h2>8. Contact</h2>
        <p>
          Questions about these terms can be raised through the public GitHub repository. These terms
          are governed by the laws applicable at the operator&apos;s principal place of business, without
          regard to conflict-of-law rules.
        </p>
      </>
    ),
  },
  '/refunds': {
    title: 'Refund Policy — RedactDock',
    description: 'RedactDock’s refund policy for the one-time Pro license.',
    updated: 'December 21, 2026',
    body: (
      <>
        <div className="legal-callout">
          <strong>Try before you pay.</strong> The free tier uses the same local PDF rendering and
          flattened export as Pro on documents up to two pages. You can confirm that RedactDock works in
          your browser before purchasing.
        </div>
        <h2>Digital product</h2>
        <p>
          Pro is a digital license delivered immediately after payment. Because the free tier lets you
          evaluate the core redaction and export behavior before buying, all sales are final except
          where a refund is required by applicable law.
        </p>
        <h2>If something goes wrong</h2>
        <p>
          If you were charged more than once, paid but never received a license key, or the purchased
          features do not work on a supported browser, open an issue on the public GitHub repository with
          your order ID (never share your license key or payment credentials). We will investigate the
          order record and, where appropriate, issue a refund or replacement key.
        </p>
        <h2>Chargebacks</h2>
        <p>
          If you believe a charge is fraudulent, contact your card issuer or wallet provider as well as
          raising a GitHub issue so the order can be frozen while it is reviewed.
        </p>
      </>
    ),
  },
};

export function LegalPage() {
  const pathname = usePathname();
  const content = LEGAL_PAGES[pathname];
  useEffect(() => {
    if (!content) return;
    document.title = content.title;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', content.description);
  }, [content]);

  if (!content) {
    return (
      <div className="landing">
        <SiteHeader />
        <main className="subpage-main">
          <div className="simple-page-card">
            <h1>Page not found</h1>
            <p>That legal page doesn&apos;t exist.</p>
            <Link to="/" className="btn btn-primary">
              Back home
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="landing">
      <SiteHeader />
      <main className="legal-main">
        <div className="legal-head">
          <p className="eyebrow">LEGAL</p>
          <h1>{pathname === '/privacy' ? 'Privacy Policy' : pathname === '/terms' ? 'Terms of Use' : 'Refund Policy'}</h1>
          <p>Last updated: {content.updated}</p>
        </div>
        <div className="legal-body">{content.body}</div>
        <div className="legal-nav">
          <Link to="/privacy" className={pathname === '/privacy' ? 'is-current' : ''}>
            Privacy
          </Link>
          <Link to="/terms" className={pathname === '/terms' ? 'is-current' : ''}>
            Terms
          </Link>
          <Link to="/refunds" className={pathname === '/refunds' ? 'is-current' : ''}>
            Refunds
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
