import type { Rect } from './geometry';

export type RedactionSource = 'manual' | 'auto' | 'term';

export interface Redaction extends Rect {
  id: string;
  page: number;
  label?: string;
  source: RedactionSource;
}

export interface RedactionState {
  past: Redaction[][];
  present: Redaction[];
  future: Redaction[][];
}

export type RedactionAction =
  | { type: 'commit'; updater: Redaction[] | ((current: Redaction[]) => Redaction[]) }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset' };

const HISTORY_LIMIT = 60;

export function initialRedactionState(): RedactionState {
  return { past: [], present: [], future: [] };
}

export function redactionReducer(state: RedactionState, action: RedactionAction): RedactionState {
  switch (action.type) {
    case 'commit': {
      const next =
        typeof action.updater === 'function' ? action.updater(state.present) : action.updater;
      if (next === state.present) return state;
      return {
        past: [...state.past.slice(-(HISTORY_LIMIT - 1)), state.present],
        present: next,
        future: [],
      };
    }
    case 'undo': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future],
      };
    }
    case 'redo': {
      if (state.future.length === 0) return state;
      const [next, ...rest] = state.future;
      return {
        past: [...state.past, state.present],
        present: next,
        future: rest,
      };
    }
    case 'reset':
      return initialRedactionState();
  }
}

export function isNearDuplicate(left: Redaction, right: Redaction, tolerance = 0.006): boolean {
  return (
    left.page === right.page &&
    Math.abs(left.x - right.x) <= tolerance &&
    Math.abs(left.y - right.y) <= tolerance &&
    Math.abs(left.w - right.w) <= tolerance &&
    Math.abs(left.h - right.h) <= tolerance
  );
}

export function addWithoutDuplicates(current: Redaction[], additions: Redaction[]): Redaction[] {
  const accepted: Redaction[] = [];
  for (const addition of additions) {
    if (current.some((existing) => isNearDuplicate(existing, addition))) continue;
    if (accepted.some((existing) => isNearDuplicate(existing, addition))) continue;
    accepted.push(addition);
  }
  return accepted.length ? [...current, ...accepted] : current;
}
