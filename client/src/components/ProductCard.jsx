import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '../i18n/format.js';

export default function ProductCard({ product }) {
  const { t, i18n } = useTranslation();

  return (
    <Link to={`/catalog/${product.slug}`} className="card">
      <div className="card-media">
        {product.image
          ? <img className="card-image" src={product.image} alt="" loading="lazy" />
          : <div className="card-image" aria-hidden="true">{product.name.charAt(0)}</div>}
      </div>
      <div className="card-body">
        <h3>{product.name}</h3>
        <p className="muted">{product.material}</p>
        <p className="price">{t('product.priceFrom', { price: formatPrice(product.price, i18n.resolvedLanguage, product.currency) })}</p>
      </div>
    </Link>
  );
}
