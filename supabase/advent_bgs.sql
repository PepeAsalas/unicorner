-- Advent backgrounds follow the account: each background won in a calendar mini game is saved here, per account when
-- signed in, per browser otherwise (signing in claims the browser's). Run once in Supabase → SQL Editor.
-- Needs advent.sql (advent_owner) first.
create table if not exists public.advent_bgs (
  owner      text not null,          -- 'u:<user id>' or 'v:<visitor id>'
  bg         text not null check (bg in ('x-stadium', 'x-village', 'x-floodlit', 'x-fireside')),
  won_at     timestamptz not null default now(),
  primary key (owner, bg)
);
alter table public.advent_bgs enable row level security;
revoke all on public.advent_bgs from anon, authenticated;

-- save a background you've won
create or replace function public.advent_bg_save(p_bg text, p_visitor text)
returns void language plpgsql volatile security definer set search_path = public as $$
declare o text := advent_owner(p_visitor);
begin
  if o is null then raise exception 'no owner'; end if;
  if p_bg not in ('x-stadium', 'x-village', 'x-floodlit', 'x-fireside') then raise exception 'unknown background'; end if;
  insert into advent_bgs (owner, bg) values (o, p_bg) on conflict do nothing;
end $$;

-- your backgrounds; when signed in, the browser's are moved to the account first
create or replace function public.advent_bgs_mine(p_visitor text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare o text := advent_owner(p_visitor);
begin
  if o is null then return '[]'; end if;
  if auth.uid() is not null and p_visitor is not null and length(p_visitor) between 8 and 80 then
    insert into advent_bgs (owner, bg) select o, bg from advent_bgs where owner = 'v:' || p_visitor on conflict do nothing;
    delete from advent_bgs where owner = 'v:' || p_visitor;
  end if;
  return (select coalesce(jsonb_agg(bg order by bg), '[]') from advent_bgs where owner = o);
end $$;

grant execute on function public.advent_bg_save(text, text), public.advent_bgs_mine(text) to anon, authenticated;
