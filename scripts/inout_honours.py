#!/usr/bin/env python3
"""In or Out: the trophies behind the "Has won ..." rules, matched to players by Wikidata id (never by name).

Sources:
  - World Cup and Euros: Wikipedia's lists of winning players (the saved HTML of
    https://en.wikipedia.org/wiki/List_of_FIFA_World_Cup_winning_players and
    https://en.wikipedia.org/wiki/List_of_UEFA_European_Championship_winning_players), whose player links are
    matched to each player's English Wikipedia article;
  - Ballon d'Or: Wikidata, award received (P166) = Ballon d'Or (Q166177).

Writes inout/honours.json ({name: ["wc", "euro", "bdo"]}) and puts the same list as the 8th field of each row of
inout/players.json, which the rules read.

usage: python3 scripts/inout_honours.py <world-cup.html> <euros.html>
"""
import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP = 'https://query.wikidata.org/sparql'
UA = 'unicorner-inout-builder/1.0'


def sparql(q):
    for attempt in range(4):
        try:
            req = urllib.request.Request(EP, data=urllib.parse.urlencode({'query': q}).encode(), headers={'Accept': 'application/sparql-results+json', 'User-Agent': UA})
            return json.load(urllib.request.urlopen(req, timeout=180))['results']['bindings']
        except Exception as e:
            print('retry', attempt, e, file=sys.stderr)
            time.sleep(10 * (attempt + 1))
    raise SystemExit('Wikidata did not answer')


def titles_in_tables(path):
    """Every /wiki/ link inside the page's wikitables, as an article title."""
    h = open(path, encoding='utf-8').read()
    out = set()
    for t in re.findall(r'<table class="[^"]*wikitable.*?</table>', h, flags=re.S):
        for href in re.findall(r'href="(?:https://en.wikipedia.org)?/wiki/([^"#?]+)"', t):
            out.add(urllib.parse.unquote(html.unescape(href)).replace('_', ' '))
    return out


def main(wc_html, euro_html):
    players = json.load(open(os.path.join(ROOT, 'inout', 'players.json'), encoding='utf-8'))
    raw = json.load(open(os.path.join(ROOT, 'inout', 'players_raw.json'), encoding='utf-8'))
    qid = {r['name']: r['id'] for r in raw}
    names = [p[0] for p in players]
    ids = sorted({qid[n] for n in names if n in qid})
    print(len(names), 'players,', len(ids), 'with a Wikidata id')
    article, bdo = {}, set()
    for i in range(0, len(ids), 300):
        vals = ' '.join('wd:' + q for q in ids[i:i + 300])
        for b in sparql(f'''SELECT ?p ?a ?bdo WHERE {{ VALUES ?p {{ {vals} }}
            OPTIONAL {{ ?a schema:about ?p; schema:isPartOf <https://en.wikipedia.org/> }}
            OPTIONAL {{ ?p wdt:P166 wd:Q166177 . BIND(1 AS ?bdo) }} }}'''):
            q = b['p']['value'].rsplit('/', 1)[-1]
            if 'a' in b:
                article[urllib.parse.unquote(b['a']['value'].rsplit('/wiki/', 1)[-1]).replace('_', ' ')] = q
            if 'bdo' in b:
                bdo.add(q)
    wc = {article[t] for t in titles_in_tables(wc_html) if t in article}
    euro = {article[t] for t in titles_in_tables(euro_html) if t in article}
    # the winners' tables list each team's manager too: leave out those who never won it as a player
    coach_only = {'wc': {'Joachim Löw', 'Vicente del Bosque', 'Lionel Scaloni'}, 'euro': {'Fernando Santos', 'Roberto Mancini', 'Vicente del Bosque'}}
    prev = {p[0]: (p[7] if len(p) > 7 else []) for p in players}
    hon = {}
    for n in names:
        q = qid.get(n)
        h = [k for k, s in (('wc', wc), ('euro', euro), ('bdo', bdo)) if q in s and n not in coach_only.get(k, ())]
        if 'ucl' in prev.get(n, ()):   # the Champions League comes from inout_ucl.py: keep it
            h.append('ucl')
        if h:
            hon[n] = h
    for k in ('wc', 'euro', 'bdo'):
        print(k, sum(1 for v in hon.values() if k in v), 'players')
    json.dump(hon, open(os.path.join(ROOT, 'inout', 'honours.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
    for p in players:
        del p[7:]
        p.append(hon.get(p[0], []))
    json.dump(players, open(os.path.join(ROOT, 'inout', 'players.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
