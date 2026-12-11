import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function CtaBand() {
  const { t } = useTranslation();

  return (
    <section className="cta-band">
      <img className="cta-bg" src="/images/home/cta.jpg" alt="" loading="lazy" />
      <div className="container cta-content">
        <span className="eyebrow">{t('home.cta.eyebrow')}</span>
        <h2>{t('home.cta.title')}</h2>
        <p>{t('home.cta.text')}</p>
        <div className="hero-actions">
          <Link to="/contact" className="btn">{t('home.consultation')}</Link>
          <Link to="/categories" className="btn btn-ghost">{t('home.cta.browse')}</Link>
        </div>
      </div>
    </section>
  );
}
