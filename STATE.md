# RedactDock — checkpoint

## Objective and hard boundaries
- Build a standalone, fully online, self-serve business that makes real revenue.
- Do NOT use any other business, brand, domain, data, code, account, mailbox, or payment account. Only the droplet as shared infrastructure and a new GitHub repo are reused.
- No manual customer interaction in the product. No new spending or account signup without owner authority.

## Chosen business (2026-12-21)
- Brand: **RedactDock** — local-first PDF redaction for sensitive documents.
- Wedge: users redact bank statements, IDs, contracts without uploading files. Everything runs in the browser.
- Free: manual redaction/export up to 2 pages, no watermark.
- Pro: $19 one-time lifetime; unlimited pages, automatic sensitive-data detection, and one-click search-term redaction across the document.
- Export rasterizes pages with boxes burned in, stripping original text/metadata.
- Hosting: isolated Node service on droplet port 3101 + own Nginx hostname + Let's Encrypt. Working hostname TBD (sslip.io); brandable standalone domain to be supplied later.
- Payments: card checkout code supports a dedicated Stripe account via env when owner provides one; self-custodial USDC-on-Base fallback for immediate autonomous payments. No other business's payment credentials.

## Why this idea
- Clear urgent use case, self-serve, no customer interaction, no external runtime API, fully functional locally.
- Strong privacy differentiation and product-led free tier; can be marketed through SEO, GitHub, free tools, and directories.

## Next actions
1. Scaffold repo and commit base files.
2. Build React/Vite client engine + UI + landing.
3. Build zero-dependency Node license/order server.
4. Run tests/build/e2e.
5. Deploy isolated and publish GitHub repo.
6. Set up payments and begin distribution; report only verified revenue.
