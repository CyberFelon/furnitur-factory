import pool from '../db/pool.js';
import { HttpError } from '../utils/HttpError.js';
import { loadTranslations, saveTranslations } from './translations.js';

// Rooms and furniture types have the same shape (slug, icon, sort order, translated name),
// so one model serves both. Admin shape: { id, slug, icon, sortOrder, productCount, translations }.
const KINDS = {
  rooms: {
    table: 'rooms',
    translationTable: 'room_translations',
    fk: 'room_id',
    countSql: 'SELECT COUNT(*) FROM product_rooms WHERE room_id = c.id',
  },
  types: {
    table: 'furniture_types',
    translationTable: 'furniture_type_translations',
    fk: 'type_id',
    countSql: 'SELECT COUNT(*) FROM products WHERE type_id = c.id',
  },
};

const COLUMNS = ['name'];

export function categoryModel(kind) {
  const k = KINDS[kind];

  async function list() {
    const [rows] = await pool.query(
      `SELECT c.id, c.slug, c.icon, c.sort_order AS sortOrder, (${k.countSql}) AS productCount
       FROM ${k.table} c ORDER BY c.sort_order, c.id`,
    );
    const translations = await loadTranslations(pool, k.translationTable, k.fk, rows.map((r) => r.id), COLUMNS);
    return rows.map((r) => ({ ...r, translations: translations.get(r.id) }));
  }

  async function findById(id) {
    return (await list()).find((c) => c.id === Number(id)) ?? null;
  }

  async function create({ slug, icon, sortOrder, translations }) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [result] = await conn.query(
        `INSERT INTO ${k.table} (slug, icon, sort_order) VALUES (?, ?, ?)`,
        [slug, icon, sortOrder],
      );
      await saveTranslations(conn, k.translationTable, k.fk, result.insertId, translations, COLUMNS);
      await conn.commit();
      return result.insertId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async function update(id, { slug, icon, sortOrder, translations }) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [result] = await conn.query(
        `UPDATE ${k.table} SET slug = ?, icon = ?, sort_order = ? WHERE id = ?`,
        [slug, icon, sortOrder, id],
      );
      if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
      await saveTranslations(conn, k.translationTable, k.fk, id, translations, COLUMNS);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async function remove(id) {
    if (kind === 'types') {
      // Every product needs a type, so a type still in use can't be deleted.
      const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM products WHERE type_id = ?', [id]);
      if (count > 0) throw new HttpError(409, 'conflict.typeInUse', { count });
    }
    // Deleting a room just removes it from the products that had it (ON DELETE CASCADE).
    const [result] = await pool.query(`DELETE FROM ${k.table} WHERE id = ?`, [id]);
    if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
  }

  return { list, findById, create, update, remove };
}
