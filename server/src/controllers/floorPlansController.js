import { HttpError } from '../utils/HttpError.js';
import { toId, requiredText } from '../utils/validation.js';
import { PLAN_KINDS } from '../projects.js';
import { ensureProject } from '../models/projectModel.js';
import * as plans from '../models/floorPlanModel.js';

const MAX_PLAN_BYTES = 2_000_000;
const MAX_ELEMENTS = 5000;
const PLAN_LISTS = ['rooms', 'walls', 'openings', 'objects', 'dimensions', 'notes'];

// The drawing is only ever rendered by the planner (text goes through React, so it's escaped);
// here we just make sure it is a plan document of sane size.
function parseData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.schema !== 1) {
    throw new HttpError(400, 'validation.planData');
  }
  for (const key of PLAN_LISTS) {
    if (data[key] !== undefined && (!Array.isArray(data[key]) || data[key].length > MAX_ELEMENTS)) {
      throw new HttpError(400, 'validation.planData');
    }
  }
  if (JSON.stringify(data).length > MAX_PLAN_BYTES) throw new HttpError(413, 'validation.planTooLarge');
  return data;
}

const planName = (body) => requiredText(body?.name, 200, 'validation.planName');

export async function listPlans(req, res) {
  const projectId = toId(req.params.id);
  await ensureProject(projectId);
  res.json(await plans.listPlans(projectId));
}

export async function getPlan(req, res) {
  const plan = await plans.findPlan(toId(req.params.id), toId(req.params.planId));
  if (!plan) throw new HttpError(404, 'error.notFound');
  res.json(plan);
}

export async function createPlan(req, res) {
  const projectId = toId(req.params.id);
  await ensureProject(projectId);
  const kind = req.body?.kind ?? 'room';
  if (!PLAN_KINDS.includes(kind)) throw new HttpError(400, 'validation.planKind');
  const planId = await plans.createPlan(projectId, { name: planName(req.body), kind, data: parseData(req.body?.data) }, req.admin.id);
  res.status(201).json(await plans.findPlan(projectId, planId));
}

// Full save from the editor. `version` must be the version the editor loaded.
export async function savePlan(req, res) {
  const projectId = toId(req.params.id);
  const planId = toId(req.params.planId);
  const version = Number(req.body?.version);
  if (!Number.isInteger(version)) throw new HttpError(400, 'validation.planData');
  await plans.savePlan(projectId, planId, { name: planName(req.body), data: parseData(req.body?.data), version }, req.admin.id);
  res.json(await plans.findPlan(projectId, planId));
}

export async function renamePlan(req, res) {
  const projectId = toId(req.params.id);
  const planId = toId(req.params.planId);
  await plans.renamePlan(projectId, planId, planName(req.body));
  res.json(await plans.findPlan(projectId, planId));
}

export async function deletePlan(req, res) {
  await plans.deletePlan(toId(req.params.id), toId(req.params.planId));
  res.status(204).end();
}
