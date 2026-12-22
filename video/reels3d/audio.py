"""Free, offline sound for the 3D reels: Kokoro + Piper voices, small synthesised effects and audio/sfx/*.mp3 (no paid voices, no music).
python audio.py <models folder> <out folder> [video,...]   -> <out>/<video>.wav, and a report of lines that run into each other.
Player names are said by a voice in the player's own language. Croatian has no free voice: Serbian (same sounds) says Modrić and Rakitić. The free French voice is a woman's."""
import sys, os, json, subprocess, numpy as np
from functools import lru_cache
M, OUT = sys.argv[1], sys.argv[2]; R = 24000; HERE = os.path.dirname(os.path.abspath(__file__)); SFX = HERE + '/../../audio/sfx/'
_k = None
def kokoro(v, t, sp, lang):
    global _k
    if _k is None:
        from kokoro_onnx import Kokoro
        _k = Kokoro(M + '/kokoro.onnx', M + '/voices.bin')
    a, r = _k.create(t, voice=v, speed=sp, lang=lang); return np.asarray(a, np.float32), r
@lru_cache(None)
def pv(n):
    from piper import PiperVoice
    return PiperVoice.load(f'{M}/{n}.onnx')
def piper(n, t, sp):
    from piper import SynthesisConfig
    c = list(pv(n).synthesize(t, SynthesisConfig(length_scale=1 / sp))); return np.concatenate([x.audio_float_array for x in c]), c[0].sample_rate
# who speaks: kokoro (voice, language) or piper (model)
V = {'en': ('am_michael', 'en-us'), 'dave': ('bm_daniel', 'en-gb'), 'host': ('bm_george', 'en-gb'), 'gb': ('bm_george', 'en-gb'),
     'cu': ('em_santa', 'es'), 'ho': ('em_alex', 'es'), 'es': ('em_alex', 'es'), 'esn': ('em_alex', 'es'),
     'br': ('pm_alex', 'pt-br'), 'fr': ('ff_siwis', 'fr-fr'), 'it': ('im_nicola', 'it'),
     'pl': 'pl_PL-darkman-medium', 'de': 'de_DE-thorsten-medium', 'sv': 'sv_SE-nst-medium', 'nl': 'nl_NL-ronnie-medium', 'no': 'no_NO-talesyntese-medium', 'hr': 'sr_RS-serbski_institut-medium'}
def rs(a, r):
    if r == R: return a
    n = int(len(a) * R / r); return np.interp(np.arange(n) * r / R, np.arange(len(a)), a).astype(np.float32)
def trim(a):
    w = 240; e = np.sqrt(np.convolve(a * a, np.ones(w) / w, 'same')); i = np.where(e > .012 * max(1e-6, np.abs(a).max()) + .003)[0]
    return a[max(0, i[0] - 1900):i[-1] + 1400] if len(i) else a
EL = os.environ.get('EL')  # folder with the ElevenLabs takes (el.py): used when there is one for this line, trimmed and sped up a touch only if the next line needs the room
def level(a): loud = np.sqrt(np.mean(a[np.abs(a) > .02] ** 2)) if (np.abs(a) > .02).any() else 1; return np.tanh(a * (.17 / loud) * 1.1) * .95
def take(n, i, j, room=None):
    f = f"{EL}/{A[n].get('takes', n)}-{i}-{j}.wav"
    def rd(x=1): return trim(np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', f'atempo={x:.3f}', '-f', 'f32le', '-ac', '1', '-ar', str(R), '-'], capture_output=True, check=True).stdout, np.float32).copy())
    a = rd(); k = len(a) / R / room if room else 1
    return level(rd(min(k, 1.14)) if k > 1 else a)
def say(who, text, sp):
    v = V[who]; a, r = kokoro(v[0], text, sp, v[1]) if isinstance(v, tuple) else piper(v, text, sp)
    a = trim(rs(a, r)); loud = np.sqrt(np.mean(a[np.abs(a) > .02] ** 2)) if (np.abs(a) > .02).any() else 1
    return np.tanh(a * (.17 / loud) * 1.1) * .95
# --- effects
def env(n, d): return np.exp(-np.arange(n) / R * d)
def tone(f, s, d=8, h=(1, .3, .1)):
    n = int(s * R); t = np.arange(n) / R; f = np.asarray(f(t)) if callable(f) else np.full(n, f); p = 2 * np.pi * np.cumsum(f) / R
    a = sum(k * np.sin(p * (i + 1)) for i, k in enumerate(h)); a *= env(n, d); a[:60] *= np.linspace(0, 1, 60); a[-60:] *= np.linspace(1, 0, 60); return a
rng = np.random.default_rng(4)
def noise(s, d, lp=1): n = int(s * R); a = rng.standard_normal(n); a = np.convolve(a, np.ones(lp) / lp, 'same'); a /= np.abs(a).max(); return a * env(n, d)
def join(*p):
    n = max(int(o * R) + len(a) for o, a in p); z = np.zeros(n)
    for o, a in p: z[int(o * R):int(o * R) + len(a)] += a
    return z
def mp3(n):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', SFX + n + '.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(R), '-'], capture_output=True, check=True).stdout; a = np.frombuffer(b, np.float32).copy(); return a / np.abs(a).max()
FX = {'tick': lambda: tone(1500, .05, 70), 'tock': lambda: tone(1100, .05, 70), 'ding': lambda: join((0, tone(988, .5, 7)), (.09, tone(1319, .8, 5))),
      'buzz': lambda: np.tanh(tone(140, .5, 2, (1, .7, .6, .5, .4, .3)) * 2) * .6, 'thud': lambda: join((0, tone(lambda t: 130 - 60 * np.minimum(1, t * 6), .3, 12)), (0, noise(.12, 30, 8) * .5)),
      'fall': lambda: tone(lambda t: 1300 * np.exp(-t * 2.2), .7, 1.6, (1, .1)), 'coin': lambda: join((0, tone(1319, .1, 20)), (.07, tone(1760, .4, 9))),
      'zap': lambda: tone(lambda t: 500 * np.exp(-t * 3), 1, 2, (1, .6, .5, .4)) * .7, 'clunk': lambda: join((0, noise(.08, 40, 3)), (.02, tone(90, .4, 9))),
      'kick': lambda: join((0, tone(lambda t: 190 - 110 * np.minimum(1, t * 9), .16, 20)), (0, noise(.03, 90, 2) * .5)), 'pop': lambda: mp3('pop'), 'whoosh': lambda: mp3('whoosh'),
      'cheer': lambda: mp3('crowd')[:int(2.6 * R)] * np.minimum(1, np.linspace(3.2, 0, int(2.6 * R))[:len(mp3('crowd'))]), 'whistle': lambda: mp3('whistle-start')}
FX.update({'mar': lambda: join((0, tone(220, .9, 5.5, (1, .12, .02, .22))), (0, tone(2200, .03, 150, (1,)) * .25)), 'beep': lambda: join((0, tone(660, .22, 13, (1, .25, .1))), (0, tone(110, .16, 18) * .7)), 'beat': lambda: join((0, tone(lambda t: 85 - 35 * np.minimum(1, t * 8), .28, 12)), (.17, tone(70, .22, 14) * .7)),
      'clack': lambda: join((0, tone(2300, .07, 75, (1, .5, .25)) * .8), (0, tone(3900, .04, 120, (1,)) * .5), (0, noise(.006, 300) * .4)),
      'wall': lambda: join((0, tone(620, .09, 55, (1, .5, .2))), (0, noise(.01, 200, 2) * .4)),
      'slice': lambda: join((0, noise(.3, 9, 1) * np.linspace(0, 1, int(.3 * R)) ** 2 * 1.2), (.16, tone(5200, .3, 14, (1, .4)) * .22)),
      'pops': lambda: join(*[(i * .028, tone(900 + 900 * rng.random(), .05, 80, (1, .4)) * (.4 + .6 * rng.random())) for i in range(7)]),
      'pour': lambda: join(*[(rng.random() ** 1.6 * .8, tone(1800 + 2600 * rng.random(), .04, 110, (1, .4)) * (.2 + .5 * rng.random())) for i in range(140)]),
      'spin': lambda: tone(700, .03, 120, (1, .6, .3)), 'boom': lambda: join((0, tone(lambda t: 95 - 45 * np.minimum(1, t * 3), .9, 4.5)), (0, noise(.25, 14, 12) * .6)),
      'bass': lambda: join(*[(i * .24, tone(lambda t: 120 - 65 * np.minimum(1, t * 10), .2, 14)) for i in range(4)]), 'toast': lambda: join((0, noise(.02, 160, 2) * .7), (.01, tone(lambda t: 380 + 260 * np.minimum(1, t * 8), .22, 13, (1, .5, .3)))),
      'door': lambda: join((0, noise(.35, 7, 40) * .7), (.02, tone(70, .3, 10)))})
G = {'mar': .3, 'beep': .3, 'beat': .7, 'clack': .16, 'wall': .16, 'slice': .3, 'pops': .16, 'pour': .16, 'spin': .09, 'boom': .5, 'bass': .3, 'toast': .3, 'door': .3, 'tick': .10, 'tock': .10, 'ding': .20, 'buzz': .18, 'thud': .5, 'fall': .13, 'coin': .16, 'zap': .2, 'clunk': .4, 'kick': .35, 'pop': .25, 'whoosh': .2, 'cheer': .30, 'whistle': .22}
@lru_cache(None)
def fx(n): return FX[n]()
def ticks(a, b, step=.5): return [(round(a + i * step, 2), 'tick' if i % 2 == 0 else 'tock') for i in range(int(round((b - a) / step)))]
A = json.load(open(HERE + '/audio.json'))
def build(n):
    v = A[n]; L = int(v['dur'] * R); voc = np.zeros(L + R * 3); f = np.zeros(L + R * 3); prev = (0, ''); rep = []
    for li, ln in enumerate(v['say']):
        room = (v['say'][li + 1][0] if li + 1 < len(v['say']) else v['dur'] - .1) - ln[0] - .06
        t, parts = ln[0], ln[1]; sp = ln[2] if len(ln) > 2 else 1.1; o = t
        if isinstance(parts, str): parts = [[v['by'], parts]]
        x = join(*[(0, np.zeros(1))])
        for i, (w, s) in enumerate(parts): x = np.concatenate([x, np.zeros(int(.05 * R)) if i else x[:0], take(n, li, i, room if len(parts) == 1 else None) if EL and os.path.exists(f"{EL}/{v.get('takes', n)}-{li}-{i}.wav") else say(w, s, sp)])
        if t < prev[0] - .02: rep.append(f'  OVERLAP {n} {t}: "{parts[0][1][:30]}" starts {prev[0]-t:.2f}s before "{prev[1][:30]}" ends')
        voc[int(t * R):int(t * R) + len(x)] += x[:len(voc) - int(t * R)]; prev = (t + len(x) / R, parts[-1][1])
    if prev[0] > v['dur']: rep.append(f'  TOO LONG {n}: ends {prev[0]:.2f} of {v["dur"]}')
    ev = [tuple(e) for e in v.get('fx', [])]
    for a, b in v.get('ticks', []): ev += ticks(a, b)
    for t, k, *o in ev:
        x = fx(k) * G[k] * (o[0] if o else 1); i = int(t * R)
        if len(o) > 1: x = np.interp(np.arange(0, len(x) - 1, o[1]), np.arange(len(x)), x)
        x = x[:max(0, len(f) - i)]; f[i:i + len(x)] += x
    if v.get('crowd'):
        c = mp3('crowd'); m = c[int(.5 * R):-int(.5 * R)]; q = int(.4 * R); u = m[:-q].copy(); u[:q] = u[:q] * np.linspace(0, 1, q) + m[-q:] * np.linspace(1, 0, q); bed = np.tile(u, L // len(u) + 2)[:len(f)]; f[:len(bed)] += bed * v['crowd']
    # effects step back while someone is talking
    e = np.convolve(np.abs(voc), np.ones(2400) / 2400, 'same'); f *= 1 - .55 * np.clip(e / .05, 0, 1)
    y = (voc + f)[:L]; y = np.tanh(y * 1.05); y[-2400:] *= np.linspace(1, 0, 2400); y *= .89 / np.abs(y).max()
    import wave; w = wave.open(f'{OUT}/{n}.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()
    print(n, f'{prev[0]:.1f}/{v["dur"]}', *rep, sep='\n' if rep else ' ')
for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else A): build(n)
