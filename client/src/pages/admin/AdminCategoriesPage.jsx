import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../api/admin.js';
import TranslationTabs from '../../components/admin/TranslationTabs.jsx';
import { emptyTranslations, pickName, slugify } from '../../components/admin/adminUtils.js';
import { invalidateCategories } from '../../hooks/useCategories.js';

const blank = (sortOrder = 0) => ({ id: null, slug: '', icon: '', sortOrder, translations: emptyTranslations(['name']) });

// Manages rooms (kind="rooms") or furniture types (kind="types"): list on the left, form on the right.
export default function AdminCategoriesPage({ kind }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(null); // null = form closed
  const [slugTouched, setSlugTouched] = useState(false);
  const [status, setStatus] = useState({ type: null, text: '' });
  const [saving, setSaving] = useState(false);

  const load = () => adminApi.listCategories(kind).then(setItems).catch((err) => setStatus({ type: 'error', text: err.message }));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nextSortOrder = () => (items?.length ? Math.max(...items.map((i) => i.sortOrder)) + 1 : 0);
  const openNew = () => { setForm(blank(nextSortOrder())); setSlugTouched(false); setStatus({ type: null, text: '' }); };
  const openEdit = (item) => { setForm(structuredClone(item)); setSlugTouched(true); setStatus({ type: null, text: '' }); };

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setTranslations = (translations) =>
    set(slugTouched ? { translations } : { translations, slug: slugify(translations.en.name) });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: null, text: '' });
    const payload = { slug: form.slug, icon: form.icon, sortOrder: Number(form.sortOrder), translations: form.translations };
    try {
      if (form.id) await adminApi.updateCategory(kind, form.id, payload);
      else await adminApi.createCategory(kind, payload);
      invalidateCategories();
      await load();
      setForm(null);
      setStatus({ type: 'success', text: t('admin.common.saved') });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(t('admin.common.confirmDelete', { name: pickName(item.translations, lang) }))) return;
    setStatus({ type: null, text: '' });
    try {
      await adminApi.deleteCategory(kind, item.id);
      invalidateCategories();
      if (form?.id === item.id) setForm(null);
      await load();
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    }
  };

  return (
    <section>
      <div className="admin-page-header">
        <h1>{t(`admin.categories.${kind}.title`)}</h1>
        <button type="button" className="btn" onClick={openNew}>{t(`admin.categories.${kind}.new`)}</button>
      </div>
      <p className="muted">{t(`admin.categories.${kind}.intro`)}</p>
      {status.text && !form && <p className={status.type} role="status">{status.text}</p>}

      <div className={form ? 'admin-split' : ''}>
        <div>
          {!items && <p>{t('common.loading')}</p>}
          {items && items.length === 0 && <p className="muted">{t('admin.common.empty')}</p>}
          {items && items.length > 0 && (
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{t('admin.categories.order')}</th>
                    <th>{t('admin.categories.name')}</th>
                    <th>{t('admin.categories.products')}</th>
                    <th><span className="visually-hidden">{t('admin.common.actions')}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className={form?.id === item.id ? 'selected' : undefined}>
                      <td className="muted">{item.sortOrder}</td>
                      <td>
                        <span className="row-icon" aria-hidden="true">{item.icon}</span> {pickName(item.translations, lang)}
                        <div className="muted small">{item.slug}</div>
                      </td>
                      <td>{item.productCount}</td>
                      <td className="row-actions">
                        <button type="button" className="link-button" onClick={() => openEdit(item)}>{t('admin.common.edit')}</button>
                        <button type="button" className="link-button danger" onClick={() => handleDelete(item)}>{t('admin.common.delete')}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {form && (
          <form className="form panel admin-side-form" onSubmit={handleSubmit}>
            <h2>{form.id ? t(`admin.categories.${kind}.edit`) : t(`admin.categories.${kind}.new`)}</h2>
            <TranslationTabs value={form.translations} onChange={setTranslations} fields={[{ name: 'name', label: t('admin.categories.name') }]} />
            <div className="form-grid">
              <label>{t('admin.categories.icon')}
                <input value={form.icon ?? ''} onChange={(e) => set({ icon: e.target.value })} maxLength={16} placeholder="🛋️" />
                <span className="hint">{t('admin.categories.iconHint')}</span>
              </label>
              <label>{t('admin.categories.order')}
                <input type="number" value={form.sortOrder} onChange={(e) => set({ sortOrder: e.target.value })} />
                <span className="hint">{t('admin.categories.orderHint')}</span>
              </label>
            </div>
            <label>{t('admin.common.slug')} *
              <input
                value={form.slug}
                onChange={(e) => { setSlugTouched(true); set({ slug: e.target.value }); }}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                required
              />
              <span className="hint">{t('admin.categories.slugHint', { param: kind === 'rooms' ? 'room' : 'type', slug: form.slug || '…' })}</span>
            </label>
            {status.text && <p className={status.type} role="status">{status.text}</p>}
            <div className="form-actions">
              <button className="btn" disabled={saving}>{saving ? t('admin.common.saving') : t('admin.common.save')}</button>
              <button type="button" className="btn btn-outline" onClick={() => setForm(null)}>{t('admin.common.cancel')}</button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
