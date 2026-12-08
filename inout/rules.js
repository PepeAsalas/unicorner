/* In or Out: the rules, shared by the game page and the day builder (scripts/inout_days.js).
   A player row: [name, aliases, nation, positions "GDMF", born, height cm, [[club, league country, from, to], ...]]
   Each rule: id, label in en/es/pt, test(player) -> true (In) / false (Out), and the ways people say it (for typed guesses). */
(function (root) {
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9.]+/g, ' ').trim();
  const clubs = p => p[6].map(c => c[0]), leagues = p => p[6].map(c => c[1]);
  const SOUTH_AM = new Set(['Argentina', 'Brazil', 'Uruguay', 'Colombia', 'Chile', 'Paraguay', 'Peru', 'Ecuador', 'Venezuela', 'Bolivia']);
  const AFRICA = new Set(['Nigeria', 'Ghana', 'Ivory Coast', "Côte d'Ivoire", 'Senegal', 'Cameroon', 'Egypt', 'Morocco', 'Algeria', 'Tunisia', 'Mali', 'Guinea', 'South Africa', 'Gabon', 'Togo', 'DR Congo', 'Democratic Republic of the Congo', 'Burkina Faso', 'Zambia', 'Liberia', 'Cape Verde', 'Angola', 'Kenya', 'Zimbabwe', 'Benin', 'Gambia', 'Equatorial Guinea']);
  const surname = p => { const w = norm(p[0]).split(' '); return w[w.length - 1].replace(/[^a-z]/g, '') };
  const R = [];
  const add = (id, en, es, pt, test, say) => R.push({ id, label: { en, es, pt }, test, say });

  // clubs: [id, display name, how people say it]
  [['barcelona', 'Barcelona', 'barcelona|barca|fc barcelona|blaugrana|cules|barsa'],
   ['real-madrid', 'Real Madrid', 'real madrid|madrid|los blancos|merengues|real'],
   ['milan', 'Milan', 'ac milan|milan|rossoneri'],
   ['inter', 'Inter', 'inter milan|inter|internazionale|nerazzurri'],
   ['juventus', 'Juventus', 'juventus|juve|bianconeri'],
   ['chelsea', 'Chelsea', 'chelsea|blues'],
   ['arsenal', 'Arsenal', 'arsenal|gunners'],
   ['manchester-united', 'Manchester United', 'manchester united|man united|man utd|united|mufc|red devils'],
   ['manchester-city', 'Manchester City', 'manchester city|man city|city|mcfc'],
   ['liverpool', 'Liverpool', 'liverpool|reds|lfc'],
   ['bayern', 'Bayern Munich', 'bayern munich|bayern|bayern munchen|fc bayern'],
   ['psg', 'PSG', 'psg|paris saint germain|paris sg|paris'],
   ['atletico', 'Atlético Madrid', 'atletico madrid|atletico de madrid|atletico|atleti'],
   ['roma', 'Roma', 'roma|as roma'],
   ['ajax', 'Ajax', 'ajax'],
   ['tottenham', 'Tottenham', 'tottenham|spurs|tottenham hotspur'],
   ['dortmund', 'Borussia Dortmund', 'borussia dortmund|dortmund|bvb'],
   ['monaco', 'Monaco', 'monaco|as monaco'],
  ].forEach(([id, name, say]) => {
    add('club-' + id, `Has played for ${name}`, `Ha jugado en el ${name}`, `Já jogou no ${name}`, p => clubs(p).includes(name), say.split('|'))
  });
  // leagues (by the country of the clubs): [country, en, es, pt, league names, country words]
  [['England', 'Has played in England', 'Ha jugado en Inglaterra', 'Já jogou na Inglaterra', 'premier league|premier|epl|english league|english football|prem', 'england|english|inglaterra|ingles'],
   ['Spain', 'Has played in Spain', 'Ha jugado en España', 'Já jogou na Espanha', 'la liga|laliga|liga espanola|spanish league|spanish football', 'spain|spanish|espana|espanol|espanha'],
   ['Italy', 'Has played in Italy', 'Ha jugado en Italia', 'Já jogou na Itália', 'serie a|calcio|italian league|italian football', 'italy|italian|italia|italiano'],
   ['Germany', 'Has played in Germany', 'Ha jugado en Alemania', 'Já jogou na Alemanha', 'bundesliga|german league|german football', 'germany|german|alemania|aleman|alemanha'],
   ['France', 'Has played in France', 'Ha jugado en Francia', 'Já jogou na França', 'ligue 1|ligue un|french league|french football', 'france|french|francia|frances|franca'],
   ['United States', 'Has played in the USA (MLS)', 'Ha jugado en Estados Unidos (MLS)', 'Já jogou nos EUA (MLS)', 'mls|major league soccer', 'usa|america|united states|estados unidos|eeuu|eua|us'],
   ['Saudi Arabia', 'Has played in Saudi Arabia', 'Ha jugado en Arabia Saudí', 'Já jogou na Arábia Saudita', 'saudi league|saudi pro league|spl', 'saudi|saudi arabia|arabia|arabia saudi|arabia saudita'],
   ['Turkey', 'Has played in Turkey', 'Ha jugado en Turquía', 'Já jogou na Turquia', 'super lig|turkish league', 'turkey|turkish|turquia|turco'],
   ['Netherlands', 'Has played in the Netherlands', 'Ha jugado en Países Bajos', 'Já jogou na Holanda', 'eredivisie|dutch league', 'netherlands|holland|dutch|holanda|paises bajos|holandes'],
   ['Portugal', 'Has played in Portugal', 'Ha jugado en Portugal', 'Já jogou em Portugal', 'primeira liga|liga portugal|portuguese league', 'portugal|portuguese|portugues'],
  ].forEach(([c, en, es, pt, lg, cw]) => {
    const r = { id: 'league-' + norm(c).replace(/ /g, '-'), label: { en, es, pt }, test: p => leagues(p).includes(c), say: lg.split('|'), country: cw.split('|') };
    R.push(r)
  });
  // nations: [country, en, es, pt, words]
  [['Spain', 'Is Spanish', 'Es español', 'É espanhol', 'spanish|spain|espanol|espana|espanhol|espanha'],
   ['France', 'Is French', 'Es francés', 'É francês', 'french|france|frances|francia|franca|frances'],
   ['England', 'Is English', 'Es inglés', 'É inglês', 'english|england|ingles|inglaterra|englishman'],
   ['Germany', 'Is German', 'Es alemán', 'É alemão', 'german|germany|aleman|alemania|alemao|alemanha'],
   ['Italy', 'Is Italian', 'Es italiano', 'É italiano', 'italian|italy|italiano|italia'],
   ['Brazil', 'Is Brazilian', 'Es brasileño', 'É brasileiro', 'brazilian|brazil|brasileno|brasil|brasileiro'],
   ['Argentina', 'Is Argentine', 'Es argentino', 'É argentino', 'argentine|argentinian|argentina|argentino'],
   ['Netherlands', 'Is Dutch', 'Es neerlandés', 'É holandês', 'dutch|netherlands|holland|holandes|neerlandes|paises bajos|holanda'],
   ['Portugal', 'Is Portuguese', 'Es portugués', 'É português', 'portuguese|portugal|portugues'],
  ].forEach(([c, en, es, pt, w]) => {
    R.push({ id: 'nation-' + norm(c), label: { en, es, pt }, test: p => p[2] === c, say: w.split('|'), nation: true })
  });
  add('south-america', 'Is from South America', 'Es sudamericano', 'É sul-americano', p => SOUTH_AM.has(p[2]), ['south america', 'south american', 'sudamerica', 'sudamericano', 'suramericano', 'america do sul', 'sul americano', 'conmebol', 'latin america', 'latino', 'south am']);
  add('africa', 'Is from Africa', 'Es africano', 'É africano', p => AFRICA.has(p[2]), ['africa', 'african', 'africano', 'african country']);
  add('pos-g', 'Is a goalkeeper', 'Es portero', 'É goleiro', p => p[3].includes('G'), ['goalkeeper', 'goalie', 'keeper', 'gk', 'portero', 'arquero', 'guardameta', 'goleiro', 'goalkeepers', 'keepers']);
  add('pos-d', 'Is a defender', 'Es defensa', 'É defensor', p => p[3].includes('D'), ['defender', 'defenders', 'defence', 'defense', 'centre back', 'center back', 'centre half', 'full back', 'cb', 'defensa', 'defensor', 'zagueiro', 'lateral', 'central']);
  add('pos-m', 'Is a midfielder', 'Es centrocampista', 'É meio-campista', p => p[3].includes('M'), ['midfielder', 'midfielders', 'midfield', 'centrocampista', 'mediocampista', 'medio', 'volante', 'meio campo', 'meia', 'meio campista', 'cm', 'cdm', 'cam']);
  add('pos-f', 'Is a forward', 'Es delantero', 'É atacante', p => p[3].includes('F'), ['forward', 'forwards', 'striker', 'strikers', 'attacker', 'attackers', 'winger', 'delantero', 'atacante', 'ariete', 'goleador', 'punta', 'avancado', 'centroavante', 'cf', 'st']);
  add('born-90s', 'Was born in the 1990s', 'Nació en los 90', 'Nasceu nos anos 90', p => p[4] >= 1990 && p[4] <= 1999, ['90s', '1990s', 'nineties', 'born in the 90s', 'born in 199', 'anos 90', 'los 90', 'noventa', 'noventas', 'decada de los 90', '199x']);
  add('born-pre80', 'Was born before 1980', 'Nació antes de 1980', 'Nasceu antes de 1980', p => p[4] && p[4] < 1980, ['before 1980', 'born before 1980', 'pre 1980', 'older than', 'old players', 'veteran', 'retired', '70s', '1970s', 'seventies', 'antes de 1980', 'antes del 80', 'anos 70', 'los 70', 'old', 'older']);
  add('born-00s', 'Was born in 2000 or later', 'Nació en el 2000 o después', 'Nasceu em 2000 ou depois', p => p[4] >= 2000, ['2000s', 'born after 2000', 'born in 2000', 'young', 'youngsters', 'gen z', '21st century', 'despues de 2000', 'jovenes', 'jovem', 'joven', 'nacido en 2000']);
  add('tall', 'Is 1.85 m tall or more', 'Mide 1,85 m o más', 'Tem 1,85 m ou mais', p => p[5] >= 185, ['tall', 'taller', 'tallest', 'height', 'over 185', '185', '1.85', '6 foot', '6ft', 'six foot', 'big', 'alto', 'altos', 'altura', 'grande', 'mide mas']);
  add('short', 'Is 1.75 m tall or less', 'Mide 1,75 m o menos', 'Tem 1,75 m ou menos', p => p[5] && p[5] <= 175, ['short', 'shorter', 'small', 'little', 'tiny', 'under 175', '175', '1.75', 'bajo', 'bajito', 'pequeno', 'baixo', 'baixinho', 'chiquito']);
  add('double', 'Has a double letter in their name (like Messi)', 'Tiene una letra doble en el nombre (como Messi)', 'Tem uma letra dupla no nome (como Messi)', p => /([a-z])\1/.test(norm(p[0]).replace(/[^a-z]/g, '')), ['double letter', 'double letters', 'two same letters', 'repeated letter', 'same letter twice', 'letter twice', 'letra doble', 'letras dobles', 'letra repetida', 'letra dupla', 'letras repetidas', 'double']);
  add('one-name', 'Is known by one name (like Neymar)', 'Se le conoce por un solo nombre (como Neymar)', 'É conhecido por um só nome (como Neymar)', p => !norm(p[0]).includes(' '), ['one name', 'single name', 'mononym', 'one word', 'only one name', 'just one name', 'first name only', 'nickname', 'un nombre', 'un solo nombre', 'apodo', 'um nome', 'so um nome', 'apelido']);
  add('short-surname', 'Their surname has 5 letters or fewer', 'Su apellido tiene 5 letras o menos', 'O sobrenome tem 5 letras ou menos', p => norm(p[0]).includes(' ') && surname(p).length <= 5, ['short surname', 'short last name', 'short name', 'five letters', '5 letters', 'surname length', 'apellido corto', 'cinco letras', '5 letras', 'sobrenome curto', 'nombre corto']);
  add('one-club', 'Has only played for one club', 'Solo ha jugado en un club', 'Só jogou em um clube', p => new Set(clubs(p)).size === 1, ['one club', 'one club man', 'only one club', 'single club', 'never changed club', 'loyal', 'same club', 'un solo club', 'un club', 'um clube', 'so um clube', 'fiel']);
  add('many-countries', 'Has played in 4 or more countries', 'Ha jugado en 4 países o más', 'Já jogou em 4 países ou mais', p => new Set(leagues(p)).size >= 4, ['many countries', 'four countries', '4 countries', 'lots of countries', 'different countries', 'several countries', 'journeyman', 'travelled', 'varios paises', 'muchos paises', '4 paises', 'muitos paises', 'varios paises', 'trotamundos']);

  // ── understanding a typed guess: which rule(s) does it mean? ──
  // Spanish and Portuguese plurals ("franceses", "brasileños", "goleiros", "alemães") are matched by their singular too
  const sing = w => w.length < 5 ? w : /(ao|ae|oe)s$/.test(w) ? w.slice(0, -3) + 'ao' : /ois$/.test(w) ? w.slice(0, -3) + 'ol' : /[lnrsz]es$/.test(w) ? w.slice(0, -2) : /[^s]s$/.test(w) ? w.slice(0, -1) : w;
  const has = (t, w) => { const k = ' ' + norm(w) + ' '; return (' ' + t + ' ').includes(k) || (' ' + t.split(' ').map(sing).join(' ') + ' ').includes(k) };
  const LEAGUE_CUE = /\b(league|liga|leagues|played in|plays in|play in|playing in|jugo en|juega en|jugado en|jogou|joga|jogado|club in|clubs in|team in|abroad|en la liga|na liga|futbol|football in)\b/;
  function understand(text) {
    const t = norm(text); if (!t) return [];
    const cue = LEAGUE_CUE.test(t) || LEAGUE_CUE.test(t.split(' ').map(sing).join(' ')), out = new Set();
    for (const r of R) {
      if (r.id.startsWith('league-')) {
        if (r.say.some(w => has(t, w)) || (cue && r.country.some(w => has(t, w)))) out.add(r.id);
      } else if (r.nation) {
        if (!cue && r.say.some(w => has(t, w))) out.add(r.id);
      } else if (r.say.some(w => has(t, w))) out.add(r.id);
    }
    // "Real Madrid" also contains "madrid"/"real", "Inter Milan" contains "milan", "Atletico Madrid" contains "madrid", "Man United" contains "united"
    if (out.has('club-atletico')) out.delete('club-real-madrid');
    if (out.has('club-inter')) out.delete('club-milan');
    if (out.has('club-manchester-city')) out.delete('club-manchester-united');
    if (out.has('league-united-states') && !/\b(usa|mls|united states|estados unidos|eeuu|eua|major league)\b/.test(t)) out.delete('league-united-states');
    if (out.has('short') && out.has('short-surname')) out.delete('short');
    if (out.has('pos-d') && /\bcentral (mid|midfield)/.test(t)) out.delete('pos-d');
    // a nation word inside a league guess ("played in Spain") was already handled; a continent beats its countries
    return [...out];
  }
  const api = { RULES: R, byId: Object.fromEntries(R.map(r => [r.id, r])), understand, norm };
  if (typeof module !== 'undefined') module.exports = api; else root.InOut = api;
})(this);
