import { findProducts, findProductBySlug } from '../models/productModel.js';
import { t } from '../i18n/index.js';

export async function listProducts(req, res) {
  const { room, type } = req.query;
  res.json(await findProducts({ room, type }, req.locale, req.currency));
}

export async function getProduct(req, res) {
  const product = await findProductBySlug(req.params.slug, req.locale, req.currency);
  if (!product) return res.status(404).json({ error: t(req.locale, 'product.notFound') });
  res.json(product);
}
