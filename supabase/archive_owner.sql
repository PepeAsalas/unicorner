-- Give an account the full Archive for free, for good (the owner, testers): a lifetime row like a one-time purchase.
-- Put the account's Unicorner nickname in, then Supabase -> SQL Editor -> Run. Safe to run more than once.
insert into public.infinity_subs (user_id, status, updated_at)
select user_id, 'paid', now() from public.player_profiles where lower(nickname) = lower('YOUR_NICKNAME')
on conflict (user_id) do update set status = 'paid', updated_at = now();

-- check: one row, status paid
select p.nickname, s.status from public.infinity_subs s join public.player_profiles p using (user_id)
where lower(p.nickname) = lower('YOUR_NICKNAME');
