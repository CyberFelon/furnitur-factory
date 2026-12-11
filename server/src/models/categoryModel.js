import pool from '../db/pool.js';
import { DEFAULT_LOCALE } from '../i18n/index.js';

// Names come from the requested locale, falling back to the default locale when a translation is missing.
// productCount only counts published products, matching what the public catalog shows.

export async function findRooms(locale = DEFAULT_LOCALE) {
  const [rows] = await pool.query(`
    SELECT r.slug, COALESCE(rt.name, rd.name) AS name, r.icon, COUNT(p.id) AS productCount
    FROM rooms r
    LEFT JOIN room_translations rt ON rt.room_id = r.id AND rt.locale = ?
    LEFT JOIN room_translations rd ON rd.room_id = r.id AND rd.locale = ?
    LEFT JOIN product_rooms pr ON pr.room_id = r.id
    LEFT JOIN products p ON p.id = pr.product_id AND p.is_published
    GROUP BY r.id
    ORDER BY r.sort_order, r.id`, [locale, DEFAULT_LOCALE]);
  return rows;
}

export async function findFurnitureTypes(locale = DEFAULT_LOCALE) {
  const [rows] = await pool.query(`
    SELECT t.slug, COALESCE(tt.name, td.name) AS name, t.icon, COUNT(p.id) AS productCount
    FROM furniture_types t
    LEFT JOIN furniture_type_translations tt ON tt.type_id = t.id AND tt.locale = ?
    LEFT JOIN furniture_type_translations td ON td.type_id = t.id AND td.locale = ?
    LEFT JOIN products p ON p.type_id = t.id AND p.is_published
    GROUP BY t.id
    ORDER BY t.sort_order, t.id`, [locale, DEFAULT_LOCALE]);
  return rows;
}
