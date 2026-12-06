# Sound for "The useless superpower": an original chiptune bed (written here, not a known tune), the narration,
# and a small palette of effects in one room. Music drops out on "Silence." and the empty chair, goes minor in the
# bedroom, builds into the phone and lands on the Screamer.
import json, sys, wave, os
import numpy as np
from scipy import signal
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'scripts'))
import sfx_palette as P   # air, glass, wood, sub, bubble, impulse
SR = P.SR
DUR = 52.0
N = int(SR * (DUR + 1))
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'am_fenrir'
plan = json.load(open(os.path.join(HERE, f'vo2/{VOICE}/plan.json')))
VO = plan['VO']
L = lambda i: VO[i - 1]
DUR = float(int(plan['end'] + 3.2) + 1)
N = int(SR * (DUR + 1))

def rd(path):
    with wave.open(path) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
        if w.getnchannels() == 2: x = x.reshape(-1, 2).mean(1)
        sr = w.getframerate()
    if sr != SR: x = signal.resample_poly(x, SR, sr)
    return x

# ── voice ──
vo = np.zeros(N)
for i, t0 in enumerate(VO):
    x = rd(os.path.join(HERE, f'vo2/{VOICE}/t{i+1}.wav')); a = int(t0 * SR); vo[a:a + len(x)] += x[:N - a]
vo = vo / (np.abs(vo).max() + 1e-9) * 0.9

# ── music ──
NT = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
def hz(n): return 440 * 2 ** ((NT[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)
def env(n, d, a=.005, dec=4.0, sus=.45, r=.05):
    t = np.arange(n) / SR; e = np.minimum(1, t / a) * (sus + (1 - sus) * np.exp(-t * dec)); return e * np.where(t < d, 1, np.exp(-(t - d) / r * 3))
def pulse(f, d, duty=.25):
    n = int(SR * (d + .12)); t = np.arange(n) / SR; ph = np.cumsum(f * (1 + .003 * np.sin(2 * np.pi * 5.5 * t)) / SR) % 1
    return np.where(ph < duty, 1.0, -1.0) * env(n, d * .85)
def tri(f, d):
    n = int(SR * (d + .08)); t = np.arange(n) / SR; ph = (f * t) % 1; x = np.round((4 * np.abs(ph - .5) - 1) * 8) / 8
    return x * env(n, d * .9, dec=1.2, sus=.85)
def kick():
    n = int(SR * .18); t = np.arange(n) / SR; f = 50 + 90 * np.exp(-t * 40); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 18)
def hat(seed):
    n = int(SR * .035); t = np.arange(n) / SR; x = np.random.default_rng(seed).choice([-1., 1.], n); return x * np.exp(-t * 130)
mus = np.zeros(N)
def put(x, t, g):
    i = int(t * SR)
    if i >= N: return
    mus[i:i + len(x)] += x[:N - i] * g
BPM = 104; B = 60 / BPM
# two progressions: bright (I–V–vi–IV in C) and the bedroom (vi–IV–I–V, darker voicing)
BRIGHT = [('C', ['C', 'E', 'G']), ('G', ['G', 'B', 'D']), ('A', ['A', 'C', 'E']), ('F', ['F', 'A', 'C'])]
SAD = [('A', ['A', 'C', 'E']), ('F', ['F', 'A', 'C']), ('D', ['D', 'F', 'A']), ('E', ['E', 'G#', 'B'])]
LEAD = ['E5', 'G5', 'C6', 'G5', 'D5', 'G5', 'B5', 'G5', 'C5', 'E5', 'A5', 'E5', 'C5', 'F5', 'A5', 'F5']
def bar(t0, chord, notes, lead_i, lead=True, drums=True, g=1.0):
    root = hz(chord + '2')
    for b in range(4):
        tb = t0 + b * B
        put(tri(root if b % 2 == 0 else root * 1.5, B * .95), tb, .55 * g)          # bass: root / fifth
        for k in range(2):                                                            # arpeggio, eighths
            nn = notes[(b * 2 + k) % 3] + '4'; put(pulse(hz(nn), B * .45, .125), tb + k * B / 2, .10 * g)
        if drums:
            if b % 2 == 0: put(kick(), tb, .7 * g)
            put(hat(int(tb * 100)), tb + B / 2, .12 * g)
            if b % 2 == 1: put(hat(int(tb * 7)) * 1.6, tb, .18 * g)
        if lead: put(pulse(hz(LEAD[(lead_i * 4 + b) % 16]), B * .8, .25), tb, .15 * g)
# sections (seconds): bright 0.3–13.3 · out (silence) · bright 14.1–18.2 · out (empty chair) · bright 19.6–22.4 · sad 22.4–28.3 · build 28.3–38.1 · drop 38.1–44.9 · finale 44.9–52
t = 0.3; i = 0
def run(t_from, t_to, prog, **kw):
    t = t_from; i = 0
    while t + 4 * B <= t_to + 0.01:
        ch, notes = prog[i % 4]; bar(t, ch, notes, i, **kw); t += 4 * B; i += 1
    return t
toDinner, silence, toDate, gone, toMates, toNight, buzz, dive, ladder, messi, bolton, scream, toAfter, logo = L(7)-.45, L(8), L(9)-.45, L(10)+.2, L(11)-.45, L(13)-.5, L(15), L(16)-.1, L(18), L(19), L(20), L(21), L(23)-.4, L(24)
run(0.3, silence - .1, BRIGHT, lead=False, g=.8)
run(toDate, gone + .3, BRIGHT, lead=True, g=.85)
run(toMates, toNight, BRIGHT, lead=False, g=.85)
run(toNight + .05, buzz + 1.2, SAD, lead=False, drums=False, g=.7)
run(buzz + 1.2, scream - .05, BRIGHT, lead=False, g=.8)
run(scream, DUR, BRIGHT, lead=True, g=1.0)
# riser into the Screamer
n = int(SR * 2.3); tt = np.arange(n) / SR; ris = P.sweep_bp(np.random.default_rng(3).standard_normal(n), 300, 6000, q=2.5) * (tt / tt[-1]) ** 2
put(ris, scream - 2.3, .5)

# ── effects ──
S = P.Score(dur=DUR + 1, T60=0.9)
for th in [toDinner + .5, toDate + .5, toMates + .5, toNight + .55, toAfter + .5, logo + .1]: S.place(P.air(.42, 300, 3200, q=1.2), th - 0.26, .5, pan=-.3, pan_to=.3)
for th in [dive + .45, bolton + .55, scream - .02]: S.place(P.air(.38, 500, 4200, q=1.6), th - 0.3, .35)
for th in [L(2) - .1, L(4), L(5), L(6), toDinner + .55, L(12), buzz + .05, dive + .25, toAfter + .6, L(25), L(25) + .6]: S.place(P.bubble(520, .2), th, .45)
for i in range(5): S.place(P.glass(880 * 2 ** (i / 6), .5, .8), ladder + (4 - i) * .32 - .0 + (i - 4) * 0, .28, pan=.2)
for k in range(6): S.place(P.wood(900, .05), messi - .15 + k * .07, .25)
S.place(P.glass(523, .4, .5), messi + .45, .25)
S.place(P.sub(52, 1.2), scream, 1.0); S.place(P.glass(1046, 1.4, 1.2), scream, .55); S.place(P.air(.6, 2000, 300, q=.8), scream, .5)
for i in range(9): S.place(P.wood(220 + i * 18, .09), logo + .15 + i * .055, .35)
b = np.zeros(int(SR * 1.1)); tb = np.arange(len(b)) / SR; b = np.sign(np.sin(2 * np.pi * 180 * tb)) * (np.sin(2 * np.pi * 9 * tb) > 0) * np.exp(-tb * 1.2) * .25
S.place(b, buzz, .55)
for i in range(3): S.place(np.sign(np.sin(2 * np.pi * 220 * tb[:int(SR * .5)])) * .15 * np.exp(-tb[:int(SR * .5)] * 3), toAfter + .6 + i * .18, .5, pan=[-.5, .5, 0][i])
sfx = S.mix(peak_db=-6)[:N]
if sfx.ndim == 1: sfx = np.stack([sfx, sfx], 1)
if len(sfx) < N: sfx = np.pad(sfx, ((0, N - len(sfx)), (0, 0)))

# ── mix: duck the music under the voice ──
envv = np.abs(signal.hilbert(vo)); envv = signal.lfilter([1], [1, -0.9995], envv) * (1 - 0.9995)
duck = 1 - 0.55 * np.clip(envv / (envv.max() * .25 + 1e-9), 0, 1)
musn = mus / (np.abs(mus).max() + 1e-9)
music = musn * duck * 0.42
mix = np.stack([vo * .95 + music, vo * .95 + music], 1) + sfx * .9
# master: loudness to ~-16 LUFS-ish by RMS, ceiling -4 dBFS
rms = np.sqrt(np.mean(mix[mix != 0] ** 2)); mix *= 10 ** (-17 / 20) / rms
pk = np.abs(mix).max(); ceil = 10 ** (-4 / 20)
mix = np.tanh(mix / ceil) * ceil
mix = mix[:int(SR * DUR)]
with wave.open(os.path.join(HERE, f'sound2-{VOICE}.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('sound.wav', round(len(mix) / SR, 2), 's, peak', round(20 * np.log10(np.abs(mix).max()), 1), 'dBFS')
