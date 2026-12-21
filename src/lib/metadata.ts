import { PDFDocument, PDFName } from 'pdf-lib';
import type { PDFDict } from 'pdf-lib';

export interface PdfMetadataEntry {
  label: string;
  value: string;
}

export interface PdfMetadataReport {
  pageCount: number;
  entries: PdfMetadataEntry[];
  hasXmp: boolean;
}

function formatDate(date: Date | undefined): string | undefined {
  if (!date || Number.isNaN(date.getTime())) return undefined;
  return date.toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC');
}

export async function readPdfMetadata(bytes: Uint8Array): Promise<PdfMetadataReport> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const entries: PdfMetadataEntry[] = [];
  const add = (label: string, value: string | undefined) => {
    if (value && value.trim()) entries.push({ label, value });
  };
  add('Title', doc.getTitle());
  add('Author', doc.getAuthor());
  add('Subject', doc.getSubject());
  add('Keywords', doc.getKeywords());
  add('Creator', doc.getCreator());
  add('Producer', doc.getProducer());
  add('Created', formatDate(doc.getCreationDate()));
  add('Modified', formatDate(doc.getModificationDate()));
  return {
    pageCount: doc.getPageCount(),
    entries,
    hasXmp: doc.catalog.get(PDFName.of('Metadata')) !== undefined,
  };
}

export async function removePdfMetadata(bytes: Uint8Array): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const info = (doc as unknown as { getInfoDict(): PDFDict }).getInfoDict();
  for (const key of info.keys()) info.delete(key);
  doc.catalog.delete(PDFName.of('Metadata'));
  return doc.save();
}
