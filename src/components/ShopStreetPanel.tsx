import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Flame,
  Lock,
  Soup,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { playUiTap } from '../audio/soundEngine';
import {
  FOOD_STATUSES,
  getEffectiveFoodPrice,
  rollShopMenuStatuses,
} from '../data/foodStatuses';
import { I18N } from '../data/i18n';
import { FREE_PLAIN_CONGEE, getFoodsByShop, SHOPS } from '../data/shops';
import {
  canGoToToilet,
  getMinToiletFullness,
  hasEatenCongeeToday,
  OVER_EAT_BASE_THRESHOLD,
  UNDER_EAT_THRESHOLD,
} from '../engine/nutrition';
import type {
  ConsumedFood,
  FoodItem,
  FoodStatusId,
  Language,
  ShopId,
} from '../types/game';

const STREET_STOPS: Array<ShopId | null> = [
  null,
  'mamak',
  'chicken_rice',
  'chap_fan',
  'speedmart',
  'western',
  'japanese',
];

interface ShopStreetPanelProps {
  lang: Language;
  currentDay: number;
  money: number;
  fullness: number;
  maxFullness: number;
  activeShopId: ShopId | null;
  consumedFoods: ConsumedFood[];
  buying: boolean;
  onSelectShop: (shopId: ShopId | null, dir?: -1 | 1) => void;
  onBuyFood: (food: FoodItem, statusId: FoodStatusId | null, pricePaid: number) => void;
  onGoToilet: () => void;
}

export function ShopStreetPanel({
  lang,
  currentDay,
  money,
  fullness,
  maxFullness,
  activeShopId,
  consumedFoods,
  buying,
  onSelectShop,
  onBuyFood,
  onGoToilet,
}: ShopStreetPanelProps) {
  const t = I18N[lang];
  const [menuOpen, setMenuOpen] = useState(false);
  const [congeeOpen, setCongeeOpen] = useState(false);
  const [selectedFoodId, setSelectedFoodId] = useState<string | null>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const dragStartRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const currentIndex = Math.max(0, STREET_STOPS.indexOf(activeShopId));
  const activeShop = activeShopId ? SHOPS.find((s) => s.id === activeShopId) ?? null : null;

  const isFull = fullness >= maxFullness;
  const overEatThreshold = Math.max(OVER_EAT_BASE_THRESHOLD, maxFullness);
  const fullnessPct = maxFullness > 0 ? Math.min(100, Math.round((fullness / maxFullness) * 100)) : 0;
  const minToiletFullness = getMinToiletFullness(maxFullness);
  const canToilet = canGoToToilet(fullness, maxFullness);
  const needForToilet = Math.max(0, minToiletFullness - fullness);
  const congeeUsedToday = hasEatenCongeeToday(consumedFoods);
  const remainingFullness = Math.max(0, maxFullness - fullness);

  // Close drawer/selection whenever player switches shop stop.
  useEffect(() => {
    setSelectedFoodId(null);
    setMenuOpen(false);
  }, [activeShopId]);

  useEffect(() => {
    if (!selectedFoodId || selectedFoodId === FREE_PLAIN_CONGEE.id) return;
    const node = itemRefs.current[selectedFoodId];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedFoodId]);

  useEffect(() => {
    if (!menuOpen && !congeeOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setCongeeOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, congeeOpen]);

  const shopMenu = useMemo(() => {
    if (!activeShopId) return [];
    const statuses = rollShopMenuStatuses(activeShopId, currentDay);
    return getFoodsByShop(activeShopId).map((food) => ({
      food,
      statusId: statuses[food.id] ?? null,
    }));
  }, [activeShopId, currentDay]);

  const goPrev = () => {
    const prevIdx = (currentIndex - 1 + STREET_STOPS.length) % STREET_STOPS.length;
    onSelectShop(STREET_STOPS[prevIdx], -1);
  };

  const goNext = () => {
    const nextIdx = (currentIndex + 1) % STREET_STOPS.length;
    onSelectShop(STREET_STOPS[nextIdx], 1);
  };

  const finishSwipeOrTap = (endX: number, endY: number) => {
    if (!dragStartRef.current.active) return;
    dragStartRef.current.active = false;
    const dx = endX - dragStartRef.current.x;
    const dy = endY - dragStartRef.current.y;

    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
      return;
    }

    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && activeShop) {
      setCongeeOpen(false);
      setMenuOpen(true);
    }
  };

  const renderFullnessDots = (gain: number) => {
    const lit = Math.max(1, Math.min(5, Math.round(gain / 12)));
    return (
      <span className="fullness-dots" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={`fullness-dot ${n <= lit ? 'fullness-dot--on' : ''}`} />
        ))}
      </span>
    );
  };

  const renderFoodDetail = (food: FoodItem, statusId: FoodStatusId | null, closeAfterBuy = false) => {
    const status = statusId ? FOOD_STATUSES[statusId] : null;
    const price = getEffectiveFoodPrice(food, statusId);
    const fullnessGain = Math.max(1, food.fullness + (status?.fullnessDelta ?? 0));
    const canAfford = money >= price;
    const disabled = buying || isFull || !canAfford || (food.id === FREE_PLAIN_CONGEE.id && congeeUsedToday);

    return (
      <div
        className="order-ticket"
        role="region"
        aria-label={lang === 'zh' ? food.nameZh : food.nameEn}
        style={{ marginTop: 4 }}
      >
        <div className="order-ticket__stripe" aria-hidden="true" />
        <div className="order-ticket__body">
          <div className="row-between" style={{ alignItems: 'flex-start' }}>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.64rem',
                  fontWeight: 800,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'var(--coral-dark)',
                  marginBottom: 2,
                }}
              >
                {lang === 'zh' ? '茶室点餐小票' : 'Kopitiam Order Ticket'}
              </div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', lineHeight: 1.2 }}>
                {lang === 'zh' ? food.nameZh : food.nameEn}
              </h3>
            </div>
            <button
              type="button"
              className="pop-btn pop-btn--ghost pop-btn--sm"
              style={{ minHeight: 28, padding: '2px 8px' }}
              onClick={() => {
                if (closeAfterBuy) setCongeeOpen(false);
                else setSelectedFoodId(null);
              }}
            >
              {t.close}
            </button>
          </div>

          <div className="row-center" style={{ flexWrap: 'wrap', gap: 6 }}>
            <span className="pill pill--durian tabular">
              <Coins size={11} /> RM {price.toFixed(2)}
            </span>
            <span className="pill pill--pandan tabular">
              {renderFullnessDots(fullnessGain)}
              <span>
                {t.shops.fullnessHint} +{fullnessGain}
              </span>
            </span>
            {status && (
              <span
                className="pill"
                style={{
                  background: status.badgeColor,
                  color: '#fff',
                  borderColor: 'transparent',
                }}
              >
                {lang === 'zh' ? status.labelZh : status.labelEn}
              </span>
            )}
          </div>

          <hr className="order-ticket__divider" />

          <div style={{ fontSize: '0.82rem', lineHeight: 1.42, color: 'var(--ink)' }}>
            <strong
              style={{
                color: 'var(--ink-muted)',
                fontSize: '0.66rem',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                display: 'block',
                marginBottom: 2,
              }}
            >
              {t.shops.ingredientsLabel}
            </strong>
            {lang === 'zh' ? food.ingredientsZh : food.ingredientsEn}
          </div>

          {status && (
            <div style={{ fontSize: '0.77rem', fontWeight: 600, color: 'var(--ink-soft)' }}>
              💬 {lang === 'zh' ? status.flavorZh : status.flavorEn}
            </div>
          )}

          {isFull ? (
            <div className="inline-alert inline-alert--warn">{t.shops.fullHint}</div>
          ) : !canAfford ? (
            <div className="inline-alert inline-alert--error">{t.shops.brokeHint}</div>
          ) : fullness + fullnessGain > overEatThreshold ? (
            <div className="inline-alert inline-alert--error">{t.alerts.overeatWarn}</div>
          ) : null}

          <button
            type="button"
            className="pop-btn pop-btn--coral pop-btn--block"
            disabled={disabled}
            onClick={() => {
              onBuyFood(food, statusId, price);
              setSelectedFoodId(null);
              if (closeAfterBuy) setCongeeOpen(false);
            }}
          >
            {buying ? <span className="spinner" /> : <Check size={17} />}
            <span className="tabular">
              {food.id === FREE_PLAIN_CONGEE.id && congeeUsedToday
                ? t.shops.congeeUsed
                : `${t.shops.buyBtn} • RM ${price.toFixed(2)}`}
            </span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="world-overlay">
      {/* Transparent Swipe / Tap Hitbox over the 3D Stage */}
      <div
        className="world-stage-hitbox"
        aria-label={activeShop ? (lang === 'zh' ? activeShop.nameZh : activeShop.nameEn) : t.hud.homeTitle}
        onTouchStart={(e) => {
          const touch = e.touches[0];
          if (!touch) return;
          dragStartRef.current = { x: touch.clientX, y: touch.clientY, active: true };
        }}
        onTouchEnd={(e) => {
          const touch = e.changedTouches[0];
          if (!touch) return;
          finishSwipeOrTap(touch.clientX, touch.clientY);
        }}
        onPointerDown={(e) => {
          if (e.pointerType === 'touch') return;
          dragStartRef.current = { x: e.clientX, y: e.clientY, active: true };
        }}
        onPointerUp={(e) => {
          if (e.pointerType === 'touch') return;
          finishSwipeOrTap(e.clientX, e.clientY);
        }}
        onPointerCancel={() => {
          dragStartRef.current.active = false;
        }}
      />

      {/* Left / Right Frosted Carousel Arrows */}
      <button
        type="button"
        className="carousel-arrow carousel-arrow--left"
        onClick={goPrev}
        aria-label={lang === 'zh' ? '上一家店' : 'Previous shop'}
      >
        <ChevronLeft size={24} />
      </button>
      <button
        type="button"
        className="carousel-arrow carousel-arrow--right"
        onClick={goNext}
        aria-label={lang === 'zh' ? '下一家店' : 'Next shop'}
      >
        <ChevronRight size={24} />
      </button>

      {/* Bottom Floating Location Dock + Pagination Dots + Action Bar */}
      <div className="world-bottom-stack">
        {/* Compact Location Card + Dots */}
        <div className="world-location-dock">
          <div className="street-dots" role="tablist" aria-label={t.shops.pickShop}>
            {STREET_STOPS.map((stop, idx) => {
              const meta = stop ? SHOPS.find((s) => s.id === stop) : null;
              const isActive = idx === currentIndex;
              return (
                <button
                  key={stop ?? 'home'}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={meta ? (lang === 'zh' ? meta.nameZh : meta.nameEn) : t.hud.homeTitle}
                  className={`street-dot ${isActive ? 'street-dot--active' : ''}`}
                  style={
                    isActive && meta ? { backgroundColor: meta.accentColor } : undefined
                  }
                  onClick={() => onSelectShop(stop, idx >= currentIndex ? 1 : -1)}
                />
              );
            })}
          </div>

          {activeShop ? (
            <div className="location-card">
              <div className="row-center" style={{ gap: 9, minWidth: 0, flex: 1 }}>
                <span
                  className="location-card__icon"
                  style={{ backgroundColor: `${activeShop.accentColor}22` }}
                  aria-hidden="true"
                >
                  {activeShop.emoji}
                </span>
                <div style={{ minWidth: 0 }}>
                  <div className="location-card__title">
                    {lang === 'zh' ? activeShop.nameZh : activeShop.nameEn}
                  </div>
                  <div className="location-card__sub">
                    {lang === 'zh' ? activeShop.taglineZh : activeShop.taglineEn}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="pop-btn pop-btn--sm pop-btn--pill"
                style={{
                  background: activeShop.accentColor,
                  color: '#fff',
                  boxShadow: '0 3px 0 rgba(18, 22, 41, 0.25)',
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}
                onClick={() => {
                  playUiTap();
                  setCongeeOpen(false);
                  setMenuOpen(true);
                }}
              >
                <UtensilsCrossed size={13} />
                <span>{t.hud.openMenu}</span>
              </button>
            </div>
          ) : (
            <div className="location-card location-card--home">
              <div className="row-center" style={{ gap: 8, minWidth: 0, flex: 1 }}>
                <span className="location-card__icon" style={{ background: 'rgba(255, 184, 0, 0.2)' }}>
                  🏠
                </span>
                <div style={{ minWidth: 0 }}>
                  <div className="location-card__title">{t.hud.homeTitle}</div>
                  <div className="location-card__sub">{t.hud.swipeHint}</div>
                </div>
              </div>
              {consumedFoods.length > 0 && (
                <span className="pill pill--pandan tabular" style={{ flexShrink: 0 }}>
                  {lang === 'zh' ? `已吃 ${consumedFoods.length} 份` : `${consumedFoods.length} eaten`}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Bottom Action Bar: Fullness-Charged "Pooping Time! / 狂暴时间!" + Congee Button */}
        <div className="world-bottom-bar">
          <button
            type="button"
            className={`poop-charge-btn ${canToilet ? 'poop-charge-btn--ready' : ''} ${
              isFull ? 'poop-charge-btn--full' : ''
            }`}
            disabled={!canToilet}
            onClick={onGoToilet}
            aria-label={`${t.hud.poopingTime} ${fullness}/${maxFullness}`}
          >
            <span
              className="poop-charge-btn__fill"
              style={{ width: `${fullnessPct}%` }}
              aria-hidden="true"
            />
            <span className="poop-charge-btn__tick" aria-hidden="true" />
            <span className="poop-charge-btn__content">
              <span className="poop-charge-btn__title">
                {canToilet ? <Flame size={18} /> : <Lock size={15} />}
                <span>{t.hud.poopingTime}</span>
              </span>
              <span className="poop-charge-btn__meta tabular">
                {canToilet
                  ? fullness > overEatThreshold
                    ? lang === 'zh'
                      ? `🏥 ${fullness}/${maxFullness} • 看医生 -RM10`
                      : `🏥 ${fullness}/${maxFullness} • Doctor -RM10`
                    : fullness < UNDER_EAT_THRESHOLD
                      ? lang === 'zh'
                        ? `${fullness}/${maxFullness} • ⚠️偷吃 -RM6`
                        : `${fullness}/${maxFullness} • ⚠️Hungry -RM6`
                      : `${fullness}/${maxFullness} (${fullnessPct}%)`
                  : lang === 'zh'
                    ? `${fullness}/${maxFullness} • 还差 +${needForToilet}`
                    : `${fullness}/${maxFullness} • +${needForToilet} to go`}
              </span>
            </span>
          </button>

          <button
            type="button"
            className={`congee-fab ${congeeUsedToday ? 'congee-fab--used' : ''}`}
            disabled={buying}
            onClick={() => {
              setMenuOpen(false);
              setCongeeOpen((prev) => !prev);
            }}
            aria-label={t.shops.congeeBtn}
            title={t.shops.congeeBtn}
          >
            <Soup size={22} />
            <span className="congee-fab__label">{lang === 'zh' ? '清粥' : 'Congee'}</span>
            <span className="congee-fab__badge tabular">
              {congeeUsedToday ? '✓' : 'RM0'}
            </span>
          </button>
        </div>
      </div>

      {/* Half-Screen Shop Menu Drawer */}
      {menuOpen && activeShop && (
        <div
          className="menu-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'zh' ? activeShop.nameZh : activeShop.nameEn}
          onClick={(e) => {
            if (e.target === e.currentTarget) setMenuOpen(false);
          }}
        >
          <div className="menu-drawer">
            <div className="sheet-grab-bar" aria-hidden="true">
              <span className="sheet-grab-pill" />
            </div>

            <div className="menu-drawer__header">
              <div className="row-center" style={{ gap: 8, minWidth: 0 }}>
                <span
                  className="pill"
                  style={{
                    background: activeShop.accentColor,
                    color: '#fff',
                    borderColor: 'transparent',
                    fontSize: '0.78rem',
                  }}
                >
                  {activeShop.emoji} {lang === 'zh' ? activeShop.nameZh : activeShop.nameEn}
                </span>
                <span className="muted tabular" style={{ fontSize: '0.72rem', fontWeight: 700 }}>
                  {lang === 'zh' ? `还能装 ${remainingFullness}` : `Room ${remainingFullness}`}
                </span>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setMenuOpen(false)}
                aria-label={t.close}
              >
                <X size={16} />
              </button>
            </div>

            <div className="menu-drawer__scroll stack-xs">
              {isFull && (
                <div className="inline-alert inline-alert--warn" style={{ alignItems: 'center' }}>
                  <Flame size={16} style={{ flexShrink: 0 }} />
                  <div className="row-between" style={{ flex: 1, gap: 8 }}>
                    <span>{t.shops.fullHint}</span>
                    <button
                      type="button"
                      className="pop-btn pop-btn--cili pop-btn--sm pop-btn--pill"
                      onClick={() => {
                        setMenuOpen(false);
                        onGoToilet();
                      }}
                    >
                      {t.hud.poopingTime}
                    </button>
                  </div>
                </div>
              )}

              {shopMenu.map(({ food, statusId }) => {
                const status = statusId ? FOOD_STATUSES[statusId] : null;
                const price = getEffectiveFoodPrice(food, statusId);
                const fullnessGain = Math.max(1, food.fullness + (status?.fullnessDelta ?? 0));
                const isSelected = selectedFoodId === food.id;
                const unaffordable = money < price;

                return (
                  <div
                    key={food.id}
                    className="stack-xs"
                    ref={(el) => {
                      itemRefs.current[food.id] = el;
                    }}
                  >
                    <button
                      type="button"
                      className={`food-row ${isSelected ? 'food-row--selected' : ''}`}
                      style={{ opacity: unaffordable ? 0.62 : 1 }}
                      aria-expanded={isSelected}
                      onClick={() => {
                        playUiTap();
                        setSelectedFoodId(isSelected ? null : food.id);
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="row-center" style={{ flexWrap: 'wrap', gap: 5 }}>
                          <strong className="font-display" style={{ fontSize: '0.9rem' }}>
                            {lang === 'zh' ? food.nameZh : food.nameEn}
                          </strong>
                          {status && (
                            <span
                              className="pill"
                              style={{
                                background: status.badgeColor,
                                color: '#fff',
                                borderColor: 'transparent',
                                fontSize: '0.62rem',
                                padding: '1.5px 7px',
                              }}
                            >
                              {lang === 'zh' ? status.labelZh : status.labelEn}
                            </span>
                          )}
                        </div>
                        <div
                          style={{
                            fontSize: '0.73rem',
                            color: 'var(--ink-soft)',
                            marginTop: 2,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {lang === 'zh' ? food.ingredientsZh : food.ingredientsEn}
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div
                          className="font-display tabular"
                          style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--pandan-dark)' }}
                        >
                          RM {price.toFixed(2)}
                        </div>
                        <div
                          className="tabular"
                          style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--ink-muted)' }}
                        >
                          +{fullnessGain} {lang === 'zh' ? '饱' : 'fill'}
                        </div>
                      </div>
                    </button>

                    {isSelected && renderFoodDetail(food, statusId)}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quick Free Plain Congee Sheet */}
      {congeeOpen && (
        <div
          className="menu-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t.shops.congeeBtn}
          onClick={(e) => {
            if (e.target === e.currentTarget) setCongeeOpen(false);
          }}
        >
          <div className="menu-drawer menu-drawer--compact">
            <div className="sheet-grab-bar" aria-hidden="true">
              <span className="sheet-grab-pill" />
            </div>
            <div className="menu-drawer__header">
              <span className="pill pill--durian">
                <Soup size={13} /> {t.shops.congeeBtn}
              </span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setCongeeOpen(false)}
                aria-label={t.close}
              >
                <X size={16} />
              </button>
            </div>
            <div className="menu-drawer__scroll">
              <p className="muted" style={{ margin: '0 0 8px', fontSize: '0.78rem' }}>
                {congeeUsedToday ? t.shops.congeeLimitHit : t.shops.congeeHint}
              </p>
              {renderFoodDetail(FREE_PLAIN_CONGEE, null, true)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
