-- PooTheBest: Super Mega Container (真空无敌保留罐) storage & capacity upgrades

alter table public.profiles
  add column if not exists bag_capacity int not null default 5
  check (bag_capacity >= 5 and bag_capacity <= 50);

alter table public.stool_records
  add column if not exists in_bag boolean not null default false;

alter table public.stool_records
  drop constraint if exists stool_records_action_taken_check;

alter table public.stool_records
  add constraint stool_records_action_taken_check
  check (action_taken in ('flushed', 'appraised', 'stored'));

alter table public.stool_records
  drop constraint if exists chk_flush_vs_appraise_exclusive;

alter table public.stool_records
  add constraint chk_flush_vs_appraise_exclusive check (
    (action_taken = 'flushed' and appraisal_fee = 0 and in_bag = false)
    or (action_taken = 'appraised' and flush_earnings = 0)
    or (action_taken = 'stored' and flush_earnings = 0 and appraisal_fee = 0)
  );

create index if not exists idx_stool_records_user_in_bag
  on public.stool_records (user_id, created_at desc)
  where in_bag = true;

-- Replace 15-arg signature cleanly with 16-arg version supporting 'stored' & optional p_store_in_bag.
drop function if exists public.complete_day_stool(
  int, int, text, int, jsonb, jsonb, boolean, boolean, text, numeric, numeric, text, text, text, numeric
);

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

  if coalesce(p_flush_earnings, 0) < 0 or coalesce(p_appraisal_fee, 0) < 0 then
    raise exception 'Currency values must be non-negative' using errcode = '22023';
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

  -- Strict Flush vs Appraise vs Store exclusivity.
  -- shortcut: server trusts bounded client-computed score/payout in v1; move formula server-side for competitive anti-cheat.
  if p_action_taken = 'flushed' then
    v_appraisal_fee := 0;
    if coalesce(p_flush_earnings, 0) > 100 then
      raise exception 'Flush earnings exceed cap' using errcode = '22023';
    end if;
    v_flush_earnings := round(coalesce(p_flush_earnings, 0), 2);
    v_new_money := v_profile.money + v_flush_earnings;
    v_in_bag := false;
  elsif p_action_taken = 'appraised' then
    v_flush_earnings := 0;
    v_appraisal_fee := round(coalesce(p_appraisal_fee, 0), 2);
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
    coalesce(p_critique_en, ''),
    coalesce(p_critique_zh, ''),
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

create or replace function public.upgrade_bag_capacity()
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_slot_cost constant numeric(10,2) := 10.00;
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

  if v_profile.bag_capacity >= 50 then
    raise exception 'Container capacity already maxed' using errcode = '22023';
  end if;

  if v_profile.money < v_slot_cost then
    raise exception 'Insufficient funds' using errcode = '22023';
  end if;

  update public.profiles
  set money = money - v_slot_cost,
      bag_capacity = bag_capacity + 1,
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

create or replace function public.save_stool_to_bag(p_stool_record_id uuid)
returns public.stool_records
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_record public.stool_records;
  v_bag_count int;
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

  if v_record.action_taken <> 'appraised' then
    raise exception 'Only appraised stools can be saved to container' using errcode = '22023';
  end if;

  if v_record.in_bag then
    return v_record;
  end if;

  select count(*) into v_bag_count
  from public.stool_records
  where user_id = v_uid and in_bag = true;

  if v_bag_count >= v_profile.bag_capacity then
    raise exception 'Container is full' using errcode = '22023';
  end if;

  update public.stool_records
  set in_bag = true
  where id = p_stool_record_id and user_id = v_uid
  returning * into v_record;

  return v_record;
end;
$$;

create or replace function public.remove_stool_from_bag(p_stool_record_id uuid)
returns public.stool_records
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_record public.stool_records;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  update public.stool_records
  set in_bag = false
  where id = p_stool_record_id and user_id = v_uid
  returning * into v_record;

  if not found then
    raise exception 'Stool record not found' using errcode = 'P0002';
  end if;

  return v_record;
end;
$$;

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

  if coalesce(p_flush_earnings, -1) < 0 or coalesce(p_flush_earnings, 0) > 100 then
    raise exception 'Flush earnings out of bounds' using errcode = '22023';
  end if;

  v_earnings := round(p_flush_earnings, 2);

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

  if coalesce(p_appraisal_fee, -1) < 0 or coalesce(p_appraisal_fee, 0) > 100 then
    raise exception 'Appraisal fee out of bounds' using errcode = '22023';
  end if;

  v_fee := round(p_appraisal_fee, 2);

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

revoke all on function public.complete_day_stool(int, int, text, int, jsonb, jsonb, boolean, boolean, text, numeric, numeric, text, text, text, numeric, boolean) from public, anon;
grant execute on function public.complete_day_stool(int, int, text, int, jsonb, jsonb, boolean, boolean, text, numeric, numeric, text, text, text, numeric, boolean) to authenticated;

revoke all on function public.upgrade_bag_capacity() from public, anon;
grant execute on function public.upgrade_bag_capacity() to authenticated;

revoke all on function public.save_stool_to_bag(uuid) from public, anon;
grant execute on function public.save_stool_to_bag(uuid) to authenticated;

revoke all on function public.remove_stool_from_bag(uuid) from public, anon;
grant execute on function public.remove_stool_from_bag(uuid) to authenticated;

revoke all on function public.flush_bag_stool(uuid, numeric) from public, anon;
grant execute on function public.flush_bag_stool(uuid, numeric) to authenticated;

revoke all on function public.appraise_bag_stool(uuid, numeric) from public, anon;
grant execute on function public.appraise_bag_stool(uuid, numeric) to authenticated;
