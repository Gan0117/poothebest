-- PooTheBest initial schema: profiles, stool_records, rankings, RLS, Realtime, and atomic RPCs.

create extension if not exists pgcrypto;

-- 1. Tables

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(trim(username)) between 1 and 40),
  gender text not null default 'male' check (gender in ('male', 'female')),
  avatar_config jsonb not null default '{}'::jsonb,
  language text not null default 'en' check (language in ('en', 'zh')),
  money numeric(10,2) not null default 30.00 check (money >= 0),
  current_day int not null default 1 check (current_day >= 1),
  onboarding_completed boolean not null default false,
  debuff_af1_max_fullness boolean not null default false,
  debuff_af2_constipation boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.stool_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  day_number int not null check (day_number >= 1),
  bristol_type int not null check (bristol_type between 1 and 7),
  color_variant text not null check (color_variant in ('brown', 'green', 'yellow', 'pale', 'red', 'dark')),
  health_score int not null check (health_score between 0 and 100),
  minigame_stats jsonb not null,
  meals_summary jsonb not null,
  af1_triggered boolean not null default false,
  af2_triggered boolean not null default false,
  action_taken text not null check (action_taken in ('flushed', 'appraised')),
  flush_earnings numeric(10,2) not null default 0 check (flush_earnings >= 0),
  appraisal_fee numeric(10,2) not null default 0 check (appraisal_fee >= 0),
  critique_en text not null default '',
  critique_zh text not null default '',
  passive_effect_code text not null,
  passive_effect_value numeric(10,2) not null default 0,
  created_at timestamptz not null default now(),
  constraint chk_flush_vs_appraise_exclusive check (
    (action_taken = 'flushed' and appraisal_fee = 0)
    or (action_taken = 'appraised' and flush_earnings = 0)
  )
);

-- user_id as PK enforces max 1 active ranked stool per user.
create table if not exists public.rankings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  stool_record_id uuid not null unique references public.stool_records(id) on delete cascade,
  username text not null check (char_length(trim(username)) between 1 and 40),
  stool_name text not null check (char_length(trim(stool_name)) between 1 and 60),
  bristol_type int not null check (bristol_type between 1 and 7),
  color_variant text not null check (color_variant in ('brown', 'green', 'yellow', 'pale', 'red', 'dark')),
  health_score int not null check (health_score between 0 and 100),
  passive_effect_code text not null,
  passive_effect_value numeric(10,2) not null default 0,
  passive_effect_label_en text not null default '',
  passive_effect_label_zh text not null default '',
  updated_at timestamptz not null default now()
);

-- 2. Indexes

create index if not exists idx_rankings_score_updated
  on public.rankings (health_score desc, updated_at asc);

create index if not exists idx_stool_records_user_created
  on public.stool_records (user_id, created_at desc);

-- 3. updated_at trigger helper

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgname = 'trg_profiles_updated_at'
      and tgrelid = 'public.profiles'::regclass
  ) then
    create trigger trg_profiles_updated_at
      before update on public.profiles
      for each row execute function public.set_updated_at();
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgname = 'trg_rankings_updated_at'
      and tgrelid = 'public.rankings'::regclass
  ) then
    create trigger trg_rankings_updated_at
      before update on public.rankings
      for each row execute function public.set_updated_at();
  end if;
end;
$$;

-- 4. Row Level Security & table grants

alter table public.profiles enable row level security;
alter table public.stool_records enable row level security;
alter table public.rankings enable row level security;

-- Lock down direct mutations on economy/server-owned columns & tables.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id, username, gender, avatar_config, language, onboarding_completed)
  on public.profiles to authenticated;
grant update (username, gender, avatar_config, language, onboarding_completed)
  on public.profiles to authenticated;

revoke all on public.stool_records from anon, authenticated;
grant select on public.stool_records to authenticated;

revoke all on public.rankings from anon, authenticated;
grant select on public.rankings to anon, authenticated;

-- profiles policies
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy profiles_insert_own
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- stool_records policies (writes strictly via SECURITY DEFINER RPCs)
create policy stool_records_select_own
  on public.stool_records
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- rankings policies (public read; writes strictly via SECURITY DEFINER RPCs)
create policy rankings_select_public
  on public.rankings
  for select
  to anon, authenticated
  using (true);

-- 5. Realtime publication

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'rankings'
  ) then
    alter publication supabase_realtime add table public.rankings;
  end if;
end;
$$;

-- 6. Atomic SECURITY DEFINER RPCs

create or replace function public.ensure_profile(
  p_username text,
  p_gender text default 'male',
  p_avatar_config jsonb default '{}'::jsonb,
  p_language text default 'en'
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_username text;
  v_gender text;
  v_language text;
  v_avatar jsonb;
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  v_username := left(coalesce(nullif(trim(p_username), ''), 'Player'), 40);
  v_gender := case when p_gender in ('male', 'female') then p_gender else 'male' end;
  v_language := case when p_language in ('en', 'zh') then p_language else 'en' end;
  v_avatar := case
    when p_avatar_config is not null and jsonb_typeof(p_avatar_config) = 'object'
      then p_avatar_config
    else '{}'::jsonb
  end;

  insert into public.profiles (id, username, gender, avatar_config, language)
  values (v_uid, v_username, v_gender, v_avatar, v_language)
  on conflict (id) do nothing;

  select * into v_profile
  from public.profiles
  where id = v_uid;

  return v_profile;
end;
$$;

create or replace function public.update_player_profile(
  p_username text default null,
  p_gender text default null,
  p_avatar_config jsonb default null,
  p_language text default null,
  p_onboarding_completed boolean default null
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_clean_username text;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_username is not null then
    v_clean_username := left(trim(p_username), 40);
    if char_length(v_clean_username) = 0 then
      raise exception 'Username cannot be empty' using errcode = '22023';
    end if;
  end if;

  if p_gender is not null and p_gender not in ('male', 'female') then
    raise exception 'Invalid gender value' using errcode = '22023';
  end if;

  if p_language is not null and p_language not in ('en', 'zh') then
    raise exception 'Invalid language value' using errcode = '22023';
  end if;

  if p_avatar_config is not null and jsonb_typeof(p_avatar_config) <> 'object' then
    raise exception 'avatar_config must be a JSON object' using errcode = '22023';
  end if;

  update public.profiles
  set
    username = coalesce(v_clean_username, username),
    gender = coalesce(p_gender, gender),
    avatar_config = coalesce(p_avatar_config, avatar_config),
    language = coalesce(p_language, language),
    onboarding_completed = coalesce(p_onboarding_completed, onboarding_completed),
    updated_at = now()
  where id = v_uid
  returning * into v_profile;

  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  if v_clean_username is not null then
    update public.rankings
    set username = v_clean_username,
        updated_at = now()
    where user_id = v_uid;
  end if;

  return v_profile;
end;
$$;

create or replace function public.spend_money(
  p_amount numeric
)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_amount numeric(10,2);
  v_balance numeric(10,2);
  v_new_balance numeric(10,2);
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_amount is null or p_amount < 0 then
    raise exception 'Amount must be non-negative' using errcode = '22023';
  end if;

  -- shortcut: RM 1000 single-spend ceiling as basic tamper guard; raise if high-price shops are added.
  if p_amount > 1000 then
    raise exception 'Amount exceeds single-purchase limit' using errcode = '22023';
  end if;

  v_amount := round(p_amount, 2);

  select money into v_balance
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  if v_balance < v_amount then
    raise exception 'Insufficient funds' using errcode = '22023';
  end if;

  v_new_balance := v_balance - v_amount;

  update public.profiles
  set money = v_new_balance,
      updated_at = now()
  where id = v_uid;

  return v_new_balance;
end;
$$;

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
  p_passive_effect_value numeric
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
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_action_taken not in ('flushed', 'appraised') then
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

  -- Strict Flush vs Appraise exclusivity.
  -- shortcut: server trusts bounded client-computed score/payout in v1; move formula server-side for competitive anti-cheat.
  if p_action_taken = 'flushed' then
    v_appraisal_fee := 0;
    if coalesce(p_flush_earnings, 0) > 100 then
      raise exception 'Flush earnings exceed cap' using errcode = '22023';
    end if;
    v_flush_earnings := round(coalesce(p_flush_earnings, 0), 2);
    v_new_money := v_profile.money + v_flush_earnings;
  else
    v_flush_earnings := 0;
    v_appraisal_fee := round(coalesce(p_appraisal_fee, 0), 2);
    if v_profile.money < v_appraisal_fee then
      raise exception 'Insufficient funds for appraisal' using errcode = '22023';
    end if;
    v_new_money := v_profile.money - v_appraisal_fee;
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
    passive_effect_value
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
    coalesce(p_passive_effect_value, 0)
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
    coalesce(p_passive_effect_label_en, ''),
    coalesce(p_passive_effect_label_zh, ''),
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

create or replace function public.get_leaderboard_with_rank(
  p_limit int default 50
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_limit int := greatest(1, least(coalesce(p_limit, 50), 100));
  v_total int;
  v_caller_rank int := null;
  v_bonus_pct int := 0;
  v_entries jsonb;
begin
  select count(*)::int into v_total
  from public.rankings;

  select coalesce(jsonb_agg(to_jsonb(t) order by t.rank asc), '[]'::jsonb)
  into v_entries
  from (
    select
      r.user_id,
      r.stool_record_id,
      r.username,
      r.stool_name,
      r.bristol_type,
      r.color_variant,
      r.health_score,
      r.passive_effect_code,
      r.passive_effect_value,
      r.passive_effect_label_en,
      r.passive_effect_label_zh,
      r.updated_at,
      row_number() over (order by r.health_score desc, r.updated_at asc)::int as rank
    from public.rankings r
    order by r.health_score desc, r.updated_at asc
    limit v_limit
  ) t;

  if v_uid is not null and v_total > 0 then
    select ranked.rank into v_caller_rank
    from (
      select
        r.user_id,
        row_number() over (order by r.health_score desc, r.updated_at asc)::int as rank
      from public.rankings r
    ) ranked
    where ranked.user_id = v_uid;

    if v_caller_rank is not null then
      if (v_caller_rank::numeric / v_total::numeric) <= 0.10 then
        v_bonus_pct := 15;
      elsif (v_caller_rank::numeric / v_total::numeric) <= 0.20 then
        v_bonus_pct := 10;
      elsif (v_caller_rank::numeric / v_total::numeric) <= 0.50 then
        v_bonus_pct := 5;
      else
        v_bonus_pct := 0;
      end if;
    end if;
  end if;

  return jsonb_build_object(
    'entries', v_entries,
    'callerRank', v_caller_rank,
    'totalRanked', v_total,
    'rankBonusPct', v_bonus_pct
  );
end;
$$;

-- 7. Function execution grants

revoke all on function public.set_updated_at() from public, anon, authenticated;

revoke all on function public.ensure_profile(text, text, jsonb, text) from public, anon;
grant execute on function public.ensure_profile(text, text, jsonb, text) to authenticated;

revoke all on function public.update_player_profile(text, text, jsonb, text, boolean) from public, anon;
grant execute on function public.update_player_profile(text, text, jsonb, text, boolean) to authenticated;

revoke all on function public.spend_money(numeric) from public, anon;
grant execute on function public.spend_money(numeric) to authenticated;

revoke all on function public.complete_day_stool(int, int, text, int, jsonb, jsonb, boolean, boolean, text, numeric, numeric, text, text, text, numeric) from public, anon;
grant execute on function public.complete_day_stool(int, int, text, int, jsonb, jsonb, boolean, boolean, text, numeric, numeric, text, text, text, numeric) to authenticated;

revoke all on function public.equip_ranked_stool(uuid, text, text, text) from public, anon;
grant execute on function public.equip_ranked_stool(uuid, text, text, text) to authenticated;

revoke all on function public.get_leaderboard_with_rank(int) from public;
grant execute on function public.get_leaderboard_with_rank(int) to anon, authenticated;
