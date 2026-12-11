import { useTranslation } from 'react-i18next';
import Icon from '../Icon.jsx';

const FEATURES = [
  { key: 'design', icon: 'compass' },
  { key: 'materials', icon: 'layers' },
  { key: 'craft', icon: 'craft' },
  { key: 'measure', icon: 'measure' },
];

export default function FeatureStrip() {
  const { t } = useTranslation();

  return (
    <section id="features" className="feature-strip">
      <div className="container feature-grid">
        {FEATURES.map(({ key, icon }) => (
          <div key={key} className="feature">
            <Icon name={icon} className="feature-icon" />
            <h3>{t(`home.features.${key}.title`)}</h3>
            <p>{t(`home.features.${key}.text`)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
