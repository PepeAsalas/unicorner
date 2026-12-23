-- Ad report, last 7 complete days (Amsterdam time): for each ad spot, how often Google filled it and how often a filled ad was
-- really seen (at least half of it on screen for one unbroken second, with the tab open).
-- One visitor in four reports (ads.js): multiply the counts by 4, never the percentages.
-- fill_pct = filled out of the times Google gave a final answer. blocked (no answer at all: ad blocker), waiting (Google still
-- busy after 20 seconds) and left (gone within 6 seconds) are shown apart and don't lower it.
-- Paste into Supabase -> SQL Editor -> Run. Read-only. It only counts version 4 of the counter: before it, "loading" was taken for
-- a final answer and Google's own hidden helpers were counted as empty ads.
with ev as (
  select name, data::jsonb d from public.events
  where name in ('ad_slot', 'ad_seen') and data::jsonb->>'v' = '4'
    and created_at >= ((now() at time zone 'Europe/Amsterdam')::date - 7)::timestamp at time zone 'Europe/Amsterdam'
    and created_at <  ((now() at time zone 'Europe/Amsterdam')::date)::timestamp at time zone 'Europe/Amsterdam'
), t as (
  select d->>'spot' spot, d->>'width' width, d->>'look' look,
         count(*) filter (where name = 'ad_slot') asked,
         count(*) filter (where name = 'ad_slot' and d->>'status' = 'filled') filled,
         count(*) filter (where name = 'ad_slot' and d->>'status' like 'unfill%') no_ad,
         count(*) filter (where name = 'ad_slot' and d->>'status' = 'none') blocked,
         count(*) filter (where name = 'ad_slot' and d->>'status' = 'loading') waiting,
         count(*) filter (where name = 'ad_slot' and d->>'status' = 'left') left_early,
         count(*) filter (where name = 'ad_seen') seen
  from ev group by grouping sets ((d->>'spot', d->>'width', d->>'look'), (d->>'spot'))
)
select spot, coalesce(width, 'all') width, coalesce(look, 'all') look, asked, filled, no_ad, blocked, waiting, left_early,
       round(100.0 * filled / nullif(filled + no_ad, 0), 1) fill_pct, seen, round(100.0 * seen / nullif(filled, 0), 1) seen_pct,
       case when filled < 30 then 'few data' when 100.0 * filled / nullif(filled + no_ad, 0) < 50 then 'LOW FILL' when 100.0 * seen / nullif(filled, 0) < 40 then 'LOW SEEN' else '' end flag
from t order by sum(asked) over (partition by spot) desc, spot, asked desc;

-- the bottom anchor on articles (phones), counted apart:
-- select data::jsonb->>'status' status, count(*) from public.events where name = 'ad_anchor' and created_at >= now() - interval '7 days' group by 1;
-- themes and test groups are in data->>'theme' and data->>'group', the size drawn in data->>'size'.
