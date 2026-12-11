import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../Icon.jsx';

const MATERIALS = ['wood', 'fabric', 'stone', 'metal', 'leather'];

export default function Materials() {
  const { t } = useTranslation();

  return (
    <section className="section materials">
      <div className="container materials-layout">
        <div className="materials-intro">
          <h2>{t('home.materials.title')}</h2>
          <p className="muted">{t('home.materials.text')}</p>
          <Link to="/contact" className="btn btn-ghost">
            {t('home.materials.cta')} <Icon name="arrowRight" />
          </Link>
        </div>
        <ul className="material-tiles">
          {MATERIALS.map((m) => (
            <li key={m} className="material-tile">
              <img src={`/images/materials/${m}.jpg`} alt="" loading="lazy" />
              <span>{t(`home.materials.items.${m}`)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
