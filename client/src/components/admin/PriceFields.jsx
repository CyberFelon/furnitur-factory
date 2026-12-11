import { useTranslation } from 'react-i18next';
import { formatPrice } from '../../i18n/format.js';

// Same rules as server/src/currency.js; the server has the final say when saving.
// config = { base, currencies, rates, tolerance, rounding } from GET /api/admin/exchange-rates.
export function suggestPrice(basePrice, currency, config) {
  const step = config.rounding[currency] ?? 1;
  return Math.round((basePrice * config.rates[currency]) / step) * step;
}

export function allowedRange(basePrice, currency, config) {
  const rate = config.rates[currency];
  const round2 = (n) => Math.round(n * 100) / 100;
  return { min: round2(Math.max(0, basePrice - config.tolerance) * rate), max: round2((basePrice + config.tolerance) * rate) };
}

// One input per currency. Non-base currencies show their allowed range and turn red when outside it.
// `following` lists currencies that still copy the suggested value whenever the base price changes.
export default function PriceFields({ prices, onChange, config, following, onFollowingChange }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const { base, currencies } = config;
  const basePrice = Number(prices[base]);
  const hasBase = prices[base] !== '' && Number.isFinite(basePrice) && basePrice >= 0;

  const setPrice = (currency, value) => {
    const next = { ...prices, [currency]: value };
    if (currency === base) {
      const num = Number(value);
      if (value !== '' && Number.isFinite(num)) {
        for (const c of following) next[c] = String(suggestPrice(num, c, config));
      }
    } else if (following.includes(currency)) {
      onFollowingChange(following.filter((c) => c !== currency));
    }
    onChange(next);
  };

  const fillAll = () => {
    const next = { ...prices };
    for (const c of currencies) if (c !== base) next[c] = String(suggestPrice(basePrice, c, config));
    onChange(next);
  };

  return (
    <div className="price-fields">
      {currencies.map((c) => {
        const value = prices[c] ?? '';
        const range = c !== base && hasBase ? allowedRange(basePrice, c, config) : null;
        const num = Number(value);
        const outOfRange = range && value !== '' && (num < range.min || num > range.max);
        return (
          <label key={c} className={outOfRange ? 'invalid' : undefined}>
            {t('admin.prices.priceIn', { currency: c })} *
            <input
              type="number"
              min="0"
              step="any"
              value={value}
              onChange={(e) => setPrice(c, e.target.value)}
              required
              aria-invalid={outOfRange || undefined}
            />
            <span className="hint">
              {c === base
                ? t('admin.prices.baseHint')
                : range
                  ? t('admin.prices.allowed', {
                    min: formatPrice(range.min, lang, c),
                    max: formatPrice(range.max, lang, c),
                  })
                  : t('admin.prices.enterBaseFirst', { base })}
            </span>
          </label>
        );
      })}
      <div className="price-actions span-2">
        <button type="button" className="btn btn-outline btn-small" onClick={fillAll} disabled={!hasBase}>
          {t('admin.prices.suggest', { base })}
        </button>
        <span className="hint">
          {t('admin.prices.rule', { tolerance: formatPrice(config.tolerance, lang, base), base })}
        </span>
      </div>
    </div>
  );
}
