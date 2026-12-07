#!/usr/bin/env python3
"""In or Out: fetch the player list from Wikidata (the free database behind Wikipedia).

Step 1 (fame list) is a SPARQL query saved as a CSV of QIDs; this script reads it and fetches, per player:
name, birth date, height, country they play for (or citizenship), positions, and every senior club with
its years and the club's country. Output: inout/players_raw.json (raw facts, before cleaning).

usage: python3 scripts/inout_fetch.py <fame.csv>
"""
import csv
import json
import os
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
            req = urllib.request.Request(EP + '?' + urllib.parse.urlencode({'query': q}), headers={'Accept': 'application/sparql-results+json', 'User-Agent': UA})
            return json.load(urllib.request.urlopen(req, timeout=180))['results']['bindings']
        except Exception as e:  # rate limits / timeouts: back off and retry
            print('retry', attempt, e, file=sys.stderr)
            time.sleep(10 * (attempt + 1))
    raise SystemExit('Wikidata did not answer')


def qid(u):
    return u.rsplit('/', 1)[-1]


def v(b, k):
    return b[k]['value'] if k in b else None


def main():
    rows = list(csv.DictReader(open(sys.argv[1], encoding='utf-8')))
    ids = [qid(r['p']) for r in rows]
    fame = {qid(r['p']): int(r['links']) for r in rows}
    P = {}
    for i in range(0, len(ids), 60):
        chunk = ' '.join('wd:' + x for x in ids[i:i + 60])
        # basics
        for b in sparql(f'''SELECT ?p ?pLabel ?born ?height ?sport ?sportLabel ?cit ?citLabel ?pos ?posLabel WHERE {{
          VALUES ?p {{ {chunk} }}
          OPTIONAL {{ ?p wdt:P569 ?born }} OPTIONAL {{ ?p p:P2048/psn:P2048/wikibase:quantityAmount ?height }}
          OPTIONAL {{ ?p wdt:P1532 ?sport }} OPTIONAL {{ ?p wdt:P27 ?cit }} OPTIONAL {{ ?p wdt:P413 ?pos }}
          SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en". }} }}'''):
            k = qid(v(b, 'p'))
            p = P.setdefault(k, {'id': k, 'name': v(b, 'pLabel'), 'fame': fame[k], 'born': (v(b, 'born') or '')[:10], 'height': None,
                                 'sport': set(), 'cit': set(), 'pos': set(), 'clubs': {}})
            if v(b, 'height'):
                h = float(v(b, 'height'))
                p['height'] = round(h * 100 if h < 3 else h)  # metres or centimetres (SI-normalised value is metres)
            if v(b, 'sportLabel'):
                p['sport'].add(v(b, 'sportLabel'))
            if v(b, 'citLabel'):
                p['cit'].add(v(b, 'citLabel'))
            if v(b, 'posLabel'):
                p['pos'].add(v(b, 'posLabel'))
        # clubs with years (senior clubs only: association football clubs, not national or youth teams)
        for b in sparql(f'''SELECT ?p ?team ?teamLabel ?start ?end ?ctryLabel WHERE {{
          VALUES ?p {{ {chunk} }}
          ?p p:P54 ?st. ?st ps:P54 ?team.
          FILTER NOT EXISTS {{ ?team wdt:P31 wd:Q6979593 }}
          FILTER NOT EXISTS {{ ?team wdt:P31 wd:Q1194951 }}
          OPTIONAL {{ ?st pq:P580 ?start }} OPTIONAL {{ ?st pq:P582 ?end }}
          OPTIONAL {{ ?team wdt:P17 ?ctry }}
          SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en". }} }}'''):
            k = qid(v(b, 'p'))
            if k not in P:
                continue
            t = qid(v(b, 'team'))
            c = P[k]['clubs'].setdefault(t, {'id': t, 'name': v(b, 'teamLabel'), 'country': v(b, 'ctryLabel'), 'spells': []})
            c['spells'].append([(v(b, 'start') or '')[:4] or None, (v(b, 'end') or '')[:4] or None])
        print(f'{min(i + 60, len(ids))}/{len(ids)}', file=sys.stderr)
        time.sleep(2)
    out = []
    for p in P.values():
        p['sport'], p['cit'], p['pos'] = sorted(p['sport']), sorted(p['cit']), sorted(p['pos'])
        for c in p['clubs'].values():
            c['spells'] = sorted({tuple(s) for s in c['spells']}, key=lambda s: s[0] or '')
        p['clubs'] = sorted(p['clubs'].values(), key=lambda c: (c['spells'][0][0] or '9999'))
        out.append(p)
    out.sort(key=lambda p: -p['fame'])
    os.makedirs(os.path.join(ROOT, 'inout'), exist_ok=True)
    json.dump(out, open(os.path.join(ROOT, 'inout', 'players_raw.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(len(out), 'players')


if __name__ == '__main__':
    main()
