import { findRooms, findFurnitureTypes } from '../models/categoryModel.js';

export async function listCategories(req, res) {
  const [rooms, types] = await Promise.all([findRooms(req.locale), findFurnitureTypes(req.locale)]);
  res.json({ rooms, types });
}

export async function listRooms(req, res) {
  res.json(await findRooms(req.locale));
}

export async function listTypes(req, res) {
  res.json(await findFurnitureTypes(req.locale));
}
