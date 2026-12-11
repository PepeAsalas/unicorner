"""Writes the "How to play / Tips / FAQ" guide at the bottom of each game page (rosco, millon, stablehand).
Replaces the <section class="about"> block. Spanish/Portuguese go in data-es / data-pt (the pages swap them in).
Run: python3 scripts/build_guides.py && python3 scripts/build_es.py"""
import html, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent

CSS = '''<style>
.guide{max-width:640px;margin:8px auto 0;width:100%;box-sizing:border-box;padding:0;color:rgba(251,246,232,.85);font:16px/1.5 Barlow,system-ui,sans-serif;text-align:left}
.guide .g-fold{margin-top:36px}.guide .g-fold>summary{list-style:none;cursor:pointer;text-align:center;font:600 14px/1.3 Barlow,system-ui,sans-serif;color:rgba(251,246,232,.55);padding:12px 8px;text-decoration:underline;text-underline-offset:3px}
.guide .g-fold>summary::-webkit-details-marker{display:none}.guide .g-fold>summary:hover{color:#f2c230}.guide .g-fold[open]>summary{color:#f2c230;text-decoration:none}
.guide .g-body{padding:20px 16px;background:#1d1a2b;border:3px solid #000;box-shadow:4px 4px 0 rgba(0,0,0,.5)}
.guide h2{font:400 30px/1 "Jersey 10",monospace;color:#f2c230;margin:0 0 6px;text-shadow:2px 2px 0 #000}
.guide .lede{margin:0 0 16px}
.guide h3{font:400 22px/1 "Jersey 10",monospace;color:#e9dfc2;margin:22px 0 8px}
.guide ol{margin:0;padding:0;list-style:none;counter-reset:s;display:grid;gap:8px}
.guide ol li{counter-increment:s;display:grid;grid-template-columns:30px 1fr;gap:10px;align-items:start}
.guide ol li::before{content:counter(s);font:400 20px/28px "Jersey 10",monospace;text-align:center;background:#f2c230;color:#1d1a2b;border:2px solid #000;box-shadow:2px 2px 0 #000}
.guide ul{margin:0;padding-left:18px}.guide ul li{margin:0 0 6px}
.guide ol li>span{display:block!important}.guide b,.guide a{display:inline!important;font:inherit;font-weight:700}
.guide b{color:#fbf6e8}.guide a{color:#f2c230}
.g-body details{background:#fbf6e8;color:#1d1a2b;border:3px solid #000;box-shadow:3px 3px 0 rgba(0,0,0,.45);margin:0 0 8px}
.g-body summary{cursor:pointer;padding:10px 12px;font:700 15px/1.3 Barlow,system-ui,sans-serif;list-style:none;display:flex;justify-content:space-between;gap:10px}
.g-body summary::-webkit-details-marker{display:none}.g-body summary::after{content:"+";font:400 22px/1 "Jersey 10",monospace}
.g-body details[open] summary::after{content:"–"}
.g-body details p{margin:0;padding:0 12px 12px;color:#3d3750}.g-body details b{color:#1d1a2b}.g-body details a{color:#7a4f00}
.guide .more{margin:16px 0 0}
</style>'''

def t(tag, en, es, pt, cls=''):
    c = f' class="{cls}"' if cls else ''
    return f'<{tag}{c} data-es="{html.escape(es, quote=True)}" data-pt="{html.escape(pt, quote=True)}">{en}</{tag}>'

def section(g, gid):
    # folded away like a footer: the game stays the focus, and the text is still on the page for search engines
    # the other Horacio games as picture tiles (moregames.js), then the guide folded away
    o = ['<section class="about guide">', CSS, f'<div class="uc-more" data-g="{gid}"></div><script src="/moregames.js" defer></script>', '<details class="g-fold">', t('summary', 'How to play, tips and FAQ', 'Cómo se juega, consejos y preguntas', 'Como jogar, dicas e perguntas'),
         '<div class="g-body">', t('h2', *g['title']), t('p', *g['lede'], cls='lede'),
         t('h3', 'How to play', 'Cómo se juega', 'Como jogar'), '<ol>']
    o += ['<li>' + t('span', *s) + '</li>' for s in g['steps']] + ['</ol>', t('h3', 'Tips', 'Consejos', 'Dicas'), '<ul>']
    o += [t('li', *s) for s in g['tips']] + ['</ul>', t('h3', 'FAQ', 'Preguntas frecuentes', 'Perguntas frequentes')]
    for q, a in g['faq']:
        o.append(f'<details>{t("summary", *q)}{t("p", *a)}</details>')
    o += [t('p', *g['more'], cls='more'), '</div></details>', '</section>']
    return '\n'.join(o)

R = dict(
 title=('How to play the Rosco', 'Cómo jugar al Rosco', 'Como jogar o Rosco'),
 lede=('The Rosco is a daily football A-to-Z, hosted by Horacio Herradura. One clue for every letter, about players, clubs, managers and countries. Five minutes on the clock, and it never stops.',
       'El Rosco es un abecedario diario de fútbol, presentado por Horacio Herradura. Una pista por cada letra, sobre jugadores, clubes, entrenadores y selecciones. Cinco minutos de reloj, y no se para.',
       'O Rosco é um abecedário diário de futebol, apresentado por Horacio Herradura. Uma pista para cada letra, sobre jogadores, clubes, técnicos e seleções. Cinco minutos no relógio, e ele não para.'),
 steps=[
  ('Read the clue. The answer <b>starts with</b> the letter in the ring, unless the clue says <b>"contains"</b>: then the letter just has to be somewhere in the name.',
   'Lee la pista. La respuesta <b>empieza por</b> la letra del rosco, salvo que la pista diga <b>«contiene»</b>: entonces basta con que la letra esté en el nombre.',
   'Leia a pista. A resposta <b>começa com</b> a letra do rosco, a menos que a pista diga <b>"contém"</b>: aí basta a letra estar no nome.'),
  ('Type your answer. Surnames are enough, and first names count too: <b>Lionel Messi</b> works for L and for M.',
   'Escribe tu respuesta. Basta con el apellido, y el nombre también cuenta: <b>Lionel Messi</b> vale para la L y para la M.',
   'Digite sua resposta. O sobrenome basta, e o primeiro nome também conta: <b>Lionel Messi</b> vale para o L e para o M.'),
  ("Don't know it? <b>Pass</b>. The letter comes back on the next lap, after you've been round the rest.",
   '¿No la sabes? <b>Pasa</b>. La letra vuelve en la siguiente vuelta, cuando hayas pasado por las demás.',
   'Não sabe? <b>Passe</b>. A letra volta na próxima volta, depois de você passar pelas outras.'),
  ('Stuck for good? A <b>hint</b> shows part of the answer, but it costs 15 seconds.',
   '¿Atascado del todo? Una <b>pista</b> enseña parte de la respuesta, pero cuesta 15 segundos.',
   'Travou de vez? Uma <b>dica</b> mostra parte da resposta, mas custa 15 segundos.'),
  ("Finish the ring or run out of time. Your score goes on <b>today's ranking</b>, and a new Rosco arrives at midnight.",
   'Completa el rosco o agota el tiempo. Tu puntuación entra en el <b>ranking de hoy</b>, y a medianoche llega un Rosco nuevo.',
   'Complete o rosco ou deixe o tempo acabar. Sua pontuação entra no <b>ranking de hoje</b>, e à meia-noite chega um Rosco novo.')],
 tips=[
  ('<b>Go fast on the first lap.</b> Answer what you know straight away and pass the rest: your brain keeps working on them in the background.',
   '<b>Ve rápido en la primera vuelta.</b> Contesta lo que sepas y pasa el resto: tu cabeza sigue pensando en ellas mientras tanto.',
   '<b>Vá rápido na primeira volta.</b> Responda o que souber e passe o resto: sua cabeça continua pensando nelas enquanto isso.'),
  ('<b>Short is fine.</b> The start of a long surname is enough when only one name fits ("Lewa" for Lewandowski).',
   '<b>Lo corto vale.</b> El principio de un apellido largo basta si solo encaja un nombre («Lewa» para Lewandowski).',
   '<b>Curto vale.</b> O começo de um sobrenome longo basta se só um nome encaixar ("Lewa" para Lewandowski).'),
  ("<b>Accents don't matter.</b> Muller or Müller, Atletico or Atlético: both work.",
   '<b>Las tildes no importan.</b> Muller o Müller, Atletico o Atlético: valen las dos.',
   '<b>Acentos não importam.</b> Muller ou Müller, Atletico ou Atlético: os dois valem.'),
  ('<b>Save hints for the end.</b> 15 seconds early on is worth more than a letter you would probably get anyway.',
   '<b>Guarda las pistas para el final.</b> 15 segundos al principio valen más que una letra que seguramente sacarías igual.',
   '<b>Guarde as dicas para o fim.</b> 15 segundos no começo valem mais que uma letra que você provavelmente acertaria.')],
 faq=[
  (('Is the Rosco free?', '¿El Rosco es gratis?', 'O Rosco é grátis?'),
   ('Yes. A new Rosco every day, free, with no sign-up. Sign in only if you want your name on the ranking.',
    'Sí. Un Rosco nuevo cada día, gratis y sin registro. Inicia sesión solo si quieres tu nombre en el ranking.',
    'Sim. Um Rosco novo todo dia, grátis e sem cadastro. Entre só se quiser seu nome no ranking.')),
  (('When does a new Rosco come out?', '¿Cuándo sale un Rosco nuevo?', 'Quando sai um Rosco novo?'),
   ('Every day at midnight, Amsterdam time. Everyone plays the same letters and clues.',
    'Cada día a medianoche, hora de Ámsterdam. Todos juegan las mismas letras y pistas.',
    'Todo dia à meia-noite, horário de Amsterdã. Todo mundo joga as mesmas letras e pistas.')),
  (('My answer was right but it said no.', 'Mi respuesta era correcta y me la dio mal.', 'Minha resposta estava certa e deu errado.'),
   ('Send it with the feedback box on the results screen. Every report is read, and missing answers are usually added within a day.',
    'Envíala con el recuadro de comentarios de la pantalla final. Leemos todos los avisos y las respuestas que faltan se suelen añadir en un día.',
    'Envie pela caixa de comentários da tela final. Lemos todos os avisos, e as respostas que faltam costumam entrar em um dia.')),
  (('Why are some letters missing?', '¿Por qué faltan algunas letras?', 'Por que faltam algumas letras?'),
   ("Hard letters are skipped on days when there's no good football clue for them.",
    'Las letras difíciles se saltan los días en que no hay una buena pista de fútbol para ellas.',
    'Letras difíceis ficam de fora nos dias em que não há uma boa pista de futebol para elas.')),
  (('Can I play old Roscos?', '¿Puedo jugar Roscos antiguos?', 'Posso jogar Roscos antigos?'),
   ('Yes, every past Rosco is in the Archive. Your first one is free.', 'Sí, todos los Roscos anteriores están en el Archivo. El primero es gratis.', 'Sim, todos os Roscos anteriores estão no Arquivo. O primeiro é grátis.'))],
 more=('More daily football games: <a href="/">the Daily 5</a>, <a href="/millon.html">Millions</a> and <a href="/stablehand.html">Stable Hand</a>.',
       'Más juegos diarios de fútbol: <a href="/es/">el Diario 5</a>, <a href="/es/millon.html">Millones</a> y <a href="/es/stablehand.html">Mano de Cuadra</a>.',
       'Mais jogos diários de futebol: <a href="/pt/">o Diário 5</a>, <a href="/pt/millon.html">Milhões</a> e <a href="/pt/stablehand.html">Stable Hand</a>.'))

M = dict(
 title=('How to play Millions', 'Cómo jugar a Millones', 'Como jogar o Milhões'),
 lede=('Millions is a daily football quiz hosted by Horacio Herradura. You start with 1,000,000 and face 8 questions. Bet your money on the answers: you keep only what sits on the right one.',
       'Millones es un quiz diario de fútbol presentado por Horacio Herradura. Empiezas con 1.000.000 y te esperan 8 preguntas. Reparte el dinero entre las respuestas: solo te llevas lo que esté en la correcta.',
       'Milhões é um quiz diário de futebol apresentado por Horacio Herradura. Você começa com 1.000.000 e encara 8 perguntas. Distribua o dinheiro entre as respostas: só fica com o que estiver na certa.'),
 steps=[
  ('Read the question and its answers. Tap <b>+</b> and <b>−</b> to put money on them (hold to go faster).',
   'Lee la pregunta y sus respuestas. Pulsa <b>+</b> y <b>−</b> para poner dinero en ellas (mantén pulsado para ir más rápido).',
   'Leia a pergunta e as respostas. Toque em <b>+</b> e <b>−</b> para colocar dinheiro nelas (segure para ir mais rápido).'),
  ('You must place <b>all</b> your money, but always leave <b>at least one answer empty</b>.',
   'Tienes que colocar <b>todo</b> el dinero, pero siempre dejando <b>al menos una respuesta vacía</b>.',
   'Você precisa colocar <b>todo</b> o dinheiro, mas sempre deixando <b>pelo menos uma resposta vazia</b>.'),
  ("You have <b>60 seconds</b>. If time runs out, whatever you haven't placed goes on the answer with the most money.",
   'Tienes <b>60 segundos</b>. Si se acaba el tiempo, lo que no hayas colocado va a la respuesta con más dinero.',
   'Você tem <b>60 segundos</b>. Se o tempo acabar, o que você não colocou vai para a resposta com mais dinheiro.'),
  ('Lock it in. The trapdoors open and the money on wrong answers falls through.',
   'Confirma. Se abren las trampillas y el dinero de las respuestas falsas se cae.',
   'Confirme. Os alçapões abrem e o dinheiro das respostas erradas cai.'),
  ('Later questions have fewer answers, and the last one is all on one. Whatever you keep after 8 questions is your score.',
   'Las últimas preguntas tienen menos respuestas, y en la última va todo a una. Lo que te quede tras 8 preguntas es tu puntuación.',
   'As últimas perguntas têm menos respostas, e na última vai tudo numa só. O que sobrar depois de 8 perguntas é sua pontuação.')],
 tips=[
  ('<b>Split when unsure.</b> Keeping half is better than losing everything on a guess.',
   '<b>Si dudas, divide.</b> Quedarte con la mitad es mejor que perderlo todo por una corazonada.',
   '<b>Na dúvida, divida.</b> Ficar com metade é melhor que perder tudo num chute.'),
  ('<b>Go all in when you know it.</b> The leaders on the ranking are the ones who dare when they are sure.',
   '<b>Ve con todo cuando lo sepas.</b> Los que lideran el ranking se atreven cuando están seguros.',
   '<b>Vá com tudo quando souber.</b> Quem lidera o ranking arrisca quando tem certeza.'),
  ('<b>Rule answers out.</b> Even if you don\'t know the right one, you can often spot one that is surely wrong.',
   '<b>Descarta respuestas.</b> Aunque no sepas la correcta, muchas veces ves una que seguro que es falsa.',
   '<b>Elimine respostas.</b> Mesmo sem saber a certa, muitas vezes dá para ver uma que com certeza está errada.')],
 faq=[
  (('Is Millions free?', '¿Millones es gratis?', 'O Milhões é grátis?'),
   ('Yes. A new game every day, free, with no sign-up. The money is not real.',
    'Sí. Un juego nuevo cada día, gratis y sin registro. El dinero no es real.',
    'Sim. Um jogo novo todo dia, grátis e sem cadastro. O dinheiro não é real.')),
  (('When does a new game come out?', '¿Cuándo sale un juego nuevo?', 'Quando sai um jogo novo?'),
   ('Every day at midnight, Amsterdam time. Everyone gets the same 8 questions.',
    'Cada día a medianoche, hora de Ámsterdam. Todos tienen las mismas 8 preguntas.',
    'Todo dia à meia-noite, horário de Amsterdã. Todo mundo recebe as mesmas 8 perguntas.')),
  (('I lost everything. Is my game over?', 'Lo he perdido todo. ¿Se acabó?', 'Perdi tudo. Acabou?'),
   ('Yes, with nothing left there is nothing to bet. Try again tomorrow, or play old games in the Archive.',
    'Sí: sin dinero no hay nada que apostar. Vuelve mañana o juega partidas antiguas en el Archivo.',
    'Sim: sem dinheiro não há o que apostar. Volte amanhã ou jogue partidas antigas no Arquivo.')),
  (('Can I play old games?', '¿Puedo jugar partidas antiguas?', 'Posso jogar partidas antigas?'),
   ('Yes, every past Millions game is in the Archive. Your first one is free.', 'Sí, todas las partidas de Millones están en el Archivo. La primera es gratis.', 'Sim, todas as partidas do Milhões estão no Arquivo. A primeira é grátis.'))],
 more=('More daily football games: <a href="/">the Daily 5</a>, <a href="/rosco.html">the Rosco</a> and <a href="/stablehand.html">Stable Hand</a>.',
       'Más juegos diarios de fútbol: <a href="/es/">el Diario 5</a>, <a href="/es/rosco.html">el Rosco</a> y <a href="/es/stablehand.html">Mano de Cuadra</a>.',
       'Mais jogos diários de futebol: <a href="/pt/">o Diário 5</a>, <a href="/pt/rosco.html">o Rosco</a> e <a href="/pt/stablehand.html">Stable Hand</a>.'))

S = dict(
 title=('How to play Stable Hand', 'Cómo jugar a Mano de Cuadra', 'Como jogar o Stable Hand'),
 lede=('Stable Hand is daily football blackjack, dealt by Horacio Herradura. Every answer is a card worth its rarity. Get as close to the target as you can, beat the house, and don\'t go bust.',
       'Mano de Cuadra es un blackjack futbolero diario, repartido por Horacio Herradura. Cada respuesta es una carta que vale según su rareza. Acércate al objetivo todo lo que puedas, gánale a la casa y no te pases.',
       'Stable Hand é um blackjack de futebol diário, com Horacio Herradura dando as cartas. Cada resposta é uma carta que vale conforme sua raridade. Chegue o mais perto possível do alvo, vença a banca e não estoure.'),
 steps=[
  ("Look at today's <b>target</b>. Everyone gets the same one.",
   'Mira el <b>objetivo</b> de hoy. Es el mismo para todos.',
   'Veja o <b>alvo</b> de hoje. É o mesmo para todo mundo.'),
  ('Draw a card: a football question with many right answers. You have <b>30 seconds</b>.',
   'Pide carta: una pregunta de fútbol con muchas respuestas correctas. Tienes <b>30 segundos</b>.',
   'Peça carta: uma pergunta de futebol com muitas respostas certas. Você tem <b>30 segundos</b>.'),
  ('Your answer sets the card\'s value: obvious answers are worth <b>10</b>, deep cuts up to <b>100</b>. A wrong answer is a foul: 0 points.',
   'Tu respuesta marca el valor de la carta: las obvias valen <b>10</b>, las rebuscadas hasta <b>100</b>. Una respuesta falsa es falta: 0 puntos.',
   'Sua resposta define o valor da carta: as óbvias valem <b>10</b>, as raras até <b>100</b>. Resposta errada é falta: 0 pontos.'),
  ('Play up to five cards. Go over the target and you\'re <b>bust</b>.',
   'Juega hasta cinco cartas. Si pasas del objetivo, <b>te pasas</b>.',
   'Jogue até cinco cartas. Passou do alvo, <b>estourou</b>.'),
  ('<b>Stand</b> when you\'re close. Horacio turns over the house\'s cards: beat them, draw, or hit the target exactly for a <b>Full House</b>.',
   '<b>Plántate</b> cuando estés cerca. Horacio da la vuelta a las cartas de la casa: gánale, empata o clava el objetivo para un <b>Pleno</b>.',
   '<b>Pare</b> quando estiver perto. Horacio vira as cartas da banca: vença, empate ou acerte o alvo em cheio para um <b>Full House</b>.')],
 tips=[
  ('<b>Rarity is your steering wheel.</b> Far from the target? Go for a deep cut. Close? Give an obvious answer worth 10.',
   '<b>La rareza es tu volante.</b> ¿Lejos del objetivo? Busca una rebuscada. ¿Cerca? Da una obvia que vale 10.',
   '<b>A raridade é seu volante.</b> Longe do alvo? Vá numa resposta rara. Perto? Dê uma óbvia que vale 10.'),
  ('<b>Don\'t chase perfection.</b> Standing a little under the target often beats the house.',
   '<b>No persigas la perfección.</b> Plantarte un poco por debajo muchas veces le gana a la casa.',
   '<b>Não persiga a perfeição.</b> Parar um pouco abaixo do alvo muitas vezes vence a banca.'),
  ('<b>A safe answer beats a wrong one.</b> A foul wastes a card, so only go deep when you\'re sure.',
   '<b>Mejor segura que falsa.</b> Una falta te hace perder una carta, así que arriesga solo si estás seguro.',
   '<b>Melhor segura que errada.</b> Uma falta desperdiça uma carta, então só arrisque quando tiver certeza.')],
 faq=[
  (('Is Stable Hand free?', '¿Mano de Cuadra es gratis?', 'O Stable Hand é grátis?'),
   ('Yes. A new table every day, free, with no sign-up. No real money is involved.',
    'Sí. Una mesa nueva cada día, gratis y sin registro. No hay dinero real.',
    'Sim. Uma mesa nova todo dia, grátis e sem cadastro. Não envolve dinheiro real.')),
  (('How do you know how rare my answer is?', '¿Cómo sabéis lo rara que es mi respuesta?', 'Como vocês sabem quão rara é minha resposta?'),
   ('Every question has a full list of right answers, each rated from household name to deep cut. That rating sets the card\'s value.',
    'Cada pregunta tiene la lista completa de respuestas correctas, cada una valorada de muy conocida a rebuscada. Esa valoración marca el valor de la carta.',
    'Cada pergunta tem a lista completa de respostas certas, cada uma avaliada de muito conhecida a rara. Essa avaliação define o valor da carta.')),
  (('When does a new table come out?', '¿Cuándo sale una mesa nueva?', 'Quando sai uma mesa nova?'),
   ('Every day at midnight, Amsterdam time.', 'Cada día a medianoche, hora de Ámsterdam.', 'Todo dia à meia-noite, horário de Amsterdã.')),
  (('My answer was right but it said no.', 'Mi respuesta era correcta y me la dio mal.', 'Minha resposta estava certa e deu errado.'),
   ('Tell us with the feedback box after the game. Every report is read, and missing answers are usually added within a day.',
    'Avísanos con el recuadro de comentarios al final. Leemos todos los avisos y las respuestas que faltan se suelen añadir en un día.',
    'Avise pela caixa de comentários no fim. Lemos todos os avisos, e as respostas que faltam costumam entrar em um dia.'))],
 more=('More daily football games: <a href="/">the Daily 5</a>, <a href="/rosco.html">the Rosco</a> and <a href="/millon.html">Millions</a>. Every past question: <a href="/questions/">question archive</a>.',
       'Más juegos diarios de fútbol: <a href="/es/">el Diario 5</a>, <a href="/es/rosco.html">el Rosco</a> y <a href="/es/millon.html">Millones</a>. Todas las preguntas anteriores: <a href="/es/preguntas/">archivo de preguntas</a>.',
       'Mais jogos diários de futebol: <a href="/pt/">o Diário 5</a>, <a href="/pt/rosco.html">o Rosco</a> e <a href="/pt/millon.html">Milhões</a>. Todas as perguntas anteriores: <a href="/pt/perguntas/">arquivo de perguntas</a>.'))

for name, g in (('rosco.html', R), ('millon.html', M), ('stablehand.html', S)):
    p = ROOT / name
    s = p.read_text()
    new, n = re.subn(r'<section class="about[^"]*">.*?</section>', lambda m: section(g, name[:-5]), s, count=1, flags=re.S)
    assert n == 1, name
    p.write_text(new)
    print('guide:', name)
