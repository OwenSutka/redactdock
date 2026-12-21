# RedactDock business spec

## Goal
Launch a standalone, fully online, self-serve business selling RedactDock Pro: privacy-first PDF redaction that runs entirely in the customer's browser.

## Product
- Free tool: open a PDF, draw redaction boxes, export a flattened PDF for documents up to 2 pages. No account, no upload, no watermark.
- Pro ($19 one-time, lifetime): unlimited pages, automatic detection of sensitive identifiers, and one-click redaction of every matching term (for example a name, address, or account number) across the document.
- Output pages are re-rendered to images with the redaction rectangles burned in, so original text and metadata are not carried into the exported file.

## Target customer
People and professionals who must share sensitive PDFs: applicants redacting bank statements for loans or rentals, bookkeepers, HR, legal, and healthcare staff.

## Inputs / outputs
- Input: a PDF selected by the user and optional redaction boxes or search terms.
- Output: a flattened redacted PDF downloaded directly by the browser; optional Pro license key.
- Server handles only orders, payment verification, license checks, and anonymous page counts. PDFs never leave the browser.

## Assumptions
- [verified] The existing droplet may be used as infrastructure only, isolated from every other app.
- [verified] GitHub account can host a new standalone public repo.
- [assumed] A dedicated merchant account for this business will be provided by the owner; until then a self-custodial USDC-on-Base payment option is included as a fully automated fallback. No other business's payment account or data is used.
- [assumed] The working brand is RedactDock. Public hosting starts on a dedicated sslip.io hostname until a standalone domain is provided.

## Non-goals
- No document uploads, OCR of scanned pages in v1, legal advice, fake testimonials, or fabricated revenue.
- No customers' files on the server; no support requiring manual customer interaction.

## Verification
- `npm test` passes unit tests for sensitive-data detection, PDF geometry, and payment/license logic.
- `npm run build` succeeds.
- Browser e2e test redacts a synthetic PDF, downloads the export, and verifies the redacted text is absent from the exported file's extractable text.
- Live checks: `/api/health` returns ok; `/` returns 200; `/app` loads; a mock-paid order issues a valid license and activation succeeds.
- Revenue is only reported from provider-confirmed paid orders.
