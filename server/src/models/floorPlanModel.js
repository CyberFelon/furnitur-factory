import pool from '../db/pool.js';
import { HttpError } from '../utils/HttpError.js';

const FIELDS = `f.id, f.project_id AS projectId, f.name, f.kind, f.version, f.created_at AS createdAt,
  f.updated_at AS updatedAt, u.name AS updatedByName`;

// Plans of a project, including their drawings (used for the thumbnails on the project page).
export async function listPlans(projectId) {
  const [rows] = await pool.query(
    `SELECT ${FIELDS}, f.data FROM floor_plans f LEFT JOIN admins u ON u.id = f.updated_by
     WHERE f.project_id = ? ORDER BY f.id`,
    [projectId],
  );
  return rows.map(parse);
}

export async function findPlan(projectId, planId) {
  const [[row]] = await pool.query(
    `SELECT ${FIELDS}, f.data FROM floor_plans f LEFT JOIN admins u ON u.id = f.updated_by
     WHERE f.id = ? AND f.project_id = ?`,
    [planId, projectId],
  );
  return row ? parse(row) : null;
}

function parse({ data, ...row }) {
  return { ...row, data: typeof data === 'string' ? JSON.parse(data) : data };
}

const touchProject = (id) => pool.query('UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);

export async function createPlan(projectId, { name, kind, data }, adminId) {
  const [result] = await pool.query(
    'INSERT INTO floor_plans (project_id, name, kind, data, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?)',
    [projectId, name, kind, JSON.stringify(data), adminId, adminId],
  );
  await touchProject(projectId);
  return result.insertId;
}

// Optimistic locking: the save must be based on the latest version, otherwise someone else saved in between.
export async function savePlan(projectId, planId, { name, data, version }, adminId) {
  const [result] = await pool.query(
    `UPDATE floor_plans SET name = ?, data = ?, version = version + 1, updated_by = ?
     WHERE id = ? AND project_id = ? AND version = ?`,
    [name, JSON.stringify(data), adminId, planId, projectId, version],
  );
  if (!result.affectedRows) {
    if (!(await findPlan(projectId, planId))) throw new HttpError(404, 'error.notFound');
    throw new HttpError(409, 'conflict.planChanged');
  }
  await touchProject(projectId);
}

export async function renamePlan(projectId, planId, name) {
  const [result] = await pool.query('UPDATE floor_plans SET name = ? WHERE id = ? AND project_id = ?', [name, planId, projectId]);
  if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
}

export async function deletePlan(projectId, planId) {
  const [result] = await pool.query('DELETE FROM floor_plans WHERE id = ? AND project_id = ?', [planId, projectId]);
  if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
  await touchProject(projectId);
}
