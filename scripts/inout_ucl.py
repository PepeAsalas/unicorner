#!/usr/bin/env python3
"""In or Out: who has won the European Cup / Champions League, read from each player's own Wikipedia article.

There is no single list of winning players, so this reads the Honours section of every player's English Wikipedia
article (the usual record: a player who was in the winning squad that season, even if he missed the final). Players are
matched to their articles by Wikidata id, never by name.

A line counts when it is the trophy itself ("UEFA Champions League: 2004–05", "European Cup: 1988–89"), not an award or
a record that mentions the competition, and has a season before any "runner-up".

Adds "ucl" to inout/honours.json and to the 8th field of inout/players.json (inout_honours.py keeps it).

usage: python3 scripts/inout_ucl.py <cache-dir>     (article text is cached there, outside the repo)
"""
import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inout_honours import ROOT, UA, sparql  # noqa: E402

LINE = re.compile(r'(UEFA Champions League|European Cup)', re.I)
COMP = re.compile(r"(UEFA\s+)?(European Cup|Champions League)(\s*(/|and|&)\s*(UEFA\s+)?(Champions League|European Cup))?", re.I)
NOT = re.compile(r"Winners'? Cup|AFC|CAF|CONCACAF|OFC|Asian|African|Youth|Women|Under-|U-?\d\d|Futsal|Intertoto|Super Cup|Nations Cup|Supercup|Champions Cup|European Cup of Nations|European Championship", re.I)


def wins_ucl(text):
    m = re.search(r'\n==+\s*Hono(?:u)?rs\s*(?:<!--.*?-->)?\s*==+\s*\n', text)
    if not m:
        return None
    sec = text[m.end():]
    nxt = re.search(r'\n==[^=].*?==\s*\n', sec)   # the next top-level section ends it
    sec = sec[:nxt.start()] if nxt else sec
    for line in sec.split('\n'):
        if not LINE.search(line):
            continue
        plain = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', line)   # [[a|b]] -> b
        plain = re.sub(r'<ref.*?(</ref>|/>)', '', plain)
        # only the trophy itself: "UEFA Champions League: 2004–05" (not "Champions League Squad of the Season", top scorer or records)
        if ':' not in plain or not COMP.fullmatch(re.sub(r"'''|''|\{\{[^}]*\}\}", '', plain.split(':')[0]).strip(' *#\t')):
            continue
        head = re.split(r'runner|finalist|third', plain, flags=re.I)[0]
        if re.search(r'(19|20)\d\d', head):
            return True
    return False


def main(cache):
    os.makedirs(cache, exist_ok=True)
    players = json.load(open(os.path.join(ROOT, 'inout', 'players.json'), encoding='utf-8'))
    raw = json.load(open(os.path.join(ROOT, 'inout', 'players_raw.json'), encoding='utf-8'))
    qid = {r['name']: r['id'] for r in raw}
    ids = sorted({qid[p[0]] for p in players if p[0] in qid})
    title = {}
    for i in range(0, len(ids), 300):
        vals = ' '.join('wd:' + q for q in ids[i:i + 300])
        for b in sparql(f'SELECT ?p ?a WHERE {{ VALUES ?p {{ {vals} }} ?a schema:about ?p; schema:isPartOf <https://en.wikipedia.org/> }}'):
            title[b['p']['value'].rsplit('/', 1)[-1]] = urllib.parse.unquote(b['a']['value'].rsplit('/wiki/', 1)[-1])
    # the articles in bulk through Special:Export (50 a request): the one-page-at-a-time route is rate-limited
    todo = [q for q in ids if q in title and not os.path.exists(os.path.join(cache, q + '.txt'))]
    for i in range(0, len(todo), 50):
        chunk = todo[i:i + 50]
        names_ = {title[q].replace('_', ' '): q for q in chunk}
        for attempt in range(5):
            try:
                req = urllib.request.Request('https://en.wikipedia.org/w/index.php?title=Special:Export&action=submit', headers={'User-Agent': UA},
                                             data=urllib.parse.urlencode({'pages': '\n'.join(names_), 'curonly': '1', 'templates': '', 'wpDownload': ''}).encode())
                xml = urllib.request.urlopen(req, timeout=180).read().decode('utf-8'); break
            except Exception as e:
                print('retry', i, e, file=sys.stderr); time.sleep(30 * (attempt + 1))
        else:
            continue
        for pg in re.findall(r'<page>(.*?)</page>', xml, flags=re.S):
            t = html.unescape(re.search(r'<title>(.*?)</title>', pg).group(1))
            txt = html.unescape((re.search(r'<text[^>]*>(.*?)</text>', pg, flags=re.S) or re.search(r'()', '')).group(1))
            q = names_.get(t)
            if q and not txt.lstrip().upper().startswith('#REDIRECT'):
                open(os.path.join(cache, q + '.txt'), 'w', encoding='utf-8').write(txt)
        print('fetched', min(i + 50, len(todo)), '/', len(todo), file=sys.stderr)
        time.sleep(3)
    won, missing = set(), []
    for n, q in sorted(((p[0], qid.get(p[0])) for p in players), key=lambda x: x[0]):
        f = os.path.join(cache, (q or '-') + '.txt')
        if not os.path.exists(f):
            missing.append(n); continue
        r = wins_ucl(open(f, encoding='utf-8').read())
        if r is None:
            missing.append(n)
        elif r:
            won.add(n)
    print(len(won), 'Champions League winners;', len(missing), 'without an article or Honours section:', ', '.join(missing[:40]))
    hp = os.path.join(ROOT, 'inout', 'honours.json')
    hon = json.load(open(hp, encoding='utf-8'))
    for p in players:
        h = [k for k in (p[7] if len(p) > 7 else []) if k != 'ucl'] + (['ucl'] if p[0] in won else [])
        p[7:] = [h]
        if h: hon[p[0]] = h
        else: hon.pop(p[0], None)
    json.dump(hon, open(hp, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
    json.dump(players, open(os.path.join(ROOT, 'inout', 'players.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    main(sys.argv[1])
