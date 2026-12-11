import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import useCategories from '../../hooks/useCategories.js';
import { FEATURED_ROOMS, roomImage } from '../../data/roomImages.js';
import Icon from '../Icon.jsx';

// "Designed for modern living": a few rooms as tall photo cards linking to the filtered catalog.
export default function Collections() {
  const { t, i18n } = useTranslation();
  const { rooms } = useCategories();

  const featured = FEATURED_ROOMS.map((slug) => rooms.find((r) => r.slug === slug)).filter(Boolean);

  return (
    <section className="section collections">
      <div className="container collections-layout">
        <div className="collections-intro">
          <span className="eyebrow">{t('home.collections.eyebrow')}</span>
          <h2>{t('home.collections.title')}</h2>
          <p className="muted">{t('home.collections.text')}</p>
          <Link to="/categories" className="arrow-link">
            {t('home.collections.viewAll')} <Icon name="arrowRight" />
          </Link>
        </div>
        <div className="collection-cards">
          {featured.map((room) => {
            const taglineKey = `home.collections.taglines.${room.slug}`;
            return (
              <Link key={room.slug} to={`/catalog?room=${room.slug}`} className="collection-card">
                <img src={roomImage(room.slug)} alt="" loading="lazy" />
                <Icon name="arrowRight" className="collection-arrow" />
                <div className="collection-card-body">
                  <h3>{room.name}</h3>
                  <p>{i18n.exists(taglineKey) ? t(taglineKey) : t('categories.itemCount', { count: room.productCount })}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
