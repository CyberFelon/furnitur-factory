import { useTranslation } from 'react-i18next';
import CategoriesSection from '../components/CategoriesSection.jsx';

export default function CategoriesPage() {
  const { t } = useTranslation();

  return (
    <>
      <h1>{t('categories.title')}</h1>
      <p className="muted">{t('categories.intro')}</p>
      <CategoriesSection layout="full" />
    </>
  );
}
