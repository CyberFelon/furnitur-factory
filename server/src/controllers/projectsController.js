import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { HttpError } from '../utils/HttpError.js';
import { validateTranslations, toId, optionalText, requiredText } from '../utils/validation.js';
import { PROJECT_PHOTOS_DIR } from '../middleware/upload.js';
import { PROJECT_STATUSES, NOTE_KINDS, COLOR_FAMILIES, MATERIALS } from '../projects.js';
import * as projects from '../models/projectModel.js';
import * as colors from '../models/colorModel.js';

async function removePhotoFiles(filenames) {
  await Promise.all(filenames.map((f) => unlink(path.join(PROJECT_PHOTOS_DIR, path.basename(f))).catch(() => {})));
}

// --- Projects ---

function parseProject(body) {
  const status = body?.status ?? 'new';
  if (!PROJECT_STATUSES.includes(status)) throw new HttpError(400, 'validation.status');
  const clientEmail = optionalText(body?.clientEmail, 200);
  if (clientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) throw new HttpError(400, 'validation.email');
  return {
    title: requiredText(body?.title, 200, 'validation.projectTitle'),
    status,
    clientName: requiredText(body?.clientName, 200, 'validation.clientName'),
    clientPhone: optionalText(body?.clientPhone, 50),
    clientEmail,
    clientAddress: optionalText(body?.clientAddress, 300),
    clientNotes: optionalText(body?.clientNotes, 5000),
  };
}

export async function listProjects(req, res) {
  res.json(await projects.listProjects());
}

export async function getProject(req, res) {
  const project = await projects.findProject(toId(req.params.id));
  if (!project) throw new HttpError(404, 'error.notFound');
  res.json(project);
}

export async function createProject(req, res) {
  const id = await projects.createProject(parseProject(req.body), req.admin.id);
  res.status(201).json(await projects.findProject(id));
}

export async function updateProject(req, res) {
  const id = toId(req.params.id);
  await projects.updateProject(id, parseProject(req.body));
  res.json(await projects.findProject(id));
}

export async function deleteProject(req, res) {
  await removePhotoFiles(await projects.deleteProject(toId(req.params.id)));
  res.status(204).end();
}

// --- Photos (private: only admins can see them) ---

export async function uploadPhotos(req, res) {
  const id = toId(req.params.id);
  const filenames = (req.files ?? []).map((f) => f.filename);
  try {
    await projects.ensureProject(id);
  } catch (err) {
    await removePhotoFiles(filenames);
    throw err;
  }
  if (filenames.length) await projects.addPhotos(id, filenames);
  res.status(201).json(await projects.listPhotos(id));
}

export async function sendPhotoFile(req, res) {
  const filename = await projects.findPhotoFile(toId(req.params.id), toId(req.params.photoId));
  if (!filename) throw new HttpError(404, 'error.notFound');
  res.set({ 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
  res.sendFile(path.join(PROJECT_PHOTOS_DIR, path.basename(filename)));
}

export async function updatePhoto(req, res) {
  const id = toId(req.params.id);
  await projects.updatePhotoCaption(id, toId(req.params.photoId), optionalText(req.body?.caption, 300));
  res.json(await projects.listPhotos(id));
}

export async function deletePhoto(req, res) {
  const id = toId(req.params.id);
  await removePhotoFiles([await projects.deletePhoto(id, toId(req.params.photoId))]);
  res.json(await projects.listPhotos(id));
}

// --- Furniture items (dimensions in cm) ---

function parseDimension(value) {
  if (value === '' || value == null) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > 100000) throw new HttpError(400, 'validation.dimension');
  return Math.round(n * 10) / 10;
}

async function parseItem(body) {
  const quantity = body?.quantity === '' || body?.quantity == null ? 1 : Number(body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) throw new HttpError(400, 'validation.quantity');
  const colorId = body?.colorId === '' || body?.colorId == null ? null : Number(body.colorId);
  if (colorId !== null && !(await colors.colorExists(colorId))) throw new HttpError(400, 'validation.color');
  return {
    name: requiredText(body?.name, 200, 'validation.itemName'),
    width: parseDimension(body?.width),
    height: parseDimension(body?.height),
    depth: parseDimension(body?.depth),
    quantity,
    colorId,
    notes: optionalText(body?.notes, 5000),
  };
}

export async function addItem(req, res) {
  const id = toId(req.params.id);
  await projects.ensureProject(id);
  await projects.addItem(id, await parseItem(req.body));
  res.status(201).json(await projects.listItems(id));
}

export async function updateItem(req, res) {
  const id = toId(req.params.id);
  await projects.updateItem(id, toId(req.params.itemId), await parseItem(req.body));
  res.json(await projects.listItems(id));
}

export async function deleteItem(req, res) {
  const id = toId(req.params.id);
  await removePhotoFiles(await projects.deleteItem(id, toId(req.params.itemId)));
  res.json(await projects.listItems(id));
}

// --- Item details: preferred material + color for a part of the furniture, optional picture ---

async function parseDetail(body) {
  const material = body?.material || null;
  if (material !== null && !MATERIALS.includes(material)) throw new HttpError(400, 'validation.material');
  const colorId = body?.colorId === '' || body?.colorId == null ? null : Number(body.colorId);
  if (colorId !== null && !(await colors.colorExists(colorId))) throw new HttpError(400, 'validation.color');
  return {
    name: requiredText(body?.name, 200, 'validation.detailName'),
    material,
    materialNote: optionalText(body?.materialNote, 200),
    colorId,
    notes: optionalText(body?.notes, 5000),
  };
}

const detailParams = (req) => [toId(req.params.id), toId(req.params.itemId), toId(req.params.detailId)];

// Responds with the project's items (details included) plus `detailId` of the new detail.
export async function addDetail(req, res) {
  const id = toId(req.params.id);
  const detailId = await projects.addDetail(id, toId(req.params.itemId), await parseDetail(req.body));
  res.status(201).json({ detailId, items: await projects.listItems(id) });
}

export async function updateDetail(req, res) {
  const [id, itemId, detailId] = detailParams(req);
  await projects.updateDetail(id, itemId, detailId, await parseDetail(req.body));
  res.json(await projects.listItems(id));
}

export async function deleteDetail(req, res) {
  const [id, itemId, detailId] = detailParams(req);
  const filename = await projects.deleteDetail(id, itemId, detailId);
  if (filename) await removePhotoFiles([filename]);
  res.json(await projects.listItems(id));
}

export async function uploadDetailPhoto(req, res) {
  const uploaded = req.files?.[0]?.filename;
  if (!uploaded) throw new HttpError(400, 'upload.invalidType');
  let id;
  let previous;
  try {
    const [projectId, itemId, detailId] = detailParams(req);
    id = projectId;
    previous = await projects.setDetailPhoto(projectId, itemId, detailId, uploaded);
  } catch (err) {
    await removePhotoFiles([uploaded]); // don't leave orphaned files behind
    throw err;
  }
  if (previous) await removePhotoFiles([previous]);
  res.json(await projects.listItems(id));
}

export async function deleteDetailPhoto(req, res) {
  const [id, itemId, detailId] = detailParams(req);
  const previous = await projects.setDetailPhoto(id, itemId, detailId, null);
  if (previous) await removePhotoFiles([previous]);
  res.json(await projects.listItems(id));
}

export async function sendDetailPhoto(req, res) {
  const filename = await projects.findDetailPhoto(...detailParams(req));
  if (!filename) throw new HttpError(404, 'error.notFound');
  res.set({ 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
  res.sendFile(path.join(PROJECT_PHOTOS_DIR, path.basename(filename)));
}

// --- Requirements & issues ---

export async function addNote(req, res) {
  const id = toId(req.params.id);
  if (!NOTE_KINDS.includes(req.body?.kind)) throw new HttpError(400, 'validation.noteKind');
  await projects.ensureProject(id);
  await projects.addNote(id, { kind: req.body.kind, text: requiredText(req.body?.text, 2000, 'validation.noteText') }, req.admin.id);
  res.status(201).json(await projects.listNotes(id));
}

export async function updateNote(req, res) {
  const id = toId(req.params.id);
  await projects.updateNote(id, toId(req.params.noteId), {
    text: requiredText(req.body?.text, 2000, 'validation.noteText'),
    isDone: req.body?.isDone === true,
  });
  res.json(await projects.listNotes(id));
}

export async function deleteNote(req, res) {
  const id = toId(req.params.id);
  await projects.deleteNote(id, toId(req.params.noteId));
  res.json(await projects.listNotes(id));
}

// --- Color catalog ---

function parseColor(body) {
  const code = String(body?.code ?? '').trim();
  if (!/^[A-Za-z0-9._-]{1,32}$/.test(code)) throw new HttpError(400, 'validation.colorCode');
  const hex = String(body?.hex ?? '').trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) throw new HttpError(400, 'validation.hex');
  if (!COLOR_FAMILIES.includes(body?.family)) throw new HttpError(400, 'validation.colorFamily');
  return {
    code,
    hex: hex.toUpperCase(),
    family: body.family,
    sortOrder: Number.isFinite(Number(body?.sortOrder)) ? Math.trunc(Number(body.sortOrder)) : 0,
    isActive: body?.isActive !== false,
    translations: validateTranslations(body?.translations, ['name']),
  };
}

export async function listColors(req, res) {
  res.json(await colors.listColors());
}

export async function createColor(req, res) {
  const id = await colors.createColor(parseColor(req.body));
  res.status(201).json(await colors.findColor(id));
}

export async function updateColor(req, res) {
  const id = toId(req.params.id);
  await colors.updateColor(id, parseColor(req.body));
  res.json(await colors.findColor(id));
}

export async function deleteColor(req, res) {
  await colors.deleteColor(toId(req.params.id));
  res.status(204).end();
}
