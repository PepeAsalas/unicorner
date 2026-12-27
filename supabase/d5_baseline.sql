-- Before-and-after table for the Daily 5 ad test: players per day and per country, Amsterdam time. Read-only.
-- Paste into Supabase -> SQL Editor -> Run, then export as CSV. Fixed to the 28 days before the test (7 December to 3 January).
-- For the weekly readings change only the two dates in the line marked DATES; the columns stay the same.
-- visitors = people who opened the main game page (/, /es/, /pt/). starts and finishes = people, not games; Archive games don't count.
-- back_next_day_pct = finishers of that day who opened the game page or started a Daily 5 the next day. Empty = that next day isn't over yet.
-- The money (earnings, page views, ad impressions, clicks) is only in AdSense: export the same dates there by day, page and country.
set statement_timeout = '5min';
with p as (select date '2026-12-07' a, date '2027-01-03' b),   -- DATES: first day, last day
ev as (
  select e.visitor, e.name, (e.created_at at time zone 'Europe/Amsterdam')::date d, coalesce(e.data::jsonb->>'country', '??') c
  from public.events e, p
  where e.name in ('view', 'game_start', 'game_finish') and e.data::jsonb->>'mode' is null
    and e.created_at >= p.a::timestamp at time zone 'Europe/Amsterdam' and e.created_at < (p.b + 2)::timestamp at time zone 'Europe/Amsterdam'
), v as (   -- one row per person per day
  select visitor, d, min(c) c, bool_or(name = 'view') vw, bool_or(name = 'game_start') st, bool_or(name = 'game_finish') fi,
         bool_or(name in ('view', 'game_start')) here
  from ev group by 1, 2
), r as (
  select v.*, case when v.fi and v.d + 1 < (now() at time zone 'Europe/Amsterdam')::date then coalesce(n.here, false) end back
  from v left join v n on n.visitor = v.visitor and n.d = v.d + 1
  where v.d between (select a from p) and (select least(b, (now() at time zone 'Europe/Amsterdam')::date - 1) from p)
), days as (select count(distinct d) n from r)
select case when grouping(d) = 0 then 'day' when grouping(c) = 0 then 'country' else 'all days' end as "table",
       case when grouping(d) = 0 then d::text when grouping(c) = 0 then c else 'average per day' end as "row",
       round(count(*) filter (where vw) / (case when grouping(d) = 0 then 1 else (select n from days) end)::numeric, 1) visitors,
       round(count(*) filter (where st) / (case when grouping(d) = 0 then 1 else (select n from days) end)::numeric, 1) starts,
       round(count(*) filter (where fi) / (case when grouping(d) = 0 then 1 else (select n from days) end)::numeric, 1) finishes,
       round(100.0 * count(*) filter (where st and fi) / nullif(count(*) filter (where st), 0), 1) finished_pct,
       round(100.0 * count(*) filter (where back) / nullif(count(back), 0), 1) back_next_day_pct
from r
group by grouping sets ((d), (c), ())
having grouping(c) = 1 or count(*) filter (where vw) >= 280   -- only countries with about 10 visitors a day or more
order by 1 desc, case when grouping(d) = 0 then d::text end, 3 desc;
