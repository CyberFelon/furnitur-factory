import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../api/admin.js';
import { formatPrice } from '../../i18n/format.js';

// Exchange rates are used only to check that each product's AMD/EUR prices stay within the tolerance
// of its USD price, and to suggest prices. Changing them never changes any price on the site.
export default function AdminExchangeRatesPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const [config, setConfig] = useState(null);
  const [rates, setRates] = useState({});
  const [outOfRange, setOutOfRange] = useState(null);
  const [status, setStatus] = useState({ type: null, text: '' });
  const [saving, setSaving] = useState(false);

  const apply = (data) => {
    setConfig(data);
    setRates(Object.fromEntries(data.currencies.filter((c) => c !== data.base).map((c) => [c, String(data.rates[c])])));
  };

  useEffect(() => {
    adminApi.getExchangeRates().then(apply).catch((err) => setStatus({ type: 'error', text: err.message }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: null, text: '' });
    try {
      const data = await adminApi.updateExchangeRates(Object.fromEntries(Object.entries(rates).map(([c, v]) => [c, Number(v)])));
      apply(data);
      setOutOfRange(data.outOfRange);
      setStatus({ type: 'success', text: t('admin.common.saved') });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  if (!config) return status.text ? <p className="error">{status.text}</p> : <p>{t('common.loading')}</p>;

  const { base, tolerance } = config;

  return (
    <section>
      <div className="admin-page-header">
        <h1>{t('admin.rates.title')}</h1>
      </div>
      <p className="muted admin-intro">
        {t('admin.rates.intro', { tolerance: formatPrice(tolerance, lang, base), base })}
      </p>

      <form className="form panel admin-form rates-form" onSubmit={handleSubmit}>
        {Object.keys(rates).map((c) => (
          <label key={c}>
            {t('admin.rates.perBase', { base, currency: c })}
            <div className="rate-input">
              <span>1 {base} =</span>
              <input
                type="number"
                min="0"
                step="any"
                value={rates[c]}
                onChange={(e) => setRates({ ...rates, [c]: e.target.value })}
                required
              />
              <span>{c}</span>
            </div>
            <span className="hint">
              {t('admin.rates.example', {
                base: formatPrice(100, lang, base),
                min: formatPrice(Math.round(90 * Number(rates[c] || 0) * 100) / 100, lang, c),
                max: formatPrice(Math.round(110 * Number(rates[c] || 0) * 100) / 100, lang, c),
              })}
            </span>
          </label>
        ))}
        {config.updatedAt && (
          <p className="hint">{t('admin.rates.updated', { date: new Date(config.updatedAt).toLocaleString(lang) })}</p>
        )}
        {status.text && <p className={status.type} role="status">{status.text}</p>}
        <button className="btn" disabled={saving}>{saving ? t('admin.common.saving') : t('admin.common.save')}</button>
      </form>

      {outOfRange && (
        outOfRange.length === 0
          ? <p className="success">{t('admin.rates.allInRange')}</p>
          : (
            <div className="panel admin-form warn-panel">
              <h2>{t('admin.rates.outOfRangeTitle', { count: outOfRange.length })}</h2>
              <p className="muted">{t('admin.rates.outOfRangeText')}</p>
              <ul className="warn-list">
                {outOfRange.map((p) => (
                  <li key={p.id}>
                    <Link to={`/admin/products/${p.id}`} className="table-link">{p.name}</Link>
                    <span className="muted"> — {p.currencies.join(', ')}</span>
                  </li>
                ))}
              </ul>
            </div>
          )
      )}
    </section>
  );
}
