import { describe, expect, it } from 'vitest';
import {
  buildLineMaps,
  findSensitive,
  findSensitiveInLines,
  findTermInLine,
  findTermInLines,
  maskValue,
  passesIban,
  passesLuhn,
} from '../src/lib/detect';

describe('findSensitive', () => {
  it('finds common personal identifiers', () => {
    const text =
      'SSN 123-45-6789, email jane.doe@example.com, phone (415) 555-0199, DOB 04/12/1988';
    const found = findSensitive(text);
    expect(found.map((f) => f.type).sort()).toEqual(['dob', 'email', 'phone', 'ssn']);
    expect(found.find((f) => f.type === 'ssn')?.value).toBe('123-45-6789');
    expect(found.find((f) => f.type === 'dob')?.value).toBe('04/12/1988');
  });

  it('finds account and routing numbers without redacting their labels', () => {
    const text = 'Account Number: 000123456789  Routing No: 021000021';
    const found = findSensitive(text);
    const account = found.find((f) => f.type === 'account');
    const routing = found.find((f) => f.type === 'routing');
    expect(account?.value).toBe('000123456789');
    expect(account && text.slice(account.start, account.end)).toBe('000123456789');
    expect(routing?.value).toBe('021000021');
  });

  it('accepts valid card numbers and rejects a non-Luhn digit string', () => {
    expect(passesLuhn('4242 4242 4242 4242'.replace(/\s/g, ''))).toBe(true);
    const text = 'card 4242 4242 4242 4242 and invalid 4111 1111 1111 1112';
    const cards = findSensitive(text).filter((f) => f.type === 'card');
    expect(cards).toHaveLength(1);
    expect(cards[0].value).toBe('4242 4242 4242 4242');
  });

  it('accepts a valid IBAN and ignores an invalid checksum', () => {
    expect(passesIban('DE89 3704 0044 0532 0130 00')).toBe(true);
    expect(passesIban('DE00 3704 0044 0532 0130 00')).toBe(false);
    const found = findSensitive('Pay to DE89 3704 0044 0532 0130 00 now');
    expect(found.filter((f) => f.type === 'iban')).toHaveLength(1);
  });

  it('resolves overlaps by priority', () => {
    const found = findSensitive('Account 4242424242424242 routing 021000021');
    const card = found.find((f) => f.type === 'card');
    expect(card?.value).toBe('4242424242424242');
    expect(found.some((f) => f.type === 'account' && f.start <= card!.start && f.end >= card!.end)).toBe(false);
  });

  it('does not treat ordinary dates or amounts as sensitive', () => {
    expect(findSensitive('Statement period 11/01/2026 to 11/30/2026. Balance $1,234.56')).toEqual([]);
  });
});

describe('line mapping', () => {
  const span = (text: string, x: number, y = 0.1, w = 0.2, h = 0.02) => ({ text, x, y, w, h });

  it('joins spans on the same baseline with a space when there is a gap', () => {
    const lines = buildLineMaps([span('Account:', 0.1, 0.1, 0.08), span('99887766', 0.25, 0.1, 0.08)]);
    expect(lines).toHaveLength(1);
    expect(lines[0].text).toBe('Account: 99887766');
    expect(lines[0].boxes).toHaveLength(lines[0].text.length);
    expect(findSensitive(lines[0].text).find((f) => f.type === 'account')?.value).toBe('99887766');
  });

  it('separates lines with different baselines', () => {
    const lines = buildLineMaps([span('first line', 0.1, 0.1), span('second line', 0.1, 0.2)]);
    expect(lines.map((line) => line.text)).toEqual(['first line', 'second line']);
  });

  it('maps a finding to a box covering only the sensitive value', () => {
    const lines = buildLineMaps([span('Account: 99887766', 0.1, 0.1, 0.16)]);
    const [found] = findSensitiveInLines(lines);
    expect(found.type).toBe('account');
    expect(found.box.x).toBeGreaterThan(0.17);
    expect(found.box.x + found.box.w).toBeLessThan(0.27);
    expect(found.box.y).toBeLessThan(0.1);
  });

  it('finds every occurrence of a search term, case-insensitively', () => {
    const lines = buildLineMaps([
      span('Jane Doe paid Jane', 0.1, 0.1, 0.2),
      span('no match here', 0.1, 0.2, 0.2),
      span('JANE DOE again', 0.1, 0.3, 0.2),
    ]);
    expect(findTermInLines(lines, 'jane doe')).toHaveLength(2);
    expect(findTermInLine(lines[0], 'jane')).toHaveLength(2);
    expect(findTermInLine(lines[1], 'jane')).toHaveLength(0);
    expect(findTermInLines(lines, 'a')).toHaveLength(0);
  });

  it('masks values for display', () => {
    expect(maskValue('123-45-6789')).toBe('•••••••6789');
    expect(maskValue('abc')).toBe('••••');
  });
});
