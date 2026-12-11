import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import useCategories from '../hooks/useCategories.js';
import { roomImage } from '../data/roomImages.js';

const TABS = [
  { key: 'rooms', labelKey: 'categories.byRoom', headingKey: 'categories.shopByRoom', param: 'room' },
  { key: 'types', labelKey: 'categories.byFurniture', headingKey: 'categories.shopByFurniture', param: 'type' },
];

function CategoryTile({ item, param }) {
  const { t } = useTranslation();
  const photo = param === 'room' ? roomImage(item.slug) : null;

  return (
    <Link to={`/catalog?${param}=${item.slug}`} className={photo ? 'category-tile has-photo' : 'category-tile'}>
      {photo
        ? <img className="tile-photo" src={photo} alt="" loading="lazy" />
        : <span className="category-icon" aria-hidden="true">{item.icon}</span>}
      <span className="category-name">{item.name}</span>
      <span className="muted category-count">{t('categories.itemCount', { count: item.productCount })}</span>
    </Link>
  );
}

// Shows either one group with a tab switcher (compact, for the home page)
// or both groups one after another (layout="full", for the categories page).
export default function CategoriesSection({ layout = 'tabs' }) {
  const { t } = useTranslation();
  const categories = useCategories();
  const [activeTab, setActiveTab] = useState(TABS[0].key);

  if (layout === 'full') {
    return (
      <>
        {TABS.map((tab) => (
          <section key={tab.key} className="categories">
            <h2>{t(tab.headingKey)}</h2>
            <div className="category-grid">
              {categories[tab.key].map((item) => (
                <CategoryTile key={item.slug} item={item} param={tab.param} />
              ))}
            </div>
          </section>
        ))}
      </>
    );
  }

  const tab = TABS.find((tb) => tb.key === activeTab);

  return (
    <section className="categories">
      <div className="categories-header">
        <h2>{t('categories.shopByCategory')}</h2>
        <div className="tabs" role="tablist">
          {TABS.map((tb) => (
            <button
              key={tb.key}
              role="tab"
              aria-selected={activeTab === tb.key}
              className={activeTab === tb.key ? 'tab active' : 'tab'}
              onClick={() => setActiveTab(tb.key)}
            >
              {t(tb.labelKey)}
            </button>
          ))}
        </div>
      </div>
      <div className="category-grid" role="tabpanel">
        {categories[tab.key].map((item) => (
          <CategoryTile key={item.slug} item={item} param={tab.param} />
        ))}
      </div>
    </section>
  );
}
