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
  // hard days: rules about the letters in a name (accents ignored: Özil has an O, Suárez ends in Z)
  const words = p => norm(p[0]).replace(/[^a-z ]/g, '').split(' ').filter(Boolean), letters = p => words(p).join('');
  const first = p => words(p)[0] || '', last = p => { const w = words(p); return w[w.length - 1] || '' };
  const hard = (id, en, es, pt, test, say) => { add(id, en, es, pt, test, say); R[R.length - 1].hard = true };
  hard('double', 'Has a double letter in their name (like Messi)', 'Tiene una letra doble en el nombre (como Messi)', 'Tem uma letra dupla no nome (como Messi)', p => /([a-z])\1/.test(norm(p[0]).replace(/[^a-z]/g, '')), ['double letter', 'double letters', 'two same letters', 'repeated letter', 'same letter twice', 'letter twice', 'letra doble', 'letras dobles', 'letra repetida', 'letra dupla', 'letras repetidas', 'double']);
  hard('one-name', 'Is known by one name (like Neymar)', 'Se le conoce por un solo nombre (como Neymar)', 'É conhecido por um só nome (como Neymar)', p => !norm(p[0]).includes(' '), ['one name', 'single name', 'mononym', 'one word', 'only one name', 'just one name', 'first name only', 'nickname', 'un nombre', 'un solo nombre', 'apodo', 'um nome', 'so um nome', 'apelido']);
  hard('short-surname', 'Their surname has 5 letters or fewer', 'Su apellido tiene 5 letras o menos', 'O sobrenome tem 5 letras ou menos', p => norm(p[0]).includes(' ') && surname(p).length <= 5, ['short surname', 'short last name', 'short name', 'five letters', '5 letters', 'surname length', 'apellido corto', 'cinco letras', '5 letras', 'sobrenome curto', 'nombre corto']);
  hard('no-e', 'Has no letter E in their name', 'No tiene ninguna E en el nombre', 'Não tem nenhuma letra E no nome', p => !letters(p).includes('e'), ['no e', 'no letter e', 'without e', 'without an e', 'no es', 'doesnt have an e', 'does not have an e', 'sin e', 'sin la e', 'ninguna e', 'sem e', 'sem a letra e', 'nenhuma e']);
  hard('has-z', 'Has a Z in their name', 'Tiene una Z en el nombre', 'Tem um Z no nome', p => letters(p).includes('z'), ['letter z', 'a z', 'has z', 'z in', 'contains z', 'with z', 'con z', 'una z', 'la z', 'com z', 'um z', 'tem z']);
  hard('has-k', 'Has a K in their name', 'Tiene una K en el nombre', 'Tem um K no nome', p => letters(p).includes('k'), ['letter k', 'a k', 'has k', 'k in', 'contains k', 'with k', 'con k', 'una k', 'la k', 'com k', 'um k', 'tem k']);
  hard('has-y', 'Has a Y in their name', 'Tiene una Y en el nombre', 'Tem um Y no nome', p => letters(p).includes('y'), ['letter y', 'a y', 'has y', 'y in', 'contains y', 'with y', 'con y', 'una y', 'la y', 'com y', 'um y', 'tem y']);
  hard('has-j', 'Has a J in their name', 'Tiene una J en el nombre', 'Tem um J no nome', p => letters(p).includes('j'), ['letter j', 'a j', 'has j', 'j in', 'contains j', 'with j', 'con j', 'una j', 'la j', 'com j', 'um j', 'tem j']);
  hard('surname-vowel', 'Their surname starts with a vowel', 'Su apellido empieza por vocal', 'O sobrenome começa com vogal', p => words(p).length > 1 && /^[aeiou]/.test(last(p)), ['starts with a vowel', 'start with a vowel', 'begins with a vowel', 'surname vowel', 'empieza por vocal', 'empieza con vocal', 'comeca com vogal', 'comeca por vogal']);
  hard('surname-ends-o', 'Their surname ends in O', 'Su apellido termina en O', 'O sobrenome termina em O', p => /o$/.test(last(p)), ['ends in o', 'ends with o', 'ending in o', 'ends in an o', 'termina en o', 'acaba en o', 'termina em o', 'acaba em o']);
  hard('first-ends-o', 'Their first name ends in O', 'Su nombre de pila termina en O', 'O primeiro nome termina em O', p => words(p).length > 1 && /o$/.test(first(p)), ['first name ends in o', 'first name ends with o', 'nombre termina en o', 'nombre de pila termina en o', 'primeiro nome termina em o']);
  hard('surname-a-f', 'Their surname starts with A to F', 'Su apellido empieza por una letra de la A a la F', 'O sobrenome começa com uma letra de A a F', p => /^[a-f]/.test(last(p)), ['a to f', 'a f', 'between a and f', 'first letters of the alphabet', 'de la a a la f', 'entre a y f', 'de a a f', 'entre a e f']);
  hard('long-name', 'Their full name has 14 letters or more', 'Su nombre completo tiene 14 letras o más', 'O nome completo tem 14 letras ou mais', p => letters(p).length >= 14, ['long name', 'long names', 'lots of letters', 'many letters', '14 letters', 'fourteen letters', 'nombre largo', 'muchas letras', '14 letras', 'nome longo', 'muitas letras']);
  hard('short-full', 'Their full name has 9 letters or fewer', 'Su nombre completo tiene 9 letras o menos', 'O nome completo tem 9 letras ou menos', p => letters(p).length <= 9, ['short full name', 'few letters', '9 letters', 'nine letters', 'nombre completo corto', 'pocas letras', '9 letras', 'nome completo curto', 'poucas letras']);
  hard('three-words', 'Their name has three words or more (like Robin van Persie)', 'Su nombre tiene tres palabras o más (como Robin van Persie)', 'O nome tem três palavras ou mais (como Robin van Persie)', p => words(p).length >= 3, ['three words', '3 words', 'three names', '3 names', 'tres palabras', '3 palabras', 'tres nombres', 'tres palavras', '3 palavras']);
  hard('same-length', 'Their first name and surname have the same number of letters', 'Su nombre y su apellido tienen las mismas letras', 'O nome e o sobrenome têm o mesmo número de letras', p => words(p).length > 1 && first(p).length === last(p).length, ['same length', 'same number of letters', 'same amount of letters', 'equal length', 'mismas letras', 'mismo numero de letras', 'mesmo numero de letras', 'mesmo tamanho']);
  add('one-club', 'Has only played for one club', 'Solo ha jugado en un club', 'Só jogou em um clube', p => new Set(clubs(p)).size === 1, ['one club', 'one club man', 'only one club', 'single club', 'never changed club', 'loyal', 'same club', 'un solo club', 'un club', 'um clube', 'so um clube', 'fiel']);
  // trophies (inout/honours.json, from Wikipedia's lists of winners and Wikidata): the 8th field of a player row
  const won = (p, k) => (p[7] || []).includes(k);
  add('won-wc', 'Has won the World Cup', 'Ha ganado el Mundial', 'Já ganhou a Copa do Mundo', p => won(p, 'wc'), ['won the world cup', 'world cup winner', 'world cup winners', 'world champion', 'world champions', 'won a world cup', 'campeon del mundo', 'campeones del mundo', 'ganado el mundial', 'gano el mundial', 'ganador del mundial', 'campeao do mundo', 'campeoes do mundo', 'ganhou a copa', 'ganhou a copa do mundo']);
  add('won-euro', 'Has won the Euros', 'Ha ganado la Eurocopa', 'Já ganhou a Eurocopa', p => won(p, 'euro'), ['won the euros', 'won the euro', 'euro winner', 'euros winner', 'european champion', 'european champions', 'won the european championship', 'campeon de europa', 'ganado la eurocopa', 'gano la eurocopa', 'campeao europeu', 'ganhou a eurocopa']);
  add('won-ucl', 'Has won the Champions League', 'Ha ganado la Champions', 'Já ganhou a Champions', p => won(p, 'ucl'), ['champions league', 'won the champions league', 'champions league winner', 'champions league winners', 'european cup', 'won the european cup', 'ucl', 'won the ucl', 'liga de campeones', 'la champions', 'ganado la champions', 'gano la champions', 'copa de europa', 'ganhou a champions', 'liga dos campeoes']);
  add('won-bdo', "Has won the Ballon d'Or", 'Ha ganado el Balón de Oro', 'Já ganhou a Bola de Ouro', p => won(p, 'bdo'), ['ballon dor', 'ballon d or', 'won the ballon dor', 'ballon d or winner', 'balon de oro', 'bola de ouro', 'golden ball']);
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
    if (out.has('first-ends-o')) out.delete('surname-ends-o');
    if (out.has('short-full')) { out.delete('short'); out.delete('short-surname') }
    if (out.has('long-name') || out.has('short-surname') || out.has('short-full')) out.delete('one-name');
    if (out.has('pos-d') && /\bcentral (mid|midfield)/.test(t)) out.delete('pos-d');
    // a nation word inside a league guess ("played in Spain") was already handled; a continent beats its countries
    return [...out];
  }
  const api = { RULES: R, byId: Object.fromEntries(R.map(r => [r.id, r])), understand, norm };
  if (typeof module !== 'undefined') module.exports = api; else root.InOut = api;
})(this);
