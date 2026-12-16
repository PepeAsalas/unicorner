-- Duels: "Only the gap" becomes the default damage for new duels (quick match included).
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run. Safe to run more than once.
-- Needs duel_damage.sql (already run). Duels already created keep their own setting; a mate duel picked as
-- "Both answers hit" still says so (duel.html always sends the damage setting now).
alter table public.duels alter column dmg set default 'diff';
