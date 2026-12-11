import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../i18n/languages.js';
import Flag from './Flag.jsx';

export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation();

  return (
    <div className="lang-switcher" role="group" aria-label={t('language.label')}>
      {LANGUAGES.map((lang) => (
        <button
          key={lang.code}
          type="button"
          lang={lang.code}
          title={lang.label}
          aria-label={lang.label}
          aria-pressed={i18n.resolvedLanguage === lang.code}
          className={i18n.resolvedLanguage === lang.code ? 'lang-button active' : 'lang-button'}
          onClick={() => i18n.changeLanguage(lang.code)}
        >
          <Flag code={lang.code} />
        </button>
      ))}
    </div>
  );
}
