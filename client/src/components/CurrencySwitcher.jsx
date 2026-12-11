import { useTranslation } from 'react-i18next';
import { CURRENCIES, setCurrency, useCurrency } from '../currency/currencies.js';

export default function CurrencySwitcher() {
  const { t } = useTranslation();
  const currency = useCurrency();

  return (
    <div className="currency-switcher" role="group" aria-label={t('currency.label')}>
      {CURRENCIES.map((c) => (
        <button
          key={c.code}
          type="button"
          title={t(`currency.names.${c.code}`)}
          aria-pressed={currency === c.code}
          className={currency === c.code ? 'currency-button active' : 'currency-button'}
          onClick={() => setCurrency(c.code)}
        >
          <span aria-hidden="true">{c.symbol}</span> {c.code}
        </button>
      ))}
    </div>
  );
}
