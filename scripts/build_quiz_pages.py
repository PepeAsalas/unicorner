#!/usr/bin/env python3
"""Build the search landing pages: a "Football quiz" hub and topic quizzes (Premier League, World Cup, Champions League,
La Liga), in English, Spanish and Portuguese.

Each page is made from past Unicorner questions (never today's or future ones), answers hidden behind "Show answers",
with links into the games. Run daily by the Upkeep workflow (after build_trivia.py), which keeps them in sitemap.xml.
"""
import html
import json
import os
import re

import build_trivia as BT

ROOT = BT.ROOT
e = html.escape
TIERS = BT.TIERS
BASE = 'https://unicornergame.lol'

# (key, regex on the English prompt, how many to skip so the pages don't repeat the trivia page, per-language slug/title/h1/lead)
TOPICS = [
    ('premier-league', r'premier league|fa cup|league cup|chelsea|arsenal|liverpool|man(chester)? (united|city)|tottenham|everton|newcastle|aston villa|west ham', {
        'en': ('premier-league-quiz', 'Premier League Quiz', 'Premier League quiz: questions and answers',
               'Twenty Premier League quiz questions from real Unicorner games: clubs, players, managers and records from 1992 to today. Every question has many right answers, so play it with friends.'),
        'es': ('quiz-premier-league', 'Quiz de la Premier League', 'Quiz de la Premier League: preguntas y respuestas',
               'Veinte preguntas sobre la Premier League sacadas de partidas reales de Unicorner: clubes, jugadores, entrenadores y récords. Cada pregunta tiene muchas respuestas válidas.'),
        'pt': ('quiz-premier-league', 'Quiz da Premier League', 'Quiz da Premier League: perguntas e respostas',
               'Vinte perguntas sobre a Premier League tiradas de jogos reais do Unicorner: clubes, jogadores, técnicos e recordes. Cada pergunta tem muitas respostas certas.')}),
    ('world-cup', r'world cup|euro\b|euros|copa am[eé]rica', {
        'en': ('world-cup-quiz', 'World Cup Quiz', 'World Cup quiz: questions and answers',
               'Twenty World Cup and international football quiz questions from real Unicorner games: winners, squads, top scorers and hosts. Every question has many right answers.'),
        'es': ('quiz-mundial', 'Quiz del Mundial', 'Quiz del Mundial: preguntas y respuestas',
               'Veinte preguntas sobre Mundiales y selecciones sacadas de partidas reales de Unicorner: campeones, convocatorias, goleadores y sedes.'),
        'pt': ('quiz-copa-do-mundo', 'Quiz da Copa do Mundo', 'Quiz da Copa do Mundo: perguntas e respostas',
               'Vinte perguntas sobre Copas do Mundo e seleções tiradas de jogos reais do Unicorner: campeões, convocações, artilheiros e sedes.')}),
    ('champions-league', r'champions league|european cup|europa league|uefa cup|ballon', {
        'en': ('champions-league-quiz', 'Champions League Quiz', 'Champions League quiz: questions and answers',
               'Twenty Champions League and European football quiz questions from real Unicorner games: finals, winners, scorers and Ballon d\'Or. Every question has many right answers.'),
        'es': ('quiz-champions-league', 'Quiz de la Champions League', 'Quiz de la Champions: preguntas y respuestas',
               'Veinte preguntas sobre la Champions y el fútbol europeo sacadas de partidas reales de Unicorner: finales, campeones, goleadores y Balón de Oro.'),
        'pt': ('quiz-champions-league', 'Quiz da Champions League', 'Quiz da Champions: perguntas e respostas',
               'Vinte perguntas sobre a Champions e o futebol europeu tiradas de jogos reais do Unicorner: finais, campeões, artilheiros e Bola de Ouro.')}),
    ('la-liga', r'la liga|laliga|spain|spanish|real madrid|barcelona|atl[eé]tico|copa del rey|sevilla|valencia', {
        'en': ('la-liga-quiz', 'La Liga Quiz', 'La Liga quiz: questions and answers',
               'Twenty La Liga and Spanish football quiz questions from real Unicorner games: Real Madrid, Barcelona, Atlético and the rest. Every question has many right answers.'),
        'es': ('quiz-laliga', 'Quiz de LaLiga', 'Quiz de LaLiga: preguntas y respuestas',
               'Veinte preguntas sobre LaLiga y el fútbol español sacadas de partidas reales de Unicorner: Real Madrid, Barça, Atlético y el resto.'),
        'pt': ('quiz-laliga', 'Quiz da LaLiga', 'Quiz da LaLiga: perguntas e respostas',
               'Vinte perguntas sobre a LaLiga e o futebol espanhol tiradas de jogos reais do Unicorner: Real Madrid, Barcelona, Atlético e os outros.')}),
]
HUB = {'en': 'football-quiz', 'es': 'quiz-de-futbol', 'pt': 'quiz-de-futebol'}
HOME = {'en': '/', 'es': '/es/', 'pt': '/pt/'}
PRE = {'en': '', 'es': '/es', 'pt': '/pt'}
LANG = {'en': 'en', 'es': 'es', 'pt': 'pt-BR'}

T = {  # interface text
    'en': dict(show='Show the {n} answers', play="Play today's football quiz ▶", play2='Play ▶', bar='Think you know ball? Five new questions every day.',
               tag='free daily football quiz ▶ play now', more='More football quizzes', back='Back to Unicorner',
               hub_title='Football Quiz Questions and Answers, by Topic | Unicorner',
               hub_desc='Football quiz questions with every answer: Premier League, Champions League, World Cup and La Liga rounds. Free, plus a new daily football quiz to play.',
               hub_h1='Football Quiz Questions and Answers', hub_lead='Football quiz questions with every valid answer, taken from real Unicorner games and sorted by topic. Rather play? <a href="/">Today\'s daily football quiz</a> has five new questions, 30 seconds each, and you can name <b>any</b> right answer: the rarer it is, the more it scores.',
               games='Today\'s football quizzes', samples='Try five questions', topics='Football quizzes by topic', faq='Questions',
               topic_title='{t}: {n} Questions With Answers | Unicorner',
               topic_desc='{n} {t} questions with every valid answer, from real Unicorner games. Play it with friends, then try today\'s free daily football quiz.',
               how='<b>How to play with friends:</b> read a question out loud and go round the group. Everyone names one valid answer, no repeats. Wrong or stuck for 5 seconds and you\'re out. Last one standing wins.'),
    'es': dict(show='Ver las {n} respuestas', play='Juega el quiz de fútbol de hoy ▶', play2='Jugar ▶', bar='¿Sabes de fútbol? Cinco preguntas nuevas cada día.',
               tag='quiz de fútbol diario y gratis ▶ juega ya', more='Más quizzes de fútbol', back='Volver a Unicorner',
               hub_title='Quiz de fútbol – Trivia de fútbol diaria y gratis | Unicorner',
               hub_desc='Quiz de fútbol gratis y nuevo cada día: nombra un jugador, club o país, y cuanto más rara sea tu respuesta, más puntúa. Sin registro.',
               hub_h1='Quiz de fútbol', hub_lead='Un quiz de fútbol gratis que cambia cada día. Cinco preguntas, 30 segundos cada una, y vale <b>cualquier</b> respuesta correcta: cuanto más rara, más puntúa. Sin registro y sin app.',
               games='Los quizzes de fútbol de hoy', samples='Prueba cinco preguntas', topics='Quizzes de fútbol por tema', faq='Preguntas frecuentes',
               topic_title='{t} – {n} preguntas | Unicorner',
               topic_desc='{n} preguntas de {t2} con todas las respuestas válidas, de partidas reales de Unicorner. Y un quiz de fútbol nuevo cada día.',
               how='<b>Cómo jugar con amigos:</b> lee una pregunta en voz alta y id por turnos. Cada uno dice una respuesta válida, sin repetir. Si fallas o tardas 5 segundos, quedas fuera. Gana el último en pie.'),
    'pt': dict(show='Ver as {n} respostas', play='Jogue o quiz de futebol de hoje ▶', play2='Jogar ▶', bar='Entende de bola? Cinco perguntas novas todo dia.',
               tag='quiz diário e grátis de futebol ▶ jogue agora', more='Mais quizzes de futebol', back='Voltar ao Unicorner',
               hub_title='Quiz de futebol – Trivia de futebol diária e grátis | Unicorner',
               hub_desc='Quiz de futebol grátis e novo todo dia: cite um jogador, clube ou país, e quanto mais rara a resposta, mais pontos. Sem cadastro.',
               hub_h1='Quiz de futebol', hub_lead='Um quiz de futebol grátis que muda todo dia. Cinco perguntas, 30 segundos cada, e vale <b>qualquer</b> resposta certa: quanto mais rara, mais pontos. Sem cadastro e sem app.',
               games='Os quizzes de futebol de hoje', samples='Teste cinco perguntas', topics='Quizzes de futebol por tema', faq='Perguntas frequentes',
               topic_title='{t} – {n} perguntas | Unicorner',
               topic_desc='{n} perguntas de {t2} com todas as respostas válidas, de jogos reais do Unicorner. Jogue com amigos e depois teste o quiz de futebol diário grátis.',
               how='<b>Como jogar com amigos:</b> leia uma pergunta em voz alta e vão se revezando. Cada um diz uma resposta válida, sem repetir. Errou ou travou 5 segundos, está fora. O último que sobrar vence.'),
}
GAMES = {  # the games on the hub: (path, name, line)
    'en': [('', 'Daily 5', 'Five football questions a day. The rarer your right answer, the more it scores.'),
           ('rosco.html', 'Rosco', 'One football clue for every letter of the alphabet, against the clock.'),
           ('millon.html', 'Millions', 'Bet a million on football questions and try to keep it.'),
           ('stablehand.html', 'Stable Hand', 'Football blackjack: build a hand of answers without going bust.'),
           ('inout.html', 'In or Out', 'Guess the secret rule on the door from who gets in.'),
           ('duel.html', 'Duels', 'Head-to-head football quiz against a friend or a stranger.'),
           ('rondo.html', 'Rondo', 'Name a player and pass the ball before it blows. 3 to 8 friends.')],
    'es': [('', 'Las 5 del día', 'Cinco preguntas de fútbol al día. Cuanto más rara tu respuesta correcta, más puntúa.'),
           ('rosco.html', 'Rosco', 'Una pista de fútbol por cada letra del abecedario, contra el reloj.'),
           ('millon.html', 'Millones', 'Apuesta un millón en preguntas de fútbol e intenta no perderlo.'),
           ('stablehand.html', 'Mano de Cuadra', 'Blackjack de fútbol: reúne respuestas sin pasarte.'),
           ('inout.html', 'Dentro o Fuera', 'Adivina la regla secreta de la puerta viendo quién entra.'),
           ('duel.html', 'Duelos', 'Quiz de fútbol cara a cara contra un amigo o un desconocido.'),
           ('rondo.html', 'Último en pie', 'Di un jugador y pasa el balón antes de que explote. De 3 a 8 amigos.')],
    'pt': [('', 'Diário 5', 'Cinco perguntas de futebol por dia. Quanto mais rara a resposta certa, mais pontos.'),
           ('rosco.html', 'Rosco', 'Uma dica de futebol para cada letra do alfabeto, contra o relógio.'),
           ('millon.html', 'Milhões', 'Aposte um milhão em perguntas de futebol e tente não perder.'),
           ('stablehand.html', 'Stable Hand', 'Blackjack de futebol: junte respostas sem estourar.'),
           ('inout.html', 'Dentro ou Fora', 'Descubra a regra secreta da porta vendo quem entra.'),
           ('duel.html', 'Duelos', 'Quiz de futebol cara a cara contra um amigo ou um desconhecido.'),
           ('rondo.html', 'Rondo', 'Diga um jogador e passe a bola antes que ela exploda. De 3 a 8 amigos.')],
}
FAQ = {
    'en': [('Is the football quiz free?', 'Yes. Unicorner is free to play every day in your browser, with no sign-up and no app needed.'),
           ('How often is there a new football quiz?', 'Every day. A new Daily 5, Rosco, Millions, Stable Hand and In or Out go live at midnight (Amsterdam time).'),
           ('How does the scoring work?', 'Every right answer counts, but the more obvious it is, the fewer points it scores. A rare right answer (a Screamer) scores the most.'),
           ('Can I play old quizzes?', 'Yes. These pages have hundreds of past questions with all their answers, free. Archive members can also replay every past day of every game.')],
    'es': [('¿El quiz de fútbol es gratis?', 'Sí. Unicorner es gratis cada día en tu navegador, sin registro y sin descargar ninguna app.'),
           ('¿Cada cuánto hay un quiz de fútbol nuevo?', 'Cada día. Las 5 del día, Rosco, Millones, Mano de Cuadra y Dentro o Fuera nuevos a medianoche (hora de Ámsterdam).'),
           ('¿Cómo se puntúa?', 'Vale cualquier respuesta correcta, pero cuanto más obvia, menos puntos. Una respuesta rara (un «Qué chicharro») puntúa más.'),
           ('¿Puedo jugar quizzes anteriores?', 'Sí. Estas páginas tienen cientos de preguntas anteriores con todas sus respuestas, gratis. Los miembros del Archivo pueden volver a jugar cualquier día de cualquier juego.')],
    'pt': [('O quiz de futebol é grátis?', 'Sim. O Unicorner é grátis todo dia no navegador, sem cadastro e sem baixar app.'),
           ('Com que frequência sai um quiz de futebol novo?', 'Todo dia. Diário 5, Rosco, Milhões, Stable Hand e Dentro ou Fora novos à meia-noite (horário de Amsterdã).'),
           ('Como funciona a pontuação?', 'Vale qualquer resposta certa, mas quanto mais óbvia, menos pontos. Uma resposta rara (um Golaço) pontua mais.'),
           ('Posso jogar quizzes anteriores?', 'Sim. Estas páginas têm centenas de perguntas anteriores com todas as respostas, grátis. Membros do Arquivo podem jogar de novo qualquer dia de qualquer jogo.')],
}
TOPIC_WORD = {'es': {'premier-league': 'la Premier League', 'world-cup': 'Mundiales', 'champions-league': 'la Champions', 'la-liga': 'LaLiga'},
              'pt': {'premier-league': 'Premier League', 'world-cup': 'Copa do Mundo', 'champions-league': 'Champions', 'la-liga': 'LaLiga'}}

STYLE = '''*{box-sizing:border-box}body{margin:0;background:#1d1a2b;color:#f3ead2;font:500 16px/1.5 Barlow,system-ui,sans-serif}
main{max-width:760px;margin:0 auto;padding:24px 16px 48px}a{color:#f2c230}
h1{font:400 42px/1 'Jersey 15',monospace;margin:0 0 10px;color:#f2c230;text-shadow:3px 3px 0 #1d1a2b}
.lead{color:#e9dfc2;margin:0 0 12px}.how{background:#1d4486;border:2px solid #1d1a2b;padding:10px 14px;margin:0 0 16px;font-size:15px}.how b{color:#f2c230}
.play{display:inline-block;margin:0 0 16px;padding:12px 18px;background:#217a4b;color:#fbf6e8;border:3px solid #1d1a2b;box-shadow:0 4px 0 #1d1a2b;font:400 24px/1 'Jersey 15',monospace;text-decoration:none}
h2{font:400 30px/1 'Jersey 15',monospace;margin:28px 0 10px;padding:8px 12px;background:#c8473b;color:#fff;border:3px solid #1d1a2b}
.q,.g{background:#fbf6e8;color:#1d1a2b;border:3px solid #1d1a2b;box-shadow:4px 4px 0 rgba(0,0,0,.4);padding:12px 14px;margin:0 0 12px}
.q h3{margin:0;font:700 18px/1.3 Barlow,sans-serif}.q h3 span{font:400 20px 'Jersey 15',monospace;background:#f2c230;padding:0 6px;margin-right:4px}
.sub{margin:2px 0 0;color:#5d566b;font-size:14px}summary{cursor:pointer;margin-top:8px;font:18px VT323,monospace;color:#c8473b}
ul.a{display:flex;flex-wrap:wrap;gap:4px;list-style:none;margin:8px 0 0;padding:0}ul.a li{font-size:14px;padding:1px 7px;border:2px solid #1d1a2b;background:#fff}
ul.a li.s{background:#c8473b;color:#fff}ul.a li.b{background:#ff6fb5}ul.a li.v{background:#c9b8ff}
.gs{display:grid;gap:10px}.g{display:block;text-decoration:none;margin:0}.g b{display:block;font:400 26px/1 'Jersey 15',monospace;color:#c8473b}.g span{font-size:15px}
.tp{display:flex;flex-wrap:wrap;gap:8px}.tp a{padding:8px 12px;background:#f2c230;color:#1d1a2b;border:3px solid #1d1a2b;font:400 22px/1 'Jersey 15',monospace;text-decoration:none}
dl{margin:0}dt{font-weight:700;margin-top:10px}dd{margin:2px 0 0;color:#e9dfc2}
footer{margin-top:30px;color:#e9dfc2;font-size:14px}
.hero{display:flex;align-items:center;gap:14px;margin:-24px -16px 18px;padding:22px 16px;background:linear-gradient(rgba(27,21,48,.35),#1d1a2b),url(/bg/floodlit-wide.webp) center/cover;border-bottom:3px solid #1d1a2b;text-decoration:none}
.hero img{width:72px;height:72px;image-rendering:pixelated;border:3px solid #1d1a2b;background:#fbf6e8}.hero b{font:400 34px/1 'Jersey 15',monospace;color:#f2c230;text-shadow:3px 3px 0 #1d1a2b}.hero small{display:block;font:18px VT323,monospace;color:#fff}
.bar{position:sticky;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:10px;margin:24px -16px -48px;padding:10px 16px;background:#fbf6e8;color:#1d1a2b;border-top:3px solid #1d1a2b;font:700 15px Barlow,sans-serif}.bar .play{white-space:nowrap;margin:0;font-size:20px;padding:8px 14px}'''


def url(lang, slug):
    return f'{BASE}{PRE[lang]}/{slug}/'


def qcard(q, n, lang):
    sx = {'es': '_es', 'pt': '_pt'}.get(lang, '')
    ans = sorted(q['answers'], key=lambda a: (-(a.get('fame') or 3), a['name']))
    pr = q.get('prompt' + sx) if sx else q['prompt']
    st = (q.get('subtitle' + sx) or q.get('subtitle')) if sx else q.get('subtitle')
    names = ''.join(f'<li class="{TIERS.get(a.get("fame"), "v")}">{e((a.get("name" + sx) if sx else None) or a["name"])}</li>' for a in ans)
    sub = f'<p class="sub">{e(st)}</p>' if st else ''
    return (f'<article class="q"><h3><span>{n}</span> {e(pr)}</h3>{sub}'
            f'<details><summary>{T[lang]["show"].format(n=len(ans))}</summary><ul class="a">{names}</ul></details></article>')


def page(lang, slug, title, desc, h1, lead, body, alts, faq=None):
    t = T[lang]
    alt = ''.join(f'<link rel="alternate" hreflang="{LANG[l]}" href="{u}">' for l, u in alts.items())
    if 'en' in alts:
        alt += f'<link rel="alternate" hreflang="x-default" href="{alts["en"]}">'
    ld = ''
    if faq:
        ld = '<script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
            {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]}, ensure_ascii=False) + '</script>'
    return f'''<!doctype html>
<html lang="{LANG[lang]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url(lang, slug)}">
{alt}
<meta property="og:type" content="website"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url(lang, slug)}"><meta property="og:image" content="{BASE}/og-image.jpg">
<link rel="icon" href="/favicon-32.png" sizes="32x32">
<link rel="stylesheet" href="/fonts/fonts.css">
<style>{STYLE}</style>{ld}</head><body><main>
<a class="hero" href="{HOME[lang]}"><img src="/favicon-512.png" alt="Unicorner"><span><b>Unicorner</b><small>{t["tag"]}</small></span></a>
<h1>{e(h1)}</h1>
<p class="lead">{lead}</p>
<a class="play" href="{HOME[lang]}">{t["play"]}</a>
{body}
<footer><a href="{HOME[lang]}">{t["back"]}</a></footer>
<div class="bar"><span>{t["bar"]}</span><a class="play" href="{HOME[lang]}">{t["play2"]}</a></div>
</main></body></html>
'''


def GAMES_HTML(lang):
    # Duels has one page for every language (it reads the language itself): no /es/ or /pt/ copy exists
    return ''.join(f'<a class="g" href="{"" if p in ("duel.html", "rondo.html") else PRE[lang]}/{p}"><b>{e(nm)}</b><span>{e(line)}</span></a>' for p, nm, line in GAMES[lang])


def topic_links(lang, skip=None):
    out = [f'<a href="{PRE[lang]}/{HUB[lang]}/">{e(T[lang]["hub_h1"])}</a>'] if skip else []
    for key, _, per in TOPICS:
        if key != skip:
            out.append(f'<a href="{PRE[lang]}/{per[lang][0]}/">{e(per[lang][1])}</a>')
    return '<div class="tp">' + ''.join(out) + '</div>'


def build(lang):
    sx = {'es': '_es', 'pt': '_pt'}.get(lang, '')
    qs = BT.questions()
    if sx:
        qs = [q for q in qs if q.get('prompt' + sx)]
    qs = [q for q in qs if 3 <= len(q['answers']) <= 40]
    t = T[lang]
    made = []
    games = GAMES_HTML(lang)
    # topic pages
    for key, pat, per in TOPICS:
        rx = re.compile(pat, re.I)
        pick = [q for q in qs if rx.search(q['prompt'])][10:30]  # the first ten of each topic are already on the trivia page
        if len(pick) < 10:
            pick = [q for q in qs if rx.search(q['prompt'])][:20]
        slug, name, h1, lead = per[lang]
        n = len(pick)
        tw = TOPIC_WORD.get(lang, {}).get(key, name)
        title = t['topic_title'].format(t=name, n=n)
        desc = t['topic_desc'].format(n=n, t=name, t2=tw)
        body = f'<p class="how">{t["how"]}</p>' + ''.join(qcard(q, i, lang) for i, q in enumerate(pick, 1)) + f'<h2>{t["more"]}</h2>' + topic_links(lang, key) + f'<h2>{t["games"]}</h2><div class="gs">{games}</div>'
        alts = {l: url(l, p[0]) for l, p in per.items()}
        write(lang, slug, page(lang, slug, title, desc, h1, lead, body, alts))
        made.append(url(lang, slug))
    # the hub
    games = GAMES_HTML(lang)
    samples = ''.join(qcard(q, i, lang) for i, q in enumerate(qs[:5], 1))
    faq = FAQ[lang]
    body = (f'<h2>{t["games"]}</h2><div class="gs">{games}</div>'
            f'<h2>{t["samples"]}</h2>{samples}'
            f'<h2>{t["topics"]}</h2>{topic_links(lang)}'
            f'<h2>{t["faq"]}</h2><dl>' + ''.join(f'<dt>{e(q)}</dt><dd>{e(a)}</dd>' for q, a in faq) + '</dl>')
    alts = {l: url(l, s) for l, s in HUB.items()}
    write(lang, HUB[lang], page(lang, HUB[lang], t['hub_title'], t['hub_desc'], t['hub_h1'], t['hub_lead'], body, alts, faq))
    made.append(url(lang, HUB[lang]))
    return made


def write(lang, slug, html_):
    out = os.path.join(ROOT, *([lang] if lang != 'en' else []), slug)
    os.makedirs(out, exist_ok=True)
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(html_)


def main():
    locs = []
    for lang in ('en', 'es', 'pt'):
        locs += build(lang)
    sm = os.path.join(ROOT, 'sitemap.xml')
    s = open(sm, encoding='utf-8').read()
    add = ''.join(f'  <url>\n    <loc>{u}</loc>\n    <changefreq>daily</changefreq>\n    <priority>{"0.9" if "quiz-de" in u or u.endswith("/football-quiz/") else "0.7"}</priority>\n  </url>\n'
                  for u in locs if f'<loc>{u}</loc>' not in s)
    if add:
        open(sm, 'w', encoding='utf-8').write(s.replace('</urlset>', add + '</urlset>'))
    print(len(locs), 'pages')


if __name__ == '__main__':
    import sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    main()
    import add_gtag  # Google tag on every page, regenerated ones included
    add_gtag.main()
