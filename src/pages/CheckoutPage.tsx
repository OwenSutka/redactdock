import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Link } from '../lib/router';
import { SiteFooter, SiteHeader } from '../components/SiteChrome';

type CheckoutState =
  | { phase: 'loading' }
  | { phase: 'success'; key: string | null }
  | { phase: 'error'; message: string };

export function CheckoutPage() {
  const { acceptOrderLicense, licenseKey, licenseStatus } = useApp();
  const [state, setState] = useState<CheckoutState>({ phase: 'loading' });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.title = 'Finishing your purchase — RedactDock';
    const sessionId = new URLSearchParams(window.location.search).get('session_id');
    if (!sessionId) {
      setState({
        phase: 'error',
        message: 'No checkout session was found. If you cancelled, you were not charged.',
      });
      return;
    }
    let cancelled = false;
    api
      .completeStripe(sessionId)
      .then((order) => {
        if (cancelled) return;
        if (order.status !== 'paid' || !order.licenseKey) {
          setState({ phase: 'error', message: 'Your payment has not completed yet. If you were charged, reload this page.' });
          return;
        }
        acceptOrderLicense(order.licenseKey);
        setState({ phase: 'success', key: order.licenseKey });
      })
      .catch((error: Error) => {
        if (cancelled) return;
        setState({
          phase: 'error',
          message: error.message || 'We could not confirm that checkout. If you were charged, reload this page.',
        });
      });
    return () => {
      cancelled = true;
    };
  }, [acceptOrderLicense]);

  useEffect(() => {
    if (state.phase === 'success' && !state.key && licenseStatus === 'pro' && licenseKey) {
      setState({ phase: 'success', key: licenseKey });
    }
  }, [state, licenseKey, licenseStatus]);

  function copyKey() {
    if (state.phase !== 'success' || !state.key) return;
    navigator.clipboard
      .writeText(state.key)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => undefined);
  }

  return (
    <div className="landing">
      <SiteHeader />
      <main className="checkout-page-main">
        <div className="checkout-result-card">
          {state.phase === 'loading' && (
            <>
              <div className="result-spinner" aria-hidden="true" />
              <p className="eyebrow">ONE MOMENT</p>
              <h1>Confirming your payment…</h1>
              <p>We&apos;re checking the payment directly with the checkout provider. Don&apos;t close this tab.</p>
            </>
          )}
          {state.phase === 'error' && (
            <>
              <div className="result-icon result-icon-error">!</div>
              <p className="eyebrow">CHECKOUT NOT COMPLETED</p>
              <h1>We couldn&apos;t confirm that payment.</h1>
              <p role="alert">{state.message}</p>
              <div className="result-actions">
                <Link to="/pricing" className="btn btn-primary">
                  Back to pricing
                </Link>
                <Link to="/app" className="btn btn-outline">
                  Open the redactor
                </Link>
              </div>
            </>
          )}
          {state.phase === 'success' && (
            <>
              <div className="result-icon result-icon-success">✓</div>
              <p className="eyebrow">PRO UNLOCKED</p>
              <h1>Payment confirmed. You&apos;re Pro.</h1>
              <p>Unlimited pages, automatic detection, and redact-all-matches are active in this browser.</p>
              {state.key && (
                <div className="license-box result-license">
                  <div>
                    <span className="license-label">Your license key</span>
                    <code data-testid="checkout-license-key">{state.key}</code>
                  </div>
                  <button type="button" className="btn btn-small btn-ghost" onClick={copyKey}>
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
              <p className="modal-fineprint">
                Save your key somewhere safe. It restores Pro on other browsers, and we don&apos;t collect
                your email for account recovery.
              </p>
              <div className="result-actions">
                <Link to="/app" className="btn btn-primary">
                  Open the redactor
                </Link>
              </div>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
