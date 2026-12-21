export type FindingType =
  | 'ssn'
  | 'email'
  | 'card'
  | 'iban'
  | 'account'
  | 'routing'
  | 'dob'
  | 'phone';

export interface Finding {
  type: FindingType;
  label: string;
  start: number;
  end: number;
  value: string;
  priority: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RawSpan {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LineMap {
  text: string;
  boxes: Array<Box | null>;
}

interface PatternSpec {
  type: FindingType;
  label: string;
  regex: RegExp;
  group?: number;
  priority: number;
  validate?: (value: string) => boolean;
}

export const PATTERNS: PatternSpec[] = [
  {
    type: 'ssn',
    label: 'Social Security number',
    regex: /(?<!\d)\d{3}-\d{2}-\d{4}(?!\d)/g,
    priority: 0,
  },
  {
    type: 'email',
    label: 'Email address',
    regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    priority: 0,
  },
  {
    type: 'card',
    label: 'Card number',
    regex: /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g,
    priority: 1,
    validate: (value) => {
      const digits = value.replace(/\D/g, '');
      return digits.length >= 13 && digits.length <= 19 && passesLuhn(digits);
    },
  },
  {
    type: 'iban',
    label: 'IBAN',
    regex: /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,3})?\b/gi,
    priority: 1,
    validate: (value) => passesIban(value),
  },
  {
    type: 'routing',
    label: 'Routing number',
    regex: /\b(?:routing|aba|rtn)\s*(?:no\.?|number|#)?\s*[:#-]?\s*(\d{9})\b/gi,
    group: 1,
    priority: 2,
  },
  {
    type: 'account',
    label: 'Account number',
    regex:
      /\b(?:account|acct)(?:\s*(?:no\.?|number|#))?\s*[:#-]?\s*([Xx*•\d-]{4,24}(?:\s[\d-]{2,8})?)\b/gi,
    group: 1,
    priority: 2,
    validate: (value) => (value.match(/\d/g) ?? []).length >= 4,
  },
  {
    type: 'dob',
    label: 'Date of birth',
    regex:
      /\b(?:date\s+of\s+birth|dob|born)\s*[:#-]?\s*(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4})/gi,
    group: 1,
    priority: 3,
  },
  {
    type: 'phone',
    label: 'Phone number',
    regex: /(?<!\d)(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}(?!\d)/g,
    priority: 4,
  },
];

export function passesLuhn(digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = digits.charCodeAt(i) - 48;
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

export function passesIban(value: string): boolean {
  const compact = value.replace(/\s+/g, '').toUpperCase();
  if (compact.length < 15 || compact.length > 34) return false;
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(compact)) return false;
  const rearranged = compact.slice(4) + compact.slice(0, 4);
  let remainder = 0;
  for (const char of rearranged) {
    const code = char.charCodeAt(0);
    const digits = code >= 65 ? String(code - 55) : char;
    for (const digit of digits) {
      remainder = (remainder * 10 + Number(digit)) % 97;
    }
  }
  return remainder === 1;
}

function overlaps(a: { start: number; end: number }, b: { start: number; end: number }): boolean {
  return a.start < b.end && b.start < a.end;
}

export function findSensitive(text: string): Finding[] {
  const candidates: Finding[] = [];
  for (const spec of PATTERNS) {
    const regex = new RegExp(spec.regex.source, spec.regex.flags);
    for (const match of text.matchAll(regex)) {
      const raw = match[0];
      if (!raw || match.index === undefined) continue;
      const group = spec.group ?? 0;
      const captured = match[group];
      if (!captured) continue;
      if (spec.validate && !spec.validate(captured)) continue;
      const offset = raw.length - captured.length;
      candidates.push({
        type: spec.type,
        label: spec.label,
        start: match.index + offset,
        end: match.index + raw.length,
        value: captured,
        priority: spec.priority,
      });
    }
  }
  candidates.sort((a, b) => a.priority - b.priority || a.start - b.start);
  const accepted: Finding[] = [];
  for (const candidate of candidates) {
    if (accepted.some((other) => overlaps(candidate, other))) continue;
    accepted.push(candidate);
  }
  return accepted.sort((a, b) => a.start - b.start);
}

export function buildLineMaps(spans: RawSpan[]): LineMap[] {
  const usable = spans.filter((span) => span.text.length > 0 && span.w > 0 && span.h > 0);
  const sorted = [...usable].sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2));
  const groups: RawSpan[][] = [];
  const groupCenters: number[] = [];
  for (const span of sorted) {
    const center = span.y + span.h / 2;
    const lastIndex = groups.length - 1;
    if (lastIndex >= 0) {
      const tolerance = Math.max(span.h, groups[lastIndex][0].h) * 0.45;
      if (Math.abs(center - groupCenters[lastIndex]) <= tolerance) {
        groups[lastIndex].push(span);
        continue;
      }
    }
    groups.push([span]);
    groupCenters.push(center);
  }

  return groups.map((group) => {
    const ordered = [...group].sort((a, b) => a.x - b.x);
    let text = '';
    const boxes: Array<Box | null> = [];
    let previous: RawSpan | null = null;
    for (const span of ordered) {
      if (previous) {
        const gap = span.x - (previous.x + previous.w);
        const needsSpace =
          gap > Math.min(span.h, previous.h) * 0.18 &&
          !/\s$/.test(text) &&
          !/^\s/.test(span.text);
        if (needsSpace) {
          text += ' ';
          boxes.push({ x: previous.x + previous.w, y: span.y, w: 0, h: span.h });
        }
      }
      const spanText = span.text;
      const glyphWidth = span.w / Math.max(1, spanText.length);
      for (let i = 0; i < spanText.length; i += 1) {
        text += spanText[i];
        boxes.push({
          x: span.x + glyphWidth * i,
          y: span.y,
          w: glyphWidth,
          h: span.h,
        });
      }
      previous = span;
    }
    return { text, boxes };
  });
}

function unionBoxes(boxes: Array<Box | null>): Box | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let found = false;
  for (const box of boxes) {
    if (!box) continue;
    found = true;
    minX = Math.min(minX, box.x);
    minY = Math.min(minY, box.y);
    maxX = Math.max(maxX, box.x + box.w);
    maxY = Math.max(maxY, box.y + box.h);
  }
  if (!found) return null;
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

function padBox(box: Box, padding: number): Box {
  const x = Math.max(0, box.x - padding);
  const y = Math.max(0, box.y - padding);
  const right = Math.min(1, box.x + box.w + padding);
  const bottom = Math.min(1, box.y + box.h + padding);
  return { x, y, w: Math.max(0.004, right - x), h: Math.max(0.004, bottom - y) };
}

export interface LineFinding extends Finding {
  box: Box;
  lineIndex: number;
}

export function findSensitiveInLines(
  lines: LineMap[],
  padding = 0.002,
): LineFinding[] {
  const results: LineFinding[] = [];
  lines.forEach((line, lineIndex) => {
    for (const finding of findSensitive(line.text)) {
      const box = unionBoxes(line.boxes.slice(finding.start, finding.end));
      if (!box) continue;
      results.push({ ...finding, box: padBox(box, padding), lineIndex });
    }
  });
  return results;
}

export function findTermInLine(line: LineMap, term: string): Box[] {
  const needle = term.trim().toLowerCase();
  if (needle.length < 2) return [];
  const haystack = line.text.toLowerCase();
  const boxes: Box[] = [];
  let cursor = 0;
  for (;;) {
    const index = haystack.indexOf(needle, cursor);
    if (index < 0) break;
    const box = unionBoxes(line.boxes.slice(index, index + needle.length));
    if (box) boxes.push(padBox(box, 0.002));
    cursor = index + Math.max(1, needle.length);
  }
  return boxes;
}

export function findTermInLines(lines: LineMap[], term: string): Box[] {
  return lines.flatMap((line) => findTermInLine(line, term));
}

export function maskValue(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(8, trimmed.length - 4))}${trimmed.slice(-4)}`;
}

export function findingIcon(type: FindingType): string {
  switch (type) {
    case 'ssn':
      return 'ID';
    case 'email':
      return '@';
    case 'card':
      return 'CC';
    case 'iban':
      return 'IBAN';
    case 'account':
      return 'ACCT';
    case 'routing':
      return 'ABA';
    case 'dob':
      return 'DOB';
    case 'phone':
      return 'TEL';
  }
}
