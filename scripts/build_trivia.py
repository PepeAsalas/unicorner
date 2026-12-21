#!/usr/bin/env python3
"""Build football-trivia-questions/index.html (and the Spanish es/preguntas-futbol/index.html): a party quiz made from past Unicorner daily questions and the duel bank.

Questions are sorted into rounds by topic; each answer list is hidden behind "Show answers" so friends can
play it out loud. Only past daily games are used (never today's or the scheduled future ones). Run daily by
the Upkeep workflow, which also keeps it in sitemap.xml.
"""
import glob
import html
import json
import os
import re
from datetime import datetime
from zoneinfo import ZoneInfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PER_ROUND = 10
TIERS = {6: 't', 5: 't', 4: 'h', 3: 'v', 2: 'b', 1: 's'}
ROUNDS = [
    ('Premier League & England', r'premier league|england|english|fa cup|league cup|chelsea|arsenal|liverpool|man(chester)? (united|city)|tottenham|everton|newcastle|aston villa|west ham'),
    ('La Liga & Spain', r'la liga|spain|spanish|real madrid|barcelona|atl[eé]tico|copa del rey|sevilla|valencia'),
    ('World Cup & Euros', r'world cup|euro|copa am[eé]rica|africa cup|asian cup|nations league'),
    ('Champions League & Europe', r'champions league|european cup|europa league|uefa cup|ballon'),
    ('Italy, Germany & France', r'serie a|italy|italian|juventus|milan|inter|napoli|roma|bundesliga|germany|german|bayern|dortmund|ligue 1|france|french|psg|paris'),
    ('Managers & mixed bag', r'.'),
]
e = html.escape
ROUNDS_ES = {'Premier League & England': 'Premier League e Inglaterra', 'La Liga & Spain': 'LaLiga y España', 'World Cup & Euros': 'Mundiales y Eurocopas',
             'Champions League & Europe': 'Champions y Europa', 'Italy, Germany & France': 'Italia, Alemania y Francia', 'Managers & mixed bag': 'Entrenadores y variado'}


def questions():
    today = datetime.now(ZoneInfo('Europe/Amsterdam')).date().isoformat()
    out, seen = [], set()
    for f in sorted(glob.glob(os.path.join(ROOT, 'daily', '2*.json')), reverse=True):
        if os.path.basename(f)[:-5] >= today:
            continue
        d = json.load(open(f, encoding='utf-8'))
        out += d['questions'] if isinstance(d, dict) else d
    out += json.load(open(os.path.join(ROOT, 'duel', 'bank.json'), encoding='utf-8'))
    good = []
    for q in out:
        key = q['prompt'].strip().lower()
        if key in seen or not q.get('answers') or len(q['answers']) > 40:
            continue
        seen.add(key)
        good.append(q)
    return good


ROUNDS_PT = {'Premier League & England': 'Premier League e Inglaterra', 'La Liga & Spain': 'LaLiga e Espanha', 'World Cup & Euros': 'Copas do Mundo e Eurocopas',
             'Champions League & Europe': 'Champions e Europa', 'Italy, Germany & France': 'Itália, Alemanha e França', 'Managers & mixed bag': 'Técnicos e variadas'}
# the Spanish page, turned into Brazilian Portuguese (same layout; the questions come from the _pt fields)
PT_TEXT = [
    ('<html lang="es">', '<html lang="pt-BR">'),
    ('preguntas de fútbol con respuestas | Unicorner', 'perguntas de futebol com respostas | Unicorner'),
    ('preguntas de fútbol con todas las respuestas válidas, en', 'perguntas de futebol com todas as respostas válidas, em'),
    ('rondas: LaLiga, Premier League, Mundiales, Champions y más. Para un quiz con amigos.', 'rodadas: Premier League, LaLiga, Copas do Mundo, Champions e mais. Para um quiz com amigos.'),
    ('https://unicornergame.lol/es/preguntas-futbol/">\n', 'https://unicornergame.lol/pt/perguntas-futebol/">\n'),
    ('href="/es/">', 'href="/pt/">'),
    ('trivia de fútbol diaria y gratis ▶ juega ya', 'quiz diário e grátis de futebol ▶ jogue agora'),
    ('<h1>Preguntas de fútbol con respuestas</h1>', '<h1>Perguntas de futebol com respostas</h1>'),
    ('preguntas de fútbol en', 'perguntas de futebol em'),
    ('rondas, sacadas de partidas reales de Unicorner. Cada pregunta tiene muchas respuestas correctas, así que es perfecto para una fiesta, el bar o un viaje largo en coche.', 'rodadas, tiradas de jogos reais do Unicorner. Cada pergunta tem muitas respostas certas, então é perfeito para uma festa, o bar ou uma viagem longa de carro.'),
    ('<b>Cómo jugar con amigos:</b> lee una pregunta en voz alta y id por turnos. Cada uno dice una respuesta válida, sin repetir. Si fallas o te quedas en blanco 5 segundos, quedas eliminado. El último en pie gana la ronda. Punto extra por un <b>«Qué chicharro»</b> (en rojo): una respuesta que casi a nadie se le ocurre.',
     '<b>Como jogar com amigos:</b> leia uma pergunta em voz alta e vão se revezando. Cada um diz uma resposta válida, sem repetir. Errou ou travou por 5 segundos, está fora. O último que sobrar vence a rodada. Ponto extra por um <b>Golaço</b> (em vermelho): uma resposta em que quase ninguém pensa.'),
    ('Juega el partido de hoy ▶', 'Jogar o jogo de hoje ▶'),
    ('Añadimos preguntas nuevas a medida que Unicorner crece. ¿Quieres las respuestas de ayer? Mira las <a href="/es/respuestas/">respuestas anteriores</a>. <a href="/pt/">Volver a Unicorner</a>',
     'Adicionamos perguntas novas conforme o Unicorner cresce. Quer as respostas anteriores? Veja o <a href="/pt/perguntas/">arquivo de perguntas</a>. <a href="/pt/">Voltar ao Unicorner</a>'),
    ('¿Sabes de fútbol? Cinco preguntas nuevas cada día.', 'Entende de bola? Cinco perguntas novas todo dia.'),
    ('>Jugar ▶<', '>Jogar ▶<'),
]
ALT = ('<link rel="alternate" hreflang="es" href="https://unicornergame.lol/es/preguntas-futbol/">',
       '<link rel="alternate" hreflang="es" href="https://unicornergame.lol/es/preguntas-futbol/"><link rel="alternate" hreflang="pt-BR" href="https://unicornergame.lol/pt/perguntas-futebol/"><link rel="alternate" hreflang="x-default" href="https://unicornergame.lol/football-trivia-questions/">')


def main():
    for lang in ('en', 'es', 'pt'):
        build(lang)


def more_links(lang):
    """Links to the topic quizzes and today's games, so this page passes readers (and search engines) on."""
    import build_quiz_pages as QP
    h = {'en': ('More football quizzes', "Today's football games"),
         'es': ('Más quizzes de fútbol', 'Los juegos de fútbol de hoy'),
         'pt': ('Mais quizzes de futebol', 'Os jogos de futebol de hoje')}[lang]
    pre = QP.PRE[lang]
    quiz = [(f'{pre}/{QP.HUB[lang]}/', QP.T[lang]['hub_h1'])] + [(f'{pre}/{per[lang][0]}/', per[lang][1]) for _, _, per in QP.TOPICS]
    games = [('/duel.html' if g == 'duel.html' else f'{pre}/{g}', nm) for g, nm, _ in QP.GAMES[lang]]
    a = lambda xs: ' · '.join(f'<a href="{u}">{html.escape(t)}</a>' for u, t in xs)
    return f'<h2 class="more-h">{h[0]}</h2><p class="more">{a(quiz)}</p><h2 class="more-h">{h[1]}</h2><p class="more">{a(games)}</p>'


def build(lang):
    es = lang != 'en'
    more = more_links(lang)
    sx = '_pt' if lang == 'pt' else '_es'
    qs = questions()
    if es:
        qs = [q for q in qs if q.get('prompt' + sx)]
    rounds, used = [], set()
    for name, pat in ROUNDS:
        rx = re.compile(pat, re.I)
        pick = [q for q in qs if id(q) not in used and (rx.search(q['prompt']) or (name.startswith('Managers') and q.get('answer_type') == 'manager'))]
        if name.startswith('Managers'):
            pick.sort(key=lambda q: q.get('answer_type') != 'manager')
        pick = pick[:PER_ROUND]
        used.update(id(q) for q in pick)
        if pick:
            rounds.append((name, pick))
    n = 0
    parts, toc = [], []
    for r, (name, pick) in enumerate(rounds, 1):
        slug = f'round-{r}'
        nm = (ROUNDS_PT if lang == 'pt' else ROUNDS_ES)[name] if es else name
        rl = ('Rodada' if lang == 'pt' else 'Ronda') if es else 'Round'
        toc.append(f'<a href="#{slug}">{rl} {r}: {e(nm)}</a>')
        parts.append(f'<section id="{slug}"><h2>{rl} {r}: {e(nm)}</h2>')
        for q in pick:
            n += 1
            ans = sorted(q['answers'], key=lambda a: (-(a.get('fame') or 3), a['name']))
            st = (q.get('subtitle' + sx) or q.get('subtitle')) if es else q.get('subtitle')
            sub = f'<p class="sub">{e(st)}</p>' if st else ''
            names = ''.join(f'<li class="{TIERS.get(a.get("fame"), "v")}">{e((a.get("name" + sx) if es else None) or a["name"])}</li>' for a in ans)
            pr = q['prompt' + sx] if es else q['prompt']
            show = (f'Ver as {len(ans)} respostas' if lang == 'pt' else f'Ver las {len(ans)} respuestas') if es else f'Show the {len(ans)} answers'
            parts.append(f'<article class="q"><h3><span>{n}</span> {e(pr)}</h3>{sub}'
                         f'<details><summary>{show}</summary><ul>{names}</ul></details></article>')
        parts.append('</section>')
    if es:
        page = f'''<!doctype html>
    <html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>{n} preguntas de fútbol con respuestas | Unicorner</title>
    <meta name="description" content="{n} preguntas de fútbol con todas las respuestas válidas, en {len(rounds)} rondas: LaLiga, Premier League, Mundiales, Champions y más. Para un quiz con amigos.">
    <link rel="canonical" href="https://unicornergame.lol/es/preguntas-futbol/">
    <link rel="alternate" hreflang="en" href="https://unicornergame.lol/football-trivia-questions/"><link rel="alternate" hreflang="es" href="https://unicornergame.lol/es/preguntas-futbol/">
    <link rel="icon" href="/favicon-32.png" sizes="32x32">
    <link rel="stylesheet" href="/fonts/fonts.css">
    <style>
    *{{box-sizing:border-box}}body{{margin:0;background:#1d1a2b;color:#f3ead2;font:500 16px/1.5 Barlow,system-ui,sans-serif}}
    main{{max-width:760px;margin:0 auto;padding:24px 16px 48px}}a{{color:#f2c230}}
    h1{{font:400 42px/1 'Jersey 15',monospace;margin:0 0 10px;color:#f2c230;text-shadow:3px 3px 0 #1d1a2b}}
    .lead{{color:#e9dfc2;margin:0 0 10px}}.how{{background:#1d4486;border:2px solid #1d1a2b;padding:10px 14px;margin:0 0 16px;font-size:15px}}
    .how b{{color:#f2c230}}.play{{display:inline-block;margin:0 0 16px;padding:12px 18px;background:#2f9a62;color:#fbf6e8;border:3px solid #1d1a2b;box-shadow:0 4px 0 #1d1a2b;font:400 24px/1 'Jersey 15',monospace;text-decoration:none}}
    nav{{display:grid;gap:4px;font:19px VT323,monospace;margin:0 0 10px}}
    .more-h{{font:400 28px/1.1 'Jersey 15',monospace;margin:28px 0 8px;color:#fff}}.more{{line-height:2}}
    h2{{font:400 30px/1 'Jersey 15',monospace;margin:28px 0 10px;padding:8px 12px;background:#c8473b;color:#fff;border:3px solid #1d1a2b}}
    .q{{background:#fbf6e8;color:#1d1a2b;border:3px solid #1d1a2b;box-shadow:4px 4px 0 rgba(0,0,0,.4);padding:12px 14px;margin:0 0 12px}}
    .q h3{{margin:0;font:700 18px/1.3 Barlow,sans-serif}}.q h3 span{{font:400 20px 'Jersey 15',monospace;background:#f2c230;padding:0 6px;margin-right:4px}}
    .sub{{margin:2px 0 0;color:#5d566b;font-size:14px}}
    summary{{cursor:pointer;margin-top:8px;font:18px VT323,monospace;color:#c8473b}}
    ul{{display:flex;flex-wrap:wrap;gap:4px;list-style:none;margin:8px 0 0;padding:0}}li{{font-size:14px;padding:1px 7px;border:2px solid #1d1a2b;background:#fff}}
    li.s{{background:#c8473b;color:#fff}}li.b{{background:#ff6fb5}}li.v{{background:#c9b8ff}}
    footer{{margin-top:30px;color:#e9dfc2;font-size:14px}}
    .hero{{position:relative;display:flex;align-items:center;gap:14px;margin:-24px -16px 18px;padding:22px 16px;background:linear-gradient(rgba(27,21,48,.35),#1d1a2b),url(/bg/floodlit-wide.webp) center/cover;border-bottom:3px solid #1d1a2b;text-decoration:none}}.hero img{{width:72px;height:72px;image-rendering:pixelated;border:3px solid #1d1a2b;background:#fbf6e8}}.hero b{{font:400 34px/1 'Jersey 15',monospace;color:#f2c230;text-shadow:3px 3px 0 #1d1a2b}}.hero small{{display:block;font:18px VT323,monospace;color:#fff}}.bar{{position:sticky;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:10px;margin:24px -16px -48px;padding:10px 16px;background:#fbf6e8;color:#1d1a2b;border-top:3px solid #1d1a2b;font:700 15px Barlow,sans-serif}}.bar .play{{white-space:nowrap;margin:0;font-size:20px;padding:8px 14px}}</style></head><body><main>
    <a class="hero" href="/es/"><img src="/favicon-512.png" alt="Unicorner"><span><b>Unicorner</b><small>trivia de fútbol diaria y gratis ▶ juega ya</small></span></a>
    <h1>Preguntas de fútbol con respuestas</h1>
    <p class="lead">{n} preguntas de fútbol en {len(rounds)} rondas, sacadas de partidas reales de Unicorner. Cada pregunta tiene muchas respuestas correctas, así que es perfecto para una fiesta, el bar o un viaje largo en coche.</p>
    <p class="how"><b>Cómo jugar con amigos:</b> lee una pregunta en voz alta y id por turnos. Cada uno dice una respuesta válida, sin repetir. Si fallas o te quedas en blanco 5 segundos, quedas eliminado. El último en pie gana la ronda. Punto extra por un <b>«Qué chicharro»</b> (en rojo): una respuesta que casi a nadie se le ocurre.</p>
    <a class="play" href="/es/">Juega el partido de hoy ▶</a>
    <nav>{''.join(toc)}</nav>
    {''.join(parts)}
    {more}
    <footer>Añadimos preguntas nuevas a medida que Unicorner crece. ¿Quieres las respuestas de ayer? Mira las <a href="/es/respuestas/">respuestas anteriores</a>. <a href="/es/">Volver a Unicorner</a></footer>
    <div class="bar"><span>¿Sabes de fútbol? Cinco preguntas nuevas cada día.</span><a class="play" href="/es/">Jugar ▶</a></div>
    </main></body></html>
    '''
    else:
        page = f'''<!doctype html>
    <html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>{n} football trivia questions and answers | Unicorner</title>
    <meta name="description" content="{n} football quiz questions with every valid answer, in {len(rounds)} rounds: Premier League, La Liga, World Cup, Champions League and more. Perfect for a pub quiz.">
    <link rel="canonical" href="https://unicornergame.lol/football-trivia-questions/">
    <link rel="alternate" hreflang="en" href="https://unicornergame.lol/football-trivia-questions/"><link rel="alternate" hreflang="es" href="https://unicornergame.lol/es/preguntas-futbol/">
    <link rel="icon" href="/favicon-32.png" sizes="32x32">
    <link rel="stylesheet" href="/fonts/fonts.css">
    <style>
    *{{box-sizing:border-box}}body{{margin:0;background:#1d1a2b;color:#f3ead2;font:500 16px/1.5 Barlow,system-ui,sans-serif}}
    main{{max-width:760px;margin:0 auto;padding:24px 16px 48px}}a{{color:#f2c230}}
    h1{{font:400 42px/1 'Jersey 15',monospace;margin:0 0 10px;color:#f2c230;text-shadow:3px 3px 0 #1d1a2b}}
    .lead{{color:#e9dfc2;margin:0 0 10px}}.how{{background:#1d4486;border:2px solid #1d1a2b;padding:10px 14px;margin:0 0 16px;font-size:15px}}
    .how b{{color:#f2c230}}.play{{display:inline-block;margin:0 0 16px;padding:12px 18px;background:#2f9a62;color:#fbf6e8;border:3px solid #1d1a2b;box-shadow:0 4px 0 #1d1a2b;font:400 24px/1 'Jersey 15',monospace;text-decoration:none}}
    nav{{display:grid;gap:4px;font:19px VT323,monospace;margin:0 0 10px}}
    .more-h{{font:400 28px/1.1 'Jersey 15',monospace;margin:28px 0 8px;color:#fff}}.more{{line-height:2}}
    h2{{font:400 30px/1 'Jersey 15',monospace;margin:28px 0 10px;padding:8px 12px;background:#c8473b;color:#fff;border:3px solid #1d1a2b}}
    .q{{background:#fbf6e8;color:#1d1a2b;border:3px solid #1d1a2b;box-shadow:4px 4px 0 rgba(0,0,0,.4);padding:12px 14px;margin:0 0 12px}}
    .q h3{{margin:0;font:700 18px/1.3 Barlow,sans-serif}}.q h3 span{{font:400 20px 'Jersey 15',monospace;background:#f2c230;padding:0 6px;margin-right:4px}}
    .sub{{margin:2px 0 0;color:#5d566b;font-size:14px}}
    summary{{cursor:pointer;margin-top:8px;font:18px VT323,monospace;color:#c8473b}}
    ul{{display:flex;flex-wrap:wrap;gap:4px;list-style:none;margin:8px 0 0;padding:0}}li{{font-size:14px;padding:1px 7px;border:2px solid #1d1a2b;background:#fff}}
    li.s{{background:#c8473b;color:#fff}}li.b{{background:#ff6fb5}}li.v{{background:#c9b8ff}}
    footer{{margin-top:30px;color:#e9dfc2;font-size:14px}}
    .hero{{position:relative;display:flex;align-items:center;gap:14px;margin:-24px -16px 18px;padding:22px 16px;background:linear-gradient(rgba(27,21,48,.35),#1d1a2b),url(/bg/floodlit-wide.webp) center/cover;border-bottom:3px solid #1d1a2b;text-decoration:none}}.hero img{{width:72px;height:72px;image-rendering:pixelated;border:3px solid #1d1a2b;background:#fbf6e8}}.hero b{{font:400 34px/1 'Jersey 15',monospace;color:#f2c230;text-shadow:3px 3px 0 #1d1a2b}}.hero small{{display:block;font:18px VT323,monospace;color:#fff}}.bar{{position:sticky;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:10px;margin:24px -16px -48px;padding:10px 16px;background:#fbf6e8;color:#1d1a2b;border-top:3px solid #1d1a2b;font:700 15px Barlow,sans-serif}}.bar .play{{white-space:nowrap;margin:0;font-size:20px;padding:8px 14px}}</style></head><body><main>
    <a class="hero" href="/"><img src="/favicon-512.png" alt="Unicorner"><span><b>Unicorner</b><small>free daily football trivia ▶ play now</small></span></a>
    <h1>Football trivia questions and answers</h1>
    <p class="lead">{n} football quiz questions in {len(rounds)} rounds, made from real Unicorner games. Every question has many correct answers, so it's perfect for a party, the pub or a long car journey.</p>
    <p class="how"><b>How to play with friends:</b> read a question out loud and go round the group. Everyone names one valid answer, no repeats. Get it wrong or freeze for 5 seconds and you're out. Last one standing wins the round. Bonus point for a <b>Screamer</b> (red): an answer almost nobody thinks of.</p>
    <a class="play" href="/">Play today's daily game ▶</a>
    <nav>{''.join(toc)}</nav>
    {''.join(parts)}
    {more}
    <footer>New questions are added as Unicorner grows. Want yesterday's answers? See <a href="/answers/">past answers</a>. <a href="/">Back to Unicorner</a></footer>
    <div class="bar"><span>Think you know ball? Five new questions every day.</span><a class="play" href="/">Play ▶</a></div>
    </main></body></html>
    '''
    page = page.replace(ALT[0], ALT[1])
    if lang == 'pt':
        alts = page[page.index('<link rel="alternate"'):]
        alts = alts[:alts.index('\n')]
        page = page.replace(alts, '@@ALTS@@')
        for a, b in PT_TEXT:
            if a not in page:
                raise SystemExit(f'build_trivia: Portuguese text not found: {a[:60]}')
            page = page.replace(a, b)
        page = page.replace('@@ALTS@@', alts)
    out = os.path.join(ROOT, 'pt', 'perguntas-futebol') if lang == 'pt' else os.path.join(ROOT, 'es', 'preguntas-futbol') if es else os.path.join(ROOT, 'football-trivia-questions')
    os.makedirs(out, exist_ok=True)
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(page)
    if es:
        sm = os.path.join(ROOT, 'sitemap.xml')
        t = open(sm, encoding='utf-8').read()
        loc = 'https://unicornergame.lol/pt/perguntas-futebol/' if lang == 'pt' else 'https://unicornergame.lol/es/preguntas-futbol/'
        if f'<loc>{loc}</loc>' not in t:
            t = t.replace('</urlset>', f'  <url>\n    <loc>{loc}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>\n</urlset>')
            open(sm, 'w', encoding='utf-8').write(t)


if __name__ == '__main__':
    main()
    import add_gtag  # Google tag on every page, regenerated ones included
    add_gtag.main()
