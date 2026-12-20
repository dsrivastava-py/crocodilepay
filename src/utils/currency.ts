/**
 * USD Visual Mask Utility
 *
 * Strictly enforces the Crocodile Pay Visual Currency Rule:
 * - Frontend ALWAYS renders amounts with a `$` prefix without any currency conversion.
 * - Backend UPI Intent ALWAYS executes the exact numeric value in `INR` (`cu=INR`).
 */

export function formatUsdMask(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (showDecimals || !Number.isInteger(safe)) {
    const formatted = safe.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `$${formatted}`;
  }
  return `$${safe.toLocaleString('en-US')}`;
}

export function formatInrExecutionAmount(amount: number): string {
  const safe = Number.isFinite(amount) && amount > 0 ? amount : 0;
  return safe.toFixed(2);
}

export function sanitizeAmountInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length > 2) {
    return `${parts[0]}.${parts.slice(1).join('')}`;
  }
  if (parts[1] && parts[1].length > 2) {
    return `${parts[0]}.${parts[1].slice(0, 2)}`;
  }
  return cleaned;
}
