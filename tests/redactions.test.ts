import { describe, expect, it } from 'vitest';
import { makeRect, pointerToNormalized, isUsableRect, redactedFileName, formatBytes } from '../src/lib/geometry';
import {
  addWithoutDuplicates,
  initialRedactionState,
  redactionReducer,
  type Redaction,
} from '../src/lib/redactions';
import { normalizeLicenseInput } from '../src/lib/license';

const mark = (overrides: Partial<Redaction> = {}): Redaction => ({
  id: 'r1',
  page: 1,
  x: 0.2,
  y: 0.3,
  w: 0.1,
  h: 0.05,
  source: 'manual',
  ...overrides,
});

describe('geometry helpers', () => {
  it('makes a clamped rectangle from any drag direction', () => {
    const rect = makeRect(0.8, 0.7, 0.2, 0.1);
    expect(rect.x).toBeCloseTo(0.2);
    expect(rect.y).toBeCloseTo(0.1);
    expect(rect.w).toBeCloseTo(0.6);
    expect(rect.h).toBeCloseTo(0.6);
    expect(makeRect(-0.2, -0.3, 1.5, 1.2)).toEqual({ x: 0, y: 0, w: 1, h: 1 });
    expect(isUsableRect({ x: 0.1, y: 0.1, w: 0.0001, h: 0.05 })).toBe(false);
    expect(isUsableRect({ x: 0.1, y: 0.1, w: 0.01, h: 0.01 })).toBe(true);
  });

  it('converts pointer positions to normalized page coordinates', () => {
    expect(pointerToNormalized(150, 250, { left: 100, top: 200, width: 200, height: 100 })).toEqual({
      x: 0.25,
      y: 0.5,
    });
  });

  it('builds safe download filenames and readable sizes', () => {
    expect(redactedFileName('Bank Statement Nov.PDF')).toBe('Bank Statement Nov-redacted.pdf');
    expect(redactedFileName('a/b:c.pdf')).toBe('a-b-c-redacted.pdf');
    expect(redactedFileName('')).toBe('document-redacted.pdf');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
  });
});

describe('redaction history', () => {
  it('supports commit, undo, redo and reset', () => {
    let state = initialRedactionState();
    const first = mark();
    state = redactionReducer(state, { type: 'commit', updater: [first] });
    expect(state.present).toEqual([first]);
    const second = mark({ id: 'r2', x: 0.5 });
    state = redactionReducer(state, { type: 'commit', updater: [...state.present, second] });
    expect(state.present).toHaveLength(2);

    state = redactionReducer(state, { type: 'undo' });
    expect(state.present).toEqual([first]);
    expect(state.future).toHaveLength(1);
    state = redactionReducer(state, { type: 'redo' });
    expect(state.present).toEqual([first, second]);
    state = redactionReducer(state, { type: 'reset' });
    expect(state).toEqual(initialRedactionState());
  });

  it('clears the redo stack after a new commit', () => {
    let state = initialRedactionState();
    state = redactionReducer(state, { type: 'commit', updater: [mark()] });
    state = redactionReducer(state, { type: 'undo' });
    state = redactionReducer(state, { type: 'commit', updater: [mark({ id: 'new', y: 0.7 })] });
    expect(state.present[0].id).toBe('new');
    expect(state.future).toEqual([]);
  });

  it('does not duplicate the same scan result but allows a distinct box', () => {
    const existing = [mark()];
    expect(addWithoutDuplicates(existing, [mark({ id: 'same' })])).toBe(existing);
    const added = addWithoutDuplicates(existing, [mark(), mark({ id: 'r2', x: 0.4 })]);
    expect(added).toHaveLength(2);
    expect(added[1].id).toBe('r2');
  });
});

describe('license input formatting', () => {
  it('accepts lowercase, spaces, missing hyphens, and canonical keys', () => {
    expect(normalizeLicenseInput('rd-abcd-efgh-jklm-npqr')).toBe('RD-ABCD-EFGH-JKLM-NPQR');
    expect(normalizeLicenseInput(' RD ABCD EFGH JKLM NPQR ')).toBe('RD-ABCD-EFGH-JKLM-NPQR');
    expect(normalizeLicenseInput('RDABCDEFGHJKLMNPQR')).toBe('RD-ABCD-EFGH-JKLM-NPQR');
    expect(normalizeLicenseInput('nope')).toBe('NOPE');
  });
});
