-- Chat moderators picked by the owner, from the chat itself: tap ⋯ on someone's message, then Make mod / Remove mod.
-- Only the owner sees those buttons and only the owner can do it (checked here in the database, not just in the page).
-- Mods are no longer "everyone on the crew list": the people who are crew today are kept as mods once, then it's up to you.
-- Before running: put YOUR chat nickname in step 1. Paste into Supabase -> SQL Editor -> Run. Safe to run more than once.

create table if not exists public.chat_owner (user_id uuid primary key);
create table if not exists public.chat_mods (user_id uuid primary key, added_by uuid, created_at timestamptz not null default now());
alter table public.chat_owner enable row level security;
alter table public.chat_mods enable row level security;
revoke all on public.chat_owner, public.chat_mods from anon, authenticated;

-- 1) the owner: YOUR nickname goes between the quotes
insert into public.chat_owner (user_id)
  select user_id from public.player_profiles where lower(nickname) = lower('YOUR_NICKNAME')
  on conflict do nothing;

-- 2) today's mods (the crew list) stay mods
insert into public.chat_mods (user_id)
  select p.user_id from public.player_profiles p where coalesce(public.lg_is_crew(p.user_id), false)
  on conflict do nothing;

create or replace function public.chat_is_owner(u uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select u is not null and exists (select 1 from chat_owner where user_id = u)
$$;
revoke all on function public.chat_is_owner(uuid) from public, anon, authenticated;

create or replace function public.chat_is_mod(u uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select u is not null and (exists (select 1 from chat_mods where user_id = u) or chat_is_owner(u))
$$;
revoke all on function public.chat_is_mod(uuid) from public, anon, authenticated;

-- the chat tells the page whether you're the owner (to show Make mod / Remove mod)
create or replace function public.chat_recent(p_before bigint default null)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(r order by (r->>'id')::bigint) from (
        select chat_row(m, auth.uid()) r from chat_messages m
         where not m.hidden and (p_before is null or m.id < p_before)
           and not exists (select 1 from chat_blocks b where b.user_id = auth.uid() and b.blocked = m.user_id)
         order by m.id desc limit 60) x where r is not null), '[]'::jsonb),
    'me', case when auth.uid() is null then null else jsonb_build_object(
        'nick', (select nickname from player_profiles where user_id = auth.uid()),
        'mod', chat_is_mod(auth.uid()),
        'owner', chat_is_owner(auth.uid()),
        'muted_until', (select until from chat_bans where user_id = auth.uid() and until > now())) end)
$$;

-- owner only: make a player a mod (p_on true) or take it away (false)
create or replace function public.chat_set_mod(p_nick text, p_on boolean)
returns text language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := sq_need_profile(); them uuid := sq_user(p_nick);
begin
  if not chat_is_owner(uid) then raise exception 'Only the owner can do that'; end if;
  if them is null then raise exception 'Player not found'; end if;
  if chat_is_owner(them) then raise exception 'That''s you, the owner'; end if;
  if p_on then
    insert into chat_mods (user_id, added_by) values (them, uid) on conflict (user_id) do nothing;
    delete from chat_bans where user_id = them;
    return 'mod';
  end if;
  delete from chat_mods where user_id = them;
  return 'unmod';
end $$;
revoke all on function public.chat_set_mod(text, boolean) from public, anon;
grant execute on function public.chat_set_mod(text, boolean) to authenticated;

-- check: who is owner and who are the mods now
select 'owner' as role, p.nickname from chat_owner o join player_profiles p on p.user_id = o.user_id
union all select 'mod', p.nickname from chat_mods m join player_profiles p on p.user_id = m.user_id;
