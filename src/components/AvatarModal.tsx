import { useState } from 'react';
import { Dices, X } from 'lucide-react';
import { I18N } from '../data/i18n';
import type {
  AvatarAccessory,
  AvatarBottomStyle,
  AvatarConfig,
  AvatarGear,
  AvatarShoeStyle,
  AvatarTopStyle,
  Gender,
  Language,
} from '../types/game';

const HAIR_STYLES: AvatarConfig['hairStyle'][] = ['short', 'bob', 'curly', 'bun'];
const TOP_STYLES: AvatarTopStyle[] = ['tshirt', 'hoodie', 'batik', 'baju_kurung', 'jacket', 'apron'];
const BOTTOM_STYLES: AvatarBottomStyle[] = ['shorts', 'pants', 'skirt', 'sarong'];
const ACCESSORIES: AvatarAccessory[] = [
  'none',
  'cap',
  'glasses',
  'sunglasses',
  'tudung',
  'songkok',
  'headphones',
  'crown',
];
const GEARS: AvatarGear[] = ['none', 'backpack', 'crossbody', 'scarf'];
const SHOE_STYLES: AvatarShoeStyle[] = ['sneakers', 'sandals', 'boots'];

const HAIR_COLORS = ['#2B1B12', '#5B3A29', '#8D5524', '#C68B59', '#1E1E24', '#A83232'];
const TOP_COLORS = [
  '#00B894',
  '#FF5A36',
  '#6C5CE7',
  '#FFB800',
  '#3B82F6',
  '#1F2438',
  '#F7F9FC',
  '#E0528A',
];
const BOTTOM_COLORS = ['#181C2E', '#3A4F7A', '#4E6B50', '#6E5A4F', '#8B2635', '#B56B45'];
const SHOE_COLORS = ['#3A2416', '#1F2438', '#FF5A36', '#00B894', '#FFB800', '#F7F9FC'];

const HAIR_LABELS: Record<AvatarConfig['hairStyle'], { en: string; zh: string }> = {
  short: { en: 'Short', zh: '清爽短发' },
  bob: { en: 'Bob', zh: '波波头' },
  curly: { en: 'Curly', zh: '蓬松卷发' },
  bun: { en: 'Bun', zh: '丸子头' },
};

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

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
  const [tab, setTab] = useState<'outfit' | 'gear' | 'look'>('outfit');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const curTopStyle: AvatarTopStyle = avatarConfig.topStyle ?? 'tshirt';
  const curBottomStyle: AvatarBottomStyle =
    avatarConfig.bottomStyle ?? (gender === 'female' ? 'skirt' : 'shorts');
  const curGear: AvatarGear = avatarConfig.gear ?? 'none';
  const curShoeStyle: AvatarShoeStyle = avatarConfig.shoeStyle ?? 'sneakers';
  const curShoeColor = avatarConfig.shoeColor ?? '#3A2416';

  const updateConfig = (patch: Partial<AvatarConfig>) => {
    onPreviewChange(gender, { ...avatarConfig, ...patch });
  };

  const handleRandomize = () => {
    const nextGender: Gender = Math.random() > 0.5 ? 'female' : 'male';
    const nextTop = pickRandom(TOP_STYLES);
    const nextBottom = pickRandom(BOTTOM_STYLES);
    const nextAcc = pickRandom(ACCESSORIES);
    onPreviewChange(nextGender, {
      hairStyle: pickRandom(HAIR_STYLES),
      hairColor: pickRandom(HAIR_COLORS),
      topStyle: nextTop,
      topColor: pickRandom(TOP_COLORS),
      bottomStyle: nextBottom,
      bottomColor: pickRandom(BOTTOM_COLORS),
      accessory: nextAcc,
      gear: pickRandom(GEARS),
      shoeStyle: pickRandom(SHOE_STYLES),
      shoeColor: pickRandom(SHOE_COLORS),
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(gender, {
        ...avatarConfig,
        topStyle: curTopStyle,
        bottomStyle: curBottomStyle,
        gear: curGear,
        shoeStyle: curShoeStyle,
        shoeColor: curShoeColor,
      });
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
      <div className="modal-card modal-card--sheet stack-xs" style={{ gap: 9 }}>
        <div className="modal-sheet-handle" aria-hidden="true">
          <span className="sheet-grab-pill" />
        </div>

        <div className="row-between">
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>✨ {t.avatar.title}</h2>
          <div className="row-center" style={{ gap: 6 }}>
            <button
              type="button"
              className="pop-btn pop-btn--durian pop-btn--sm pop-btn--pill"
              style={{ minHeight: 30, padding: '3px 10px', fontSize: '0.72rem' }}
              disabled={saving}
              onClick={handleRandomize}
            >
              <Dices size={14} />
              <span>{t.avatar.randomizeBtn}</span>
            </button>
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
        </div>

        {/* 3-Tab Switcher keeps modal compact so 3D avatar stays visible */}
        <div className="segmented" role="tablist" aria-label={t.avatar.title}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'outfit'}
            className={`segmented__btn ${tab === 'outfit' ? 'segmented__btn--active' : ''}`}
            style={{ minHeight: 32, fontSize: '0.76rem' }}
            onClick={() => setTab('outfit')}
          >
            👕 {t.avatar.tabOutfit}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'gear'}
            className={`segmented__btn ${tab === 'gear' ? 'segmented__btn--active' : ''}`}
            style={{ minHeight: 32, fontSize: '0.76rem' }}
            onClick={() => setTab('gear')}
          >
            🧢 {t.avatar.tabGear}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'look'}
            className={`segmented__btn ${tab === 'look' ? 'segmented__btn--active' : ''}`}
            style={{ minHeight: 32, fontSize: '0.76rem' }}
            onClick={() => setTab('look')}
          >
            💇 {t.avatar.tabLook}
          </button>
        </div>

        {tab === 'outfit' && (
          <div className="stack-xs" style={{ gap: 8 }}>
            <div>
              <span className="field-label">{t.avatar.topStyle}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {TOP_STYLES.map((style) => (
                  <button
                    key={style}
                    type="button"
                    className={`pop-btn pop-btn--sm ${
                      curTopStyle === style ? 'pop-btn--keladi' : 'pop-btn--surface'
                    }`}
                    style={{ padding: '4px 6px', fontSize: '0.72rem' }}
                    onClick={() => updateConfig({ topStyle: style })}
                  >
                    {t.avatar.topStyles[style]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="field-label">{t.avatar.bottomStyle}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                {BOTTOM_STYLES.map((style) => (
                  <button
                    key={style}
                    type="button"
                    className={`pop-btn pop-btn--sm ${
                      curBottomStyle === style ? 'pop-btn--keladi' : 'pop-btn--surface'
                    }`}
                    style={{ padding: '4px 6px', fontSize: '0.72rem' }}
                    onClick={() => updateConfig({ bottomStyle: style })}
                  >
                    {t.avatar.bottomStyles[style]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="field-label">{t.avatar.topColor}</span>
              <div className="swatch-row" style={{ flexWrap: 'wrap' }}>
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
          </div>
        )}

        {tab === 'gear' && (
          <div className="stack-xs" style={{ gap: 8 }}>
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
                    style={{ padding: '4px 4px', fontSize: '0.7rem' }}
                    onClick={() => updateConfig({ accessory: acc })}
                  >
                    {t.avatar.accessories[acc]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="field-label">{t.avatar.gearLabel}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                {GEARS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`pop-btn pop-btn--sm ${
                      curGear === g ? 'pop-btn--keladi' : 'pop-btn--surface'
                    }`}
                    style={{ padding: '4px 4px', fontSize: '0.7rem' }}
                    onClick={() => updateConfig({ gear: g })}
                  >
                    {t.avatar.gears[g]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="field-label">{t.avatar.shoeStyle}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {SHOE_STYLES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`pop-btn pop-btn--sm ${
                      curShoeStyle === s ? 'pop-btn--keladi' : 'pop-btn--surface'
                    }`}
                    style={{ padding: '4px 6px', fontSize: '0.72rem' }}
                    onClick={() => updateConfig({ shoeStyle: s })}
                  >
                    {t.avatar.shoeStyles[s]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="field-label">{t.avatar.shoeColor}</span>
              <div className="swatch-row">
                {SHOE_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className={`swatch ${
                      curShoeColor.toLowerCase() === hex.toLowerCase() ? 'swatch--active' : ''
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={hex}
                    onClick={() => updateConfig({ shoeColor: hex })}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'look' && (
          <div className="stack-xs" style={{ gap: 8 }}>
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
              <span className="field-label">{t.avatar.hairColor}</span>
              <div className="swatch-row">
                {HAIR_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className={`swatch ${
                      avatarConfig.hairColor.toLowerCase() === hex.toLowerCase()
                        ? 'swatch--active'
                        : ''
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={hex}
                    onClick={() => updateConfig({ hairColor: hex })}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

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
