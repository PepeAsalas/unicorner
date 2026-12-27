#!/usr/bin/env python3
"""Rosco days are copies of our question lists, made days ahead. This brings today-and-later days up to date with the lists.

  python3 scripts/sync_rosco.py          show what the Rosco misses
  python3 scripts/sync_rosco.py --fix    add it (only ever adds: nothing that counts today stops counting)
Per letter: answers the Daily 5 or Duels list with the same question has and the Rosco doesn't, and spellings
(aliases) we already accept for an answer in that same list, as long as they fit the letter.
"""
import glob
import json
import os
import re
import sys
import unicodedata
from datetime import datetime
from zoneinfo import ZoneInfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def norm(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').lower()
    return ' '.join(re.sub(r'[^a-z0-9 ]', ' ', s).split())


def lists():
    """question -> every version of that list, from the duel bank and the daily games"""
    out = {}
    qs = json.load(open(os.path.join(ROOT, 'duel', 'bank.json'), encoding='utf-8'))
    for f in glob.glob(os.path.join(ROOT, 'daily', '2*.json')):
        d = json.load(open(f, encoding='utf-8'))
        qs = qs + (d['questions'] if isinstance(d, dict) else d)
    for q in qs:
        out.setdefault(norm(q['prompt']), []).append(q)
    return out


def fits(name, letter):
    """some word of it starts with the letter (what the game asks for)"""
    return any(w.startswith(letter.lower()) for w in norm(name).split())


def main():
    fix, src = '--fix' in sys.argv, lists()
    today = datetime.now(ZoneInfo('Europe/Amsterdam')).date().isoformat()
    found = 0
    for f in sorted(glob.glob(os.path.join(ROOT, 'rosco', '2*.json'))):
        day = os.path.basename(f)[:-5]
        if day < today:
            continue
        raw = open(f, encoding='utf-8').read()
        d, changed = json.loads(raw), False
        for l in d['letters']:
            for q in src.get(norm(l['prompt']), []):
                # same scope; build_rosco may add an explanation after it
                if not norm(l.get('subtitle') or '').startswith(norm(q.get('subtitle') or '')) or (not q.get('subtitle') and re.search(r'\d', l.get('subtitle') or '')):
                    continue
                have = {norm(x) for a in l['answers'] for x in [a['name'], *(a.get('aliases') or [])]} | {norm(o) for o in l.get('others', [])}
                for a in q['answers']:
                    names = [a['name'], *(a.get('aliases') or [])]
                    mine = [b for b in l['answers'] if {norm(b['name']), *map(norm, b.get('aliases') or [])} & {norm(a['name'])} or norm(b['name']) in map(norm, names)]
                    if mine:
                        known = {norm(x) for x in [mine[0]['name'], *(mine[0].get('aliases') or [])]}
                        new = [x for x in names if norm(x) not in known and norm(x) not in have and (l['mode'] == 'contains' or fits(x, l['letter']))]
                        if new:
                            found += 1
                            print(f"{day} {l['letter']}: {mine[0]['name']} also {', '.join(new)}")
                            mine[0].setdefault('aliases', []).extend(new)
                            changed = True
                    elif not have & set(map(norm, names)):
                        found += 1
                        print(f"{day} {l['letter']}: missing {a['name']} ({l['prompt']})")
                        l.setdefault('others', []).append(a['name'])
                        changed = True
        if fix and changed:
            sep = (',', ':') if '": ' not in raw[:200] else None
            open(f, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, separators=sep) + ('\n' if raw.endswith('\n') else ''))
    print(f"{found} thing(s) {'added' if fix else 'missing'}")


main()
