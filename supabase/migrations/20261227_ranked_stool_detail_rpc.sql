-- Public showcase RPC for inspecting a ranked stool and its owner's outfit/progress.
-- Exposes ONLY public leaderboard fields (never email, money, daily_meals, or unranked stools).

create or replace function public.get_ranked_stool_detail(
  p_user_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total int;
  v_result jsonb;
begin
  if p_user_id is null then
    return null;
  end if;

  select count(*)::int into v_total
  from public.rankings;

  if v_total = 0 then
    return null;
  end if;

  with ranked as (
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
  )
  select jsonb_build_object(
    'userId', ranked.user_id,
    'username', ranked.username,
    'gender', p.gender,
    'avatarConfig', coalesce(p.avatar_config, '{}'::jsonb),
    'ownerCurrentDay', p.current_day,
    'rank', ranked.rank,
    'totalRanked', v_total,
    'stoolRecordId', ranked.stool_record_id,
    'stoolDayNumber', sr.day_number,
    'stoolName', ranked.stool_name,
    'bristolType', ranked.bristol_type,
    'colorVariant', ranked.color_variant,
    'healthScore', ranked.health_score,
    'minigameStats', sr.minigame_stats,
    'mealsSummary', coalesce(sr.meals_summary, '[]'::jsonb),
    'af1Triggered', coalesce(sr.af1_triggered, false),
    'af2Triggered', coalesce(sr.af2_triggered, false),
    'critiqueEn', coalesce(sr.critique_en, ''),
    'critiqueZh', coalesce(sr.critique_zh, ''),
    'passiveEffectCode', ranked.passive_effect_code,
    'passiveEffectValue', ranked.passive_effect_value,
    'passiveEffectLabelEn', coalesce(ranked.passive_effect_label_en, ''),
    'passiveEffectLabelZh', coalesce(ranked.passive_effect_label_zh, ''),
    'updatedAt', ranked.updated_at
  )
  into v_result
  from ranked
  join public.profiles p on p.id = ranked.user_id
  join public.stool_records sr on sr.id = ranked.stool_record_id
  where ranked.user_id = p_user_id;

  return v_result;
end;
$$;

revoke all on function public.get_ranked_stool_detail(uuid) from public;
grant execute on function public.get_ranked_stool_detail(uuid) to anon, authenticated;
