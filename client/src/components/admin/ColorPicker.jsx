import { useTranslation } from 'react-i18next';
import { COLOR_FAMILIES } from './projectConfig.js';
import { pickName } from './adminUtils.js';

export function ColorSwatch({ color, size = 'md' }) {
  return <span className={`swatch swatch-${size}`} style={{ background: color.hex }} aria-hidden="true" />;
}

// Grid of swatches grouped by family. value = color id or null. Hidden (inactive) colors are left out,
// except the currently selected one so an older project keeps showing its color.
export default function ColorPicker({ colors, value, onChange }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const visible = colors.filter((c) => c.isActive || c.id === value);
  const selected = colors.find((c) => c.id === value);

  return (
    <div className="color-picker">
      <div className="color-picker-selected">
        {selected
          ? <><ColorSwatch color={selected} /> <strong>{selected.code}</strong> {pickName(selected.translations, lang)}</>
          : <span className="muted">{t('admin.colors.none')}</span>}
        {selected && (
          <button type="button" className="link-button" onClick={() => onChange(null)}>{t('admin.colors.clear')}</button>
        )}
      </div>
      {COLOR_FAMILIES.map((family) => {
        const group = visible.filter((c) => c.family === family);
        if (!group.length) return null;
        return (
          <div key={family} className="color-group">
            <span className="color-group-label">{t(`admin.colors.family.${family}`)}</span>
            <div className="color-options" role="radiogroup" aria-label={t(`admin.colors.family.${family}`)}>
              {group.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={c.id === value}
                  className={c.id === value ? 'color-option selected' : 'color-option'}
                  style={{ background: c.hex }}
                  title={`${c.code} · ${pickName(c.translations, lang)}`}
                  aria-label={`${c.code} ${pickName(c.translations, lang)}`}
                  onClick={() => onChange(c.id)}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
