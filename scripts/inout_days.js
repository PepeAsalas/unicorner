#!/usr/bin/env node
// In or Out: build the daily rule files inout/days/YYYY-MM-DD.json for the next N days (existing days are never changed).
// Each day: the rule, and three free players to start (two In, one Out), all well known.
// A rule is only used when 8%-45% of the players fit it, and the same kind of rule (club, league, nation, position,
// age, height, name, career) is not used twice within 7 days, nor the same rule within 60 days.
// Fridays are hard days: a rule about the letters in names (the rules marked hard in rules.js); never on other days.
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
const POOL = I.RULES.filter(r => { const s = share(r); return CONCRETE(r) && s <= 0.45 && s >= (r.id.startsWith('won-') ? 0.025 : 0.06) });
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
  const kinds = recent.slice(0, 7).map(kind), used = new Set(recent);
  const week = new Set([kinds[0], ...kinds.filter((k, j) => kinds.indexOf(k) !== j)]);   // not yesterday's kind, nor one already used twice this week
  const rnd = rng(day);
  const pool = POOL;
  let cands = pool.filter(r => !used.has(r.id) && !week.has(kind(r.id)));
  if (!cands.length) cands = pool.filter(r => !used.has(r.id));
  if (!cands.length) cands = pool;
  const rule = cands[Math.floor(rnd() * cands.length)];
  // the free players: famous (the list is ordered by fame), one In and one Out
  const famous = P.slice(0, 150).filter(p => !COACH.has(p[0])), ins = famous.filter(rule.test), outs = famous.filter(p => !rule.test(p));
  const pick = a => a[Math.floor(rnd() * Math.min(a.length, 25))];
  const a = pick(ins), b = pick(ins.filter(p => p !== a)), c = pick(outs);   // two In and one Out to start
  const free = [a, b, c].filter(Boolean).map(p => p[0]);
  fs.writeFileSync(f, JSON.stringify({ date: day, rule: rule.id, free }) + '\n');
  console.log(day, rule.id.padEnd(22), (share(rule) * 100).toFixed(0) + '%', free.join(' / '));
  made++;
}
console.log(made, 'new day(s)');
