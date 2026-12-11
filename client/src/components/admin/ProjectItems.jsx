import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../api/admin.js';
import ColorPicker, { ColorSwatch } from './ColorPicker.jsx';
import { pickName } from './adminUtils.js';
import { MATERIALS } from './projectConfig.js';
import useSection from './useSection.js';

// Furniture pieces of a project: each is a card with its dimensions and color, plus a list of
// details (table top, legs, fronts…) with the preferred material, color and an optional reference picture.

const emptyItem = { name: '', width: '', height: '', depth: '', quantity: '1', colorId: null, notes: '' };
const emptyDetail = { name: '', material: '', materialNote: '', colorId: null, notes: '' };
const DETAIL_PRESETS = ['tableTop', 'legs', 'frame', 'fronts', 'drawerFronts', 'handles', 'worktop', 'shelves', 'upholstery', 'backPanel'];

const dim = (v) => (v == null ? '—' : String(v).replace(/\.0$/, ''));
// API rows use null for empty values; form inputs need ''.
const toForm = (empty, row) => Object.fromEntries(Object.keys(empty).map((k) => [k, row[k] ?? empty[k]]));

function ColorChip({ colors, colorId }) {
  const { i18n } = useTranslation();
  const color = colors.find((c) => c.id === colorId);
  if (!color) return null;
  return (
    <span className="color-inline">
      <ColorSwatch color={color} size="sm" /> {color.code} · {pickName(color.translations, i18n.resolvedLanguage)}
    </span>
  );
}

export default function ItemsPanel({ projectId, items, colors, onChange }) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">{t('admin.projects.items')} <span className="muted">({items.length})</span></h2>
        {!adding && <button type="button" className="btn btn-outline" onClick={() => setAdding(true)}>{t('admin.projects.addItem')}</button>}
      </div>
      <p className="hint">{t('admin.projects.itemsHint')}</p>
      {items.length === 0 && !adding && <p className="muted">{t('admin.projects.noItems')}</p>}

      {adding && (
        <ItemForm
          projectId={projectId}
          colors={colors}
          onSaved={(result) => { onChange(result); setAdding(false); }}
          onCancel={() => setAdding(false)}
        />
      )}

      <div className="item-cards">
        {items.map((item) => (
          <ItemCard key={item.id} projectId={projectId} item={item} colors={colors} onChange={onChange} />
        ))}
      </div>
    </div>
  );
}

function ItemForm({ projectId, item, colors, onSaved, onCancel }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(item ? toForm(emptyItem, item) : emptyItem);
  const { busy, error, run } = useSection();
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await run(() => (item
      ? adminApi.updateProjectItem(projectId, item.id, form)
      : adminApi.addProjectItem(projectId, form)));
    if (result) onSaved(result);
  };

  return (
    <form className="form item-form" onSubmit={handleSubmit}>
      <h3>{item ? t('admin.projects.editItem') : t('admin.projects.addItem')}</h3>
      <label>{t('admin.projects.itemName')} *
        <input name="name" value={form.name} onChange={set} required maxLength={200} placeholder={t('admin.projects.itemPlaceholder')} />
      </label>
      <div className="dims-grid">
        {['width', 'height', 'depth'].map((d) => (
          <label key={d}>{t(`admin.projects.${d}`)}, {t('admin.projects.cm')}
            <input name={d} type="number" min="0" step="0.1" value={form[d]} onChange={set} />
          </label>
        ))}
        <label>{t('admin.projects.quantity')}
          <input name="quantity" type="number" min="1" max="999" step="1" value={form.quantity} onChange={set} />
        </label>
      </div>
      <div className="field">
        <span className="field-label">{t('admin.projects.mainColor')}</span>
        <ColorPicker colors={colors} value={form.colorId} onChange={(colorId) => setForm({ ...form, colorId })} />
      </div>
      <label>{t('admin.projects.itemNotes')}
        <textarea name="notes" rows={2} value={form.notes} onChange={set} placeholder={t('admin.projects.itemNotesPlaceholder')} />
      </label>
      {error && <p className="error">{error}</p>}
      <div className="form-actions">
        <button className="btn" disabled={busy}>{busy ? t('admin.common.saving') : t('admin.common.save')}</button>
        <button type="button" className="btn btn-outline" onClick={onCancel}>{t('admin.common.cancel')}</button>
      </div>
    </form>
  );
}

function ItemCard({ projectId, item, colors, onChange }) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [detailForm, setDetailForm] = useState(null); // null | 'new' | detail id
  const { error, run } = useSection();

  const remove = async () => {
    if (!window.confirm(t('admin.common.confirmDelete', { name: item.name }))) return;
    const result = await run(() => adminApi.deleteProjectItem(projectId, item.id));
    if (result) onChange(result);
  };

  const removeDetail = async (detail) => {
    if (!window.confirm(t('admin.common.confirmDelete', { name: detail.name }))) return;
    const result = await run(() => adminApi.deleteItemDetail(projectId, item.id, detail.id));
    if (result) onChange(result);
  };

  if (editing) {
    return (
      <div className="item-card">
        <ItemForm
          projectId={projectId}
          item={item}
          colors={colors}
          onSaved={(result) => { onChange(result); setEditing(false); }}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <article className="item-card">
      <header className="item-card-header">
        <div>
          <h3>{item.name}{item.quantity > 1 && <span className="item-qty"> × {item.quantity}</span>}</h3>
          <div className="item-specs">
            <span className="nowrap">{dim(item.width)} × {dim(item.height)} × {dim(item.depth)} {t('admin.projects.cm')}</span>
            <ColorChip colors={colors} colorId={item.colorId} />
          </div>
          {item.notes && <p className="muted small pre-line item-notes">{item.notes}</p>}
        </div>
        <div className="row-actions">
          <button type="button" className="link-button" onClick={() => setEditing(true)}>{t('admin.common.edit')}</button>
          <button type="button" className="link-button danger" onClick={remove}>{t('admin.common.delete')}</button>
        </div>
      </header>

      <section className="details">
        <div className="details-header">
          <h4>{t('admin.projects.details')} <span className="muted">({item.details.length})</span></h4>
          {detailForm === null && (
            <button type="button" className="btn btn-outline btn-small" onClick={() => setDetailForm('new')}>
              {t('admin.projects.addDetail')}
            </button>
          )}
        </div>
        {item.details.length === 0 && detailForm === null && <p className="muted small">{t('admin.projects.noDetails')}</p>}
        <ul className="detail-list">
          {item.details.map((detail) => (detailForm === detail.id ? (
            <li key={detail.id} className="detail-editing">
              <DetailForm
                projectId={projectId}
                itemId={item.id}
                detail={detail}
                colors={colors}
                onSaved={(result) => { onChange(result); setDetailForm(null); }}
                onCancel={() => setDetailForm(null)}
              />
            </li>
          ) : (
            <li key={detail.id} className="detail-row">
              {detail.photo
                ? <a href={detail.photo} target="_blank" rel="noreferrer" className="detail-thumb" title={t('admin.projects.openFull')}><img src={detail.photo} alt="" loading="lazy" /></a>
                : <span className="detail-thumb detail-thumb-empty" aria-hidden="true" />}
              <div className="detail-body">
                <strong>{detail.name}</strong>
                <div className="detail-specs">
                  {detail.material && (
                    <span className="material-tag">
                      {t(`admin.projects.materials.${detail.material}`)}
                      {detail.materialNote && <span className="muted"> · {detail.materialNote}</span>}
                    </span>
                  )}
                  {!detail.material && detail.materialNote && <span className="material-tag">{detail.materialNote}</span>}
                  <ColorChip colors={colors} colorId={detail.colorId} />
                </div>
                {detail.notes && <p className="muted small pre-line">{detail.notes}</p>}
              </div>
              <div className="row-actions">
                <button type="button" className="link-button" onClick={() => setDetailForm(detail.id)}>{t('admin.common.edit')}</button>
                <button type="button" className="link-button danger" onClick={() => removeDetail(detail)}>{t('admin.common.delete')}</button>
              </div>
            </li>
          )))}
        </ul>
        {detailForm === 'new' && (
          <DetailForm
            projectId={projectId}
            itemId={item.id}
            colors={colors}
            onSaved={(result) => { onChange(result); setDetailForm(null); }}
            onCancel={() => setDetailForm(null)}
          />
        )}
      </section>
      {error && <p className="error">{error}</p>}
    </article>
  );
}

function DetailForm({ projectId, itemId, detail, colors, onSaved, onCancel }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(detail ? toForm(emptyDetail, detail) : emptyDetail);
  const [file, setFile] = useState(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [preview, setPreview] = useState(null);
  // If the detail was created but its picture upload failed, a retry updates it instead of creating a duplicate.
  const [createdId, setCreatedId] = useState(null);
  const { busy, error, run } = useSection();
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Local preview of a newly chosen picture.
  useEffect(() => {
    if (!file) { setPreview(null); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await run(async () => {
      let items;
      let detailId = detail?.id ?? createdId;
      if (detailId) {
        items = await adminApi.updateItemDetail(projectId, itemId, detailId, form);
      } else {
        ({ detailId, items } = await adminApi.addItemDetail(projectId, itemId, form));
        setCreatedId(detailId);
      }
      if (file) items = await adminApi.uploadDetailPhoto(projectId, itemId, detailId, file);
      else if (removePhoto && detail?.photo) items = await adminApi.deleteDetailPhoto(projectId, itemId, detailId);
      return items;
    });
    if (result) onSaved(result);
  };

  const currentPhoto = preview ?? (!removePhoto ? detail?.photo : null);

  return (
    <form className="form detail-form" onSubmit={handleSubmit}>
      <h4>{detail ? t('admin.projects.editDetail') : t('admin.projects.addDetail')}</h4>
      <div className="form-grid">
        <label>{t('admin.projects.detailName')} *
          <input
            name="name"
            value={form.name}
            onChange={set}
            required
            maxLength={200}
            list={`detail-presets-${itemId}`}
            placeholder={t('admin.projects.detailPresets.tableTop')}
          />
          <datalist id={`detail-presets-${itemId}`}>
            {DETAIL_PRESETS.map((p) => <option key={p} value={t(`admin.projects.detailPresets.${p}`)} />)}
          </datalist>
        </label>
        <label>{t('admin.projects.material')}
          <select name="material" value={form.material} onChange={set}>
            <option value="">{t('admin.projects.chooseMaterial')}</option>
            {MATERIALS.map((m) => <option key={m} value={m}>{t(`admin.projects.materials.${m}`)}</option>)}
          </select>
        </label>
        <label className="span-2">{t('admin.projects.materialNote')}
          <input name="materialNote" value={form.materialNote} onChange={set} maxLength={200} placeholder={t('admin.projects.materialNotePlaceholder')} />
        </label>
      </div>
      <div className="field">
        <span className="field-label">{t('admin.projects.preferredColor')}</span>
        <ColorPicker colors={colors} value={form.colorId} onChange={(colorId) => setForm({ ...form, colorId })} />
      </div>
      <label>{t('admin.projects.itemNotes')}
        <textarea name="notes" rows={2} value={form.notes} onChange={set} placeholder={t('admin.projects.detailNotesPlaceholder')} />
      </label>
      <div className="field">
        <span className="field-label">{t('admin.projects.detailPhoto')}</span>
        <div className="detail-photo-field">
          {currentPhoto
            ? <img src={currentPhoto} alt="" className="detail-photo-preview" />
            : <span className="detail-thumb detail-thumb-empty" aria-hidden="true" />}
          <div className="detail-photo-actions">
            <label className="btn btn-outline btn-small upload-button">
              {currentPhoto ? t('admin.projects.replacePhoto') : t('admin.projects.choosePhoto')}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => { setFile(e.target.files[0] ?? null); setRemovePhoto(false); }} />
            </label>
            {currentPhoto && (
              <button type="button" className="link-button danger" onClick={() => { setFile(null); setRemovePhoto(true); }}>
                {t('admin.projects.removePhoto')}
              </button>
            )}
            <span className="hint">{t('admin.projects.detailPhotoHint')}</span>
          </div>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="form-actions">
        <button className="btn" disabled={busy}>{busy ? t('admin.common.saving') : t('admin.common.save')}</button>
        <button type="button" className="btn btn-outline" onClick={onCancel}>{t('admin.common.cancel')}</button>
      </div>
    </form>
  );
}
