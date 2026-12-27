import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Coins, Flame, Soup, Utensils } from 'lucide-react';
import {
  FOOD_STATUSES,
  getEffectiveFoodPrice,
  rollShopMenuStatuses,
} from '../data/foodStatuses';
import { I18N } from '../data/i18n';
import { FREE_PLAIN_CONGEE, getFoodById, getFoodsByShop, SHOPS } from '../data/shops';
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

  const renderFoodDetail = (food: FoodItem, statusId: FoodStatusId | null) => {
    const status = statusId ? FOOD_STATUSES[statusId] : null;
    const price = getEffectiveFoodPrice(food, statusId);
    const fullnessGain = Math.max(1, food.fullness + (status?.fullnessDelta ?? 0));
    const canAfford = money >= price;
    const disabled = buying || isFull || !canAfford;

    return (
      <div
        className="toy-card toy-card--amber stack-xs"
        role="region"
        aria-label={lang === 'zh' ? food.nameZh : food.nameEn}
        style={{ marginTop: 4 }}
      >
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
              {lang === 'zh' ? food.nameZh : food.nameEn}
            </h3>
            <div className="row-center" style={{ flexWrap: 'wrap', marginTop: 4 }}>
              <span className="pill pill--emerald">
                <Coins size={12} /> RM {price.toFixed(2)}
              </span>
              <span className="pill">
                <Utensils size={11} /> {t.shops.fullnessHint} +{fullnessGain}
              </span>
              {status && (
                <span
                  className="pill"
                  style={{
                    background: status.badgeColor,
                    color: '#fff',
                    borderColor: 'var(--espresso)',
                  }}
                >
                  {lang === 'zh' ? status.labelZh : status.labelEn}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            className="toy-btn toy-btn--ghost toy-btn--sm"
            style={{ minHeight: 30, padding: '2px 8px' }}
            onClick={() => setSelectedFoodId(null)}
          >
            {t.close}
          </button>
        </div>

        <div style={{ fontSize: '0.84rem', lineHeight: 1.4, color: 'var(--espresso)' }}>
          <strong style={{ color: 'var(--espresso-soft)', fontSize: '0.75rem', display: 'block' }}>
            {t.shops.ingredientsLabel}
          </strong>
          {lang === 'zh' ? food.ingredientsZh : food.ingredientsEn}
        </div>

        {status && (
          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--espresso-soft)' }}>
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
          className="toy-btn toy-btn--primary toy-btn--block"
          disabled={disabled}
          onClick={() => {
            onBuyFood(food, statusId, price);
            setSelectedFoodId(null);
          }}
        >
          {buying ? <span className="spinner" /> : <Check size={18} />}
          <span>
            {t.shops.buyBtn} • RM {price.toFixed(2)}
          </span>
        </button>
      </div>
    );
  };

  return (
    <div className="stack-sm">
      {/* Meal Slot + Go Toilet Row */}
      <div className="row-between" style={{ gap: 8 }}>
        <div className="meal-slot-row" style={{ flex: 1 }}>
          {(['breakfast', 'lunch', 'dinner'] as MealSlot[]).map((slot) => (
            <button
              key={slot}
              type="button"
              className={`meal-slot-btn ${mealSlot === slot ? 'meal-slot-btn--active' : ''}`}
              onClick={() => onMealSlotChange(slot)}
            >
              {slot === 'breakfast' ? '🌅' : slot === 'lunch' ? '☀️' : '🌇'}{' '}
              <span>{t.hud[slot]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Eaten strip + Remaining fullness */}
      <div className="toy-card toy-card--cream-dark stack-xs" style={{ padding: '8px 10px' }}>
        <div className="row-between">
          <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--espresso-soft)' }}>
            {lang === 'zh'
              ? `今日已吃 (${consumedFoods.length}) • 还能装 ${remainingFullness}`
              : `Eaten today (${consumedFoods.length}) • Room left: ${remainingFullness}`}
          </span>
          <button
            type="button"
            className={`toy-btn toy-btn--sm ${isFull ? 'toy-btn--danger' : 'toy-btn--amber'}`}
            onClick={onGoToilet}
            style={{ minHeight: 32, padding: '3px 11px', fontSize: '0.76rem' }}
          >
            🚽 {t.hud.goToilet}
          </button>
        </div>

        {consumedFoods.length > 0 && (
          <div className="eaten-strip">
            {consumedFoods.map((item, idx) => {
              const food = getFoodById(item.foodId);
              if (!food) return null;
              const status = item.statusId ? FOOD_STATUSES[item.statusId] : null;
              return (
                <span key={`${item.foodId}-${idx}`} className="pill" style={{ fontSize: '0.7rem' }}>
                  <span>{lang === 'zh' ? food.nameZh : food.nameEn}</span>
                  {status && (
                    <span
                      className="color-dot"
                      style={{ width: 8, height: 8, backgroundColor: status.badgeColor }}
                    />
                  )}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {isFull && (
        <div className="inline-alert inline-alert--warn">
          <Flame size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <div className="row-between" style={{ flex: 1 }}>
            <span>{t.shops.fullHint}</span>
            <button
              type="button"
              className="toy-btn toy-btn--danger toy-btn--sm"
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
          <div className="row-between">
            <h2 style={{ margin: 0, fontSize: '1.02rem' }}>{t.shops.pickShop}</h2>
            <span className="pill" style={{ fontSize: '0.7rem' }}>
              {lang === 'zh' ? '看描述・不透题' : 'No score spoilers!'}
            </span>
          </div>

          <div className="shop-grid">
            {SHOPS.map((shop) => (
              <button
                key={shop.id}
                type="button"
                className="shop-card"
                style={{ borderBottomColor: shop.accentColor }}
                onClick={() => handleOpenShop(shop.id)}
              >
                <span className="shop-card__emoji" aria-hidden="true">
                  {shop.emoji}
                </span>
                <span className="shop-card__name">
                  {lang === 'zh' ? shop.nameZh : shop.nameEn}
                </span>
                <span className="shop-card__tag">
                  {lang === 'zh' ? shop.taglineZh : shop.taglineEn}
                </span>
              </button>
            ))}
          </div>

          {/* Always-visible Free Plain Congee safety card */}
          <div
            className={`toy-card stack-xs ${lowMoney ? 'toy-card--amber' : 'toy-card--emerald'}`}
            style={{ padding: '10px 12px' }}
          >
            <div className="row-between" style={{ alignItems: 'center' }}>
              <div className="row-center" style={{ minWidth: 0 }}>
                <Soup size={22} style={{ flexShrink: 0, color: 'var(--espresso)' }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                    {lang === 'zh' ? FREE_PLAIN_CONGEE.nameZh : FREE_PLAIN_CONGEE.nameEn}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--espresso-soft)' }}>
                    {t.shops.congeeHint}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="toy-btn toy-btn--cream toy-btn--sm"
                disabled={buying || isFull}
                onClick={() =>
                  setSelectedFoodId((prev) =>
                    prev === FREE_PLAIN_CONGEE.id ? null : FREE_PLAIN_CONGEE.id,
                  )
                }
              >
                RM 0
              </button>
            </div>
            {selectedEntry?.food.id === FREE_PLAIN_CONGEE.id &&
              renderFoodDetail(FREE_PLAIN_CONGEE, null)}
          </div>

          <button
            type="button"
            className="toy-btn toy-btn--cream toy-btn--block"
            onClick={onGoToilet}
          >
            🌙 {t.shops.skipToNight}
          </button>
        </>
      ) : (
        /* Shop Menu View */
        <div className="stack-xs">
          <div className="row-between">
            <button
              type="button"
              className="toy-btn toy-btn--cream toy-btn--sm"
              onClick={handleBack}
            >
              <ArrowLeft size={15} />
              <span>{t.shops.backToStreet}</span>
            </button>
            <span
              className="pill"
              style={{ background: activeShop.accentColor, color: '#fff' }}
            >
              {activeShop.emoji} {lang === 'zh' ? activeShop.nameZh : activeShop.nameEn}
            </span>
          </div>

          {selectedEntry &&
            selectedEntry.food.id !== FREE_PLAIN_CONGEE.id &&
            renderFoodDetail(selectedEntry.food, selectedEntry.statusId)}

          <div className="stack-xs">
            {shopMenu.map(({ food, statusId }) => {
              const status = statusId ? FOOD_STATUSES[statusId] : null;
              const price = getEffectiveFoodPrice(food, statusId);
              const fullnessGain = Math.max(1, food.fullness + (status?.fullnessDelta ?? 0));
              const isSelected = selectedFoodId === food.id;
              const unaffordable = money < price;

              return (
                <button
                  key={food.id}
                  type="button"
                  className={`food-row ${isSelected ? 'food-row--selected' : ''}`}
                  style={{ opacity: unaffordable ? 0.68 : 1 }}
                  onClick={() => setSelectedFoodId(isSelected ? null : food.id)}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="row-center" style={{ flexWrap: 'wrap', gap: 5 }}>
                      <strong style={{ fontSize: '0.92rem' }}>
                        {lang === 'zh' ? food.nameZh : food.nameEn}
                      </strong>
                      {status && (
                        <span
                          className="pill"
                          style={{
                            background: status.badgeColor,
                            color: '#fff',
                            borderWidth: 1.5,
                            fontSize: '0.66rem',
                            padding: '2px 7px',
                          }}
                        >
                          {lang === 'zh' ? status.labelZh : status.labelEn}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: '0.74rem',
                        color: 'var(--espresso-soft)',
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
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--emerald)' }}>
                      RM {price.toFixed(2)}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--espresso-muted)' }}>
                      +{fullnessGain} {lang === 'zh' ? '饱' : 'fill'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
