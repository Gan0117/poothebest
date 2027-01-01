-- PooTheBest: Retention rewards schema, uncapped health_score constraints, and 13 new veggie dishes.

-- 1. Remove 100-point ceiling on health_score
alter table public.stool_records drop constraint if exists stool_records_health_score_check;
alter table public.stool_records add constraint stool_records_health_score_check check (health_score >= 0);

alter table public.rankings drop constraint if exists rankings_health_score_check;
alter table public.rankings add constraint rankings_health_score_check check (health_score >= 0);

-- 2. Add retention & reward tracking columns to public.profiles
alter table public.profiles
  add column if not exists healthy_stool_streak int not null default 0 check (healthy_stool_streak >= 0),
  add column if not exists checkin_streak int not null default 0 check (checkin_streak >= 0),
  add column if not exists last_checkin_date text,
  add column if not exists best_health_score int not null default 0 check (best_health_score >= 0),
  add column if not exists total_appraisals int not null default 0 check (total_appraisals >= 0),
  add column if not exists total_veggies_eaten int not null default 0 check (total_veggies_eaten >= 0),
  add column if not exists claimed_milestones text[] not null default '{}'::text[],
  add column if not exists daily_quest_date text,
  add column if not exists daily_quest_progress jsonb not null default '{"veggiesToday":0,"shopsToday":0,"flawlessPushToday":0,"claimedIds":[]}'::jsonb;

-- 3. Add 13 new authentic Malaysian vegetable / high-fiber dishes into private.food_catalog
insert into private.food_catalog (
  id, shop_id, category, price_rm, fullness,
  fiber, protein, hydration, fat, spice, hygiene, processed, color_tag
)
values
  ('mamak_rojak_buah',        'mamak',        'side',  5.50, 22, 20,  5, 18,  8,  6, 84,  8, null),
  ('mamak_sayur_dhal',        'mamak',        'side',  4.00, 20, 22, 10, 16,  6, 10, 86,  4, null),
  ('cr_oyster_kailan',        'chicken_rice', 'side',  5.00, 16, 24,  5, 18,  5,  0, 90,  4, 'green'),
  ('cr_watercress_soup',      'chicken_rice', 'drink', 4.50, 14, 14,  6, 30,  2,  0, 94,  2, 'green'),
  ('cf_garlic_broccoli',      'chap_fan',     'side',  4.00, 16, 26,  7, 16,  5,  0, 90,  2, 'green'),
  ('cf_bitter_gourd_egg',     'chap_fan',     'side',  4.00, 18, 20, 12, 14,  8,  0, 88,  2, 'green'),
  ('cf_stirfry_choy_sum',     'chap_fan',     'side',  3.00, 14, 23,  4, 18,  4,  0, 90,  2, 'green'),
  ('sm_cut_papaya',           'speedmart',    'snack', 3.50, 16, 22,  2, 24,  0,  0, 92,  0, null),
  ('sm_roasted_seaweed',      'speedmart',    'snack', 3.20, 10, 14,  6,  2,  6,  0, 90, 10, 'green'),
  ('w_roasted_veggie_medley', 'western',      'side',  9.00, 22, 25,  6, 18,  8,  1, 92,  2, null),
  ('w_avocado_quinoa_bowl',   'western',      'main', 13.00, 34, 28, 15, 16, 12,  0, 94,  2, 'green'),
  ('jp_seaweed_salad',        'japanese',     'side',  6.00, 14, 20,  4, 20,  4,  1, 94,  4, 'green'),
  ('jp_kinpira_lotus',        'japanese',     'side',  7.00, 18, 24,  5, 12,  4,  2, 92,  4, null)
on conflict (id) do update set
  shop_id   = excluded.shop_id,
  category  = excluded.category,
  price_rm  = excluded.price_rm,
  fullness  = excluded.fullness,
  fiber     = excluded.fiber,
  protein   = excluded.protein,
  hydration = excluded.hydration,
  fat       = excluded.fat,
  spice     = excluded.spice,
  hygiene   = excluded.hygiene,
  processed = excluded.processed,
  color_tag = excluded.color_tag;
