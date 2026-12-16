#!/usr/bin/env python3
"""Shorter Duels prompts (English): the date ranges and small print people don't need in 15 seconds.
"between 2000-01 and 2025-26" -> "since 2000-01"; a competition's whole history -> no dates; "up to 2025-26" and
fine print in brackets go. The answer lists don't change. The last finished season the list covers moves to
"upto" (shown small under the question), so a signing from the season being played isn't a surprise "not on the list". Run: python3 scripts/duel_tidy_prompts.py [--dry]"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, 'duel', 'bank.json')
NOW = r'(?:2025-26|2025)'
# first season of a competition: "since then" says nothing
START = [(r'Premier League', '1992-93'), (r'Bundesliga', '1963-64'), (r'La ?Liga|Primera', '1929-30'), (r'Serie A', '1929-30'),
         (r'Ligue 1', '1932-33'), (r'Champions League', '1992-93'), (r'European Cup', '1955-56')]
SMALL = [r' \(starter or substitute who came on\)', r'; starter or substitute who came on', r' \(shared winners count\)',
         r' \(league games in each\)', r', competitive first-team matches', r' \(caretakers excluded\)', r' \(caretakers and interims excluded\)',
         r' \(his national team, or country of birth if uncapped\)', r' \(automatic promotion or play-offs\)',
         r'; both played a competitive game for the club in the same season', r' \(competitive first-team matches\)']


def tidy(p):
    m = re.search(r'(?:up to|between \S+ and) (' + NOW + r')\b', p)
    upto = m.group(1) if m else None
    for s in SMALL:
        p = re.sub(s, '', p)
    p = re.sub(r' up to ' + NOW + r'\b', '', p)
    p = re.sub(r'\bbetween (\S+) and ' + NOW + r'\b', r'since \1', p)
    for comp, first in START:
        if re.search(comp, p):
            p = re.sub(r' since ' + re.escape(first) + r'\b', '', p)
    return re.sub(r'\s+', ' ', p).replace(' )', ')').strip(), upto


def main():
    qs = json.load(open(P, encoding='utf-8'))
    n = 0
    for q in qs:
        t, upto = tidy(q['prompt'])
        if upto:
            q['upto'] = upto
        if t != q['prompt']:
            if '--dry' in sys.argv and n < 25:
                print(f"- {q['prompt']}\n  {t}")
            q['prompt'] = t
            n += 1
    if '--dry' not in sys.argv:
        json.dump(qs, open(P, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(n, 'prompts shorter; over 90 characters now:', sum(len(q['prompt']) > 90 for q in qs))


if __name__ == '__main__':
    main()
