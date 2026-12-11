import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../api/admin.js';
import { PROJECT_STATUSES } from '../../components/admin/projectConfig.js';
import ItemsPanel from '../../components/admin/ProjectItems.jsx';
import FloorPlansPanel from '../../components/admin/FloorPlansPanel.jsx';
import useSection from '../../components/admin/useSection.js';
import { StatusBadge } from './AdminProjectsPage.jsx';

const emptyInfo = {
  title: '', status: 'new', clientName: '', clientPhone: '', clientEmail: '', clientAddress: '', clientNotes: '',
};

export default function AdminProjectPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const location = useLocation();
  const [project, setProject] = useState(isNew ? { ...emptyInfo, photos: [], items: [], notes: [] } : null);
  const [colors, setColors] = useState([]);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    adminApi.listColors().then(setColors).catch(() => {});
    if (!isNew) adminApi.getProject(id).then(setProject).catch((err) => setLoadError(err.message));
  }, [id, isNew]);

  if (!project) return loadError ? <p className="error">{loadError}</p> : <p>{t('common.loading')}</p>;

  const patch = (changes) => setProject((p) => ({ ...p, ...changes }));

  const handleDelete = async () => {
    if (!window.confirm(t('admin.common.confirmDelete', { name: project.title }))) return;
    try {
      await adminApi.deleteProject(id);
      navigate('/admin/projects', { replace: true });
    } catch (err) {
      setLoadError(err.message);
    }
  };

  return (
    <section className="project-page">
      <Link to="/admin/projects" className="muted">{t('admin.common.back')}</Link>
      <div className="admin-page-header">
        <h1>
          {isNew ? t('admin.projects.new') : project.title}{' '}
          {!isNew && <StatusBadge status={project.status} />}
        </h1>
        {!isNew && <button type="button" className="btn btn-danger" onClick={handleDelete}>{t('admin.common.delete')}</button>}
      </div>
      {loadError && <p className="error">{loadError}</p>}

      <InfoPanel
        project={project}
        isNew={isNew}
        notice={location.state?.notice}
        onSaved={(saved) => {
          if (isNew) navigate(`/admin/projects/${saved.id}`, { replace: true, state: { notice: t('admin.projects.created') } });
          else setProject(saved);
        }}
      />

      {isNew ? (
        <p className="muted panel">{t('admin.projects.saveFirst')}</p>
      ) : (
        <>
          <PhotosPanel projectId={id} photos={project.photos} onChange={(photos) => patch({ photos })} />
          <ItemsPanel projectId={id} items={project.items} colors={colors} onChange={(items) => patch({ items })} />
          <FloorPlansPanel projectId={id} colors={colors} />
          <div className="notes-columns">
            <NotesPanel projectId={id} kind="requirement" notes={project.notes} onChange={(notes) => patch({ notes })} />
            <NotesPanel projectId={id} kind="issue" notes={project.notes} onChange={(notes) => patch({ notes })} />
          </div>
        </>
      )}
    </section>
  );
}

// --- Client & project details ---

function InfoPanel({ project, isNew, notice, onSaved }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(() => Object.fromEntries(Object.keys(emptyInfo).map((k) => [k, project[k] ?? ''])));
  const [saved, setSaved] = useState(notice ?? '');
  const { busy, error, run } = useSection();

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaved('');
    const result = await run(() => (isNew ? adminApi.createProject(form) : adminApi.updateProject(project.id, form)));
    if (result) {
      onSaved(result);
      if (!isNew) setSaved(t('admin.common.saved'));
    }
  };

  return (
    <form className="form panel" onSubmit={handleSubmit}>
      <h2 className="panel-title">{t('admin.projects.info')}</h2>
      <div className="form-grid">
        <label>{t('admin.projects.projectTitle')} *
          <input name="title" value={form.title} onChange={set} required maxLength={200} placeholder={t('admin.projects.titlePlaceholder')} />
        </label>
        <label>{t('admin.projects.statusLabel')}
          <select name="status" value={form.status} onChange={set}>
            {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{t(`admin.projects.status.${s}`)}</option>)}
          </select>
        </label>
        <label>{t('admin.projects.clientName')} *
          <input name="clientName" value={form.clientName} onChange={set} required maxLength={200} autoComplete="off" />
        </label>
        <label>{t('admin.projects.clientPhone')}
          <input name="clientPhone" type="tel" value={form.clientPhone} onChange={set} maxLength={50} autoComplete="off" />
          {!isNew && project.clientPhone && <a className="hint" href={`tel:${project.clientPhone}`}>{t('admin.projects.call')}</a>}
        </label>
        <label>{t('admin.projects.clientEmail')}
          <input name="clientEmail" type="email" value={form.clientEmail} onChange={set} maxLength={200} autoComplete="off" />
          {!isNew && project.clientEmail && <a className="hint" href={`mailto:${project.clientEmail}`}>{t('admin.projects.writeEmail')}</a>}
        </label>
        <label>{t('admin.projects.clientAddress')}
          <input name="clientAddress" value={form.clientAddress} onChange={set} maxLength={300} autoComplete="off" />
        </label>
        <label className="span-2">{t('admin.projects.clientNotes')}
          <textarea name="clientNotes" rows={3} value={form.clientNotes} onChange={set} placeholder={t('admin.projects.clientNotesPlaceholder')} />
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!error && saved && <p className="success" role="status">{saved}</p>}
      <button className="btn" disabled={busy}>{busy ? t('admin.common.saving') : (isNew ? t('admin.projects.create') : t('admin.common.save'))}</button>
    </form>
  );
}

// --- Photos of the client's home (private) ---

function PhotosPanel({ projectId, photos, onChange }) {
  const { t } = useTranslation();
  const inputRef = useRef(null);
  const { busy, error, run } = useSection();

  const upload = async (files) => {
    if (!files.length) return;
    const result = await run(() => adminApi.uploadProjectPhotos(projectId, files));
    if (result) onChange(result);
    if (inputRef.current) inputRef.current.value = '';
  };

  const saveCaption = async (photo, caption) => {
    if ((photo.caption ?? '') === caption.trim()) return;
    const result = await run(() => adminApi.updateProjectPhoto(projectId, photo.id, caption));
    if (result) onChange(result);
  };

  const remove = async (photo) => {
    if (!window.confirm(t('admin.projects.confirmDeletePhoto'))) return;
    const result = await run(() => adminApi.deleteProjectPhoto(projectId, photo.id));
    if (result) onChange(result);
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">{t('admin.projects.photos')} <span className="muted">({photos.length})</span></h2>
        <label className={busy ? 'btn btn-outline upload-button disabled' : 'btn btn-outline upload-button'}>
          {busy ? t('admin.products.uploading') : t('admin.projects.addPhotos')}
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={busy} onChange={(e) => upload([...e.target.files])} />
        </label>
      </div>
      <p className="hint">{t('admin.projects.photosHint')}</p>
      {photos.length === 0 && <p className="muted">{t('admin.projects.noPhotos')}</p>}
      <ul className="project-photos">
        {photos.map((photo) => (
          <li key={photo.id}>
            <a href={photo.url} target="_blank" rel="noreferrer" title={t('admin.projects.openFull')}>
              <img src={photo.url} alt={photo.caption ?? ''} loading="lazy" />
            </a>
            <div className="photo-meta">
              <input
                defaultValue={photo.caption ?? ''}
                placeholder={t('admin.projects.captionPlaceholder')}
                aria-label={t('admin.projects.caption')}
                maxLength={300}
                onBlur={(e) => saveCaption(photo, e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
              />
              <button type="button" className="icon-button danger" onClick={() => remove(photo)} aria-label={t('admin.common.delete')} title={t('admin.common.delete')}>✕</button>
            </div>
          </li>
        ))}
      </ul>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

// --- Requirements / issues checklist ---

function NotesPanel({ projectId, kind, notes, onChange }) {
  const { t, i18n } = useTranslation();
  const [text, setText] = useState('');
  const { busy, error, run } = useSection();
  const list = notes.filter((n) => n.kind === kind);
  const openCount = list.filter((n) => !n.isDone).length;

  const add = async (e) => {
    e.preventDefault();
    const result = await run(() => adminApi.addProjectNote(projectId, kind, text));
    if (result) { onChange(result); setText(''); }
  };

  // Tick immediately; roll back if saving fails.
  const toggle = async (note) => {
    onChange(notes.map((n) => (n.id === note.id ? { ...n, isDone: !n.isDone } : n)));
    const result = await run(() => adminApi.updateProjectNote(projectId, note.id, { text: note.text, isDone: !note.isDone }));
    onChange(result ?? notes);
  };

  const remove = async (note) => {
    if (!window.confirm(t('admin.projects.confirmDeleteNote'))) return;
    const result = await run(() => adminApi.deleteProjectNote(projectId, note.id));
    if (result) onChange(result);
  };

  return (
    <div className={`panel notes-panel notes-${kind}`}>
      <h2 className="panel-title">
        {t(`admin.projects.${kind}s`)}{' '}
        <span className="muted">({t(`admin.projects.${kind}Open`, { count: openCount })})</span>
      </h2>
      <p className="hint">{t(`admin.projects.${kind}sHint`)}</p>
      <ul className="checklist">
        {list.map((note) => (
          <li key={note.id} className={note.isDone ? 'done' : undefined}>
            <label className="check">
              <input type="checkbox" checked={note.isDone} onChange={() => toggle(note)} />
              <span className="pre-line">{note.text}</span>
            </label>
            <span className="note-meta muted">
              {note.createdByName && `${note.createdByName} · `}{new Date(note.createdAt).toLocaleDateString(i18n.resolvedLanguage)}
            </span>
            <button type="button" className="icon-button danger" onClick={() => remove(note)} aria-label={t('admin.common.delete')} title={t('admin.common.delete')}>✕</button>
          </li>
        ))}
      </ul>
      <form className="note-add" onSubmit={add}>
        <textarea
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t(`admin.projects.${kind}Placeholder`)}
          maxLength={2000}
          required
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.form.requestSubmit(); }}
        />
        <button className="btn btn-outline" disabled={busy || !text.trim()}>{t('admin.projects.add')}</button>
      </form>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
