import type { LineMap } from './detect';

export interface PdfTextSummary {
  pageCount: number;
  textChars: number;
  pagesWithText: number[];
}

export function summarizePdfText(pages: LineMap[][]): PdfTextSummary {
  let textChars = 0;
  const pagesWithText: number[] = [];
  pages.forEach((lines, index) => {
    const pageChars = lines.reduce((total, line) => total + line.text.replace(/\s/g, '').length, 0);
    textChars += pageChars;
    if (pageChars > 0) pagesWithText.push(index + 1);
  });
  return { pageCount: pages.length, textChars, pagesWithText };
}
