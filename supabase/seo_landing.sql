-- Which pages bring new players: visits that arrive from another site (Google above all), by the page they land on,
-- and how many of those visitors play a game within a day. Read-only. Paste into Supabase -> SQL Editor -> Run.
-- 'landing' is sent by landing.js (from 22 December 2026), once per visit, only for visits from outside the site.
-- Light on the database: every part reads events by name and date (the events_name_created index), never the whole table.
-- "new" = no earlier visit or game seen from that visitor in the 90 days before (page views, landings and game starts).
with landings as (
  select visitor, created_at, data->>'path' as page, data->>'ref' as ref
  from public.events
  where name = 'landing' and created_at >= now() - interval '28 days' and coalesce(data->>'member', 'false') <> 'true'
), seen_before as (
  select visitor, min(created_at) as first_seen
  from public.events
  where name in ('view', 'landing', 'game_start', 'millon_start', 'stablehand_start', 'rosco_intro', 'rosco_finish', 'inout_finish', 'infinity_start')
    and created_at >= now() - interval '118 days'
  group by visitor
), games as (
  select visitor, created_at
  from public.events
  where name in ('game_start', 'game_finish', 'millon_start', 'stablehand_start', 'rosco_finish', 'inout_finish', 'infinity_start')
    and created_at >= now() - interval '29 days'
), rows as (
  select l.page, l.ref,
         bool_or(s.first_seen is null or s.first_seen >= l.created_at - interval '5 seconds') as is_new,
         bool_or(g.visitor is not null) as played
  from landings l
  left join seen_before s on s.visitor = l.visitor
  left join games g on g.visitor = l.visitor and g.created_at between l.created_at and l.created_at + interval '1 day'
  group by l.visitor, l.created_at, l.page, l.ref
)
select page,
       count(*)                                      as landings,
       count(*) filter (where ref like '%google%')   as from_google,
       count(*) filter (where is_new)                as new_visitors,
       count(*) filter (where played)                as went_on_to_play,
       count(*) filter (where is_new and played)     as new_who_played,
       round(100.0 * count(*) filter (where is_new and played) / nullif(count(*) filter (where is_new), 0), 1) as new_play_pct
from rows
group by page
order by new_visitors desc
limit 60;

-- The same by referring site (google, bing, duckduckgo, chatgpt.com, instagram...):
-- select data->>'ref' as ref, count(*) from public.events
-- where name = 'landing' and created_at >= now() - interval '28 days' group by 1 order by 2 desc limit 30;
