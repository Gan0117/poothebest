-- PooTheBest: Change appraiser buyback payout from 70% (-30%) to flat RM 5.00 to prevent appraisal arbitrage.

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
  v_sell_earnings constant numeric(10,2) := 5.00;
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
