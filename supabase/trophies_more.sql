-- Unicorner: eight more weekly trophies for the new trophy cabinet.
--   early bird, the treble, centurion (100-day streak), full circle (Rosco), the million, house beater (Stable Hand),
--   the doorman (In or Out) and the duel belt.
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run. Safe to run more than once.
-- It adds one function next to lg_compute_week and puts both in the weekly job. The twelve old trophies don't change.
-- Weeks run Monday to Sunday, Amsterdam time, and only players with a nickname take part, same as the others.

create or replace function public.lg_compute_week_more(p_week date)
returns void language plpgsql security definer set search_path = public as $$
declare t date := (now() at time zone 'Europe/Amsterdam')::date; we date := p_week + 6;
        mine text[] := array['early', 'treble', 'century', 'rosco', 'million', 'house', 'door', 'belt'];
begin
  -- only finished weeks, and never one that is more than a week old: those are settled
  if p_week is null or p_week <> date_trunc('week', p_week)::date or we >= t or t > p_week + 13 then return; end if;
  perform pg_advisory_xact_lock(hashtext('uc-week-' || p_week::text));
  delete from weekly_awards where week = p_week and trophy = any (mine);

  -- Early Bird: the first player of the day to finish the Daily 5 (days = how many mornings that week)
  insert into weekly_awards (week, user_id, trophy, detail)
    select p_week, f.user_id, 'early', jsonb_build_object('days', count(*))
    from (select distinct on (s.day) s.day, s.user_id
            from player_scores s join player_profiles p on p.user_id = s.user_id
           where s.day between p_week and we and not s.removed
             and (s.created_at at time zone 'Europe/Amsterdam')::date = s.day
           order by s.day, s.created_at, s.user_id) f
    group by f.user_id;

  -- The Treble: top 10 of the week in the Daily 5, Rosco and Millions
  insert into weekly_awards (week, user_id, trophy, detail)
    with d as (select s.user_id, rank() over (order by sum(s.score) desc) rk from player_scores s join player_profiles p on p.user_id = s.user_id
                where s.day between p_week and we and not s.removed group by s.user_id having sum(s.score) > 0),
         r as (select s.user_id, rank() over (order by sum(s.score) desc) rk from rosco_results s join player_profiles p on p.user_id = s.user_id
                where s.day between p_week and we and s.done group by s.user_id having sum(s.score) > 0),
         m as (select s.user_id, rank() over (order by sum(s.score) desc) rk from millon_results s join player_profiles p on p.user_id = s.user_id
                where s.day between p_week and we group by s.user_id having sum(s.score) > 0)
    select p_week, d.user_id, 'treble', jsonb_build_object('daily', d.rk, 'rosco', r.rk, 'millon', m.rk)
    from d join r using (user_id) join m using (user_id) where d.rk <= 10 and r.rk <= 10 and m.rk <= 10;

  -- Centurion: a streak of 100+ days still going this week (once per player, ever)
  insert into weekly_awards (week, user_id, trophy, detail)
    with dd as (select user_id, day from player_days where day <= we
                union select user_id, day from player_scores where day <= we and not removed),
         isl as (select user_id, day, day - (row_number() over (partition by user_id order by day))::int as g from dd),
         runs as (select user_id, min(day) s, max(day) e, count(*) n from isl group by user_id, g)
    select distinct p_week, r.user_id, 'century', jsonb_build_object('days', 100)
    from runs r join player_profiles p on p.user_id = r.user_id
    where r.n >= 100 and r.e >= p_week and r.s + 99 <= we
      and not exists (select 1 from weekly_awards a where a.user_id = r.user_id and a.trophy = 'century' and a.week < p_week);

  -- Full Circle: a Rosco finished with every letter right
  insert into weekly_awards (week, user_id, trophy, detail)
    select p_week, r.user_id, 'rosco', jsonb_build_object('days', count(*))
    from rosco_results r join player_profiles p on p.user_id = r.user_id
    where r.day between p_week and we and r.done and r.total > 0 and r.score >= r.total group by r.user_id;

  -- The Million: Millions finished with all the money
  insert into weekly_awards (week, user_id, trophy, detail)
    select p_week, r.user_id, 'million', jsonb_build_object('days', count(*))
    from millon_results r join player_profiles p on p.user_id = r.user_id
    where r.day between p_week and we and r.score = 1000000 group by r.user_id;

  -- House Beater: Stable Hand's target hit exactly
  insert into weekly_awards (week, user_id, trophy, detail)
    select p_week, r.user_id, 'house', jsonb_build_object('days', count(*))
    from stablehand_results r join player_profiles p on p.user_id = r.user_id
    where r.day between p_week and we and r.done and r.target > 0 and r.total = r.target group by r.user_id;

  -- The Doorman: the rule of In or Out found without a wrong guess
  insert into weekly_awards (week, user_id, trophy, detail)
    select p_week, r.user_id, 'door', jsonb_build_object('days', count(*))
    from inout_results r join player_profiles p on p.user_id = r.user_id
    where r.day between p_week and we and not r.gave_up and r.score is not null and r.wrong = 0 group by r.user_id;

  -- Duel Belt: most duels won against other signed-in players (at least 3; the same rival counts 3 times at most)
  insert into weekly_awards (week, user_id, trophy, detail)
    with ds as (select a.user_id ua, b.user_id ub, a.picks pa, b.picks pb, least(jsonb_array_length(a.picks), jsonb_array_length(b.picks)) n
                  from duel_players a join duel_players b on b.duel_id = a.duel_id and b.slot = 2
                 where a.slot = 1 and a.user_id is not null and b.user_id is not null and a.user_id <> b.user_id
                   and (greatest(a.rounds_at, b.rounds_at) at time zone 'Europe/Amsterdam')::date between p_week and we),
         hp as (select ua, ub, n, duel_hp(pa, pb, n) h from ds where n > 0),
         won as (select case when h[1] > h[2] then ua else ub end w, case when h[1] > h[2] then ub else ua end l
                   from hp where duel_over(h, n) and h[1] <> h[2]),
         tot as (select w, sum(least(c, 3))::int n from (select w, l, count(*) c from won group by w, l) x group by w)
    select p_week, tot.w, 'belt', jsonb_build_object('won', tot.n)
    from tot join player_profiles p on p.user_id = tot.w
    where tot.n >= 3 and tot.n = (select max(tot.n) from tot join player_profiles q on q.user_id = tot.w);
end $$;
revoke all on function public.lg_compute_week_more(date) from public, anon, authenticated;

-- the weekly job now works out both sets
select cron.schedule('weekly-awards', '23 */6 * * 1,2', $$
  set statement_timeout = '15min';
  select public.lg_compute_week(date_trunc('week', (now() at time zone 'Europe/Amsterdam')::date)::date - 7);
  select public.lg_compute_week_more(date_trunc('week', (now() at time zone 'Europe/Amsterdam')::date)::date - 7);
$$);

-- and last week's new trophies right now
set statement_timeout = '15min';
select public.lg_compute_week_more(date_trunc('week', (now() at time zone 'Europe/Amsterdam')::date)::date - 7);
