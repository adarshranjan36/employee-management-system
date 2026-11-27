// Small helpers that format numbers and dates for display.

// Change these two values to display another currency, e.g. "USD" and "en-US".
const CURRENCY = "INR";
const LOCALE = "en-IN";

/** 45000 -> "₹45,000"   52000.5 -> "₹52,000.50" */
export function formatCurrency(amount) {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: CURRENCY,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/** "2026-11-26T08:36:37.620028" -> "26 Nov 2026" */
export function formatDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  return date.toLocaleDateString(LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
