import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from '../i18n/index.js';
import { normalizeTranslations } from '../models/translations.js';
import { HttpError } from './HttpError.js';

// Shared request validation for the admin API.

// English name is always required; any other language that has some text must also have a name.
export function validateTranslations(input, columns) {
  const translations = normalizeTranslations(input, columns);
  if (!translations[DEFAULT_LOCALE].name) throw new HttpError(400, 'validation.nameEn');
  for (const locale of SUPPORTED_LOCALES) {
    const hasAny = columns.some((c) => translations[locale][c]);
    if (hasAny && !translations[locale].name) {
      throw new HttpError(400, 'validation.nameMissing', { locale: locale.toUpperCase() });
    }
  }
  return translations;
}

export const toId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, 'error.notFound');
  return id;
};

// Optional trimmed text: '' -> null; longer than max -> 400 with the given message key.
export function optionalText(value, max, key = 'validation.tooLong') {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text.length > max) throw new HttpError(400, key, { max });
  return text || null;
}

export function requiredText(value, max, key) {
  const text = optionalText(value, max);
  if (!text) throw new HttpError(400, key);
  return text;
}
