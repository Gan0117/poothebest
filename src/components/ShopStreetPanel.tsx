import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Coins, Flame, Soup } from 'lucide-react';
import {
  FOOD_STATUSES,
  getEffectiveFoodPrice,
  rollShopMenuStatuses,
} from '../data/foodStatuses';
import { I18N } from '../data/i18n';
import { FREE_PLAIN_CONGEE, getFoodById, getFoodsByShop, SHOPS } from '../data/shops';
import { canGoToToilet, getMinToiletFullness, hasEatenCongeeToday } from '../engine/nutrition';
import type {
  ConsumedFood,
  FoodItem,
  FoodStatusId,
  Language,
  MealSlot,
  ShopId,
} from '../types/game';

interface ShopStreetPanelProps {
  lang: Language;
  currentDay: number;
  money: number;
  fullness: number;
  maxFullness: number;
  mealSlot: MealSlot;
  activeShopId: ShopId | null;
  consumedFoods: ConsumedFood[];
  buying: boolean;
  onMealSlotChange: (slot: MealSlot) => void;
  onSelectShop: (shopId: ShopId | null) => void;
  onBuyFood: (food: FoodItem, statusId: FoodStatusId | null, pricePaid: number) => void;
  onGoToilet: () => void;
}

export function ShopStreetPanel({
  lang,
  currentDay,
  money,
  fullness,
  maxFullness,
  mealSlot,
  activeShopId,
  consumedFoods,
  buying,
  onMealSlotChange,
  onSelectShop,
  onBuyFood,
  onGoToilet,
}: ShopStreetPanelProps) {
  const t = I18N[lang];
  const [selectedFoodId, setSelectedFoodId] = useState<string | null>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!selectedFoodId || selectedFoodId === FREE_PLAIN_CONGEE.id) return;
    const node = itemRefs.current[selectedFoodId];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedFoodId]);

  const activeShop = activeShopId ? SHOPS.find((s) => s.id === activeShopId) ?? null : null;

  const shopMenu = useMemo(() => {
    if (!activeShopId) return [];
    const statuses = rollShopMenuStatuses(activeShopId, currentDay);
    return getFoodsByShop(activeShopId).map((food) => ({
      food,
      statusId: statuses[food.id] ?? null,
    }));
  }, [activeShopId, currentDay]);

  const selectedEntry = useMemo(() => {
    if (!selectedFoodId) return null;
    if (selectedFoodId === FREE_PLAIN_CONGEE.id) {
      return { food: FREE_PLAIN_CONGEE, statusId: null as FoodStatusId | null };
    }
    return shopMenu.find((entry) => entry.food.id === selectedFoodId) ?? null;
  }, [selectedFoodId, shopMenu]);

  const isFull = fullness >= maxFullness;
  const minToiletFullness = getMinToiletFullness(maxFullness);
  const canToilet = canGoToToilet(fullness, maxFullness);
  const needForToilet = Math.max(0, minToiletFullness - fullness);
  const congeeUsedToday = hasEatenCongeeToday(consumedFoods);
  const remainingFullness = Math.max(0, maxFullness - fullness);
  const lowMoney = money < 5;

  const handleOpenShop = (shopId: ShopId) => {
    setSelectedFoodId(null);
    onSelectShop(shopId);
  };

  const handleBack = () => {
    setSelectedFoodId(null);
    onSelectShop(null);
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

  const renderFoodDetail = (food: FoodItem, statusId: FoodStatusId | null) => {
    const status = statusId ? FOOD_STATUSES[statusId] : null;
    const price = getEffectiveFoodPrice(food, statusId);
    const fullnessGain = Math.max(1, food.fullness + (status?.fullnessDelta ?? 0));
    const canAfford = money >= price;
    const disabled = buying || isFull || !canAfford;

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
              onClick={() => setSelectedFoodId(null)}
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
          ) : null}

          <button
            type="button"
            className="pop-btn pop-btn--coral pop-btn--block"
            disabled={disabled}
            onClick={() => {
              onBuyFood(food, statusId, price);
              setSelectedFoodId(null);
            }}
          >
            {buying ? <span className="spinner" /> : <Check size={17} />}
            <span className="tabular">
              {t.shops.buyBtn} • RM {price.toFixed(2)}
            </span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="stack-sm">
      {/* Top Bar: Segmented 3-Meal Stepper + Midnight-Ink Toilet CTA */}
      <div className="street-topbar">
        <div className="meal-stepper" role="tablist" aria-label="Meal slot">
          {(['breakfast', 'lunch', 'dinner'] as MealSlot[]).map((slot) => (
            <button
              key={slot}
              type="button"
              role="tab"
              aria-selected={mealSlot === slot}
              className={`meal-stepper__btn ${mealSlot === slot ? 'meal-stepper__btn--active' : ''}`}
              onClick={() => onMealSlotChange(slot)}
            >
              <span aria-hidden="true">
                {slot === 'breakfast' ? '🌅' : slot === 'lunch' ? '☀️' : '🌇'}
              </span>
              <span>{t.hud[slot]}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`toilet-cta-pill ${isFull ? 'toilet-cta-pill--urgent' : ''}`}
          disabled={!canToilet}
          style={!canToilet ? { opacity: 0.48, cursor: 'not-allowed' } : undefined}
          title={!canToilet ? t.shops.minFullnessHint : undefined}
          onClick={onGoToilet}
        >
          <span>
            {canToilet
              ? lang === 'zh'
                ? '去厕所'
                : 'Toilet'
              : lang === 'zh'
                ? '需≥30%'
                : '≥30%'}
          </span>
          <ArrowRight size={13} />
        </button>
      </div>

      {/* Compact Eaten Today Bar */}
      {(consumedFoods.length > 0 || !isFull) && (
        <div className="eaten-bar">
          <div className="row-between">
            <span
              className="tabular"
              style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--ink-soft)' }}
            >
              {lang === 'zh'
                ? `今日已吃 ${consumedFoods.length} 份 • 还能装 ${remainingFullness}`
                : `Eaten today: ${consumedFoods.length} • Room left: ${remainingFullness}`}
            </span>
            <span className="pill" style={{ fontSize: '0.64rem', padding: '1px 7px' }}>
              {lang === 'zh' ? '看描述・不透题' : 'No spoilers'}
            </span>
          </div>

          {consumedFoods.length > 0 && (
            <div className="eaten-strip">
              {consumedFoods.map((item, idx) => {
                const food = getFoodById(item.foodId);
                if (!food) return null;
                const status = item.statusId ? FOOD_STATUSES[item.statusId] : null;
                return (
                  <span
                    key={`${item.foodId}-${idx}`}
                    className="pill"
                    style={{ fontSize: '0.68rem', background: 'var(--card-bg)' }}
                  >
                    <span>{lang === 'zh' ? food.nameZh : food.nameEn}</span>
                    {status && (
                      <span
                        className="color-dot"
                        style={{ width: 7, height: 7, backgroundColor: status.badgeColor }}
                      />
                    )}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {isFull && (
        <div className="inline-alert inline-alert--warn" style={{ alignItems: 'center' }}>
          <Flame size={17} style={{ flexShrink: 0 }} />
          <div className="row-between" style={{ flex: 1 }}>
            <span>{t.shops.fullHint}</span>
            <button
              type="button"
              className="pop-btn pop-btn--cili pop-btn--sm pop-btn--pill"
              onClick={onGoToilet}
            >
              {t.hud.goToilet}
            </button>
          </div>
        </div>
      )}

      {/* Street View */}
      {!activeShop ? (
        <>
          <div className="row-between" style={{ paddingTop: 2 }}>
            <h2 style={{ margin: 0, fontSize: '1.02rem' }}>{t.shops.pickShop}</h2>
          </div>

          <div className="shop-grid">
            {SHOPS.map((shop) => (
              <button
                key={shop.id}
                type="button"
                className="shop-bento"
                onClick={() => handleOpenShop(shop.id)}
              >
                <span
                  className="shop-bento__bar"
                  style={{ backgroundColor: shop.accentColor }}
                  aria-hidden="true"
                />
                <span
                  className="shop-bento__icon"
                  style={{ backgroundColor: `${shop.accentColor}1f` }}
                  aria-hidden="true"
                >
                  {shop.emoji}
                </span>
                <span className="shop-bento__name">
                  {lang === 'zh' ? shop.nameZh : shop.nameEn}
                </span>
                <span className="shop-bento__tag">
                  {lang === 'zh' ? shop.taglineZh : shop.taglineEn}
                </span>
              </button>
            ))}
          </div>

          {/* Warm Durian-Gold Dashed Emergency Coupon: Free Plain Congee */}
          <div className={`congee-coupon stack-xs ${lowMoney ? 'congee-coupon--low' : ''}`}>
            <div className="row-between" style={{ alignItems: 'center' }}>
              <div className="row-center" style={{ minWidth: 0, gap: 9 }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 11,
                    background: 'rgba(255, 184, 0, 0.25)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    color: 'var(--durian-ink)',
                  }}
                >
                  <Soup size={19} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div
                    className="font-display"
                    style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--ink)' }}
                  >
                    {lang === 'zh' ? FREE_PLAIN_CONGEE.nameZh : FREE_PLAIN_CONGEE.nameEn}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--durian-ink)' }}>
                    {t.shops.congeeHint}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="pop-btn pop-btn--durian pop-btn--sm pop-btn--pill tabular"
                style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
                disabled={buying || isFull || congeeUsedToday}
                onClick={() => {
                  if (congeeUsedToday) return;
                  setSelectedFoodId((prev) =>
                    prev === FREE_PLAIN_CONGEE.id ? null : FREE_PLAIN_CONGEE.id,
                  );
                }}
              >
                {congeeUsedToday ? t.shops.congeeUsed : 'RM 0.00'}
              </button>
            </div>
            {!congeeUsedToday &&
              selectedEntry?.food.id === FREE_PLAIN_CONGEE.id &&
              renderFoodDetail(FREE_PLAIN_CONGEE, null)}
          </div>

          <div className="stack-xs">
            <button
              type="button"
              className="pop-btn pop-btn--surface pop-btn--block"
              disabled={!canToilet}
              onClick={onGoToilet}
            >
              🌙 {t.shops.skipToNight}
              {!canToilet ? (lang === 'zh' ? ` (需≥30%饱)` : ' (Need ≥30%)') : ''}
            </button>
            {!canToilet && (
              <div
                className="muted tabular"
                style={{ textAlign: 'center', fontSize: '0.72rem' }}
              >
                {lang === 'zh'
                  ? `再吃 +${needForToilet} 饱腹度才能去拉屎（免费清粥 +35！）`
                  : `Eat +${needForToilet} more fullness first (Free Congee gives +35!)`}
              </div>
            )}
          </div>
        </>
      ) : (
        /* Shop Menu View */
        <div className="stack-xs">
          <div className="row-between">
            <button
              type="button"
              className="pop-btn pop-btn--surface pop-btn--sm pop-btn--pill"
              onClick={handleBack}
            >
              <ArrowLeft size={14} />
              <span>{t.shops.backToStreet}</span>
            </button>
            <span
              className="pill"
              style={{
                background: activeShop.accentColor,
                color: '#fff',
                borderColor: 'transparent',
              }}
            >
              {activeShop.emoji} {lang === 'zh' ? activeShop.nameZh : activeShop.nameEn}
            </span>
          </div>

          <div className="stack-xs">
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
                    onClick={() => setSelectedFoodId(isSelected ? null : food.id)}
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
      )}
    </div>
  );
}
