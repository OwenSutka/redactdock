# RedactDock

Privacy-first PDF redaction that runs entirely in the browser. Your PDF is never uploaded.

**Live site:** <https://redactdock.104-248-122-142.sslip.io>

**Redaction checker:** <https://redactdock.104-248-122-142.sslip.io/redaction-checker>

**PDF metadata remover:** <https://redactdock.104-248-122-142.sslip.io/pdf-metadata-remover>

![RedactDock redactor editing a synthetic bank statement](public/redactor-screenshot.png)

## What it does

- **Free:** open a PDF, drag black boxes over anything sensitive, export a flattened PDF. Up to 2 pages, no watermark, no account.
- **Pro — $19 once:** unlimited pages, automatic detection for SSNs, account/routing numbers, card numbers, IBANs, emails, phone numbers and dates of birth, plus redact-every-match for any name, address or term across all pages.
- **Real redaction:** exported pages are re-rendered as images with the boxes burned in and wrapped in a fresh PDF. The original text layer, hidden metadata, comments and attachments are not copied into the output.
- **No document uploads:** rendering, text extraction, search, redaction and export all happen in the browser. The server only handles orders, payment verification and license keys.
- **Works offline as a PWA:** after one online visit, a service worker caches the app shell, PDF engine, fonts, and guides. Redacting and exporting continue without a network connection.
- **Redaction reality checker:** a free local page that reads a PDF's text layer and reports whether selectable text remains — showing only counts and page numbers. A synthetic sample that looks redacted but still contains text is included for trying it.
- **PDF metadata remover:** inspect Title, Author, Creator, Producer, dates, and XMP presence, then download a locally rebuilt copy with the Info dictionary and XMP stream cleared. It removes document properties only, not page content, comments, or attachments.

## Stack

- React 19 + TypeScript + Vite
- PDF.js for rendering and text extraction; pdf-lib for the new flattened PDF
- Zero-dependency Node HTTP server (`server/`) for static hosting, licenses and checkout
- JSON file store in `server/data` (runtime data only; never committed)
- Playwright browser tests, Vitest unit tests

## Run locally

Requires Node 20+.

```bash
npm install
npm run build
npm start
```

Open <http://127.0.0.1:3101>. For frontend development with hot reload:

```bash
npm run dev
```

Do not open `dist/index.html` directly; serve the app through Vite or the Node server.

## Verify

```bash
npm test          # 31 unit tests: detection, geometry, licenses, payments, API, checker, metadata
npm run build     # type-check + production bundle
npm run test:e2e  # 5 browser flows incl. real PDF download, Pro checkout, checker, metadata remover (uses local Chrome)
```

The browser suite starts a mock Stripe API and the real app server on local ports. It verifies that exported PDFs contain zero extractable text and that the Pro flow unlocks the license after a confirmed payment.

## Configuration

Copy `.env.example` to `.env` and fill in only what you need:

| Variable | Purpose |
| --- | --- |
| `PORT`, `HOST`, `PUBLIC_URL` | Server bind address and public origin. |
| `PRICE_CENTS` | One-time Pro price in cents (default `1900`). |
| `DATA_DIR` | Where order/license state is stored (default `server/data`). |
| `ADMIN_TOKEN` | Bearer token for `GET /api/admin/stats`. |
| `STRIPE_SECRET_KEY` | Secret key for this business. A restricted live key needs Checkout Sessions write plus Prices and Products read. |
| `STRIPE_PRICE_ID` | Optional pre-created Stripe Price ID. When set, checkout uses that price; otherwise it creates dynamic `price_data` line items for `PRICE_CENTS`. |
| `STRIPE_API_BASE` | Override for tests (default `https://api.stripe.com`). |
| `CRYPTO_ENABLED`, `CRYPTO_PAY_TO` | Optional self-custodial USDC-on-Base fallback. Only a public receiving address belongs here, never a private key. |
| `CRYPTO_RPC_URL`, `CRYPTO_MIN_CONFIRMATIONS`, `CRYPTO_ORDER_TTL_MINUTES` | USDC verification settings. |
| `CRYPTO_CHAIN_NAME`, `CRYPTO_CHAIN_ID`, `CRYPTO_USDC_CONTRACT` | Network and token details. |

If neither Stripe nor crypto is configured, the site still works and the checkout window shows that checkout is not live yet.

### Payments

- **Card:** `POST /api/orders {"provider":"stripe"}` creates a Checkout Session (using `STRIPE_PRICE_ID` when configured). Stripe redirects to `/checkout?session_id=...`; the server confirms the session directly with Stripe before issuing a license key. No webhook secret is required.
- **USDC on Base:** `POST /api/orders {"provider":"crypto"}` returns a unique cent amount (for example `19.01 USDC`) and a receiving address. The server scans ERC-20 `Transfer` logs to that address and issues a license once the transfer has the configured confirmations.
- **Licenses:** random `RD-XXXX-XXXX-XXXX-XXXX` keys. The browser stores its key in local storage; the server stores a SHA-256 hash for validation. Pro is a lifetime grant, not a subscription.

## Privacy architecture

- No API route accepts PDF data. The only server-side data is order and license metadata.
- The Content-Security-Policy restricts connections to the same origin, blocking accidental third-party requests.
- No analytics, cookies, or external fonts.
- The export never copies the source PDF's objects: it embeds new JPEG page images with redaction rectangles drawn into the pixels.

## Project layout

```text
src/
  components/   Redactor, checkout modal, marketing sections, site chrome
  context/      AppProvider: config, license state, checkout state
  lib/          api, detection, PDF engine, geometry, redaction history, router, license storage
  pages/        Landing, pricing, redactor, legal, Stripe return, 404
server/         Node HTTP app, JSON store, Stripe + USDC payment logic
scripts/        PDF.js asset copy, synthetic statement generator, OG image, e2e mock Stripe
tests/          unit tests and Playwright e2e specs + fixtures
public/         static assets, robots, sitemap, llms.txt, sample statement, generated PDF.js assets
```

## License

MIT — see [LICENSE](LICENSE).
