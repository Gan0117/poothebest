-- PooTheBest: Persist daily meals server-side and enforce server-authoritative stool evaluation.
-- Fixes audit Should Fix #5 (mid-day consumedFoods persistence) and #6 (anti-cheat stool evaluation).

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

alter table public.profiles
  add column if not exists daily_meals jsonb not null default '[]'::jsonb;

-- 1. Private food & status catalogs (mirror src/data/shops.ts & src/data/foodStatuses.ts)

create table if not exists private.food_catalog (
  id text primary key,
  shop_id text not null,
  price_rm numeric(10,2) not null check (price_rm >= 0),
  fullness int not null check (fullness > 0),
  category text not null check (category in ('main', 'side', 'drink', 'snack')),
  fiber int not null,
  hydration int not null,
  fat int not null,
  spice int not null,
  hygiene int not null,
  processed int not null,
  color_tag text null check (color_tag in ('green', 'dark', 'pale'))
);

create table if not exists private.food_status_catalog (
  id text primary key,
  price_multiplier numeric(6,3) not null check (price_multiplier >= 0),
  fullness_delta int not null,
  fiber_delta int not null,
  hydration_delta int not null,
  fat_delta int not null,
  spice_delta int not null,
  hygiene_delta int not null,
  processed_delta int not null
);

revoke all on table private.food_catalog from public, anon, authenticated;
revoke all on table private.food_status_catalog from public, anon, authenticated;

insert into private.food_catalog (
  id, shop_id, price_rm, fullness, category, fiber, hydration, fat, spice, hygiene, processed, color_tag
) values
  ('free_plain_congee',       'fallback',     0.00,  35, 'main',  10, 28,  2,  0, 92,  4, null),
  -- Mamak (7)
  ('mamak_mi_goreng',         'mamak',        7.50,  42, 'main',   9, 10, 22, 18, 72, 24, null),
  ('mamak_roti_canai',        'mamak',        3.00,  28, 'main',   8,  8, 18, 12, 76, 18, null),
  ('mamak_ayam_tandoori',     'mamak',       12.00,  38, 'main',   6, 10, 16, 22, 78,  8, null),
  ('mamak_nasi_kandar',       'mamak',       11.50,  52, 'main',  11, 12, 24, 26, 68, 18, null),
  ('mamak_thosai',            'mamak',        4.50,  30, 'main',  16, 14,  7,  8, 85,  4, null),
  ('mamak_milo_ais',          'mamak',        4.00,  14, 'drink',  3, 18, 10,  0, 80, 28, 'dark'),
  ('mamak_teh_tarik',         'mamak',        3.00,  12, 'drink',  0, 18,  8,  0, 78, 22, 'dark'),
  -- Chicken Rice Shop (6)
  ('cr_roasted_chicken_rice', 'chicken_rice', 8.50,  44, 'main',   9, 14, 14,  4, 84,  8, null),
  ('cr_char_siew_rice',       'chicken_rice', 9.00,  44, 'main',   5, 10, 20,  2, 80, 18, null),
  ('cr_siew_yoke_rice',       'chicken_rice',10.00,  46, 'main',   5,  9, 28,  6, 78, 16, null),
  ('cr_braised_egg_tofu',     'chicken_rice', 3.50,  18, 'side',   6, 12,  7,  2, 86,  6, null),
  ('cr_herbal_tea',           'chicken_rice', 3.00,  10, 'drink',  4, 28,  0,  0, 90,  4, null),
  ('cr_bean_sprouts',         'chicken_rice', 4.50,  16, 'side',  18, 18,  4,  1, 88,  2, 'green'),
  -- Chap Fan (7)
  ('cf_white_rice',           'chap_fan',     2.00,  24, 'side',   4, 10,  1,  0, 88,  6, null),
  ('cf_kangkong',             'chap_fan',     3.50,  16, 'side',  22, 16,  7, 10, 84,  4, 'green'),
  ('cf_eggplant',             'chap_fan',     3.50,  18, 'side',  14, 14, 10,  4, 82,  6, null),
  ('cf_sweet_sour_pork',      'chap_fan',     6.50,  28, 'main',   5,  6, 22,  2, 76, 18, null),
  ('cf_fried_enoki',          'chap_fan',     4.00,  18, 'side',  10,  2, 18,  3, 74, 18, null),
  ('cf_fried_chicken',        'chap_fan',     6.00,  30, 'main',   1,  4, 26,  6, 72, 22, null),
  ('cf_steamed_egg',          'chap_fan',     3.00,  16, 'side',   2, 20,  6,  0, 88,  3, null),
  -- 66 Speedmart (7)
  ('sm_potato_chips',         'speedmart',    4.50,  18, 'snack',  3,  1, 22,  4, 76, 34, null),
  ('sm_cup_noodles',          'speedmart',    3.50,  32, 'main',   2,  8, 18, 14, 66, 38, null),
  ('sm_chocolate_biscuits',   'speedmart',    4.00,  16, 'snack',  2,  1, 18,  0, 80, 36, 'dark'),
  ('sm_soft_drink',           'speedmart',    2.80,  10, 'drink',  0,  8,  0,  0, 84, 32, 'dark'),
  ('sm_milk',                 'speedmart',    4.20,  16, 'drink',  0, 22, 12,  0, 84, 12, 'pale'),
  ('sm_mineral_water',        'speedmart',    1.50,   6, 'drink',  0, 34,  0,  0, 98,  0, null),
  ('sm_banana',               'speedmart',    2.00,  14, 'snack', 15, 14,  1,  0, 92,  0, null),
  -- Western Restaurant (6)
  ('w_grilled_chicken_chop',  'western',     14.50,  46, 'main',  10, 12, 14, 10, 86,  8, null),
  ('w_fish_and_chips',        'western',     15.00,  48, 'main',   5,  5, 28,  2, 78, 22, null),
  ('w_caesar_salad',          'western',     10.50,  24, 'side',  22, 20,  9,  1, 90,  4, 'green'),
  ('w_carbonara',             'western',     13.50,  44, 'main',   4,  8, 28,  3, 80, 20, 'pale'),
  ('w_mushroom_soup',         'western',      7.00,  20, 'side',   8, 24, 14,  1, 86, 10, 'pale'),
  ('w_iced_lemon_tea',        'western',      4.50,  10, 'drink',  2, 26,  0,  0, 90, 10, null),
  -- Japanese Restaurant (6)
  ('jp_salmon_don',           'japanese',    16.50,  40, 'main',   8, 18, 13,  2, 88,  4, null),
  ('jp_tonkotsu_ramen',       'japanese',    15.50,  48, 'main',   6, 22, 22,  6, 82, 16, null),
  ('jp_katsu_curry',          'japanese',    14.00,  48, 'main',   9, 12, 22,  9, 82, 14, null),
  ('jp_edamame_miso',         'japanese',     6.50,  18, 'side',  20, 24,  4,  0, 94,  3, 'green'),
  ('jp_matcha',               'japanese',     4.50,   8, 'drink',  6, 28,  0,  0, 96,  2, 'green'),
  ('jp_natto_rice',           'japanese',     8.50,  32, 'main',  24, 14,  5,  1, 90,  2, null)
on conflict (id) do update set
  shop_id = excluded.shop_id,
  price_rm = excluded.price_rm,
  fullness = excluded.fullness,
  category = excluded.category,
  fiber = excluded.fiber,
  hydration = excluded.hydration,
  fat = excluded.fat,
  spice = excluded.spice,
  hygiene = excluded.hygiene,
  processed = excluded.processed,
  color_tag = excluded.color_tag;

insert into private.food_status_catalog (
  id, price_multiplier, fullness_delta, fiber_delta, hydration_delta, fat_delta, spice_delta, hygiene_delta, processed_delta
) values
  ('fresh',        1.000,  0,  2,  3,  0,  0,  15, -5),
  ('extra_spicy',  1.050,  2,  0, -4,  5, 35,  -5,  0),
  ('extra_oily',   1.000, 10,  0, -3, 28,  0,  -6,  8),
  ('near_expiry',  0.500,  0, -2, -2,  5,  0, -42, 18),
  ('boss_special', 1.100,  5, 10,  6,  0,  3,  10, -4),
  ('overnight',    0.800, -2, -1, -5,  4,  0, -22, 12)
on conflict (id) do update set
  price_multiplier = excluded.price_multiplier,
  fullness_delta = excluded.fullness_delta,
  fiber_delta = excluded.fiber_delta,
  hydration_delta = excluded.hydration_delta,
  fat_delta = excluded.fat_delta,
  spice_delta = excluded.spice_delta,
  hygiene_delta = excluded.hygiene_delta,
  processed_delta = excluded.processed_delta;

-- 2. Atomic buy_food RPC (persists daily_meals + deducts authoritative price)

create or replace function public.buy_food(
  p_food_id text,
  p_status_id text default null,
  p_meal_slot text default 'breakfast'
)
returns public.profiles
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_food private.food_catalog;
  v_status private.food_status_catalog;
  v_status_id text;
  v_has_status boolean := false;
  v_price numeric(10,2);
  v_congee_count int := 0;
  v_current_fullness int := 0;
  v_max_fullness int := 100;
  v_has_fullness_buff boolean := false;
  v_meal_entry jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_meal_slot not in ('breakfast', 'lunch', 'dinner') then
    raise exception 'Invalid meal_slot value' using errcode = '22023';
  end if;

  select * into v_food
  from private.food_catalog
  where id = p_food_id;

  if not found then
    raise exception 'Unknown food item' using errcode = '22023';
  end if;

  v_status_id := case
    when p_food_id = 'free_plain_congee' then null
    else nullif(trim(coalesce(p_status_id, '')), '')
  end;

  if v_status_id is not null then
    select * into v_status
    from private.food_status_catalog
    where id = v_status_id;

    if not found then
      raise exception 'Invalid food status' using errcode = '22023';
    end if;

    if (v_food.category = 'drink' or v_food.id = 'sm_chocolate_biscuits')
       and v_status_id in ('extra_spicy', 'extra_oily') then
      raise exception 'Invalid status modifier for this food item' using errcode = '22023';
    end if;
    v_has_status := true;
  end if;

  select * into v_profile
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  -- Enforce max 1 free plain congee per day
  if v_food.id = 'free_plain_congee' then
    select count(*)::int into v_congee_count
    from jsonb_array_elements(coalesce(v_profile.daily_meals, '[]'::jsonb)) as elem
    where elem->>'foodId' = 'free_plain_congee';

    if v_congee_count >= 1 then
      raise exception 'Max 1 free plain congee per day' using errcode = '22023';
    end if;
  end if;

  -- Compute active max fullness & current fullness
  select exists (
    select 1
    from public.rankings
    where user_id = v_uid
      and passive_effect_code = 'max_fullness_plus_10'
  ) into v_has_fullness_buff;

  v_max_fullness := (case when v_profile.debuff_af1_max_fullness then 70 else 100 end)
    + (case when v_has_fullness_buff then 10 else 0 end);

  select coalesce(sum(greatest(1, f.fullness + coalesce(s.fullness_delta, 0))), 0)::int
  into v_current_fullness
  from jsonb_array_elements(coalesce(v_profile.daily_meals, '[]'::jsonb)) as elem
  join private.food_catalog f on f.id = elem->>'foodId'
  left join private.food_status_catalog s on s.id = nullif(elem->>'statusId', '');

  if v_current_fullness >= v_max_fullness then
    raise exception 'Stomach is already full' using errcode = '22023';
  end if;

  v_price := case
    when v_food.price_rm <= 0 then 0.00
    else round(v_food.price_rm * (case when v_has_status then v_status.price_multiplier else 1.000 end), 2)
  end;

  if v_profile.money < v_price then
    raise exception 'Insufficient funds' using errcode = '22023';
  end if;

  v_meal_entry := jsonb_build_object(
    'foodId', v_food.id,
    'shopId', v_food.shop_id,
    'statusId', v_status_id,
    'pricePaid', v_price,
    'mealSlot', p_meal_slot
  );

  update public.profiles
  set money = money - v_price,
      daily_meals = coalesce(daily_meals, '[]'::jsonb) || jsonb_build_array(v_meal_entry),
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

revoke all on function public.buy_food(text, text, text) from public, anon;
grant execute on function public.buy_food(text, text, text) to authenticated;

-- 3. Private server-authoritative stool evaluator (mirrors src/engine/nutrition.ts & src/data/stoolEffects.ts)

create or replace function private.evaluate_server_stool(
  p_uid uuid,
  p_profile public.profiles,
  p_minigame_stats jsonb
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, private
as $$
declare
  v_active_code text := null;
  v_active_val numeric := 0;
  v_shielded boolean := false;
  v_prev_af2 boolean := coalesce(p_profile.debuff_af2_constipation, false);
  v_meals jsonb := coalesce(p_profile.daily_meals, '[]'::jsonb);

  v_count int := 0;
  v_fiber numeric := 0;
  v_hydration numeric := 0;
  v_fat numeric := 0;
  v_spice numeric := 0;
  v_processed numeric := 0;
  v_hygiene_sum numeric := 0;
  v_hygiene int := 80;
  v_min_hygiene int := 80;
  v_total_fullness int := 0;
  v_green_count int := 0;
  v_dark_count int := 0;
  v_pale_count int := 0;
  v_overnight_count int := 0;

  v_rec record;
  v_item_hygiene int;

  v_under_sec numeric := 0;
  v_perfect_sec numeric := 0;
  v_over_sec numeric := 0;
  v_total_sec numeric := 0;
  v_hem_count int := 0;
  v_hem_triggered boolean := false;
  v_final_zone numeric := 0.16;
  v_under_ratio numeric := 0;
  v_perfect_ratio numeric := 0;
  v_over_ratio numeric := 0;

  v_af1 boolean := false;
  v_af2 boolean := false;
  v_avg_floor int := 50;
  v_single_floor int := 24;
  v_spice_bomb int := 95;
  v_combo_spice int := 75;
  v_combo_fat int := 65;

  v_transit numeric := 4.0;
  v_bristol int := 2;
  v_earns_gold boolean := false;
  v_color text := 'brown';

  v_raw_score numeric := 0;
  v_health_score int := 0;

  -- Passive roll weights
  v_w_h3 int := 20;
  v_w_fb5 int := 20;
  v_w_fib int := 18;
  v_w_mf int := 18;
  v_w_fb8 int := 8;
  v_w_pz int := 8;
  v_w_disc int := 8;
  v_w_shld int := 8;
  v_w_h5 int := 2;
  v_w_total int := 0;
  v_roll numeric := 0;
  v_acc int := 0;
  v_picked_code text := 'health_plus_3';
  v_picked_val numeric := 3;
begin
  -- Look up active ranked passive buff
  select r.passive_effect_code, r.passive_effect_value
    into v_active_code, v_active_val
  from public.rankings r
  where r.user_id = p_uid;

  v_shielded := (v_active_code = 'af1_shield');

  -- Sanitize minigame stats
  if p_minigame_stats is not null and jsonb_typeof(p_minigame_stats) = 'object' then
    v_under_sec := greatest(0, least(10, coalesce(nullif(p_minigame_stats->>'underSec', '')::numeric, 0)));
    v_perfect_sec := greatest(0, least(10, coalesce(nullif(p_minigame_stats->>'perfectSec', '')::numeric, 0)));
    v_over_sec := greatest(0, least(10, coalesce(nullif(p_minigame_stats->>'overSec', '')::numeric, 0)));
    v_hem_count := greatest(0, least(20, coalesce(nullif(p_minigame_stats->>'hemorrhoidCount', '')::int, 0)));
    v_final_zone := greatest(0.06, least(0.30, coalesce(nullif(p_minigame_stats->>'finalPerfectZoneWidth', '')::numeric, 0.16)));
  end if;
  v_hem_triggered := (v_hem_count > 0);
  v_total_sec := v_under_sec + v_perfect_sec + v_over_sec;
  if v_total_sec <= 0 then
    v_under_ratio := 1;
    v_perfect_ratio := 0;
    v_over_ratio := 0;
  else
    v_under_ratio := v_under_sec / v_total_sec;
    v_perfect_ratio := v_perfect_sec / v_total_sec;
    v_over_ratio := v_over_sec / v_total_sec;
  end if;

  -- Aggregate nutrition from authoritative daily_meals
  if jsonb_typeof(v_meals) = 'array' and jsonb_array_length(v_meals) > 0 then
    v_min_hygiene := 100;
    for v_rec in
      select
        f.fullness,
        f.fiber,
        f.hydration,
        f.fat,
        f.spice,
        f.hygiene,
        f.processed,
        f.color_tag,
        nullif(elem->>'statusId', '') as status_id,
        coalesce(s.fullness_delta, 0) as fullness_delta,
        coalesce(s.fiber_delta, 0) as fiber_delta,
        coalesce(s.hydration_delta, 0) as hydration_delta,
        coalesce(s.fat_delta, 0) as fat_delta,
        coalesce(s.spice_delta, 0) as spice_delta,
        coalesce(s.hygiene_delta, 0) as hygiene_delta,
        coalesce(s.processed_delta, 0) as processed_delta
      from jsonb_array_elements(v_meals) as elem
      join private.food_catalog f on f.id = elem->>'foodId'
      left join private.food_status_catalog s on s.id = nullif(elem->>'statusId', '')
    loop
      v_count := v_count + 1;
      v_total_fullness := v_total_fullness + greatest(1, v_rec.fullness + v_rec.fullness_delta);
      v_fiber := v_fiber + greatest(0, v_rec.fiber + v_rec.fiber_delta);
      v_hydration := v_hydration + greatest(0, v_rec.hydration + v_rec.hydration_delta);
      v_fat := v_fat + greatest(0, v_rec.fat + v_rec.fat_delta);
      v_spice := v_spice + greatest(0, v_rec.spice + v_rec.spice_delta);
      v_processed := v_processed + greatest(0, v_rec.processed + v_rec.processed_delta);
      v_item_hygiene := greatest(0, least(100, v_rec.hygiene + v_rec.hygiene_delta));
      v_hygiene_sum := v_hygiene_sum + v_item_hygiene;
      v_min_hygiene := least(v_min_hygiene, v_item_hygiene);

      if v_rec.color_tag = 'green' then v_green_count := v_green_count + 1; end if;
      if v_rec.color_tag = 'dark' then v_dark_count := v_dark_count + 1; end if;
      if v_rec.color_tag = 'pale' then v_pale_count := v_pale_count + 1; end if;
      if v_rec.status_id = 'overnight' then v_overnight_count := v_overnight_count + 1; end if;
    end loop;
  end if;

  if v_count = 0 then
    v_hygiene := 80;
    v_min_hygiene := 80;
  else
    v_hygiene := floor((v_hygiene_sum / v_count::numeric) + 0.5)::int;
    if v_active_code = 'fiber_boost_10pct' then
      v_fiber := round((v_fiber * (1 + v_active_val / 100.0))::numeric, 1);
    end if;
  end if;

  -- AF1 check
  if v_count > 0 then
    if v_shielded then
      v_avg_floor := 38;
      v_single_floor := 12;
      v_spice_bomb := 120;
      v_combo_spice := 95;
      v_combo_fat := 85;
    end if;
    v_af1 := (v_hygiene < v_avg_floor)
      or (v_min_hygiene <= v_single_floor)
      or (v_spice >= v_spice_bomb)
      or (v_spice >= v_combo_spice and v_fat >= v_combo_fat);
  else
    v_af1 := false;
  end if;

  -- AF2 check
  v_af2 := (v_count = 0) or (v_fiber < 28);

  -- Color variant
  if v_hem_triggered or v_spice >= 65 then
    v_color := 'red';
  elsif v_green_count >= 2 or (v_green_count >= 1 and v_fat < 45 and v_spice < 35) then
    v_color := 'green';
  elsif v_fat >= 52 then
    v_color := 'yellow';
  elsif v_dark_count >= 2 or (v_dark_count >= 1 and v_overnight_count >= 1) or v_overnight_count >= 2 then
    v_color := 'dark';
  elsif v_pale_count >= 2 and v_fiber < 28 and v_spice < 20 then
    v_color := 'pale';
  else
    v_color := 'brown';
  end if;

  -- Bristol type
  if v_count = 0 then
    v_bristol := case when v_prev_af2 then 1 else 2 end;
  else
    v_transit := 4.0;
    if v_fiber < 14 then v_transit := v_transit - 1.7;
    elsif v_fiber < 28 then v_transit := v_transit - 1.0;
    elsif v_fiber > 58 then v_transit := v_transit + 0.45;
    end if;

    if v_hydration < 24 then v_transit := v_transit - 1.1;
    elsif v_hydration < 42 then v_transit := v_transit - 0.5;
    elsif v_hydration > 90 then v_transit := v_transit + 0.25;
    end if;

    if v_processed >= 50 then v_transit := v_transit - 0.9;
    elsif v_processed >= 30 then v_transit := v_transit - 0.45;
    end if;

    if v_fat >= 68 then v_transit := v_transit + 1.7;
    elsif v_fat >= 46 then v_transit := v_transit + 1.0;
    elsif v_fat >= 35 then v_transit := v_transit + 0.35;
    end if;

    if v_spice >= 65 then v_transit := v_transit + 1.7;
    elsif v_spice >= 38 then v_transit := v_transit + 0.95;
    elsif v_spice >= 24 then v_transit := v_transit + 0.35;
    end if;

    if v_hygiene < 70 then v_transit := v_transit + 0.45; end if;
    if v_total_fullness < 50 then v_transit := v_transit - 0.8; end if;
    if v_prev_af2 then v_transit := v_transit - 1.0; end if;

    if v_under_ratio >= 0.45 then v_transit := v_transit - 1.0;
    elsif v_over_ratio >= 0.4 and not v_af1 then v_transit := v_transit + 0.6;
    end if;

    if v_hem_count >= 1 and not v_af1 then v_transit := v_transit + 0.35; end if;

    if v_perfect_ratio >= 0.72 and not v_af1 then
      v_transit := v_transit + (4.0 - v_transit) * 0.15;
    end if;

    if v_af1 then
      if v_hygiene < 28 or (v_spice >= 80 and v_fat >= 60) or v_spice >= 105 then
        v_transit := greatest(v_transit, 6.7);
      else
        v_transit := greatest(v_transit, 6.0);
      end if;
    end if;

    v_bristol := greatest(1, least(7, floor(v_transit + 0.5)::int));

    -- Hard gate for Bristol Type 4 (Gold Standard)
    if v_bristol = 4 then
      v_earns_gold := v_fiber >= 28
        and v_hydration >= 38
        and v_fat <= 42
        and v_spice <= 25
        and v_processed <= 35
        and v_hygiene >= 75
        and v_perfect_ratio >= 0.55
        and not v_hem_triggered
        and not v_prev_af2
        and not v_af1
        and v_total_fullness >= 50;

      if not v_earns_gold then
        if v_fiber < 28 or v_hydration < 38 or v_total_fullness < 50 or v_prev_af2 or v_under_ratio > v_over_ratio then
          v_bristol := 3;
        else
          v_bristol := 5;
        end if;
      end if;
    end if;
  end if;

  -- Health score
  v_raw_score := case v_bristol
    when 1 then 14
    when 2 then 30
    when 3 then 52
    when 4 then 64
    when 5 then 48
    when 6 then 22
    else 8
  end;

  v_raw_score := v_raw_score + floor(v_perfect_ratio * 18 + 0.5);
  v_raw_score := v_raw_score - least(24, v_hem_count * 8);
  if v_under_ratio >= 0.4 then v_raw_score := v_raw_score - 6; end if;
  if v_over_ratio >= 0.35 then v_raw_score := v_raw_score - 5; end if;

  v_raw_score := v_raw_score + (case v_color
    when 'brown' then 2
    when 'green' then 1
    when 'yellow' then -2
    when 'pale' then -4
    when 'red' then -5
    else -3
  end);

  if v_hygiene >= 85 then v_raw_score := v_raw_score + 5; end if;
  if v_hygiene < 68 then v_raw_score := v_raw_score - 6; end if;
  if v_fiber >= 30 and v_fiber <= 55 then v_raw_score := v_raw_score + 5; end if;
  if v_hydration >= 45 then v_raw_score := v_raw_score + 4; end if;
  if v_fat <= 30 and v_spice <= 20 and v_processed <= 25 then v_raw_score := v_raw_score + 4; end if;
  if v_processed >= 45 then v_raw_score := v_raw_score - 8; end if;
  if v_fat >= 55 then v_raw_score := v_raw_score - 7; end if;
  if v_total_fullness < 50 then v_raw_score := v_raw_score - 10; end if;
  if v_af1 then v_raw_score := v_raw_score - 14; end if;
  if v_prev_af2 then v_raw_score := v_raw_score - 8; end if;

  if v_active_code in ('health_plus_3', 'health_plus_5') then
    v_raw_score := v_raw_score + v_active_val;
  end if;

  v_health_score := greatest(0, least(100, floor(v_raw_score + 0.5)::int));

  -- Server-side passive effect roll (mirrors src/data/stoolEffects.ts)
  if v_bristol = 4 and v_health_score >= 85 then
    v_w_h5 := v_w_h5 + 24;
    v_w_fb8 := v_w_fb8 + 16;
    v_w_pz := v_w_pz + 12;
    v_w_disc := v_w_disc + 10;
  elsif v_health_score >= 70 then
    v_w_h5 := v_w_h5 + 8;
    v_w_fb8 := v_w_fb8 + 10;
    v_w_pz := v_w_pz + 8;
    v_w_disc := v_w_disc + 8;
  elsif v_health_score < 40 then
    v_w_h5 := 1;
    v_w_shld := v_w_shld + 10;
    v_w_fib := v_w_fib + 12;
  end if;

  if v_color = 'green' then
    v_w_fib := v_w_fib + 18;
    v_w_shld := v_w_shld + 10;
  elsif v_color = 'red' then
    v_w_shld := v_w_shld + 20;
    v_w_disc := v_w_disc + 10;
  elsif v_color = 'dark' then
    v_w_disc := v_w_disc + 14;
    v_w_shld := v_w_shld + 10;
  elsif v_color in ('yellow', 'pale') then
    v_w_mf := v_w_mf + 14;
    v_w_fb5 := v_w_fb5 + 10;
  end if;

  v_w_total := v_w_h3 + v_w_fb5 + v_w_fib + v_w_mf + v_w_fb8 + v_w_pz + v_w_disc + v_w_shld + v_w_h5;
  v_roll := random() * v_w_total;

  v_acc := v_w_h3;
  if v_roll <= v_acc then v_picked_code := 'health_plus_3'; v_picked_val := 3;
  elsif v_roll <= (v_acc + v_w_fb5) then v_picked_code := 'flush_bonus_5pct'; v_picked_val := 5;
  elsif v_roll <= (v_acc + v_w_fb5 + v_w_fib) then v_picked_code := 'fiber_boost_10pct'; v_picked_val := 10;
  elsif v_roll <= (v_acc + v_w_fb5 + v_w_fib + v_w_mf) then v_picked_code := 'max_fullness_plus_10'; v_picked_val := 10;
  elsif v_roll <= (v_acc + v_w_fb5 + v_w_fib + v_w_mf + v_w_fb8) then v_picked_code := 'flush_bonus_8pct'; v_picked_val := 8;
  elsif v_roll <= (v_acc + v_w_fb5 + v_w_fib + v_w_mf + v_w_fb8 + v_w_pz) then v_picked_code := 'perfect_zone_plus_6pct'; v_picked_val := 6;
  elsif v_roll <= (v_acc + v_w_fb5 + v_w_fib + v_w_mf + v_w_fb8 + v_w_pz + v_w_disc) then v_picked_code := 'appraisal_discount_15pct'; v_picked_val := 15;
  elsif v_roll <= (v_acc + v_w_fb5 + v_w_fib + v_w_mf + v_w_fb8 + v_w_pz + v_w_disc + v_w_shld) then v_picked_code := 'af1_shield'; v_picked_val := 1;
  else v_picked_code := 'health_plus_5'; v_picked_val := 5;
  end if;

  return jsonb_build_object(
    'bristol_type', v_bristol,
    'color_variant', v_color,
    'health_score', v_health_score,
    'af1_triggered', v_af1,
    'af2_triggered', v_af2,
    'passive_effect_code', v_picked_code,
    'passive_effect_value', v_picked_val,
    'sanitized_minigame_stats', jsonb_build_object(
      'underSec', round(v_under_sec, 2),
      'perfectSec', round(v_perfect_sec, 2),
      'overSec', round(v_over_sec, 2),
      'hemorrhoidCount', v_hem_count,
      'hemorrhoidTriggered', v_hem_triggered,
      'finalPerfectZoneWidth', round(v_final_zone, 4)
    )
  );
end;
$$;

revoke all on function private.evaluate_server_stool(uuid, public.profiles, jsonb) from public, anon, authenticated;

-- 4. Harden complete_day_stool (same 16-param signature, ignores client-forged scores & meals)

create or replace function public.complete_day_stool(
  p_day_number int,
  p_bristol_type int,
  p_color_variant text,
  p_health_score int,
  p_minigame_stats jsonb,
  p_meals_summary jsonb,
  p_af1_triggered boolean,
  p_af2_triggered boolean,
  p_action_taken text,
  p_flush_earnings numeric,
  p_appraisal_fee numeric,
  p_critique_en text,
  p_critique_zh text,
  p_passive_effect_code text,
  p_passive_effect_value numeric,
  p_store_in_bag boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_record public.stool_records;
  v_eval jsonb;
  v_bristol_type int;
  v_color_variant text;
  v_health_score int;
  v_af1 boolean;
  v_af2 boolean;
  v_passive_code text;
  v_passive_val numeric(10,2);
  v_sanitized_stats jsonb;
  v_meals jsonb;
  v_flush_earnings numeric(10,2);
  v_appraisal_fee numeric(10,2);
  v_new_money numeric(10,2);
  v_in_bag boolean;
  v_bag_count int;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_action_taken not in ('flushed', 'appraised', 'stored') then
    raise exception 'Invalid action_taken value' using errcode = '22023';
  end if;

  select * into v_profile
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  if p_day_number <> v_profile.current_day then
    raise exception 'Day mismatch: expected %, got %', v_profile.current_day, p_day_number
      using errcode = '22023';
  end if;

  v_in_bag := (p_action_taken = 'stored')
    or (p_action_taken = 'appraised' and coalesce(p_store_in_bag, false));

  if v_in_bag then
    select count(*) into v_bag_count
    from public.stool_records
    where user_id = v_uid and in_bag = true;

    if v_bag_count >= v_profile.bag_capacity then
      raise exception 'Container is full' using errcode = '22023';
    end if;
  end if;

  -- Server-authoritative stool evaluation from persisted profiles.daily_meals
  v_meals := coalesce(v_profile.daily_meals, '[]'::jsonb);
  v_eval := private.evaluate_server_stool(v_uid, v_profile, p_minigame_stats);
  v_bristol_type := (v_eval->>'bristol_type')::int;
  v_color_variant := v_eval->>'color_variant';
  v_health_score := (v_eval->>'health_score')::int;
  v_af1 := (v_eval->>'af1_triggered')::boolean;
  v_af2 := (v_eval->>'af2_triggered')::boolean;
  v_passive_code := v_eval->>'passive_effect_code';
  v_passive_val := (v_eval->>'passive_effect_value')::numeric(10,2);
  v_sanitized_stats := v_eval->'sanitized_minigame_stats';

  if p_action_taken = 'flushed' then
    v_appraisal_fee := 0;
    v_flush_earnings := public.compute_server_flush_earnings(v_uid, v_bristol_type, v_health_score);
    v_new_money := v_profile.money + v_flush_earnings;
    v_in_bag := false;
  elsif p_action_taken = 'appraised' then
    v_flush_earnings := 0;
    v_appraisal_fee := public.compute_server_appraisal_fee(v_uid);
    if v_profile.money < v_appraisal_fee then
      raise exception 'Insufficient funds for appraisal' using errcode = '22023';
    end if;
    v_new_money := v_profile.money - v_appraisal_fee;
  else
    v_flush_earnings := 0;
    v_appraisal_fee := 0;
    v_new_money := v_profile.money;
    v_in_bag := true;
  end if;

  insert into public.stool_records (
    user_id,
    day_number,
    bristol_type,
    color_variant,
    health_score,
    minigame_stats,
    meals_summary,
    af1_triggered,
    af2_triggered,
    action_taken,
    flush_earnings,
    appraisal_fee,
    critique_en,
    critique_zh,
    passive_effect_code,
    passive_effect_value,
    in_bag
  )
  values (
    v_uid,
    v_profile.current_day,
    v_bristol_type,
    v_color_variant,
    v_health_score,
    v_sanitized_stats,
    v_meals,
    v_af1,
    v_af2,
    p_action_taken,
    v_flush_earnings,
    v_appraisal_fee,
    left(coalesce(p_critique_en, ''), 800),
    left(coalesce(p_critique_zh, ''), 800),
    v_passive_code,
    v_passive_val,
    v_in_bag
  )
  returning * into v_record;

  update public.profiles
  set money = v_new_money,
      current_day = current_day + 1,
      daily_meals = '[]'::jsonb,
      debuff_af1_max_fullness = v_af1,
      debuff_af2_constipation = v_af2,
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return jsonb_build_object(
    'record', to_jsonb(v_record),
    'profile', to_jsonb(v_profile)
  );
end;
$$;

revoke all on function public.complete_day_stool(int, int, text, int, jsonb, jsonb, boolean, boolean, text, numeric, numeric, text, text, text, numeric, boolean) from public, anon;
grant execute on function public.complete_day_stool(int, int, text, int, jsonb, jsonb, boolean, boolean, text, numeric, numeric, text, text, text, numeric, boolean) to authenticated;
