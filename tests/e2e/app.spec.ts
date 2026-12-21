import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PDFDocument, PDFName } from 'pdf-lib';
import { extractPdfText } from './helpers';

const FIXTURES = join(process.cwd(), 'tests', 'fixtures');
const SAMPLE = join(process.cwd(), 'public', 'sample-bank-statement.pdf');

async function waitForPageCanvas(page: import('@playwright/test').Page) {
  await page.locator('.pdf-canvas').waitFor({ state: 'visible' });
  await expect(page.locator('.page-rendering')).toHaveCount(0);
}

async function drawBox(
  page: import('@playwright/test').Page,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
) {
  const frame = await page.getByTestId('page-frame').boundingBox();
  expect(frame).not.toBeNull();
  await page.mouse.move(frame!.x + frame!.width * x1, frame!.y + frame!.height * y1);
  await page.mouse.down();
  await page.mouse.move(frame!.x + frame!.width * x2, frame!.y + frame!.height * y2, { steps: 8 });
  await page.mouse.up();
}

test('landing page communicates the offer and has no horizontal overflow', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Redact the PDF');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.getByText('0 bytes uploaded').first()).toBeVisible();
  await expect(page.getByText('ONE-TIME PURCHASE').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: /If you wouldn't email it/i })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(overflow).toBe(false);
  await page.screenshot({ path: 'test-results/landing-desktop.png', fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const mobileOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(mobileOverflow).toBe(false);
  await page.screenshot({ path: 'test-results/landing-mobile.png', fullPage: true });
});

test('free flow redacts a 2-page PDF locally and exports a flattened image-only PDF', async ({ page }) => {
  const writeRequests: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET' && request.url().includes('/api/')) writeRequests.push(request.url());
  });

  await page.goto('/app');
  await expect(page.getByRole('heading', { name: /Black out anything/i })).toBeVisible();
  await page.getByTestId('pdf-input').setInputFiles(join(FIXTURES, 'two-page-statement.pdf'));
  await expect(page.getByTestId('file-name')).toHaveText('two-page-statement.pdf');
  await expect(page.getByTestId('page-indicator')).toHaveText('Page 1 of 2');
  await waitForPageCanvas(page);

  const canvas = await page.locator('.pdf-canvas').evaluate((element) => {
    const node = element as HTMLCanvasElement;
    return { width: node.width, height: node.height };
  });
  expect(canvas.width).toBeGreaterThan(300);
  expect(canvas.height).toBeGreaterThan(400);

  await drawBox(page, 0.19, 0.185, 0.38, 0.25);
  await expect(page.getByTestId('redaction-box')).toHaveCount(1);
  await expect(page.getByTestId('redaction-count')).toHaveText('1');
  await page.screenshot({ path: 'test-results/redactor-free.png' });

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('export-button').click(),
  ]);
  expect(download.suggestedFilename()).toBe('two-page-statement-redacted.pdf');
  const path = await download.path();
  expect(path).toBeTruthy();
  const bytes = readFileSync(path!);
  const output = await PDFDocument.load(bytes);
  expect(output.getPageCount()).toBe(2);
  const xObjects = output.getPage(0).node.Resources()?.lookup(PDFName.of('XObject'));
  expect(xObjects).toBeTruthy();
  expect((await extractPdfText(new Uint8Array(bytes))).trim()).toBe('');
  await expect(page.getByTestId('toast')).toContainText('Redacted PDF downloaded');
  expect(writeRequests).toEqual([]);
});

test('free scan explains the upsell, then card checkout unlocks Pro, auto-redaction and 4-page export', async ({
  page,
}) => {
  await page.goto('/app');
  await page.getByRole('button', { name: /Try a sample bank statement/i }).click();
  await expect(page.getByTestId('file-name')).toHaveText('sample-bank-statement.pdf');
  await expect(page.getByTestId('page-indicator')).toHaveText('Page 1 of 4');
  await waitForPageCanvas(page);

  await page.getByTestId('scan-button').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const paywall = await dialog.innerText();
  const found = paywall.match(/We found (\d+) likely sensitive items?/);
  expect(found).not.toBeNull();
  expect(Number(found![1])).toBeGreaterThanOrEqual(6);
  await page.getByRole('button', { name: 'Close checkout' }).click();
  await expect(dialog).toHaveCount(0);

  await page.getByTestId('scan-button').click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: /Pay by card/ }).click();
  await page.waitForURL('**/checkout?session_id=*', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: /Payment confirmed/i })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('checkout-license-key')).toHaveText(/^RD-/);
  await page.getByRole('main').getByRole('link', { name: 'Open the redactor' }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByText('Pro unlocked').first()).toBeVisible();

  await page.getByRole('button', { name: /Try a sample bank statement/i }).click();
  await expect(page.getByTestId('page-indicator')).toHaveText('Page 1 of 4');
  await waitForPageCanvas(page);

  await page.getByTestId('scan-button').click();
  await expect(page.getByTestId('toast')).toContainText(/Added \d+ automatic redactions?/, {
    timeout: 30_000,
  });
  const afterScan = Number(await page.getByTestId('redaction-count').innerText());
  expect(afterScan).toBeGreaterThanOrEqual(6);
  await page.screenshot({ path: 'test-results/redactor-pro.png' });

  await page.getByTestId('term-input').fill('Jane Demo');
  await page.locator('.term-form button[type=submit]').click();
  await expect(page.getByTestId('toast')).toContainText(/Redacted \d+ match/);
  const afterTerm = Number(await page.getByTestId('redaction-count').innerText());
  expect(afterTerm).toBeGreaterThan(afterScan);

  await expect(page.getByTestId('export-button')).toBeEnabled({ timeout: 30_000 });
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 60_000 }),
    page.getByTestId('export-button').click(),
  ]);
  expect(download.suggestedFilename()).toBe('sample-bank-statement-redacted.pdf');
  const path = await download.path();
  expect(path).toBeTruthy();
  const bytes = readFileSync(path!);
  const output = await PDFDocument.load(bytes);
  expect(output.getPageCount()).toBe(4);
  expect((await extractPdfText(new Uint8Array(bytes))).trim()).toBe('');

  await page.reload();
  await expect(page.getByText('Pro unlocked').first()).toBeVisible();
});

test('redaction checker detects a text layer in a raw PDF and a clean result in a flattened export', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
  });

  await page.goto('/redaction-checker');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Is your PDF redaction actually real?',
  );
  await page.getByTestId('checker-input').setInputFiles(join(FIXTURES, 'two-page-statement.pdf'));
  await expect(page.getByTestId('checker-result')).toContainText(
    'This PDF still contains selectable text.',
  );
  await expect(page.getByTestId('checker-result')).toContainText('2 of 2 pages');
  await page.getByRole('button', { name: 'Try the fake-redaction sample' }).click();
  await expect(page.getByTestId('checker-result')).toContainText(
    'sample-fake-redaction.pdf',
  );
  await expect(page.getByTestId('checker-result')).toContainText(
    'This PDF still contains selectable text.',
  );

  await page.goto('/app');
  await page.getByTestId('pdf-input').setInputFiles(join(FIXTURES, 'two-page-statement.pdf'));
  await waitForPageCanvas(page);
  await drawBox(page, 0.19, 0.185, 0.38, 0.25);
  await expect(page.getByTestId('redaction-count')).toHaveText('1');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('export-button').click(),
  ]);
  const exported = readFileSync(await download.path());

  await page.goto('/redaction-checker');
  await page.getByTestId('checker-input').setInputFiles({
    name: 'two-page-statement-redacted.pdf',
    mimeType: 'application/pdf',
    buffer: exported,
  });
  await expect(page.getByTestId('checker-result')).toContainText('No extractable text found.');
  await expect(page.getByTestId('checker-result')).toContainText('2 pages');
  expect(writes).toEqual([]);
});

test('metadata remover inspects document properties and downloads a cleaned copy locally', async ({
  page,
}) => {
  const doc = await PDFDocument.create();
  doc.addPage();
  doc.setTitle('Private notes');
  doc.setAuthor('Jane Example');
  doc.setCreator('Test Writer');
  const original = Buffer.from(await doc.save());
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(`${request.method()} ${request.url()}`);
  });

  await page.goto('/pdf-metadata-remover');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Remove metadata from a PDF.');
  await page.getByTestId('metadata-input').setInputFiles({
    name: 'tagged.pdf',
    mimeType: 'application/pdf',
    buffer: original,
  });
  await expect(page.getByTestId('metadata-result')).toContainText('Private notes');
  await expect(page.getByTestId('metadata-result')).toContainText('Jane Example');
  await expect(page.getByTestId('metadata-result')).toContainText('Test Writer');

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download a copy with metadata removed' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('tagged-metadata-removed.pdf');
  const cleaned = readFileSync(await download.path());
  const output = await PDFDocument.load(cleaned, { updateMetadata: false });
  expect(output.getTitle()).toBeUndefined();
  expect(output.getAuthor()).toBeUndefined();
  expect(output.getCreator()).toBeUndefined();
  await expect(page.getByTestId('metadata-result')).toContainText('the metadata was cleared');
  expect(writes).toEqual([]);
});
