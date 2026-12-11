import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../api/admin.js';
import PlanThumbnail from '../planner/PlanThumbnail.jsx';
import { PLANNERS } from '../planner/planners.js';
import { emptyDoc, normalizeDoc, rectangleRoom } from '../planner/planDoc.js';
import { area, formatM2 } from '../planner/geometry.js';
import useSection from './useSection.js';

// "Floor plans" section of a project: thumbnails of its plans + a form to start a new one.
export default function FloorPlansPanel({ projectId, colors }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [plans, setPlans] = useState(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', kind: 'room', start: 'rect', width: '400', length: '300' });
  const { busy, error, run } = useSection();

  const load = () => adminApi.listPlans(projectId).then(setPlans).catch(() => setPlans([]));
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [projectId]);

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const create = async (e) => {
    e.preventDefault();
    const data = emptyDoc();
    if (form.start === 'rect') data.rooms.push(rectangleRoom(Number(form.width) || 400, Number(form.length) || 300));
    const plan = await run(() => adminApi.createPlan(projectId, {
      name: form.name.trim() || t('planner.defaultPlanName', { n: (plans?.length ?? 0) + 1 }),
      kind: form.kind,
      data,
    }));
    if (plan) navigate(`/admin/projects/${projectId}/plans/${plan.id}`);
  };

  const rename = async (plan) => {
    const name = window.prompt(t('planner.renamePrompt'), plan.name);
    if (!name?.trim() || name.trim() === plan.name) return;
    if (await run(() => adminApi.renamePlan(projectId, plan.id, name.trim()))) load();
  };

  const duplicate = async (plan) => {
    if (await run(() => adminApi.createPlan(projectId, { name: t('planner.copyName', { name: plan.name }), kind: plan.kind, data: plan.data }))) load();
  };

  const remove = async (plan) => {
    if (!window.confirm(t('admin.common.confirmDelete', { name: plan.name }))) return;
    await run(() => adminApi.deletePlan(projectId, plan.id));
    load();
  };

  const totalArea = (data) => normalizeDoc(data).rooms.reduce((s, r) => s + (r.points.length >= 3 ? area(r.points) : 0), 0);

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">{t('planner.plansTitle')} <span className="muted">({plans?.length ?? 0})</span></h2>
        {!creating && <button type="button" className="btn btn-outline" onClick={() => setCreating(true)}>{t('planner.newPlan')}</button>}
      </div>
      <p className="hint">{t('planner.plansHint')}</p>

      {creating && (
        <form className="form new-plan-form" onSubmit={create}>
          <div className="form-grid">
            <label>{t('planner.planName')}
              <input name="name" value={form.name} onChange={set} maxLength={200} placeholder={t('planner.planNamePlaceholder')} autoFocus />
            </label>
            <label>{t('planner.plannerType')}
              <select name="kind" value={form.kind} onChange={set}>
                {Object.entries(PLANNERS).map(([k, p]) => (
                  <option key={k} value={k} disabled={!p.available}>
                    {t(`planner.kinds.${k}`)}{!p.available ? ` — ${t('planner.comingSoon')}` : ''}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="start-options" role="radiogroup" aria-label={t('planner.startWith')}>
            <label className="checkbox">
              <input type="radio" name="start" value="rect" checked={form.start === 'rect'} onChange={set} />
              {t('planner.startRect')}
            </label>
            {form.start === 'rect' && (
              <span className="rect-size">
                <input name="width" type="number" min="50" value={form.width} onChange={set} aria-label={t('planner.props.width')} />
                ×
                <input name="length" type="number" min="50" value={form.length} onChange={set} aria-label={t('planner.props.length')} />
                {t('admin.projects.cm')}
              </span>
            )}
            <label className="checkbox">
              <input type="radio" name="start" value="empty" checked={form.start === 'empty'} onChange={set} />
              {t('planner.startEmpty')}
            </label>
          </div>
          {error && <p className="error">{error}</p>}
          <div className="form-actions">
            <button className="btn" disabled={busy}>{t('planner.createAndOpen')}</button>
            <button type="button" className="btn btn-outline" onClick={() => setCreating(false)}>{t('admin.common.cancel')}</button>
          </div>
        </form>
      )}

      {plans?.length === 0 && !creating && <p className="muted">{t('planner.noPlans')}</p>}
      <ul className="plan-cards">
        {plans?.map((plan) => (
          <li key={plan.id} className="plan-card">
            <Link to={`/admin/projects/${projectId}/plans/${plan.id}`} className="plan-card-thumb" title={t('planner.open')}>
              <PlanThumbnail data={plan.data} colors={colors} />
            </Link>
            <div className="plan-card-body">
              <Link to={`/admin/projects/${projectId}/plans/${plan.id}`} className="table-link">{plan.name}</Link>
              <div className="muted small">
                {t(`planner.kinds.${plan.kind}`)} · {formatM2(totalArea(plan.data))} m²
              </div>
              <div className="muted small">
                {new Date(plan.updatedAt).toLocaleString(i18n.resolvedLanguage, { dateStyle: 'short', timeStyle: 'short' })}
                {plan.updatedByName && ` · ${plan.updatedByName}`}
              </div>
              <div className="plan-card-actions">
                <button type="button" className="link-button" onClick={() => rename(plan)}>{t('planner.rename')}</button>
                <button type="button" className="link-button" onClick={() => duplicate(plan)}>{t('planner.props.duplicate')}</button>
                <button type="button" className="link-button danger" onClick={() => remove(plan)}>{t('admin.common.delete')}</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {!creating && error && <p className="error">{error}</p>}
    </div>
  );
}
