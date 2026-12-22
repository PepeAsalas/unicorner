// node scripts/test_game_bot.mjs : the comment bot's answers for the game videos, on comments like the ones people write
import fs from "fs";
const src = fs.readFileSync(new URL("../supabase/functions/birthday-replies/index.ts", import.meta.url), "utf8");
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const code = src.match(/const norm = .*\n/)[0].replace("(s: string)", "(s)") + cut("// SCORE_START", "// SCORE_END") + cut("// GAME_START", "// GAME_END") + "\nreturn{gameReply,scoreReply,words}";
const { gameReply, scoreReply, words } = new Function(code)();
const reels = JSON.parse(fs.readFileSync(new URL("../bot/reel-answers.json", import.meta.url))), by = {}; for (const k in reels) by[reels[k].q] ??= reels[k];
const K = { last: new Set(), owners: {} }, bd = JSON.parse(fs.readFileSync(new URL("../bot/birthdays.json", import.meta.url)));
for (const d in bd) for (const p of bd[d]) { const f = words(p[0]).trim(), w = f.split(" "); K.last.add(w[w.length - 1]); for (const x of w) if (x.length >= 4) (K.owners[x] ||= []).push(f) }
const ans = (id, c) => { const q = by[id]; return (q.game ? gameReply(c, q.game, "1789", K, q.lang || "en") : null) || (q.answers?.length ? scoreReply(c, q.answers, "1789", K, q.lang || "en") : null) };
// [video, comment, what the reply must contain; null = no reply]
const T = [
  ["imp", "H3", "right|Spot|Correct"], ["imp", "h-3 easy!!", "right|Spot|Correct"], ["imp", "3H", "right|Spot|Correct"], ["imp", "h 3", "right|Spot|Correct"], ["imp", "B4", "B4"], ["imp", "H4", "close|next door"], ["imp", "B4 or H3", "One of those"], ["imp", "B4? C5?", "None"],
  ["imp", "took me a 5 minute look", null], ["imp", "my m8 can't see it", null], ["imp", "Z9", null], ["imp", "great video", null], ["imp", "3 hours later still looking", null],
  ["still", "G6", "right|Spot|Correct"], ["still", "g6 🔥", "right|Spot|Correct"], ["still", "A1", "A1"], ["still", "they are all moving", null],
  ["euro", "Messi, Henry and Dave", "€100"], ["euro", "Messi Ronaldo Zlatan", "€130.*30"], ["euro", "messi ronaldo cone", "€100"], ["euro", "Haaland Kane Totti", "€75.*25"], ["euro", "Messi", null], ["euro", "Zlatan, Kane, the cone lol", "€65"], ["euro", "Messi Henry Kane Dave", null],
  ["euro", "Cristiano Ronaldo, Messi, Kane", null], ["climb", "Salenko", "Salenko"], ["climb", "Oleg Salenko, 5/5", "Salenko"], ["climb", "salanko", "Salenko"], ["climb", "Batistuta?", "Batistuta"], ["climb", "4/5 damn", null], ["climb", "Salenko or Stoichkov", null],
  ["pause", "Messi R9 Henry", "97/100.*treble"], ["pause", "Got cone, Dave and the ref 😭", "12/100.*sacked"], ["pause", "Messi and a keeper", null],
  ["flood", "Kaka", "Kaká"], ["flood", "KAKÁ!!", "Kaká"], ["flood", "Ronaldinho", "Ronaldinho"], ["flood", "Is it Beckham", null], ["flood", "who turned the lights off", null],
  ["worst", "Steaua", "100|SCREAMER"], ["worst", "Nottingham Forest", "Nottingham"], ["worst", "Real Madrid", "10"], ["worst", "Tottenham", "Dave"], ["worst", "Arsenal", "Not yet|waiting"], ["worst", "Dave is me", null],
  ["door", "nunca han ganado la champions", "✅"], ["door", "Los que no tienen Champions", "✅"], ["door", "Sin champions", "✅"], ["door", "Que han ganado la Champions", "revés"], ["door", "champions", "Champions"], ["door", "Balón de oro", "Balón"], ["door", "ganaron el mundial", "Mundial"], ["door", "Jugaron en Italia", "Modrić"], ["door", "Jaja qué bueno", null], ["door", "ni idea", null], ["door", "Dentro de 5 min lo pienso", null],
  ["cunado", "Verdad", "Villa"], ["cunado", "verdad, 1982", "Villa"], ["cunado", "MENTIRA!!", "Villa"], ["cunado", "¿Verdad o mentira?", null], ["cunado", "mi cuñado es igual", null],
  ["gesto", "Roger Milla", "Milla"], ["gesto", "milla!!", "Milla"], ["gesto", "Eto'o", "Eto"], ["gesto", "temazo", null],
  ["trampa", "Iniesta", "Iniesta"], ["trampa", "Henry", "Henry"], ["trampa", "Modric", "Modrić"], ["trampa", "Iniesta o Henry?", null],
  ["pase", "Pjanic", "30"], ["pase", "Marquinhos", "60"], ["pase", "Burdisso y Heinze", "85"], ["pase", "Vermaelen", "85"], ["pase", "ni idea", null],
  ["gol", "Zidane", "Zidane"], ["gol", "Zizou 🔥", "Zidane"], ["gol", "Raúl", "Raúl"], ["gol", "golazo", null],
  ["puertas", "2", "URSS"], ["puertas", "la 2", "URSS"], ["puertas", "URSS", "URSS"], ["puertas", "1", "1964"], ["puertas", "Puerta 3", "1968"], ["puertas", "2 veces lo he visto", null], ["puertas", "1, 2 o 3", null],
  ["w109", "Firmino", "Firmino"], ["w109", "nice one", null]];
let bad = 0; for (const [id, c, want] of T) { const r = ans(id, c), ok = want === null ? r === null : r !== null && new RegExp(want).test(r); if (!ok) bad++; if (!ok || process.argv[2]) console.log(ok ? "ok  " : "FAIL", id, JSON.stringify(c), "->", r) }
console.log(`${T.length - bad}/${T.length} pass`); process.exit(bad ? 1 : 0);
