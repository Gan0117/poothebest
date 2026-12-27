import { useState } from 'react';
import { X } from 'lucide-react';
import { I18N } from '../data/i18n';
import type { AvatarConfig, Gender, Language } from '../types/game';

const HAIR_STYLES: AvatarConfig['hairStyle'][] = ['short', 'bob', 'curly', 'bun'];
const ACCESSORIES: AvatarConfig['accessory'][] = ['none', 'cap', 'glasses', 'tudung'];

const HAIR_COLORS = ['#2B1B12', '#5B3A29', '#8D5524', '#C68B59', '#1E1E24', '#A83232'];
const TOP_COLORS = ['#00B894', '#FF5A36', '#6C5CE7', '#FFB800', '#3B82F6', '#F7F9FC'];
const BOTTOM_COLORS = ['#181C2E', '#3A4F7A', '#4E6B50', '#6E5A4F', '#4A4E69', '#B56B45'];

const HAIR_LABELS: Record<AvatarConfig['hairStyle'], { en: string; zh: string }> = {
  short: { en: 'Short', zh: '清爽短发' },
  bob: { en: 'Bob', zh: '波波头' },
  curly: { en: 'Curly', zh: '蓬松卷发' },
  bun: { en: 'Bun', zh: '丸子头' },
};

interface AvatarModalProps {
  lang: Language;
  gender: Gender;
  avatarConfig: AvatarConfig;
  onPreviewChange: (gender: Gender, config: AvatarConfig) => void;
  onSave: (gender: Gender, config: AvatarConfig) => Promise<void>;
  onCancel: () => void;
}

export function AvatarModal({
  lang,
  gender,
  avatarConfig,
  onPreviewChange,
  onSave,
  onCancel,
}: AvatarModalProps) {
  const t = I18N[lang];
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateConfig = (patch: Partial<AvatarConfig>) => {
    onPreviewChange(gender, { ...avatarConfig, ...patch });
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(gender, avatarConfig);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save look');
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop modal-backdrop--sheet"
      role="dialog"
      aria-modal="true"
      aria-label={t.avatar.title}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onCancel();
      }}
    >
      <div className="modal-card modal-card--sheet stack-sm">
        <div className="modal-sheet-handle" aria-hidden="true">
          <span className="sheet-grab-pill" />
        </div>

        <div className="row-between">
          <h2 style={{ margin: 0, fontSize: '1.12rem' }}>✨ {t.avatar.title}</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onCancel}
            disabled={saving}
            aria-label={t.close}
          >
            <X size={16} />
          </button>
        </div>

        <p className="muted" style={{ margin: 0, fontSize: '0.76rem' }}>
          {lang === 'zh'
            ? '上方 3D 小人会实时预览你的穿搭！'
            : 'Live preview updates the 3D chibi avatar above!'}
        </p>

        <div>
          <span className="field-label">{t.avatar.genderLabel}</span>
          <div className="segmented">
            <button
              type="button"
              className={`segmented__btn ${gender === 'male' ? 'segmented__btn--active' : ''}`}
              onClick={() => onPreviewChange('male', avatarConfig)}
            >
              👦 {t.avatar.male}
            </button>
            <button
              type="button"
              className={`segmented__btn ${gender === 'female' ? 'segmented__btn--active' : ''}`}
              onClick={() => onPreviewChange('female', avatarConfig)}
            >
              👧 {t.avatar.female}
            </button>
          </div>
        </div>

        <div>
          <span className="field-label">{t.avatar.hairStyle}</span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
            {HAIR_STYLES.map((style) => (
              <button
                key={style}
                type="button"
                className={`pop-btn pop-btn--sm ${
                  avatarConfig.hairStyle === style ? 'pop-btn--keladi' : 'pop-btn--surface'
                }`}
                style={{ padding: '4px 6px', fontSize: '0.72rem' }}
                onClick={() => updateConfig({ hairStyle: style })}
              >
                {HAIR_LABELS[style][lang]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="field-label">{t.avatar.accessory}</span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
            {ACCESSORIES.map((acc) => (
              <button
                key={acc}
                type="button"
                className={`pop-btn pop-btn--sm ${
                  avatarConfig.accessory === acc ? 'pop-btn--keladi' : 'pop-btn--surface'
                }`}
                style={{ padding: '4px 6px', fontSize: '0.72rem' }}
                onClick={() => updateConfig({ accessory: acc })}
              >
                {t.avatar.accessories[acc]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="field-label">{t.avatar.hairColor}</span>
          <div className="swatch-row">
            {HAIR_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`swatch ${
                  avatarConfig.hairColor.toLowerCase() === hex.toLowerCase() ? 'swatch--active' : ''
                }`}
                style={{ backgroundColor: hex }}
                aria-label={hex}
                onClick={() => updateConfig({ hairColor: hex })}
              />
            ))}
          </div>
        </div>

        <div>
          <span className="field-label">{t.avatar.topColor}</span>
          <div className="swatch-row">
            {TOP_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`swatch ${
                  avatarConfig.topColor.toLowerCase() === hex.toLowerCase() ? 'swatch--active' : ''
                }`}
                style={{ backgroundColor: hex }}
                aria-label={hex}
                onClick={() => updateConfig({ topColor: hex })}
              />
            ))}
          </div>
        </div>

        <div>
          <span className="field-label">{t.avatar.bottomColor}</span>
          <div className="swatch-row">
            {BOTTOM_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`swatch ${
                  avatarConfig.bottomColor.toLowerCase() === hex.toLowerCase()
                    ? 'swatch--active'
                    : ''
                }`}
                style={{ backgroundColor: hex }}
                aria-label={hex}
                onClick={() => updateConfig({ bottomColor: hex })}
              />
            ))}
          </div>
        </div>

        {error && <div className="inline-alert inline-alert--error">{error}</div>}

        <div className="row-between" style={{ gap: 8, marginTop: 4 }}>
          <button
            type="button"
            className="pop-btn pop-btn--surface"
            style={{ flex: 1 }}
            disabled={saving}
            onClick={onCancel}
          >
            {t.cancel}
          </button>
          <button
            type="button"
            className="pop-btn pop-btn--coral"
            style={{ flex: 1.4 }}
            disabled={saving}
            onClick={handleSave}
          >
            {saving && <span className="spinner" />}
            <span>{t.avatar.saveBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
