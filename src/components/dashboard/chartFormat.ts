/** Recharts works in plain numbers — convert minor units to rupees ONLY for chart display, never for calculation (server is authoritative). */
export function minorToMajorRupees(minorUnits: string): number {
  return Number(BigInt(minorUnits)) / 100;
}

const RUPEE_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function tooltipFormatter(value: unknown): string {
  const numeric = Array.isArray(value) ? value[0] : value;
  return RUPEE_FORMATTER.format(Number(numeric ?? 0));
}
