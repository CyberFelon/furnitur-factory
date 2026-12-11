import pool from '../db/pool.js';
import { HttpError } from '../utils/HttpError.js';
import { loadTranslations, saveTranslations } from './translations.js';

// Color / finish catalog. Admin shape:
// { id, code, hex, family, sortOrder, isActive, usageCount, translations: { en: { name }, ru, hy } }
const COLUMNS = ['name'];

export async function listColors() {
  const [rows] = await pool.query(
    `SELECT c.id, c.code, c.hex, c.family, c.sort_order AS sortOrder, c.is_active AS isActive,
            (SELECT COUNT(*) FROM project_items i WHERE i.color_id = c.id)
              + (SELECT COUNT(*) FROM project_item_details d WHERE d.color_id = c.id) AS usageCount
     FROM colors c ORDER BY c.sort_order, c.id`,
  );
  const translations = await loadTranslations(pool, 'color_translations', 'color_id', rows.map((r) => r.id), COLUMNS);
  return rows.map((r) => ({ ...r, isActive: Boolean(r.isActive), translations: translations.get(r.id) }));
}

export async function findColor(id) {
  return (await listColors()).find((c) => c.id === Number(id)) ?? null;
}

export async function colorExists(id) {
  const [[row]] = await pool.query('SELECT id FROM colors WHERE id = ?', [id]);
  return Boolean(row);
}

async function write(id, { code, hex, family, sortOrder, isActive, translations }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let colorId = id;
    if (colorId) {
      const [result] = await conn.query(
        'UPDATE colors SET code = ?, hex = ?, family = ?, sort_order = ?, is_active = ? WHERE id = ?',
        [code, hex, family, sortOrder, isActive, colorId],
      );
      if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
    } else {
      const [result] = await conn.query(
        'INSERT INTO colors (code, hex, family, sort_order, is_active) VALUES (?, ?, ?, ?, ?)',
        [code, hex, family, sortOrder, isActive],
      );
      colorId = result.insertId;
    }
    await saveTranslations(conn, 'color_translations', 'color_id', colorId, translations, COLUMNS);
    await conn.commit();
    return colorId;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export const createColor = (data) => write(null, data);
export const updateColor = (id, data) => write(id, data);

// A color used in a project can't be deleted (the project would lose it) — hide it instead.
export async function deleteColor(id) {
  const [[{ count }]] = await pool.query(
    `SELECT (SELECT COUNT(*) FROM project_items WHERE color_id = ?)
          + (SELECT COUNT(*) FROM project_item_details WHERE color_id = ?) AS count`,
    [id, id],
  );
  if (count > 0) throw new HttpError(409, 'conflict.colorInUse', { count });
  const [result] = await pool.query('DELETE FROM colors WHERE id = ?', [id]);
  if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
}
