// Inserts the sample catalog from seed-data.js. Upserts by slug (and locale for translations),
// so it is safe to re-run: existing rows are updated, new ones added, and nothing is deleted.
import { copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from './pool.js';
import { rooms, furnitureTypes, products, colors } from './seed-data.js';
import { PRODUCT_IMAGES_DIR } from '../middleware/upload.js';
import { SUPPORTED_CURRENCIES, suggestPrice } from '../currency.js';
import { getRates } from '../models/exchangeRateModel.js';
import { savePrices } from '../models/adminProductModel.js';

const SEED_IMAGES_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'seed-images');

// Sample pictures are only added to products that have none, so pictures managed in the admin panel are kept.
async function seedImages(conn, productId, files = []) {
  if (!files.length) return;
  const [[{ count }]] = await conn.query('SELECT COUNT(*) AS count FROM product_images WHERE product_id = ?', [productId]);
  if (count > 0) return;
  for (const [i, file] of files.entries()) {
    const filename = `seed-${file}`;
    await copyFile(path.join(SEED_IMAGES_DIR, file), path.join(PRODUCT_IMAGES_DIR, filename));
    await conn.query('INSERT INTO product_images (product_id, filename, sort_order) VALUES (?, ?, ?)', [productId, filename, i]);
  }
}

// `fields` maps column name -> { en, ru, hy }; one translation row is written per locale present.
async function upsertTranslations(conn, table, fkColumn, id, fields) {
  const columns = Object.keys(fields);
  const locales = Object.keys(fields.name);
  for (const locale of locales) {
    const values = columns.map((c) => fields[c]?.[locale] ?? null);
    await conn.query(
      `INSERT INTO ${table} (${fkColumn}, locale, ${columns.join(', ')}) VALUES (?, ?, ${columns.map(() => '?').join(', ')})
       ON DUPLICATE KEY UPDATE ${columns.map((c) => `${c} = VALUES(${c})`).join(', ')}`,
      [id, locale, ...values],
    );
  }
}

async function upsertLookup(conn, table, translationTable, fkColumn, items) {
  const ids = new Map();
  for (const [i, item] of items.entries()) {
    await conn.query(
      `INSERT INTO ${table} (slug, icon, sort_order) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE icon = VALUES(icon), sort_order = VALUES(sort_order)`,
      [item.slug, item.icon, i],
    );
    const [[{ id }]] = await conn.query(`SELECT id FROM ${table} WHERE slug = ?`, [item.slug]);
    await upsertTranslations(conn, translationTable, fkColumn, id, { name: item.name });
    ids.set(item.slug, id);
  }
  return ids;
}

export async function seed() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { rates } = await getRates(conn);
    const roomIds = await upsertLookup(conn, 'rooms', 'room_translations', 'room_id', rooms);
    const typeIds = await upsertLookup(conn, 'furniture_types', 'furniture_type_translations', 'type_id', furnitureTypes);

    for (const p of products) {
      await conn.query(
        `INSERT INTO products (slug, type_id) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE type_id = VALUES(type_id)`,
        [p.slug, typeIds.get(p.type)],
      );
      const [[{ id }]] = await conn.query('SELECT id FROM products WHERE slug = ?', [p.slug]);
      await upsertTranslations(conn, 'product_translations', 'product_id', id, {
        name: p.name,
        material: p.material,
        description: p.description,
      });
      await conn.query('DELETE FROM product_rooms WHERE product_id = ?', [id]);
      for (const room of p.rooms) {
        await conn.query('INSERT INTO product_rooms (product_id, room_id) VALUES (?, ?)', [id, roomIds.get(room)]);
      }
      // `price` in seed data is USD; the other currencies are suggested from the current exchange rates.
      await savePrices(conn, id, Object.fromEntries(SUPPORTED_CURRENCIES.map((c) => [c, suggestPrice(p.price, c, rates)])));
      await seedImages(conn, id, p.images);
    }

    // Colors are upserted by code; admin edits to hex/family/order are overwritten, colors added in the admin panel are kept.
    for (const [i, c] of colors.entries()) {
      await conn.query(
        `INSERT INTO colors (code, hex, family, sort_order) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE hex = VALUES(hex), family = VALUES(family), sort_order = VALUES(sort_order)`,
        [c.code, c.hex, c.family, i],
      );
      const [[{ id }]] = await conn.query('SELECT id FROM colors WHERE code = ?', [c.code]);
      await upsertTranslations(conn, 'color_translations', 'color_id', id, { name: c.name });
    }

    await conn.commit();
    console.log(`Seeded ${rooms.length} rooms, ${furnitureTypes.length} furniture types, ${products.length} products, ${colors.length} colors.`);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seed()
    .catch((err) => {
      console.error('Seeding failed:', err.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
