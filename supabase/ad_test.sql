-- The results-ad order test (from 4 January 2027, phones on the new look, not members): A = ad after "Up next", B = ad right after
-- the challenge and share buttons. Everybody in the test is recorded once (event ab_d5ad), not one in four.
-- Per group: players, % who started another game later that day, % who shared, % who came back the next day, with the 95% margin.
-- Paste into Supabase -> SQL Editor -> Run. Read-only. The last 2 days are left out: their next day isn't over yet.
set statement_timeout = '5min';
with g as (
  select visitor, min(data::jsonb->>'group') grp, min(created_at) at, (min(created_at) at time zone 'Europe/Amsterdam')::date d
  from public.events where name = 'ab_d5ad' group by visitor having count(distinct data::jsonb->>'group') = 1
), o as (
  select g.grp, g.visitor,
    max((e.name in ('rosco_start', 'millon_start', 'stablehand_start', 'inout_finish', 'duel_bot', 'duel_quick', 'duel_challenge', 'duel_join')
         and e.created_at > g.at and (e.created_at at time zone 'Europe/Amsterdam')::date = g.d)::int) nxt,
    max((e.name in ('challenge_sent', 'share_click') and e.created_at between g.at - interval '1 minute' and g.at + interval '1 day')::int) shr,
    max(((e.created_at at time zone 'Europe/Amsterdam')::date = g.d + 1)::int) ret
  from g left join public.events e on e.visitor = g.visitor and e.created_at between g.at - interval '1 minute' and g.at + interval '2 days'
  where g.d < (now() at time zone 'Europe/Amsterdam')::date - 1 and g.d >= date '2027-01-04'
  group by 1, 2
), r as (select grp, count(*) n, avg(coalesce(nxt, 0)) a, avg(coalesce(shr, 0)) b, avg(coalesce(ret, 0)) c from o group by grp)
select grp "group", n players,
  round(100 * a, 1) "next game %", round(196 * sqrt(a * (1 - a) / n), 1) "+/-",
  round(100 * b, 1) "shared %", round(196 * sqrt(b * (1 - b) / n), 1) "+/- ",
  round(100 * c, 1) "next day %", round(196 * sqrt(c * (1 - c) / n), 1) "+/-  "
from r order by grp;
