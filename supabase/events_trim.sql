-- Disk IO: stop storing rejected answers twice. Every wrong answer typed (about 35,000 a day) was saved as a raw event
-- AND counted into upkeep_rejections, the daily summary the rejected-answers check reads. Now it is counted just
-- before saving and the raw copy is skipped. The summary, the daily check and everything else work as before.
-- Paste into Supabase -> SQL Editor -> Run. Safe to run again.

-- 1. count rejected answers before the event would be saved (same counting function as before)
drop trigger if exists events_tally_rejects on public.events;
create trigger events_tally_rejects before insert on public.events
  for each row when (new.name in ('rejected', 'rosco_reject', 'stablehand_reject'))
  execute function public.upkeep_tally();

-- 2. then don't store the raw row (before-insert triggers run in name order: events_set_country, events_tally_rejects, events_zskip_rejects)
create or replace function public.events_skip_row() returns trigger language plpgsql as $$ begin return null; end $$;
drop trigger if exists events_zskip_rejects on public.events;
create trigger events_zskip_rejects before insert on public.events
  for each row when (new.name in ('rejected', 'rosco_reject', 'stablehand_reject'))
  execute function public.events_skip_row();

-- 3. tidy up: raw rejected rows older than 2 days are already counted, and noise the site no longer sends
delete from public.events
where (name in ('rejected', 'rosco_reject', 'stablehand_reject') and created_at < now() - interval '2 days')
   or name in ('app_strip_shown', 'ab_tomorrow', 'kit_skip_all', 'howto_open', 'howto_done', 'home_click', 'question_left',
               'kit_unlock', 'rosco_intro', 'duel_view', 'duel_inbox');

-- 4. (optional, run on its own afterwards) hand the freed space back:  vacuum public.events;
