-- Duels: a damage setting picked by whoever sends the duel.
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run. Safe to run more than once.
--
--   'full' (the default, every duel so far): both answers hit. You lose the other player's points, they lose yours.
--   'diff' (only the gap): only the better answer hits, by the difference. 80 v 60 = 20 damage to the 60, nothing to the 80.
--
-- How the mode reaches duel_hp without touching the dozen functions that call it: duel_submit tags every pick of a
-- 'diff' duel as [answer, points, ms, "d"]. duel_hp reads the tag, so duel_over, duel_outcome, the inbox, Elo and
-- the rest follow on their own. Rules are set before anyone plays (duel_set_rules refuses after that), so every pick
-- of a duel carries the same tag. Same rule as hpAfter() in duel.html and the replay in duel/battle.js.
-- Picks without the tag (every older duel) play exactly as before.

alter table public.duels add column if not exists dmg text not null default 'full';
alter table public.duels drop constraint if exists duels_dmg_check;
alter table public.duels add constraint duels_dmg_check check (dmg in ('full', 'diff'));

-- same as duel_extra_time.sql, plus the 'diff' rule
create or replace function public.duel_hp(a jsonb, b jsonb, n int)
returns int[] language plpgsql immutable as $$
declare ha int := 300; hb int := 300; i int; x jsonb; y jsonb; same boolean; ta int; tb int; pa int; pb int;
begin
  for i in 0 .. n - 1 loop
    exit when ha = 0 or hb = 0;           -- a KO ends the duel on that question
    x := a->i; y := b->i;
    same := coalesce(x->>0 = y->>0, false);
    pa := coalesce((x->>1)::int, 0); pb := coalesce((y->>1)::int, 0);
    if not same then
      if x->>3 = 'd' or y->>3 = 'd' then  -- only the gap: the better answer hits the other by the difference
        if pa > pb then hb := greatest(0, hb - (pa - pb)); else ha := greatest(0, ha - (pb - pa)); end if;
      else
        ha := greatest(0, ha - pb);
        hb := greatest(0, hb - pa);
      end if;
    end if;
    -- extra time: both right, still level, both timed -> the slower one loses 1 HP
    if i >= 15 and ha > 0 and hb > 0 and ha = hb
       and (same or pa = pb) and pa > 0 and pb > 0 then
      ta := case when jsonb_typeof(x->2) = 'number' then (x->>2)::int end;
      tb := case when jsonb_typeof(y->2) = 'number' then (y->>2)::int end;
      if ta > 0 and tb > 0 and ta <> tb then
        if ta > tb then ha := ha - 1; else hb := hb - 1; end if;
      end if;
    end if;
  end loop;
  return array[ha, hb];
end $$;
revoke all on function public.duel_hp(jsonb, jsonb, int) from public, anon, authenticated;

-- the creator sets the rules straight after creating the duel, before anyone has joined or played (now with damage)
create or replace function public.duel_set_rules(p_code text, p_token text, p_per int, p_secs int, p_dmg text)
returns void language plpgsql volatile security definer set search_path = public as $$
declare v_id uuid;
begin
  if p_per not in (3, 5, 15) or p_secs not in (10, 15, 20, 30) or coalesce(p_dmg, '') not in ('full', 'diff') then raise exception 'bad rules'; end if;
  select d.id into v_id from duels d join duel_players a on a.duel_id = d.id and a.slot = 1
   where d.code = upper(p_code)
     and (a.token_hash = md5(coalesce(p_token, '')) or (auth.uid() is not null and a.user_id = auth.uid()));
  if v_id is null then raise exception 'not your duel'; end if;
  if exists (select 1 from duel_players where duel_id = v_id and (slot = 2 or jsonb_array_length(picks) > 0)) then
    raise exception 'duel already started';
  end if;
  update duels set per = p_per, secs = p_secs, dmg = p_dmg where id = v_id;
end $$;

create or replace function public.duel_rules(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('per', per, 'secs', secs, 'dmg', dmg) from duels where code = upper(p_code)
$$;

-- same as duel_rules.sql, plus the "d" tag on the picks of a 'diff' duel
create or replace function public.duel_submit(p_code text, p_token text, p_picks jsonb)
returns void language plpgsql volatile security definer set search_path = public as $$
declare v_id uuid; v_per int; v_dmg text; v_slot smallint; v_mine jsonb; v_rival jsonb; n_me int; n_rv int; v_need int; v_shared int; x jsonb; v_score int := 0;
begin
  select id, per, dmg into v_id, v_per, v_dmg from duels where code = upper(p_code);
  if v_id is null then raise exception 'duel not found'; end if;
  select slot, picks into v_slot, v_mine from duel_players where duel_id = v_id
     and (token_hash = md5(p_token) or (auth.uid() is not null and user_id = auth.uid())) order by (token_hash = md5(p_token)) desc limit 1 for update;
  if v_slot is null then raise exception 'not in this duel'; end if;
  select picks into v_rival from duel_players where duel_id = v_id and slot <> v_slot;
  n_me := jsonb_array_length(v_mine); n_rv := coalesce(jsonb_array_length(v_rival), 0);
  if n_me > n_rv then raise exception 'already played this round'; end if;
  v_shared := least(n_me, n_rv);
  if v_rival is not null and duel_over(duel_hp(v_mine, v_rival, v_shared), v_shared) then raise exception 'duel is over'; end if;
  v_need := case when n_me < 15 then coalesce(v_per, 5) else 1 end;
  if jsonb_typeof(p_picks) <> 'array' or jsonb_array_length(p_picks) <> v_need then raise exception 'need % picks', v_need; end if;
  for x in select * from jsonb_array_elements(p_picks) loop
    if (x->>1)::int not in (0, 10, 30, 60, 85, 100) then raise exception 'bad points'; end if;
  end loop;
  if v_dmg = 'diff' then
    select coalesce(jsonb_agg(jsonb_build_array(e->0, e->1, e->2, 'd') order by o), '[]') into p_picks
      from jsonb_array_elements(p_picks) with ordinality t(e, o);
  end if;
  v_mine := v_mine || p_picks;
  select coalesce(sum((e->>1)::int), 0) into v_score from jsonb_array_elements(v_mine) e;
  update duel_players set picks = v_mine, score = v_score, rounds_at = now() where duel_id = v_id and slot = v_slot;
end $$;

grant execute on function public.duel_set_rules(text, text, int, int, text) to anon, authenticated;
grant execute on function public.duel_rules(text) to anon, authenticated;
grant execute on function public.duel_submit(text, text, jsonb) to anon, authenticated;
