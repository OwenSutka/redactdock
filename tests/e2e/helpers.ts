import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const doc = await getDocument({
    data: bytes.slice(),
    useWorkerFetch: false,
    isEvalSupported: false,
  }).promise;
  try {
    const chunks: string[] = [];
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
      const page = await doc.getPage(pageNumber);
      const content = await page.getTextContent();
      for (const item of content.items) {
        if ('str' in item) chunks.push(item.str);
      }
      chunks.push('\n');
    }
    return chunks.join(' ');
  } finally {
    await doc.destroy();
  }
}
