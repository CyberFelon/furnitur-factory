// Price currencies. Every product has its own price in each currency (set by an admin) —
// visitors see exactly that price; nothing is converted when they switch currency.
// Exchange rates are only used to keep the prices consistent: each non-base price, converted to the
// base currency, must be within PRICE_TOLERANCE of the base price.
// Keep SUPPORTED_CURRENCIES in sync with client/src/currency/currencies.js.
export const SUPPORTED_CURRENCIES = ['USD', 'AMD', 'EUR'];
export const BASE_CURRENCY = 'USD';
export const PRICE_TOLERANCE = 10; // in BASE_CURRENCY

// Step used when suggesting a price from the base price (e.g. 201,000 ֏ rather than 201,337 ֏).
// Half a step converted to USD stays well inside the tolerance.
export const PRICE_ROUNDING = { USD: 1, AMD: 1000, EUR: 5 };

const round2 = (n) => Math.round(n * 100) / 100;

// rates: { AMD: 385, EUR: 0.87 } = units of that currency per 1 base unit.
export function suggestPrice(basePrice, currency, rates) {
  const step = PRICE_ROUNDING[currency] ?? 1;
  const rate = currency === BASE_CURRENCY ? 1 : rates[currency];
  return Math.round((basePrice * rate) / step) * step;
}

// Allowed [min, max] for `currency` given the base price, in that currency.
export function allowedRange(basePrice, currency, rates) {
  const rate = rates[currency];
  return {
    min: round2(Math.max(0, basePrice - PRICE_TOLERANCE) * rate),
    max: round2((basePrice + PRICE_TOLERANCE) * rate),
  };
}

export function isWithinTolerance(basePrice, amount, currency, rates) {
  if (currency === BASE_CURRENCY) return true;
  const { min, max } = allowedRange(basePrice, currency, rates);
  return amount >= min && amount <= max;
}

// Currencies whose price is outside the tolerance, e.g. after the exchange rates changed.
export function outOfRangeCurrencies(prices, rates) {
  const base = prices[BASE_CURRENCY];
  return SUPPORTED_CURRENCIES.filter(
    (c) => c !== BASE_CURRENCY && prices[c] != null && !isWithinTolerance(base, prices[c], c, rates),
  );
}
