-- PooTheBest: Uncapped multi-factor scoring engine + atomic retention reward RPCs.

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
  v_healthy_streak int := coalesce(p_profile.healthy_stool_streak, 0);
  v_meals jsonb := coalesce(p_profile.daily_meals, '[]'::jsonb);

  v_count int := 0;
  v_fiber numeric := 0;
  v_protein numeric := 0;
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

  v_unique_foods text[] := '{}'::text[];
  v_unique_shops text[] := '{}'::text[];
  v_unique_veggies text[] := '{}'::text[];
  v_has_main boolean := false;
  v_has_side boolean := false;
  v_has_drink boolean := false;
  v_gourmet_count int := 0;
  v_dup_count int := 0;
  v_veggie_ids text[] := array[
    'cf_kangkong', 'cf_eggplant', 'cf_garlic_broccoli', 'cf_bitter_gourd_egg', 'cf_stirfry_choy_sum',
    'cr_bean_sprouts', 'cr_oyster_kailan', 'cr_watercress_soup',
    'mamak_rojak_buah', 'mamak_sayur_dhal',
    'sm_banana', 'sm_cut_papaya', 'sm_roasted_seaweed',
    'w_caesar_salad', 'w_roasted_veggie_medley', 'w_avocado_quinoa_bowl',
    'jp_edamame_miso', 'jp_seaweed_salad', 'jp_kinpira_lotus'
  ];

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
  select r.passive_effect_code, r.passive_effect_value
    into v_active_code, v_active_val
  from public.rankings r
  where r.user_id = p_uid;

  v_shielded := (v_active_code = 'af1_shield');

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

  if jsonb_typeof(v_meals) = 'array' and jsonb_array_length(v_meals) > 0 then
    v_min_hygiene := 100;
    for v_rec in
      select
        f.id as food_id,
        f.shop_id,
        f.category,
        f.fullness,
        f.fiber,
        f.protein,
        f.hydration,
        f.fat,
        f.spice,
        f.hygiene,
        f.processed,
        f.color_tag,
        nullif(elem->>'statusId', '') as status_id,
        coalesce(s.fullness_delta, 0) as fullness_delta,
        coalesce(s.fiber_delta, 0) as fiber_delta,
        coalesce(s.protein_delta, 0) as protein_delta,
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
      v_protein := v_protein + greatest(0, v_rec.protein + v_rec.protein_delta);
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

      if not (v_rec.food_id = any(v_unique_foods)) then
        v_unique_foods := array_append(v_unique_foods, v_rec.food_id);
      end if;
      if v_rec.shop_id <> 'fallback' and not (v_rec.shop_id = any(v_unique_shops)) then
        v_unique_shops := array_append(v_unique_shops, v_rec.shop_id);
      end if;
      if v_rec.food_id = any(v_veggie_ids) and not (v_rec.food_id = any(v_unique_veggies)) then
        v_unique_veggies := array_append(v_unique_veggies, v_rec.food_id);
      end if;
      if v_rec.category = 'main' then v_has_main := true;
      elsif v_rec.category = 'side' then v_has_side := true;
      elsif v_rec.category = 'drink' then v_has_drink := true;
      end if;
      if v_rec.status_id in ('fresh', 'boss_special') then
        v_gourmet_count := v_gourmet_count + 1;
      end if;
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

  v_af2 := (v_count = 0) or (v_fiber < 28);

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

  if v_count = 0 then
    v_bristol := case when v_prev_af2 then 1 else 2 end;
  else
    v_transit := 4.0;
    if v_fiber < 14 then v_transit := v_transit - 1.7;
    elsif v_fiber < 28 then v_transit := v_transit - 1.0;
    elsif v_fiber > 58 then v_transit := v_transit + 0.45;
    end if;

    if v_protein >= 55 and v_fiber < 28 then v_transit := v_transit - 0.85;
    elsif v_protein >= 40 and v_fiber < 24 then v_transit := v_transit - 0.45;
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

  -- Uncapped multi-factor scoring (matches src/engine/nutrition.ts)
  v_raw_score := case v_bristol
    when 1 then 12
    when 2 then 26
    when 3 then 48
    when 4 then 62
    when 5 then 44
    when 6 then 20
    else 6
  end;

  v_raw_score := v_raw_score + floor(v_perfect_ratio * 20 + 0.5);
  if v_hem_count = 0 then
    if v_perfect_ratio >= 0.90 then v_raw_score := v_raw_score + 22;
    elsif v_perfect_ratio >= 0.78 then v_raw_score := v_raw_score + 12;
    elsif v_perfect_ratio >= 0.65 then v_raw_score := v_raw_score + 5;
    end if;
  end if;

  v_raw_score := v_raw_score - least(30, v_hem_count * 10);
  if v_under_ratio >= 0.4 then v_raw_score := v_raw_score - 8; end if;
  if v_over_ratio >= 0.35 then v_raw_score := v_raw_score - 7; end if;

  v_raw_score := v_raw_score + (case v_color
    when 'brown' then 3
    when 'green' then 2
    when 'yellow' then -3
    when 'pale' then -5
    when 'red' then -6
    else -4
  end);

  if v_hygiene >= 88 then v_raw_score := v_raw_score + 6;
  elsif v_hygiene >= 80 then v_raw_score := v_raw_score + 3;
  elsif v_hygiene < 68 then v_raw_score := v_raw_score - 8;
  end if;

  if v_fiber >= 34 and v_fiber <= 60 then v_raw_score := v_raw_score + 8;
  elsif v_fiber >= 28 and v_fiber <= 33 then v_raw_score := v_raw_score + 4;
  elsif v_fiber > 72 and v_hydration < 55 then v_raw_score := v_raw_score - 8;
  end if;

  if v_hydration >= 50 and v_hydration <= 90 then v_raw_score := v_raw_score + 6;
  elsif v_hydration < 28 then v_raw_score := v_raw_score - 6;
  end if;

  if v_protein >= 25 and v_protein <= 62 and v_fiber >= 30 and v_hydration >= 45 then
    v_raw_score := v_raw_score + 8;
  end if;
  if v_fat <= 28 and v_spice <= 18 and v_processed <= 20 then v_raw_score := v_raw_score + 7; end if;
  if v_processed >= 45 then v_raw_score := v_raw_score - 10; end if;
  if v_fat >= 55 then v_raw_score := v_raw_score - 9; end if;
  if v_total_fullness < 50 then v_raw_score := v_raw_score - 12; end if;
  if v_af1 then v_raw_score := v_raw_score - 16; end if;
  if v_prev_af2 then v_raw_score := v_raw_score - 10; end if;

  -- Culinary diversity & veggie rainbow combos
  if coalesce(array_length(v_unique_foods, 1), 0) >= 4 then v_raw_score := v_raw_score + 12;
  elsif coalesce(array_length(v_unique_foods, 1), 0) = 3 then v_raw_score := v_raw_score + 6;
  end if;

  v_dup_count := greatest(0, v_count - coalesce(array_length(v_unique_foods, 1), 0));
  if v_dup_count > 0 then v_raw_score := v_raw_score - (v_dup_count * 8); end if;

  if coalesce(array_length(v_unique_shops, 1), 0) >= 3 then v_raw_score := v_raw_score + 16;
  elsif coalesce(array_length(v_unique_shops, 1), 0) = 2 then v_raw_score := v_raw_score + 8;
  end if;

  if v_has_main and v_has_side and v_has_drink then v_raw_score := v_raw_score + 12; end if;

  if coalesce(array_length(v_unique_veggies, 1), 0) >= 3 then v_raw_score := v_raw_score + 16;
  elsif coalesce(array_length(v_unique_veggies, 1), 0) = 2 then v_raw_score := v_raw_score + 8;
  end if;

  if v_gourmet_count > 0 then v_raw_score := v_raw_score + least(12, v_gourmet_count * 3); end if;

  if v_healthy_streak > 0 then
    v_raw_score := v_raw_score + least(v_healthy_streak, 10) * 5 + greatest(0, v_healthy_streak - 10) * 3;
  end if;

  if v_active_code in ('health_plus_3', 'health_plus_5') then
    v_raw_score := v_raw_score + v_active_val;
  end if;

  -- Uncapped score (no upper ceiling at 100)
  v_health_score := greatest(0, floor(v_raw_score + 0.5)::int);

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
    'veggies_eaten', coalesce(array_length(v_unique_veggies, 1), 0),
    'shops_visited', coalesce(array_length(v_unique_shops, 1), 0),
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

-- Smooth uncapped flush earnings scaling above 100
create or replace function public.compute_server_flush_earnings(
  p_uid uuid,
  p_bristol_type int,
  p_health_score int
)
returns numeric
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_base numeric(10,4);
  v_score numeric(10,4) := greatest(0, coalesce(p_health_score, 0))::numeric;
  v_earnings numeric(10,4);
  v_total int := 0;
  v_rank int := null;
  v_rank_bonus numeric(10,4) := 0;
  v_passive_code text := null;
  v_passive_bonus numeric(10,4) := 0;
  v_streak int := 0;
  v_penalty_pct numeric(10,4) := 0;
  v_is_poor boolean := false;
begin
  v_base := case p_bristol_type
    when 1 then 6
    when 2 then 10
    when 3 then 17
    when 4 then 22
    when 5 then 16
    when 6 then 8
    when 7 then 4
    else 6
  end;

  v_earnings := v_base * (
    0.75
    + (least(v_score, 100.0) / 100.0) * 0.55
    + (greatest(0.0, v_score - 100.0) / 100.0) * 0.20
  );

  select count(*)::int into v_total from public.rankings;

  if v_total > 0 then
    select ranked.rank, ranked.passive_effect_code
      into v_rank, v_passive_code
    from (
      select
        r.user_id,
        r.passive_effect_code,
        row_number() over (order by r.health_score desc, r.updated_at asc)::int as rank
      from public.rankings r
    ) ranked
    where ranked.user_id = p_uid;

    if v_rank is not null then
      if v_rank = 1 or (v_rank::numeric / v_total::numeric) <= 0.10 then
        v_rank_bonus := 0.15;
      elsif (v_rank::numeric / v_total::numeric) <= 0.20 then
        v_rank_bonus := 0.10;
      elsif (v_rank::numeric / v_total::numeric) <= 0.50 then
        v_rank_bonus := 0.05;
      end if;
    end if;
  end if;

  if v_rank_bonus > 0 then
    v_earnings := v_earnings * (1 + v_rank_bonus);
  end if;

  if v_passive_code = 'flush_bonus_8pct' then
    v_passive_bonus := 0.08;
  elsif v_passive_code = 'flush_bonus_5pct' then
    v_passive_bonus := 0.05;
  end if;

  if v_passive_bonus > 0 then
    v_earnings := v_earnings * (1 + v_passive_bonus);
  end if;

  v_is_poor := (p_bristol_type <= 2 or p_bristol_type >= 6 or p_health_score < 50);
  if v_is_poor then
    select coalesce(poor_stool_streak, 0) into v_streak
    from public.profiles
    where id = p_uid;

    v_penalty_pct := case
      when v_streak <= 0 then 0
      when v_streak = 1 then 20
      when v_streak = 2 then 35
      when v_streak = 3 then 50
      when v_streak = 4 then 65
      else 75
    end;

    if v_penalty_pct > 0 then
      v_earnings := v_earnings * (1 - v_penalty_pct / 100.0);
    end if;
  end if;

  return round(v_earnings, 2);
end;
$$;

-- Update complete_day_stool to maintain healthy_stool_streak & retention progress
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
  v_has_fullness_buff boolean := false;
  v_max_fullness int := 100;
  v_over_threshold int := 100;
  v_total_fullness int := 0;
  v_fullness_penalty numeric(10,2) := 0;
  v_flush_earnings numeric(10,2);
  v_appraisal_fee numeric(10,2);
  v_new_money numeric(10,2);
  v_new_streak int := 0;
  v_new_healthy_streak int := 0;
  v_in_bag boolean;
  v_bag_count int;
  v_today text := to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYYY-MM-DD');
  v_qp jsonb;
  v_veggies_run int := 0;
  v_shops_run int := 0;
  v_flawless_run int := 0;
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
  v_veggies_run := coalesce((v_eval->>'veggies_eaten')::int, 0);
  v_shops_run := coalesce((v_eval->>'shops_visited')::int, 0);
  v_flawless_run := case
    when coalesce((v_sanitized_stats->>'perfectSec')::numeric, 0) >= 3.5
     and coalesce((v_sanitized_stats->>'hemorrhoidCount')::int, 0) = 0
    then 1 else 0
  end;

  select exists (
    select 1
    from public.rankings
    where user_id = v_uid
      and passive_effect_code = 'max_fullness_plus_10'
  ) into v_has_fullness_buff;

  v_max_fullness := (case when v_profile.debuff_af1_max_fullness then 70 else 100 end)
    + (case when v_has_fullness_buff then 10 else 0 end);
  v_over_threshold := greatest(100, v_max_fullness);

  select coalesce(sum(greatest(1, f.fullness + coalesce(s.fullness_delta, 0))), 0)::int
  into v_total_fullness
  from jsonb_array_elements(v_meals) as elem
  join private.food_catalog f on f.id = elem->>'foodId'
  left join private.food_status_catalog s on s.id = nullif(elem->>'statusId', '');

  if not v_af1 and v_total_fullness < ceil(v_max_fullness * 0.30)::int then
    raise exception 'Need at least 30%% fullness to use the toilet' using errcode = '22023';
  end if;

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

  v_fullness_penalty := case
    when v_total_fullness > v_over_threshold then 10.00
    when not v_af1 and v_total_fullness < 50 then 6.00
    else 0.00
  end;
  v_new_money := greatest(0, round(v_new_money - v_fullness_penalty, 2));

  v_new_streak := case
    when (v_bristol_type <= 2 or v_bristol_type >= 6 or v_health_score < 50)
      then least(99, coalesce(v_profile.poor_stool_streak, 0) + 1)
    else 0
  end;

  v_new_healthy_streak := case
    when (v_bristol_type in (3, 4) and not v_af1 and not v_af2 and v_health_score >= 75)
      then coalesce(v_profile.healthy_stool_streak, 0) + 1
    else 0
  end;

  if v_profile.daily_quest_date = v_today and jsonb_typeof(v_profile.daily_quest_progress) = 'object' then
    v_qp := v_profile.daily_quest_progress;
  else
    v_qp := '{"veggiesToday":0,"shopsToday":0,"flawlessPushToday":0,"claimedIds":[]}'::jsonb;
  end if;

  v_qp := jsonb_build_object(
    'veggiesToday', greatest(coalesce((v_qp->>'veggiesToday')::int, 0), v_veggies_run),
    'shopsToday', greatest(coalesce((v_qp->>'shopsToday')::int, 0), v_shops_run),
    'flawlessPushToday', greatest(coalesce((v_qp->>'flawlessPushToday')::int, 0), v_flawless_run),
    'claimedIds', coalesce(v_qp->'claimedIds', '[]'::jsonb)
  );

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
      poor_stool_streak = v_new_streak,
      healthy_stool_streak = v_new_healthy_streak,
      best_health_score = greatest(coalesce(best_health_score, 0), v_health_score),
      total_appraisals = coalesce(total_appraisals, 0) + (case when p_action_taken = 'appraised' then 1 else 0 end),
      total_veggies_eaten = coalesce(total_veggies_eaten, 0) + v_veggies_run,
      daily_quest_date = v_today,
      daily_quest_progress = v_qp,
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

-- Update appraise_bag_stool to increment total_appraisals
create or replace function public.appraise_bag_stool(
  p_stool_record_id uuid,
  p_appraisal_fee numeric
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_record public.stool_records;
  v_fee numeric(10,2);
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_profile
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  select * into v_record
  from public.stool_records
  where id = p_stool_record_id and user_id = v_uid
  for update;

  if not found then
    raise exception 'Stool record not found' using errcode = 'P0002';
  end if;

  if not v_record.in_bag or v_record.action_taken <> 'stored' then
    raise exception 'Only unappraised stored stools can be appraised' using errcode = '22023';
  end if;

  v_fee := public.compute_server_appraisal_fee(v_uid);

  if v_profile.money < v_fee then
    raise exception 'Insufficient funds for appraisal' using errcode = '22023';
  end if;

  update public.stool_records
  set action_taken = 'appraised',
      appraisal_fee = v_fee,
      flush_earnings = 0
  where id = p_stool_record_id and user_id = v_uid
  returning * into v_record;

  update public.profiles
  set money = money - v_fee,
      total_appraisals = coalesce(total_appraisals, 0) + 1,
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return jsonb_build_object(
    'record', to_jsonb(v_record),
    'profile', to_jsonb(v_profile)
  );
end;
$$;

revoke all on function public.appraise_bag_stool(uuid, numeric) from public, anon;
grant execute on function public.appraise_bag_stool(uuid, numeric) to authenticated;

-- Daily Check-In RPC (7-day cycle, Asia/Kuala_Lumpur UTC+8)
create or replace function public.claim_daily_checkin()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_today text := to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYYY-MM-DD');
  v_yesterday text := to_char((now() at time zone 'Asia/Kuala_Lumpur') - interval '1 day', 'YYYY-MM-DD');
  v_next_streak int;
  v_day_slot int;
  v_rewards numeric[] := array[6, 8, 12, 15, 18, 22, 35];
  v_reward numeric(10,2);
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  if v_profile.last_checkin_date = v_today then
    raise exception 'Already checked in today' using errcode = '22023';
  end if;

  if v_profile.last_checkin_date = v_yesterday then
    v_next_streak := coalesce(v_profile.checkin_streak, 0) + 1;
  else
    v_next_streak := 1;
  end if;

  v_day_slot := ((v_next_streak - 1) % 7) + 1;
  v_reward := v_rewards[v_day_slot];

  update public.profiles
  set money = round(money + v_reward, 2),
      checkin_streak = v_next_streak,
      last_checkin_date = v_today,
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return jsonb_build_object(
    'rewardRm', v_reward,
    'daySlot', v_day_slot,
    'profile', to_jsonb(v_profile)
  );
end;
$$;

revoke all on function public.claim_daily_checkin() from public, anon;
grant execute on function public.claim_daily_checkin() to authenticated;

-- Daily Quest Claim RPC
create or replace function public.claim_daily_quest(p_quest_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_today text := to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYYY-MM-DD');
  v_qp jsonb;
  v_claimed jsonb;
  v_progress int := 0;
  v_target int := 0;
  v_reward numeric(10,2) := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  if v_profile.daily_quest_date <> v_today or jsonb_typeof(v_profile.daily_quest_progress) <> 'object' then
    raise exception 'Quest progress not met today' using errcode = '22023';
  end if;

  v_qp := v_profile.daily_quest_progress;
  v_claimed := coalesce(v_qp->'claimedIds', '[]'::jsonb);

  if v_claimed ? p_quest_id then
    raise exception 'Quest already claimed today' using errcode = '22023';
  end if;

  case p_quest_id
    when 'eat_2_veggies' then
      v_progress := coalesce((v_qp->>'veggiesToday')::int, 0);
      v_target := 2;
      v_reward := 6.00;
    when 'tour_2_shops' then
      v_progress := coalesce((v_qp->>'shopsToday')::int, 0);
      v_target := 2;
      v_reward := 7.00;
    when 'steady_push' then
      v_progress := coalesce((v_qp->>'flawlessPushToday')::int, 0);
      v_target := 1;
      v_reward := 8.00;
    else
      raise exception 'Unknown quest id' using errcode = '22023';
  end case;

  if v_progress < v_target then
    raise exception 'Quest not completed yet' using errcode = '22023';
  end if;

  v_qp := jsonb_set(v_qp, '{claimedIds}', v_claimed || to_jsonb(p_quest_id));

  update public.profiles
  set money = round(money + v_reward, 2),
      daily_quest_progress = v_qp,
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return jsonb_build_object(
    'rewardRm', v_reward,
    'profile', to_jsonb(v_profile)
  );
end;
$$;

revoke all on function public.claim_daily_quest(text) from public, anon;
grant execute on function public.claim_daily_quest(text) to authenticated;

-- Milestone Claim RPC
create or replace function public.claim_milestone(p_milestone_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_claimed text[];
  v_progress int := 0;
  v_target int := 0;
  v_reward numeric(10,2) := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  v_claimed := coalesce(v_profile.claimed_milestones, '{}'::text[]);
  if p_milestone_id = any(v_claimed) then
    raise exception 'Milestone already claimed' using errcode = '22023';
  end if;

  case p_milestone_id
    when 'first_appraise' then
      v_progress := coalesce(v_profile.total_appraisals, 0);
      v_target := 1;
      v_reward := 10.00;
    when 'score_110' then
      v_progress := coalesce(v_profile.best_health_score, 0);
      v_target := 110;
      v_reward := 15.00;
    when 'score_150' then
      v_progress := coalesce(v_profile.best_health_score, 0);
      v_target := 150;
      v_reward := 25.00;
    when 'score_200' then
      v_progress := coalesce(v_profile.best_health_score, 0);
      v_target := 200;
      v_reward := 40.00;
    when 'day_7' then
      v_progress := coalesce(v_profile.current_day, 1);
      v_target := 7;
      v_reward := 15.00;
    when 'veggie_lover_10' then
      v_progress := coalesce(v_profile.total_veggies_eaten, 0);
      v_target := 10;
      v_reward := 18.00;
    else
      raise exception 'Unknown milestone id' using errcode = '22023';
  end case;

  if v_progress < v_target then
    raise exception 'Milestone not unlocked yet' using errcode = '22023';
  end if;

  update public.profiles
  set money = round(money + v_reward, 2),
      claimed_milestones = array_append(v_claimed, p_milestone_id),
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return jsonb_build_object(
    'rewardRm', v_reward,
    'profile', to_jsonb(v_profile)
  );
end;
$$;

revoke all on function public.claim_milestone(text) from public, anon;
grant execute on function public.claim_milestone(text) to authenticated;
