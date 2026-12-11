import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../api/admin.js';
import TranslationTabs from '../../components/admin/TranslationTabs.jsx';
import { emptyTranslations, pickName, slugify } from '../../components/admin/adminUtils.js';
import { invalidateCategories } from '../../hooks/useCategories.js';
import PriceFields from '../../components/admin/PriceFields.jsx';
import { CURRENCIES, DEFAULT_CURRENCY } from '../../currency/currencies.js';

const TEXT_FIELDS = ['name', 'material', 'description'];

const newProduct = () => ({
  slug: '',
  typeId: '',
  roomIds: [],
  prices: Object.fromEntries(CURRENCIES.map((c) => [c.code, ''])),
  isPublished: true,
  translations: emptyTranslations(TEXT_FIELDS),
});

export default function AdminProductEditPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState(isNew ? newProduct() : null);
  const [images, setImages] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [types, setTypes] = useState([]);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [status, setStatus] = useState({ type: null, text: location.state?.notice ?? '' });
  const [saving, setSaving] = useState(false);
  const [priceConfig, setPriceConfig] = useState(null);
  // New products: other currencies follow the suggested value from the USD price until edited by hand.
  const [following, setFollowing] = useState(
    isNew ? CURRENCIES.map((c) => c.code).filter((c) => c !== DEFAULT_CURRENCY) : [],
  );

  useEffect(() => {
    adminApi.listCategories('rooms').then(setRooms).catch(() => {});
    adminApi.listCategories('types').then(setTypes).catch(() => {});
    adminApi.getExchangeRates().then(setPriceConfig).catch(() => {});
  }, []);

  useEffect(() => {
    if (isNew) return;
    adminApi.getProduct(id)
      .then(({ images: imgs, ...product }) => {
        setForm(product);
        setImages(imgs);
      })
      .catch((err) => setStatus({ type: 'error', text: err.message }));
  }, [id, isNew]);

  if (!form) return status.text ? <p className="error">{status.text}</p> : <p>{t('common.loading')}</p>;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const setTranslations = (translations) => {
    // For a new product, keep the slug following the English name until the admin edits it.
    const patch = { translations };
    if (!slugTouched) patch.slug = slugify(translations.en.name);
    set(patch);
  };

  const toggleRoom = (roomId) =>
    set({ roomIds: form.roomIds.includes(roomId) ? form.roomIds.filter((r) => r !== roomId) : [...form.roomIds, roomId] });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: null, text: '' });
    const prices = Object.fromEntries(Object.entries(form.prices).map(([c, v]) => [c, v === '' ? '' : Number(v)]));
    const payload = { ...form, typeId: Number(form.typeId), prices };
    try {
      if (isNew) {
        const created = await adminApi.createProduct(payload);
        invalidateCategories();
        navigate(`/admin/products/${created.id}`, { replace: true, state: { notice: t('admin.products.created') } });
        return;
      }
      const { images: imgs, ...saved } = await adminApi.updateProduct(id, payload);
      setForm(saved);
      setImages(imgs);
      invalidateCategories();
      setStatus({ type: 'success', text: t('admin.common.saved') });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(t('admin.common.confirmDelete', { name: pickName(form.translations, lang) }))) return;
    try {
      await adminApi.deleteProduct(id);
      invalidateCategories();
      navigate('/admin/products', { replace: true });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    }
  };

  return (
    <section>
      <Link to="/admin/products" className="muted">{t('admin.common.back')}</Link>
      <div className="admin-page-header">
        <h1>{isNew ? t('admin.products.new') : pickName(form.translations, lang)}</h1>
        {!isNew && form.isPublished && (
          <a href={`/catalog/${form.slug}`} target="_blank" rel="noreferrer" className="btn btn-outline">
            {t('admin.products.viewOnSite')}
          </a>
        )}
      </div>

      <form className="form admin-form" onSubmit={handleSubmit}>
        <fieldset className="panel">
          <legend>{t('admin.products.texts')}</legend>
          <TranslationTabs
            value={form.translations}
            onChange={setTranslations}
            fields={[
              { name: 'name', label: t('admin.products.name') },
              { name: 'material', label: t('admin.products.material') },
              { name: 'description', label: t('admin.products.description'), multiline: true },
            ]}
          />
        </fieldset>

        <fieldset className="panel">
          <legend>{t('admin.prices.title')}</legend>
          {priceConfig
            ? (
              <PriceFields
                prices={form.prices}
                onChange={(prices) => set({ prices })}
                config={priceConfig}
                following={following}
                onFollowingChange={setFollowing}
              />
            )
            : <p>{t('common.loading')}</p>}
        </fieldset>

        <fieldset className="panel form-grid">
          <legend>{t('admin.products.details')}</legend>
          <label className="span-2">{t('admin.products.type')} *
            <select value={form.typeId} onChange={(e) => set({ typeId: e.target.value })} required>
              <option value="">{t('admin.products.chooseType')}</option>
              {types.map((ty) => <option key={ty.id} value={ty.id}>{pickName(ty.translations, lang)}</option>)}
            </select>
          </label>
          <label className="span-2">{t('admin.common.slug')} *
            <input
              value={form.slug}
              onChange={(e) => { setSlugTouched(true); set({ slug: e.target.value }); }}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              required
            />
            <span className="hint">{t('admin.products.slugHint', { slug: form.slug || '…' })}</span>
          </label>
          <label className="checkbox span-2">
            <input type="checkbox" checked={form.isPublished} onChange={(e) => set({ isPublished: e.target.checked })} />
            {t('admin.products.isPublished')}
          </label>
        </fieldset>

        <fieldset className="panel">
          <legend>{t('admin.products.rooms')}</legend>
          <div className="checkbox-grid">
            {rooms.map((r) => (
              <label key={r.id} className="checkbox">
                <input type="checkbox" checked={form.roomIds.includes(r.id)} onChange={() => toggleRoom(r.id)} />
                <span aria-hidden="true">{r.icon}</span> {pickName(r.translations, lang)}
              </label>
            ))}
          </div>
        </fieldset>

        {status.text && <p className={status.type ?? 'success'} role="status">{status.text}</p>}
        <div className="form-actions">
          <button className="btn" disabled={saving}>{saving ? t('admin.common.saving') : t('admin.common.save')}</button>
          {!isNew && <button type="button" className="btn btn-danger" onClick={handleDelete}>{t('admin.common.delete')}</button>}
        </div>
      </form>

      <fieldset className="panel images-panel">
        <legend>{t('admin.products.images')}</legend>
        {isNew
          ? <p className="muted">{t('admin.products.imagesSaveFirst')}</p>
          : <ImageManager productId={id} images={images} onChange={setImages} />}
      </fieldset>
    </section>
  );
}

function ImageManager({ productId, images, onChange }) {
  const { t } = useTranslation();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      onChange(await fn());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const upload = (files) => {
    if (!files.length) return;
    run(() => adminApi.uploadImages(productId, files));
    if (inputRef.current) inputRef.current.value = '';
  };

  const move = (index, to) => {
    const ids = images.map((img) => img.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(to, 0, moved);
    run(() => adminApi.reorderImages(productId, ids));
  };

  const remove = (imageId) => {
    if (!window.confirm(t('admin.products.confirmDeleteImage'))) return;
    run(() => adminApi.deleteImage(productId, imageId));
  };

  return (
    <>
      <p className="hint">{t('admin.products.imagesHint')}</p>
      {images.length === 0 && <p className="muted">{t('admin.products.noImages')}</p>}
      <ul className="image-grid">
        {images.map((img, i) => (
          <li key={img.id} className="image-item">
            <img src={img.url} alt="" />
            {i === 0 && <span className="badge badge-ok image-main">{t('admin.products.main')}</span>}
            <div className="image-actions">
              <button type="button" disabled={busy || i === 0} onClick={() => move(i, i - 1)} title={t('admin.products.moveLeft')} aria-label={t('admin.products.moveLeft')}>←</button>
              <button type="button" disabled={busy || i === images.length - 1} onClick={() => move(i, i + 1)} title={t('admin.products.moveRight')} aria-label={t('admin.products.moveRight')}>→</button>
              <button type="button" disabled={busy} onClick={() => remove(img.id)} className="danger" title={t('admin.common.delete')} aria-label={t('admin.common.delete')}>✕</button>
              {i !== 0 && (
                <button type="button" disabled={busy} onClick={() => move(i, 0)} className="make-main">{t('admin.products.makeMain')}</button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <label className={busy ? 'btn btn-outline upload-button disabled' : 'btn btn-outline upload-button'}>
        {busy ? t('admin.products.uploading') : t('admin.products.upload')}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          disabled={busy}
          onChange={(e) => upload([...e.target.files])}
        />
      </label>
      {error && <p className="error">{error}</p>}
    </>
  );
}
