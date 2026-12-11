import pool from '../db/pool.js';
import { BASE_CURRENCY } from '../currency.js';

// Returns { USD: 1, AMD: 385, EUR: 0.87 } plus the last update time.
export async function getRates(db = pool) {
  const [rows] = await db.query('SELECT currency, per_usd AS rate, updated_at AS updatedAt FROM exchange_rates');
  const rates = { [BASE_CURRENCY]: 1 };
  let updatedAt = null;
  for (const r of rows) {
    rates[r.currency] = Number(r.rate);
    if (!updatedAt || r.updatedAt > updatedAt) updatedAt = r.updatedAt;
  }
  return { rates, updatedAt };
}

export async function saveRates(rates) {
  for (const [currency, rate] of Object.entries(rates)) {
    await pool.query(
      'INSERT INTO exchange_rates (currency, per_usd) VALUES (?, ?) ON DUPLICATE KEY UPDATE per_usd = VALUES(per_usd)',
      [currency, rate],
    );
  }
}
