import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminLayout() {
  const { t } = useTranslation();
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="admin">
      <aside className="admin-sidebar">
        <h2>{t('admin.title')}</h2>
        <nav>
          <NavLink to="/admin" end>{t('admin.dashboard')}</NavLink>
          <NavLink to="/admin/projects">{t('admin.projects.title')}</NavLink>
          <NavLink to="/admin/products">{t('admin.products.title')}</NavLink>
          <NavLink to="/admin/rooms">{t('admin.categories.rooms.title')}</NavLink>
          <NavLink to="/admin/types">{t('admin.categories.types.title')}</NavLink>
          <NavLink to="/admin/colors">{t('admin.colors.title')}</NavLink>
          <NavLink to="/admin/exchange-rates">{t('admin.rates.title')}</NavLink>
          <span className="muted">{t('admin.orders')} ({t('admin.soon')})</span>
          <span className="muted">{t('admin.inquiries')} ({t('admin.soon')})</span>
          <NavLink to="/">{t('admin.backToSite')}</NavLink>
        </nav>
        <LanguageSwitcher />
        <div className="admin-user">
          <span className="muted">{t('admin.signedInAs', { name: admin?.name })}</span>
          <button type="button" className="link-button" onClick={handleLogout}>{t('admin.signOut')}</button>
        </div>
      </aside>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
