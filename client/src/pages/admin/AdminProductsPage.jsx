import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../api/admin.js';
import { formatPrice } from '../../i18n/format.js';
import { CURRENCIES } from '../../currency/currencies.js';

export default function AdminProductsPage() {
  const { t, i18n } = useTranslation();
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let ignore = false;
    adminApi.listProducts()
      .then((data) => { if (!ignore) setProducts(data); })
      .catch((err) => { if (!ignore) setError(err.message); });
    return () => { ignore = true; };
  }, [i18n.resolvedLanguage]);

  const q = query.trim().toLowerCase();
  const visible = (products ?? []).filter((p) => !q || p.name.toLowerCase().includes(q) || p.slug.includes(q));

  return (
    <section>
      <div className="admin-page-header">
        <h1>{t('admin.products.title')}</h1>
        <Link to="/admin/products/new" className="btn">{t('admin.products.new')}</Link>
      </div>

      <input
        type="search"
        className="admin-search"
        placeholder={t('admin.common.search')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {error && <p className="error">{error}</p>}
      {!products && !error && <p>{t('common.loading')}</p>}
      {products && visible.length === 0 && <p className="muted">{t('admin.common.empty')}</p>}
      {visible.length > 0 && (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th aria-label={t('admin.products.images')} />
                <th>{t('admin.products.name')}</th>
                <th className="hide-sm">{t('admin.products.type')}</th>
                <th>{t('admin.products.price')}</th>
                <th>{t('admin.products.status')}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id}>
                  <td className="thumb-cell">
                    {p.image
                      ? <img src={p.image} alt="" className="thumb" />
                      : <span className="thumb thumb-empty" aria-hidden="true">{p.name.charAt(0)}</span>}
                  </td>
                  <td>
                    <Link to={`/admin/products/${p.id}`} className="table-link">{p.name}</Link>
                    <div className="muted small">/{p.slug}</div>
                  </td>
                  <td className="hide-sm">{p.typeName}</td>
                  <td className="price-cell">
                    {CURRENCIES.map(({ code }) => p.prices[code] != null && (
                      <div key={code} className={p.outOfRange.includes(code) ? 'price-line out-of-range' : 'price-line'}>
                        {formatPrice(p.prices[code], i18n.resolvedLanguage, code)}
                      </div>
                    ))}
                    {p.outOfRange.length > 0 && (
                      <Link to={`/admin/products/${p.id}`} className="badge badge-warn">{t('admin.prices.outOfRangeBadge')}</Link>
                    )}
                  </td>
                  <td>
                    <span className={p.isPublished ? 'badge badge-ok' : 'badge'}>
                      {p.isPublished ? t('admin.products.published') : t('admin.products.hidden')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
