import { SUPPORTED_CURRENCIES, BASE_CURRENCY } from '../currency.js';

// Sets req.currency: `?currency=AMD` wins, then the X-Currency header (sent by the client), then USD.
export function currency(req, res, next) {
  const requested = String(req.query?.currency || req.get('X-Currency') || '').toUpperCase();
  req.currency = SUPPORTED_CURRENCIES.includes(requested) ? requested : BASE_CURRENCY;
  res.vary('X-Currency');
  next();
}
