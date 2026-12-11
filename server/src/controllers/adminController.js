import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { HttpError } from '../utils/HttpError.js';
import { PRODUCT_IMAGES_DIR } from '../middleware/upload.js';
import { validateTranslations, toId } from '../utils/validation.js';
import { categoryModel } from '../models/adminCategoryModel.js';
import * as products from '../models/adminProductModel.js';
import { getRates, saveRates } from '../models/exchangeRateModel.js';
import { countActiveProjects } from '../models/projectModel.js';
import {
  SUPPORTED_CURRENCIES, BASE_CURRENCY, PRICE_TOLERANCE, PRICE_ROUNDING, allowedRange, isWithinTolerance, outOfRangeCurrencies,
} from '../currency.js';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function validateSlug(slug) {
  const value = String(slug ?? '').trim();
  if (!SLUG_RE.test(value) || value.length > 128) throw new HttpError(400, 'validation.slug');
  return value;
}


async function removeFiles(filenames) {
  // A missing file shouldn't fail the request; the database row is what matters.
  await Promise.all(filenames.map((f) => unlink(path.join(PRODUCT_IMAGES_DIR, path.basename(f))).catch(() => {})));
}

export async function stats(req, res) {
  const [catalog, activeProjects] = await Promise.all([products.getStats(), countActiveProjects()]);
  res.json({ ...catalog, activeProjects });
}

// --- Rooms & furniture types (same handlers, `kind` picks the table) ---

function parseCategory(body) {
  return {
    slug: validateSlug(body?.slug),
    icon: String(body?.icon ?? '').trim().slice(0, 16) || null,
    sortOrder: Number.isFinite(Number(body?.sortOrder)) ? Math.trunc(Number(body.sortOrder)) : 0,
    translations: validateTranslations(body?.translations, ['name']),
  };
}

export function categoryHandlers(kind) {
  const model = categoryModel(kind);
  return {
    list: async (req, res) => res.json(await model.list()),
    create: async (req, res) => {
      const id = await model.create(parseCategory(req.body));
      res.status(201).json(await model.findById(id));
    },
    update: async (req, res) => {
      const id = toId(req.params.id);
      await model.update(id, parseCategory(req.body));
      res.json(await model.findById(id));
    },
    remove: async (req, res) => {
      await model.remove(toId(req.params.id));
      res.status(204).end();
    },
  };
}

// --- Products ---

// Every currency needs a price, and each non-base price must be within PRICE_TOLERANCE of the base price
// (converted with the current exchange rates). Prices are shown as entered — never converted.
async function parsePrices(input, locale) {
  const { rates } = await getRates();
  const prices = {};
  for (const currency of SUPPORTED_CURRENCIES) {
    const amount = Number(input?.[currency]);
    if (input?.[currency] === '' || input?.[currency] == null || !Number.isFinite(amount) || amount < 0 || amount > 9_999_999_999) {
      throw new HttpError(400, 'validation.priceRequired', { currency });
    }
    prices[currency] = Math.round(amount * 100) / 100;
  }
  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  for (const currency of SUPPORTED_CURRENCIES) {
    if (!isWithinTolerance(prices[BASE_CURRENCY], prices[currency], currency, rates)) {
      const { min, max } = allowedRange(prices[BASE_CURRENCY], currency, rates);
      throw new HttpError(400, 'validation.priceRange', {
        currency, min: fmt.format(min), max: fmt.format(max), tolerance: PRICE_TOLERANCE, base: BASE_CURRENCY,
      });
    }
  }
  return prices;
}

async function parseProduct(body, locale) {

  const typeId = Number(body?.typeId);
  if (!(await products.existingIds('furniture_types', [typeId])).length) throw new HttpError(400, 'validation.type');

  const roomIds = [...new Set((Array.isArray(body?.roomIds) ? body.roomIds : []).map(Number))];
  if ((await products.existingIds('rooms', roomIds)).length !== roomIds.length) throw new HttpError(400, 'validation.room');

  return {
    slug: validateSlug(body?.slug),
    typeId,
    roomIds,
    prices: await parsePrices(body?.prices, locale),
    isPublished: body?.isPublished !== false,
    translations: validateTranslations(body?.translations, products.PRODUCT_TEXT_COLUMNS),
  };
}

// Each product gets `outOfRange`: currencies whose price no longer fits the tolerance (e.g. after a rate change).
async function listWithRangeCheck(locale) {
  const [list, { rates }] = await Promise.all([products.listProducts(locale), getRates()]);
  return list.map((p) => ({ ...p, outOfRange: outOfRangeCurrencies(p.prices, rates) }));
}

export async function listProducts(req, res) {
  res.json(await listWithRangeCheck(req.locale));
}

export async function getProduct(req, res) {
  const product = await products.findProductById(toId(req.params.id));
  if (!product) throw new HttpError(404, 'error.notFound');
  res.json(product);
}

export async function createProduct(req, res) {
  const id = await products.createProduct(await parseProduct(req.body, req.locale));
  res.status(201).json(await products.findProductById(id));
}

export async function updateProduct(req, res) {
  const id = toId(req.params.id);
  await products.updateProduct(id, await parseProduct(req.body, req.locale));
  res.json(await products.findProductById(id));
}

export async function deleteProduct(req, res) {
  const filenames = await products.deleteProduct(toId(req.params.id));
  await removeFiles(filenames);
  res.status(204).end();
}

// --- Product images ---

export async function uploadImages(req, res) {
  const id = toId(req.params.id);
  const filenames = (req.files ?? []).map((f) => f.filename);
  if (!(await products.productExists(id))) {
    await removeFiles(filenames);
    throw new HttpError(404, 'error.notFound');
  }
  if (filenames.length) await products.addImages(id, filenames);
  res.status(201).json(await products.listImages(id));
}

export async function deleteImage(req, res) {
  const id = toId(req.params.id);
  const filename = await products.deleteImage(id, toId(req.params.imageId));
  await removeFiles([filename]);
  res.json(await products.listImages(id));
}

export async function reorderImages(req, res) {
  const id = toId(req.params.id);
  const imageIds = (Array.isArray(req.body?.imageIds) ? req.body.imageIds : []).map(Number);
  await products.reorderImages(id, imageIds);
  res.json(await products.listImages(id));
}

// --- Exchange rates (used only to check price consistency and suggest prices) ---

async function ratesPayload() {
  const { rates, updatedAt } = await getRates();
  return { base: BASE_CURRENCY, currencies: SUPPORTED_CURRENCIES, rates, updatedAt, tolerance: PRICE_TOLERANCE, rounding: PRICE_ROUNDING };
}

export async function getExchangeRates(req, res) {
  res.json(await ratesPayload());
}

// Saving new rates never changes prices; it returns the products whose prices are now outside the tolerance.
export async function updateExchangeRates(req, res) {
  const rates = {};
  for (const currency of SUPPORTED_CURRENCIES.filter((c) => c !== BASE_CURRENCY)) {
    const rate = Number(req.body?.rates?.[currency]);
    if (!Number.isFinite(rate) || rate <= 0 || rate > 1_000_000) throw new HttpError(400, 'validation.rate', { currency });
    rates[currency] = rate;
  }
  await saveRates(rates);
  const outOfRange = (await listWithRangeCheck(req.locale))
    .filter((p) => p.outOfRange.length)
    .map(({ id, name, outOfRange: currencies }) => ({ id, name, currencies }));
  res.json({ ...(await ratesPayload()), outOfRange });
}
