-- The "try the new look" trial on the Daily 5: who tried it, what they voted and what they wrote.
-- Run in the Supabase SQL editor. Read only. Votes count once per event; the game asks each browser only once.

-- 1. the vote, by country (all = every country together)
with v as (
  select coalesce(data::jsonb->>'country','??') country, data::jsonb->>'choice' choice
  from public.events where name = 'look_vote'
)
select coalesce(country,'all') country, count(*) votes,
       count(*) filter (where choice='new') new_look, count(*) filter (where choice='old') old_look,
       round(100.0*count(*) filter (where choice='new')/nullif(count(*),0)) as "new %"
from v group by grouping sets ((), (country)) order by votes desc;

-- 2. how many tried it, went back, said "not now", were asked and voted
-- select name, count(*) from public.events where name in ('look_try','look_back','look_later','look_ask','look_vote','look_feedback') group by 1 order by 2 desc;

-- 3. what they wrote
-- select created_at, data::jsonb->>'country' country, data::jsonb->>'choice' choice, data::jsonb->>'text' comment from public.events where name='look_feedback' order by created_at desc limit 200;
