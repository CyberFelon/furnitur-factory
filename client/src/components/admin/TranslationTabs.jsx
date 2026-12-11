import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, DEFAULT_LANGUAGE } from '../../i18n/languages.js';
import Flag from '../Flag.jsx';

// Edits translatable fields for every language, one tab per language.
// value: { en: { name, ... }, ru: {...}, hy: {...} }; fields: [{ name, label, multiline? }].
// The default language is required; a dot marks languages that already have text.
export default function TranslationTabs({ value, onChange, fields }) {
  const { t } = useTranslation();
  const [active, setActive] = useState(DEFAULT_LANGUAGE);

  const setField = (field, text) => onChange({ ...value, [active]: { ...value[active], [field]: text } });
  const hasText = (lang) => fields.some((f) => value[lang]?.[f.name]);

  return (
    <div className="translation-tabs">
      <div className="tabs" role="tablist">
        {LANGUAGES.map((lang) => (
          <button
            key={lang.code}
            type="button"
            role="tab"
            aria-selected={active === lang.code}
            className={active === lang.code ? 'tab active' : 'tab'}
            onClick={() => setActive(lang.code)}
          >
            <Flag code={lang.code} /> {lang.label}
            {lang.code === DEFAULT_LANGUAGE && ' *'}
            {hasText(lang.code) && <span className="dot" aria-label={t('admin.common.filled')} />}
          </button>
        ))}
      </div>
      <div className="translation-fields" role="tabpanel" lang={active}>
        {fields.map((f) => {
          const Input = f.multiline ? 'textarea' : 'input';
          return (
            <label key={f.name}>
              {f.label}
              {f.name === 'name' && active === DEFAULT_LANGUAGE && ' *'}
              <Input
                value={value[active]?.[f.name] ?? ''}
                onChange={(e) => setField(f.name, e.target.value)}
                rows={f.multiline ? 5 : undefined}
                required={f.name === 'name' && active === DEFAULT_LANGUAGE}
              />
            </label>
          );
        })}
        <p className="hint">{t('admin.common.translationHint')}</p>
      </div>
    </div>
  );
}
