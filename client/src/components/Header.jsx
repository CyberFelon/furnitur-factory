import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import CurrencySwitcher from './CurrencySwitcher.jsx';
import Logo from './Logo.jsx';

export default function Header() {
  const { t } = useTranslation();

  return (
    <header className="header">
      <div className="container header-inner">
        <Logo />
        <nav className="nav">
          <NavLink to="/" end>{t('nav.home')}</NavLink>
          <NavLink to="/categories">{t('nav.categories')}</NavLink>
          <NavLink to="/catalog">{t('nav.catalog')}</NavLink>
          <NavLink to="/contact">{t('nav.contact')}</NavLink>
        </nav>
        <div className="header-switchers">
          <CurrencySwitcher />
          <LanguageSwitcher />
        </div>
        <Link to="/contact" className="btn header-cta" title={t('home.consultation')}>{t('home.consultationShort')}</Link>
      </div>
    </header>
  );
}
