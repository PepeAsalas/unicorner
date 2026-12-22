// node scripts/test_game_bot.mjs : the comment bot's answers for the game videos, on comments like the ones people write
import fs from "fs";
const src = fs.readFileSync(new URL("../supabase/functions/birthday-replies/index.ts", import.meta.url), "utf8");
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const code = src.match(/const norm = .*\n/)[0].replace("(s: string)", "(s)") + cut("// SCORE_START", "// SCORE_END") + cut("// GAME_START", "// GAME_END") + "\nreturn{gameReply,scoreReply,words}";
const { gameReply, scoreReply, words } = new Function(code)();
const read = (f) => JSON.parse(fs.readFileSync(new URL("../bot/" + f, import.meta.url))), reels = { ...read("reel-answers.json"), ...read("game-answers.json") }, by = {}; for (const k in reels) by[reels[k].q] ??= reels[k];
// the ball videos get their names from the owner: two made-up ones keep the counting replies tested
by["balls-en"] ??= { game: { game: "count", right: [["Ronaldinho", ["Dinho", "Ronaldinho Gaucho"]]], wrong: [["Neymar", ["Ney"]], ["Ronaldo", ["R9"]], ["Rivaldo", []], ["Kaká", ["Kaka"]], ["Lionel Messi", ["Messi"]]] }, answers: [] };
by["balls-es"] ??= { lang: "es", game: { game: "count", right: [["Valderrama", ["El Pibe", "Pibe"]]], wrong: [["René Higuita", ["Higuita"]]] }, answers: [] };
const K = { last: new Set(), owners: {} }, bd = JSON.parse(fs.readFileSync(new URL("../bot/birthdays.json", import.meta.url)));
for (const d in bd) for (const p of bd[d]) { const f = words(p[0]).trim(), w = f.split(" "); K.last.add(w[w.length - 1]); for (const x of w) if (x.length >= 4) (K.owners[x] ||= []).push(f) }
const ans = (id, c) => { const q = by[id]; return (q.game ? gameReply(c, q.game, "1789", K, q.lang || "en") : null) || (q.answers?.length ? scoreReply(c, q.answers, "1789", K, q.lang || "en") : null) };
// [video, comment, what the reply must contain; null = no reply]
const T = [
  ["imp", "I5", "right|Spot|Correct"], ["imp", "i-5 easy!!", "right|Spot|Correct"], ["imp", "5I", "right|Spot|Correct"], ["imp", "i 5", "right|Spot|Correct"], ["imp", "B4", "B4"], ["imp", "J5", "close|next door"], ["imp", "B4 or I5", "One of"], ["imp", "took me a 5 minute look", null], ["imp", "my m8 can't see it", null], ["imp", "Z9", null], ["imp", "3 hours later still looking", null], ["imp", "Give me 5", null],
  ["still", "G6", "right|Spot|Correct"], ["still", "g6 🔥", "right|Spot|Correct"], ["still", "A1", "A1"], ["still", "they are all moving", null],
  ["gol", "C4", "Correcto|exacto|Eso es"], ["gol", "c4 facilísimo", "Correcto|exacto|Eso es"], ["gol", "C5", "cerca|al lado"], ["gol", "H8", "H8"], ["gol", "a 5 minutos de rendirme", null],
  ["pause", "Messi R9 Henry", "97/100.*treble"], ["pause", "Got cone, Dave and the ref 😭", "12/100.*sacked"], ["pause", "Messi and a keeper", null],
  ["balls-en", "Ronaldinho", "Ronaldinho"], ["balls-en", "64", "64"], ["balls-en", "Got it at 16", "16.*(liar|work)|16"], ["balls-en", "1,024 😅", "1,024"], ["balls-en", "16384", "16,384"], ["balls-en", "Ronaldinho at 128 balls", "✅.*128"], ["balls-en", "Dinho 256", "✅.*256"], ["balls-en", "Neymar", "Neymar"], ["balls-en", "Kaka?", "Kaká"], ["balls-en", "4 real this is great", null], ["balls-en", "100", null], ["balls-en", "Ronaldinho or Neymar", null], ["balls-en", "so satisfying", null], ["balls-en", "32 or 64 not sure", null],
  ["balls-es", "Valderrama", "Valderrama"], ["balls-es", "El Pibe!!", "Valderrama"], ["balls-es", "con 32", "32"], ["balls-es", "2.048 jajaja", "2\\.048"], ["balls-es", "Higuita", "Higuita"], ["balls-es", "qué pelo", null], ["balls-es", "vuelvo en 16 min", null],
  ["both-en", "Van Bommel", "100"], ["both-en", "Xavi", "10"], ["both-en", "Di Maria", "30"], ["both-en", "Thuram", "85"], ["both-en", "Maxwell and Chygrynskiy", "100"], ["both-en", "Cristiano Ronaldo", null], ["both-en", "Boateng", "85"], ["both-en", "Ronaldinho", "10"], ["both-en", "Maxi Lopez", "100"], ["both-en", "Dani Alves", null], ["both-en", "good question", null],
  ["both-es", "Rakitic", "100"], ["both-es", "Busquets", "10"], ["both-es", "Higuaín", "60"], ["both-es", "Heinze", "100"], ["both-es", "Neymar y Saviola", "Saviola"], ["both-es", "ni idea", null],
  ["race", "Brazil 😭", "Brazil"], ["race", "Croatia", "won|champions"], ["race", "MOROCCO!!", "2nd"], ["race", "USA USA USA", "5th"], ["race", "Holland", "Netherlands.*8th|8th.*Netherlands"], ["race", "Spain or France", null], ["race", "do another one", null],
  ["ring", "Betis", "final|campeón"], ["ring", "Barça", "20\\.º"], ["ring", "el Madrid 😡", "19\\.º"], ["ring", "Atleti", "3\\.º"], ["ring", "Alavés", "17\\.º"], ["ring", "Betis o Sevilla", null], ["ring", "otra vez!", null], ["ring", "Depor", "18\\.º"],
  ["balls-en1", "Guler", "Güler"], ["balls-en2", "mbappe", "Mbappé"], ["balls-en3", "Anthony", "Antony"], ["balls-en7", "messi 😂", "Messi"], ["balls-en8", "CR7", "Cristiano|Ronaldo"], ["balls-en8", "Messi", "Messi"], ["balls-es9", "Ronaldo", "Cristiano|Ronaldo"], ["balls-es10", "Neymar", "Neymar"], ["balls-es4", "con 256", "256"], ["balls-en5", "so good", null],
  ["regla", "nunca han ganado la champions", "✅"], ["regla", "Sin champions", "✅"], ["regla", "Que han ganado la Champions", "revés"], ["regla", "champions", "Champions"], ["regla", "Balón de Oro", "Balón"], ["regla", "temazo", null],
  ["carrera", "Getafe, un jamón, lesión calentando", "calentando|himno"], ["carrera", "me ha salido el pichichi", "Pichichi"], ["carrera", "Suplente 6 años jajaja", "chándal"], ["carrera", "buenísimo", null], ["carrera", "Balón de Oro", "Balón"],
  ["w109", "Firmino", "Firmino"], ["w109", "nice one", null]];
let bad = 0; for (const [id, c, want] of T) { const r = ans(id, c), ok = want === null ? r === null : r !== null && new RegExp(want).test(r); if (!ok) bad++; if (!ok || process.argv[2]) console.log(ok ? "ok  " : "FAIL", id, JSON.stringify(c), "->", r) }
console.log(`${T.length - bad}/${T.length} pass`); process.exit(bad ? 1 : 0);
