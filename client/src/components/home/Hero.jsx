import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BRAND } from '../../brand.js';
import Icon from '../Icon.jsx';

export default function Hero() {
  const { t } = useTranslation();

  return (
    <section className="hero">
      <img className="hero-bg" src="/images/home/hero.jpg" alt="" fetchPriority="high" />
      <div className="container hero-content">
        <span className="eyebrow">{BRAND.mark} / {t('home.hero.eyebrow')}</span>
        <h1 className="hero-title">{t('home.hero.title')}</h1>
        <p className="hero-text">{t('home.hero.text')}</p>
        <div className="hero-actions">
          <Link to="/catalog" className="btn">{t('home.hero.explore')}</Link>
          <Link to="/contact" className="btn btn-ghost">{t('home.consultation')}</Link>
        </div>
        <a href="#features" className="scroll-down">
          {t('home.hero.scroll')}
          <Icon name="arrowDown" />
        </a>
      </div>
    </section>
  );
}
