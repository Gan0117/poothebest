-- PooTheBest: Add protein attribute to private food/status catalogs & mirror protein firmness rules server-side.

alter table private.food_catalog
  add column if not exists protein int not null default 0;

alter table private.food_status_catalog
  add column if not exists protein_delta int not null default 0;

update private.food_catalog set protein = case id
  when 'free_plain_congee'       then 4
  when 'mamak_mi_goreng'         then 14
  when 'mamak_roti_canai'        then 8
  when 'mamak_ayam_tandoori'     then 28
  when 'mamak_nasi_kandar'       then 24
  when 'mamak_thosai'            then 10
  when 'mamak_milo_ais'          then 5
  when 'mamak_teh_tarik'         then 3
  when 'cr_roasted_chicken_rice' then 24
  when 'cr_char_siew_rice'       then 22
  when 'cr_siew_yoke_rice'       then 26
  when 'cr_braised_egg_tofu'     then 16
  when 'cr_herbal_tea'           then 0
  when 'cr_bean_sprouts'         then 6
  when 'cf_white_rice'           then 4
  when 'cf_kangkong'             then 4
  when 'cf_eggplant'             then 3
  when 'cf_sweet_sour_pork'      then 20
  when 'cf_fried_enoki'          then 4
  when 'cf_fried_chicken'        then 24
  when 'cf_steamed_egg'          then 14
  when 'sm_potato_chips'         then 3
  when 'sm_cup_noodles'          then 7
  when 'sm_chocolate_biscuits'   then 4
  when 'sm_soft_drink'           then 0
  when 'sm_milk'                 then 10
  when 'sm_mineral_water'        then 0
  when 'sm_banana'               then 2
  when 'w_grilled_chicken_chop'  then 30
  when 'w_fish_and_chips'        then 22
  when 'w_caesar_salad'          then 9
  when 'w_carbonara'             then 16
  when 'w_mushroom_soup'         then 5
  when 'w_iced_lemon_tea'        then 0
  when 'jp_salmon_don'           then 26
  when 'jp_tonkotsu_ramen'       then 20
  when 'jp_katsu_curry'          then 24
  when 'jp_edamame_miso'         then 14
  when 'jp_matcha'               then 1
  when 'jp_natto_rice'           then 18
  else protein
end;

update private.food_status_catalog set protein_delta = case id
  when 'near_expiry'  then -2
  when 'boss_special' then 4
  else 0
end;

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

    -- High protein with low fiber makes stools denser and firmer.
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
  if v_protein >= 20 and v_protein <= 60 and v_fiber >= 28 and v_hydration >= 38 then
    v_raw_score := v_raw_score + 3;
  end if;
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
