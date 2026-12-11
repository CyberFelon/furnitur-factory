import { Component, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../api/admin.js';
import PlanEditor from '../../components/planner/PlanEditor.jsx';
import useHistory from '../../components/planner/useHistory.js';
import { normalizeDoc } from '../../components/planner/planDoc.js';
import LanguageSwitcher from '../../components/LanguageSwitcher.jsx';

// If the editor ever crashes while drawing, the plan (kept in this page's state) is not lost:
// the admin can still save it and reopen the editor.
class EditorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.error(error); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="planner-crash" role="alert">
        <strong>{this.props.title}</strong>
        <span>{this.props.text}</span>
        <button type="button" className="btn" onClick={() => this.setState({ error: null })}>{this.props.retry}</button>
      </div>
    );
  }
}

// Full-screen workspace for one floor plan of a customer project.
export default function FloorPlanEditorPage() {
  const { t } = useTranslation();
  const { id, planId } = useParams();
  const navigate = useNavigate();
  const history = useHistory(null);
  const { reset } = history;
  const [plan, setPlan] = useState(null); // { name, kind, version }
  const [project, setProject] = useState(null);
  const [colors, setColors] = useState([]);
  const [name, setName] = useState('');
  const [status, setStatus] = useState({ state: 'idle', error: '' }); // idle | saving | saved | error | conflict
  const saved = useRef({ doc: null, name: '' });

  useEffect(() => {
    Promise.all([adminApi.getPlan(id, planId), adminApi.getProject(id), adminApi.listColors().catch(() => [])])
      .then(([p, proj, cols]) => {
        const doc = normalizeDoc(p.data);
        reset(doc);
        saved.current = { doc, name: p.name };
        setPlan(p);
        setName(p.name);
        setProject(proj);
        setColors(cols);
      })
      .catch((err) => setStatus({ state: 'error', error: err.message }));
  }, [id, planId, reset]);

  const dirty = plan && (history.doc !== saved.current.doc || name !== saved.current.name);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const save = useCallback(async () => {
    if (!plan || status.state === 'saving') return;
    const doc = history.doc;
    const trimmed = name.trim() || plan.name;
    setStatus({ state: 'saving', error: '' });
    try {
      const result = await adminApi.savePlan(id, planId, { name: trimmed, data: doc, version: plan.version });
      saved.current = { doc, name: trimmed };
      setName(trimmed);
      setPlan(result);
      setStatus({ state: 'saved', error: '' });
    } catch (err) {
      setStatus({ state: err.status === 409 ? 'conflict' : 'error', error: err.message });
    }
  }, [plan, status.state, history.doc, name, id, planId]);

  const leave = (e) => {
    if (dirty && !window.confirm(t('planner.leaveConfirm'))) e.preventDefault();
  };

  if (!plan) {
    return (
      <div className="planner-page planner-loading">
        {status.error ? <p className="error">{status.error}</p> : <p>{t('common.loading')}</p>}
        <Link to={`/admin/projects/${id}`}>{t('admin.common.back')}</Link>
      </div>
    );
  }

  const statusText = {
    saving: t('admin.common.saving'),
    saved: dirty ? t('planner.unsaved') : t('planner.allSaved'),
    idle: dirty ? t('planner.unsaved') : t('planner.allSaved'),
  }[status.state];

  return (
    <div className="planner-page">
      <header className="planner-header">
        <Link to={`/admin/projects/${id}`} className="planner-back" onClick={leave}>← {project?.title ?? t('admin.common.back')}</Link>
        <input
          className="planner-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={200}
          aria-label={t('planner.planName')}
        />
        <span className="badge">{t(`planner.kinds.${plan.kind}`)}</span>
        <span className="planner-spacer" />
        {(status.state === 'error' || status.state === 'conflict') ? (
          <span className="planner-save-error" role="alert">
            {status.error}
            {status.state === 'conflict' && (
              <button type="button" className="link-button" onClick={() => navigate(0)}>{t('planner.reload')}</button>
            )}
          </span>
        ) : (
          <span className={dirty ? 'planner-save-state dirty' : 'planner-save-state'}>{statusText}</span>
        )}
        <button type="button" className="btn" onClick={save} disabled={!dirty || status.state === 'saving'} title="Ctrl+S">
          {status.state === 'saving' ? t('admin.common.saving') : t('admin.common.save')}
        </button>
        <LanguageSwitcher />
      </header>
      <EditorBoundary title={t('planner.crashTitle')} text={t('planner.crashText')} retry={t('planner.crashRetry')}>
        <PlanEditor
          history={history}
          planName={name}
          colors={colors}
          projectItems={project?.items ?? []}
          onSave={save}
        />
      </EditorBoundary>
    </div>
  );
}
