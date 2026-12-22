"""Put the loading curtain (scripts/curtain/curtain.html) into every game page, around <body>.

One curtain for all of them: it closes on the page you leave and opens on the next one, so both sides must be identical.
Edit the template, never the copies between <!--curtain--> and <!--/curtain-->.

Run after changing it:  python3 scripts/build_curtain.py && python3 scripts/build_es.py
After Christmas: set XMAS = False and run both; the sleigh, the snowy logo and their words leave the pages.
"""
import base64, re, sys
from pathlib import Path

XMAS = True
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'scripts' / 'curtain'
# auto: opens when the page is built; call: the page says when its first screen is drawn (ucSplashLift)
PAGES = {'index': 'auto', 'rosco': 'call', 'millon': 'call', 'stablehand': 'call', 'inout': 'call', 'duel': 'call'}

def curtain(mode):
    t = (SRC / 'curtain.html').read_text(encoding='utf-8')
    if not XMAS:
        t = re.sub(r'/\*XMAS\*/.*?/\*/XMAS\*/', '', t, flags=re.S).replace('<i class="cq-x"></i>', '')
        t = re.sub(r'<span class="cqx">[^<]*</span>', '', t)
    t = t.replace('{{MODE}}', mode)
    return re.sub(r'\{\{([\w.-]+)\}\}', lambda m: base64.b64encode((SRC / m[1]).read_bytes()).decode(), t).strip()

for page, mode in PAGES.items():
    f = ROOT / f'{page}.html'
    s = f.read_text(encoding='utf-8')
    s = re.sub(r'<!--curtain-->.*?<!--/curtain-->', '', s, flags=re.S)
    head, body = curtain(mode).split('<!--split-->')
    # styles and settings go in before <body>, so the first thing ever drawn is the finished curtain
    s, n = re.subn(r'(</head>)?\s*(<body\b[^>]*>)', lambda m: '<!--curtain-->' + head.strip() + '<!--/curtain-->' + (m[1] or '') + m[2] + '<!--curtain-->' + body + '<!--/curtain-->', s, count=1)
    if n != 1:
        sys.exit(f'build_curtain: no <body> in {page}.html')
    f.write_text(s, encoding='utf-8')
print('curtain in', ', '.join(PAGES))
