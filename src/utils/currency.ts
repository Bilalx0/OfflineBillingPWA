// ============================================================
// Currency & Safe Math Utilities
// All monetary values are in PKR (Pakistani Rupee)
// We round to 2 decimals to avoid floating-point drift
// ============================================================

/**
 * Round a number to 2 decimal places safely.
 * Uses the "multiply-round-divide" trick to avoid IEEE 754 issues.
 */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Format a number as PKR currency string.
 * Example: 1250.5 -> "₨ 1,250.50"
 */
export function formatPKR(amount: number): string {
  const rounded = round2(amount);
  return `₨ ${rounded.toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

/**
 * Format a number as PKR without decimals (for compact displays).
 */
export function formatPKRShort(amount: number): string {
  return `₨ ${Math.round(amount).toLocaleString('en-PK')}`;
}

/**
 * Safe addition that rounds to 2 decimals.
 */
export function addMoney(...values: number[]): number {
  const sum = values.reduce((acc, v) => acc + v, 0);
  return round2(sum);
}

/**
 * Safe multiplication (quantity * price) rounded to 2 decimals.
 */
export function multiplyMoney(a: number, b: number): number {
  return round2(a * b);
}

/**
 * Calculate profit for a single bill item.
 * profit = (salePrice - purchasePrice) * quantity
 */
export function calculateProfit(
  salePrice: number,
  purchasePrice: number,
  quantity: number
): number {
  return round2((salePrice - purchasePrice) * quantity);
}

/**
 * Parse a user-entered string into a number.
 * Returns 0 if invalid.
 */
export function parseMoney(input: string): number {
  const cleaned = input.replace(/[^\d.-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : round2(num);
}