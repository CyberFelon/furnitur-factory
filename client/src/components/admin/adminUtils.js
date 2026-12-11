import { LANGUAGES, DEFAULT_LANGUAGE } from '../../i18n/languages.js';

// Name in the current language, or the English one if that language has no translation.
export function pickName(translations, lang) {
  return translations?.[lang]?.name || translations?.[DEFAULT_LANGUAGE]?.name || '';
}

export function emptyTranslations(fields) {
  return Object.fromEntries(LANGUAGES.map((l) => [l.code, Object.fromEntries(fields.map((f) => [f, '']))]));
}

// "Oak Dining Table" -> "oak-dining-table". Matches the server's slug rule.
export function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 128);
}
