import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client.js';

const empty = { rooms: [], types: [] };

// Categories rarely change, so fetch them once per language and share the result across components.
const cache = new Map();

// Call after the admin changes rooms, types or products so the public pages show fresh names and counts.
export function invalidateCategories() {
  cache.clear();
}

export default function useCategories() {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const [categories, setCategories] = useState(() => cache.get(lang) ?? empty);

  useEffect(() => {
    if (cache.has(lang)) {
      setCategories(cache.get(lang));
      return;
    }
    // Until the new language loads, the previous names stay on screen rather than an empty list.
    let ignore = false;
    api.getCategories()
      .then((data) => {
        cache.set(lang, data);
        if (!ignore) setCategories(data);
      })
      .catch(() => {});
    return () => { ignore = true; };
  }, [lang]);

  return categories;
}
