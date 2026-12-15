#!/usr/bin/env python3
"""bot/reel-answers.json for the score bot (supabase/functions/birthday-replies): for each "Name a…" question video in
reels/queue.json, the caption's first line (how the bot recognises the post) -> the question's answers with the points the
game gives them (same fame -> points table as index.html famePoints, new scale 10/30/60/85/100).
Run after adding question videos to the queue: python3 scripts/build_reel_answers.py"""
import glob, json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PTS = [10, 30, 60, 85, 100]
V1 = {6: PTS[0], 5: PTS[0], 4: PTS[1], 3: PTS[2], 2: PTS[3], 1: PTS[4]}
V2 = {6: PTS[0], 5: PTS[1], 4: PTS[2], 3: PTS[2], 2: PTS[3], 1: PTS[4]}
qs = {x['id']: x for f in glob.glob(os.path.join(ROOT, 'daily', '2*.json')) for x in json.load(open(f, encoding='utf-8'))['questions']}
out = {}
for r in json.load(open(os.path.join(ROOT, 'reels', 'queue.json'), encoding='utf-8')):
    q = qs.get(r.get('question'))
    if not q:
        continue
    tab = V2 if (q.get('scoring_version') or 1) >= 2 else V1
    e = {'q': q['id'], 'prompt': q['prompt'],
        'answers': [[a['name'], a.get('aliases', []), tab.get(a.get('fame'), PTS[3])] for a in q['answers']]}
    if r.get('account') == 'es':   # Spanish account: replies in Spanish
        e['lang'] = 'es'
    out[r['caption'].split('\n')[0].strip()] = e
json.dump(out, open(os.path.join(ROOT, 'bot', 'reel-answers.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'question videos:', ', '.join(v['q'] for v in out.values()))
