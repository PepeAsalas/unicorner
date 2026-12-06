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
# a cheeky "storytime" comedy bed, written here: plucked strings, marimba, woodblock — the reference's palette, an original tune
BPM = 136; B = 60 / BPM
def pluck(f, d, bright=.5, seed=1):            # Karplus-Strong pizzicato
    n = int(SR * (d + .25)); p = max(2, int(SR / f)); rng = np.random.default_rng(seed)
    buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]; j = (i + 1) % p
        buf[i % p] = .5 * (buf[i % p] + buf[j]) * (.985 + .012 * bright)
    t = np.arange(n) / SR; return signal.lfilter(*signal.butter(2, min(.99, (1500 + 3000 * bright) / (SR / 2))), out) * np.exp(-t * 7)
def marimba(f, d=.3):
    n = int(SR * (d + .4)); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) + .25 * np.sin(2 * np.pi * f * 3.9 * t) * np.exp(-t * 30) + .1 * np.sin(2 * np.pi * f * 10 * t) * np.exp(-t * 60)) * np.exp(-t * 9) * np.minimum(1, t / .002)
def wood(f=1100, seed=0):
    n = int(SR * .05); t = np.arange(n) / SR; x = np.random.default_rng(seed).standard_normal(n)
    return (signal.lfilter(*signal.butter(2, [f * .8 / (SR / 2), f * 1.25 / (SR / 2)], 'band'), x) * 3 + np.sin(2 * np.pi * f * t)) * np.exp(-t * 90)
def bassoon(f, d):
    n = int(SR * (d + .08)); t = np.arange(n) / SR; ph = np.cumsum(f * (1 + .004 * np.sin(2 * np.pi * 5 * t)) / SR) % 1
    x = signal.lfilter(*signal.butter(2, 1200 / (SR / 2)), np.where(ph < .3, 1., -1.)); return x * np.minimum(1, t / .03) * np.where(t < d, 1, np.exp(-(t - d) * 30))
PL = {}
def pl(note, d, br=.5, seed=1):
    k = (note, round(d, 2), br, seed)
    if k not in PL: PL[k] = pluck(hz(note), d, br, seed)
    return PL[k]
PROG_MAJ = [('F', 'F2', ['F', 'A', 'C']), ('D', 'D2', ['D', 'F', 'A']), ('A#', 'A#1', ['A#', 'D', 'F']), ('C', 'C2', ['C', 'E', 'G'])]
PROG_MIN = [('D', 'D2', ['D', 'F', 'A']), ('A#', 'A#1', ['A#', 'D', 'F']), ('G', 'G1', ['G', 'A#', 'D']), ('A', 'A1', ['A', 'C#', 'E'])]
# the tune: 2 bars per chord pair, eighth-note grid; None = rest. Sneaky, staccato, ends each phrase on a little turn.
TUNE = [['A4', None, 'C5', 'A4', 'F4', None, 'G4', 'A4'], ['F4', None, 'D4', 'F4', 'A4', None, 'G4', 'F4'],
        ['D5', None, 'C5', 'A#4', 'A4', None, 'G4', 'F4'], ['E4', 'G4', 'C5', None, 'A#4', 'A4', 'G4', None]]
def bar(t0, i, prog, tune=True, perc=True, g=1.0, minor=False):
    ch, root, notes = prog[i % 4]
    for b in range(4):
        tb = t0 + b * B
        bn = root if b % 2 == 0 else notes[2] + str(int(root[-1]) + (0 if notes[2] > root[:-1] else 1))
        put(pl(bn, B * .5, .35, b), tb, .55 * g)                                   # walking pizz bass
        put(pl(notes[(b + 1) % 3] + '3', B * .3, .6, b + 7), tb + B / 2, .22 * g)  # offbeat pizz chord tone
        if perc:
            put(wood(1150 if b % 2 else 820, b), tb + (B / 2 if b % 2 else 0), .16 * g)
            if b == 3: put(wood(1500, 9), tb + B * .75, .1 * g)
    if tune:
        line = TUNE[i % 4] if not minor else [None if n is None else n.replace('A4', 'A4').replace('F4', 'D4') for n in TUNE[i % 4]]
        for k, nn in enumerate(line):
            if nn: put(marimba(hz(nn)), t0 + k * B / 2, .22 * g)
def run(t_from, t_to, prog, **kw):
    t = t_from; i = 0
    while t + 4 * B <= t_to + 0.01:
        bar(t, i, prog, **kw); t += 4 * B; i += 1
    return t
def sting(t0, g=1.0):      # the reference's kind of ending: a low stab, then a quick rising run
    put(pl('F1', .5, .2, 3), t0, .9 * g); put(pl('F2', .5, .3, 4), t0, .6 * g); put(bassoon(hz('F2'), .35), t0, .35 * g)
    for k, nn in enumerate(['C4', 'F4', 'A4', 'C5', 'F5']): put(marimba(hz(nn)), t0 + .35 + k * .07, .28 * g)
toDinner, silence, toDate, gone, toMates, toNight, buzz, dive, ladder, messi, bolton, scream, toAfter, logo = L(7)-.45, L(8), L(9)-.45, L(10)+.2, L(11)-.45, L(13)-.5, L(15), L(16)-.1, L(18), L(19), L(20), L(21), L(23)-.4, L(24)
run(0.3, silence - .1, PROG_MAJ, g=.9)                                   # the music stops dead on "Silence." (the gag)
run(silence + 1.1, toNight, PROG_MAJ, g=.9)
run(toNight + .05, buzz + 1.0, PROG_MIN, tune=True, perc=False, g=.7, minor=True)   # alone in his room: same tune, minor, no percussion
run(buzz + 1.0, scream - .05, PROG_MAJ, g=.95)
sting(scream - .02, 1.1)
run(scream + .9, logo - .1, PROG_MAJ, g=1.0)
sting(logo + .1, 1.0)
run(logo + 1.0, DUR - 1.2, PROG_MAJ, g=.9)
sting(DUR - 1.4, .9)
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
duck = 1 - 0.4 * np.clip(envv / (envv.max() * .25 + 1e-9), 0, 1)
musn = mus / (np.abs(mus).max() + 1e-9)
music = musn * duck * 0.5
mix = np.stack([vo * .95 + music, vo * .95 + music], 1) + sfx * .9
# master: loudness to ~-16 LUFS-ish by RMS, ceiling -4 dBFS
rms = np.sqrt(np.mean(mix[mix != 0] ** 2)); mix *= 10 ** (-17 / 20) / rms
pk = np.abs(mix).max(); ceil = 10 ** (-4 / 20)
mix = np.tanh(mix / ceil) * ceil
mix = mix[:int(SR * DUR)]
with wave.open(os.path.join(HERE, f'sound3-{VOICE}.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('sound.wav', round(len(mix) / SR, 2), 's, peak', round(20 * np.log10(np.abs(mix).max()), 1), 'dBFS')
