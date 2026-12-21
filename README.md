# RedactDock

Privacy-first PDF redaction that runs entirely in the browser. Sensitive files never leave the device.

## Run

```bash
npm install
npm run dev
```

The production server serves the built frontend and the license API:

```bash
npm run build
npm start
```

## Verify

```bash
npm test
npm run build
npm run test:e2e
```

Licensing and payments are configured through environment variables documented in `.env.example`. PDF processing is client-side and has no server dependency.
