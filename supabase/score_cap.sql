-- Scores of 485 or more are held off the leaderboards as likely cheating. They are saved with removed = true;
-- the boards already skip removed scores. A player can email to appeal; to approve, restore the score in the
-- admin panel (or: update player_scores set removed = false where user_id = '<id>' and day = '<date>').
-- Only new scores are affected (the trigger runs on insert, so a restored score stays restored).
-- Paste into Supabase -> SQL Editor -> Run. Safe to run more than once.
create or replace function public.hold_high_score() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.score >= 485 then new.removed := true; end if;
  return new;
end $$;

drop trigger if exists hold_high_score on public.player_scores;
create trigger hold_high_score before insert on public.player_scores
  for each row execute function public.hold_high_score();
