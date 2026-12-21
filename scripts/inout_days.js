#!/usr/bin/env node
// In or Out: build the daily rule files inout/days/YYYY-MM-DD.json for the next N days (existing days are never changed).
// Each day: the rule, and three free players to start (two In, one Out), all well known.
// Only concrete rules (a club, a league, a nationality, a trophy) fitting 6%-45% of the players (trophies from 2.5%).
// The rule that has waited longest goes next (about a month between turns), never yesterday's kind of rule (club,
// league, nation, won), and kinds already used that week are avoided.
// usage: node scripts/inout_days.js [days=14] [start=today, Amsterdam]
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'inout', 'days');
const I = require(path.join(ROOT, 'inout', 'rules.js')), P = require(path.join(ROOT, 'inout', 'players.json'));
const N = +(process.argv[2] || 14);
const today = process.argv[3] || new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' });
const kind = id => id.startsWith('won-') ? 'won' : ['south-america', 'africa'].includes(id) ? 'nation' : id.split('-')[0];   // club, league, nation, won
// best known as coaches (some barely played): never a free clue
const COACH = new Set(['José Mourinho', 'Arsène Wenger', 'Rafael Benítez', 'Louis van Gaal', 'André Villas-Boas', 'Maurizio Sarri', 'Jürgen Klopp', 'Erik ten Hag', 'Joachim Löw', 'Sven-Göran Eriksson', 'Fabio Capello', 'Marcelo Bielsa']);
const share = r => P.filter(r.test).length / P.length;
// only concrete rules go in the daily rotation: who a player played for, where, his nationality, what he won
// (position, height, age and name-letter rules stay in rules.js for typed guesses but are never a day's rule)
const CONCRETE = r => /^(club|league|nation|won)-/.test(r.id) || ['south-america', 'africa'].includes(r.id);
// nationality rules are too easy (the first compatriot you try settles it): only clubs, leagues and trophies are a night's rule
const NEVER = r => r.id.startsWith('nation-') || ['south-america', 'africa'].includes(r.id);
const POOL = I.RULES.filter(r => { const s = share(r); return CONCRETE(r) && !NEVER(r) && s <= 0.45 && s >= (r.id.startsWith('won-') ? 0.025 : 0.06) });
// a small seeded random, so a day is the same however often it is rebuilt
const rng = seed => { let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); return () => (s = (s * 1103515245 + 12345) >>> 0) / 2 ** 32 };
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) };
fs.mkdirSync(DIR, { recursive: true });
const past = d => { try { return JSON.parse(fs.readFileSync(path.join(DIR, d + '.json'), 'utf8')).rule } catch { return null } };
let made = 0;
for (let i = 0; i < N; i++) {
  const day = addDays(today, i), f = path.join(DIR, day + '.json');
  if (fs.existsSync(f)) continue;
  const recent = [...Array(60)].map((_, k) => past(addDays(day, -(k + 1)))).filter(Boolean);
  const ahead = [...Array(40)].map((_, k) => past(addDays(day, k + 1)));   // days already built after this one (filling in a gap)
  const kinds = recent.slice(0, 7).map(kind), next = ahead[0] && kind(ahead[0]);
  const rnd = rng(day);
  // the pool is small (about 30 rules), so no rule can wait 60 days: the one that has waited longest wins, never
  // yesterday's kind, and a kind already seen this week counts against it (a little randomness breaks ties)
  const since = id => { const k = recent.indexOf(id), f = ahead.indexOf(id); return Math.min(k < 0 ? 40 : k + 1, f < 0 ? 40 : f + 1, 40) };
  const score = r => since(r.id) + rnd() * 4 - (kind(r.id) === kinds[0] || kind(r.id) === next ? 100 : 0) - 7 * kinds.slice(0, 6).filter(k => k === kind(r.id)).length;
  const rule = POOL.map(r => [score(r), r]).sort((a, b) => b[0] - a[0])[0][1];
  // the free players: famous (the list is ordered by fame), one In and one Out
  const famous = P.slice(0, 150).filter(p => !COACH.has(p[0])), ins = famous.filter(rule.test), outs = famous.filter(p => !rule.test(p));
  // two In and one Out, chosen so the clue isn't the answer: as many other rules as possible must still fit all three
  // (two English players who both played in England and for neither of the same clubs leave nation and league open)
  const rivals = POOL.concat(I.RULES.filter(r => CONCRETE(r) && !POOL.includes(r))).filter(r => r.id !== rule.id);
  const seen = new Set([...Array(20)].flatMap((_, k) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, addDays(day, k < 10 ? -(k + 1) : k - 9) + '.json'), 'utf8')).free || [] } catch { return [] } }));   // fresh faces: nobody free twice in ten days
  const I2 = ins.filter(p => !seen.has(p[0])).slice(0, 30), O2 = outs.filter(p => !seen.has(p[0])).slice(0, 30);
  let best = null, bs = -1;
  for (let x = 0; x < I2.length; x++) for (let y = x + 1; y < I2.length; y++) for (let z = 0; z < O2.length; z++) {
    const a = I2[x], b = I2[y], c = O2[z];
    const open = rivals.filter(r => r.test(a) && r.test(b) && !r.test(c)).length;
    const sc = Math.min(open, 4) * 10 - (x + y + z) * .15 + rnd() * 3;   // up to four rules left open, then the most famous
    if (sc > bs) { bs = sc; best = [a, b, c] }
  }
  const free = (best || []).map(p => p[0]);
  fs.writeFileSync(f, JSON.stringify({ date: day, rule: rule.id, free }) + '\n');
  const left = rivals.filter(r => best && r.test(best[0]) && r.test(best[1]) && !r.test(best[2])).map(r => r.id);
  console.log(day, rule.id.padEnd(22), (share(rule) * 100).toFixed(0) + '%', free.join(' / '), '| still open:', left.join(' '));
  made++;
}
console.log(made, 'new day(s)');
