// @ts-nocheck (plain JS helpers inside)
// Birthday + score bot. Score: on the "Name a…" question videos (bot/reel-answers.json) a comment naming a listed player gets
// its tier and points; nothing else. Games: on videos with a "game" entry (find the square, the secret rule, true or false…) an
// answer is told right or wrong. Birthday: replies to Instagram comments that give a birthday ("15 September", "15/09", "15 de septiembre"…)
// with famous footballers born that day. Runs every 10 minutes (supabase/birthday_bot.sql schedules it).
//
// Only looks at posts from the last 30 days whose caption contains IG_KEYWORD (default "birthday"), replies once per
// comment (and never to one you already answered yourself), skips comments without a date or with a date that could be read both ways (03/04), and stops at
// 5 replies a run, 4 seconds apart; 150 a day on question videos and 50 a day on birthday posts, counted apart. The player list is unicornergame.lol/bot/birthdays.json (Wikidata, best known first).
//
// Secrets (Supabase → Edge Functions → Secrets):
//   IG_TOKEN    the access token from the Meta app. Two kinds work:
//               - Unified login (newer apps): a system-user token that never expires, with instagram_basic +
//                 instagram_manage_comments. Also set IG_USER_ID (the Instagram account's ID from Business settings).
//               - Instagram login (older apps): a 60-day token with instagram_business_basic + instagram_business_manage_comments.
//                 Leave IG_USER_ID unset; the bot renews this token every week.
//   IG_USER_ID  the Instagram account's ID (Unified login only)
//   DRY_RUN     "1" = decide the replies and save them, but don't post anything (start with this on). Remove it to go live.
//   IG_KEYWORD  optional, the word the post caption must contain (default "birthday")
// Deploy with "Verify JWT" ON: the schedule calls it with the project's anon key.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

// tokens starting "EAA" are Facebook-login (system-user) tokens and go to graph.facebook.com with the account ID;
// Instagram-login tokens ("IG…") go to graph.instagram.com and work with "me"
// Two accounts: main (IG_TOKEN / IG_USER_ID) and the Spanish one @unicorner_es (IG_TOKEN_ES / IG_USER_ID_ES, skipped while unset).
// Each gets its own allowances; the reply language comes from the video (bot/reel-answers.json "lang").
const ACCOUNTS = [
  { name: "main", token: Deno.env.get("IG_TOKEN") || "", user: Deno.env.get("IG_USER_ID") || "" },
  { name: "es", token: Deno.env.get("IG_TOKEN_ES") || "", user: Deno.env.get("IG_USER_ID_ES") || "" },
];
let ACC = ACCOUNTS[0], FB_TOKEN = false, IG_USER_ID = "", IG = "", ME = "me";
const useAccount = (a: any) => { ACC = a; FB_TOKEN = a.token.startsWith("EAA"); IG_USER_ID = FB_TOKEN ? a.user : ""; IG = FB_TOKEN ? "https://graph.facebook.com/v23.0" : "https://graph.instagram.com/v27.0"; ME = IG_USER_ID || "me" };
useAccount(ACCOUNTS[0]);
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const DRY = Deno.env.get("DRY_RUN") === "1";
const KEYWORD = (Deno.env.get("IG_KEYWORD") || "birthday").toLowerCase();
// separate daily allowances, so a busy birthday post never uses up the answers on the question videos
// gentle pace (Meta blocked the app once after a burst): a few replies a run, a pause between them
// Two separate allowances, counted over the last 24 hours, so a busy old video can never leave the new one with nothing:
//   NEW_DAY  replies for the newest question video, for it alone
//   OLD_DAY  replies for all older question videos together (each also at most POST_DAY)
// At most NEW_DAY + OLD_DAY = 400 a day, PER_RUN every 10 minutes (Meta blocked the app once after a burst).
const PER_RUN = 5, NEW_DAY = 250, OLD_DAY = 150, POST_DAY = 150, BDAY_DAY = 50, GAP_MS = 4000;
// when the matching rules last changed: comments skipped before this are looked at once more
const RULES_FROM = "2026-12-10T14:30:00Z";

// ── reading a date ──
const MONTHS: Record<string, [number, string]> = {};
const addM = (lang: string, names: string[][]) => names.forEach((ws, i) => ws.forEach((w) => { if (!MONTHS[w]) MONTHS[w] = [i + 1, lang] }));
addM("en", [["january", "jan"], ["february", "feb"], ["march", "mar"], ["april", "apr"], ["may"], ["june", "jun"], ["july", "jul"], ["august", "aug"], ["september", "sept", "sep"], ["october", "oct"], ["november", "nov"], ["december", "dec"]]);
addM("es", [["enero", "ene"], ["febrero"], ["marzo"], ["abril", "abr"], ["mayo"], ["junio"], ["julio"], ["agosto", "ago"], ["septiembre", "setiembre"], ["octubre"], ["noviembre"], ["diciembre", "dic"]]);
addM("pt", [["janeiro"], ["fevereiro", "fev"], ["marco"], ["abril"], ["maio"], ["junho"], ["julho"], ["agosto"], ["setembro", "set"], ["outubro", "out"], ["novembro"], ["dezembro", "dez"]]);
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const ok = (m: number, d: number) => m >= 1 && m <= 12 && d >= 1 && d <= DAYS[m - 1];
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const ES_WORDS = /\b(cumple|cumpleanos|nac[ií]|naci|mi|el|de|y|soy)\b/, PT_WORDS = /\b(aniversario|nasci|meu|eu|dia|sou)\b/;

// [month, day, language] or null if there's no date, or it could be read two ways
function readDate(text: string): [number, number, string] | null {
  const t = norm(text).replace(/(\d+)(st|nd|rd|th|º|°|o|a)\b/g, "$1");
  const words = t.split(/[^a-z0-9]+/).filter(Boolean);
  const nums = words.filter((w) => /^\d{1,2}$/.test(w)).map(Number);
  const mw = words.find((w) => MONTHS[w] && (w.length > 3 || /^(jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec|ene|abr|ago|dic|fev|set|out|dez|may)$/.test(w)));
  if (mw) {
    // "out"/"set"/"mar" are also ordinary words: only count them as months next to a number
    const i = words.indexOf(mw), near = [words[i - 1], words[i + 1], words[i - 2]].some((w) => w && /^\d{1,2}$/.test(w));
    if (["out", "set", "mar", "may", "dec"].includes(mw) && !near) return null;
    const [m, lang] = MONTHS[mw], d = nums.find((n) => n >= 1 && n <= 31);
    return d && ok(m, d) ? [m, d, lang] : null;
  }
  const m = t.match(/\b(\d{1,2})\s*[/.\-]\s*(\d{1,2})\b/);
  if (!m) return null;
  const a = +m[1], b = +m[2], dayFirst = ok(b, a), monthFirst = ok(a, b);
  const lang = ES_WORDS.test(t) ? "es" : PT_WORDS.test(t) ? "pt" : "en";
  if (dayFirst && monthFirst && a !== b) return null;   // 03/04: 3 April or 4 March? skip rather than guess
  if (dayFirst) return [b, a, lang];
  if (monthFirst) return [a, b, lang];
  return null;
}

// ── the reply ──
const MN: Record<string, string[]> = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  es: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
  pt: ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"],
};
const AND: Record<string, string> = { en: "and", es: "y", pt: "e" };
const TPL: Record<string, ((d: string, n: string) => string)[]> = {
  en: [(d, n) => `${d}! You share a birthday with ${n} 🎂⚽ Not a bad team.`, (d, n) => `Happy birthday! 🎂 Born on ${d}, same as ${n} ⚽`, (d, n) => `${d}: same birthday as ${n} ⚽🎂 Great company!`],
  es: [(d, n) => `¡${d}! Compartes cumpleaños con ${n} 🎂⚽ Vaya equipazo.`, (d, n) => `¡Feliz cumple! 🎂 El ${d} nacieron ${n} ⚽`, (d, n) => `${d}: mismo cumpleaños que ${n} ⚽🎂 ¡Buena compañía!`],
  pt: [(d, n) => `${d}! Você faz aniversário no mesmo dia que ${n} 🎂⚽ Que timaço.`, (d, n) => `Feliz aniversário! 🎂 Em ${d} nasceram ${n} ⚽`, (d, n) => `${d}: mesmo aniversário de ${n} ⚽🎂 Boa companhia!`],
};
// the list is best known first; a player the commenter already named ("born the same day as Panenka") leads the reply
function reply(m: number, d: number, lang: string, list: [string, number, boolean][], seed: string, comment = ""): string | null {
  const c = " " + norm(comment).replace(/[^a-z0-9]+/g, " ") + " ";
  const named = list.filter((p) => { const w = norm(p[0]).replace(/[^a-z0-9 ]+/g, " ").split(" ").filter(Boolean), last = w[w.length - 1] || "";
    return c.includes(" " + w.join(" ") + " ") || (last.length >= 4 && c.includes(" " + last + " ")) });
  const names = [...new Set([...named, ...list].map((p) => p[0]))].slice(0, 3);
  if (names.length < 2) return null;
  const last = names.pop()!, joined = `${names.join(", ")} ${AND[lang]} ${last}`;
  const date = lang === "en" ? `${d} ${MN.en[m - 1]}` : lang === "es" ? `${d} de ${MN.es[m - 1]}` : `${d} de ${MN.pt[m - 1]}`;
  const t = TPL[lang], k = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % t.length;
  return t[k](date.charAt(0).toUpperCase() + date.slice(1), joined);
}

// ── the score bot: on "Name a…" question videos, a comment naming a player on the list gets that player's tier ──
// (bot/reel-answers.json, built by scripts/build_reel_answers.py: caption first line -> answers with points).
// Comments naming nobody on the list are left alone (could be a typo or a correct player we don't have): the owner answers those.
// SCORE_START
const TIER = { 10: "Tap-in", 30: "Header", 60: "Volley", 85: "Bicycle kick", 100: "Screamer" };
const words = (s) => " " + norm(s).replace(/ø/g, "o").replace(/[^a-z0-9]+/g, " ").trim() + " ";
// typos: edits to turn a into b (insert, delete, change, or swap two neighbouring letters)
function typoDist(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
// everyday words that are a typo away from a name ("alles"/"allan", "never"/"neves") never count as one
const COMMON = new Set("about above after again against answer answers banger brazil brazilian brazilians class could easy every first football going great guess heres think thing those three tough twice where which while would years their there these other people still never maybe might since shouldve couldve wouldve right wrong legend legends player players goals assists league premier season really pretty little better should sorry thanks clean screamer header volley bicycle points score scored".split(" "));
// players named in the comment, in the order they appear: a full name or alias, or a surname (4+ letters) no other answer
// shares. A name two answers share ("Ronaldo", "Danilo") counts for neither, and a name inside a longer one that matched
// ("Ronaldo" inside "Cristiano Ronaldo") doesn't count either.
const kt0 = (k) => { const w = k.trim().split(" "); return w[w.length - 1] };
function namedPlayers(comment, answers, known = { last: new Set(), owners: {} }) {
  const c = words(comment), uses = {};
  const keys = answers.map(([n, al]) => {
    const w = words(n).trim().split(" "), l = w[w.length - 1];
    const ks = [...new Set([n, ...al].map((k) => words(k)).filter((k) => k.trim().length >= 3))];
    if (w.length > 1 && l.length >= 4) ks.push(" " + l + " ");
    return [...new Set(ks)];
  });
  keys.forEach((ks) => ks.forEach((k) => { uses[k] = (uses[k] || 0) + 1 }));
  // the comment's words as typed, to see what stands right next to a short name ("Ronaldo Nazario", "R9 Ronaldo")
  const toks = [...comment.matchAll(/[\p{L}\p{N}'’-]+/gu)].map((m) => ({ raw: m[0], n: words(m[0]).trim(), i: m.index, j: m.index + m[0].length }));
  const strangerNextTo = (k, own) => {
    const kw = k.trim().split(" ");
    for (let t = 0; t + kw.length <= toks.length; t++) {
      if (!kw.every((w, x) => toks[t + x].n === w)) continue;
      const nb = [];
      if (t > 0 && /^\s+$/.test(comment.slice(toks[t - 1].j, toks[t].i))) nb.push(toks[t - 1]);
      const e = t + kw.length;
      if (e < toks.length && /^\s+$/.test(comment.slice(toks[e - 1].j, toks[e].i))) nb.push(toks[e]);
      return nb.some((b) => /^\p{Lu}/u.test(b.raw) && !own.has(b.n) && ![...own].some((o) => o.length >= 4 && typoDist(b.n, o) <= 1));
    }
    return false;
  };
  const hits = [];
  answers.forEach(([n, , pts], i) => {
    const own = new Set(words([n, ...answers[i][1]].join(" ")).trim().split(" "));
    for (const k of keys[i]) {
      if (uses[k] > 1) continue;
      const at = c.indexOf(k);
      if (at < 0) continue;
      // a surname or short alias with an unknown capitalised name beside it may be someone else: leave it to the owner
      if (k !== words(n) && strangerNextTo(k, own)) continue;
      // part of another real footballer's full name in the comment ("Alex" in "Alex Telles") is not our player
      if ((known.owners[kt0(k)] || []).some((o) => o !== words(n).trim() && o.includes(" ") && c.includes(" " + o + " ") && !words(n).includes(" " + o + " "))) continue;
      // a bare surname of one of our little-known players (85+ points) that another footballer also carries is left alone:
      // "Vinicius" means Vinícius Júnior, not Carlos Vinícius. A famous one ("Henry", "Vieira") is clear enough.
      const kt = k.trim(), full = words(n).trim();
      if (answers[i][2] >= 85 && !kt.includes(" ") && kt !== full && !answers[i][1].some((al) => words(al).trim() === kt) && (known.owners[kt] || []).some((o) => o !== full)) continue;
      hits.push({ at, end: at + k.length, n, pts });
    }
  });
  // near misses ("Firminho", "Coutino", "Rochembak"): a word of 5+ letters one typo away from a one-word name, alias or
  // surname (two typos for 8+ letters), when exactly one player is that close and the word isn't already a name
  const exact = new Set(hits.map((h) => h.n)), taken = new Set(Object.keys(uses).map((k) => k.trim()));
  for (const tk of toks) {
    const w = tk.n;
    // a word that is itself another footballer's name (from the birthday list) is never "corrected" into one of ours
    if (w.length < 5 || w.includes(" ") || COMMON.has(w) || taken.has(w) || known.last.has(w)) continue;
    let best = 9, who = [];
    answers.forEach(([n, , pts], i) => {
      for (const k of keys[i]) {
        const kw = k.trim();
        if (kw.includes(" ") || kw.length < 5 || uses[k] > 1) continue;
        const lim = kw.length >= 9 ? 2 : 1, dd = typoDist(w, kw);   // two typos only on long names (Savinho is not Sylvinho)
        if (dd > lim) continue;
        if (dd < best) { best = dd; who = [[n, pts]] } else if (dd === best && !who.some((x) => x[0] === n)) who.push([n, pts]);
      }
    });
    if (who.length === 1 && !exact.has(who[0][0])) { const at = c.indexOf(" " + w + " "); hits.push({ at: at < 0 ? 1e6 : at, end: (at < 0 ? 1e6 : at) + w.length + 2, n: who[0][0], pts: who[0][1] }); exact.add(who[0][0]) }
  }
  const keep = hits.filter((h) => !hits.some((o) => o.n !== h.n && o.at <= h.at && o.end >= h.end && o.end - o.at > h.end - h.at));
  keep.sort((x, y) => x.at - y.at);
  const out = [];
  for (const h of keep) if (!out.some((x) => x[0] === h.n)) out.push([h.n, h.pts]);
  return out;
}
const ONE = {
  10: [(n) => `${n}: Tap-in ⚽ 10 points. Correct, but loads of people said it. Go rarer!`, (n) => `Tap-in! ${n} gets you 10 points ⚽ Can you find a rarer one?`],
  30: [(n) => `${n}: Header 🟢 30 points. Solid!`, (n) => `Header! ${n} = 30 points 🟢 Not bad at all.`],
  60: [(n) => `${n}: Volley 🟣 60 points. Ball knowledge!`, (n) => `Volley! 🟣 ${n} is worth 60 points 👀`],
  85: [(n) => `${n}: BICYCLE KICK 🚲 85 points! Proper deep cut.`, (n) => `Bicycle kick! 🩷 ${n} = 85 points. Respect.`],
  100: [(n) => `${n}: SCREAMER 🚀 100 points! Hardly anyone gets that one.`, (n) => `SCREAMER!!! 🚀 ${n} = the full 100 points. Ball knowledge.`],
};
const TIER_ES = { 10: "Empujarla", 30: "Remate", 60: "Volea", 85: "Chilena", 100: "Qué chicharro" };
const ONE_ES = {
  10: [(n) => `${n}: Empujarla ⚽ 10 puntos. Bien, pero lo ha dicho mucha gente. ¡Busca uno más raro!`, (n) => `¡Empujarla! ${n} te da 10 puntos ⚽ ¿Encuentras uno más raro?`],
  30: [(n) => `${n}: Remate 🟢 30 puntos. ¡Nada mal!`, (n) => `¡Remate! ${n} = 30 puntos 🟢 Bien jugado.`],
  60: [(n) => `${n}: Volea 🟣 60 puntos. ¡Sabes de fútbol!`, (n) => `¡Volea! 🟣 ${n} vale 60 puntos 👀`],
  85: [(n) => `${n}: CHILENA 🚲 85 puntos. ¡Qué nivel!`, (n) => `¡Chilena! 🩷 ${n} = 85 puntos. Respeto.`],
  100: [(n) => `${n}: QUÉ CHICHARRO 🚀 ¡100 puntos! Casi nadie lo dice.`, (n) => `¡¡¡QUÉ CHICHARRO!!! 🚀 ${n} = los 100 puntos. Sabes mucho.`],
};
function scoreReply(comment, answers, seed, known, lang = "en") {
  const named = namedPlayers(comment, answers, known).slice(0, 3);
  if (!named.length) return null;
  const es = lang === "es", one = es ? ONE_ES : ONE, tier = es ? TIER_ES : TIER;
  const k = [...seed].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  if (named.length === 1) { const [n, p] = named[0], t = one[p] || one[85]; return t[k % t.length](n) }
  const best = named.reduce((a, b) => (b[1] > a[1] ? b : a));
  return named.map(([n, p]) => `${n}: ${tier[p] || tier[85]} (${p})`).join(" · ") + (es ? ` ⚽ El mejor: ¡${best[0]}!` : ` ⚽ Best one: ${best[0]}!`);
}
// SCORE_END

// ── the game bot: videos that ask for something other than a list of names (a square, a rule, true or false…) ──
// bot/reel-answers.json gives those an entry with "game" (written in video/reels3d/posts.json). gameReply returns the
// reply, or null when the comment isn't clearly an answer: chat, jokes and questions are always left to the owner.
// GAME_START
const pickLine = (list, seed) => list[[...seed].reduce((a, ch) => a + ch.charCodeAt(0), 0) % list.length];
const fill = (line, v) => line.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
const GAME_LINES = {
  en: {
    sqRight: ["{x} is right 👀 Eyes like a VAR room.", "Spot on, {x} ✅ How long did it take?", "{x}. Correct ✅ Now send it to someone slower."],
    sqWrong: ["Not {x} 👀 Look again.", "{x}? Nope, that one's innocent.", "It isn't {x}. Keep looking 👀"],
    sqClose: ["Not {x}, but you're very close 👀", "{x} is right next door. Look again 👀"],
    sqMany: ["One of those is right 😏 Pick one!"], sqNone: ["None of those, sorry 👀 Look again."],
    right: ["{x}! That's the one ✅ Ball knowledge.", "Correct, {x} ✅ No googling, right?", "{x} it is ✅ Respect."],
    wrong: ["Not {x} 👀 Have another go.", "Good shout, but it isn't {x}.", "{x}? Afraid not. Try again 👀"],
    exact: ["{list} = €{n}. Not a cent wasted 👏", "{list} = €{n} exactly. Give this one a coaching badge."],
    under: ["{list} = €{n}. You've still got €{d} left for the bus 🚌", "{list} = €{n}, with €{d} to spare. Maths checks out ✅"],
    over: ["{list} = €{n}. That's €{d} over budget 🚨 Someone's walking home.", "{list} = €{n}. €{d} too much 🚨 The owners said no."],
    c1: ["{n} balls?! Either a genius or a liar 🤨", "At {n}? That's just blobs. Show your work 🤨"], c2: ["{n} balls. Seriously good eye 👁️", "Got it at {n} 👏 Scout material."], c3: ["{n} balls. Solid, that's about average ✅", "At {n}. Respectable ✅"], c4: ["{n} balls... were you watching with your eyes shut? 😂", "{n}? The picture was basically finished 😂"],
    win: ["{x} won it! 🏆 You called it before the start, right?", "{x}: champions 🏆 Never in doubt."], podium: ["{x} finished {p} 👏 So close.", "{p} place for {x}. On the podium 👏"], mid: ["{x} finished {p} out of {t}. Mid-table 😐", "{p} for {x}. Could be worse 😐"], low: ["{x} finished {p} out of {t} 😬 Sack the ball.", "{p}. Rough day for {x} 😬"],
    team: ["{list}: {n}/100. Verdict: {v}"], verdicts: ["treble winners 🏆", "top four 👏", "mid-table", "relegated 😬", "sacked by Monday 💀"],
  },
  es: {
    sqRight: ["¡{x}! Correcto ✅ Ojo de VAR.", "{x}, exacto ✅ ¿Cuánto has tardado?", "¡Eso es, {x}! ✅ Mándaselo a alguien más lento."],
    sqWrong: ["{x} no es 👀 Mira otra vez.", "¿{x}? Ese es inocente.", "En {x} no está. Sigue buscando 👀"], sqClose: ["{x} no, pero estás muy cerca 👀", "Está justo al lado de {x} 👀"], sqMany: ["Una de esas es 😏 ¡Elige!"], sqNone: ["Ninguna de esas 👀 Mira otra vez."],
    c1: ["¿Con {n} bolas? O eres un genio o un mentiroso 🤨", "¿Con {n}? Si eso son manchas 🤨"], c2: ["{n} bolas. Qué ojo 👁️", "Con {n} 👏 Nivel ojeador."], c3: ["{n} bolas. Bien, en la media ✅", "Con {n}. Muy digno ✅"], c4: ["{n} bolas... ¿lo veías con los ojos cerrados? 😂", "¿{n}? Pero si ya estaba la foto entera 😂"],
    win: ["¡{x} aguantó hasta el final! 🏆 Lo dijiste antes, ¿no?", "{x}, campeón 🏆 Sin sufrir."], podium: ["{x}: {p} de {t} 👏 Por muy poco.", "¡{p}! Casi casi, {x} 👏"], mid: ["{x} quedó {p} de {t}. Mitad de tabla 😐", "{p} para el {x}. Podía ser peor 😐"], low: ["{x}: {p} de {t} 😬 Ni calentó.", "{p}. Mal día para el {x} 😬"],
    right: ["¡{x}! Correcto ✅ Sabes de fútbol.", "¡Eso es, {x}! ✅ Sin Google, ¿no?", "{x}, exacto ✅ Respeto."],
    wrong: ["{x} no es 👀 Prueba otra vez.", "Buena idea, pero no es {x}.", "¿{x}? No. Otra oportunidad 👀"],
  },
};
// the names in the comment that belong to one of the groups ([name, aliases, value]): whole words only, no guessing at typos
// (except the scorer's own one-letter tolerance, which namedPlayers applies)
const namesIn = (comment, list, known) => namedPlayers(comment, list.map(([n, al, v]) => [n, al || [], v ?? 0]), known);
// the €100 shop and the pause video have a short fixed line-up, so its names count wherever they stand ("Messi Kane Totti")
function onCard(comment, items) {
  let c = words(comment).replace(/ cristiano( ronaldo)? | cr7 /g, " "); const out = [];
  const keys = items.flatMap(([n, al, v]) => [n, ...al].map((k) => [words(k), n, v])).sort((a, b) => b[0].length - a[0].length);
  for (const [k, n, v] of keys) { const at = c.indexOf(k); if (at < 0) continue; if (!out.some((o) => o[0] === n)) out.push([n, v, at]); c = c.split(k).join(" " + "_".repeat(k.length - 2) + " ") }
  return out.sort((x, y) => x[2] - y[2]);
}
function gameReply(comment, g, seed, known, lang = "en") {
  const L = GAME_LINES[lang] || GAME_LINES.en, c = words(comment), say = (k, v = {}) => fill(pickLine(L[k], seed), v);
  // set answers first: [[words that must all be there, separated by |], reply]
  for (const [need, reply] of g.first || []) if (need.every((re) => new RegExp(re).test(c))) return Array.isArray(reply) ? pickLine(reply, seed) : reply;
  if (g.game === "square") {
    const flat = comment.toLowerCase(), found = new Set();
    // "B4", "b-4", "4B"; with a space ("b 4") only when that's the whole comment, so "a 5 minute job" is not a square
    for (const m of flat.matchAll(/(?<![\p{L}\d])([a-z])[-.:]?(\d{1,2})(?![\p{L}\d])/gu)) found.add(m[1].toUpperCase() + +m[2]);
    for (const m of flat.matchAll(/(?<![\p{L}\d])(\d{1,2})[-.:]?([a-z])(?![\p{L}\d])/gu)) found.add(m[2].toUpperCase() + +m[1]);
    const only = flat.trim().match(/^([a-z])\s+(\d{1,2})[\s!?.]*$/); if (only) found.add(only[1].toUpperCase() + +only[2]);
    const on = [...found].filter((q) => q.charCodeAt(0) - 65 < g.cols && +q.slice(1) >= 1 && +q.slice(1) <= g.rows);
    if (!on.length) return null;
    if (on.length > 1) return say(on.includes(g.answer) ? "sqMany" : "sqNone");
    const x = on[0]; if (x === g.answer) return say("sqRight", { x });
    const near = Math.max(Math.abs(x.charCodeAt(0) - g.answer.charCodeAt(0)), Math.abs(+x.slice(1) - +g.answer.slice(1))) === 1;
    return say(near ? "sqClose" : "sqWrong", { x });
  }
  if (g.game === "name") {   // one right answer; only the wrong guesses we listed are called wrong, anyone else is left alone
    const hit = namesIn(comment, [...g.right.map((r) => [r[0], r[1], 1]), ...(g.wrong || []).map((r) => [r[0], r[1], 0])], known);
    if (!hit.length) return null;
    const ok = hit.find((h) => h[1] === 1);
    // "Iniesta or Henry?" is a question back, not an answer
    if (ok && hit.length > 1) return null;
    return ok ? say("right", { x: ok[0] }) : say("wrong", { x: hit[0][0] });
  }
  if (g.game === "budget") {
    const hit = onCard(comment, g.items); if (hit.length !== 3) return null;
    const n = hit.reduce((a, h) => a + h[1], 0), v = { list: hit.map((h) => h[0]).join(" + "), n, d: Math.abs(g.budget - n) };
    return say(n > g.budget ? "over" : n === g.budget ? "exact" : "under", v);
  }
  if (g.game === "team") {
    const hit = onCard(comment, g.items); if (hit.length !== 3) return null;
    const n = Math.round(hit.reduce((a, h) => a + h[1], 0) / 3), i = n >= 94 ? 0 : n >= 90 ? 1 : n >= 65 ? 2 : n >= 38 ? 3 : 4;
    return say("team", { list: hit.map((h) => h[0]).join(" + "), n, v: L.verdicts[i] });
  }
  if (g.game === "count") {   // guess the player from the balls: how many balls they needed, or the name
    const hit = namesIn(comment, [...g.right.map((r) => [r[0], r[1], 1]), ...(g.wrong || []).map((r) => [r[0], r[1], 0])], known), ok = hit.find((h) => h[1] === 1);
    if (!ok && hit.length) return hit.length > 1 ? null : say("wrong", { x: hit[0][0] });
    if (hit.length > 1) return null;
    const ns = [...new Set([...comment.matchAll(/(?<![\p{L}\d.,:])(\d{1,2}[.,]\d{3}|\d{1,5})(?![\p{L}\d%:]|[.,]\d|\s*(?:real|min|sec|seg|times|veces|hour|hora|day|dia|día|year|año|goal|gol|k\b))/giu)].map((m) => +m[1].replace(/[.,]/g, "")))].filter((n) => n >= 4 && n <= 16384 && Number.isInteger(Math.log2(n)));
    if (ns.length === 1) return (ok ? "✅ " : "") + say(ns[0] <= 16 ? "c1" : ns[0] <= 256 ? "c2" : ns[0] <= 1024 ? "c3" : "c4", { n: ns[0].toLocaleString(lang === "es" ? "de-DE" : "en-US") });
    return ok && !ns.length ? say("right", { x: ok[0] }) : null;
  }
  if (g.game === "order") {   // the race and the ring: items are in finishing order
    const hit = onCard(comment, g.items.map(([n, al], i) => [n, al, i])); if (hit.length !== 1) return null;
    const i = hit[0][1], t = g.items.length, n = i + 1, p = lang === "es" ? n + ".º" : n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
    return say(i === 0 ? "win" : i < 3 ? "podium" : i < t * .65 ? "mid" : "low", { x: hit[0][0], p, t });
  }
  return null;   // "words": everything it answers is in "first"
}
// GAME_END

// ── Instagram ──
async function ig(path: string, token: string, init?: RequestInit) {
  const sep = path.includes("?") ? "&" : "?";
  const r = await fetch(`${IG}${path}${sep}access_token=${encodeURIComponent(token)}`, init);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Instagram ${r.status}: ${JSON.stringify(j).slice(0, 300)}`);
  return j;
}
async function token(): Promise<string> {
  if (ACC.name !== "main") { if (!ACC.token) throw new Error(`token for ${ACC.name} is missing`); if (FB_TOKEN && !IG_USER_ID) throw new Error(`${ACC.name} needs its user ID too`); return ACC.token }
  const { data } = await db.from("ig_state").select("key,value,updated_at").in("key", ["token"]);
  const row = data?.[0];
  let t = row?.value || Deno.env.get("IG_TOKEN") || "";
  if (!t) throw new Error("IG_TOKEN secret is missing");
  if (FB_TOKEN) { if (!IG_USER_ID) throw new Error("This token needs the IG_USER_ID secret too"); return t }   // a system-user token never expires
  // renew once a week (the token must be at least a day old; it lasts 60 days)
  const age = row ? Date.now() - Date.parse(row.updated_at) : Infinity;
  if (age > 7 * 864e5) {
    try {
      const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(t)}`);
      const j = await r.json();
      if (r.ok && j.access_token) { t = j.access_token; await db.from("ig_state").upsert({ key: "token", value: t, updated_at: new Date().toISOString() }) }
    } catch (_) { /* keep the old one; it still works until it runs out */ }
  }
  return t;
}

Deno.serve(async (req: Request) => {
  try {
    const body = await req.json().catch(() => ({}));
    const accs = ACCOUNTS.filter((a) => a.token && (!body?.account || body.account === a.name));
    // {"check":true}: only test that Instagram answers (no comments read, nothing posted)
    if (body && body.check) { const out: any = {}; for (const a of accs) { useAccount(a); try { out[a.name] = (await ig(`/${ME}?fields=username`, await token())).username } catch (e) { out[a.name] = String((e as Error).message || e) } } return Response.json({ ok: true, version: "games-1", dry: DRY, accounts: out }) }
    const birthdays: Record<string, [string, number, boolean][]> = await (await fetch("https://unicornergame.lol/bot/birthdays.json")).json();
    const reels: Record<string, { answers: [string, string[], number][]; lang?: string; game?: any }> = Object.assign({}, ...await Promise.all(["reel-answers", "game-answers"].map(async (f) => { try { return await (await fetch(`https://unicornergame.lol/bot/${f}.json`, { cache: "no-store" })).json() } catch { return {} } })));
    // a post is a question video when its caption's first line matches one (letters and digits only, so emoji and spacing don't matter)
    const capKey = (x: string) => norm((x || "").split("\n")[0] || "").replace(/[^a-z0-9]+/g, "");
    const byKey: Record<string, any> = {}; for (const k in reels) byKey[capKey(k)] = reels[k];
    const quizOf = (p: any) => byKey[capKey(p.caption || "")];
    // surnames and one-word names of ~4,400 well-known footballers, so a real player's name isn't read as a typo
    const KNOWN = { last: new Set<string>(), owners: {} as Record<string, string[]> };
    for (const day in birthdays) for (const pl of birthdays[day]) { const f = words(pl[0]).trim(), w = f.split(" "); KNOWN.last.add(w[w.length - 1]); for (const x of w) if (x.length >= 4) (KNOWN.owners[x] ||= []).push(f) }
    const out: any = {};
    for (const a of accs) {
      useAccount(a);
      try { out[a.name] = await runAccount(body, birthdays, quizOf, KNOWN) } catch (e) { out[a.name] = { error: String((e as Error).message || e) } }
    }
    return Response.json({ version: "games-1", dry: DRY, ...out });
  } catch (e) {
    return Response.json({ error: String((e as Error).message || e) }, { status: 500 });
  }
});

// one account's run (useAccount first)
async function runAccount(body: any, birthdays: any, quizOf: (p: any) => any, KNOWN: any) {
  {
    const tk = await token();
    const me = await ig(`/${ME}?fields=username`, tk);
    // {"dedupe":true}: delete our own repeated replies (the same text twice under one comment), keeping the first
    if (body && body.dedupe) {
      const media = await ig(`/${ME}/media?fields=id,caption,timestamp&limit=25`, tk), removed: unknown[] = [];
      for (const post of (media.data || []).filter((p: any) => Date.now() - Date.parse(p.timestamp) < 30 * 864e5)) {
        let url = `/${post.id}/comments?fields=id,text,replies{id,username,text,timestamp}&limit=50`;
        while (url) {
          const page = await ig(url, tk);
          for (const c of page.data || []) {
            const mine = (c.replies?.data || []).filter((x: any) => x.username === me.username).sort((a: any, b: any) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
            const kept = new Set<string>();
            for (const r of mine) { if (!kept.has(r.text)) { kept.add(r.text); continue } await ig(`/${r.id}`, tk, { method: "DELETE" }); removed.push({ comment: c.text, reply: r.text }); await new Promise((z) => setTimeout(z, 1500)) }
          }
          url = page.paging?.next ? page.paging.next.replace(/^https:\/\/graph\.(instagram|facebook)\.com\/v[\d.]+/, "").replace(/([?&])access_token=[^&]+&?/, "$1") : "";
        }
      }
      return { dedupe: true, removed: removed.length, list: removed };
    }
    const since = new Date(Date.now() - 864e5).toISOString();
    // the daily limits count replies sent in the last 24 hours (skipped comments are saved too, with no reply);
    // birthday replies all carry a 🎂, so the two kinds are counted apart
    // only this account's posts count towards its allowances
    const media = await ig(`/${ME}/media?fields=id,caption,timestamp&limit=25`, tk);
    const mine = (media.data || []).map((p: any) => p.id);
    const sent = (bday: boolean) => { const q = db.from("ig_replies").select("comment_id", { count: "exact", head: true }).gte("created_at", since).eq("dry", DRY).in("media_id", mine).not("reply", "is", null);
      return bday ? q.ilike("reply", "%🎂%") : q.not("reply", "ilike", "%🎂%") };
    const [{ count: bdays }, { count: quizzes }] = await Promise.all([sent(true), sent(false)]);
    // question videos: PER_RUN sets the pace; NEW_DAY and OLD_DAY (below) set the daily amounts
    const budget: Record<string, number> = { quiz: PER_RUN, bday: Math.min(PER_RUN, BDAY_DAY - (bdays || 0)) };
    const done: unknown[] = [];
    if (budget.quiz <= 0 && budget.bday <= 0) return { note: "daily limits reached", done };

    const posts = (media.data || []).filter((p: any) => ((p.caption || "").toLowerCase().includes(KEYWORD) || quizOf(p)) && Date.now() - Date.parse(p.timestamp) < 30 * 864e5);
    // question videos first, and among them the newest video first: today's post is where people are commenting right now
    posts.sort((x: any, y: any) => ((quizOf(y) ? 1 : 0) - (quizOf(x) ? 1 : 0)) || (Date.parse(y.timestamp) - Date.parse(x.timestamp)));
    const newest = posts.find((p: any) => quizOf(p));
    // replies to the older question videos in the last 24 hours (everything that isn't the newest video or a birthday post)
    let oldSent = 0;
    if (newest) { const { count } = await sent(false).neq("media_id", newest.id); oldSent = count || 0 }
    for (const post of posts) {
      const kind = quizOf(post) ? "quiz" : "bday";
      if (budget[kind] <= 0) continue;
      let postLeft = Infinity;
      if (kind === "quiz" && post !== newest && oldSent >= OLD_DAY) continue;
      if (kind === "quiz") {
        const { count: onPost } = await db.from("ig_replies").select("comment_id", { count: "exact", head: true }).gte("created_at", since).eq("dry", DRY).eq("media_id", post.id).not("reply", "is", null);
        postLeft = (post === newest ? NEW_DAY : POST_DAY) - (onPost || 0);
        if (postLeft <= 0) continue;
      }
      // read the post's comments first (up to 6 pages), then answer the newest ones first, so a fresh comment
      // never waits behind an old backlog
      const all: any[] = [];
      let url = `/${post.id}/comments?fields=id,text,username,timestamp,replies{username}&limit=50`;
      for (let pg = 0; url && pg < 6; pg++) {
        const page = await ig(url, tk);
        all.push(...(page.data || []));
        url = page.paging?.next ? page.paging.next.replace(/^https:\/\/graph\.(instagram|facebook)\.com\/v[\d.]+/, "").replace(/([?&])access_token=[^&]+&?/, "$1") : "";
      }
      all.sort((a: any, b: any) => Date.parse(b.timestamp || 0) - Date.parse(a.timestamp || 0));
      for (let at = 0; at < all.length && budget[kind] > 0; at += 50) {
        const page = { data: all.slice(at, at + 50) };
        // skip our own comments, and comments we already answered by hand (a reply from our account under them)
        const ours = (c: any) => (c.replies?.data || []).some((x: any) => x.username === me.username);
        const list = (page.data || []).filter((c: any) => c.username !== me.username && !ours(c));
        if (!list.length) continue;
        // answered comments are never read again; a skipped one saved before the current matching rules is read once more
        const { data: seen } = await db.from("ig_replies").select("comment_id,reply,created_at").eq("dry", DRY).in("comment_id", list.map((c: any) => c.id));
        const skip = new Set((seen || []).filter((s: any) => s.reply || s.created_at >= RULES_FROM).map((s: any) => s.comment_id));
        for (const c of list) {
          if (budget[kind] <= 0 || postLeft <= 0 || (kind === "quiz" && post !== newest && oldSent >= OLD_DAY)) break;
          if (skip.has(c.id)) continue;
          // claim the comment in the database first: if two runs overlap, only the one that claims it replies
          let claimed = false;
          if ((seen || []).some((x: any) => x.comment_id === c.id)) {
            const { data: got } = await db.from("ig_replies").update({ created_at: new Date().toISOString() }).eq("comment_id", c.id).eq("dry", DRY).is("reply", null).lt("created_at", RULES_FROM).select("comment_id");
            claimed = !!(got && got.length);
          } else {
            const { error } = await db.from("ig_replies").insert({ comment_id: c.id, media_id: post.id, comment: (c.text || "").slice(0, 300), reply: null, dry: DRY });
            claimed = !error;
          }
          if (!claimed) continue;
          const quiz = quizOf(post);
          let text: string | null = null;
          if (quiz && quiz.game) text = gameReply(c.text || "", quiz.game, c.id, KNOWN, quiz.lang || "en");
          if (quiz && !text && quiz.answers?.length) text = scoreReply(c.text || "", quiz.answers, c.id, KNOWN, quiz.lang || "en");
          if (!quiz) {
            const dt = readDate(c.text || "");
            const key = dt ? `${String(dt[0]).padStart(2, "0")}-${String(dt[1]).padStart(2, "0")}` : null;
            text = dt && key ? reply(dt[0], dt[1], dt[2], birthdays[key] || [], c.id, c.text || "") : null;
          }
          if (text && !DRY) { await ig(`/${c.id}/replies?message=${encodeURIComponent(text)}`, tk, { method: "POST" }); await new Promise((r) => setTimeout(r, GAP_MS)) }
          // comments with nothing to answer stay saved with no reply, so they aren't read again every 10 minutes
          if (text) await db.from("ig_replies").update({ reply: text }).eq("comment_id", c.id).eq("dry", DRY);
          if (text) { budget[kind]--; postLeft--; if (kind === "quiz" && post !== newest) oldSent++; done.push({ comment: c.text, reply: text }) }
        }
      }
    }
    return { posts: posts.length, replied: done.length, left: budget, done };
  }
}
