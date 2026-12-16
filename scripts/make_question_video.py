#!/usr/bin/env python3
"""Daily question video: video/question/comp.html rendered to an Instagram Reel (1080x1920, 30 fps, voice + sound effects,
no music). The question card, a 10-second clock to comment your answer, the points ladder, "time!", then the unicorn and
"play the game" on the site's pitch.

usage:
  python3 scripts/make_question_video.py --prompt "Name a Brazilian who played for Barcelona" --out reels/x.mp4
  python3 scripts/make_question_video.py --next --out-dir reels      # the next unused Daily 5 question (see pick_question)
Voice: Kokoro (Michael mixed with Puck, livelier), in the Kokoro venv (KOKORO_PY, default ~/.cache/kokoro/venv/bin/python).
"""
import argparse, glob, json, os, re, shutil, subprocess, sys, tempfile, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VO_TOOLS = os.path.join(ROOT, '.claude', 'skills', 'onetake', 'scripts', 'vo_tools.py')
KPY = os.environ.get('KOKORO_PY', os.path.expanduser('~/.cache/kokoro/venv/bin/python'))
SR = 48000


def rd(p):
    with wave.open(p) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
        return x, w.getframerate()


def rms(x):
    v = x[np.abs(x) > 0.02]
    return np.sqrt(np.mean(v ** 2)) if len(v) else 1


# ── sound effects, synthesised (one room: short, dry, quiet under the voice) ──
def tone(f, d, vol=.3, decay=30, sweep=0):
    t = np.arange(int(SR * d)) / SR
    return vol * np.sin(2 * np.pi * (f + sweep * t) * t) * np.exp(-decay * t)


def noise(d, vol=.2, decay=12, lp=0.15):
    n = np.random.default_rng(7).standard_normal(int(SR * d))
    y = np.zeros_like(n)
    for i in range(1, len(n)):
        y[i] = y[i - 1] + lp * (n[i] - y[i - 1])
    return vol * y * np.exp(-decay * np.arange(len(n)) / SR)


def put(buf, x, t):
    a = int(t * SR)
    if a >= len(buf):
        return
    b = min(len(buf), a + len(x))
    buf[a:b] += x[:b - a]


# "Name a Brazilian who…" -> "Name a player from Brazil who…": the voice says country names well, nationality words badly
DEMONYM = {'Brazilian': 'Brazil', 'Argentine': 'Argentina', 'Argentinian': 'Argentina', 'French': 'France', 'Frenchman': 'France', 'Spanish': 'Spain',
           'Spaniard': 'Spain', 'German': 'Germany', 'Italian': 'Italy', 'English': 'England', 'Englishman': 'England', 'Dutch': 'the Netherlands',
           'Dutchman': 'the Netherlands', 'Portuguese': 'Portugal', 'Belgian': 'Belgium', 'Croatian': 'Croatia', 'Uruguayan': 'Uruguay',
           'Colombian': 'Colombia', 'Chilean': 'Chile', 'Mexican': 'Mexico', 'American': 'the USA', 'Scottish': 'Scotland', 'Scot': 'Scotland',
           'Welsh': 'Wales', 'Welshman': 'Wales', 'Irish': 'Ireland', 'Irishman': 'Ireland', 'Japanese': 'Japan', 'Korean': 'South Korea',
           'South Korean': 'South Korea', 'Nigerian': 'Nigeria', 'Ghanaian': 'Ghana', 'Senegalese': 'Senegal', 'Ivorian': 'Ivory Coast',
           'Cameroonian': 'Cameroon', 'Egyptian': 'Egypt', 'Moroccan': 'Morocco', 'Algerian': 'Algeria', 'African': 'Africa', 'Danish': 'Denmark',
           'Dane': 'Denmark', 'Swedish': 'Sweden', 'Swede': 'Sweden', 'Norwegian': 'Norway', 'Swiss': 'Switzerland', 'Austrian': 'Austria',
           'Polish': 'Poland', 'Pole': 'Poland', 'Serbian': 'Serbia', 'Turkish': 'Turkey', 'Greek': 'Greece', 'Russian': 'Russia',
           'Ukrainian': 'Ukraine', 'Czech': 'the Czech Republic', 'Australian': 'Australia', 'Canadian': 'Canada', 'Paraguayan': 'Paraguay',
           'Peruvian': 'Peru', 'Ecuadorian': 'Ecuador', 'Venezuelan': 'Venezuela', 'South American': 'South America'}


def plain(prompt):
    m = re.match(r'^Name an? ((?:South )?[A-Z][a-z]+(?: [A-Z][a-z]+)?)\b(.*)$', prompt)
    if m and m.group(1) in DEMONYM:
        return f'Name a player from {DEMONYM[m.group(1)]}{m.group(2)}'
    return prompt


EL_VOICE = 'ayN2ap4mwqC0aY14NsUt'   # ElevenLabs "Chris - Conversacional mexicano": hyped, Mexican accent
# made raspier and a little deeper: about 7% lower (same speed), soft-clipped grit, more chest and bite
EL_FX = ('asetrate=44100*0.93,aresample=44100,atempo=1.075,asoftclip=type=tanh:threshold=0.35:output=1,equalizer=f=150:t=q:w=1:g=4,'
         'equalizer=f=3000:t=q:w=1:g=5,acompressor=threshold=0.1:ratio=5:makeup=2.5')


def tts(lines, out, lang='en'):
    """The voice. ElevenLabs Chris (raspier) (needs ELEVENLABS_API_KEY, or a proxy that adds the key) and, if that fails, the free
    Kokoro mix. Writes t1.wav… at 48 kHz mono, silence trimmed at both ends."""
    os.makedirs(out, exist_ok=True)
    trim = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,aresample=48000'
    try:
        import urllib.request
        key = os.environ.get('ELEVENLABS_API_KEY', 'dummy')
        for i, l in enumerate(lines, 1):
            body = json.dumps({'text': l, 'model_id': 'eleven_multilingual_v2',
                               'voice_settings': {'stability': 0.25, 'similarity_boost': 0.85, 'style': 0.75, 'use_speaker_boost': True,
                                                                  'speed': float(os.environ.get('EL_SPEED', '1.0'))}}).encode()
            # cached by text + settings, so a re-render never pays for the same line twice
            import hashlib
            cdir = os.path.expanduser('~/.cache/unicorner-tts'); os.makedirs(cdir, exist_ok=True)
            cf = os.path.join(cdir, hashlib.sha1(body + EL_VOICE.encode()).hexdigest() + '.mp3')
            if not os.path.exists(cf):
                req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{EL_VOICE}?output_format=mp3_44100_128', data=body,
                                             headers={'xi-api-key': key, 'Content-Type': 'application/json'})
                open(cf + '.part', 'wb').write(urllib.request.urlopen(req, timeout=90).read()); os.replace(cf + '.part', cf)
            shutil.copy(cf, f'{out}/r{i}.mp3')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{out}/r{i}.mp3', '-af', EL_FX + ',' + trim, '-ac', '1', '-sample_fmt', 's16', f'{out}/t{i}.wav'], check=True)
        return
    except Exception as e:
        print('ElevenLabs failed, using Kokoro:', e, file=sys.stderr)
    return tts_kokoro(lines, out, lang)


def tts_kokoro(lines, out, lang='en'):
    """The voice: Kokoro's Michael mixed 60/40 with Puck at 1.15x, then a little higher, compressed and brighter (livelier).
    Writes t1.wav… at 48 kHz, silence trimmed."""
    os.makedirs(out, exist_ok=True)
    code = ("import os,sys,json,soundfile as sf\nfrom kokoro_onnx import Kokoro\nK=os.path.expanduser('~/.cache/kokoro')\n"
            "t=Kokoro(K+'/kokoro-v1.0.onnx',K+'/voices-v1.0.bin')\n"
            "v=0.6*t.get_voice_style('am_michael')+0.4*t.get_voice_style('am_puck') if sys.argv[3]=='en' else t.get_voice_style('em_alex')\n"
            "for i,l in enumerate(json.loads(sys.argv[1]),1):\n x,sr=t.create(l,voice=v,speed=1.15 if sys.argv[3]=='en' else 1.1,lang='en-us' if sys.argv[3]=='en' else 'es');sf.write(sys.argv[2]+f'/r{i}.wav',x,sr)")
    subprocess.run([KPY, '-c', code, json.dumps(lines), out, lang], check=True)
    fx = ('asetrate=24000*1.06,aresample=24000,atempo=0.97,acompressor=threshold=0.1:ratio=4:attack=5:release=60:makeup=2,'
          'equalizer=f=3000:t=q:w=1:g=3,silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,aresample=48000')
    for i in range(1, len(lines) + 1):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{out}/r{i}.wav', '-af', fx, '-ac', '1', '-sample_fmt', 's16', f'{out}/t{i}.wav'], check=True)


def easy_score(q):
    """How easy and how open a question is: more possible answers and an easy label make people more likely to comment."""
    return len(q.get('answers', [])) * {'easy': 1.5, 'medium': 1.0}.get(q.get('difficulty'), 0.6)


def pick_question(used, day):
    """Yesterday's easiest, most open Daily 5 question (the video says "what you would have scored in yesterday's Unicorner").
    If yesterday had nothing open enough (score under 25), the best unused question from the 60 days before."""
    import datetime
    d = datetime.date.fromisoformat(day)
    def qs(day_):
        f = os.path.join(ROOT, 'daily', day_.isoformat() + '.json')
        if not os.path.exists(f):
            return []
        return [dict(q, _day=day_.isoformat()) for q in json.load(open(f, encoding='utf-8'))['questions'] if q['prompt'].startswith('Name') and q['id'] not in used]
    y = sorted(qs(d - datetime.timedelta(days=1)), key=easy_score, reverse=True)
    if y and easy_score(y[0]) >= 25:
        return y[0]
    pool = [q for k in range(2, 62) for q in qs(d - datetime.timedelta(days=k))]
    pool.sort(key=easy_score, reverse=True)
    return pool[0] if pool and easy_score(pool[0]) >= 25 else (y[0] if y else None)


# tournament nicknames people outside football won't know: said in full on screen and in the voice
CLARIFY = {'Italia 90': 'the 1990 World Cup in Italy', 'USA 94': 'the 1994 World Cup in the USA', 'France 98': 'the 1998 World Cup in France',
           'Mexico 86': 'the 1986 World Cup in Mexico', 'Spain 82': 'the 1982 World Cup in Spain', 'Korea/Japan 2002': 'the 2002 World Cup in Korea and Japan',
           'Germany 2006': 'the 2006 World Cup in Germany', 'South Africa 2010': 'the 2010 World Cup in South Africa', 'Brazil 2014': 'the 2014 World Cup in Brazil',
           'Russia 2018': 'the 2018 World Cup in Russia', 'Qatar 2022': 'the 2022 World Cup in Qatar', 'Euro 96': 'Euro 96 in England'}
GOLD_ES = {'futbolera', 'juega', 'link', 'fútbol', 'quiz', 'diez', 'segundos', 'comenta', 'puntos', 'puntuación', 'bio', 'hoy', 'piensa', 'rara'}
# Spanish videos (--lang es): the words on screen
TX_ES = {'title': 'PREGUNTA FUTBOLERA DEL DÍA', 'secs': 'TIENES 10 SEGUNDOS', 'times': '¡SE', 'up': 'ACABÓ!', 'rarer': 'MÁS RARA = MÁS PUNTOS',
         'pts': 'PTS', 'comment': 'COMENTA TU RESPUESTA', 'tell1': 'TE DECIMOS', 'tell2': 'TU PUNTUACIÓN', 'play': 'JUEGA HOY · LINK EN LA BIO',
         'site': 'unicornergame.lol/es', 'tiers': ['EMPUJARLA', 'REMATE', 'VOLEA', 'CHILENA', 'QUÉ CHICHARRO']}
GOLD = {'football', 'quiz', 'ten', 'seconds', 'comment', 'screamers', 'screamer', 'hundred', 'points', 'tap-in', 'header', 'volley', 'bicycle', 'kick',
        'score', 'link', 'bio', "today's", 'locked', 'think'}
TIER_OF_FAME = {6: 0, 5: 1, 4: 2, 3: 2, 2: 3, 1: 4}
SAY_TIER = ['Tap-in! Ten points.', 'Header! Thirty points.', 'Volley! Sixty points.', 'Bicycle kick! Eighty-five points!']


ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen',
        'sixteen', 'seventeen', 'eighteen', 'nineteen']
TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']


def two(n):
    return ONES[n] if n < 20 else TENS[n // 10] + ('-' + ONES[n % 10] if n % 10 else '')


def say_year(y):
    """1990 -> "nineteen ninety", 1905 -> "nineteen oh five", 2002 -> "two thousand and two", 2014 -> "twenty fourteen"."""
    a, b = divmod(y, 100)
    if 2000 <= y < 2010:
        return 'two thousand' + (' and ' + ONES[b] if b else '')
    return two(a) + ' ' + ('hundred' if b == 0 else ('oh ' + ONES[b]) if b < 10 else two(b))


def spoken(s):
    """What the voice says: years in words, and "the 1990 World Cup in Italy" without the host (country names come out oddly)."""
    s = re.sub(r'\b(World Cup|Euro(?:pean Championship)?|Copa América|Olympics)( \d{4})? in [A-Z][a-z]+(?: and [A-Z][a-z]+)?', r'\1\2', s)
    s = re.sub(r'(the )(\d{4})( World Cup| Euro)', r'\1\2\3', s)
    return re.sub(r'\b(1[89]\d\d|20\d\d)\b', lambda m: say_year(int(m.group(1))), s)


ISO = {'Brazil': 'br', 'Argentina': 'ar', 'France': 'fr', 'Spain': 'es', 'Germany': 'de', 'Italy': 'it', 'England': 'gb-eng', 'the Netherlands': 'nl',
       'Netherlands': 'nl', 'Portugal': 'pt', 'Belgium': 'be', 'Croatia': 'hr', 'Uruguay': 'uy', 'Colombia': 'co', 'Chile': 'cl', 'Mexico': 'mx',
       'the USA': 'us', 'USA': 'us', 'Scotland': 'gb-sct', 'Wales': 'gb-wls', 'Ireland': 'ie', 'Japan': 'jp', 'South Korea': 'kr', 'Korea': 'kr',
       'Nigeria': 'ng', 'Ghana': 'gh', 'Senegal': 'sn', 'Ivory Coast': 'ci', 'Cameroon': 'cm', 'Egypt': 'eg', 'Morocco': 'ma', 'Algeria': 'dz',
       'Denmark': 'dk', 'Sweden': 'se', 'Norway': 'no', 'Switzerland': 'ch', 'Austria': 'at', 'Poland': 'pl', 'Serbia': 'rs', 'Turkey': 'tr',
       'Greece': 'gr', 'Russia': 'ru', 'Ukraine': 'ua', 'the Czech Republic': 'cz', 'Australia': 'au', 'Canada': 'ca', 'Paraguay': 'py',
       'Peru': 'pe', 'Ecuador': 'ec', 'Venezuela': 've', 'Qatar': 'qa', 'South Africa': 'za'}


def flag_for(prompt, tmp):
    """The flag of the first country the question names (by name, or the host: "the 1990 World Cup in Italy"), as a local PNG."""
    import urllib.request
    hits = sorted((prompt.find(k), v) for k, v in ISO.items() if re.search(r'\b' + re.escape(k) + r'\b', prompt))
    if not hits:
        return None
    code = hits[0][1]
    f = os.path.join(tmp, f'flag-{code}.png')
    try:
        open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(f'https://flagcdn.com/w320/{code}.png', headers={'User-Agent': 'unicorner-video/1.0'}), timeout=30).read())
        return 'file://' + f
    except Exception as e:
        print('no flag:', e, file=sys.stderr)
        return None


def whistle(pattern):
    """A referee's pea whistle: ~3 kHz with the pea's rattle (fast pitch and loudness wobble). pattern: [(start, length), …]"""
    total = max(a + d for a, d in pattern) + 0.2
    out = np.zeros(int(SR * total))
    for a, d in pattern:
        t = np.arange(int(SR * d)) / SR
        rattle = np.sin(2 * np.pi * 34 * t)
        f = 2950 + 110 * rattle
        ph = 2 * np.pi * np.cumsum(f) / SR
        env = np.minimum(1, t / 0.012) * np.minimum(1, (d - t) / 0.04) * (0.75 + 0.25 * rattle)
        y = (np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.04 * np.random.default_rng(3).standard_normal(len(t))) * env
        put(out, 0.22 * y, a)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--next', action='store_true', help='pick the question (default)')
    ap.add_argument('--qid', help='a question id from the Daily 5 bank instead')
    ap.add_argument('--out')
    ap.add_argument('--out-dir', default=os.path.join(ROOT, 'reels'))
    ap.add_argument('--lang', default='en', choices=['en', 'es'], help='es: Spanish question, voice and on-screen words')
    ap.add_argument('--day', help='the day the video is posted (default today, Amsterdam); the question is from the day before')
    a = ap.parse_args()
    import datetime, zoneinfo
    day = a.day or datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Amsterdam')).date().isoformat()
    used = set()
    qf = os.path.join(ROOT, 'reels', 'queue.json')
    if os.path.exists(qf):
        used = {x.get('question') for x in json.load(open(qf, encoding='utf-8'))}
    if a.qid:
        q = next(dict(x, _day=os.path.basename(f)[:10]) for f in glob.glob(os.path.join(ROOT, 'daily', '2*.json')) for x in json.load(open(f, encoding='utf-8'))['questions'] if x['id'] == a.qid)
    else:
        q = pick_question(used, day)
    if not q:
        sys.exit('no question left')
    yest = q['_day'] == (datetime.date.fromisoformat(day) - datetime.timedelta(days=1)).isoformat()
    ES = a.lang == 'es'
    prompt = plain(q['prompt_es'] if ES and q.get('prompt_es') else q['prompt'])
    if not ES:
        for k, v in CLARIFY.items():
            prompt = prompt.replace(k, v)
    sub = ''   # never shown: the bank's fine print ("50+ appearances, 1992-2025") puts people off their niche answers
    out = a.out or os.path.join(a.out_dir, f'unicorner-{"es-" if ES else ""}q-{q["id"]}.mp4')
    tmp = tempfile.mkdtemp(prefix='qv-')
    end_line = "Comment your answer, we'll tell you your score! Link in bio for today's quiz."
    lines = ['Daily football question!', spoken(prompt).rstrip('?.!') + '!', 'Ten seconds! Pause it, think, and comment your answer!',
             'The rarer your answer, the more points!', end_line]
    if ES:
        lines = ['¡Pregunta futbolera del día!', prompt.rstrip('?.!') + '.', '¡Diez segundos! Pausa, piensa y comenta tu respuesta.',
                 '¡Cuanto más rara tu respuesta, más puntos!', 'Comenta tu respuesta y te decimos tu puntuación. Juega hoy: link en la bio.']
        tts(lines, os.path.join(tmp, 'vo'), 'es')   # Chris speaks Spanish natively (Kokoro if ElevenLabs fails)
    else:
        tts(lines, os.path.join(tmp, 'vo'))
    clips = []
    for i in range(1, len(lines) + 1):
        x, sr = rd(os.path.join(tmp, 'vo', f't{i}.wav'))
        clips.append(x * (0.16 / rms(x)))
    d = [len(x) / SR for x in clips]
    # timing
    starts = [0.6]
    starts.append(starts[0] + d[0] + 0.25)
    clock = starts[1] + d[1] + 0.35
    starts.append(clock + 0.1)
    ladder_t = max(clock + 3.6, starts[2] + d[2] + 0.3)
    starts.append(ladder_t + 0.1)
    t_time = clock + 10
    t_end = t_time + 1.1
    starts.append(t_end + 0.45)
    dur = round(max(starts[-1] + d[-1] + 1.3, t_end + 3.6), 1)
    # word-by-word captions: each line's words spread over its length, weighted by word length
    words = []
    for t0, du, l in zip(starts, d, lines):
        ws = l.split()
        tot = sum(len(w) + 2 for w in ws)
        acc = 0
        for w in ws:
            ww = w.strip('!?,.:¡¿')
            words.append([round(t0 + du * acc / tot, 3), ww, ww.lower() in (GOLD_ES if ES else GOLD)])
            acc += len(w) + 2
    # Horacio's mouth: how loud the voice is in each video frame -> 0 (closed) to 3 (wide open)
    vob = np.zeros(int(SR * (dur + 0.5)))
    for t0, x in zip(starts, clips):
        put(vob, x, t0)
    hop = SR // 30
    lv = np.array([np.sqrt(np.mean(vob[i * hop:(i + 1) * hop] ** 2)) for i in range(int(dur * 30) + 2)])
    pk = np.percentile(lv[lv > 1e-4], 95) if (lv > 1e-4).any() else 1
    # one speaking frame held through each phrase (changing every word looked twitchy); closed only in pauses of 0.2 s+
    loud = lv >= pk * 0.12
    mouth = [0] * len(lv)
    for i in range(len(lv)):
        near = loud[max(0, i - 3):i + 4].any()
        mouth[i] = 2 if near else 0
    # when each word of the question appears lit on the card: spread over the spoken question, by length
    qws = prompt.split()
    wlen = [len(say_year(int(w))) + 1 if re.fullmatch(r'(1[89]|20)\d\d', w) else len(w) + 1 for w in qws]
    tot = sum(wlen)
    qw, acc = [], 0
    for w, n in zip(qws, wlen):
        qw.append(round(starts[1] + d[1] * 0.96 * acc / tot, 3)); acc += n
    Q = {'qw': qw, 'mouth': mouth, 'prompt': prompt, 'sub': sub, 'flag': flag_for(plain(q['prompt']), tmp),
         'kicker': ('PREGUNTA DE AYER' if yest else 'PREGUNTA UNICORNER') if ES else ("YESTERDAY'S QUESTION" if yest else 'UNICORNER QUESTION'),
         't': TX_ES if ES else {}, 'clock': clock,
         'ladder': ladder_t, 'locked': t_end, 'end': t_end, 'dur': dur, 'words': words}
    frames = os.path.join(tmp, 'f')
    os.makedirs(frames)
    js = os.path.join(tmp, 'render.js')
    open(js, 'w').write(r"""
const {chromium}=require('playwright');
(async()=>{const [,,url,q,dir]=process.argv;const b=await chromium.launch({args:['--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1080,height:1920}});await p.addInitScript(q=>{window.Q=JSON.parse(q)},q);
await p.goto(url);await p.evaluate(()=>window.__ready);const m=await p.evaluate(()=>window.__meta);const n=Math.round(m.dur*m.fps);
for(let i=0;i<n;i++){await p.evaluate(t=>window.__seek(t),i/m.fps);await p.screenshot({path:`${dir}/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:92})}
console.log(n);await b.close()})();""")
    subprocess.run(['node', js, 'file://' + os.path.join(ROOT, 'video', 'question', 'comp.html'), json.dumps(Q), frames], check=True)
    # sound: whistle to start, the voice, a whoosh as the card lands, ticks, a pop per example, two short blasts at
    # time's up, a chime as the unicorn arrives, the full-time whistle at the very end
    buf = np.zeros(int(SR * (dur + 0.5)))
    def sfx(name, t0, gain=1.0, length=None):
        """audio/sfx/<name>.mp3 (made once with ElevenLabs sound effects), placed at t0, level-matched."""
        f = os.path.join(ROOT, 'audio', 'sfx', name + '.mp3')
        if not os.path.exists(f):
            return False
        w = os.path.join(tmp, name + '.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-ac', '1', '-ar', str(SR), w], check=True)
        x, _ = rd(w)
        if length:
            x = x[:int(SR * length)]
            x = x * np.minimum(1, (len(x) - np.arange(len(x))) / (SR * 0.3))
        put(buf, x / max(1e-9, rms(x)) * 0.16 * gain, t0)
        return True
    sfx('crowd', 0, 0.16) and sfx('crowd', 8, 0.16) and sfx('crowd', 16, 0.14)
    sfx('whistle-start', 0.02, 0.9) or put(buf, whistle([(0, 0.45)]), 0.05)
    for t0, x in zip(starts, clips):
        put(buf, x, t0)
    sfx('whoosh', 0.35, 0.6)
    if not sfx('tension', clock, 0.55, 10.0):
        for k in range(10):
            put(buf, tone(1500 if k >= 7 else 1100, .05, .1, 80), clock + k)
    sfx('pop', ladder_t, 0.5)
    sfx('whistle-time', t_time, 0.9) or put(buf, whistle([(0, 0.18), (0.26, 0.18)]), t_time)
    sfx('pop', t_end + 0.3, 0.5)
    sfx('whistle-full', dur - 3.6, 0.8) or put(buf, whistle([(0, 0.25), (0.36, 0.25), (0.72, 0.9)]), dur - 1.95)
    # the music bed (audio/music.mp3, Pixabay): low, a little lower under the voice, faded in and out
    mf = os.path.join(ROOT, 'audio', 'music.mp3')
    if os.environ.get('QV_MUSIC') == '1' and os.path.exists(mf):   # off: the videos build tension with sound effects instead
        mw = os.path.join(tmp, 'music.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mf, '-ac', '1', '-ar', str(SR), mw], check=True)
        m, _ = rd(mw)
        off = int(SR * (hash(q['id']) % 60))
        m = np.resize(m[off:] if off < len(m) - len(buf) else m, len(buf))
        m = m / max(1e-9, rms(m)) * 0.16
        duck = np.full(len(buf), 0.30)
        for t0, x in zip(starts, clips):
            duck[int(t0 * SR):int(t0 * SR) + len(x)] = 0.17
        k = np.ones(int(SR * 0.25)) / int(SR * 0.25)
        duck = np.convolve(duck, k, mode='same')
        fade = np.minimum(1, np.arange(len(buf)) / (SR * 0.4)) * np.minimum(1, (len(buf) - np.arange(len(buf))) / (SR * 1.2))
        buf += m * duck * fade
    buf = np.clip(buf / max(1e-9, np.abs(buf).max()) * 0.9, -1, 1)
    wav = os.path.join(tmp, 'mix.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((buf * 32767).astype(np.int16).tobytes())
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', os.path.join(frames, '%05d.jpg'), '-i', wav, '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                    '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out], check=True)
    shutil.rmtree(tmp, ignore_errors=True)
    print(json.dumps({'file': os.path.relpath(out, ROOT), 'question': q['id'], 'from': q['_day'], 'prompt': prompt, 'dur': dur}))


if __name__ == '__main__':
    main()
