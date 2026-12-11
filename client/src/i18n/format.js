// Locale-aware formatting helpers. Use these instead of toLocaleString() so output follows the site language.

// `amount` is already in `currency` (prices come from the API per currency — nothing is converted here).
export function formatPrice(amount, lang, currency = 'USD') {
  return new Intl.NumberFormat(lang, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol', // $, ֏, € rather than "US$" / "AMD"
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}
