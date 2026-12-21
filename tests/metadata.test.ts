import { describe, expect, it } from 'vitest';
import { PDFDocument, PDFName, PDFString } from 'pdf-lib';
import { readPdfMetadata, removePdfMetadata } from '../src/lib/metadata';

async function taggedPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage();
  doc.setTitle('Internal merger notes');
  doc.setAuthor('Jane Example');
  doc.setSubject('Confidential');
  doc.setKeywords(['draft', 'private']);
  doc.setCreator('Writer App');
  doc.setProducer('Export Engine');
  doc.catalog.set(PDFName.of('Metadata'), PDFString.of('dummy xmp'));
  return doc.save();
}

describe('PDF metadata', () => {
  it('reads common document properties and XMP presence', async () => {
    const report = await readPdfMetadata(await taggedPdf());
    expect(report.pageCount).toBe(1);
    expect(report.hasXmp).toBe(true);
    expect(report.entries.find((entry) => entry.label === 'Title')?.value).toBe('Internal merger notes');
    expect(report.entries.find((entry) => entry.label === 'Author')?.value).toBe('Jane Example');
    expect(report.entries.find((entry) => entry.label === 'Producer')?.value).toBe('Export Engine');
  });

  it('clears the Info dictionary and the XMP stream', async () => {
    const cleaned = await removePdfMetadata(await taggedPdf());
    const report = await readPdfMetadata(cleaned);
    expect(report.entries).toEqual([]);
    expect(report.hasXmp).toBe(false);
    const reloaded = await PDFDocument.load(cleaned, { updateMetadata: false });
    expect(reloaded.getPageCount()).toBe(1);
    expect(reloaded.getTitle()).toBeUndefined();
    expect(reloaded.getAuthor()).toBeUndefined();
  });
});
