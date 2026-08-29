/**
 * Money convention (mirrors the API — see expense-app-backend/docs/financial-rules.md):
 * every monetary value travels over the wire as a decimal STRING of integer
 * minor units (e.g. "125050" for ₹1,250.50). We never do arithmetic on
 * money client-side with JS numbers/floats — all calculation is server-side.
 * These helpers only ever format for display or parse a single user input
 * back into the wire format.
 */

const CURRENCY_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formats a minor-units string (e.g. "125050") as "₹1,250.50". Money is display-only past this point. */
export function formatMoney(minorUnits: string): string {
  const amount = BigInt(minorUnits);
  const sign = amount < 0n ? -1 : 1;
  const absolute = amount < 0n ? -amount : amount;
  const rupees = Number(absolute / 100n) + Number(absolute % 100n) / 100;
  return CURRENCY_FORMATTER.format(sign * rupees);
}

/** Formats minor units as a plain "1250.50" string, for editable form fields. */
export function minorUnitsToInputValue(minorUnits: string): string {
  const amount = BigInt(minorUnits);
  const sign = amount < 0n ? '-' : '';
  const absolute = amount < 0n ? -amount : amount;
  const whole = absolute / 100n;
  const fraction = absolute % 100n;
  return `${sign}${whole.toString()}.${fraction.toString().padStart(2, '0')}`;
}

/**
 * Parses a "1250.50" (or "1250") user input into the minor-units wire
 * format ("125050"). Returns null for input that isn't a valid amount —
 * callers should treat that as a validation failure, not silently coerce it.
 */
export function inputValueToMinorUnits(value: string): string | null {
  const match = /^-?\d+(\.\d{1,2})?$/.exec(value.trim());
  if (!match) return null;

  const negative = value.trim().startsWith('-');
  const [wholePart, fractionPart = ''] = value.trim().replace('-', '').split('.');
  const paise = fractionPart.padEnd(2, '0');
  const minorUnits = BigInt(wholePart || '0') * 100n + BigInt(paise || '0');
  return negative ? (-minorUnits).toString() : minorUnits.toString();
}

export function isPositiveMinorUnits(minorUnits: string): boolean {
  return BigInt(minorUnits) > 0n;
}
