import pool from '../db/pool.js';
import { HttpError } from '../utils/HttpError.js';

// Admin-only data. Photo URLs point to an authenticated route, never to a public folder.
export const projectPhotoUrl = (projectId, photoId) => `/api/admin/projects/${projectId}/photos/${photoId}/file`;
export const detailPhotoUrl = (projectId, itemId, detailId) =>
  `/api/admin/projects/${projectId}/items/${itemId}/details/${detailId}/photo`;

const PROJECT_FIELDS = `
  p.id, p.title, p.status,
  p.client_name AS clientName, p.client_phone AS clientPhone, p.client_email AS clientEmail,
  p.client_address AS clientAddress, p.client_notes AS clientNotes,
  p.created_at AS createdAt, p.updated_at AS updatedAt, a.name AS createdByName`;

// List with the counts shown in the table (open issues, pending requirements, items, photos).
export async function listProjects() {
  const [rows] = await pool.query(
    `SELECT ${PROJECT_FIELDS},
            (SELECT COUNT(*) FROM project_items i WHERE i.project_id = p.id) AS itemCount,
            (SELECT COUNT(*) FROM project_photos ph WHERE ph.project_id = p.id) AS photoCount,
            (SELECT COUNT(*) FROM project_notes n WHERE n.project_id = p.id AND n.kind = 'issue' AND NOT n.is_done) AS openIssues,
            (SELECT COUNT(*) FROM project_notes n WHERE n.project_id = p.id AND n.kind = 'requirement' AND NOT n.is_done) AS openRequirements,
            (SELECT ph.id FROM project_photos ph WHERE ph.project_id = p.id ORDER BY ph.sort_order, ph.id LIMIT 1) AS coverPhotoId
     FROM projects p LEFT JOIN admins a ON a.id = p.created_by
     ORDER BY p.updated_at DESC, p.id DESC`,
  );
  return rows.map(({ coverPhotoId, ...r }) => ({ ...r, coverPhoto: coverPhotoId ? projectPhotoUrl(r.id, coverPhotoId) : null }));
}

export async function findProject(id) {
  const [[project]] = await pool.query(
    `SELECT ${PROJECT_FIELDS} FROM projects p LEFT JOIN admins a ON a.id = p.created_by WHERE p.id = ?`,
    [id],
  );
  if (!project) return null;
  const [photos, items, notes] = await Promise.all([listPhotos(id), listItems(id), listNotes(id)]);
  return { ...project, photos, items, notes };
}

export async function ensureProject(id) {
  const [[row]] = await pool.query('SELECT id FROM projects WHERE id = ?', [id]);
  if (!row) throw new HttpError(404, 'error.notFound');
}

// Any change inside a project (photo, item, note) moves it to the top of the list.
const touch = (id) => pool.query('UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);

const toRow = (d) => [d.title, d.status, d.clientName, d.clientPhone, d.clientEmail, d.clientAddress, d.clientNotes];

export async function createProject(data, adminId) {
  const [result] = await pool.query(
    `INSERT INTO projects (title, status, client_name, client_phone, client_email, client_address, client_notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [...toRow(data), adminId],
  );
  return result.insertId;
}

export async function updateProject(id, data) {
  const [result] = await pool.query(
    `UPDATE projects SET title = ?, status = ?, client_name = ?, client_phone = ?, client_email = ?,
            client_address = ?, client_notes = ? WHERE id = ?`,
    [...toRow(data), id],
  );
  if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
}

// Returns all file names (home photos + detail pictures) so the caller can delete the files once the rows are gone.
export async function deleteProject(id) {
  const [photos] = await pool.query('SELECT filename FROM project_photos WHERE project_id = ?', [id]);
  const [detailPhotos] = await pool.query(
    `SELECT d.photo_filename AS filename FROM project_item_details d JOIN project_items i ON i.id = d.item_id
     WHERE i.project_id = ? AND d.photo_filename IS NOT NULL`,
    [id],
  );
  const [result] = await pool.query('DELETE FROM projects WHERE id = ?', [id]);
  if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
  return [...photos, ...detailPhotos].map((p) => p.filename);
}

// --- Photos ---

export async function listPhotos(projectId) {
  const [rows] = await pool.query(
    'SELECT id, caption, created_at AS createdAt FROM project_photos WHERE project_id = ? ORDER BY sort_order, id',
    [projectId],
  );
  return rows.map((r) => ({ ...r, url: projectPhotoUrl(projectId, r.id) }));
}

export async function addPhotos(projectId, filenames) {
  const [[{ next }]] = await pool.query(
    'SELECT COALESCE(MAX(sort_order) + 1, 0) AS next FROM project_photos WHERE project_id = ?',
    [projectId],
  );
  await pool.query(
    'INSERT INTO project_photos (project_id, filename, sort_order) VALUES ?',
    [filenames.map((f, i) => [projectId, f, next + i])],
  );
  await touch(projectId);
}

export async function findPhotoFile(projectId, photoId) {
  const [[row]] = await pool.query(
    'SELECT filename FROM project_photos WHERE id = ? AND project_id = ?',
    [photoId, projectId],
  );
  return row?.filename ?? null;
}

export async function updatePhotoCaption(projectId, photoId, caption) {
  const [result] = await pool.query(
    'UPDATE project_photos SET caption = ? WHERE id = ? AND project_id = ?',
    [caption, photoId, projectId],
  );
  if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
  await touch(projectId);
}

export async function deletePhoto(projectId, photoId) {
  const filename = await findPhotoFile(projectId, photoId);
  if (!filename) throw new HttpError(404, 'error.notFound');
  await pool.query('DELETE FROM project_photos WHERE id = ?', [photoId]);
  await touch(projectId);
  return filename;
}

// --- Furniture items (each with its details) ---

export async function listItems(projectId) {
  const [rows] = await pool.query(
    `SELECT id, name, width_cm AS width, height_cm AS height, depth_cm AS depth, quantity,
            color_id AS colorId, notes
     FROM project_items WHERE project_id = ? ORDER BY sort_order, id`,
    [projectId],
  );
  const [details] = await pool.query(
    `SELECT d.id, d.item_id AS itemId, d.name, d.material, d.material_note AS materialNote, d.color_id AS colorId,
            d.notes, d.photo_filename IS NOT NULL AS hasPhoto
     FROM project_item_details d JOIN project_items i ON i.id = d.item_id
     WHERE i.project_id = ? ORDER BY d.sort_order, d.id`,
    [projectId],
  );
  return rows.map((item) => ({
    ...item,
    details: details
      .filter((d) => d.itemId === item.id)
      .map(({ hasPhoto, ...d }) => ({ ...d, photo: hasPhoto ? detailPhotoUrl(projectId, item.id, d.id) : null })),
  }));
}

const itemRow = (d) => [d.name, d.width, d.height, d.depth, d.quantity, d.colorId, d.notes];

export async function addItem(projectId, data) {
  const [[{ next }]] = await pool.query(
    'SELECT COALESCE(MAX(sort_order) + 1, 0) AS next FROM project_items WHERE project_id = ?',
    [projectId],
  );
  await pool.query(
    `INSERT INTO project_items (name, width_cm, height_cm, depth_cm, quantity, color_id, notes, project_id, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [...itemRow(data), projectId, next],
  );
  await touch(projectId);
}

export async function updateItem(projectId, itemId, data) {
  const [result] = await pool.query(
    `UPDATE project_items SET name = ?, width_cm = ?, height_cm = ?, depth_cm = ?, quantity = ?, color_id = ?, notes = ?
     WHERE id = ? AND project_id = ?`,
    [...itemRow(data), itemId, projectId],
  );
  if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
  await touch(projectId);
}

// Returns the detail picture file names so the caller can delete them.
export async function deleteItem(projectId, itemId) {
  const [photos] = await pool.query(
    'SELECT photo_filename AS filename FROM project_item_details WHERE item_id = ? AND photo_filename IS NOT NULL',
    [itemId],
  );
  const [result] = await pool.query('DELETE FROM project_items WHERE id = ? AND project_id = ?', [itemId, projectId]);
  if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
  await touch(projectId);
  return photos.map((p) => p.filename);
}

// --- Item details (material + preferred color + optional reference picture) ---

// Checks the detail belongs to this item of this project; returns its current picture file name (or null).
async function findDetail(projectId, itemId, detailId) {
  const [[row]] = await pool.query(
    `SELECT d.photo_filename AS filename FROM project_item_details d JOIN project_items i ON i.id = d.item_id
     WHERE d.id = ? AND d.item_id = ? AND i.project_id = ?`,
    [detailId, itemId, projectId],
  );
  if (!row) throw new HttpError(404, 'error.notFound');
  return row.filename;
}

export async function ensureItem(projectId, itemId) {
  const [[row]] = await pool.query('SELECT id FROM project_items WHERE id = ? AND project_id = ?', [itemId, projectId]);
  if (!row) throw new HttpError(404, 'error.notFound');
}

const detailRow = (d) => [d.name, d.material, d.materialNote, d.colorId, d.notes];

// Returns the new detail id (so a picture can be uploaded for it right after).
export async function addDetail(projectId, itemId, data) {
  await ensureItem(projectId, itemId);
  const [[{ next }]] = await pool.query(
    'SELECT COALESCE(MAX(sort_order) + 1, 0) AS next FROM project_item_details WHERE item_id = ?',
    [itemId],
  );
  const [result] = await pool.query(
    `INSERT INTO project_item_details (name, material, material_note, color_id, notes, item_id, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [...detailRow(data), itemId, next],
  );
  await touch(projectId);
  return result.insertId;
}

export async function updateDetail(projectId, itemId, detailId, data) {
  await findDetail(projectId, itemId, detailId);
  await pool.query(
    'UPDATE project_item_details SET name = ?, material = ?, material_note = ?, color_id = ?, notes = ? WHERE id = ?',
    [...detailRow(data), detailId],
  );
  await touch(projectId);
}

// Returns the picture file name (if any) for the caller to delete.
export async function deleteDetail(projectId, itemId, detailId) {
  const filename = await findDetail(projectId, itemId, detailId);
  await pool.query('DELETE FROM project_item_details WHERE id = ?', [detailId]);
  await touch(projectId);
  return filename;
}

export const findDetailPhoto = findDetail;

// Sets (or clears, with null) the picture; returns the previous file name for the caller to delete.
export async function setDetailPhoto(projectId, itemId, detailId, filename) {
  const previous = await findDetail(projectId, itemId, detailId);
  await pool.query('UPDATE project_item_details SET photo_filename = ? WHERE id = ?', [filename, detailId]);
  await touch(projectId);
  return previous;
}

// --- Requirements & issues ---

export async function listNotes(projectId) {
  const [rows] = await pool.query(
    `SELECT n.id, n.kind, n.text, n.is_done AS isDone, n.created_at AS createdAt, a.name AS createdByName
     FROM project_notes n LEFT JOIN admins a ON a.id = n.created_by
     WHERE n.project_id = ? ORDER BY n.id`,
    [projectId],
  );
  return rows.map((r) => ({ ...r, isDone: Boolean(r.isDone) }));
}

export async function addNote(projectId, { kind, text }, adminId) {
  await pool.query(
    'INSERT INTO project_notes (project_id, kind, text, created_by) VALUES (?, ?, ?, ?)',
    [projectId, kind, text, adminId],
  );
  await touch(projectId);
}

export async function updateNote(projectId, noteId, { text, isDone }) {
  const [result] = await pool.query(
    'UPDATE project_notes SET text = ?, is_done = ? WHERE id = ? AND project_id = ?',
    [text, isDone, noteId, projectId],
  );
  if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
  await touch(projectId);
}

export async function deleteNote(projectId, noteId) {
  const [result] = await pool.query('DELETE FROM project_notes WHERE id = ? AND project_id = ?', [noteId, projectId]);
  if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
  await touch(projectId);
}

export async function countActiveProjects() {
  const [[{ count }]] = await pool.query(
    "SELECT COUNT(*) AS count FROM projects WHERE status NOT IN ('completed', 'cancelled')",
  );
  return count;
}
