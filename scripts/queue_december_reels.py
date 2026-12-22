#!/usr/bin/env python3
"""One-off (22 Dec 2026): puts the pixel and marble reels in reels/queue.json, one a day per account, and moves the daily
question videos of the main account to after them. Files: reels/reel-<id>.mp4, captions from video/reels3d/posts.json."""
import json, os, datetime as D
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
P = {p['id']: p for p in json.load(open(R + 'video/reels3d/posts.json', encoding='utf-8'))}; q = json.load(open(R + 'reels/queue.json', encoding='utf-8'))
assert not any(r['file'].startswith('reel-') for r in q), 'already queued'
MAIN = 'race balls-en2 balls-en4 imp balls-en10 balls-en7 still balls-en1 balls-en8 pause balls-en5 balls-en3 both-en balls-en9 balls-en6'.split()
ES = 'balls-es10 bored-es balls-es2 balls-es7 gol balls-es1 balls-es8 regla balls-es4 balls-es3 carrera balls-es5 balls-es9 both-es balls-es6'.split()
D0 = D.date(2026, 12, 23); n = len(MAIN); assert len(ES) == n
for r in q:
    if r['date'] >= str(D0) and r.get('account', 'main') == 'main': r['date'] = str(D.date.fromisoformat(r['date']) + D.timedelta(n))
def e(i, d, t): return {'date': str(d), 'time': t, **({'account': 'es'} if P[i]['account'] == 'es' else {}), 'file': f'reel-{i}.mp4', 'caption': P[i]['caption']}
new = [e('ring', D0, '00:05')]
for k in range(n):
    d = D0 + D.timedelta(k); eve = str(d)[5:] in ('12-24', '12-25', '12-31')   # holidays: early afternoon, people are away from their phones in the evening
    new += [e(MAIN[k], d, '13:00' if eve else '18:00'), e(ES[k], d, '17:00' if ES[k] == 'bored-es' else '13:10' if eve else '20:00')]
q = sorted(q + new, key=lambda r: (r['date'], r.get('time', '14:30')))
json.dump(q, open(R + 'reels/queue.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for r in new: print(r['date'], r['time'], r.get('account', 'main'), r['file'], r['caption'].split('\n')[0])
