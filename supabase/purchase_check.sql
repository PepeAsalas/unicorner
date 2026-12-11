-- Someone paid for the Archive (Infinity) and says they didn't get it. Supabase -> SQL Editor -> run step 1 first.
-- Nothing here changes anything until step 3.

-- 1. Every purchase recorded since 1 December, newest first.
--    infinity_subs   = bought while signed in, already on an account.
--    infinity_pending = bought without the account id (signed out, or a different email at checkout). It moves onto an
--                       account only when someone signs in to Unicorner with exactly that checkout email.
select 'on account' as kind, p.nickname, u.email as account_email, s.status, s.stripe_customer, s.updated_at
from public.infinity_subs s
left join public.player_profiles p using (user_id)
left join auth.users u on u.id = s.user_id
where s.updated_at > '2026-12-01'
union all
select 'WAITING (not on any account)', null, i.email, i.status, i.stripe_customer, i.updated_at
from public.infinity_pending i
order by updated_at desc;

-- 2. If the buyer's payment (Stripe -> Payments, around 9 Dec) is NOT in step 1 at all, the webhook never recorded it:
--    Stripe -> Developers -> Webhooks -> the stripe-webhook endpoint -> look for a failed checkout.session.completed
--    around that time and press "Resend". Then run step 1 again.

-- 3. Give the access. Put the checkout email from Stripe and the player's Unicorner nickname in, then run.
--    It gives the account a lifetime row and clears the waiting one. Safe to run more than once.
with buyer as (
  select user_id from public.player_profiles where lower(nickname) = lower('THEIR_NICKNAME')
), moved as (
  insert into public.infinity_subs as s (user_id, stripe_customer, stripe_sub, status, period_end, updated_at)
  select b.user_id, i.stripe_customer, i.stripe_sub, 'paid', null, now()
  from buyer b left join public.infinity_pending i on i.email = lower('CHECKOUT_EMAIL')
  on conflict (user_id) do update set status = 'paid', period_end = null, updated_at = now(),
    stripe_customer = coalesce(excluded.stripe_customer, s.stripe_customer),
    stripe_sub = coalesce(excluded.stripe_sub, s.stripe_sub)
  returning user_id
)
delete from public.infinity_pending where email = lower('CHECKOUT_EMAIL') and exists (select 1 from moved);

-- check: one row, status paid. They may need to reload the site (or sign out and in) to see it.
select p.nickname, s.status from public.infinity_subs s join public.player_profiles p using (user_id)
where lower(p.nickname) = lower('THEIR_NICKNAME');
