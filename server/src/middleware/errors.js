import multer from 'multer';
import { t } from '../i18n/index.js';
import { MAX_IMAGE_MB } from './upload.js';
import { HttpError } from '../utils/HttpError.js';

export function notFound(req, res) {
  res.status(404).json({ error: t(req.locale, 'error.routeNotFound', { method: req.method, url: req.originalUrl }) });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: t(req.locale, err.key, err.params) });
  }
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: t(req.locale, 'upload.tooLarge', { mb: req.maxUploadMb ?? MAX_IMAGE_MB }) });
  }
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: t(req.locale, 'upload.tooMany') });
  }
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: t(req.locale, 'conflict.duplicate') });
  }

  console.error(err);
  const status = err.status || 500;
  // Don't leak internals (e.g. SQL errors) to clients for unexpected failures.
  res.status(status).json({ error: status < 500 && err.message ? err.message : t(req.locale, 'error.internal') });
}
