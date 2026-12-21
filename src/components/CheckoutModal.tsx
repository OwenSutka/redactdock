import { useEffect, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import { api, type Order } from '../lib/api';
import { useApp } from '../context/AppContext';
import { navigate, usePathname } from '../lib/router';

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d="M12 3l7 3v5.5c0 4.2-2.7 7.6-7 9.5-4.3-1.9-7-5.3-7-9.5V6l7-3z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path d="M8.7 12l2.3 2.3 4.4-4.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

const FEATURES = [
  'Unlimited pages on every document',
  'Automatic detection of SSNs, account numbers, cards, emails, phones and more',
  'Redact every mention of any name, address, or term across the whole PDF',
  'Lifetime license — no subscription, no auto-renewal',
];

function formatCountdown(milliseconds: number): string {
  const total = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function CheckoutModal() {
  const {
    config,
    configError,
    reloadConfig,
    licenseStatus,
    licenseKey,
    activateLicense,
    acceptOrderLicense,
    signOutLicense,
    checkoutOpen,
    checkoutReason,
    closeCheckout,
  } = useApp();
  const pathname = usePathname();
  const [step, setStep] = useState<'choose' | 'crypto'>('choose');
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [tick, setTick] = useState(Date.now());
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreKey, setRestoreKey] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!checkoutOpen) return;
    setStep('choose');
    setOrder(null);
    setBusy(null);
    setError(null);
    setNotice(null);
    setQr(null);
    setRestoreOpen(false);
    setRestoreKey('');
    setCopied(null);
    setTick(Date.now());
  }, [checkoutOpen]);

  useEffect(() => {
    if (!checkoutOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCheckout();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [checkoutOpen, closeCheckout]);

  useEffect(() => {
    if (!checkoutOpen || licenseStatus === 'pro') return;
    const timer = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [checkoutOpen, licenseStatus]);

  useEffect(() => {
    if (!order?.crypto) {
      setQr(null);
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(order.crypto.payTo, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#10231d', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQr(url);
      })
      .catch(() => {
        if (!cancelled) setQr(null);
      });
    return () => {
      cancelled = true;
    };
  }, [order?.crypto]);

  useEffect(() => {
    if (!checkoutOpen || !order || order.provider !== 'crypto' || order.status !== 'pending') return;
    let stopped = false;
    const orderId = order.id;
    const check = async () => {
      try {
        const updated = await api.verifyOrder(orderId);
        if (stopped) return;
        setOrder(updated);
        if (updated.status === 'paid' && updated.licenseKey) {
          acceptOrderLicense(updated.licenseKey);
        }
      } catch {
        // Temporary RPC hiccups should not interrupt the countdown or the next poll.
      }
    };
    const timer = window.setInterval(() => void check(), 5000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [checkoutOpen, order?.id, order?.provider, order?.status, acceptOrderLicense]);

  if (!checkoutOpen) return null;

  const priceCents = config?.priceCents ?? 1900;
  const priceLabel = `$${(priceCents / 100).toFixed(2)}`;
  const providersEnabled = Boolean(config && (config.stripe.enabled || config.crypto.enabled));
  const isPro = licenseStatus === 'pro';

  function copyText(text: string, label: string) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(label);
        window.setTimeout(() => setCopied((current) => (current === label ? null : current)), 1800);
      })
      .catch(() => setError('Could not copy automatically. Select the text and copy it manually.'));
  }

  async function startCheckout(provider: 'stripe' | 'crypto') {
    setBusy(provider);
    setError(null);
    setNotice(null);
    try {
      const created = await api.createOrder(provider);
      if (provider === 'stripe') {
        if (!created.checkoutUrl) throw new Error('Card checkout did not return a payment page.');
        window.location.assign(created.checkoutUrl);
        return;
      }
      setOrder(created);
      setStep('crypto');
      setTick(Date.now());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Checkout could not start. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  async function checkNow() {
    if (!order) return;
    setBusy('check');
    setError(null);
    setNotice(null);
    try {
      const updated = await api.verifyOrder(order.id);
      setOrder(updated);
      if (updated.status === 'paid' && updated.licenseKey) {
        acceptOrderLicense(updated.licenseKey);
      } else if (updated.status === 'expired') {
        setError('This payment quote expired. Start a new quote to continue.');
      } else {
        setNotice('No matching transfer yet. If you just sent it, wait a few seconds and check again.');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not check the payment right now.');
    } finally {
      setBusy(null);
    }
  }

  async function submitRestore(event: FormEvent) {
    event.preventDefault();
    if (!restoreKey.trim()) {
      setError('Enter your license key first.');
      return;
    }
    setBusy('restore');
    setError(null);
    setNotice(null);
    try {
      const valid = await activateLicense(restoreKey);
      if (!valid) {
        setError('That key is not valid. Check it and try again.');
        return;
      }
      setNotice('License restored on this device.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not verify that key right now.');
    } finally {
      setBusy(null);
    }
  }

  function goToApp() {
    closeCheckout();
    if (pathname !== '/app') navigate('/app');
  }

  const expiresAt = order ? new Date(order.expiresAt).getTime() : 0;
  const remaining = expiresAt - tick;
  const expired = remaining <= 0 || order?.status === 'expired';

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeCheckout();
      }}
    >
      <div className="checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
        <button className="modal-close" type="button" onClick={closeCheckout} aria-label="Close checkout">
          <CloseIcon />
        </button>

        {isPro ? (
          <div className="checkout-success">
            <div className="success-seal">
              <ShieldIcon />
            </div>
            <p className="eyebrow">PRO UNLOCKED</p>
            <h2 id="checkout-title">You&apos;re all set.</h2>
            <p className="modal-lede">
              Unlimited pages, automatic detection, and redact-all-matches are active on this device.
            </p>
            {licenseKey && (
              <div className="license-box">
                <div>
                  <span className="license-label">Your license key</span>
                  <code data-testid="license-key">{licenseKey}</code>
                </div>
                <button
                  type="button"
                  className="btn btn-small btn-ghost"
                  onClick={() => copyText(licenseKey, 'key')}
                >
                  {copied === 'key' ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}
            <p className="modal-fineprint">
              Save this key somewhere safe. It restores Pro on another browser. We don&apos;t collect your
              email, so there is no account recovery.
            </p>
            {notice && <p className="form-notice">{notice}</p>}
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="modal-actions">
              <button type="button" className="btn btn-primary btn-wide" onClick={goToApp}>
                {pathname === '/app' ? 'Back to the redactor' : 'Open the redactor'}
              </button>
            </div>
            <details className="license-options">
              <summary>License options</summary>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  signOutLicense();
                  setStep('choose');
                  setNotice(null);
                }}
              >
                Forget this license on this device
              </button>
            </details>
          </div>
        ) : step === 'crypto' && order?.crypto ? (
          <div className="checkout-crypto">
            <button
              type="button"
              className="text-button back-button"
              onClick={() => {
                setStep('choose');
                setOrder(null);
                setError(null);
                setNotice(null);
              }}
            >
              ← Choose another method
            </button>
            <p className="eyebrow">USDC ON {order.crypto.chainName.toUpperCase()}</p>
            <h2 id="checkout-title">Send {order.amountDisplay} USDC</h2>
            <p className="modal-lede">
              Your Pro license unlocks automatically when the transfer confirms. Send the exact amount
              shown.
            </p>
            <div className="crypto-grid">
              <div className="qr-frame">
                {qr ? (
                  <img src={qr} alt={`QR code for the ${order.crypto.chainName} payment address`} width={196} height={196} />
                ) : (
                  <div className="qr-placeholder">Preparing QR…</div>
                )}
              </div>
              <div className="crypto-details">
                <div className="crypto-amount">
                  <span>Amount</span>
                  <strong data-testid="crypto-amount">{order.amountDisplay} USDC</strong>
                </div>
                <div className="crypto-network">
                  <span>Network</span>
                  <strong>{order.crypto.chainName}</strong>
                </div>
                <div className="crypto-address">
                  <span>Receiving address</span>
                  <code data-testid="crypto-address">{order.crypto.payTo}</code>
                  <button
                    type="button"
                    className="text-button copy-address"
                    onClick={() => copyText(order.crypto!.payTo, 'address')}
                  >
                    {copied === 'address' ? 'Address copied' : 'Copy address'}
                  </button>
                </div>
              </div>
            </div>
            <div className={`payment-status ${expired ? 'is-expired' : ''}`} aria-live="polite">
              <span className="status-pulse" aria-hidden="true" />
              {expired ? (
                <span>Quote expired. Start a new one to get a fresh amount.</span>
              ) : (
                <>
                  <span>Waiting for transfer</span>
                  <span className="countdown" data-testid="crypto-countdown">
                    {formatCountdown(remaining)}
                  </span>
                </>
              )}
            </div>
            {notice && <p className="form-notice">{notice}</p>}
            {error && <p className="form-error" role="alert">{error}</p>}
            <p className="crypto-warning">
              Send only USDC on the Base network to this address. Orders use a unique cent amount so your
              transfer can be matched automatically.
            </p>
            <div className="modal-actions modal-actions-split">
              {expired ? (
                <button
                  type="button"
                  className="btn btn-primary btn-wide"
                  onClick={() => void startCheckout('crypto')}
                  disabled={busy !== null}
                >
                  {busy === 'crypto' ? 'Starting…' : 'Get a new quote'}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-wide"
                  onClick={() => void checkNow()}
                  disabled={busy !== null}
                >
                  {busy === 'check' ? 'Checking…' : 'Check payment now'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="checkout-choose">
            <p className="eyebrow">ONE-TIME PURCHASE · NO SUBSCRIPTION</p>
            <h2 id="checkout-title">Unlock RedactDock Pro</h2>
            <p className="modal-lede">
              Pay once, keep it for life. The free tier stays free, and your PDFs stay on your device.
            </p>
            {checkoutReason && (
              <div className="checkout-reason">
                <ShieldIcon />
                <p>{checkoutReason}</p>
              </div>
            )}
            <div className="checkout-price-row">
              <span className="checkout-price">{priceLabel}</span>
              <span className="checkout-price-note">one time · lifetime access</span>
            </div>
            <ul className="feature-checks">
              {FEATURES.map((feature) => (
                <li key={feature}>
                  <span className="check-mark">
                    <CheckIcon />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
            {configError && (
              <div className="form-error" role="alert">
                {configError}{' '}
                <button type="button" className="text-button" onClick={reloadConfig}>
                  Try again
                </button>
              </div>
            )}
            {error && <p className="form-error" role="alert">{error}</p>}
            {notice && <p className="form-notice">{notice}</p>}
            {!config && !configError ? (
              <p className="checkout-loading">Loading secure checkout…</p>
            ) : config && providersEnabled ? (
              <div className="provider-buttons">
                {config.stripe.enabled && (
                  <button
                    type="button"
                    className="btn btn-primary btn-wide"
                    onClick={() => void startCheckout('stripe')}
                    disabled={busy !== null}
                  >
                    {busy === 'stripe' ? 'Opening secure checkout…' : `Pay by card — ${priceLabel}`}
                  </button>
                )}
                {config.crypto.enabled && (
                  <button
                    type="button"
                    className={config.stripe.enabled ? 'btn btn-outline btn-wide' : 'btn btn-primary btn-wide'}
                    onClick={() => void startCheckout('crypto')}
                    disabled={busy !== null}
                  >
                    {busy === 'crypto' ? 'Preparing payment…' : `Pay with USDC on ${config.crypto.chainName}`}
                  </button>
                )}
                <p className="provider-note">
                  {config.stripe.enabled
                    ? 'Card payments are handled by Stripe. USDC is a self-custodial option on Base.'
                    : 'USDC is verified on-chain and unlocks your license automatically.'}
                </p>
              </div>
            ) : config ? (
              <div className="checkout-disabled" role="status">
                <strong>Checkout isn&apos;t live yet.</strong>
                <span>Please try again shortly, or restore a license key below.</span>
                <button type="button" className="text-button" onClick={reloadConfig}>
                  Refresh checkout status
                </button>
              </div>
            ) : null}
            <div className="restore-section">
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setRestoreOpen((open) => !open);
                  setError(null);
                }}
                aria-expanded={restoreOpen}
              >
                {restoreOpen ? 'Hide license restore' : 'Already have a license key?'}
              </button>
              {restoreOpen && (
                <form className="restore-form" onSubmit={submitRestore}>
                  <label htmlFor="restore-key" className="sr-only">
                    License key
                  </label>
                  <input
                    id="restore-key"
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="RD-XXXX-XXXX-XXXX-XXXX"
                    value={restoreKey}
                    onChange={(event) => setRestoreKey(event.target.value)}
                  />
                  <button type="submit" className="btn btn-small btn-ghost" disabled={busy !== null}>
                    {busy === 'restore' ? 'Checking…' : 'Restore'}
                  </button>
                </form>
              )}
            </div>
            <p className="modal-fineprint">
              No account. No auto-renewal. See our <a href="/refunds">refund policy</a>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
