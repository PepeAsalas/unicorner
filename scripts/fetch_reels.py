#!/usr/bin/env python3
"""Print how the posted Instagram videos of the last N days did (views, reach, likes, comments, saves, shares).

Asks the posting bot (supabase/functions/daily-reel, {"stats":true}), which posts nothing for this. Needs FEEDBACK_KEY.
Never save the output into the repo: it is public.
Usage: python scripts/fetch_reels.py [days, default 14]
"""
import json
import os
import sys
import urllib.error
import urllib.request

from fetch_feedback import SB_KEY, SB_URL


def ask(body):
    req = urllib.request.Request(SB_URL + '/functions/v1/daily-reel', data=json.dumps(body).encode(),
                                 headers={'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=100) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f'{e.code}: {e.read()[:300].decode(errors="replace")}')


def main():
    key = os.environ.get('FEEDBACK_KEY')
    if not key:
        sys.exit('FEEDBACK_KEY is not set in this environment')
    # an older bot doesn't know "stats" and would do its normal posting work, so look at the version first
    if ask({'status': True}).get('version') != 'stats-1':
        sys.exit('The posting bot in Supabase is still the old one: deploy supabase/functions/daily-reel/index.ts first')
    days = int(sys.argv[1]) if len(sys.argv) > 1 else 14
    print(json.dumps(ask({'stats': True, 'key': key, 'days': days}), ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
