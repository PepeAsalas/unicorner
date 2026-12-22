#!/usr/bin/env python3
"""Build answers/index.html (English) and es/respuestas/index.html (Spanish): the questions and every valid answer from the last 7 finished days.

Only past days (Amsterdam time) are ever published, never today's game. Run daily by the Upkeep
workflow after midnight; it also adds the page to sitemap.xml with today's date.
"""
import html
import json
import os
import re
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DAYS = 7
TIERS = {6: 'Tap-in', 5: 'Tap-in', 4: 'Header', 3: 'Volley', 2: 'Bicycle kick', 1: 'Screamer'}
TIER_ORDER = ['Screamer', 'Bicycle kick', 'Volley', 'Header', 'Tap-in']
TIER_CLASS = {'Screamer': 's', 'Bicycle kick': 'b', 'Volley': 'v', 'Header': 'h', 'Tap-in': 't'}
e = html.escape
TIER_ES = {'Screamer': 'Qué chicharro', 'Bicycle kick': 'Chilena', 'Volley': 'Volea', 'Header': 'Remate', 'Tap-in': 'Empujarla'}
DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']


def fecha(d, weekday=True, year=True):
    t = f'{d.day} de {(MESES_PT if PT else MESES)[d.month - 1]}' + (f' de {d.year}' if year else '')
    return ((DIAS_PT if PT else DIAS)[d.weekday()].capitalize() + (', ' if PT else ' ') + t) if weekday else t


PT = False  # set while building the Portuguese page (it reuses the Spanish layout)
TIER_PT = {'Screamer': 'Golaço', 'Bicycle kick': 'Bicicleta', 'Volley': 'Voleio', 'Header': 'Cabeçada', 'Tap-in': 'Empurrãozinho'}
DIAS_PT = ['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado', 'domingo']
MESES_PT = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']


def tx(q, k, es):
    if es and PT:
        return q.get(k + '_pt') or q.get(k) or ''
    return (q.get(k + '_es') or q.get(k) or '') if es else (q.get(k) or '')


def load(day):
    p = os.path.join(ROOT, 'daily', f'{day.isoformat()}.json')
    if not os.path.exists(p):
        return None
    d = json.load(open(p, encoding='utf-8'))
    return d['questions'] if isinstance(d, dict) else d


def day_html(day, qs, es=False):
    nice = fecha(day) if es else day.strftime('%A %-d %B %Y')
    out = [f'<section class="day" id="{day.isoformat()}"><h2>{e(nice)}</h2>']
    for i, q in enumerate(qs, 1):
        groups = {}
        for a in q['answers']:
            groups.setdefault(TIERS.get(a.get('fame'), 'Volley'), []).append((a.get('name_pt' if PT else 'name_es') if es else None) or a['name'])
        sub = f'<p class="sub">{e(tx(q, "subtitle", es))}</p>' if q.get('subtitle') else ''
        out.append(f'<article class="q"><h3><span>{"P" if es else "Q"}{i}</span> {e(tx(q, "prompt", es))}</h3>{sub}'
                   f'<p class="n">{len(q["answers"])} {("respostas válidas" if PT else "respuestas válidas") if es else "valid answers"}</p>')
        for t in TIER_ORDER:
            names = sorted(groups.get(t, []))
            if names:
                out.append(f'<p class="tier {TIER_CLASS[t]}"><b>{(TIER_PT if PT else TIER_ES)[t] if es else t}</b> {", ".join(e(n) for n in names)}</p>')
        out.append('</article>')
    out.append('</section>')
    return '\n'.join(out)


def build(days, es):
    latest = days[0][0]
    prompts = ' '.join(tx(q, 'prompt', es).rstrip('.?') + '?' for q in days[0][1])
    topics = ', '.join(tx(q, 'prompt', es).rstrip('.?') for q in days[0][1][:2])
    if len(topics) > 70:
        topics = topics[:67].rsplit(' ', 1)[0] + '…'
    body = '\n'.join(day_html(d, q, es) for d, q in days)
    nav = ' · '.join(f'<a href="#{d.isoformat()}">{((DIAS_PT if PT else DIAS)[d.weekday()][:3] + " " + str(d.day)) if es else d.strftime("%a %-d %b")}</a>' for d, _ in days)
    page = (es_page if es else en_page)(latest, topics, prompts, days, body, nav)
    page = page.replace('<link rel="alternate" hreflang="es" href="https://unicornergame.lol/es/respuestas/">',
                        '<link rel="alternate" hreflang="es" href="https://unicornergame.lol/es/respuestas/"><link rel="alternate" hreflang="pt-BR" href="https://unicornergame.lol/pt/respostas/">')
    if PT:
        for a, b in PT_TEXT:
            if a not in page and a not in OPTIONAL_PT:
                raise SystemExit(f'build_answers: Portuguese text not found: {a[:60]}')
            page = page.replace(a, b)
    out = os.path.join(ROOT, 'pt', 'respostas') if PT else os.path.join(ROOT, 'es', 'respuestas') if es else os.path.join(ROOT, 'answers')
    os.makedirs(out, exist_ok=True)
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(page)





def clip(t, n=155):
    """Search results cut descriptions at about 155 characters: end on a whole word instead."""
    t = ' '.join(t.split())
    if len(t) <= n:
        return t
    t = t[:n - 1].rsplit(' ', 1)[0].rstrip(' ,;:.?')
    return t + '…'

def en_page(latest, topics, prompts, days, body, nav):
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Unicorner Answers ({latest.strftime("%-d %B %Y")}): All 5 Questions</title>
<meta name="description" content="{e(clip(f'Unicorner answers for {latest.strftime("%-d %B")}, every valid one for all five questions: {prompts}'))}">
<link rel="canonical" href="https://unicornergame.lol/answers/">
<link rel="alternate" hreflang="en" href="https://unicornergame.lol/answers/"><link rel="alternate" hreflang="es" href="https://unicornergame.lol/es/respuestas/">
<link rel="icon" href="/favicon-32.png" sizes="32x32">
<link rel="stylesheet" href="/fonts/fonts.css">
<style>
*{{box-sizing:border-box}}body{{margin:0;background:#1d1a2b;color:#f3ead2;font:500 16px/1.5 Barlow,system-ui,sans-serif}}
main{{max-width:760px;margin:0 auto;padding:24px 16px 48px}}a{{color:#f2c230}}
h1{{font:400 44px/1 'Jersey 15',monospace;margin:0 0 8px;color:#f2c230;text-shadow:3px 3px 0 #1d1a2b}}
.lead{{color:#e9dfc2;margin:0 0 16px}}.play{{display:inline-block;margin:0 0 18px;padding:12px 18px;background:#217a4b;color:#fbf6e8;border:3px solid #1d1a2b;box-shadow:0 4px 0 #1d1a2b;font:400 24px/1 'Jersey 15',monospace;text-decoration:none}}
nav{{font:18px VT323,monospace;margin:0 0 20px}}
.day h2{{font:400 30px/1 'Jersey 15',monospace;margin:28px 0 10px;padding:8px 12px;background:#c8473b;color:#fff;border:3px solid #1d1a2b}}
.q{{background:#fbf6e8;color:#1d1a2b;border:3px solid #1d1a2b;box-shadow:4px 4px 0 rgba(0,0,0,.4);padding:12px 14px;margin:0 0 12px}}
.q h3{{margin:0;font:700 18px/1.3 Barlow,sans-serif}}.q h3 span{{font:400 20px 'Jersey 15',monospace;background:#f2c230;padding:0 6px;margin-right:4px}}
.sub{{margin:2px 0 0;color:#5d566b;font-size:14px}}.n{{margin:6px 0;font:17px VT323,monospace;color:#5d566b}}
.tier{{margin:4px 0;font-size:15px}}.tier b{{display:inline-block;min-width:96px;font:400 15px VT323,monospace;padding:0 6px;margin-right:6px;border:2px solid #1d1a2b;color:#fff}}
.s b{{background:#c8473b}}.b b{{background:#ff8cc4;color:#1d1a2b}}.v b{{background:#7c4dff}}.h b{{background:#217a4b}}.t b{{background:#6b6878}}
footer{{margin-top:30px;color:#e9dfc2;font-size:14px}}
.hero{{position:relative;display:flex;align-items:center;gap:14px;margin:-24px -16px 18px;padding:22px 16px;background:linear-gradient(rgba(27,21,48,.35),#1d1a2b),url(/bg/floodlit-wide.webp) center/cover;border-bottom:3px solid #1d1a2b;text-decoration:none}}.hero img{{width:72px;height:72px;image-rendering:pixelated;border:3px solid #1d1a2b;background:#fbf6e8}}.hero b{{font:400 34px/1 'Jersey 15',monospace;color:#f2c230;text-shadow:3px 3px 0 #1d1a2b}}.hero small{{display:block;font:18px VT323,monospace;color:#fff}}.bar{{position:sticky;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:10px;margin:24px -16px -48px;padding:10px 16px;background:#fbf6e8;color:#1d1a2b;border-top:3px solid #1d1a2b;font:700 15px Barlow,sans-serif}}.bar .play{{white-space:nowrap;margin:0;font-size:20px;padding:8px 14px}}</style></head><body><main>
<a class="hero" href="/"><img src="/favicon-512.png" alt="Unicorner"><span><b>Unicorner</b><small>free daily football trivia ▶ play now</small></span></a>
<h1>Unicorner answers</h1>
<p class="lead">Every valid answer to the last {len(days)} days of Unicorner, the free daily football trivia game. Rarer answers score more: a Screamer is an answer almost nobody gives.</p>
<a class="play" href="/">Play today's game ▶</a>
<nav>{nav}</nav>
{body}
<footer>Today's answers appear here after midnight (Amsterdam time). Older questions: <a href="/questions/">question archive</a>. <a href="/">Back to Unicorner</a></footer>
<div class="bar"><span>Think you know ball? Five new questions every day.</span><a class="play" href="/">Play ▶</a></div>
</main></body></html>
'''


# bits of the description that the 155-character clip may cut off
OPTIONAL_PT = {'Cada respuesta válida de los últimos', 'días del juego diario de preguntas de fútbol.">', ' días.">'}
PT_TEXT = [
    ('<html lang="es">', '<html lang="pt-BR">'),
    ('<title>Respuestas de Unicorner', '<title>Respostas do Unicorner'),
    ('content="Todas las respuestas de Unicorner del', 'content="Todas as respostas do Unicorner de'),
    ('Cada respuesta válida de los últimos', 'Cada resposta válida dos últimos'),
    ('días del juego diario de preguntas de fútbol.">', 'dias do quiz diário de futebol.">'),
    (' días.">', ' dias.">'),
    ('<title>Respostas do Unicorner del ', '<title>Respostas do Unicorner de '),
    ('<link rel="canonical" href="https://unicornergame.lol/es/respuestas/">', '<link rel="canonical" href="https://unicornergame.lol/pt/respostas/">'),
    ('href="/es/">', 'href="/pt/">'),
    ('trivia de fútbol diaria y gratis ▶ juega ya', 'quiz diário e grátis de futebol ▶ jogue agora'),
    ('<h1>Respuestas de Unicorner</h1>', '<h1>Respostas do Unicorner</h1>'),
    ('Todas las respuestas válidas de los últimos', 'Todas as respostas válidas dos últimos'),
    ('días de Unicorner, el juego diario y gratis de preguntas de fútbol. Las respuestas más raras puntúan más: un «Qué chicharro» es una respuesta que casi nadie da.',
     'dias do Unicorner, o quiz diário e grátis de futebol. Respostas mais raras valem mais: um Golaço é uma resposta que quase ninguém dá.'),
    ('Juega el partido de hoy ▶', 'Jogar o jogo de hoje ▶'),
    ('Las respuestas de hoy aparecen aquí después de medianoche (hora de Madrid). Preguntas anteriores: <a href="/es/preguntas/">archivo de preguntas</a>.',
     'As respostas de hoje aparecem aqui depois da meia-noite (horário de Amsterdã). Perguntas anteriores: <a href="/pt/perguntas/">arquivo de perguntas</a>.'),
    ('Volver a Unicorner', 'Voltar ao Unicorner'),
    ('¿Sabes de fútbol? Cinco preguntas nuevas cada día.', 'Entende de bola? Cinco perguntas novas todo dia.'),
    ('>Jugar ▶<', '>Jogar ▶<'),
]


def es_page(latest, topics, prompts, days, body, nav):
    return f'''<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Respuestas de Unicorner del {fecha(latest, False)}</title>
<meta name="description" content="{e(clip(f'Todas las respuestas de Unicorner del {fecha(latest, False, False)}: {prompts} Cada respuesta válida de los últimos {len(days)} días.'))}">
<link rel="canonical" href="https://unicornergame.lol/es/respuestas/">
<link rel="alternate" hreflang="en" href="https://unicornergame.lol/answers/"><link rel="alternate" hreflang="es" href="https://unicornergame.lol/es/respuestas/">
<link rel="icon" href="/favicon-32.png" sizes="32x32">
<link rel="stylesheet" href="/fonts/fonts.css">
<style>
*{{box-sizing:border-box}}body{{margin:0;background:#1d1a2b;color:#f3ead2;font:500 16px/1.5 Barlow,system-ui,sans-serif}}
main{{max-width:760px;margin:0 auto;padding:24px 16px 48px}}a{{color:#f2c230}}
h1{{font:400 44px/1 'Jersey 15',monospace;margin:0 0 8px;color:#f2c230;text-shadow:3px 3px 0 #1d1a2b}}
.lead{{color:#e9dfc2;margin:0 0 16px}}.play{{display:inline-block;margin:0 0 18px;padding:12px 18px;background:#217a4b;color:#fbf6e8;border:3px solid #1d1a2b;box-shadow:0 4px 0 #1d1a2b;font:400 24px/1 'Jersey 15',monospace;text-decoration:none}}
nav{{font:18px VT323,monospace;margin:0 0 20px}}
.day h2{{font:400 30px/1 'Jersey 15',monospace;margin:28px 0 10px;padding:8px 12px;background:#c8473b;color:#fff;border:3px solid #1d1a2b}}
.q{{background:#fbf6e8;color:#1d1a2b;border:3px solid #1d1a2b;box-shadow:4px 4px 0 rgba(0,0,0,.4);padding:12px 14px;margin:0 0 12px}}
.q h3{{margin:0;font:700 18px/1.3 Barlow,sans-serif}}.q h3 span{{font:400 20px 'Jersey 15',monospace;background:#f2c230;padding:0 6px;margin-right:4px}}
.sub{{margin:2px 0 0;color:#5d566b;font-size:14px}}.n{{margin:6px 0;font:17px VT323,monospace;color:#5d566b}}
.tier{{margin:4px 0;font-size:15px}}.tier b{{display:inline-block;min-width:96px;font:400 15px VT323,monospace;padding:0 6px;margin-right:6px;border:2px solid #1d1a2b;color:#fff}}
.s b{{background:#c8473b}}.b b{{background:#ff8cc4;color:#1d1a2b}}.v b{{background:#7c4dff}}.h b{{background:#217a4b}}.t b{{background:#6b6878}}
footer{{margin-top:30px;color:#e9dfc2;font-size:14px}}
.hero{{position:relative;display:flex;align-items:center;gap:14px;margin:-24px -16px 18px;padding:22px 16px;background:linear-gradient(rgba(27,21,48,.35),#1d1a2b),url(/bg/floodlit-wide.webp) center/cover;border-bottom:3px solid #1d1a2b;text-decoration:none}}.hero img{{width:72px;height:72px;image-rendering:pixelated;border:3px solid #1d1a2b;background:#fbf6e8}}.hero b{{font:400 34px/1 'Jersey 15',monospace;color:#f2c230;text-shadow:3px 3px 0 #1d1a2b}}.hero small{{display:block;font:18px VT323,monospace;color:#fff}}.bar{{position:sticky;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:10px;margin:24px -16px -48px;padding:10px 16px;background:#fbf6e8;color:#1d1a2b;border-top:3px solid #1d1a2b;font:700 15px Barlow,sans-serif}}.bar .play{{white-space:nowrap;margin:0;font-size:20px;padding:8px 14px}}</style></head><body><main>
<a class="hero" href="/es/"><img src="/favicon-512.png" alt="Unicorner"><span><b>Unicorner</b><small>trivia de fútbol diaria y gratis ▶ juega ya</small></span></a>
<h1>Respuestas de Unicorner</h1>
<p class="lead">Todas las respuestas válidas de los últimos {len(days)} días de Unicorner, el juego diario y gratis de preguntas de fútbol. Las respuestas más raras puntúan más: un «Qué chicharro» es una respuesta que casi nadie da.</p>
<a class="play" href="/es/">Juega el partido de hoy ▶</a>
<nav>{nav}</nav>
{body}
<footer>Las respuestas de hoy aparecen aquí después de medianoche (hora de Madrid). Preguntas anteriores: <a href="/es/preguntas/">archivo de preguntas</a>. <a href="/es/">Volver a Unicorner</a></footer>
<div class="bar"><span>¿Sabes de fútbol? Cinco preguntas nuevas cada día.</span><a class="play" href="/es/">Jugar ▶</a></div>
</main></body></html>
'''



def main():
    today = datetime.now(ZoneInfo('Europe/Amsterdam')).date()
    days = [(d, load(d)) for d in (today - timedelta(n) for n in range(1, DAYS + 1))]
    days = [(d, q) for d, q in days if q]
    if not days:
        return
    global PT
    for es in (False, True):
        build(days, es)
    PT = True
    build(days, True)
    PT = False

    sm = os.path.join(ROOT, 'sitemap.xml')
    s = open(sm, encoding='utf-8').read()
    entry = (f'  <url>\n    <loc>https://unicornergame.lol/answers/</loc>\n    <lastmod>{today.isoformat()}</lastmod>\n'
             f'    <changefreq>daily</changefreq>\n    <priority>0.7</priority>\n  </url>\n')
    if '/answers/</loc>' in s:
        s = re.sub(r'(<loc>https://unicornergame\.lol/answers/</loc>\s*<lastmod>)[^<]*', r'\g<1>' + today.isoformat(), s)
    else:
        s = s.replace('</urlset>', entry + '</urlset>')
    for loc in ('https://unicornergame.lol/es/respuestas/', 'https://unicornergame.lol/pt/respostas/'):
        if f'<loc>{loc}</loc>' in s:
            s = re.sub(r'(<loc>' + re.escape(loc) + r'</loc>\s*<lastmod>)[^<]*', r'\g<1>' + today.isoformat(), s)
        else:
            s = s.replace('</urlset>', f'  <url>\n    <loc>{loc}</loc>\n    <lastmod>{today.isoformat()}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.7</priority>\n  </url>\n</urlset>')
    open(sm, 'w', encoding='utf-8').write(s)


if __name__ == '__main__':
    main()
    import add_gtag  # Google tag on every page, regenerated ones included
    add_gtag.main()
