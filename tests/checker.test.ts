import { describe, expect, it } from 'vitest';
import { summarizePdfText } from '../src/lib/checker';

describe('summarizePdfText', () => {
  it('counts non-whitespace text and reports only pages with text', () => {
    const pages = [
      [{ text: 'Account 1234', boxes: [null] }],
      [{ text: '   ', boxes: [null] }],
      [{ text: 'One two', boxes: [null] }, { text: 'three', boxes: [null] }],
    ];
    expect(summarizePdfText(pages)).toEqual({
      pageCount: 3,
      textChars: 22,
      pagesWithText: [1, 3],
    });
  });

  it('reports a clean image-only document', () => {
    expect(summarizePdfText([[], []])).toEqual({
      pageCount: 2,
      textChars: 0,
      pagesWithText: [],
    });
  });
});
