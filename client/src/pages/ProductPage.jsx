import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client.js';
import useCategories from '../hooks/useCategories.js';
import { formatPrice } from '../i18n/format.js';
import { useCurrency } from '../currency/currencies.js';

function ProductGallery({ name, images }) {
  const [current, setCurrent] = useState(0);

  if (!images.length) return <div className="product-image" aria-hidden="true">{name.charAt(0)}</div>;

  return (
    <div className="gallery">
      <img className="product-image" src={images[current]} alt={name} />
      {images.length > 1 && (
        <div className="gallery-thumbs">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              className={i === current ? 'gallery-thumb active' : 'gallery-thumb'}
              onClick={() => setCurrent(i)}
              aria-label={`${name} ${i + 1}/${images.length}`}
              aria-pressed={i === current}
            >
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductPage() {
  const { t, i18n } = useTranslation();
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState(null);
  const { rooms, types } = useCategories();
  const currency = useCurrency();

  useEffect(() => {
    let ignore = false;
    setError(null);
    api.getProduct(slug)
      .then((data) => { if (!ignore) setProduct(data); })
      .catch((err) => { if (!ignore) setError(err.message); });
    return () => { ignore = true; };
  }, [slug, i18n.resolvedLanguage, currency]);

  if (error) return <p className="error">{error}</p>;
  if (!product) return <p>{t('common.loading')}</p>;

  const typeInfo = types.find((ty) => ty.slug === product.type);
  const productRooms = rooms.filter((r) => product.rooms.includes(r.slug));

  return (
    <article className="product">
      <ProductGallery key={product.id} name={product.name} images={product.images ?? []} />
      <div>
        <Link to="/catalog" className="muted">{t('product.backToCatalog')}</Link>
        <h1>{product.name}</h1>
        <p className="price">{t('product.priceFrom', { price: formatPrice(product.price, i18n.resolvedLanguage, product.currency) })}</p>
        <p><strong>{t('product.material')}</strong> {product.material}</p>
        <div className="tags">
          {typeInfo && <Link to={`/catalog?type=${typeInfo.slug}`} className="chip">{typeInfo.name}</Link>}
          {productRooms.map((r) => (
            <Link key={r.slug} to={`/catalog?room=${r.slug}`} className="chip">{r.name}</Link>
          ))}
        </div>
        <p>{product.description}</p>
        <Link to={`/contact?product=${product.slug}`} className="btn">{t('product.requestQuote')}</Link>
      </div>
    </article>
  );
}
