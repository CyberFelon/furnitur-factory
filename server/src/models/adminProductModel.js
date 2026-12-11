import pool from '../db/pool.js';
import { DEFAULT_LOCALE } from '../i18n/index.js';
import { HttpError } from '../utils/HttpError.js';
import { productImageUrl } from '../middleware/upload.js';
import { loadTranslations, saveTranslations } from './translations.js';

// Returns Map(productId -> { USD: 525, AMD: 202000, EUR: 455 }).
async function loadPrices(db, ids) {
  const result = new Map(ids.map((id) => [id, {}]));
  if (!ids.length) return result;
  const [rows] = await db.query('SELECT product_id, currency, amount FROM product_prices WHERE product_id IN (?)', [ids]);
  for (const r of rows) result.get(r.product_id)[r.currency] = r.amount;
  return result;
}

export const PRODUCT_TEXT_COLUMNS = ['name', 'material', 'description'];

// Admin list: every product, published or not, with its name in the admin's language.
export async function listProducts(locale) {
  const [rows] = await pool.query(
    `SELECT p.id, p.slug, p.is_published AS isPublished, p.updated_at AS updatedAt,
            COALESCE(pt.name, pd.name) AS name,
            COALESCE(tt.name, td.name) AS typeName,
            (SELECT filename FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image
     FROM products p
     JOIN furniture_types t ON t.id = p.type_id
     LEFT JOIN product_translations pt ON pt.product_id = p.id AND pt.locale = ?
     LEFT JOIN product_translations pd ON pd.product_id = p.id AND pd.locale = ?
     LEFT JOIN furniture_type_translations tt ON tt.type_id = t.id AND tt.locale = ?
     LEFT JOIN furniture_type_translations td ON td.type_id = t.id AND td.locale = ?
     ORDER BY p.id DESC`,
    [locale, DEFAULT_LOCALE, locale, DEFAULT_LOCALE],
  );
  const prices = await loadPrices(pool, rows.map((r) => r.id));
  return rows.map((r) => ({
    ...r,
    isPublished: Boolean(r.isPublished),
    image: r.image ? productImageUrl(r.image) : null,
    prices: prices.get(r.id),
  }));
}

// Full editable product: { id, slug, typeId, roomIds, prices: { USD, AMD, EUR }, isPublished, translations, images: [{ id, url }] }.
export async function findProductById(id) {
  const [[product]] = await pool.query(
    'SELECT id, slug, type_id AS typeId, is_published AS isPublished FROM products WHERE id = ?',
    [id],
  );
  if (!product) return null;

  const [roomRows] = await pool.query('SELECT room_id FROM product_rooms WHERE product_id = ?', [id]);
  const translations = await loadTranslations(pool, 'product_translations', 'product_id', [product.id], PRODUCT_TEXT_COLUMNS);
  return {
    ...product,
    isPublished: Boolean(product.isPublished),
    roomIds: roomRows.map((r) => r.room_id),
    translations: translations.get(product.id),
    prices: (await loadPrices(pool, [product.id])).get(product.id),
    images: await listImages(id),
  };
}

async function writeProduct(conn, id, { slug, typeId, roomIds, prices, isPublished, translations }) {
  let productId = id;
  if (productId) {
    const [result] = await conn.query(
      'UPDATE products SET slug = ?, type_id = ?, is_published = ? WHERE id = ?',
      [slug, typeId, isPublished, productId],
    );
    if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
  } else {
    const [result] = await conn.query(
      'INSERT INTO products (slug, type_id, is_published) VALUES (?, ?, ?)',
      [slug, typeId, isPublished],
    );
    productId = result.insertId;
  }

  await saveTranslations(conn, 'product_translations', 'product_id', productId, translations, PRODUCT_TEXT_COLUMNS);
  await savePrices(conn, productId, prices);
  await conn.query('DELETE FROM product_rooms WHERE product_id = ?', [productId]);
  if (roomIds.length) {
    await conn.query('INSERT INTO product_rooms (product_id, room_id) VALUES ?', [roomIds.map((r) => [productId, r])]);
  }
  return productId;
}

export async function savePrices(db, productId, prices) {
  for (const [currency, amount] of Object.entries(prices)) {
    await db.query(
      `INSERT INTO product_prices (product_id, currency, amount) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE amount = VALUES(amount)`,
      [productId, currency, amount],
    );
  }
}

async function inTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export const createProduct = (data) => inTransaction((conn) => writeProduct(conn, null, data));
export const updateProduct = (id, data) => inTransaction((conn) => writeProduct(conn, id, data));

// Returns the image file names so the caller can delete the files after the rows are gone.
export async function deleteProduct(id) {
  const [images] = await pool.query('SELECT filename FROM product_images WHERE product_id = ?', [id]);
  const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
  if (!result.affectedRows) throw new HttpError(404, 'error.notFound');
  return images.map((i) => i.filename);
}

export async function existingIds(table, ids) {
  if (!ids.length) return [];
  const [rows] = await pool.query(`SELECT id FROM ${table} WHERE id IN (?)`, [ids]);
  return rows.map((r) => r.id);
}

// --- Images ---

export async function listImages(productId) {
  const [rows] = await pool.query(
    'SELECT id, filename FROM product_images WHERE product_id = ? ORDER BY sort_order, id',
    [productId],
  );
  return rows.map((r) => ({ id: r.id, url: productImageUrl(r.filename) }));
}

export async function addImages(productId, filenames) {
  const [[{ next }]] = await pool.query(
    'SELECT COALESCE(MAX(sort_order) + 1, 0) AS next FROM product_images WHERE product_id = ?',
    [productId],
  );
  await pool.query(
    'INSERT INTO product_images (product_id, filename, sort_order) VALUES ?',
    [filenames.map((f, i) => [productId, f, next + i])],
  );
}

export async function deleteImage(productId, imageId) {
  const [[image]] = await pool.query(
    'SELECT filename FROM product_images WHERE id = ? AND product_id = ?',
    [imageId, productId],
  );
  if (!image) throw new HttpError(404, 'error.notFound');
  await pool.query('DELETE FROM product_images WHERE id = ?', [imageId]);
  return image.filename;
}

// `imageIds` is the full desired order; the first one becomes the main picture.
export async function reorderImages(productId, imageIds) {
  await inTransaction(async (conn) => {
    for (const [i, imageId] of imageIds.entries()) {
      await conn.query('UPDATE product_images SET sort_order = ? WHERE id = ? AND product_id = ?', [i, imageId, productId]);
    }
  });
}

export async function productExists(id) {
  const [[row]] = await pool.query('SELECT id FROM products WHERE id = ?', [id]);
  return Boolean(row);
}

export async function getStats() {
  const [[stats]] = await pool.query(`
    SELECT (SELECT COUNT(*) FROM products) AS products,
           (SELECT COUNT(*) FROM products WHERE is_published) AS published,
           (SELECT COUNT(*) FROM rooms) AS rooms,
           (SELECT COUNT(*) FROM furniture_types) AS types,
           (SELECT COUNT(*) FROM inquiries) AS inquiries`);
  return stats;
}
