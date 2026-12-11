import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client.js';
import ProductCard from '../components/ProductCard.jsx';
import useCategories from '../hooks/useCategories.js';
import { useCurrency } from '../currency/currencies.js';

function FilterRow({ label, items, selected, onSelect }) {
  const { t } = useTranslation();

  return (
    <div className="filter-row">
      <span className="filter-label">{label}</span>
      <div className="filters">
        <button className={!selected ? 'chip active' : 'chip'} onClick={() => onSelect('')}>{t('common.all')}</button>
        {items.map((item) => (
          <button
            key={item.slug}
            className={selected === item.slug ? 'chip active' : 'chip'}
            onClick={() => onSelect(item.slug)}
          >
            {item.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function CatalogPage() {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const room = searchParams.get('room') || '';
  const type = searchParams.get('type') || '';
  const { rooms, types } = useCategories();
  const currency = useCurrency();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(null);
    api.getProducts({ room, type })
      .then((data) => { if (!ignore) setProducts(data); })
      .catch((err) => { if (!ignore) setError(err.message); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [room, type, i18n.resolvedLanguage, currency]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  return (
    <>
      <h1>{t('catalog.title')}</h1>
      <div className="catalog-filters">
        <FilterRow label={t('catalog.room')} items={rooms} selected={room} onSelect={(v) => setFilter('room', v)} />
        <FilterRow label={t('catalog.furniture')} items={types} selected={type} onSelect={(v) => setFilter('type', v)} />
      </div>

      {loading && <p>{t('common.loading')}</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && products.length === 0 && (
        <p className="muted">
          {t('catalog.noResults')}{' '}
          <button className="link-button" onClick={() => setSearchParams({})}>{t('catalog.clearFilters')}</button>
        </p>
      )}
      {!loading && !error && (
        <div className="grid">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </>
  );
}
