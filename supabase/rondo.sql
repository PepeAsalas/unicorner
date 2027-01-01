-- Último en pie / Rondo: live rooms for 3 to 8 players, by link with friends or in a quick game with anyone.
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run. Safe to run more than once.
-- It only adds its own three tables (rondo_*) and functions (rondo_*); nothing existing is touched.
--
-- The database is the referee: it checks every answer, decides whose turn it is and when the ball bursts.
-- Phones only draw what happened. There is no timer process: every phone in a room calls rondo_beat about once a
-- second, and the first call after a deadline moves the game on. Changes are also broadcast (Supabase Realtime,
-- topic "rondo:CODE"), so everyone sees them at once; without Realtime the calls alone keep the game going.
-- Quick games (rondo_quick) are public rooms: they start by themselves after a short countdown, bots fill the empty
-- places, and someone who comes later takes over a bot in a running game. Strangers only get the five reactions, no chat.
-- No sign-in: each browser keeps a random token, only its hash is stored.

create schema if not exists extensions;
create extension if not exists fuzzystrmatch with schema extensions;

create table if not exists public.rondo_q (
  id text primary key,
  p  jsonb not null                       -- the question in {es, en, pt}
);
create table if not exists public.rondo_a (
  q    text not null references public.rondo_q(id) on delete cascade,
  i    int  not null,
  name text not null,                     -- what the screen shows
  pts  int  not null,                     -- 10, 30, 60, 85 or 100
  ks   text[] not null,                   -- full name and nicknames, normalised
  l1   text not null,                     -- everything after the first name
  l2   text not null,                     -- the last word
  fl   text,                              -- first name + last word
  primary key (q, i)
);
create table if not exists public.rondo_rooms (
  code text primary key,
  at   timestamptz not null default now(),
  seq  int  not null default 0,           -- number of the last event
  ev   jsonb not null default '[]',       -- the last 40 events
  ph   text not null default 'lobby',     -- lobby drop play aim fly boom choose end
  due  timestamptz,                       -- when this phase ends (in "play": when the ball bursts, never sent)
  bot_at timestamptz,
  ps   jsonb not null default '{}',       -- players by seat: n name, kit, tk token hash, b bot, hp, out, best, on last seen, w waiting
  r    int not null default 0,
  q    text,
  qs   text[] not null default '{}',      -- questions already used in this room
  used int[] not null default '{}',       -- answers already said this round
  hold int, first int, tgt int, k int not null default 0,
  chg  int not null default 0,
  rem  interval, low int not null default 0,
  opt  text[], ch int
);
alter table public.rondo_rooms add column if not exists pub boolean not null default false;   -- a quick game, open to anyone
alter table public.rondo_q enable row level security;
alter table public.rondo_a enable row level security;
alter table public.rondo_rooms enable row level security;
revoke all on public.rondo_q, public.rondo_a, public.rondo_rooms from anon, authenticated;

-- ── reading what people type ──
create or replace function public.rondo_norm(t text)
returns text language sql immutable as $$
  select btrim(regexp_replace(regexp_replace(lower(translate(regexp_replace(normalize(coalesce(t, ''), NFD), '[\u0300-\u036f]', '', 'g'),
    'øØıłŁđĐ', 'oOilLdD')), '[^a-z0-9 ]', ' ', 'g'), '\s+', ' ', 'g'))
$$;

-- how many typos are forgiven in a name of this length
create or replace function public.rondo_tol(v text)
returns int language sql immutable as $$
  select case when length(v) < 5 then 0 when length(v) < 8 then 1 when length(v) < 13 then 2 else 3 end
$$;

-- edit distance where two swapped letters ("Mesis") count as one typo
create or replace function public.rondo_near(a text, b text)
returns boolean language plpgsql immutable set search_path = public, extensions as $$
declare t int := rondo_tol(a); la int := length(a); lb int := length(b); d int[]; i int; j int; w int := lb + 1; v int;
begin
  if t = 0 or abs(la - lb) > t then return a = b; end if;
  v := levenshtein_less_equal(a, b, t + 1);
  if v <= t then return true; end if;
  if v > t + 1 then return false; end if;
  d := array_fill(0, array[(la + 1) * w]);
  for i in 0 .. la loop
    for j in 0 .. lb loop
      if i = 0 or j = 0 then v := i + j;
      else
        v := least(d[(i-1)*w+j+1] + 1, d[i*w+j] + 1, d[(i-1)*w+j] + case when substr(a,i,1) = substr(b,j,1) then 0 else 1 end);
        if i > 1 and j > 1 and substr(a,i,1) = substr(b,j-1,1) and substr(a,i-1,1) = substr(b,j,1) then v := least(v, d[(i-2)*w+j-1] + 1); end if;
      end if;
      d[i*w+j+1] := v;
    end loop;
  end loop;
  return v <= t;
end $$;

-- which answer of question p_q is this? its number, 0 if two fit, null if none
create or replace function public.rondo_match(p_q text, p_text text)
returns int language plpgsql stable set search_path = public as $$
declare x text := rondo_norm(p_text); h int[]; s int;
begin
  if x = '' then return null; end if;
  for s in 1 .. 6 loop
    select array_agg(i) into h from rondo_a where q = p_q and case s
      when 1 then x = any(ks)
      when 2 then l1 = x or l2 = x
      when 3 then fl = x
      when 4 then exists (select 1 from unnest(ks) with ordinality u(v, o) where (o = 1 or length(v) >= 6) and rondo_near(v, x))
      when 5 then l1 <> ks[1] and length(l1) >= 5 and rondo_near(l1, x)
      else l2 <> ks[1] and length(l2) >= 5 and rondo_near(l2, x) end;
    if cardinality(h) = 1 then return h[1]; elsif cardinality(h) > 1 then return 0; end if;
  end loop;
  return null;
end $$;

-- everyday words that are also footballers: fine in the chat
create or replace function public.rondo_okword(w text)
returns boolean language sql immutable as $$
  select length(w) < 3 or w = any(string_to_array('luca nico mara sara tom eva leo gana vamos bien malo rey paz casa rico alto bravo fuego gol uno dos tres costa toca para sol mar cuesta corre guapo jose luis juan alex oscar tomas jesus leon santo duro sala mina moro santos cesar bruno mario pablo david daniel sergio carlos jorge ruben raul ivan victor marc hugo young long old cruz loco blanco rojo negro son can rice may will best king white brown walker back song ben ali kaka jaja haha hey one two rush barnes wise good low high hand nunca nada eso ese esa este esta que como con por pero muy mas ya yo tu el la los las nos vai bola casa joao pedro paulo lucas matheus gabriel rafael felipe andre diego silva day cole cook ward wood stones hill lee lima sousa souza dias vale pinto baby fred junior', ' '))
$$;

-- would this chat message give a player away?
create or replace function public.rondo_tip(p_q text, p_text text)
returns boolean language plpgsql stable set search_path = public as $$
declare x text; w text[]; g text[]; n int;
begin
  x := rondo_norm(translate(lower(p_text), '01!|34@5$', 'oiiieaass'));
  w := string_to_array(x, ' '); n := cardinality(w);
  select array_agg(distinct t) into g from (
    select array_to_string(w[i:j], ' ') t from generate_series(1, n) i, generate_series(i, least(n, i + 4)) j) z
    where not rondo_okword(t);
  if cardinality(array(select 1 from unnest(w) u where length(u) = 1)) > 2 then g := g || replace(x, ' ', ''); end if;
  if g is null then return false; end if;
  -- any name of this question, or any well-known player at all
  if exists (select 1 from rondo_a where (q = p_q or pts <= 60) and (ks && g or l1 = any(g) or l2 = any(g) or fl = any(g))) then return true; end if;
  return length(x) > 6 and rondo_match(p_q, x) is not null;
end $$;

-- ── the referee (these work on a room that is already locked) ──
create or replace function public.rondo_ev(inout r rondo_rooms, e jsonb)
language plpgsql set search_path = public as $$
begin
  r.seq := r.seq + 1;
  r.ev := r.ev || jsonb_build_array(e || jsonb_build_object('i', r.seq));
  while jsonb_array_length(r.ev) > 40 loop r.ev := r.ev - 0; end loop;
end $$;

create or replace function public.rondo_alive(ps jsonb)
returns int[] language sql immutable as $$
  select coalesce(array_agg(key::int order by key::int), '{}') from jsonb_each(ps) where (value->>'hp')::int > 0
$$;

create or replace function public.rondo_next(ps jsonb, s int)
returns int language sql immutable as $$
  select a from unnest(rondo_alive(ps)) a where a <> s order by (a < s), a limit 1
$$;
-- (seats after s first, then round to the start)

create or replace function public.rondo_seen(p jsonb, secs int)
returns boolean language sql volatile as $$
  select coalesce((p->>'on')::numeric > extract(epoch from clock_timestamp()) - secs, false)
$$;

-- whoever opened the room; if they drop out, the next person
create or replace function public.rondo_hostseat(ps jsonb)
returns int language sql volatile as $$
  select key::int from jsonb_each(ps) where not (value->>'b')::boolean order by not rondo_seen(value, 45), (value->>'j')::numeric limit 1
$$;

create or replace function public.rondo_newq(r rondo_rooms, n int)
returns text[] language sql volatile set search_path = public as $$
  select array_agg(id) from (select id from rondo_q order by id = any(r.qs), random() limit n) z
$$;

create or replace function public.rondo_turn(inout r rondo_rooms, s int, t timestamptz)
language plpgsql set search_path = public as $$
begin
  r.ph := 'play'; r.hold := s;
  if r.due - t < interval '6 s' then
    -- a fair chance for whoever gets it late: 5, 4, 3 seconds, then a bit less each time so that no round lasts forever
    r.low := r.low + 1;
    r.due := greatest(r.due, t + case when r.low < 4 then 6000 - 1000 * r.low else greatest(1500, 3000 - 250 * (r.low - 3)) end * interval '1 ms');
  end if;
  r.bot_at := null;
  -- in a quick game a bot also steps in for someone whose phone has gone quiet
  if ((r.ps->s::text->>'b')::boolean or (r.pub and not rondo_seen(r.ps->s::text, 12))) and random() > .1 + least(.2, cardinality(r.used) * .012) then
    r.bot_at := t + (2400 + random() * 4000) * interval '1 ms';
  end if;
end $$;

create or replace function public.rondo_round(inout r rondo_rooms, p_q text, t timestamptz)
language plpgsql set search_path = public as $$
begin
  r.r := r.r + 1; r.q := p_q; r.qs := r.qs || p_q; r.used := '{}'; r.low := 0; r.opt := null; r.ch := null;
  if cardinality(r.qs) >= (select count(*) from rondo_q) then r.qs := array[p_q]; end if;
  r.chg := 70 + 15 * least(8, r.r - 1);
  r.hold := case when coalesce((r.ps->r.first::text->>'hp')::int, 0) > 0 then r.first else rondo_next(r.ps, coalesce(r.first, -1)) end;
  r.ph := 'drop'; r.due := t + interval '1900 ms';
  r := rondo_ev(r, jsonb_build_object('t', 'round', 'r', r.r, 's', r.hold, 'chg', r.chg, 'q', (select p from rondo_q where id = p_q)));
end $$;

create or replace function public.rondo_kick(inout r rondo_rooms, p_to int, t timestamptz)
language plpgsql set search_path = public as $$
begin
  r.tgt := p_to; r.chg := r.chg + r.k; r.ph := 'fly';
  r.due := t + case r.k when 10 then 620 when 30 then 1190 when 60 then 1100 when 85 then 1710 else 1240 end * interval '1 ms';
end $$;

create or replace function public.rondo_play(inout r rondo_rooms, p_i int, t timestamptz)
language plpgsql set search_path = public as $$
declare a rondo_a; s text := r.hold::text; al int[] := rondo_alive(r.ps); v_to int;
begin
  select * into a from rondo_a where q = r.q and i = p_i;
  r.used := r.used || p_i; r.k := a.pts; r.rem := r.due - t; r.bot_at := null;
  if coalesce((r.ps->s->'best'->>1)::int, 0) < a.pts then r.ps := jsonb_set(r.ps, array[s, 'best'], jsonb_build_array(a.name, a.pts)); end if;
  if a.pts >= 60 and cardinality(al) > 2 then
    r.ph := 'aim'; r.tgt := null; r.due := t + interval '4500 ms';
    if (r.ps->s->>'b')::boolean then
      r.due := t + interval '900 ms';
      select x into r.tgt from unnest(al) x where x <> r.hold order by case when random() < .5 then (r.ps->x::text->>'hp')::int else 0 end desc, random() limit 1;
    end if;
    r := rondo_ev(r, jsonb_build_object('t', 'ans', 's', r.hold, 'n', a.name, 'k', a.pts));
  else
    v_to := rondo_next(r.ps, r.hold);
    r := rondo_ev(r, jsonb_build_object('t', 'ans', 's', r.hold, 'n', a.name, 'k', a.pts, 'to', v_to));
    r := rondo_kick(r, v_to, t);
  end if;
end $$;

-- everybody gets full HP and the first question drops. Whoever left the page p_gone seconds ago waits for the next game
create or replace function public.rondo_begin(inout r rondo_rooms, p_gone int, t timestamptz)
language plpgsql set search_path = public as $$
declare k text;
begin
  for k in select key from jsonb_each(r.ps) loop
    r.ps := jsonb_set(r.ps, array[k], (r.ps->k) || jsonb_build_object('out', 0, 'best', null, 'hp', case when (r.ps->k->>'b')::boolean or rondo_seen(r.ps->k, p_gone) then 300 else 0 end));
  end loop;
  r.r := 0; r.first := (select a from unnest(rondo_alive(r.ps)) a order by random() limit 1);
  r := rondo_ev(r, jsonb_build_object('t', 'start', 'ps', (rondo_pub(r, 0))->'ps'));
  r := rondo_round(r, (rondo_newq(r, 1))[1], t);
end $$;

-- one more bot, with a name nobody in the room has
create or replace function public.rondo_botin(inout r rondo_rooms)
language plpgsql set search_path = public as $$
declare x record;
begin
  select * into x from rondo_add(r, null, (select n from unnest(array['Luca','Sara','Nico','Mara','Tom','Eva','Leo','Iris','Hugo']) n
    where not exists (select 1 from jsonb_each(r.ps) where value->>'n' = n) order by random() limit 1), '', true);
  r := x.r;
end $$;

-- moves the game past every deadline that has gone by
create or replace function public.rondo_step(inout r rondo_rooms)
language plpgsql set search_path = public as $$
declare now_ timestamptz := clock_timestamp(); t timestamptz; g int; v int; s text; al int[]; c int[]; b text;
begin
  for g in 1 .. 12 loop
    exit when r.ph = 'end' or (r.ph = 'lobby' and (not r.pub or r.due is null));
    if r.ph = 'lobby' then
      -- a quick game waits for people, lets bots in one by one and then starts
      if r.due <= now_ then
        for b in select key from jsonb_each(r.ps) where not (value->>'b')::boolean and not rondo_seen(value, 12) loop
          r.ps := r.ps - b; r := rondo_ev(r, jsonb_build_object('t', 'leave', 's', b::int));
        end loop;
        while (select count(*) from jsonb_object_keys(r.ps)) < 5 loop r := rondo_botin(r); end loop;
        r.bot_at := null; r := rondo_begin(r, 12, now_ + interval '300 ms');
      elsif r.bot_at <= now_ then
        if (select count(*) from jsonb_object_keys(r.ps)) < 5 then r := rondo_botin(r); r.bot_at := now_ + interval '1.6 s'; else r.bot_at := null; end if;
      end if;
      exit;
    end if;
    if r.ph = 'play' and r.bot_at <= now_ and r.bot_at < r.due then
      -- a bot thinks of someone: mostly well-known names, now and then a rare one
      select i into v from rondo_a where q = r.q and i <> all(r.used)
        order by -ln(1 - random()) / case pts when 10 then 6.0 when 30 then 3.0 when 60 then 1.0 when 85 then .35 else .12 end limit 1;
      if v is null then r.bot_at := null; else r := rondo_play(r, v, greatest(r.bot_at, now_ - interval '1.5 s')); end if;
      continue;
    end if;
    exit when r.due > now_;
    t := greatest(r.due, now_ - interval '1.5 s'); s := r.hold::text; al := rondo_alive(r.ps);
    if r.ph = 'drop' then
      r.due := t + (7000 + random() * 7000) * case when cardinality(al) > 5 then .75 else 1 end * interval '1 ms';
      r := rondo_turn(r, r.hold, t);
    elsif r.ph = 'aim' then
      v := coalesce(r.tgt, rondo_next(r.ps, r.hold));
      r := rondo_ev(r, jsonb_build_object('t', 'kick', 'to', v)); r := rondo_kick(r, v, t);
    elsif r.ph = 'fly' then
      r.due := t + greatest(r.rem, interval '1.2 s'); r := rondo_turn(r, r.tgt, t);
    elsif r.ph = 'play' then
      v := greatest(0, (r.ps->s->>'hp')::int - r.chg);
      r.ps := jsonb_set(r.ps, array[s, 'hp'], to_jsonb(v));
      if v = 0 then r.ps := jsonb_set(r.ps, array[s, 'out'], to_jsonb(r.r)); end if;
      r.first := r.hold; r.ph := 'boom'; r.bot_at := null; r.due := t + case when v = 0 then 2500 else 2100 end * interval '1 ms';
      r := rondo_ev(r, jsonb_build_object('t', 'boom', 's', r.hold, 'd', r.chg, 'hp', v));
    elsif r.ph = 'boom' then
      if cardinality(al) < 2 then
        r.ph := 'end'; r.due := null; r := rondo_ev(r, jsonb_build_object('t', 'end', 's', al[1]));
      else
        -- someone who is out picks the next question
        select array_agg(key::int) into c from jsonb_each(r.ps)
          where not (value->>'b')::boolean and (value->>'hp')::int = 0 and (value->>'out')::int > 0 and rondo_seen(value, 12);
        if c is null then r := rondo_round(r, (rondo_newq(r, 1))[1], t);
        else
          r.ch := c[1 + floor(random() * cardinality(c))::int]; r.opt := rondo_newq(r, 2); r.ph := 'choose'; r.due := t + interval '7 s';
          r := rondo_ev(r, jsonb_build_object('t', 'choose', 's', r.ch, 'opt', (select jsonb_agg((select p from rondo_q where id = o)) from unnest(r.opt) o)));
        end if;
      end if;
    elsif r.ph = 'choose' then r := rondo_round(r, r.opt[1], t);
    end if;
  end loop;
end $$;

-- what a phone may know about the room (no tokens, no answers, no burst time: only how hot the ball looks)
create or replace function public.rondo_pub(r rondo_rooms, me int)
returns jsonb language sql volatile set search_path = public as $$
  select jsonb_build_object('code', r.code, 'seq', r.seq, 'me', me, 'pub', r.pub, 'ph', r.ph, 'r', r.r, 'host', rondo_hostseat(r.ps),
    'hold', case when r.ph = 'fly' then r.tgt else r.hold end, 'chg', r.chg, 'ch', r.ch,
    'q', (select p from rondo_q where id = r.q),
    'opt', (select jsonb_agg((select p from rondo_q where id = o)) from unnest(r.opt) o),
    'ps', (select jsonb_agg(jsonb_build_object('s', key::int, 'n', value->>'n', 'kit', value->>'kit', 'b', (value->>'b')::boolean, 'hp', (value->>'hp')::int,
        'out', (value->>'out')::int, 'best', value->'best', 'on', (value->>'b')::boolean or rondo_seen(value, 12)) order by key::int) from jsonb_each(r.ps)))
$$;

create or replace function public.rondo_save(r rondo_rooms, p_seq int)
returns void language plpgsql set search_path = public as $$
declare e jsonb;
begin
  update rondo_rooms set at = now(), seq = r.seq, ev = r.ev, ph = r.ph, due = r.due, bot_at = r.bot_at, ps = r.ps, r = rondo_save.r.r, q = rondo_save.r.q,
    qs = rondo_save.r.qs, used = rondo_save.r.used, hold = rondo_save.r.hold, first = rondo_save.r.first, tgt = rondo_save.r.tgt, k = rondo_save.r.k,
    chg = rondo_save.r.chg, rem = rondo_save.r.rem, low = rondo_save.r.low, opt = rondo_save.r.opt, ch = rondo_save.r.ch
    where code = rondo_save.r.code;
  if r.seq > p_seq then
    select jsonb_agg(x) into e from jsonb_array_elements(r.ev) x where (x->>'i')::int > p_seq;
    begin perform realtime.send(jsonb_build_object('ev', e), 'ev', 'rondo:' || r.code, false);
    exception when others then null; end;     -- without Realtime the beats carry the game
  end if;
end $$;

create or replace function public.rondo_seat(ps jsonb, p_token text)
returns int language sql immutable as $$
  select key::int from jsonb_each(ps) where value->>'tk' = md5(p_token) limit 1
$$;

create or replace function public.rondo_out(r rondo_rooms, me int, p_since int)
returns jsonb language plpgsql volatile set search_path = public as $$
declare o jsonb; n timestamptz := clock_timestamp();
begin
  o := jsonb_build_object('seq', r.seq, 'ph', r.ph, 'host', rondo_hostseat(r.ps), 'ms', case when r.ph = 'play' or r.due is null then null else round(extract(epoch from r.due - n) * 1000) end,
    'd', case when r.ph = 'play' then round(greatest(0, least(1, 1 - extract(epoch from r.due - n) / 9))::numeric, 2) end);
  if p_since < 0 or p_since > r.seq or p_since < r.seq - jsonb_array_length(r.ev) then return o || jsonb_build_object('st', rondo_pub(r, me)); end if;
  if p_since < r.seq then o := o || jsonb_build_object('ev', (select jsonb_agg(x) from jsonb_array_elements(r.ev) x where (x->>'i')::int > p_since)); end if;
  return o;
end $$;

-- ── what the page calls ──
create or replace function public.rondo_name(t text)
returns text language sql immutable as $$
  select left(btrim(regexp_replace(regexp_replace(coalesce(t, ''), '[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]', '', 'g'), '\s+', ' ', 'g')), 12)
$$;

create or replace function public.rondo_add(inout r rondo_rooms, p_tk text, p_name text, p_kit text, p_bot boolean, out seat int)
language plpgsql set search_path = public as $$
begin
  select s into seat from generate_series(0, 7) s where not r.ps ? s::text order by s limit 1;
  if seat is null then raise exception 'full'; end if;
  r.ps := r.ps || jsonb_build_object(seat::text, jsonb_build_object('n', p_name, 'kit', left(p_kit, 24), 'tk', p_tk, 'b', p_bot, 'out', 0, 'best', null,
    'hp', case when r.ph = 'lobby' then 300 else 0 end, 'j', extract(epoch from clock_timestamp()), 'on', extract(epoch from clock_timestamp())));
  r := rondo_ev(r, jsonb_build_object('t', 'join', 's', seat, 'n', p_name, 'kit', left(p_kit, 24), 'b', p_bot, 'hp', (r.ps->seat::text->>'hp')::int));
end $$;

create or replace function public.rondo_new(p_token text, p_name text, p_kit text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r rondo_rooms; v text; i int; x record;
begin
  if length(coalesce(p_token, '')) < 16 then raise exception 'bad token'; end if;
  if rondo_name(p_name) = '' then raise exception 'name'; end if;
  if not exists (select 1 from rondo_q) then raise exception 'no questions'; end if;
  delete from rondo_rooms where at < now() - interval '3 hours';
  if (select count(*) from rondo_rooms) > 2000 then raise exception 'busy'; end if;
  for i in 1 .. 8 loop
    v := (select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '') from generate_series(1, 5));
    insert into rondo_rooms (code) values (v) on conflict do nothing returning * into r;
    exit when r.code is not null;
  end loop;
  select * into x from rondo_add(r, md5(p_token), rondo_name(p_name), p_kit, false); r := x.r;
  perform rondo_save(r, r.seq);
  return rondo_out(r, x.seat, -1);
end $$;

-- names strangers will see: no insults (the obvious ones, in three languages)
create or replace function public.rondo_rude(t text)
returns boolean language sql immutable as $$
  select x ~ '(mierda|maricon|cabron|hijoputa|hitler|nazi|nigg|negrata|fuck|cunt|bitch|faggot|porn|caralho|buceta|viado|foder)' or y ~ '\m(puta|puto|putas|polla|zorra|shit|penis|porra|sexo|sex|fag|kkk)\M' or x in ('puta', 'puto', 'polla', 'shit', 'penis', 'zorra')
  from (select replace(z, ' ', '') x, z y from (select rondo_norm(translate(lower(t), '01!|34@5$', 'oiiieaass')) z) a) b
$$;

-- a quick game with anyone: the lobby that is filling up, else a bot's place in a running game, else a new lobby
create or replace function public.rondo_quick(p_token text, p_name text, p_kit text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r rondo_rooms; v_seq int; v_me int; x record; b text; i int; v text; n timestamptz;
begin
  if length(coalesce(p_token, '')) < 16 then raise exception 'bad token'; end if;
  if rondo_name(p_name) = '' then raise exception 'name'; end if;
  if rondo_rude(p_name) then raise exception 'rude name'; end if;
  if not exists (select 1 from rondo_q) then raise exception 'no questions'; end if;
  perform pg_advisory_xact_lock(771001);   -- one at a time, so that two people who press together meet
  n := clock_timestamp();
  select * into r from rondo_rooms z where z.pub and z.ph = 'lobby' and z.due > n + interval '1 s'
      and exists (select 1 from jsonb_each(z.ps) where not (value->>'b')::boolean and rondo_seen(value, 12))
      and (select count(*) from jsonb_each(z.ps) where not (value->>'b')::boolean) < 8
    order by z.due limit 1 for update skip locked;
  if r.code is not null then
    v_seq := r.seq; v_me := rondo_seat(r.ps, p_token);
    if v_me is null then
      if (select count(*) from jsonb_object_keys(r.ps)) > 7 then
        select key into b from jsonb_each(r.ps) where (value->>'b')::boolean order by key desc limit 1;
        r.ps := r.ps - b; r := rondo_ev(r, jsonb_build_object('t', 'leave', 's', b::int));
      end if;
      select * into x from rondo_add(r, md5(p_token), rondo_name(p_name), p_kit, false); r := x.r; v_me := x.seat;
      r.due := greatest(r.due, n + interval '6 s');
      perform rondo_save(r, v_seq);
    end if;
    return rondo_out(r, v_me, -1);
  end if;

  select * into r from rondo_rooms z where z.pub and z.ph not in ('lobby', 'end')
      and exists (select 1 from jsonb_each(z.ps) where not (value->>'b')::boolean and rondo_seen(value, 6))
      and exists (select 1 from jsonb_each(z.ps) where (value->>'b')::boolean and (value->>'hp')::int >= 150)
      and cardinality(rondo_alive(z.ps)) > 2
    order by z.r, z.at desc limit 1 for update skip locked;
  if r.code is not null then
    v_seq := r.seq; r := rondo_step(r); v_me := rondo_seat(r.ps, p_token);
    if v_me is null and r.ph <> 'end' then
      select key::int into v_me from jsonb_each(r.ps) where (value->>'b')::boolean and (value->>'hp')::int >= 150 and key::int <> r.hold and key::int is distinct from r.tgt
        order by (value->>'hp')::int desc, random() limit 1;
      if v_me is not null then
        r.ps := jsonb_set(r.ps, array[v_me::text], (r.ps->v_me::text) || jsonb_build_object('n', rondo_name(p_name), 'kit', left(p_kit, 24), 'tk', md5(p_token), 'b', false, 'best', null,
          'j', extract(epoch from n), 'on', extract(epoch from n)));
        r := rondo_ev(r, jsonb_build_object('t', 'swap', 's', v_me, 'n', rondo_name(p_name), 'kit', left(p_kit, 24)));
      end if;
    end if;
    perform rondo_save(r, v_seq);
    if v_me is not null and r.ph <> 'end' then return rondo_out(r, v_me, -1); end if;
  end if;

  delete from rondo_rooms where at < now() - interval '3 hours';
  if (select count(*) from rondo_rooms) > 2000 then raise exception 'busy'; end if;
  r := null;
  for i in 1 .. 8 loop
    v := (select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '') from generate_series(1, 5));
    insert into rondo_rooms (code, pub, due, bot_at) values (v, true, n + interval '15 s', n + interval '6 s') on conflict do nothing returning * into r;
    exit when r.code is not null;
  end loop;
  select * into x from rondo_add(r, md5(p_token), rondo_name(p_name), p_kit, false); r := x.r;
  perform rondo_save(r, r.seq);
  return rondo_out(r, x.seat, -1);
end $$;

create or replace function public.rondo_join(p_code text, p_token text, p_name text, p_kit text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r rondo_rooms; v_seq int; v_me int; x record; b text;
begin
  if length(coalesce(p_token, '')) < 16 then raise exception 'bad token'; end if;
  select * into r from rondo_rooms where code = upper(btrim(p_code)) for update;
  if r.code is null then raise exception 'no room'; end if;
  v_me := rondo_seat(r.ps, p_token);
  if v_me is not null then return rondo_out(r, v_me, -1); end if;
  if rondo_name(p_name) = '' then raise exception 'name'; end if;
  v_seq := r.seq;
  if r.ph = 'lobby' and not exists (select 1 from generate_series(0, 7) s where not r.ps ? s::text) then   -- a friend takes a bot's place
    select key into b from jsonb_each(r.ps) where (value->>'b')::boolean order by key desc limit 1;
    if b is not null then r.ps := r.ps - b; r := rondo_ev(r, jsonb_build_object('t', 'leave', 's', b::int)); end if;
  end if;
  select * into x from rondo_add(r, md5(p_token), rondo_name(p_name), p_kit, false); r := x.r;
  perform rondo_save(r, v_seq);
  return rondo_out(r, x.seat, -1);
end $$;

-- p_since: number of the last event this phone has drawn (-1 = send everything)
create or replace function public.rondo_beat(p_code text, p_token text, p_since int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r rondo_rooms; v_seq int; v_me int; n timestamptz := clock_timestamp();
begin
  select * into r from rondo_rooms where code = p_code;
  if r.code is null then raise exception 'no room'; end if;
  v_me := rondo_seat(r.ps, p_token);
  if v_me is null then raise exception 'not in this room'; end if;
  -- only take the lock when there is something to write
  if (r.ph <> 'end' and (r.ph <> 'lobby' or r.pub) and (r.due <= n or r.bot_at <= n)) or not rondo_seen(r.ps->v_me::text, 4) then
    select * into r from rondo_rooms where code = p_code for update;
    v_seq := r.seq; v_me := rondo_seat(r.ps, p_token);
    if v_me is null then raise exception 'not in this room'; end if;
    r.ps := jsonb_set(r.ps, array[v_me::text, 'on'], to_jsonb(extract(epoch from clock_timestamp())));
    r := rondo_step(r);
    perform rondo_save(r, v_seq);
  end if;
  return rondo_out(r, v_me, p_since);
end $$;

-- one door for everything a player does. Returns {err} when the move doesn't count, else the same as a beat
create or replace function public.rondo_do(p_code text, p_token text, p_act text, p_arg text, p_since int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r rondo_rooms; v_seq int; me int; v int; err text; h boolean; b text; x record; k text; t text := btrim(regexp_replace(coalesce(p_arg, ''), '\s+', ' ', 'g'));
begin
  select * into r from rondo_rooms where code = p_code for update;
  if r.code is null then raise exception 'no room'; end if;
  me := rondo_seat(r.ps, p_token);
  if me is null then raise exception 'not in this room'; end if;
  v_seq := r.seq; r := rondo_step(r); h := not r.pub and me = rondo_hostseat(r.ps);
  r.ps := jsonb_set(r.ps, array[me::text, 'on'], to_jsonb(extract(epoch from clock_timestamp())));

  if p_act = 'answer' then
    if r.ph <> 'play' or r.hold <> me then err := 'late';
    else
      v := rondo_match(r.q, left(t, 60));
      if v is null then err := 'no'; elsif v = 0 then err := 'which'; elsif v = any(r.used) then err := 'used';
      else r := rondo_play(r, v, clock_timestamp()); end if;
    end if;
  elsif p_act = 'say' then
    t := left(t, 40);
    if t = '' or (r.pub and t !~ '^:[a-z]+:$') then err := 'empty';   -- no free text between strangers
    elsif coalesce((r.ps->me::text->>'say')::numeric, 0) > extract(epoch from clock_timestamp()) - .7 then err := 'fast';
    elsif t ~* '(https?:|www\.|@|\.(com|net|org|es|gg|io|lol)\M)' then err := 'link';
    elsif r.ph in ('drop', 'play', 'aim', 'fly') and t !~ '^:[a-z]+:$' and rondo_tip(r.q, t) then err := 'tip';
    else
      r.ps := jsonb_set(r.ps, array[me::text, 'say'], to_jsonb(extract(epoch from clock_timestamp())));
      r := rondo_ev(r, jsonb_build_object('t', 'say', 's', me, 'x', t));
    end if;
  elsif p_act = 'to' then
    if r.ph = 'aim' and r.hold = me and t ~ '^[0-7]$' and t::int <> me and t::int = any(rondo_alive(r.ps)) then
      r := rondo_ev(r, jsonb_build_object('t', 'kick', 'to', t::int)); r := rondo_kick(r, t::int, clock_timestamp());
    else err := 'late'; end if;
  elsif p_act = 'pick' then
    if r.ph = 'choose' and r.ch = me and t in ('0', '1') then r := rondo_round(r, r.opt[t::int + 1], clock_timestamp()); else err := 'late'; end if;
  elsif p_act in ('bot', 'unbot') then
    if not h or r.ph <> 'lobby' then err := 'late';
    elsif p_act = 'bot' then
      if (select count(*) from jsonb_object_keys(r.ps)) > 7 then err := 'full';
      else select * into x from rondo_add(r, null, rondo_name(t), '', true); r := x.r; end if;
    else
      select key into b from jsonb_each(r.ps) where (value->>'b')::boolean order by key desc limit 1;
      if b is not null then r.ps := r.ps - b; r := rondo_ev(r, jsonb_build_object('t', 'leave', 's', b::int)); end if;
    end if;
  elsif p_act = 'start' then
    if not h or r.ph <> 'lobby' then err := 'late';
    elsif (select count(*) from jsonb_each(r.ps) where (value->>'b')::boolean or rondo_seen(value, 60)) < 3 then err := 'few';
    else
      r := rondo_begin(r, 60, clock_timestamp() + interval '300 ms');   -- gone for over a minute: waits for the next game
    end if;
  elsif p_act = 'again' then
    if r.ph = 'end' then
      r.ph := 'lobby'; r.due := null; r.bot_at := null; r.q := null; r.r := 0;
      for k in select key from jsonb_each(r.ps) loop r.ps := jsonb_set(r.ps, array[k, 'hp'], '300'); end loop;
      if r.pub then r.due := clock_timestamp() + interval '12 s'; r.bot_at := clock_timestamp() + interval '4 s'; end if;
      r := rondo_ev(r, jsonb_build_object('t', 'lobby'));
    end if;
  elsif p_act = 'leave' then
    if r.ph in ('lobby', 'end') or (r.ps->me::text->>'hp')::int = 0 then r.ps := r.ps - me::text; r := rondo_ev(r, jsonb_build_object('t', 'leave', 's', me));
    elsif r.pub then   -- a bot plays on for them
      r.ps := jsonb_set(r.ps, array[me::text], (r.ps->me::text) || '{"tk": "", "b": true}');
      if r.ph = 'play' and r.hold = me then r.bot_at := clock_timestamp() + interval '1.5 s'; end if;
    else r.ps := jsonb_set(jsonb_set(r.ps, array[me::text, 'tk'], '""'), array[me::text, 'on'], '0'); end if;   -- mid-game the ball still finds them
    if not exists (select 1 from jsonb_each(r.ps) where not (value->>'b')::boolean and coalesce(value->>'tk', '') <> '') then
      delete from rondo_rooms where code = r.code; return '{"left":true}'; end if;
  else err := 'what'; end if;

  perform rondo_save(r, v_seq);
  if p_act = 'leave' then return '{"left":true}'; end if;
  return rondo_out(r, me, p_since) || case when err is null then '{}'::jsonb else jsonb_build_object('err', err) end;
end $$;

-- ── the questions: every player question of the Duels bank with 50 answers or more ──
create or replace function public.rondo_fill(b jsonb)
returns text language plpgsql set search_path = public as $$
declare n int;
begin
  delete from rondo_q where true;
  insert into rondo_q select x->>'id', jsonb_build_object('en', x->>'prompt', 'es', x->>'prompt_es', 'pt', x->>'prompt_pt')
    from jsonb_array_elements(b) x
    where x->>'answer_type' = 'player' and jsonb_array_length(x->'answers') >= 50 and x->>'prompt_es' <> '' and x->>'prompt_pt' <> ''
      and (select count(*) from jsonb_array_elements(x->'answers') a where (a->>'fame')::int >= 5) >= 10;
  insert into rondo_a (q, i, name, pts, ks, l1, l2, fl)
    select q, i, case when cardinality(w) > 2 and two is not null then two when length(nm) <= 20 then nm else coalesce(short, w[1] || ' ' || w[cardinality(w)]) end,
      case fame when 6 then 10 when 5 then 30 when 4 then 60 when 3 then 60 when 2 then 85 else 100 end,
      array[n1] || al, case when cardinality(p) > 1 then array_to_string(p[2:], ' ') else n1 end, p[cardinality(p)],
      case when cardinality(p) > 2 then p[1] || ' ' || p[cardinality(p)] end
    from (select x->>'id' q, o::int i, a->>'name' nm, (a->>'fame')::int fame, rondo_norm(a->>'name') n1,
        string_to_array(rondo_norm(a->>'name'), ' ') p, string_to_array(a->>'name', ' ') w,
        array(select rondo_norm(v) from jsonb_array_elements_text(coalesce(a->'aliases', '[]')) v where length(rondo_norm(v)) >= 2) al,
        (select v from jsonb_array_elements_text(coalesce(a->'aliases', '[]')) with ordinality z(v, oo) where rondo_norm(v) = rondo_norm(split_part(a->>'name', ' ', 1) || ' ' || split_part(a->>'name', ' ', 2)) and v like '% %' order by oo limit 1) two,
        (select v from jsonb_array_elements_text(coalesce(a->'aliases', '[]')) with ordinality z(v, oo) where length(v) <= 20 and v !~ '^\w\.' order by length(v) desc, oo limit 1) short
      from jsonb_array_elements(b) x, jsonb_array_elements(x->'answers') with ordinality y(a, o) where x->>'id' in (select id from rondo_q)) s;
  select count(*) into n from rondo_q;
  return n || ' questions, ' || (select count(*) from rondo_a) || ' answers';
end $$;

-- nobody outside can call the referee's own functions; the page gets five
do $$ declare f record; begin
  for f in select p.oid::regprocedure s, p.proname n from pg_proc p join pg_namespace m on m.oid = p.pronamespace where m.nspname = 'public' and p.proname like 'rondo\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    if f.n in ('rondo_new', 'rondo_quick', 'rondo_join', 'rondo_beat', 'rondo_do') then execute format('grant execute on function %s to anon, authenticated', f.s); end if;
  end loop;
end $$;
