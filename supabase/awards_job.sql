-- Last week's awards went missing on Mondays: the page itself recomputed the week's trophies while it waited,
-- that got too slow and hit the time limit, so the box stayed hidden. Now a scheduled job does the work.
-- Paste into Supabase -> SQL Editor -> Run. Safe to run more than once.

-- 1) work out last week's trophies now (the editor allows the time this needs)
set statement_timeout = '15min';
select public.lg_compute_week(date_trunc('week', (now() at time zone 'Europe/Amsterdam')::date)::date - 7);

-- 2) the page functions just read, they don't compute
create or replace function public.lg_awards()
returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t date := (now() at time zone 'Europe/Amsterdam')::date;
        lw date := date_trunc('week', t)::date - 7;
begin
  -- trophies are worked out by the weekly-awards job (awards_job.sql), never while a page waits
  return json_build_object(
    'week', lw, 'week_no', to_char(lw, 'IW')::int,
    'players', (select count(distinct s.user_id) from player_scores s join player_profiles p on p.user_id = s.user_id
                 where s.day between lw and lw + 6 and not s.removed),
    'podium', coalesce((select json_agg(r order by r.total desc, r.nickname) from (
       select p.nickname, p.kit, sum(s.score)::int as total
       from player_scores s join player_profiles p on p.user_id = s.user_id
       where s.day between lw and lw + 6 and not s.removed
       group by p.user_id, p.nickname, p.kit order by total desc, p.nickname limit 3) r), '[]'::json),
    'mine', case when uid is null then null else coalesce((select json_agg(json_build_object('trophy', a.trophy, 'detail', a.detail))
       from weekly_awards a where a.week = lw and a.user_id = uid), '[]'::json) end);
end $$;

create or replace function public.lg_my_trophies()
returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := lg_uid(); t date := (now() at time zone 'Europe/Amsterdam')::date;
        wk date := date_trunc('week', t)::date;
begin
  -- trophies are worked out by the weekly-awards job (awards_job.sql), never while a page waits
  return json_build_object(
    'trophies', coalesce((select json_agg(json_build_object('week', a.week, 'week_no', to_char(a.week, 'IW')::int, 'trophy', a.trophy, 'detail', a.detail) order by a.week desc)
                 from weekly_awards a where a.user_id = uid), '[]'::json),
    'week', (select json_build_object('start', wk, 'total', coalesce(me.total, 0), 'days', coalesce(me.days, 0), 'screamers', coalesce(me.scr, 0),
                     'rank', (select count(*) + 1 from (select s.user_id, sum(s.score) tot from player_scores s join player_profiles p on p.user_id = s.user_id
                                where s.day between wk and t and not s.removed group by s.user_id) o where o.tot > coalesce(me.total, 0)),
                     'players', (select count(distinct s.user_id) from player_scores s join player_profiles p on p.user_id = s.user_id
                                  where s.day between wk and t and not s.removed))
             from (select sum(s.score)::int total, count(*)::int days,
                          sum((select count(*) from jsonb_array_elements(coalesce(s.picks, '[]'::jsonb)) x where jsonb_typeof(x) = 'array' and x->>2 = '100'))::int scr
                     from player_scores s where s.user_id = uid and s.day between wk and t and not s.removed) me));
end $$;

-- 3) the job: Monday and Tuesday every 6 hours (UTC), last week's trophies; Tuesday's run makes them final
select cron.schedule('weekly-awards', '23 */6 * * 1,2', $$
  set statement_timeout = '15min';
  select public.lg_compute_week(date_trunc('week', (now() at time zone 'Europe/Amsterdam')::date)::date - 7);
$$);
