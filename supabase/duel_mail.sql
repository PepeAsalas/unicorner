-- Duel emails: "X has played round 2, your turn" and a last call 3 hours before your 24 hours run out.
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run. Safe to run more than once.
-- The sending is done by the Supabase function duel-mail (supabase/functions/duel-mail), every 15 minutes (bottom).
--
--  * only signed-in players in a duel with another signed-in player (links and challenges alike; bots never reach the server)
--  * one "your turn" email per round, one last call per round, at most 5 duel emails a day per player
--  * never to players who ticked "no reminders or Unicorner news" (news_opt_out) or turned duel emails off
--    (duel_mail_off, the link at the bottom of every email: duel-mail-off.html?t=<mail_token>)

alter table public.player_profiles add column if not exists duel_mail_off boolean not null default false;
alter table public.player_profiles add column if not exists mail_token uuid not null default gen_random_uuid();
create unique index if not exists player_profiles_mail_token_idx on public.player_profiles (mail_token);

-- what was sent: one row per duel, player, kind and state of the rival (how many answers they had given)
create table if not exists public.duel_mail (
  duel_id  uuid not null,
  slot     smallint not null,
  kind     text not null check (kind in ('turn', 'last')),
  rival_n  int not null,
  user_id  uuid,
  sent_at  timestamptz not null default now(),
  primary key (duel_id, slot, kind, rival_n)
);
create index if not exists duel_mail_user_idx on public.duel_mail (user_id, sent_at);
alter table public.duel_mail enable row level security;
revoke all on public.duel_mail from anon, authenticated;

-- the emails due now: a player behind their rival in a duel that's still on, not yet told about this round
create or replace function public.duel_mail_due()
returns table (duel_id uuid, code text, slot smallint, kind text, rival_n int, user_id uuid, email text, nick text,
               mail_token uuid, rival text, round int, extra boolean, deadline timestamptz)
language sql stable security definer set search_path = public as $$
  with live as (
    select d.id, d.code, coalesce(d.per, 5) as per, a.slot as sa, a.user_id as ua, a.name as name_a, a.picks as pa,
           b.slot as sb, b.user_id as ub, b.name as name_b, b.picks as pb,
           greatest(a.rounds_at, b.rounds_at, a.joined_at, b.joined_at) + interval '24 hours' as dl
      from duels d
      join duel_players a on a.duel_id = d.id and a.slot = 1
      join duel_players b on b.duel_id = d.id and b.slot = 2
     where d.created_at > now() - interval '30 days'
       and a.user_id is not null and b.user_id is not null
       and duel_outcome(d.surrendered, a.picks, a.rounds_at, a.joined_at, b.picks, b.rounds_at, b.joined_at) is null
  ), behind as (   -- the player who owes a round, from their side
    select id, code, per, sb as slot, ub as uid, name_a as rival, jsonb_array_length(pb) as my_n, jsonb_array_length(pa) as rival_n, dl
      from live where jsonb_array_length(pb) < jsonb_array_length(pa)
    union all
    select id, code, per, sa, ua, name_b, jsonb_array_length(pa), jsonb_array_length(pb), dl
      from live where jsonb_array_length(pa) < jsonb_array_length(pb)
  ), due as (
    select b.*, case when b.dl - now() <= interval '3 hours' then 'last' else 'turn' end as kind from behind b
     where b.dl > now()
  )
  select d.id, d.code, d.slot::smallint, d.kind, d.rival_n, d.uid, coalesce(nullif(p.email, ''), u.email::text), p.nickname,
         p.mail_token, coalesce(nullif(trim(d.rival), ''), 'Your rival'),
         case when d.my_n < 15 then d.my_n / d.per + 1 else 15 / d.per + 1 + (d.my_n - 15) end, d.my_n >= 15, d.dl
    from due d
    join player_profiles p on p.user_id = d.uid
    left join auth.users u on u.id = d.uid
   where not p.news_opt_out and not p.duel_mail_off
     and coalesce(nullif(p.email, ''), u.email::text) like '%@%'
     -- this round's email not sent yet (a last call also covers the "your turn" one it replaces)
     and not exists (select 1 from duel_mail m where m.duel_id = d.id and m.slot = d.slot and m.rival_n = d.rival_n
                      and (m.kind = d.kind or d.kind = 'turn'))
     and (select count(*) from duel_mail m where m.user_id = d.uid and m.sent_at > now() - interval '24 hours') < 5
   order by d.dl
   limit 50
$$;
revoke all on function public.duel_mail_due() from public, anon, authenticated;

-- claim one email before sending it, so two runs can't both send it (true = yours to send)
create or replace function public.duel_mail_claim(p_duel uuid, p_slot smallint, p_kind text, p_rival_n int, p_user uuid)
returns boolean language plpgsql volatile security definer set search_path = public as $$
begin
  insert into duel_mail (duel_id, slot, kind, rival_n, user_id) values (p_duel, p_slot, p_kind, p_rival_n, p_user);
  return true;
exception when unique_violation then return false;
end $$;
revoke all on function public.duel_mail_claim(uuid, smallint, text, int, uuid) from public, anon, authenticated;

-- the unsubscribe link in every email (no sign-in needed: the token is only in that player's emails)
create or replace function public.duel_mail_unsubscribe(p_token uuid, p_on boolean default false)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  update player_profiles set duel_mail_off = not coalesce(p_on, false) where mail_token = p_token;
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke all on function public.duel_mail_unsubscribe(uuid, boolean) from public;
grant execute on function public.duel_mail_unsubscribe(uuid, boolean) to anon, authenticated;

-- every 15 minutes
create extension if not exists pg_net;
select cron.unschedule(jobid) from cron.job where jobname = 'duel-mail';
select cron.schedule('duel-mail', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://yujhjepukzdahsppntua.supabase.co/functions/v1/duel-mail',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1amhqZXB1a3pkYWhzcHBudHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2NDMzNDcsImV4cCI6MjEwNTIxOTM0N30.YIOdtL7tJnNLPFPy19QuXe6w3Dcnz6Xedw0tFGdV_CE"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 120000)
$$);
