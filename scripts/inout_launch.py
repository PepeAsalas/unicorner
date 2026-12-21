"""In or Out launch day (26 December 2026): open the game to search engines.

Run once, on launch day, from the repo root, then rebuild:
    python3 scripts/inout_launch.py && python3 scripts/build_es.py

It is safe to run twice (each step checks whether it was already done):
  1. inout.html loses its noindex (the Spanish and Portuguese copies are rebuilt from it);
  2. the sitemap gets the three In or Out pages;
  3. the three how-to-play guides get an In or Out section.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DAY = '2026-12-26'


def edit(path, fn):
    p = ROOT / path
    s = p.read_text(encoding='utf-8')
    t = fn(s)
    if t != s:
        p.write_text(t, encoding='utf-8')
        print('updated', path)
    else:
        print('already done', path)


# 1. index the page
edit('inout.html', lambda s: s.replace('<meta name="robots" content="noindex">\n', '', 1).replace('<meta name="robots" content="noindex">', '', 1))

# 2. the sitemap
def sitemap(s):
    if 'unicornergame.lol/inout.html' in s:
        return s
    urls = ''.join(f'  <url>\n    <loc>https://unicornergame.lol/{p}inout.html</loc>\n    <lastmod>{DAY}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.8</priority>\n  </url>\n'
                   for p in ('', 'es/', 'pt/'))
    return s.replace('</urlset>', urls + '</urlset>', 1)
edit('sitemap.xml', sitemap)

# 3. the guides: a section after the last daily game
GUIDE = {
    'how-to-play.html': ('<h2>Duels</h2>', '<h2>In or Out</h2>\n<p>Horacio is on the door of football\'s most exclusive club, and tonight he has a secret rule. Players who fit it get\nin; everyone else stays out. Two players come free, one in and one out. Name any footballer: he walks up to the rope\nand Horacio lets him in or turns him away. The rule can be about clubs or leagues a player has played in, nationality,\nposition, when he was born, height or the letters in his name.</p>\n<p>When you think you\'ve cracked it, tap I\'ve cracked it and prove it at the door: five guests walk up and you send each\none in or out. Get all five right and the rule is yours. Your score is one for every player you named plus three for\nevery failed door check, so lower is better. A new rule every day at midnight, Amsterdam time.</p>\n\n'),
    'es/como-jugar.html': ('<h2>Duelos</h2>', '<h2>Dentro o Fuera</h2>\n<p>Horacio está en la puerta del club más exclusivo del fútbol y esta noche tiene una regla secreta. Los jugadores que la\ncumplen entran; los demás se quedan fuera. Dos jugadores vienen gratis, uno dentro y otro fuera. Nombra a cualquier\nfutbolista: llega a la cuerda y Horacio lo deja pasar o lo echa. La regla puede ir de clubes o ligas en los que ha\njugado, nacionalidad, posición, cuándo nació, altura o las letras de su nombre.</p>\n<p>Cuando creas que la tienes, toca La tengo y demuéstralo en la puerta: llegan cinco invitados y tú decides si cada uno\nentra o se queda fuera. Si aciertas los cinco, la regla es tuya. Sumas uno por cada jugador nombrado y tres por cada\npuerta fallada, así que cuanto menos, mejor. Una regla nueva cada día a medianoche, hora de Ámsterdam.</p>\n\n'),
    'pt/como-jogar.html': ('<h2>Duelos</h2>', '<h2>Dentro ou Fora</h2>\n<p>O Horacio está na porta do clube mais exclusivo do futebol e hoje tem uma regra secreta. Quem cumpre a regra entra; o\nresto fica de fora. Dois jogadores vêm de graça, um dentro e um fora. Cite qualquer jogador: ele chega na corda e o\nHoracio deixa entrar ou barra. A regra pode ser sobre clubes ou ligas em que ele jogou, nacionalidade, posição, quando\nnasceu, altura ou as letras do nome.</p>\n<p>Quando achar que descobriu, toque em Descobri e prove na porta: chegam cinco convidados e você decide se cada um entra\nou fica de fora. Acertou os cinco, a regra é sua. Você soma um por jogador citado e três por porta errada, então quanto\nmenos, melhor. Uma regra nova todo dia à meia-noite, horário de Amsterdã.</p>\n\n'),
}
for path, (before, section) in GUIDE.items():
    edit(path, lambda s, b=before, sec=section: s if sec.split('\n')[0] in s else s.replace(b, sec + b, 1))
