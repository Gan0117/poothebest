-- PooTheBest: Enforce >=30% fullness to use toilet (except AF1 emergencies) & track poor_stool_streak flush penalty.

alter table public.profiles
  add column if not exists poor_stool_streak int not null default 0 check (poor_stool_streak >= 0);

-- Update compute_server_flush_earnings to apply progressive poor-stool streak penalty.
create or replace function public.compute_server_flush_earnings(
  p_uid uuid,
  p_bristol_type int,
  p_health_score int
)
returns numeric(10,2)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_base numeric(10,4);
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

  v_earnings := v_base * (0.75 + (greatest(0, least(p_health_score, 100))::numeric / 100.0) * 0.55);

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

revoke all on function public.compute_server_flush_earnings(uuid, int, int) from public, anon, authenticated;

-- Update complete_day_stool to enforce >=30% fullness (non-AF1) and update poor_stool_streak.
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
  v_total_fullness int := 0;
  v_flush_earnings numeric(10,2);
  v_appraisal_fee numeric(10,2);
  v_new_money numeric(10,2);
  v_new_streak int := 0;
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

  -- Enforce minimum 30% fullness unless an emergency stomach upset (AF1) occurred.
  select exists (
    select 1
    from public.rankings
    where user_id = v_uid
      and passive_effect_code = 'max_fullness_plus_10'
  ) into v_has_fullness_buff;

  v_max_fullness := (case when v_profile.debuff_af1_max_fullness then 70 else 100 end)
    + (case when v_has_fullness_buff then 10 else 0 end);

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

  v_new_streak := case
    when (v_bristol_type <= 2 or v_bristol_type >= 6 or v_health_score < 50)
      then least(99, coalesce(v_profile.poor_stool_streak, 0) + 1)
    else 0
  end;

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
