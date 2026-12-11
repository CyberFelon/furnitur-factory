import pool from '../db/pool.js';
import { DEFAULT_LOCALE } from '../i18n/index.js';
import { productImageUrl } from '../middleware/upload.js';
import { BASE_CURRENCY } from '../currency.js';

// Public catalog: only published products.
// Returns products in the API shape: { id, slug, name, type, rooms: [slug], price, currency, material, description, image }.
// Text comes from the requested locale, falling back to the default locale when a translation is missing.
// `price` is the admin-set price in the requested currency (never converted); USD if that price is missing.
const SELECT_PRODUCTS = `
  SELECT p.id, p.slug,
         COALESCE(pt.name, pd.name) AS name,
         t.slug AS type,
         COALESCE(pp.amount, pb.amount) AS price,
         IF(pp.amount IS NULL, pb.currency, pp.currency) AS currency,
         COALESCE(pt.material, pd.material) AS material,
         COALESCE(pt.description, pd.description) AS description,
         GROUP_CONCAT(r.slug ORDER BY r.sort_order) AS rooms,
         (SELECT filename FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image
  FROM products p
  JOIN furniture_types t ON t.id = p.type_id
  LEFT JOIN product_translations pt ON pt.product_id = p.id AND pt.locale = ?
  LEFT JOIN product_translations pd ON pd.product_id = p.id AND pd.locale = ?
  LEFT JOIN product_prices pp ON pp.product_id = p.id AND pp.currency = ?
  LEFT JOIN product_prices pb ON pb.product_id = p.id AND pb.currency = ?
  LEFT JOIN product_rooms pr ON pr.product_id = p.id
  LEFT JOIN rooms r ON r.id = pr.room_id`;

const toProduct = (row) => ({
  ...row,
  rooms: row.rooms ? row.rooms.split(',') : [],
  image: row.image ? productImageUrl(row.image) : null,
});

export async function findProducts({ room, type } = {}, locale = DEFAULT_LOCALE, currency = BASE_CURRENCY) {
  const where = ['p.is_published'];
  const params = [locale, DEFAULT_LOCALE, currency, BASE_CURRENCY];
  if (room) {
    // EXISTS keeps all of a product's rooms in the result, not just the one filtered by.
    where.push(`EXISTS (SELECT 1 FROM product_rooms fpr JOIN rooms fr ON fr.id = fpr.room_id
                        WHERE fpr.product_id = p.id AND fr.slug = ?)`);
    params.push(room);
  }
  if (type) {
    where.push('t.slug = ?');
    params.push(type);
  }

  const [rows] = await pool.query(
    `${SELECT_PRODUCTS}
     WHERE ${where.join(' AND ')}
     GROUP BY p.id
     ORDER BY p.id`,
    params,
  );
  return rows.map(toProduct);
}

// Same shape plus `images: [url]` (all pictures, main one first).
export async function findProductBySlug(slug, locale = DEFAULT_LOCALE, currency = BASE_CURRENCY) {
  const [rows] = await pool.query(
    `${SELECT_PRODUCTS} WHERE p.slug = ? AND p.is_published GROUP BY p.id`,
    [locale, DEFAULT_LOCALE, currency, BASE_CURRENCY, slug],
  );
  if (!rows[0]) return null;
  const [images] = await pool.query(
    'SELECT filename FROM product_images WHERE product_id = ? ORDER BY sort_order, id',
    [rows[0].id],
  );
  return { ...toProduct(rows[0]), images: images.map((i) => productImageUrl(i.filename)) };
}
