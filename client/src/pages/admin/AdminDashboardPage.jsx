import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../api/admin.js';

const STATS = [
  { key: 'activeProjects', to: '/admin/projects' },
  { key: 'products', to: '/admin/products' },
  { key: 'published', to: '/admin/products' },
  { key: 'rooms', to: '/admin/rooms' },
  { key: 'types', to: '/admin/types' },
  { key: 'inquiries' },
];

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi.stats().then(setStats).catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      <div className="admin-page-header">
        <h1>{t('admin.dashboard')}</h1>
        <Link to="/admin/products/new" className="btn">{t('admin.products.new')}</Link>
      </div>
      <p className="muted">{t('admin.dashboardText')}</p>
      {error && <p className="error">{error}</p>}
      {stats && (
        <div className="stat-grid">
          {STATS.map(({ key, to }) => {
            const content = (
              <>
                <span className="stat-value">{stats[key]}</span>
                <span className="muted">{t(`admin.stats.${key}`)}</span>
              </>
            );
            return to
              ? <Link key={key} to={to} className="stat-card">{content}</Link>
              : <div key={key} className="stat-card">{content}</div>;
          })}
        </div>
      )}
    </section>
  );
}
