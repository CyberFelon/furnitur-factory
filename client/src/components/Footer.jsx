import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BRAND } from '../brand.js';
import Logo from './Logo.jsx';

export default function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo />
            <p className="footer-tagline">{t('footer.tagline')}</p>
          </div>
          <div>
            <h3>{t('footer.explore')}</h3>
            <ul className="footer-links">
              <li><Link to="/categories">{t('nav.categories')}</Link></li>
              <li><Link to="/catalog">{t('nav.catalog')}</Link></li>
            </ul>
          </div>
          <div>
            <h3>{t('footer.service')}</h3>
            <ul className="footer-links">
              <li><Link to="/contact">{t('home.consultation')}</Link></li>
              <li><Link to="/contact">{t('nav.contact')}</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">© {new Date().getFullYear()} {BRAND.name}. {t('footer.madeToOrder')}</div>
      </div>
    </footer>
  );
}
