import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../api/admin.js';
import TranslationTabs from '../../components/admin/TranslationTabs.jsx';
import { ColorSwatch } from '../../components/admin/ColorPicker.jsx';
import { COLOR_FAMILIES } from '../../components/admin/projectConfig.js';
import { emptyTranslations, pickName } from '../../components/admin/adminUtils.js';

const blank = (sortOrder) => ({
  id: null, code: '', hex: '#C8A165', family: 'wood', sortOrder, isActive: true, translations: emptyTranslations(['name']),
});

// Color / finish catalog used when planning customer projects. Swatches grouped by family, form on the side.
export default function AdminColorsPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const [colors, setColors] = useState(null);
  const [form, setForm] = useState(null);
  const [status, setStatus] = useState({ type: null, text: '' });
  const [saving, setSaving] = useState(false);

  const load = () => adminApi.listColors().then(setColors).catch((err) => setStatus({ type: 'error', text: err.message }));
  useEffect(() => { load(); }, []);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const nextOrder = () => (colors?.length ? Math.max(...colors.map((c) => c.sortOrder)) + 1 : 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: null, text: '' });
    const payload = { ...form, sortOrder: Number(form.sortOrder) };
    try {
      if (form.id) await adminApi.updateColor(form.id, payload);
      else await adminApi.createColor(payload);
      await load();
      setForm(null);
      setStatus({ type: 'success', text: t('admin.common.saved') });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(t('admin.common.confirmDelete', { name: form.code }))) return;
    try {
      await adminApi.deleteColor(form.id);
      await load();
      setForm(null);
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    }
  };

  return (
    <section>
      <div className="admin-page-header">
        <h1>{t('admin.colors.title')}</h1>
        <button type="button" className="btn" onClick={() => { setForm(blank(nextOrder())); setStatus({ type: null, text: '' }); }}>
          {t('admin.colors.new')}
        </button>
      </div>
      <p className="muted admin-intro">{t('admin.colors.intro')}</p>
      {status.text && !form && <p className={status.type} role="status">{status.text}</p>}

      <div className={form ? 'admin-split' : ''}>
        <div>
          {!colors && <p>{t('common.loading')}</p>}
          {colors && COLOR_FAMILIES.map((family) => {
            const group = colors.filter((c) => c.family === family);
            if (!group.length) return null;
            return (
              <div key={family} className="swatch-section">
                <h2 className="panel-title">{t(`admin.colors.family.${family}`)}</h2>
                <ul className="swatch-grid">
                  {group.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        className={`swatch-card${form?.id === c.id ? ' selected' : ''}${c.isActive ? '' : ' inactive'}`}
                        onClick={() => { setForm(structuredClone(c)); setStatus({ type: null, text: '' }); }}
                      >
                        <ColorSwatch color={c} size="lg" />
                        <strong>{c.code}</strong>
                        <span>{pickName(c.translations, lang)}</span>
                        <span className="muted small">
                          {c.isActive ? t('admin.colors.usedIn', { count: c.usageCount }) : t('admin.colors.hidden')}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {form && (
          <form className="form panel admin-side-form" onSubmit={handleSubmit}>
            <h2>{form.id ? t('admin.colors.edit') : t('admin.colors.new')}</h2>
            <div className="color-preview" style={{ background: form.hex }} aria-hidden="true" />
            <TranslationTabs value={form.translations} onChange={(translations) => set({ translations })} fields={[{ name: 'name', label: t('admin.colors.name') }]} />
            <div className="form-grid">
              <label>{t('admin.colors.code')} *
                <input value={form.code} onChange={(e) => set({ code: e.target.value })} required maxLength={32} pattern="[A-Za-z0-9._\-]+" placeholder="WD-101" />
              </label>
              <label>{t('admin.colors.hex')} *
                <span className="hex-input">
                  <input type="color" value={form.hex} onChange={(e) => set({ hex: e.target.value.toUpperCase() })} aria-label={t('admin.colors.hex')} />
                  <input value={form.hex} onChange={(e) => set({ hex: e.target.value })} required pattern="#[0-9A-Fa-f]{6}" maxLength={7} />
                </span>
              </label>
              <label>{t('admin.colors.familyLabel')}
                <select value={form.family} onChange={(e) => set({ family: e.target.value })}>
                  {COLOR_FAMILIES.map((f) => <option key={f} value={f}>{t(`admin.colors.family.${f}`)}</option>)}
                </select>
              </label>
              <label>{t('admin.categories.order')}
                <input type="number" value={form.sortOrder} onChange={(e) => set({ sortOrder: e.target.value })} />
              </label>
              <label className="checkbox span-2">
                <input type="checkbox" checked={form.isActive} onChange={(e) => set({ isActive: e.target.checked })} />
                {t('admin.colors.isActive')}
              </label>
            </div>
            {status.text && <p className={status.type} role="status">{status.text}</p>}
            <div className="form-actions">
              <button className="btn" disabled={saving}>{saving ? t('admin.common.saving') : t('admin.common.save')}</button>
              <button type="button" className="btn btn-outline" onClick={() => setForm(null)}>{t('admin.common.cancel')}</button>
              {form.id && <button type="button" className="btn btn-danger" onClick={handleDelete}>{t('admin.common.delete')}</button>}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
