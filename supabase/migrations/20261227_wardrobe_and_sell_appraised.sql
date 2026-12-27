-- PooTheBest: Paid wardrobe cosmetics catalog + sell appraised stool (-30% buyback)

alter table public.profiles
  add column if not exists owned_cosmetics text[] not null default array[
    'top:tshirt',
    'bottom:shorts',
    'bottom:skirt',
    'acc:none',
    'gear:none',
    'shoe:sneakers'
  ];

-- Grandfather any cosmetics already equipped by existing players.
update public.profiles
set owned_cosmetics = (
  select array_agg(distinct item)
  from unnest(
    coalesce(owned_cosmetics, array[]::text[]) || array[
      'top:tshirt',
      'bottom:shorts',
      'bottom:skirt',
      'acc:none',
      'gear:none',
      'shoe:sneakers',
      'top:' || coalesce(nullif(avatar_config->>'topStyle', ''), 'tshirt'),
      'bottom:' || coalesce(nullif(avatar_config->>'bottomStyle', ''), case when gender = 'female' then 'skirt' else 'shorts' end),
      'acc:' || coalesce(nullif(avatar_config->>'accessory', ''), 'none'),
      'gear:' || coalesce(nullif(avatar_config->>'gear', ''), 'none'),
      'shoe:' || coalesce(nullif(avatar_config->>'shoeStyle', ''), 'sneakers')
    ]
  ) as item
);

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.cosmetic_catalog (
  id text primary key,
  price_rm numeric(10,2) not null check (price_rm >= 0)
);

insert into private.cosmetic_catalog (id, price_rm) values
  ('top:tshirt', 0),
  ('top:apron', 12),
  ('top:hoodie', 18),
  ('top:batik', 25),
  ('top:baju_kurung', 28),
  ('top:jacket', 35),
  ('bottom:shorts', 0),
  ('bottom:skirt', 0),
  ('bottom:pants', 14),
  ('bottom:sarong', 22),
  ('acc:none', 0),
  ('acc:cap', 10),
  ('acc:glasses', 12),
  ('acc:tudung', 16),
  ('acc:sunglasses', 18),
  ('acc:songkok', 20),
  ('acc:headphones', 30),
  ('acc:crown', 88),
  ('gear:none', 0),
  ('gear:scarf', 15),
  ('gear:crossbody', 24),
  ('gear:backpack', 32),
  ('shoe:sneakers', 0),
  ('shoe:sandals', 8),
  ('shoe:boots', 26)
on conflict (id) do update set
  price_rm = excluded.price_rm;

create or replace function public.buy_cosmetics(p_item_ids text[])
returns public.profiles
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_item_id text;
  v_price numeric(10,2);
  v_total numeric(10,2) := 0;
  v_to_buy text[] := array[]::text[];
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_item_ids is null or array_length(p_item_ids, 1) is null then
    select * into v_profile from public.profiles where id = v_uid;
    if not found then
      raise exception 'Profile not found' using errcode = 'P0002';
    end if;
    return v_profile;
  end if;

  select * into v_profile
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  for v_item_id in
    select distinct trim(x)
    from unnest(p_item_ids) as x
    where trim(x) <> ''
  loop
    select price_rm into v_price
    from private.cosmetic_catalog
    where id = v_item_id;

    if not found then
      raise exception 'Unknown cosmetic item: %', v_item_id using errcode = '22023';
    end if;

    if not (v_item_id = any(coalesce(v_profile.owned_cosmetics, array[]::text[]))) then
      v_to_buy := array_append(v_to_buy, v_item_id);
      v_total := v_total + v_price;
    end if;
  end loop;

  if array_length(v_to_buy, 1) is null then
    return v_profile;
  end if;

  if v_profile.money < v_total then
    raise exception 'Insufficient funds for cosmetics' using errcode = '22023';
  end if;

  update public.profiles
  set money = round(money - v_total, 2),
      owned_cosmetics = (
        select array_agg(distinct item)
        from unnest(coalesce(owned_cosmetics, array[]::text[]) || v_to_buy) as item
      ),
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

revoke all on function public.buy_cosmetics(text[]) from public, anon;
grant execute on function public.buy_cosmetics(text[]) to authenticated;

-- Allow 'sold' action when selling an appraised stool back to the Appraiser (-30% of original flush value).
alter table public.stool_records
  drop constraint if exists stool_records_action_taken_check;

alter table public.stool_records
  add constraint stool_records_action_taken_check
  check (action_taken in ('flushed', 'appraised', 'stored', 'sold'));

alter table public.stool_records
  drop constraint if exists chk_flush_vs_appraise_exclusive;

alter table public.stool_records
  add constraint chk_flush_vs_appraise_exclusive check (
    (action_taken = 'flushed' and appraisal_fee = 0 and in_bag = false)
    or (action_taken = 'appraised' and flush_earnings = 0)
    or (action_taken = 'stored' and flush_earnings = 0 and appraisal_fee = 0)
    or (action_taken = 'sold' and in_bag = false and appraisal_fee >= 0 and flush_earnings >= 0)
  );

create or replace function public.sell_appraised_stool(p_stool_record_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_record public.stool_records;
  v_is_ranked boolean := false;
  v_base numeric(10,4);
  v_earnings numeric(10,4);
  v_total int := 0;
  v_rank int := null;
  v_rank_bonus numeric(10,4) := 0;
  v_passive_code text := null;
  v_passive_bonus numeric(10,4) := 0;
  v_is_poor boolean := false;
  v_streak int := 0;
  v_penalty_pct numeric(10,4) := 0;
  v_sell_earnings numeric(10,2);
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
    raise exception 'Only appraised stools can be sold to the Appraiser' using errcode = '22023';
  end if;

  if v_record.in_bag then
    raise exception 'Remove from container before selling' using errcode = '22023';
  end if;

  select exists (
    select 1 from public.rankings where stool_record_id = p_stool_record_id
  ) into v_is_ranked;

  if v_is_ranked then
    raise exception 'Cannot sell the currently ranked stool' using errcode = '22023';
  end if;

  -- Mirror compute_server_flush_earnings with pre-increment streak when selling tonight's specimen.
  v_base := case v_record.bristol_type
    when 1 then 6
    when 2 then 10
    when 3 then 17
    when 4 then 22
    when 5 then 16
    when 6 then 8
    when 7 then 4
    else 6
  end;

  v_earnings := v_base * (0.75 + (greatest(0, least(v_record.health_score, 100))::numeric / 100.0) * 0.55);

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
    where ranked.user_id = v_uid;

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

  v_is_poor := (v_record.bristol_type <= 2 or v_record.bristol_type >= 6 or v_record.health_score < 50);
  if v_is_poor then
    v_streak := case
      when v_record.day_number = v_profile.current_day - 1
        then greatest(0, coalesce(v_profile.poor_stool_streak, 0) - 1)
      else coalesce(v_profile.poor_stool_streak, 0)
    end;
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

  v_sell_earnings := round(round(v_earnings, 2) * 0.70, 2);

  update public.stool_records
  set action_taken = 'sold',
      flush_earnings = v_sell_earnings,
      in_bag = false
  where id = p_stool_record_id and user_id = v_uid
  returning * into v_record;

  update public.profiles
  set money = round(money + v_sell_earnings, 2),
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return jsonb_build_object(
    'record', to_jsonb(v_record),
    'profile', to_jsonb(v_profile)
  );
end;
$$;

revoke all on function public.sell_appraised_stool(uuid) from public, anon;
grant execute on function public.sell_appraised_stool(uuid) to authenticated;
