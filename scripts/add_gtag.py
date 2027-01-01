#!/usr/bin/env python3
"""Put the Google tag (Tag Manager container GTM-PPT4FJC4) right after <head> on every page of the site.

Safe to run again: pages that already have it are left alone. The page builders (build_es, build_answers,
build_trivia, build_myths, build_info_pages) run it at the end, so regenerated pages keep the tag.
Usage: python3 scripts/add_gtag.py
"""
import glob
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAG = '''<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PPT4FJC4"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script>
'''
SKIP = ('mockups' + os.sep, 'video' + os.sep, 'emails' + os.sep, 'node_modules' + os.sep, '.git' + os.sep)  # emails: no scripts in email HTML


def main():
    n = 0
    for path in glob.glob(os.path.join(ROOT, '**', '*.html'), recursive=True):
        rel = os.path.relpath(path, ROOT)
        if rel.startswith(SKIP) or os.path.basename(path).startswith('google'):
            continue
        s = open(path, encoding='utf-8').read()
        if 'GTM-PPT4FJC4' in s or '<head>' not in s:
            continue
        i = s.index('<head>') + len('<head>')
        s = s[:i] + '\n' + TAG + s[i:].lstrip('\n')
        open(path, 'w', encoding='utf-8').write(s)
        n += 1
    print(f'Google tag added to {n} page(s)')
    zoom()
    preload_fonts()
    ios_script()
    landing_script()
    content_ads()


# the whole site 10% smaller (the owner's call, 11 Dec 2026): one style right after <head> on every page
ZOOM = '<style id="uc-zoom">html{zoom:.9}</style>'


def zoom():
    n = 0
    for path in glob.glob(os.path.join(ROOT, '**', '*.html'), recursive=True):
        rel = os.path.relpath(path, ROOT)
        if rel.startswith(SKIP) or os.path.basename(path).startswith('google') or rel == 'rondo.html':   # Rondo fills the screen itself: zoomed out it leaves an empty strip at the bottom
            continue
        s = open(path, encoding='utf-8').read()
        if '<head' not in s:
            continue
        if 'id="uc-zoom"' in s:
            if ZOOM in s:
                continue
            import re
            s = re.sub(r'<style id="uc-zoom">[^<]*</style>', ZOOM, s)
            open(path, 'w', encoding='utf-8').write(s)
            n += 1
            continue
        i = s.index('>', s.index('<head')) + 1
        s = s[:i] + ZOOM + s[i:]
        open(path, 'w', encoding='utf-8').write(s)
        n += 1
    if n:
        print(f'zoom added to {n} page(s)')



# the two pixel fonts start loading with the page, so text doesn't re-flow when they arrive late (layout shift, a
# Core Web Vitals signal). Only on pages that use them (fonts.css or their own @font-face).
PRELOAD = ('<link rel="preload" href="/fonts/jersey10.woff2" as="font" type="font/woff2" crossorigin>'
           '<link rel="preload" href="/fonts/vt323.woff2" as="font" type="font/woff2" crossorigin>')


def preload_fonts():
    n = 0
    for path in glob.glob(os.path.join(ROOT, '**', '*.html'), recursive=True):
        rel = os.path.relpath(path, ROOT)
        if rel.startswith(SKIP) or os.path.basename(path).startswith('google'):
            continue
        s = open(path, encoding='utf-8').read()
        if '<head' not in s or 'rel="preload" href="/fonts/jersey10.woff2"' in s:
            continue
        if not ('/fonts/fonts.css' in s or '/fonts/jersey10.woff2' in s or '/fonts/vt323.woff2' in s):
            continue
        z = s.find('id="uc-zoom"')
        i = s.index('</style>', z) + len('</style>') if z >= 0 else s.index('>', s.index('<head')) + 1
        s = s[:i] + PRELOAD + s[i:]
        open(path, 'w', encoding='utf-8').write(s)
        n += 1
    if n:
        print(f'font preload added to {n} page(s)')



# the iPhone app's App Store rules (no third-party trademarks, terms agreed before signing in): /ios-app.js, which
# does nothing outside the app
IOS = '<script src="/ios-app.js" defer></script>'


def ios_script():
    n = 0
    for path in glob.glob(os.path.join(ROOT, '**', '*.html'), recursive=True):
        rel = os.path.relpath(path, ROOT)
        if rel.startswith(SKIP) or os.path.basename(path).startswith('google'):
            continue
        s = open(path, encoding='utf-8').read()
        if '<head' not in s or 'src="/ios-app.js"' in s:
            continue
        z = s.find('id="uc-zoom"')
        i = s.index('</style>', z) + len('</style>') if z >= 0 else s.index('>', s.index('<head')) + 1
        s = s[:i] + IOS + s[i:]
        open(path, 'w', encoding='utf-8').write(s)
        n += 1
    if n:
        print(f'ios-app.js added to {n} page(s)')



# where visits from other sites (Google above all) land, so supabase/seo_landing.sql can tell which pages bring players
LANDING = '<script src="/landing.js" defer></script>'


def landing_script():
    n = 0
    for path in glob.glob(os.path.join(ROOT, '**', '*.html'), recursive=True):
        rel = os.path.relpath(path, ROOT)
        if rel.startswith(SKIP) or os.path.basename(path).startswith('google'):
            continue
        s = open(path, encoding='utf-8').read()
        if 'src="/landing.js"' in s or 'src="/ios-app.js" defer></script>' not in s:
            continue
        s = s.replace(IOS, IOS + LANDING, 1)
        open(path, 'w', encoding='utf-8').write(s)
        n += 1
    if n:
        print(f'landing.js added to {n} page(s)')


# the content pages (people read them, they don't play on them) get ads: ads.js + ads-content.js (never for members)
CONTENT = ('answers/', 'questions/', 'guides/', 'football-quiz/', 'football-trivia-questions/', 'football-trivia-mistakes/',
           'champions-league-quiz/', 'la-liga-quiz/', 'premier-league-quiz/', 'world-cup-quiz/', 'games-like-football-wordle/',
           'football-krillion/', 'how-to-play.html',
           'es/respuestas/', 'es/preguntas/', 'es/preguntas-futbol/', 'es/errores-futbol/', 'es/quiz-', 'es/como-jugar.html',
           'pt/respostas/', 'pt/perguntas/', 'pt/perguntas-futebol/', 'pt/erros-futebol/', 'pt/quiz-', 'pt/como-jogar.html')
ADS = '<script src="/ads.js" defer></script><script src="/ads-content.js" defer></script>'


def content_ads():
    n = 0
    for path in glob.glob(os.path.join(ROOT, '**', '*.html'), recursive=True):
        rel = os.path.relpath(path, ROOT).replace(os.sep, '/')
        if not rel.startswith(CONTENT):
            continue
        s = open(path, encoding='utf-8').read()
        if 'ads-content.js' in s or '</body>' not in s:
            continue
        i = s.rindex('</body>')
        s = s[:i] + ADS + s[i:]
        open(path, 'w', encoding='utf-8').write(s)
        n += 1
    if n:
        print(f'content ads added to {n} page(s)')


if __name__ == '__main__':
    main()
