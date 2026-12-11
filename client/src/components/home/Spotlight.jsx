import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client.js';
import useCategories from '../../hooks/useCategories.js';
import { formatPrice } from '../../i18n/format.js';
import Icon from '../Icon.jsx';
import { useCurrency } from '../../currency/currencies.js';

const MAX_ITEMS = 4;
const pad = (n) => String(n).padStart(2, '0');

// One featured product at a time, large photo + details. Uses published products that have a picture.
export default function Spotlight() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const { types } = useCategories();
  const currency = useCurrency();
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let ignore = false;
    api.getProducts()
      .then((data) => { if (!ignore) setItems(data.filter((p) => p.image).slice(0, MAX_ITEMS)); })
      .catch(() => {});
    return () => { ignore = true; };
  }, [lang, currency]);

  if (!items.length) return null;

  const current = items[Math.min(index, items.length - 1)];
  const typeName = types.find((ty) => ty.slug === current.type)?.name;
  const go = (step) => setIndex((i) => (i + step + items.length) % items.length);

  return (
    <section className="spotlight" aria-roledescription="carousel" aria-label={t('home.spotlight.eyebrow')}>
      <div className="container spotlight-layout">
        <div className="spotlight-media">
          <img key={current.id} src={current.image} alt={current.name} />
        </div>
        <div className="spotlight-info" aria-live="polite">
          <div className="spotlight-top">
            <span className="eyebrow">{t('home.spotlight.eyebrow')}</span>
            <span className="spotlight-counter">{pad(index + 1)} / {pad(items.length)}</span>
          </div>
          <h2>{current.name}</h2>
          <p className="spotlight-text">{current.description}</p>
          <dl className="spotlight-meta">
            {current.material && (
              <div><dt>{t('home.spotlight.material')}</dt><dd>{current.material}</dd></div>
            )}
            {typeName && (
              <div><dt>{t('home.spotlight.type')}</dt><dd>{typeName}</dd></div>
            )}
            <div><dt>{t('home.spotlight.madeTo')}</dt><dd>{t('home.spotlight.yourSize')}</dd></div>
          </dl>
          <div className="spotlight-bottom">
            <span className="spotlight-price">{t('product.priceFrom', { price: formatPrice(current.price, lang, current.currency) })}</span>
            <Link to={`/catalog/${current.slug}`} className="btn btn-ghost">{t('home.spotlight.view')}</Link>
            {items.length > 1 && (
              <div className="spotlight-nav">
                <button type="button" onClick={() => go(-1)} aria-label={t('home.spotlight.prev')}><Icon name="arrowLeft" /></button>
                <button type="button" onClick={() => go(1)} aria-label={t('home.spotlight.next')}><Icon name="arrowRight" /></button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
