import { describe, expect, it } from 'vitest';
import { formatMoney, inputValueToMinorUnits, minorUnitsToInputValue } from './money';

describe('inputValueToMinorUnits', () => {
  it('parses a rupees.paise string into minor units', () => {
    expect(inputValueToMinorUnits('1250.50')).toBe('125050');
  });

  it('parses a whole-rupee amount', () => {
    expect(inputValueToMinorUnits('1200')).toBe('120000');
  });

  it('preserves the sign for negative amounts', () => {
    expect(inputValueToMinorUnits('-99.99')).toBe('-9999');
  });

  it('returns null for a malformed amount instead of silently coercing it', () => {
    expect(inputValueToMinorUnits('12.999')).toBeNull();
    expect(inputValueToMinorUnits('abc')).toBeNull();
    expect(inputValueToMinorUnits('')).toBeNull();
  });
});

describe('minorUnitsToInputValue', () => {
  it('round-trips through inputValueToMinorUnits', () => {
    const minorUnits = inputValueToMinorUnits('4200.05')!;
    expect(minorUnitsToInputValue(minorUnits)).toBe('4200.05');
  });
});

describe('formatMoney', () => {
  it('formats minor units as a rupee display string', () => {
    expect(formatMoney('125050')).toContain('1,250.50');
  });

  it('formats a negative amount', () => {
    const formatted = formatMoney('-9999');
    expect(formatted).toContain('99.99');
    expect(formatted).toMatch(/-/);
  });
});
