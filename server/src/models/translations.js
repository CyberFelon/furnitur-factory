import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from '../i18n/index.js';

// Helpers for *_translations tables (entity_id, locale, ...text columns).
// In the admin API translations travel as { en: { name, ... }, ru: { ... }, hy: { ... } }.

// Returns Map(entityId -> { en: {...}, ru: {...}, hy: {...} }) with every locale present (empty strings if missing).
export async function loadTranslations(db, table, fkColumn, ids, columns) {
  const result = new Map(ids.map((id) => [id, emptyTranslations(columns)]));
  if (!ids.length) return result;
  const [rows] = await db.query(
    `SELECT ${fkColumn} AS id, locale, ${columns.join(', ')} FROM ${table} WHERE ${fkColumn} IN (?)`,
    [ids],
  );
  for (const row of rows) {
    const entry = result.get(row.id);
    if (!entry || !entry[row.locale]) continue;
    for (const c of columns) entry[row.locale][c] = row[c] ?? '';
  }
  return result;
}

export function emptyTranslations(columns) {
  return Object.fromEntries(SUPPORTED_LOCALES.map((l) => [l, Object.fromEntries(columns.map((c) => [c, '']))]));
}

// Keeps only supported locales and trims every value; missing fields become ''.
export function normalizeTranslations(input, columns) {
  const out = emptyTranslations(columns);
  for (const locale of SUPPORTED_LOCALES) {
    for (const c of columns) {
      const value = input?.[locale]?.[c];
      out[locale][c] = typeof value === 'string' ? value.trim() : '';
    }
  }
  return out;
}

// Writes one row per locale. A non-default locale whose fields are all empty is deleted,
// so the public site falls back to English instead of showing blanks.
export async function saveTranslations(db, table, fkColumn, id, translations, columns) {
  for (const locale of SUPPORTED_LOCALES) {
    const values = columns.map((c) => translations[locale][c] || null);
    const isEmpty = values.every((v) => v === null);
    if (isEmpty && locale !== DEFAULT_LOCALE) {
      await db.query(`DELETE FROM ${table} WHERE ${fkColumn} = ? AND locale = ?`, [id, locale]);
      continue;
    }
    await db.query(
      `INSERT INTO ${table} (${fkColumn}, locale, ${columns.join(', ')}) VALUES (?, ?, ${columns.map(() => '?').join(', ')})
       ON DUPLICATE KEY UPDATE ${columns.map((c) => `${c} = VALUES(${c})`).join(', ')}`,
      [id, locale, ...values],
    );
  }
}
