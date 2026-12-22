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
# the balls: a note up the scale at every landing (scenes/balls.js LAND), the narrator once at the start, once in the middle, once at the end
LAND = [.5, 1.25, 2.0, 2.8, 3.65, 4.55, 5.5, 6.5, 7.55, 8.65, 9.75, 10.85, 11.95, 13.05, 14.3]; UP = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31]; st = lambda n: round(2 ** (n / 12), 4); bf = []
for i, t in enumerate(LAND[:14]):
    bf += [[t, 'mar', 1, st(UP[i])], [t, 'mar', .5, st(UP[i] + 7)], [t, 'kick', .55 + i * .02, 1.1]]
    bf += [[round(t + .012 * k + rd.random() * .02, 3), 'clack', .5 - k * .05, .7 + rd.random() * .3] for k in range(min(6, 2 ** i) if i else 1)] if i < 6 else [[t, 'pour', .45 + (i - 6) * .07, .8 + (i - 6) * .06]]
bf += [[14.3, 'boom', .9], [14.3, 'pour', 1.3, .9], [14.3, 'cheer', .7]] + [[14.3 + k * .05, 'mar', .9, st(n)] for k, n in enumerate((0, 12, 16, 19, 24, 28))] + [[17.7, 'whoosh', .8]]
MID = {'en': ["Got it yet?", "Still nothing?", "You should have it by now."], 'es': ["¿Lo tienes ya?", "¿Todavía nada?", "Ya deberías tenerlo."]}
for n in (1, 2, 3, 4, 5, 6, 8, 9, 10):
    k = (n - 1) % 3
    A[f'balls-en{n}'] = dict(dur=20.9, by='en', crowd=.02, takes=f'balls-en{k + 1}', say=[[.1, "Guess the player before sixteen thousand balls."], [8.85, MID['en'][k]], [14.75, "Who is it? Comment the name."], EN(17.85)], fx=bf)
    A[f'balls-es{n}'] = dict(dur=20.9, by='es', crowd=.02, takes=f'balls-es{k + 1}', say=[[.1, "Adivina el jugador antes de dieciséis mil bolas."], [8.85, MID['es'][k]], [14.75, "¿Quién es? Comenta el nombre."], ES(17.85)], fx=bf)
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
PEN = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
def notes(h, E):  # the harder hits sing, and the tune climbs towards the finish
    o = []
    for t, v, *_ in h:
        if t < 5.2 or v < 2.4 or t > E or (o and t - o[-1][0] < .11): continue
        o.append([t, 'mar', round(.22 + min(.3, v * .035), 2), st(PEN[min(10, int((t - 5.2) / (E - 5.2) * 6) + rd.randrange(5))])])
    return o
CD = [[i, 'beep', 1, 1 + i * .06] for i in range(5)] + [[5.05, 'whistle', 1.1], [5.2, 'boom', .6]]
R = F['race']; E = R['end']; assert R['rank'][:2] == ['CROATIA', 'MOROCCO'], 'new race: rewrite the commentary'
A['race'] = dict(dur=round(E + 6.2, 3), by='en', crowd=.06, say=[[.1, "Pick a country! You've got five seconds."], [5.35, "And they're off!"], [9.1, "Germany back in front."], [15.0, "Now it's Spain!"], [18.4, "Croatia takes over!"], [22.7, "Morocco!"], [23.4, "No, Croatia!"], [round(E + .45, 2), "Croatia wins it!"], [round(E + 1.75, 2), "Where did yours finish?"], EN(round(E + 3.5, 2))],
  fx=clk(R['hits']) + notes(R['hits'], E) + CD + [[t, 'coin', .9] for t, _ in R['lead']] + [[E - 1.3, 'beat'], [E - .75, 'beat', 1.1], [E - .3, 'beat', 1.2], [round(E, 2), 'cheer', 1.4], [round(E, 2), 'boom', .9]] + [[E + .5 + k * .05, 'mar', .8, st(n)] for k, n in enumerate((0, 12, 16, 19, 24, 28))])
Q = F['ring']; E = Q['end']; o = dict((a, b) for a, b in Q['out']); assert Q['win'] == 'BETIS' and [a for a, _ in Q['out'][:2]] == ['BARÇA', 'REAL MADRID'], 'new ring: rewrite the commentary'
A['ring'] = dict(dur=round(E + 6.1, 3), by='es', crowd=.06, say=[[.1, "Elige tu equipo. Tienes cinco segundos."], [5.35, "¡Ya!"], [7.45, "¡Barça y Madrid, los primeros en caer!"], [11.85, "Quedan nueve."], [17.45, "Quedan cinco."], [21.25, "¡Quedan dos!"], [round(E + .4, 2), "¡Aguanta el Betis!"], [round(E + 1.75, 2), "¿Cuándo cayó el tuyo?"], ES(round(E + 3.4, 2))],
  fx=clk(Q['hits']) + notes(Q['hits'], E) + CD + [[t, 'toast', .9, 1 + i * .03] for i, (_, t) in enumerate(Q['out'])] + [[t, 'fall', .4, 1.1] for _, t in Q['out'][:-1]] + [[E - 1.1, 'beat'], [E - .6, 'beat', 1.1], [E - .2, 'beat', 1.2], [round(E, 2), 'cheer', 1.4], [round(E, 2), 'boom', .9]] + [[E + .4 + k * .05, 'mar', .8, st(n)] for k, n in enumerate((0, 12, 16, 19, 24, 28))])
json.dump(A, open(H + '/audio.json', 'w'), ensure_ascii=False)
