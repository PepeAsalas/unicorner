#!/usr/bin/env python3
"""In or Out: turn inout/players_raw.json (Wikidata) into inout/players.json, the list the game knows.

Only players who appear somewhere in Unicorner's own questions (Daily 5, Duels, Rosco) are kept, so every name
is one our players can actually think of. Clubs: senior first teams only (no youth, B or national teams), with
common names ("Real Madrid", not "Real Madrid Club de Fútbol") and the country whose league they play in.

players.json rows: [name, aliases, nation, positions "GDMF", born year, height cm, [[club, league country, from, to], ...]]
"""
import glob
import json
import os
import re
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def n(s):
    return re.sub(r'[^a-z ]', '', ''.join(c for c in unicodedata.normalize('NFD', (s or '').lower()) if unicodedata.category(c) != 'Mn')).strip()


NOT_SENIOR = re.compile(r'national|under-\d|\bu-?\d\d\b|olympic|youth|academy|reserves?\b|\bii\b|\bb\b(?! ?\.)|\bc$|atl[eè]tic$|castilla|primavera|^jong |juvenil|amateur|\bu2\d|\bu1\d|catalonia|basque country|galicia', re.I)
CLUB_NAMES = {  # Wikidata label -> the name people use
    'Real Madrid Club de Fútbol': 'Real Madrid', 'FC Barcelona': 'Barcelona', 'Manchester United F.C.': 'Manchester United', 'Manchester City F.C.': 'Manchester City',
    'Chelsea F.C.': 'Chelsea', 'Arsenal F.C.': 'Arsenal', 'Liverpool F.C.': 'Liverpool', 'Tottenham Hotspur F.C.': 'Tottenham', 'Inter Milan': 'Inter',
    'FC Internazionale Milano': 'Inter', 'AC Milan': 'Milan', 'Juventus FC': 'Juventus', 'FC Bayern Munich': 'Bayern Munich', 'Paris Saint-Germain FC': 'PSG',
    'Atlético Madrid': 'Atlético Madrid', 'Club Atlético de Madrid': 'Atlético Madrid', 'AS Roma': 'Roma', 'A.S. Roma': 'Roma', 'SS Lazio': 'Lazio', 'SSC Napoli': 'Napoli',
    'ACF Fiorentina': 'Fiorentina', 'AFC Ajax': 'Ajax', 'Borussia Dortmund': 'Borussia Dortmund', 'Olympique de Marseille': 'Marseille', 'Olympique Lyonnais': 'Lyon',
    'AS Monaco FC': 'Monaco', 'Sevilla FC': 'Sevilla', 'Valencia CF': 'Valencia', 'Everton F.C.': 'Everton', 'West Ham United F.C.': 'West Ham',
    'Aston Villa F.C.': 'Aston Villa', 'Newcastle United F.C.': 'Newcastle', 'Leicester City F.C.': 'Leicester', 'Bayer 04 Leverkusen': 'Bayer Leverkusen',
    'S.L. Benfica': 'Benfica', 'SL Benfica': 'Benfica', 'FC Porto': 'Porto', 'Sporting CP': 'Sporting CP', 'PSV Eindhoven': 'PSV', 'Celtic F.C.': 'Celtic',
    'Rangers F.C.': 'Rangers', 'Galatasaray S.K.': 'Galatasaray', 'Fenerbahçe Istanbul': 'Fenerbahçe', 'Fenerbahçe S.K.': 'Fenerbahçe', 'Beşiktaş J.K.': 'Beşiktaş',
    'Boca Juniors': 'Boca Juniors', 'Club Atlético River Plate': 'River Plate', 'Santos FC': 'Santos', 'Al-Nassr FC': 'Al-Nassr', 'Al Nassr FC': 'Al-Nassr',
    'Al-Hilal SFC': 'Al-Hilal', 'Al Hilal SFC': 'Al-Hilal', 'Inter Miami CF': 'Inter Miami', 'LA Galaxy': 'LA Galaxy', 'Real Sociedad': 'Real Sociedad',
    'Athletic Bilbao': 'Athletic Club', 'Villarreal CF': 'Villarreal', 'Real Betis Balompié': 'Real Betis', 'RCD Espanyol de Barcelona': 'Espanyol',
    'Deportivo de La Coruña': 'Deportivo La Coruña', 'Parma Calcio 1913': 'Parma', 'Atalanta BC': 'Atalanta', 'U.C. Sampdoria': 'Sampdoria', 'UC Sampdoria': 'Sampdoria',
    'VfL Wolfsburg': 'Wolfsburg', 'FC Schalke 04': 'Schalke', 'Hamburger SV': 'Hamburg', 'VfB Stuttgart': 'Stuttgart', 'Werder Bremen': 'Werder Bremen',
    'SV Werder Bremen': 'Werder Bremen', 'RB Leipzig': 'RB Leipzig', 'FC Red Bull Salzburg': 'Red Bull Salzburg', 'Southampton F.C.': 'Southampton',
    'Leeds United F.C.': 'Leeds', 'Fulham F.C.': 'Fulham', 'Crystal Palace F.C.': 'Crystal Palace', 'Brighton & Hove Albion F.C.': 'Brighton',
    'Wolverhampton Wanderers F.C.': 'Wolves', 'Blackburn Rovers F.C.': 'Blackburn', 'Bolton Wanderers F.C.': 'Bolton', 'Sunderland A.F.C.': 'Sunderland',
    'Middlesbrough F.C.': 'Middlesbrough', 'Stoke City F.C.': 'Stoke', 'Nottingham Forest F.C.': 'Nottingham Forest', 'Portsmouth F.C.': 'Portsmouth',
    'Clube de Regatas do Flamengo': 'Flamengo', 'CR Flamengo': 'Flamengo', 'Al Sadd Sports Club': 'Al Sadd', 'Sport Club Corinthians Paulista': 'Corinthians',
    'São Paulo FC': 'São Paulo', 'Sociedade Esportiva Palmeiras': 'Palmeiras', 'Santos FC': 'Santos', 'Grêmio Foot-Ball Porto Alegrense': 'Grêmio',
    'Sport Club Internacional': 'Internacional', 'Club Atlético Boca Juniors': 'Boca Juniors', 'Club Atlético Independiente': 'Independiente',
    'Lille OSC': 'Lille', 'Stade Rennais F.C.': 'Rennes', 'OGC Nice': 'Nice', 'Girondins de Bordeaux': 'Bordeaux', 'FC Girondins de Bordeaux': 'Bordeaux',
}
SCOTLAND = {'Celtic', 'Rangers', 'Aberdeen', 'Heart of Midlothian', 'Hibernian', 'Dundee United', 'Dundee', 'Kilmarnock', 'Motherwell', 'St Mirren', 'Livingston'}
POS = {'goalkeeper': 'G', 'defender': 'D', 'centre-back': 'D', 'full-back': 'D', 'wing-back': 'D', 'sweeper': 'D', 'libero': 'D',
       'midfielder': 'M', 'attacking midfielder': 'M', 'defensive midfielder': 'M', 'central midfielder': 'M', 'wing half': 'M', 'playmaker': 'M',
       'forward': 'F', 'winger': 'F', 'centre-forward': 'F', 'striker': 'F', 'second striker': 'F', 'inside forward': 'F', 'outside forward': 'F'}
NATION_FIX = {'United Kingdom': None, 'Kingdom of the Netherlands': 'Netherlands', "People's Republic of China": 'China', 'United States': 'United States'}

# Wikidata is sometimes plain wrong: these rows win over it. name -> [[club, league country, from, to], ...]
CLUB_FIX = {
    'Kaká': [['São Paulo', 'Brazil', 2001, 2003], ['Milan', 'Italy', 2003, 2009], ['Real Madrid', 'Spain', 2009, 2013], ['Milan', 'Italy', 2013, 2014],
             ['São Paulo', 'Brazil', 2014, 2014], ['Orlando City', 'United States', 2014, 2017]],   # Wikidata said Flamengo and Inter
    'Noussair Mazraoui': [['Ajax', 'Netherlands', 2017, 2022], ['Bayern Munich', 'Germany', 2022, 2024], ['Manchester United', 'England', 2024, None]],
    'Kelechi Iheanacho': [['Manchester City', 'England', 2015, 2017], ['Leicester', 'England', 2017, 2024], ['Sevilla', 'Spain', 2024, 2025], ['Middlesbrough', 'England', 2025, 2025], ['Celtic', 'Scotland', 2025, None]],
    'Bixente Lizarazu': [['Bordeaux', 'France', 1988, 1996], ['Athletic Club', 'Spain', 1996, 1997], ['Bayern Munich', 'Germany', 1997, 2004],
                         ['Marseille', 'France', 2004, 2005], ['Bayern Munich', 'Germany', 2005, 2006]],
}
# never played a first-team game there (youth, B team, or signed and lent out): (name, club)
NEVER_PLAYED = {
    ('Aleix Vidal', 'Real Madrid'),
    ('Frank Rijkaard', 'Sporting CP'),
    ('Kevin Großkreutz', 'Galatasaray'),
    ('Sócrates', 'Torredonjimeno'),
    ('Daniel González Güiza', 'Barcelona'),
    ('Davide Astori', 'Milan'),
    ('Diogo Jota', 'Atlético Madrid'),
    ('Filipe Luís', 'Ajax'),
    ('Francesco Toldo', 'Milan'),
    ('Giorgio Chiellini', 'Roma'),
    ('Kieran Trippier', 'Manchester City'),
    ('Kō Itakura', 'Manchester City'),
    ('Louis van Gaal', 'Ajax'),
    ('Manu Trigueros', 'Barcelona'),
    ('Marco Materazzi', 'Lazio'),
    ('Mario Pašalić', 'Chelsea'),
    ('Martín Demichelis', 'Atlético Madrid'),
    ('Massimo Ambrosini', 'Roma'),
    ('Mikel Arteta', 'Barcelona'),
    ('Pierre-Emerick Aubameyang', 'Milan'),
    ('Robert Green', 'Chelsea'),
    ('Romário', 'Ajax'),
    ('Simone Pepe', 'Roma'),
    ('Takefusa Kubo', 'Real Madrid'),
    ('Takuma Asano', 'Arsenal'),
    ('Thomas Hitzlsperger', 'Bayern Munich'),
    ('Thorgan Hazard', 'Chelsea'),
    ('Théo Hernandez', 'Atlético Madrid'),
    ('Yassine Bounou', 'Atlético Madrid'),
    ('Yossi Benayoun', 'Ajax'),
    ('Álvaro Negredo', 'Real Madrid'),
}


def club_name(raw):
    if raw in CLUB_NAMES:
        return CLUB_NAMES[raw]
    s = re.sub(r'\b(F\.?C\.?|A\.?F\.?C\.?|C\.?F\.?|S\.?C\.?|S\.?S\.?C\.?|A\.?C\.?|S\.?K\.?|J\.?K\.?|S\.?L\.?|C\.?D\.?|S\.?D\.?|U\.?D\.?|R\.?C\.?D\.?|SFC|SV|VfL|VfB|TSG|Club de Fútbol|Futebol Clube|Football Club|Calcio|Balompié)\b\.?', '', raw)
    return re.sub(r'\s+', ' ', s).strip(' .-') or raw


def known_names():
    out = set()
    for f in glob.glob(os.path.join(ROOT, 'daily', '2*.json')) + glob.glob(os.path.join(ROOT, 'rosco', '2*.json')) + [os.path.join(ROOT, 'duel', 'bank.json')]:
        for m in re.finditer(r'"name":\s*"([^"]+)"', open(f, encoding='utf-8').read()):
            out.add(n(m.group(1)))
    return out


def main():
    raw = json.load(open(os.path.join(ROOT, 'inout', 'players_raw.json'), encoding='utf-8'))
    known = known_names()
    out, skipped = [], []
    for p in raw:
        if n(p['name']) not in known or re.match(r'^Q\d+$', p['name']):
            continue
        nation = next((x for x in p['sport'] if NATION_FIX.get(x, x)), None) or next((NATION_FIX.get(x, x) for x in p['cit'] if NATION_FIX.get(x, x)), None)
        def pos1(x):
            if x in POS:
                return POS[x]
            if 'keeper' in x:
                return 'G'
            if 'back' in x or 'defen' in x or 'sweeper' in x:
                return 'D'
            if 'midfield' in x or 'half' in x or x in ('10', 'playmaker', 'regista', 'mezzala'):
                return 'M'
            if 'wing' in x or 'forward' in x or 'striker' in x or 'attack' in x:
                return 'F'
            return None
        pos = ''.join(sorted({pos1(x) for x in p['pos']} - {None}, key='GDMF'.index))
        clubs = []
        for c in p['clubs']:
            if not c['name'] or NOT_SENIOR.search(c['name']) or re.match(r'^Q\d+$', c['name']):
                continue
            nm = club_name(c['name'])
            league = c['country'] or ('Italy' if nm == 'Roma' else '')
            if league == 'Monaco':
                league = 'France'   # Monaco play in the French league
            if league == 'United Kingdom':
                league = 'Scotland' if nm in SCOTLAND else 'England'   # Welsh clubs (Swansea, Cardiff) play in the English league too
            for a, b in c['spells']:
                clubs.append([nm, league, int(a) if a and a.isdigit() else None, int(b) if b and b.isdigit() else None])
        clubs.sort(key=lambda c: c[2] or 9999)
        clubs = [c for c in CLUB_FIX.get(p['name'], clubs) if (p['name'], c[0]) not in NEVER_PLAYED]
        if not clubs or not nation or not pos:
            skipped.append(p['name'])
            continue
        w = p['name'].split()
        aliases = [w[-1]] if len(w) > 1 else []
        out.append([p['name'], aliases, nation, pos, int(p["born"][:4]) if p["born"][:4].isdigit() else None, p['height'], clubs])
    json.dump(out, open(os.path.join(ROOT, 'inout', 'players.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'players;', len(skipped), 'skipped (no club, nation or position):', ', '.join(skipped[:15]))


if __name__ == '__main__':
    main()
