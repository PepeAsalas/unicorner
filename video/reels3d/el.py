"""The ElevenLabs takes. python3 el.py <out folder> [video,...]  -> <out>/<video>-<line>-<part>.wav (24 kHz mono), then: EL=<out> python audio.py ...
Each narrator reads a whole film in one go (so it sounds like one person talking, not a list of clips) and the take is cut at the pauses. Names go to a native speaker of the player's language.
The key is added by the network proxy; nothing secret lives here. A take already on disk is kept: delete it to record it again."""
import base64, json, os, re, subprocess, sys, urllib.request, concurrent.futures as cf, hashlib
H = os.path.dirname(os.path.abspath(__file__)); O = sys.argv[1]; A = json.load(open(H + '/audio.json')); os.makedirs(O + '/take', exist_ok=True)
V = {'en': ('usSww7z4IC5Q4S27jHMg', 'en'), 'es': ('3xjXAy89VOpN9hpysnXc', 'es'), 'cu': ('851ejYcv2BoNPjrkw93G', 'es'), 'br': ('7lu3ze7orhWaNeSPowWx', 'pt'), 'it': ('t3hJ92dgZhDVtsff084B', 'it'),
     'sv': ('ZMs9a3j1SLzirC7aygJQ', 'sv'), 'hr': ('kpx2bGcCm6NK1UJ5jxMH', 'hr'), 'nl': ('dLPO5AsXc3FZDbTh1IKa', 'nl')}; V['esn'] = V['es']
MOOD = {'race': '[excited, sports commentator] ', 'ring': '[emocionado, comentarista] ', 'balls-en': '[playful] ', 'balls-es': '[con ganas] ', 'still': '[playful] ', 'imp': '[playful] ', 'pause': '[dry, amused] ', 'both-en': '[excited] ', 'bored-en': '[deadpan, tired] ', 'gol': '[con ganas] ', 'carrera': '[divertido] ', 'both-es': '[con ganas] ', 'bored-es': '[aburrido, con ironía] ', 'regla': '[intrigante] '}
TAG = {"And then... you find Unicorner.": '[curious] ', "Nobody says that! A hundred.": '[excited] ', "Three a.m. Just one more.": '[whispers] ', "Y entonces... encuentras Unicorner.": '[curioso] ', "¡Eso no lo dice nadie! Cien.": '[emocionado] ', "Ya juega hasta la abuela.": '[riendo] ', "Ours is terrible.": '[sighs] ', "La nuestra, un desastre.": '[suspira] ', "Wrong socks!": '[laughs] '}
def call(voice, lang, text, f):
    if os.path.exists(f): return json.load(open(f))
    q = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128', data=json.dumps(dict(text=text, model_id='eleven_v4', language_code=lang, voice_settings=dict(stability=.45, similarity_boost=.8))).encode(), headers={'content-type': 'application/json'})
    d = json.load(urllib.request.urlopen(q, timeout=120)); json.dump(d, open(f, 'w')); return d
def film(n):
    A_ = A[n]; G = {}
    for i, l in enumerate(A_['say']):
        for j, (w, s) in enumerate(l[1] if isinstance(l[1], list) else [[A_['by'], l[1]]]): G.setdefault('es' if w == 'esn' and A_['by'] == 'es' else w, []).append((i, j, s))
    for w, L in G.items():
        text, at = '', []
        for k, (i, j, s) in enumerate(L):
            text += (TAG.get(s) or (MOOD.get(n) or MOOD.get(n[:8], '') if k == 0 and w == A_['by'] else '')); at.append((len(text), len(text) + len(s))); text += s + ('\n\n' if k < len(L) - 1 else '')
        f = f"{O}/take/{n}-{w}-{hashlib.md5(text.encode()).hexdigest()[:6]}"; d = call(*V[w], text, f + '.json'); open(f + '.mp3', 'wb').write(base64.b64decode(d['audio_base64'])); a = d['alignment']; S, E = a['character_start_times_seconds'], a['character_end_times_seconds']; C = ''.join(a['characters'])
        if len(C) != len(text): print('  alignment differs', n, w, len(C), len(text))
        for k, ((i, j, s), (x, y)) in enumerate(zip(L, at)):
            y = min(y, len(E)); t0, t1 = S[x], E[y - 1]; lo = E[at[k - 1][1] - 1] if k else 0; hi = S[at[k + 1][0]] if k < len(L) - 1 else 1e9
            t0, t1 = max((lo + t0) / 2, t0 - .12), min((t1 + hi) / 2, t1 + .25)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t0:.3f}', '-t', f'{t1 - t0:.3f}', '-i', f + '.mp3', '-ac', '1', '-ar', '24000', f'{O}/{n}-{i}-{j}.wav'], check=True)
    return n
with cf.ThreadPoolExecutor(3) as p:
    for r in p.map(film, sys.argv[2].split(',')): print(r, 'ok')
