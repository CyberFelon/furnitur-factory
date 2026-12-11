import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { HttpError } from '../utils/HttpError.js';

const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

// Public files, served at /uploads/products/... (see app.js). Git-ignored.
export const UPLOADS_DIR = path.join(SERVER_DIR, 'uploads');
export const PRODUCT_IMAGES_DIR = path.join(UPLOADS_DIR, 'products');
export const productImageUrl = (filename) => `/uploads/products/${filename}`;

// Private files (photos of customers' homes). Never served statically — only through
// an admin-only route. Git-ignored. Back this folder up together with the database.
export const PRIVATE_DIR = path.join(SERVER_DIR, 'private-uploads');
export const PROJECT_PHOTOS_DIR = path.join(PRIVATE_DIR, 'projects');

export const MAX_IMAGE_MB = 5;
export const MAX_PROJECT_PHOTO_MB = 15; // phone photos are large

// The stored extension comes from this whitelist, never from the uploaded file name.
const IMAGE_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

mkdirSync(PRODUCT_IMAGES_DIR, { recursive: true });
mkdirSync(PROJECT_PHOTOS_DIR, { recursive: true });

function imageUpload(dir, maxMb, maxFiles = 10) {
  const upload = multer({
    storage: multer.diskStorage({
      destination: dir,
      filename: (req, file, cb) => cb(null, `${randomUUID()}${IMAGE_TYPES[file.mimetype]}`),
    }),
    limits: { fileSize: maxMb * 1024 * 1024, files: maxFiles },
    fileFilter: (req, file, cb) => {
      if (IMAGE_TYPES[file.mimetype]) return cb(null, true);
      cb(new HttpError(415, 'upload.invalidType'));
    },
  }).array('images', maxFiles);

  return (req, res, next) => {
    req.maxUploadMb = maxMb; // for the "too large" error message
    upload(req, res, next);
  };
}

export const uploadProductImages = imageUpload(PRODUCT_IMAGES_DIR, MAX_IMAGE_MB);
export const uploadProjectPhotos = imageUpload(PROJECT_PHOTOS_DIR, MAX_PROJECT_PHOTO_MB);
// One reference picture per furniture detail, stored with the (private) project photos.
export const uploadDetailPhoto = imageUpload(PROJECT_PHOTOS_DIR, MAX_PROJECT_PHOTO_MB, 1);
