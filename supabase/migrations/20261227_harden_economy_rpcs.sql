-- PooTheBest: Server-authoritative economy calculations & input clamping.
-- Prevents tampered client-supplied flush payouts or appraisal fees.

create or replace function public.compute_server_appraisal_fee(p_uid uuid)
returns numeric(10,2)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_has_discount boolean := false;
begin
  select exists (
    select 1
    from public.rankings
    where user_id = p_uid
      and passive_effect_code = 'appraisal_discount_15pct'
  ) into v_has_discount;

  if v_has_discount then
    return 10.20;
  end if;
  return 12.00;
end;
$$;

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

  return round(v_earnings, 2);
end;
$$;

revoke all on function public.compute_server_appraisal_fee(uuid) from public, anon, authenticated;
revoke all on function public.compute_server_flush_earnings(uuid, int, int) from public, anon, authenticated;

-- Update complete_day_stool to compute flush payout & appraisal fee server-side.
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
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_record public.stool_records;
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

  if p_bristol_type is null or p_bristol_type not between 1 and 7 then
    raise exception 'bristol_type must be between 1 and 7' using errcode = '22023';
  end if;

  if p_color_variant not in ('brown', 'green', 'yellow', 'pale', 'red', 'dark') then
    raise exception 'Invalid color_variant value' using errcode = '22023';
  end if;

  if p_health_score is null or p_health_score not between 0 and 100 then
    raise exception 'health_score must be between 0 and 100' using errcode = '22023';
  end if;

  if p_minigame_stats is null or jsonb_typeof(p_minigame_stats) <> 'object' then
    raise exception 'minigame_stats must be a JSON object' using errcode = '22023';
  end if;

  if p_meals_summary is null or jsonb_typeof(p_meals_summary) <> 'array' then
    raise exception 'meals_summary must be a JSON array' using errcode = '22023';
  end if;

  if p_passive_effect_code not in (
    'health_plus_3',
    'health_plus_5',
    'flush_bonus_5pct',
    'flush_bonus_8pct',
    'perfect_zone_plus_6pct',
    'appraisal_discount_15pct',
    'af1_shield',
    'fiber_boost_10pct',
    'max_fullness_plus_10'
  ) then
    raise exception 'Invalid passive_effect_code value' using errcode = '22023';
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

  -- Server-authoritative payout & fee calculation (ignores client-supplied currency args).
  -- shortcut: server still trusts client-supplied bristol_type/health_score in v1; move full nutrition eval to Edge Function for ranked esports integrity.
  if p_action_taken = 'flushed' then
    v_appraisal_fee := 0;
    v_flush_earnings := public.compute_server_flush_earnings(v_uid, p_bristol_type, p_health_score);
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
    p_bristol_type,
    p_color_variant,
    p_health_score,
    p_minigame_stats,
    p_meals_summary,
    coalesce(p_af1_triggered, false),
    coalesce(p_af2_triggered, false),
    p_action_taken,
    v_flush_earnings,
    v_appraisal_fee,
    left(coalesce(p_critique_en, ''), 800),
    left(coalesce(p_critique_zh, ''), 800),
    p_passive_effect_code,
    coalesce(p_passive_effect_value, 0),
    v_in_bag
  )
  returning * into v_record;

  update public.profiles
  set money = v_new_money,
      current_day = current_day + 1,
      debuff_af1_max_fullness = coalesce(p_af1_triggered, false),
      debuff_af2_constipation = coalesce(p_af2_triggered, false),
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return jsonb_build_object(
    'record', to_jsonb(v_record),
    'profile', to_jsonb(v_profile)
  );
end;
$$;

-- Update flush_bag_stool to compute earnings server-side.
create or replace function public.flush_bag_stool(
  p_stool_record_id uuid,
  p_flush_earnings numeric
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
  v_earnings numeric(10,2);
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
    raise exception 'Only unappraised stored stools can be flushed' using errcode = '22023';
  end if;

  v_earnings := public.compute_server_flush_earnings(v_uid, v_record.bristol_type, v_record.health_score);

  update public.stool_records
  set in_bag = false,
      action_taken = 'flushed',
      flush_earnings = v_earnings,
      appraisal_fee = 0
  where id = p_stool_record_id and user_id = v_uid
  returning * into v_record;

  update public.profiles
  set money = money + v_earnings,
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return jsonb_build_object(
    'record', to_jsonb(v_record),
    'profile', to_jsonb(v_profile)
  );
end;
$$;

-- Update appraise_bag_stool to compute fee server-side.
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
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return jsonb_build_object(
    'record', to_jsonb(v_record),
    'profile', to_jsonb(v_profile)
  );
end;
$$;

-- Clamp passive effect label length in equip_ranked_stool.
create or replace function public.equip_ranked_stool(
  p_stool_record_id uuid,
  p_stool_name text,
  p_passive_effect_label_en text default '',
  p_passive_effect_label_zh text default ''
)
returns public.rankings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_record public.stool_records;
  v_username text;
  v_stool_name text;
  v_label_en text;
  v_label_zh text;
  v_ranking public.rankings;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_record
  from public.stool_records
  where id = p_stool_record_id
    and user_id = v_uid;

  if not found then
    raise exception 'Stool record not found' using errcode = 'P0002';
  end if;

  if v_record.action_taken <> 'appraised' then
    raise exception 'Only appraised stools can be placed on the leaderboard' using errcode = '22023';
  end if;

  select username into v_username
  from public.profiles
  where id = v_uid;

  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  v_stool_name := left(coalesce(nullif(trim(p_stool_name), ''), 'Appraised Stool'), 60);
  v_label_en := left(trim(coalesce(p_passive_effect_label_en, '')), 80);
  v_label_zh := left(trim(coalesce(p_passive_effect_label_zh, '')), 80);

  insert into public.rankings (
    user_id,
    stool_record_id,
    username,
    stool_name,
    bristol_type,
    color_variant,
    health_score,
    passive_effect_code,
    passive_effect_value,
    passive_effect_label_en,
    passive_effect_label_zh,
    updated_at
  )
  values (
    v_uid,
    v_record.id,
    v_username,
    v_stool_name,
    v_record.bristol_type,
    v_record.color_variant,
    v_record.health_score,
    v_record.passive_effect_code,
    v_record.passive_effect_value,
    v_label_en,
    v_label_zh,
    now()
  )
  on conflict (user_id) do update
  set
    stool_record_id = excluded.stool_record_id,
    username = excluded.username,
    stool_name = excluded.stool_name,
    bristol_type = excluded.bristol_type,
    color_variant = excluded.color_variant,
    health_score = excluded.health_score,
    passive_effect_code = excluded.passive_effect_code,
    passive_effect_value = excluded.passive_effect_value,
    passive_effect_label_en = excluded.passive_effect_label_en,
    passive_effect_label_zh = excluded.passive_effect_label_zh,
    updated_at = now()
  returning * into v_ranking;

  return v_ranking;
end;
$$;

revoke all on function public.complete_day_stool(int, int, text, int, jsonb, jsonb, boolean, boolean, text, numeric, numeric, text, text, text, numeric, boolean) from public, anon;
grant execute on function public.complete_day_stool(int, int, text, int, jsonb, jsonb, boolean, boolean, text, numeric, numeric, text, text, text, numeric, boolean) to authenticated;

revoke all on function public.flush_bag_stool(uuid, numeric) from public, anon;
grant execute on function public.flush_bag_stool(uuid, numeric) to authenticated;

revoke all on function public.appraise_bag_stool(uuid, numeric) from public, anon;
grant execute on function public.appraise_bag_stool(uuid, numeric) to authenticated;

revoke all on function public.equip_ranked_stool(uuid, text, text, text) from public, anon;
grant execute on function public.equip_ranked_stool(uuid, text, text, text) to authenticated;
