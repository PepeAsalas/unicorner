-- Fair duels (players' ideas from the chat):
--  A · fresh questions: duel_seen_qs() tells the game which questions you (and the player you challenge) have already
--      played, so a new duel picks unseen ones first; quick match only pairs you with a waiting duel that has at least
--      5 main questions you have never played.
--  B · a clearer table: this month's W-D-L sits next to the rating, and you need 10 rated duels this month to be ranked.
--  C · daily cap: only your first 10 duels of the day move your rating; more duels still count in your record.
-- Ratings are replayed from every finished duel, so B and C also apply to this month's duels already played.
-- Paste into Supabase -> SQL Editor -> Run. Safe to run more than once.

-- every question a player has actually played in a duel (only the questions answered, not the unplayed spares)
create or replace function public.duel_seen_ids(p_user uuid)
returns table (id text, n bigint) language sql stable security definer set search_path = public as $$
  select z.id, count(*) from duel_players p join duels d on d.id = p.duel_id,
         jsonb_array_elements_text(d.qset) with ordinality z(id, i)
   where p.user_id = p_user and z.i <= jsonb_array_length(coalesce(p.picks, '[]'::jsonb))
   group by z.id
$$;
revoke all on function public.duel_seen_ids(uuid) from public, anon, authenticated;

-- for the game: {"mine": {id: times}, "them": {id: times}} (them = the player you are about to challenge, by nickname)
create or replace function public.duel_seen_qs(p_nick text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_them uuid;
begin
  if auth.uid() is null then return '{}'::jsonb; end if;
  if p_nick is not null then select user_id into v_them from player_profiles where lower(nickname) = lower(trim(p_nick)); end if;
  return jsonb_build_object(
    'mine', coalesce((select jsonb_object_agg(id, n) from duel_seen_ids(auth.uid())), '{}'::jsonb),
    'them', case when v_them is null then '{}'::jsonb else coalesce((select jsonb_object_agg(id, n) from duel_seen_ids(v_them)), '{}'::jsonb) end);
end $$;
grant execute on function public.duel_seen_qs(text) to authenticated;

create or replace function public.duel_elo_compute()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  x record; P jsonb := '{}'; PR jsonb := '{}'; SN jsonb := '{}'; DL jsonb := '{}';
  cur text := to_char(now() at time zone 'Europe/Amsterdam', 'YYYY-MM');
  ka text; kb text; pa jsonb; pb jsonb; ra numeric; rb numeric; ea numeric; sa numeric; m numeric; f numeric; kk numeric; kb2 numeric;
  da numeric; db numeric; pk text; recent jsonb; n int; h int[]; lo int; u text; season text;
  dday text; ua_on boolean; ub_on boolean; cap int := 10;
begin
  for x in
    with base as (
      select d.code, d.surrendered_at, a.user_id ua, b.user_id ub, a.picks apk, b.picks bpk,
             a.rounds_at x_ra, b.rounds_at x_rb, a.joined_at x_ja, b.joined_at x_jb,
             duel_outcome(d.surrendered, a.picks, a.rounds_at, a.joined_at, b.picks, b.rounds_at, b.joined_at) oc
        from duels d
        join duel_players a on a.duel_id = d.id and a.slot = 1
        join duel_players b on b.duel_id = d.id and b.slot = 2
       where a.user_id is not null and b.user_id is not null and a.user_id <> b.user_id)
    select * from (select *, case oc->>'how'
                when 'ko' then greatest(x_ra, x_rb)
                when 'gave_up' then coalesce(surrendered_at, greatest(x_ra, x_rb, x_ja, x_jb))
                else greatest(x_ra, x_rb, x_ja, x_jb) + interval '24 hours' end ended
      from base where oc is not null) q
     order by q.ended, q.code
  loop
    season := to_char(x.ended at time zone 'Europe/Amsterdam', 'YYYY-MM');
    ka := x.ua::text; kb := x.ub::text;
    -- bring both players into this season (soft reset for every month boundary they crossed)
    foreach u in array array[ka, kb] loop
      if not P ? u then P := P || jsonb_build_object(u, jsonb_build_object('r', 1000, 'g', 0, 's', season, 'sg', 0, 'sw', 0, 'sd', 0, 'sl', 0, 'day', '', 'dn', 0)); end if;
      if P->u->>'s' < season then
        SN := jsonb_set(SN, array[P->u->>'s'], coalesce(SN->(P->u->>'s'), '{}') || jsonb_build_object(u, jsonb_build_object('r', P->u->'r', 'g', P->u->'g', 'sg', P->u->'sg')));
        n := (extract(year from to_date(season, 'YYYY-MM')) * 12 + extract(month from to_date(season, 'YYYY-MM')))
           - (extract(year from to_date(P->u->>'s', 'YYYY-MM')) * 12 + extract(month from to_date(P->u->>'s', 'YYYY-MM')));
        P := jsonb_set(P, array[u], (P->u) || jsonb_build_object('r', 1000 + ((P->u->>'r')::numeric - 1000) / power(2, n), 's', season, 'sg', 0, 'sw', 0, 'sd', 0, 'sl', 0));
      end if;
    end loop;
    pa := P->ka; pb := P->kb; ra := (pa->>'r')::numeric; rb := (pb->>'r')::numeric;
    lo := (x.oc->>'loser')::int;
    sa := case lo when 0 then 0.5 when 2 then 1 else 0 end;
    ea := 1 / (1 + power(10, (rb - ra) / 400));
    if x.oc->>'how' in ('gave_up') or (x.oc->>'how' = 'timeout' and jsonb_array_length(x.apk) <> jsonb_array_length(x.bpk)) then m := 0.8;
    elsif lo = 0 then m := 1;
    else n := least(jsonb_array_length(x.apk), jsonb_array_length(x.bpk)); h := duel_hp(x.apk, x.bpk, n);
         m := 0.8 + 0.7 * least(1, abs(h[1] - h[2]) / 300.0); end if;
    -- repeat opponents within 7 days count less
    pk := least(ka, kb) || ':' || greatest(ka, kb);
    recent := coalesce((select jsonb_agg(t) from jsonb_array_elements_text(coalesce(PR->pk, '[]')) t where t::timestamptz > x.ended - interval '7 days'), '[]');
    f := power(0.5, jsonb_array_length(recent));
    PR := PR || jsonb_build_object(pk, recent || to_jsonb(x.ended::text));
    kk := case when (pa->>'g')::int < 5 then 80 else 40 end;
    kb2 := case when (pb->>'g')::int < 5 then 80 else 40 end;
    -- daily cap: only your first 10 duels of the day (Amsterdam) move your rating; the rest still count in your record
    dday := to_char(x.ended at time zone 'Europe/Amsterdam', 'YYYY-MM-DD');
    if coalesce(pa->>'day', '') <> dday then pa := pa || jsonb_build_object('day', dday, 'dn', 0); end if;
    if coalesce(pb->>'day', '') <> dday then pb := pb || jsonb_build_object('day', dday, 'dn', 0); end if;
    ua_on := coalesce((pa->>'dn')::int, 0) < cap; ub_on := coalesce((pb->>'dn')::int, 0) < cap;
    da := case when ua_on then kk * m * f * (sa - ea) else 0 end;
    db := case when ub_on then kb2 * m * f * ((1 - sa) - (1 - ea)) else 0 end;
    P := jsonb_set(P, array[ka], pa || jsonb_build_object('r', ra + da, 'g', (pa->>'g')::int + case when ua_on then 1 else 0 end,
         'sg', (pa->>'sg')::int + case when ua_on then 1 else 0 end, 'dn', coalesce((pa->>'dn')::int, 0) + 1,
         'sw', coalesce((pa->>'sw')::int, 0) + case when lo = 2 then 1 else 0 end,
         'sd', coalesce((pa->>'sd')::int, 0) + case when lo = 0 then 1 else 0 end,
         'sl', coalesce((pa->>'sl')::int, 0) + case when lo = 1 then 1 else 0 end));
    P := jsonb_set(P, array[kb], pb || jsonb_build_object('r', rb + db, 'g', (pb->>'g')::int + case when ub_on then 1 else 0 end,
         'sg', (pb->>'sg')::int + case when ub_on then 1 else 0 end, 'dn', coalesce((pb->>'dn')::int, 0) + 1,
         'sw', coalesce((pb->>'sw')::int, 0) + case when lo = 1 then 1 else 0 end,
         'sd', coalesce((pb->>'sd')::int, 0) + case when lo = 0 then 1 else 0 end,
         'sl', coalesce((pb->>'sl')::int, 0) + case when lo = 2 then 1 else 0 end));
    DL := DL || jsonb_build_object(x.code, jsonb_build_object('b1', round(ra), 'b2', round(rb), 'a1', round(ra + da), 'a2', round(rb + db),
                                                              'g1', (pa->>'g')::int + 1, 'g2', (pb->>'g')::int + 1,
                                                              'x1', not ua_on, 'x2', not ub_on));
  end loop;
  -- players who haven't played this month: close their last season and apply the reset now
  for u in select jsonb_object_keys(P) loop
    if P->u->>'s' < cur then
      SN := jsonb_set(SN, array[P->u->>'s'], coalesce(SN->(P->u->>'s'), '{}') || jsonb_build_object(u, jsonb_build_object('r', P->u->'r', 'g', P->u->'g', 'sg', P->u->'sg')));
      n := (extract(year from to_date(cur, 'YYYY-MM')) * 12 + extract(month from to_date(cur, 'YYYY-MM')))
         - (extract(year from to_date(P->u->>'s', 'YYYY-MM')) * 12 + extract(month from to_date(P->u->>'s', 'YYYY-MM')));
      P := jsonb_set(P, array[u], (P->u) || jsonb_build_object('r', 1000 + ((P->u->>'r')::numeric - 1000) / power(2, n), 's', cur, 'sg', 0, 'sw', 0, 'sd', 0, 'sl', 0));
    end if;
  end loop;
  return jsonb_build_object('cur', cur, 'p', P, 'past', SN, 'duels', DL);
end $$;
revoke all on function public.duel_elo_compute() from public, anon, authenticated;

-- the readers keep using the saved copy (refreshed every minute by pg_cron)
create or replace function public.duel_elo_state()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select st from duel_elo_cache where id = 1),
                  jsonb_build_object('cur', to_char(now() at time zone 'Europe/Amsterdam', 'YYYY-MM'), 'p', '{}'::jsonb, 'past', '{}'::jsonb, 'duels', '{}'::jsonb))
$$;
revoke all on function public.duel_elo_state() from public, anon, authenticated;

create or replace function public.duel_quick(p_token text, p_name text, p_kit text, p_qset jsonb, p_per int, p_secs int)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_r int; v_code text;
begin
  if v_me is null then raise exception 'sign in to play quick match'; end if;
  v_r := coalesce(round((duel_elo_state()->'p'->(v_me::text)->>'r')::numeric)::int, 1000);
  -- the closest waiting duel near my rating, not mine, not from someone I already have a duel going with
  select d.code into v_code from duels d
    join duel_players a on a.duel_id = d.id and a.slot = 1
   where d.quick and d.declined_at is null and d.created_at > now() - interval '23 hours'
     and a.user_id is not null and a.user_id <> v_me
     and abs(coalesce(d.quick_r, 1000) - v_r) <= 150
     and not exists (select 1 from duel_players b where b.duel_id = d.id and b.slot = 2)
     -- fresh questions: at least 5 of the 15 main questions must be ones I have never played
     and (select count(*) from jsonb_array_elements_text(d.qset) with ordinality z(id, i)
           where z.i <= 15 and z.id not in (select s.id from duel_seen_ids(v_me) s)) >= 5
   order by abs(coalesce(d.quick_r, 1000) - v_r), d.created_at
   limit 1 for update of d skip locked;
  if v_code is not null then
    perform duel_join(v_code, p_token, p_name, p_kit);
    return jsonb_build_object('code', v_code, 'matched', true, 'r', v_r);
  end if;
  -- nobody near me is waiting: post mine (one open quick duel at a time)
  select d.code into v_code from duels d join duel_players a on a.duel_id = d.id and a.slot = 1
   where d.quick and a.user_id = v_me and d.created_at > now() - interval '23 hours'
     and not exists (select 1 from duel_players b where b.duel_id = d.id and b.slot = 2) limit 1;
  if v_code is not null then return jsonb_build_object('code', v_code, 'matched', false, 'r', v_r, 'already', true); end if;
  v_code := duel_create(p_token, p_name, p_kit, p_qset);
  update duels set quick = true, quick_r = v_r,
         per = case when p_per in (3, 5, 15) then p_per else 5 end,
         secs = case when p_secs in (10, 15, 20, 30) then p_secs else 15 end
   where code = v_code;
  update duel_players set user_id = v_me where duel_id = (select id from duels where code = v_code) and slot = 1 and user_id is null;
  return jsonb_build_object('code', v_code, 'matched', false, 'r', v_r);
end $$;

create or replace function public.duel_season()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare st jsonb; top jsonb; me jsonb; prev text; podium jsonb;
begin
  st := duel_elo_state();
  with t as (
    select key::uuid uid, (value->>'r')::numeric r, (value->>'g')::int g, (value->>'sg')::int sg,
           coalesce((value->>'sw')::int, 0) w, coalesce((value->>'sd')::int, 0) d, coalesce((value->>'sl')::int, 0) l,
           row_number() over (order by (value->>'r')::numeric desc) pos
      from jsonb_each(st->'p') where (value->>'sg')::int >= 10)
  select coalesce(jsonb_agg(jsonb_build_object('pos', pos, 'nick', p.nickname, 'r', round(t.r), 'sg', t.sg, 'w', t.w, 'd', t.d, 'l', t.l) order by pos) filter (where pos <= 10), '[]'),
         (select jsonb_build_object('pos', pos, 'r', round(r), 'w', w, 'd', d, 'l', l) from t where uid = auth.uid())
    into top, me
    from t left join player_profiles p on p.user_id = t.uid;
  prev := to_char((date_trunc('month', now() at time zone 'Europe/Amsterdam') - interval '1 day'), 'YYYY-MM');
  select coalesce(jsonb_agg(jsonb_build_object('pos', pos, 'nick', nick, 'r', r) order by pos), '[]') into podium from (
    select row_number() over (order by (value->>'r')::numeric desc) pos, p.nickname nick, round((value->>'r')::numeric) r
      from jsonb_each(coalesce(st->'past'->prev, '{}')) e left join player_profiles p on p.user_id = e.key::uuid
     where (value->>'sg')::int >= 3 and (value->>'g')::int >= 5) z where pos <= 3;
  return jsonb_build_object('season', st->>'cur',
    'ends', (date_trunc('month', now() at time zone 'Europe/Amsterdam') + interval '1 month') at time zone 'Europe/Amsterdam',
    'top', top, 'me', me, 'mine', case when auth.uid() is not null and (st->'p') ? auth.uid()::text
       then jsonb_build_object('r', round((st->'p'->auth.uid()::text->>'r')::numeric), 'g', (st->'p'->auth.uid()::text->>'g')::int,
       'sg', coalesce((st->'p'->auth.uid()::text->>'sg')::int, 0),
       'w', coalesce((st->'p'->auth.uid()::text->>'sw')::int, 0), 'd', coalesce((st->'p'->auth.uid()::text->>'sd')::int, 0), 'l', coalesce((st->'p'->auth.uid()::text->>'sl')::int, 0),
       'today', case when st->'p'->auth.uid()::text->>'day' = to_char(now() at time zone 'Europe/Amsterdam', 'YYYY-MM-DD')
                     then coalesce((st->'p'->auth.uid()::text->>'dn')::int, 0) else 0 end, 'cap', 10) end,
    'last', jsonb_build_object('season', prev, 'podium', podium));
end $$;

select public.duel_elo_refresh();
