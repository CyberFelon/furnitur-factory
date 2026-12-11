import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { LANGUAGES, DEFAULT_LANGUAGE } from './languages.js';
import { BRAND } from '../brand.js';
import en from '../locales/en.json';
import ru from '../locales/ru.json';
import hy from '../locales/hy.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en }, ru: { translation: ru }, hy: { translation: hy } },
    supportedLngs: LANGUAGES.map((l) => l.code),
    fallbackLng: DEFAULT_LANGUAGE,
    load: 'languageOnly', // browser "ru-RU" -> "ru"
    // A language the user picked is remembered; otherwise use the browser's language.
    detection: { order: ['localStorage', 'navigator'], lookupLocalStorage: 'lang', caches: ['localStorage'] },
    interpolation: { escapeValue: false }, // React already escapes
  });

function syncDocument(lng) {
  document.documentElement.lang = lng;
  document.title = BRAND.name;
}

syncDocument(i18n.resolvedLanguage);
i18n.on('languageChanged', () => syncDocument(i18n.resolvedLanguage));

export default i18n;
