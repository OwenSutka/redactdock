import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument } from 'pdf-lib';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = (process.env.LIVE_URL || 'https://redactdock.104-248-122-142.sslip.io').replace(/\/+$/, '');
const fixture = join(root, 'tests', 'fixtures', 'two-page-statement.pdf');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
const badResponses = [];
const writeRequests = [];
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
page.on('pageerror', (error) => errors.push(error.message));
page.on('response', (response) => {
  if (response.status() >= 500) badResponses.push(`${response.status()} ${response.url()}`);
});
page.on('request', (request) => {
  if (request.method() !== 'GET' && request.url().includes('/api/')) writeRequests.push(request.url());
});

const started = Date.now();
await page.goto(`${base}/app`, { waitUntil: 'networkidle' });
await page.getByRole('heading', { name: /Black out anything/i }).waitFor();
await page.getByTestId('pdf-input').setInputFiles(fixture);
await page.getByTestId('file-name').waitFor();
if ((await page.getByTestId('file-name').innerText()) !== 'two-page-statement.pdf') {
  throw new Error('Uploaded file name did not appear');
}
await page.locator('.pdf-canvas').waitFor({ state: 'visible' });
await page.locator('.page-rendering').waitFor({ state: 'detached' }).catch(() => {});
const frame = await page.getByTestId('page-frame').boundingBox();
if (!frame) throw new Error('Page frame has no bounds');
await page.mouse.move(frame.x + frame.width * 0.19, frame.y + frame.height * 0.185);
await page.mouse.down();
await page.mouse.move(frame.x + frame.width * 0.38, frame.y + frame.height * 0.25, { steps: 8 });
await page.mouse.up();
if ((await page.getByTestId('redaction-count').innerText()) !== '1') throw new Error('Redaction was not added');
const [download] = await Promise.all([
  page.waitForEvent('download', { timeout: 60_000 }),
  page.getByTestId('export-button').click(),
]);
const downloaded = await download.path();
const bytes = readFileSync(downloaded);
const doc = await PDFDocument.load(bytes);
if (doc.getPageCount() !== 2) throw new Error('Export page count mismatch');
if (writeRequests.length !== 0) throw new Error(`Unexpected API write requests: ${writeRequests.join(', ')}`);
const probe = await getDocument({ data: new Uint8Array(bytes), useWorkerFetch: false, isEvalSupported: false }).promise;
let text = '';
for (let index = 1; index <= probe.numPages; index += 1) {
  const content = await (await probe.getPage(index)).getTextContent();
  text += content.items.map((item) => ('str' in item ? item.str : '')).join('');
}
await probe.destroy();
if (text.trim() !== '') throw new Error('Exported PDF unexpectedly contained extractable text');
if (errors.length) throw new Error(`Browser console errors: ${errors.join(' | ')}`);
if (badResponses.length) throw new Error(`Server errors: ${badResponses.join(' | ')}`);
console.log(
  JSON.stringify({
    ok: true,
    url: base,
    exportPages: doc.getPageCount(),
    exportedBytes: bytes.length,
    extractableTextCharacters: text.trim().length,
    apiWriteRequestsDuringFreeFlow: writeRequests.length,
    seconds: Number(((Date.now() - started) / 1000).toFixed(1)),
  }),
);
await browser.close();
