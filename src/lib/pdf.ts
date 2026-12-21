import { PDFDocument } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { buildLineMaps, type LineMap, type RawSpan } from './detect';
import { redactedFileName, type Rect } from './geometry';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

type TextContent = Awaited<ReturnType<PDFPageProxy['getTextContent']>>;
type TextItem = Extract<TextContent['items'][number], { str: string }>;

const RESOURCE_OPTIONS = {
  cMapUrl: '/pdfjs/cmaps/',
  cMapPacked: true,
  standardFontDataUrl: '/pdfjs/standard_fonts/',
};

export interface PageMeta {
  width: number;
  height: number;
}

export interface ExportRedaction extends Rect {
  page: number;
}

export interface ExportOptions {
  scale?: number;
  jpegQuality?: number;
  onProgress?: (done: number, total: number) => void;
}

function isTextItem(item: TextContent['items'][number]): item is TextItem {
  return 'str' in item;
}

export function spansFromTextContent(
  textContent: TextContent,
  viewport: ReturnType<pdfjs.PDFPageProxy['getViewport']>,
): RawSpan[] {
  const spans: RawSpan[] = [];
  if (viewport.width <= 0 || viewport.height <= 0) return spans;
  for (const item of textContent.items) {
    if (!isTextItem(item) || item.str.length === 0) continue;
    const width = item.width * viewport.scale;
    if (!Number.isFinite(width) || width <= 0) continue;
    const tx = pdfjs.Util.transform(viewport.transform, item.transform);
    const fontHeight = Math.hypot(tx[2], tx[3]) || item.height || 10;
    if (!Number.isFinite(fontHeight) || fontHeight <= 0) continue;
    const x = tx[4] / viewport.width;
    const y = (tx[5] - fontHeight) / viewport.height;
    const w = width / viewport.width;
    const h = fontHeight / viewport.height;
    if (![x, y, w, h].every(Number.isFinite)) continue;
    spans.push({ text: item.str, x, y, w, h });
  }
  return spans;
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The browser could not encode this page.'))),
      'image/jpeg',
      quality,
    );
  });
}

export class LoadedPdf {
  readonly fileName: string;
  readonly pageCount: number;
  readonly pages: PageMeta[];
  private readonly doc: PDFDocumentProxy;
  private closed = false;
  private queue: Promise<unknown> = Promise.resolve();

  private constructor(fileName: string, doc: PDFDocumentProxy, pages: PageMeta[]) {
    this.fileName = fileName;
    this.doc = doc;
    this.pageCount = pages.length;
    this.pages = pages;
  }

  static async load(fileName: string, bytes: Uint8Array): Promise<LoadedPdf> {
    const task = pdfjs.getDocument({
      data: bytes.slice(),
      ...RESOURCE_OPTIONS,
    });
    const doc = await task.promise;
    try {
      const pages: PageMeta[] = [];
      for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
        const page = await doc.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 1 });
        pages.push({ width: viewport.width, height: viewport.height });
        page.cleanup();
      }
      return new LoadedPdf(fileName, doc, pages);
    } catch (error) {
      await doc.destroy();
      throw error;
    }
  }

  private async requirePage(pageNumber: number) {
    if (this.closed) throw new Error('This document has been closed.');
    if (pageNumber < 1 || pageNumber > this.pageCount) throw new Error('Page not found.');
    return this.doc.getPage(pageNumber);
  }

  private runExclusive<T>(task: () => Promise<T>): Promise<T> {
    const result = this.queue.then(task, task);
    this.queue = result.catch(() => undefined);
    return result;
  }

  renderPage(pageNumber: number, scale: number): Promise<HTMLCanvasElement> {
    return this.runExclusive(async () => {
      const page = await this.requirePage(pageNumber);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const context = canvas.getContext('2d', { alpha: false });
      if (!context) throw new Error('Canvas is unavailable in this browser.');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, viewport, background: '#ffffff' }).promise;
      page.cleanup();
      return canvas;
    });
  }

  getPageLines(pageNumber: number): Promise<LineMap[]> {
    return this.runExclusive(async () => {
      const page = await this.requirePage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();
      const spans = spansFromTextContent(textContent, viewport);
      page.cleanup();
      return buildLineMaps(spans);
    });
  }

  async getAllPageLines(): Promise<LineMap[][]> {
    const all: LineMap[][] = [];
    for (let pageNumber = 1; pageNumber <= this.pageCount; pageNumber += 1) {
      all.push(await this.getPageLines(pageNumber));
    }
    return all;
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    await this.doc.destroy();
  }
}

export async function exportRedactedPdf(
  pdf: LoadedPdf,
  redactions: ExportRedaction[],
  options: ExportOptions = {},
): Promise<Uint8Array> {
  const scale = options.scale ?? 2;
  const jpegQuality = options.jpegQuality ?? 0.92;
  const out = await PDFDocument.create();
  for (let pageNumber = 1; pageNumber <= pdf.pageCount; pageNumber += 1) {
    options.onProgress?.(pageNumber - 1, pdf.pageCount);
    const canvas = await pdf.renderPage(pageNumber, scale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is unavailable in this browser.');
    context.fillStyle = '#000000';
    for (const box of redactions) {
      if (box.page !== pageNumber) continue;
      const x = Math.max(0, Math.floor(box.x * canvas.width));
      const y = Math.max(0, Math.floor(box.y * canvas.height));
      const right = Math.min(canvas.width, Math.ceil((box.x + box.w) * canvas.width));
      const bottom = Math.min(canvas.height, Math.ceil((box.y + box.h) * canvas.height));
      context.fillRect(x, y, Math.max(1, right - x), Math.max(1, bottom - y));
    }
    const blob = await canvasToBlob(canvas, jpegQuality);
    const image = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    const meta = pdf.pages[pageNumber - 1];
    const outputPage = out.addPage([meta.width, meta.height]);
    outputPage.drawImage(image, { x: 0, y: 0, width: meta.width, height: meta.height });
    canvas.width = 0;
    canvas.height = 0;
    options.onProgress?.(pageNumber, pdf.pageCount);
  }
  out.setTitle('Redacted document');
  out.setAuthor('');
  out.setCreator('RedactDock');
  out.setProducer('RedactDock');
  return out.save();
}

export function downloadPdf(bytes: Uint8Array, fileName: string): void {
  const blob = new Blob([bytes.slice().buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = redactedFileName(fileName);
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function bytesFromFile(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}
