import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../api/admin.js';
import { PROJECT_STATUSES, CLOSED_STATUSES } from '../../components/admin/projectConfig.js';

export function StatusBadge({ status }) {
  const { t } = useTranslation();
  return <span className={`badge status-${status}`}>{t(`admin.projects.status.${status}`)}</span>;
}

export default function AdminProjectsPage() {
  const { t, i18n } = useTranslation();
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('active'); // 'active' | 'all' | a status

  useEffect(() => {
    adminApi.listProjects().then(setProjects).catch((err) => setError(err.message));
  }, []);

  const q = query.trim().toLowerCase();
  const visible = (projects ?? []).filter((p) => {
    if (filter === 'active' && CLOSED_STATUSES.includes(p.status)) return false;
    if (filter !== 'active' && filter !== 'all' && p.status !== filter) return false;
    if (!q) return true;
    return [p.title, p.clientName, p.clientPhone, p.clientEmail, p.clientAddress].some((v) => v?.toLowerCase().includes(q));
  });
  const date = (d) => new Date(d).toLocaleDateString(i18n.resolvedLanguage);

  return (
    <section>
      <div className="admin-page-header">
        <h1>{t('admin.projects.title')}</h1>
        <Link to="/admin/projects/new" className="btn">{t('admin.projects.new')}</Link>
      </div>
      <p className="muted admin-intro">{t('admin.projects.intro')}</p>

      <div className="admin-toolbar">
        <input
          type="search"
          className="admin-search"
          placeholder={t('admin.projects.search')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select className="admin-select" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={t('admin.projects.statusLabel')}>
          <option value="active">{t('admin.projects.filterActive')}</option>
          <option value="all">{t('admin.projects.filterAll')}</option>
          {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{t(`admin.projects.status.${s}`)}</option>)}
        </select>
      </div>

      {error && <p className="error">{error}</p>}
      {!projects && !error && <p>{t('common.loading')}</p>}
      {projects && visible.length === 0 && <p className="muted">{t('admin.common.empty')}</p>}
      {visible.length > 0 && (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th aria-label={t('admin.projects.photos')} />
                <th>{t('admin.projects.projectAndClient')}</th>
                <th>{t('admin.projects.statusLabel')}</th>
                <th className="hide-sm">{t('admin.projects.progress')}</th>
                <th className="hide-sm">{t('admin.projects.updated')}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id}>
                  <td className="thumb-cell">
                    {p.coverPhoto
                      ? <img src={p.coverPhoto} alt="" className="thumb" loading="lazy" />
                      : <span className="thumb thumb-empty" aria-hidden="true">{p.clientName.charAt(0)}</span>}
                  </td>
                  <td>
                    <Link to={`/admin/projects/${p.id}`} className="table-link">{p.title}</Link>
                    <div className="muted small">{p.clientName}{p.clientPhone && ` · ${p.clientPhone}`}</div>
                  </td>
                  <td><StatusBadge status={p.status} /></td>
                  <td className="hide-sm small">
                    <div>{t('admin.projects.counts', { items: p.itemCount, photos: p.photoCount })}</div>
                    {p.openIssues > 0 && <div className="danger">{t('admin.projects.openIssues', { count: p.openIssues })}</div>}
                    {p.openRequirements > 0 && <div className="muted">{t('admin.projects.openRequirements', { count: p.openRequirements })}</div>}
                  </td>
                  <td className="hide-sm muted small">{date(p.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
