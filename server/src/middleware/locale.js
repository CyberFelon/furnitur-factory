import { resolveLocale } from '../i18n/index.js';

// Sets req.locale for controllers/models; responses vary by language, so tell caches.
export function locale(req, res, next) {
  req.locale = resolveLocale(req);
  res.set('Content-Language', req.locale);
  res.vary('Accept-Language');
  next();
}
