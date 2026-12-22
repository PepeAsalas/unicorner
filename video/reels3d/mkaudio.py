# writes audio.json: what is said and heard in each reel, in seconds (keep in step with scenes/*.js). facts.json comes from facts.js
import json, os, random
H = os.path.dirname(os.path.abspath(__file__)); F = json.load(open(H + '/facts.json')); A = {}; rd = random.Random(4)
EN = lambda t: [t, "Play Unicorner, free. Link in bio."]; ES = lambda t: [t, "Juega a Unicorner, gratis. Link en la bio."]
A['still'] = dict(dur=31.6, by='en', crowd=.11, say=[[.1, "One fan isn't moving. Which one?"], [5.05, "There. Wrong end, mate."], [7.1, "Harder. And pausing won't help."], [15.65, "Phone battery, one percent."], [17.7, "Now the impossible one. Seventy-two fans."], [26.4, "Found it? Comment the square."], EN(29)],
  ticks=[[2.5, 5], [12, 15.6], [22.5, 26]], fx=[[5, 'ding'], [6.6, 'whoosh'], [15.6, 'ding'], [17.2, 'whoosh'], [26.3, 'coin']])
A['gol'] = dict(dur=28.9, by='es', crowd=.11, say=[[.1, "¡Gol! Todos lo celebran. Menos uno."], [4.75, "Ese. Míralo."], [6.4, "Más difícil. Cuarenta y dos."], [14.0, "¡Lleva la del rival debajo!"], [15.7, "Y ahora el imposible. Setenta y dos."], [23.3, "¿Lo tienes? Comenta la casilla."], ES(25.95)],
  ticks=[[2.8, 4.5], [10.5, 13.7], [19.5, 23]], fx=[[0, 'cheer', 1.2], [4.6, 'buzz', .8], [6.2, 'whoosh'], [13.8, 'buzz', .8], [15.4, 'whoosh'], [23.2, 'coin']])
A['imp'] = dict(dur=32, by='en', crowd=.04, say=[[.1, "One of these players is an impostor."], [4.55, "There!"], [6.2, "Forty-five players. Look at everything."], [15.35, "Wrong socks!"], [17.2, "Now the impossible one. Eighty-four players."], [26.55, "Found it? Comment the square."], EN(29.2)],
  ticks=[[2.5, 4.5], [12, 15.3], [22.5, 26.5]], fx=[[4.5, 'ding'], [5.8, 'whoosh'], [15.3, 'ding'], [16.8, 'whoosh'], [26.5, 'coin']])
CUT = [2.4, 4.5, 6.5, 8.4, 10.2, 11.9, 13.5, 15, 16.4, 17.7, 18.9, 20.1]; bf = [[.45 + i * .02, 'thud', .5, 1.2 + i * .1] for i in range(2)] + [[.95, 'thud', .3, 1.3]]
for i, t in enumerate(CUT):
    bf += [[round(t - .3, 2), 'slice', 1, 1 + i * .03], [t, 'pour' if i > 5 else 'pops', 1 if i > 5 else 1.1, 1 + (i - 6) * .05 if i > 5 else .75 + i * .08]]
    if i < 6: bf += [[round(t + .45 + j * .035 + rd.random() * .02, 3), 'clack', .8 - i * .07, .55 + i * .1 + rd.random() * .1] for j in range(min(8, 2 ** (i + 1)))]
bf += [[20.15, 'boom', .5], [20.4, 'cheer', .8], [22.2, 'coin']]
A['balls-en'] = dict(dur=27, by='en', crowd=.02, say=[[.1, "Guess the player before sixteen thousand balls."], [4.75, "Sixteen. Nothing."], [8.65, "Sixty-four. If you know now, you're scary."], [13.7, "Five hundred. Look at that smile."], [17.9, "Last chance."], [20.4, "There he is!"], [22.3, "How many balls did you need?"], EN(25)], fx=bf)
A['balls-es'] = dict(dur=27, by='es', crowd=.02, say=[[.1, "Adivina el jugador antes de dieciséis mil bolas."], [4.75, "Dieciséis. Nada."], [8.65, "Sesenta y cuatro. Si lo sabes ya, das miedo."], [13.7, "Quinientas. Mira ese pelo."], [17.9, "Última oportunidad."], [20.4, "¡Ahí está!"], [22.3, "¿Con cuántas bolas lo has sacado?"], ES(25)], fx=bf)
A['pause'] = dict(dur=20, by='en', crowd=.02, say=[[.1, "Pause now. That's your front three."], [5, "Go on. Pause it."], [13.3, "Ours is terrible."], [14.9, "What did you get? Comment it."], EN(17.3)],
  fx=[[0, 'clunk']] + [[round(i / 12, 3), 'spin', 1, 1 + .12 * (i % 3)] for i in range(139)] + [[11.7, 'spin'], [11.85, 'spin'], [12.05, 'spin'], [12.3, 'spin'], [12.7, 'spin'], [13.2, 'thud'], [13.6, 'buzz']])
A['carrera'] = dict(dur=20.2, by='es', crowd=.02, say=[[.1, "¡Pausa! Así será tu carrera."], [5, "Venga, pausa."], [13.3, "La nuestra, un desastre."], [15, "¿Qué te ha salido? Coméntalo."], ES(17.5)],
  fx=[[round(i / 10, 3), 'spin', 1, 1 + .12 * (i % 3)] for i in range(116)] + [[11.8, 'spin'], [12.0, 'spin'], [12.3, 'spin'], [12.7, 'spin'], [13.2, 'thud'], [13.6, 'buzz']])
hit = lambda t, p: [[round(t - (1.7 if p == 100 else .8), 2), 'tick'], [t, 'pop'], [t + .5, 'kick'], [t + 1.05, 'kick']] + ([[t, 'boom'], [t + .1, 'cheer', 1.3]] if p == 100 else [[t + .15, 'coin'], [t + .1, 'cheer', .5]] if p > 10 else [[t + .15, 'coin']])
A['both-en'] = dict(dur=24, by='en', crowd=.05, say=[[.1, [['en', "Who played with"], ['esn', 'Messi'], ['en', 'and'], ['sv', 'Zlatan?']]], [3.5, [['esn', 'Xavi.']]], [4.5, "Barça, with both. Ten points."], [7.7, [['esn', 'Di María.']]], [8.8, "Thirty."], [11.5, "And the rare one?"], [13.25, [['nl', 'Van Bommel!']]], [14.4, "Barça with one, Milan with the other."], [17.8, "Your turn. Rarest name wins."], EN(21.4)],
  fx=hit(3.4, 10) + hit(7.6, 30) + hit(13.2, 100) + [[17.6, 'whoosh']])
A['both-es'] = dict(dur=24, by='es', crowd=.05, say=[[.1, "¿Quién jugó con Messi y con Ramos?"], [3.5, "Busquets."], [4.6, "Fácil. Diez puntos."], [7.7, "Higuaín."], [8.8, "Sesenta."], [11.5, "¿Y uno más raro?"], [13.25, [['hr', 'Rakitić!']]], [14.3, "Barça con uno, Sevilla con el otro."], [17.8, "Te toca. Gana el más raro."], ES(21.4)],
  fx=hit(3.4, 10) + hit(7.6, 60) + hit(13.2, 100) + [[17.6, 'whoosh']])
# the two stories that explain the game: 13 (11.6) finds it, then the phone close up (PH), back to the room (BK), end card (EC). Same numbers in video/pixel/scenes/bored.js
A['bored-en'] = dict(dur=31.4, by='en', crowd=0, say=[[.15, "International break. Day four."], [3.8, "Your plants now play a four-four-two."], [7.75, "You booked the toaster."], [10.9, "VAR says red."], [13.2, "And then... you find Unicorner."],
  [16.3, "Name a World Cup winner."], [18.5, [['esn', "Messi."]]], [19.3, "Everyone says that. Ten points."], [21.6, [['esn', "Marchena."]]], [22.6, "Nobody says that! A hundred."], [24.9, "Five new questions, every day."], [27, "Three a.m. Just one more."], [28.9, "What's your low point? Link in bio."]],
  ticks=[[0, 3.5]], fx=[[3.7 + i * .12, 'pop', .35, .8 + i * .05] for i in range(11)] + [[7.9, 'whistle'], [10.3, 'toast'], [10.8, 'buzz'], [13, 'clunk', .5], [13.7, 'pop', .7], [16.2, 'whoosh', .7], [18.9, 'coin'], [22.2, 'boom', .6], [22.3, 'cheer', 1], [28.8, 'whoosh']])
A['bored-es'] = dict(dur=31.4, by='es', crowd=0, say=[[.15, "Cena familiar. Hora tres."], [3.7, [['cu', "El problema es el doble pivote. Te lo digo yo."]], 1.15], [7.6, "Las croquetas ya juegan un cuatro-tres-tres."], [11.7, "Y entonces... encuentras Unicorner."],
  [14.9, "Di un campeón del mundo."], [17.1, "Iniesta."], [18, "Eso lo dice todo el mundo. Diez puntos."], [20.8, "Marchena."], [21.8, "¡Eso no lo dice nadie! Cien."], [24.2, "Cinco preguntas nuevas cada día."], [26.6, "Ya juega hasta la abuela."], [28.6, "Etiqueta a tu cuñado. Link en la bio."]],
  ticks=[[0, 3.5]], fx=[[3.6, 'pop', .8]] + [[7.8 + i * .13, 'thud', .28, 1.5 + i * .04] for i in range(11)] + [[11.6, 'clunk', .5], [12.4, 'pop', .7], [14.8, 'whoosh', .7], [17.5, 'coin'], [21.4, 'boom', .6], [21.5, 'cheer', 1], [26.5, 'cheer', 1.1], [28.5, 'whoosh']])
ST = [0, 2.3, 4.4, 6.4, 8.3, 10.1, 11.9]; DE = [1.15, .95, .95, .85, .85, .85, 3.1]; NM = [('br', 'Ronaldo Nazário'), ('esn', 'Messi'), ('it', 'Buffon'), ('esn', 'Iniesta'), ('sv', 'Ibrahimović'), ('hr', 'Modrić'), ('it', 'Totti')]; say = []; fx = []
for i, (s, d, (v, n)) in enumerate(zip(ST, DE, NM)):
    ok = i % 2 == 0; say.append([round(s + .08, 2), [[v, n]], 1.2 if i == 0 else 1.95 if i == 4 else 1.1])
    if i == 6: say.append([s + 1.1, "¿Tú qué dices?"])
    say.append([round(s + d + .12, 2), 'Dentro.' if ok else 'Fuera.', 1.15]); fx += [[round(s + d, 2), 'door'], [round(s + d + .1, 2), 'bass']] if ok else [[round(s + d, 2), 'buzz']]
A['regla'] = dict(dur=21.9, by='es', crowd=.03, say=say + [[16.35, "¿Ya la tienes? Comenta la regla."], ES(19)], fx=fx + [[16.3, 'coin']], ticks=[[13.6, 15]])
clk = lambda h: [[t, 'wall' if k else 'clack', round(min(1, .25 + v / 9), 2), round(.85 + rd.random() * .4, 2)] for t, v, k in h]
R = F['race']; E = R['end']
A['race'] = dict(dur=round(E + 5.6, 3), by='en', crowd=.05, say=[[.1, "Pick a country!", 1.2], [2.6, "First ball to the bottom wins."], [6.0, "Nigeria in front."], [10.2, "Still Nigeria."], [14.6, "Portugal takes the lead!"], [18.35, "Nigeria's back!", 1.35], [round(E + .55, 2), "Portugal wins it!"], [round(E + 1.9, 2), "Where did yours finish?"], EN(round(E + 3.6, 2))],
  fx=clk(R['hits']) + [[.54, 'tick', 1.5], [1.08, 'tick', 1.5], [1.6, 'whistle'], [round(E, 2), 'cheer', 1.3], [round(E + .5, 2), 'boom', .5]])
Q = F['ring']; E = Q['end']; o = dict((a, b) for a, b in Q['out'])
A['ring'] = dict(dur=round(E + 5.3, 3), by='es', crowd=.05, say=[[.1, "Elige tu equipo. Gana el último en caer."], [round(o['REAL MADRID'] + .1, 2), "¡Fuera el Madrid!"], [8.7, "Quedan nueve."], [round(o['BARÇA'] + .1, 2), "¡Fuera el Barça!"], [14.2, "Quedan cuatro."], [round(E + .5, 2), "¡Aguanta el Athletic de Bilbao!", 1.25], [round(E + 2.05, 2), "¿Cuándo cayó el tuyo?", 1.2], ES(round(E + 3.3, 2))],
  fx=clk(Q['hits']) + [[t, 'fall', .45, 1.1] for _, t in Q['out'][:-1]] + [[round(E, 2), 'fall', .6], [round(E + .1, 2), 'cheer', 1.3], [round(E + .5, 2), 'boom', .4]])
json.dump(A, open(H + '/audio.json', 'w'), ensure_ascii=False)
