import { useMemo, useState } from 'react';
import { Check, Lock, RotateCcw, ShoppingBag } from 'lucide-react';
import { playUiTap, playWardrobeEquip } from '../audio/soundEngine';
import { I18N } from '../data/i18n';
import {
  getCosmeticId,
  getCosmeticPrice,
  getTotalCosmeticCost,
  getUnownedCosmeticsForConfig,
  normalizeOwnedCosmetics,
} from '../data/wardrobeCatalog';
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
const TOP_STYLES: AvatarTopStyle[] = ['tshirt', 'apron', 'hoodie', 'batik', 'baju_kurung', 'jacket'];
const BOTTOM_STYLES: AvatarBottomStyle[] = ['shorts', 'skirt', 'pants', 'sarong'];
const ACCESSORIES: AvatarAccessory[] = [
  'none',
  'cap',
  'glasses',
  'tudung',
  'sunglasses',
  'songkok',
  'headphones',
  'crown',
];
const GEARS: AvatarGear[] = ['none', 'scarf', 'crossbody', 'backpack'];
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

type WardrobeTab = 'top' | 'bottom' | 'acc' | 'gear' | 'shoe' | 'look';

function WardrobeItemIcon({
  category,
  value,
  color,
}: {
  category: 'top' | 'bottom' | 'acc' | 'gear' | 'shoe';
  value: string;
  color: string;
}) {
  const stroke = '#181C2E';
  const fill = color;

  if (category === 'top') {
    if (value === 'hoodie') {
      return (
        <svg viewBox="0 0 64 56" width="52" height="44" aria-hidden="true">
          <path d="M22 10 Q32 2 42 10 L46 16 L56 26 L48 34 L44 26 L44 50 H20 V26 L16 34 L8 26 L18 16 Z" fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M25 36 H39 V44 H25 Z" fill="rgba(255,255,255,0.22)" stroke={stroke} strokeWidth="1.6" />
          <line x1="28" y1="16" x2="28" y2="27" stroke="#FDF8EC" strokeWidth="2" strokeLinecap="round" />
          <line x1="36" y1="16" x2="36" y2="27" stroke="#FDF8EC" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }
    if (value === 'batik') {
      return (
        <svg viewBox="0 0 64 56" width="52" height="44" aria-hidden="true">
          <path d="M20 12 H44 L56 24 L48 32 L44 25 V50 H20 V25 L16 32 L8 24 Z" fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="29" y="12" width="6" height="38" fill="#FDF8EC" opacity="0.85" />
          <polygon points="24,25 27,29 24,33 21,29" fill="#F4C430" />
          <polygon points="40,25 43,29 40,33 37,29" fill="#F4C430" />
          <polygon points="24,39 27,43 24,47 21,43" fill="#F4C430" />
          <polygon points="40,39 43,43 40,47 37,43" fill="#F4C430" />
        </svg>
      );
    }
    if (value === 'baju_kurung') {
      return (
        <svg viewBox="0 0 64 56" width="52" height="44" aria-hidden="true">
          <path d="M22 8 H42 L56 24 L48 32 L44 26 L47 52 H17 L20 26 L16 32 L8 24 Z" fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="32" cy="18" r="2.2" fill="#F4C430" />
          <circle cx="32" cy="26" r="2.2" fill="#F4C430" />
          <circle cx="32" cy="34" r="2.2" fill="#F4C430" />
          <line x1="17" y1="48" x2="47" y2="48" stroke="#F4C430" strokeWidth="2.6" />
        </svg>
      );
    }
    if (value === 'jacket') {
      return (
        <svg viewBox="0 0 64 56" width="52" height="44" aria-hidden="true">
          <path d="M18 12 H46 L56 26 L48 33 L44 26 V50 H20 V26 L16 33 L8 26 Z" fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="27" y="12" width="10" height="38" fill="#FDF8EC" stroke={stroke} strokeWidth="1.5" />
          <line x1="18" y1="12" x2="27" y2="28" stroke="#FDF8EC" strokeWidth="2.2" />
          <line x1="46" y1="12" x2="37" y2="28" stroke="#FDF8EC" strokeWidth="2.2" />
        </svg>
      );
    }
    if (value === 'apron') {
      return (
        <svg viewBox="0 0 64 56" width="52" height="44" aria-hidden="true">
          <path d="M20 12 H44 L54 23 L47 31 L43 25 V50 H21 V25 L17 31 L10 23 Z" fill={fill} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M23 14 H41 L43 50 H21 Z" fill="#F5EFE2" stroke={stroke} strokeWidth="2" />
          <rect x="25" y="34" width="14" height="9" rx="2" fill="#D95338" stroke={stroke} strokeWidth="1.5" />
        </svg>
      );
    }
    // tshirt
    return (
      <svg viewBox="0 0 64 56" width="52" height="44" aria-hidden="true">
        <path d="M20 12 Q32 20 44 12 L56 22 L49 32 L43 26 V50 H21 V26 L15 32 L8 22 Z" fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
    );
  }

  if (category === 'bottom') {
    if (value === 'pants') {
      return (
        <svg viewBox="0 0 64 56" width="52" height="44" aria-hidden="true">
          <path d="M18 8 H46 L48 50 H35 L32 26 L29 50 H16 Z" fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      );
    }
    if (value === 'skirt') {
      return (
        <svg viewBox="0 0 64 56" width="52" height="44" aria-hidden="true">
          <path d="M20 10 H44 L52 46 H12 Z" fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="27" y1="12" x2="22" y2="45" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
          <line x1="37" y1="12" x2="42" y2="45" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
        </svg>
      );
    }
    if (value === 'sarong') {
      return (
        <svg viewBox="0 0 64 56" width="52" height="44" aria-hidden="true">
          <path d="M18 8 H46 L48 50 H16 Z" fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="17" y1="22" x2="47" y2="22" stroke="#F4C430" strokeWidth="3" />
          <line x1="16" y1="36" x2="48" y2="36" stroke="#FDF8EC" strokeWidth="2.6" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 64 56" width="52" height="44" aria-hidden="true">
        <path d="M16 10 H48 L50 38 H35 L32 26 L29 38 H14 Z" fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
    );
  }

  if (category === 'acc') {
    if (value === 'cap') {
      return (
        <svg viewBox="0 0 64 48" width="52" height="40" aria-hidden="true">
          <path d="M12 30 Q14 10 32 10 Q48 10 50 30 Z" fill="#D95338" stroke={stroke} strokeWidth="2.4" />
          <path d="M10 30 H56 Q52 38 38 36 H12 Z" fill="#B83D24" stroke={stroke} strokeWidth="2.4" />
          <circle cx="32" cy="9" r="3" fill="#FAF3E3" stroke={stroke} strokeWidth="1.5" />
        </svg>
      );
    }
    if (value === 'glasses') {
      return (
        <svg viewBox="0 0 64 48" width="52" height="40" aria-hidden="true">
          <circle cx="20" cy="24" r="10" fill="rgba(185,229,255,0.45)" stroke="#3A2416" strokeWidth="3" />
          <circle cx="44" cy="24" r="10" fill="rgba(185,229,255,0.45)" stroke="#3A2416" strokeWidth="3" />
          <line x1="30" y1="24" x2="34" y2="24" stroke="#3A2416" strokeWidth="3" />
        </svg>
      );
    }
    if (value === 'sunglasses') {
      return (
        <svg viewBox="0 0 64 48" width="52" height="40" aria-hidden="true">
          <rect x="8" y="16" width="21" height="15" rx="4" fill="#161822" stroke={stroke} strokeWidth="2.2" />
          <rect x="35" y="16" width="21" height="15" rx="4" fill="#161822" stroke={stroke} strokeWidth="2.2" />
          <line x1="29" y1="20" x2="35" y2="20" stroke={stroke} strokeWidth="3" />
          <line x1="13" y1="27" x2="18" y2="19" stroke="#8DE8FF" strokeWidth="2.2" />
          <line x1="40" y1="27" x2="45" y2="19" stroke="#8DE8FF" strokeWidth="2.2" />
        </svg>
      );
    }
    if (value === 'tudung') {
      return (
        <svg viewBox="0 0 64 48" width="52" height="40" aria-hidden="true">
          <path d="M14 42 Q12 10 32 8 Q52 10 50 42 Z" fill={color} stroke={stroke} strokeWidth="2.4" />
          <ellipse cx="32" cy="24" rx="11" ry="12" fill="#F4C9A5" stroke="#FAF3E3" strokeWidth="2.4" />
        </svg>
      );
    }
    if (value === 'songkok') {
      return (
        <svg viewBox="0 0 64 48" width="52" height="40" aria-hidden="true">
          <path d="M14 34 L17 12 H47 L50 34 Z" fill="#1B1B26" stroke={stroke} strokeWidth="2.4" />
          <circle cx="40" cy="23" r="3.2" fill="#F4C430" />
        </svg>
      );
    }
    if (value === 'headphones') {
      return (
        <svg viewBox="0 0 64 48" width="52" height="40" aria-hidden="true">
          <path d="M14 30 A18 18 0 0 1 50 30" fill="none" stroke="#252A40" strokeWidth="5" />
          <rect x="9" y="22" width="10" height="16" rx="4" fill="#FF5A36" stroke={stroke} strokeWidth="2" />
          <rect x="45" y="22" width="10" height="16" rx="4" fill="#FF5A36" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    }
    if (value === 'crown') {
      return (
        <svg viewBox="0 0 64 48" width="52" height="40" aria-hidden="true">
          <path d="M10 34 L13 14 L24 24 L32 10 L40 24 L51 14 L54 34 Z" fill="#FFC220" stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="22" cy="29" r="2.6" fill="#FF2E54" />
          <circle cx="32" cy="29" r="2.6" fill="#00B894" />
          <circle cx="42" cy="29" r="2.6" fill="#3B82F6" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 64 48" width="52" height="40" aria-hidden="true">
        <circle cx="32" cy="24" r="14" fill="none" stroke="#94A3B8" strokeWidth="3" strokeDasharray="5 4" />
      </svg>
    );
  }

  if (category === 'gear') {
    if (value === 'backpack') {
      return (
        <svg viewBox="0 0 64 52" width="52" height="42" aria-hidden="true">
          <path d="M24 12 Q32 4 40 12" fill="none" stroke="#22273A" strokeWidth="3" />
          <rect x="16" y="12" width="32" height="34" rx="8" fill="#2F5D8A" stroke={stroke} strokeWidth="2.4" />
          <rect x="21" y="27" width="22" height="14" rx="4" fill="#F4A236" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    }
    if (value === 'crossbody') {
      return (
        <svg viewBox="0 0 64 52" width="52" height="42" aria-hidden="true">
          <line x1="14" y1="8" x2="48" y2="34" stroke="#1F2438" strokeWidth="4" strokeLinecap="round" />
          <rect x="28" y="28" width="22" height="15" rx="4" fill="#1F2438" stroke={stroke} strokeWidth="2" />
          <line x1="32" y1="33" x2="46" y2="33" stroke="#00B894" strokeWidth="2.4" />
        </svg>
      );
    }
    if (value === 'scarf') {
      return (
        <svg viewBox="0 0 64 52" width="52" height="42" aria-hidden="true">
          <rect x="12" y="12" width="40" height="14" rx="7" fill="#FF5A36" stroke={stroke} strokeWidth="2.4" />
          <rect x="34" y="22" width="12" height="22" rx="3" fill="#FF5A36" stroke={stroke} strokeWidth="2.2" />
          <rect x="34" y="34" width="12" height="4" fill="#FFF8E7" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 64 52" width="52" height="42" aria-hidden="true">
        <circle cx="32" cy="26" r="14" fill="none" stroke="#94A3B8" strokeWidth="3" strokeDasharray="5 4" />
      </svg>
    );
  }

  // shoe
  if (value === 'sandals') {
    return (
      <svg viewBox="0 0 64 46" width="52" height="38" aria-hidden="true">
        <ellipse cx="32" cy="28" rx="22" ry="8" fill={fill} stroke={stroke} strokeWidth="2.4" />
        <path d="M22 25 L34 15 L44 25" fill="none" stroke="#FDF8EC" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (value === 'boots') {
    return (
      <svg viewBox="0 0 64 46" width="52" height="38" aria-hidden="true">
        <path d="M18 8 H34 V24 L50 28 V38 H16 Z" fill={fill} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
        <rect x="16" y="34" width="34" height="5" fill="#1E1B18" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 46" width="52" height="38" aria-hidden="true">
      <path d="M12 24 L24 14 L38 22 H52 Q56 22 54 32 H12 Z" fill={fill} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="12" y="30" width="42" height="6" rx="2" fill="#FAF3E3" stroke={stroke} strokeWidth="1.8" />
    </svg>
  );
}

interface AvatarModalProps {
  lang: Language;
  gender: Gender;
  avatarConfig: AvatarConfig;
  savedGender: Gender;
  savedAvatarConfig: AvatarConfig;
  ownedCosmetics: string[];
  money: number;
  onPreviewChange: (gender: Gender, config: AvatarConfig) => void;
  onSaveOwned: (gender: Gender, config: AvatarConfig) => Promise<void>;
  onBuyAndSave: (itemIds: string[], gender: Gender, config: AvatarConfig) => Promise<void>;
}

export function AvatarModal({
  lang,
  gender,
  avatarConfig,
  savedGender,
  savedAvatarConfig,
  ownedCosmetics,
  money,
  onPreviewChange,
  onSaveOwned,
  onBuyAndSave,
}: AvatarModalProps) {
  const t = I18N[lang];
  const [tab, setTab] = useState<WardrobeTab>('top');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const curTopStyle: AvatarTopStyle = avatarConfig.topStyle ?? 'tshirt';
  const curBottomStyle: AvatarBottomStyle =
    avatarConfig.bottomStyle ?? (gender === 'female' ? 'skirt' : 'shorts');
  const curGear: AvatarGear = avatarConfig.gear ?? 'none';
  const curShoeStyle: AvatarShoeStyle = avatarConfig.shoeStyle ?? 'sneakers';
  const curShoeColor = avatarConfig.shoeColor ?? '#3A2416';

  const ownedSet = useMemo(
    () => new Set(normalizeOwnedCosmetics(ownedCosmetics, savedAvatarConfig, savedGender)),
    [ownedCosmetics, savedAvatarConfig, savedGender],
  );

  const unownedItems = useMemo(
    () => getUnownedCosmeticsForConfig(avatarConfig, gender, Array.from(ownedSet)),
    [avatarConfig, gender, ownedSet],
  );
  const totalCost = useMemo(() => getTotalCosmeticCost(unownedItems), [unownedItems]);
  const canAfford = money >= totalCost;

  const updateConfig = (patch: Partial<AvatarConfig>) => {
    setError(null);
    playWardrobeEquip();
    onPreviewChange(gender, { ...avatarConfig, ...patch });
  };

  const handleRevertTryOn = () => {
    setError(null);
    onPreviewChange(gender, {
      ...avatarConfig,
      topStyle: ownedSet.has(getCosmeticId('top', curTopStyle))
        ? curTopStyle
        : savedAvatarConfig.topStyle ?? 'tshirt',
      bottomStyle: ownedSet.has(getCosmeticId('bottom', curBottomStyle))
        ? curBottomStyle
        : savedAvatarConfig.bottomStyle ?? (savedGender === 'female' ? 'skirt' : 'shorts'),
      accessory: ownedSet.has(getCosmeticId('acc', avatarConfig.accessory))
        ? avatarConfig.accessory
        : savedAvatarConfig.accessory ?? 'none',
      gear: ownedSet.has(getCosmeticId('gear', curGear))
        ? curGear
        : savedAvatarConfig.gear ?? 'none',
      shoeStyle: ownedSet.has(getCosmeticId('shoe', curShoeStyle))
        ? curShoeStyle
        : savedAvatarConfig.shoeStyle ?? 'sneakers',
    });
  };

  const handleConfirm = async () => {
    const normalized: AvatarConfig = {
      ...avatarConfig,
      topStyle: curTopStyle,
      bottomStyle: curBottomStyle,
      gear: curGear,
      shoeStyle: curShoeStyle,
      shoeColor: curShoeColor,
    };
    setSaving(true);
    setError(null);
    try {
      if (unownedItems.length > 0) {
        if (!canAfford) {
          setError(t.avatar.notEnoughMoney);
          setSaving(false);
          return;
        }
        await onBuyAndSave(
          unownedItems.map((i) => i.id),
          gender,
          normalized,
        );
      } else {
        await onSaveOwned(gender, normalized);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save look');
      setSaving(false);
    }
  };

  const renderItemCard = (
    category: 'top' | 'bottom' | 'acc' | 'gear' | 'shoe',
    value: string,
    label: string,
    active: boolean,
    swatchColor: string,
    onSelect: () => void,
  ) => {
    const id = getCosmeticId(category, value);
    const price = getCosmeticPrice(id);
    const isOwned = ownedSet.has(id) || price === 0;

    return (
      <button
        key={value}
        type="button"
        className={`wardrobe-card ${active ? 'wardrobe-card--active' : ''} ${
          !isOwned ? 'wardrobe-card--locked' : ''
        }`}
        onClick={onSelect}
        aria-pressed={active}
      >
        <div className="wardrobe-card__preview">
          <WardrobeItemIcon category={category} value={value} color={swatchColor} />
          {!isOwned && (
            <span className="wardrobe-card__lock" aria-hidden="true">
              <Lock size={11} />
            </span>
          )}
        </div>
        <div className="wardrobe-card__name">{label}</div>
        <div
          className={`wardrobe-card__badge tabular ${
            active
              ? 'wardrobe-card__badge--active'
              : isOwned
                ? 'wardrobe-card__badge--owned'
                : 'wardrobe-card__badge--price'
          }`}
        >
          {active && isOwned
            ? t.avatar.equippedBadge
            : isOwned
              ? price === 0
                ? t.avatar.freeBadge
                : t.avatar.ownedBadge
              : `RM ${price}`}
        </div>
      </button>
    );
  };

  const tabs: Array<{ id: WardrobeTab; emoji: string; label: string }> = [
    { id: 'top', emoji: '👕', label: t.avatar.tabTop },
    { id: 'bottom', emoji: '👖', label: t.avatar.tabBottom },
    { id: 'acc', emoji: '🧢', label: t.avatar.tabAcc },
    { id: 'gear', emoji: '🎒', label: t.avatar.tabGear },
    { id: 'shoe', emoji: '👟', label: t.avatar.tabShoe },
    { id: 'look', emoji: '💇', label: t.avatar.tabLook },
  ];

  return (
    <div className="wardrobe-page">
      {/* 6-Category Scrollable Pill Tabs */}
      <div className="wardrobe-tabs" role="tablist" aria-label={t.avatar.title}>
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`wardrobe-tab ${tab === item.id ? 'wardrobe-tab--active' : ''}`}
            onClick={() => {
              playUiTap();
              setTab(item.id);
            }}
          >
            <span>{item.emoji}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* Visual Item Grid + Color Swatches */}
      <div className="wardrobe-scroll">
        {tab === 'top' && (
          <div className="stack-sm">
            <div className="wardrobe-grid">
              {TOP_STYLES.map((style) =>
                renderItemCard(
                  'top',
                  style,
                  t.avatar.topStyles[style],
                  curTopStyle === style,
                  avatarConfig.topColor,
                  () => updateConfig({ topStyle: style }),
                ),
              )}
            </div>
            <div>
              <span className="field-label">{t.avatar.topColor}</span>
              <div className="swatch-row">
                {TOP_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className={`swatch ${
                      avatarConfig.topColor.toLowerCase() === hex.toLowerCase()
                        ? 'swatch--active'
                        : ''
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={hex}
                    onClick={() => updateConfig({ topColor: hex })}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'bottom' && (
          <div className="stack-sm">
            <div className="wardrobe-grid">
              {BOTTOM_STYLES.map((style) =>
                renderItemCard(
                  'bottom',
                  style,
                  t.avatar.bottomStyles[style],
                  curBottomStyle === style,
                  avatarConfig.bottomColor,
                  () => updateConfig({ bottomStyle: style }),
                ),
              )}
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

        {tab === 'acc' && (
          <div className="wardrobe-grid wardrobe-grid--4">
            {ACCESSORIES.map((acc) =>
              renderItemCard(
                'acc',
                acc,
                t.avatar.accessories[acc],
                avatarConfig.accessory === acc,
                avatarConfig.hairColor,
                () => updateConfig({ accessory: acc }),
              ),
            )}
          </div>
        )}

        {tab === 'gear' && (
          <div className="wardrobe-grid wardrobe-grid--4">
            {GEARS.map((g) =>
              renderItemCard(
                'gear',
                g,
                t.avatar.gears[g],
                curGear === g,
                avatarConfig.topColor,
                () => updateConfig({ gear: g }),
              ),
            )}
          </div>
        )}

        {tab === 'shoe' && (
          <div className="stack-sm">
            <div className="wardrobe-grid">
              {SHOE_STYLES.map((s) =>
                renderItemCard(
                  'shoe',
                  s,
                  t.avatar.shoeStyles[s],
                  curShoeStyle === s,
                  curShoeColor,
                  () => updateConfig({ shoeStyle: s }),
                ),
              )}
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
          <div className="stack-sm">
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

        {error && (
          <div className="inline-alert inline-alert--error" style={{ marginTop: 8 }}>
            {error}
          </div>
        )}
      </div>

      {/* Sticky Footer Action Bar (Buy unowned items OR Save owned look) */}
      <div className="wardrobe-footer">
        {unownedItems.length > 0 ? (
          <div className="stack-xs" style={{ width: '100%' }}>
            <div className="row-between" style={{ fontSize: '0.72rem', fontWeight: 700 }}>
              <span className="muted tabular">
                {unownedItems.length} {t.avatar.lockedCount}
              </span>
              <span
                className="tabular"
                style={{ color: canAfford ? 'var(--pandan-dark)' : 'var(--cili-dark)' }}
              >
                {canAfford ? `RM ${money.toFixed(2)}` : t.avatar.notEnoughMoney}
              </span>
            </div>
            <div className="row-between" style={{ gap: 8 }}>
              <button
                type="button"
                className="pop-btn pop-btn--surface pop-btn--sm"
                style={{ flex: '0 0 auto' }}
                disabled={saving}
                onClick={handleRevertTryOn}
              >
                <RotateCcw size={14} />
                <span>{t.avatar.revertTryOn}</span>
              </button>
              <button
                type="button"
                className="pop-btn pop-btn--durian pop-btn--block tabular"
                style={{ flex: 1 }}
                disabled={saving || !canAfford}
                onClick={handleConfirm}
              >
                {saving ? <span className="spinner" /> : <ShoppingBag size={16} />}
                <span>
                  {t.avatar.buyAndWear} • RM {totalCost.toFixed(2)}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="pop-btn pop-btn--coral pop-btn--block"
            disabled={saving}
            onClick={handleConfirm}
          >
            {saving ? <span className="spinner" /> : <Check size={17} />}
            <span>{t.avatar.saveBtn}</span>
          </button>
        )}
      </div>
    </div>
  );
}
