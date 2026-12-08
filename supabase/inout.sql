-- In or Out leaderboard: a signed-in player's finished game for the day (one per account per day), today's board
-- (lowest score first: players tried + 3 per wrong rule guess) and your own place. Gave-ups are kept but not ranked.
-- Reads player_profiles for nicknames and kits, like the Rosco board.
-- Paste into Supabase -> SQL Editor -> Run. Safe to run more than once.

create table if not exists public.inout_results (
  user_id    uuid not null references auth.users(id) on delete cascade,
  day        date not null,
  score      int,
  tried      int not null default 0,
  wrong      int not null default 0,
  gave_up    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.inout_results enable row level security;
revoke all on public.inout_results from anon, authenticated;
create index if not exists inout_results_day on public.inout_results (day, score) where not gave_up;

-- save my finished game. The first save wins (no second go on another device).
create or replace function public.inout_save(p_day text, p_tried int, p_wrong int, p_gave_up boolean)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); t int := greatest(coalesce(p_tried, 0), 0); w int := greatest(coalesce(p_wrong, 0), 0); g boolean := coalesce(p_gave_up, false);
begin
  if uid is null then raise exception 'sign in first'; end if;
  if p_day::date not between (now() at time zone 'Europe/Amsterdam')::date - 1 and (now() at time zone 'Europe/Amsterdam')::date + 1 then
    raise exception 'not today''s game';
  end if;
  if t > 300 or w > 60 then raise exception 'not a real game'; end if;
  insert into inout_results (user_id, day, score, tried, wrong, gave_up)
  values (uid, p_day::date, case when g then null else t + 3 * w end, t, w, g)
  on conflict (user_id, day) do nothing;
  return (select jsonb_build_object('score', r.score, 'gave_up', r.gave_up) from inout_results r where r.user_id = uid and r.day = p_day::date);
end $$;

-- today's board: top 10, how many finished, and my place (null if I'm not on it)
create or replace function public.inout_board(p_day text)
returns json language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); d date := p_day::date; td json; tn int; tme json;
begin
  if d not between (now() at time zone 'Europe/Amsterdam')::date - 1 and (now() at time zone 'Europe/Amsterdam')::date + 1 then
    raise exception 'not an In or Out day';
  end if;
  with r as (
    select r.user_id, p.nickname, r.score, r.tried, r.wrong, p.kit, p.kits,
           rank() over (order by r.score, r.wrong, r.updated_at) as rk
    from inout_results r join player_profiles p on p.user_id = r.user_id
    where r.day = d and not r.gave_up and r.score is not null)
  select coalesce(json_agg(json_build_object('nickname', nickname, 'score', score, 'tried', tried, 'wrong', wrong, 'rank', rk,
                                             'me', user_id = uid, 'kit', kit, 'kits', kits) order by rk) filter (where rk <= 10), '[]'::json),
         count(*),
         (select json_build_object('rank', x.rk, 'score', x.score) from r x where x.user_id = uid)
    into td, tn, tme from r;
  return json_build_object('day', d, 'rows', td, 'players', tn, 'me', tme);
end $$;

revoke all on function public.inout_save(text, int, int, boolean) from public, anon;
grant execute on function public.inout_save(text, int, int, boolean) to authenticated;
revoke all on function public.inout_board(text) from public;
grant execute on function public.inout_board(text) to anon, authenticated;
