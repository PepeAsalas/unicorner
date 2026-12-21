-- Ad report: for each ad spot over the last 7 days, how often Google filled it and how often a filled ad was really seen
-- (half of it on screen for a second). One visitor in four reports (ads.js), so multiply counts by about 4 for the total.
-- Paste into Supabase -> SQL Editor -> Run. Read-only.
with slots as (
  select data->>'spot' as spot, data->>'status' as status, (data->>'wide')::boolean as wide
  from public.events where name = 'ad_slot' and created_at >= now() - interval '7 days'
), seen as (
  select data->>'spot' as spot, count(*) as seen
  from public.events where name = 'ad_seen' and created_at >= now() - interval '7 days' group by 1
)
select s.spot,
       count(*)                                               as shown_to_reporting_visitors,
       count(*) filter (where status = 'filled')              as filled,
       count(*) filter (where status = 'unfilled')            as google_had_no_ad,
       count(*) filter (where status = 'none')                as blocked_or_no_answer,
       round(100.0 * count(*) filter (where status = 'filled') / nullif(count(*), 0), 1)            as fill_pct,
       coalesce(max(v.seen), 0)                               as filled_and_seen,
       round(100.0 * coalesce(max(v.seen), 0) / nullif(count(*) filter (where status = 'filled'), 0), 1) as seen_pct_of_filled,
       count(*) filter (where wide)                           as on_wide_screens
from slots s left join seen v on v.spot = s.spot
group by s.spot
order by filled desc;
