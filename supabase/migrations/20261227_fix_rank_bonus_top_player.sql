-- Ensure rank #1 always receives the Top 10% (+15%) bonus even when totalRanked < 10.
create or replace function public.get_leaderboard_with_rank(
  p_limit int default 50
)
returns jsonb
language plpgsql
stable
security invoker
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
      if v_caller_rank = 1 or (v_caller_rank::numeric / v_total::numeric) <= 0.10 then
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

revoke all on function public.get_leaderboard_with_rank(int) from public;
grant execute on function public.get_leaderboard_with_rank(int) to anon, authenticated;
