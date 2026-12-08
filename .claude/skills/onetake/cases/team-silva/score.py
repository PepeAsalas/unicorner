# Sound for "Team Silva": the narration, a night crowd, and a few effects in one room. No music (added by hand on the app).
import json, sys, wave, os
import numpy as np
from scipy import signal
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'scripts'))
import sfx_palette as P
SR = P.SR
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'am_puck'
plan = json.load(open(os.path.join(HERE, f'vo/{VOICE}/plan.json')))
VO = plan['VO']; L = lambda i: VO[i - 1]
VEND = plan['end']; TEND = VEND + 0.12; DUR = round(TEND + 2.0, 1); N = int(SR * (DUR + 1))
def rd(path):
    with wave.open(path) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
        if w.getnchannels() == 2: x = x.reshape(-1, 2).mean(1)
        sr = w.getframerate()
    return signal.resample_poly(x, SR, sr) if sr != SR else x
vo = np.zeros(N)
for i, t0 in enumerate(VO):
    x = rd(os.path.join(HERE, f'vo/{VOICE}/t{i+1}.wav')); a = int(t0 * SR); vo[a:a + len(x)] += x[:N - a]
vo = vo / (np.abs(vo).max() + 1e-9) * 0.9
rng = np.random.default_rng(11)
def noise(d): return rng.standard_normal(int(SR * d))
# the same times as comp.html
drops = [L(2), L(2)+.74, L(2)+1.58, L(4), L(5), L(6), L(7), L(7)+.34, L(7)+.88, L(7)+1.18, L(7)+1.62]
silva = [L(4)+.62, L(5)+1.14, L(6)+1.02]
T_ALL = L(7)+1.9
whips = [L(4)-.06, L(5)-.06, L(6)-.06, L(7)-.06]
S = P.Score(dur=DUR + 1, T60=1.1)
# a night crowd: murmur all through, gone for the twist, a roar on "all secretly Silvas" and at the question
tt = np.arange(int(SR * DUR)) / SR
crowd = signal.lfilter(*signal.butter(2, [250, 2200], 'band', fs=SR), noise(DUR))
env = 0.35 + 0.08 * np.sin(2 * np.pi * 0.37 * tt)
tw = (tt > L(3) - .05) & (tt < L(4) - .1); env[tw] *= 0.08
roar = np.exp(-np.clip(tt - T_ALL, 0, None) * 1.2) * (tt > T_ALL) * 1.6 + np.exp(-np.clip(tt - (L(8) + 1.6), 0, None) * 1.5) * (tt > L(8) + 1.6) * 0.9
S.place(crowd * (env + roar) * 0.22, 0, .5)
S.place(P.air(.9, 300, 2400, q=1.0), 0.1, .4)                                   # the opening sweep over the grass
for t in drops: S.place(P.sub(58, .35), t + .32, .7); S.place(P.wood(170, .1), t + .32, .45)   # each player lands
for t in whips: S.place(P.air(.32, 600, 4200, q=1.6), t - .12, .42, pan=-.3, pan_to=.3)          # camera whips
for t in silva: S.place(P.glass(1046, .9, 1.0), t, .38); S.place(P.glass(1568, .7, 1.0), t + .05, .22)   # SILVA in gold
S.place(P.sub(36, 1.2), L(3), .55)                                              # the twist: lights drop
for i, f in enumerate([523, 659, 784, 1046, 1318]): S.place(P.glass(f, .9, .8), T_ALL + i * .05, .25, pan=-.5 + i * .25)   # all Silvas
for i in range(9): S.place(P.wood(220 + i * 18, .09), TEND + .12 + i * .055, .35)   # the logo letters
S.place(P.glass(784, .8, .8), TEND + .85, .3)
sfx = S.mix(peak_db=-6)[:N]
if sfx.ndim == 1: sfx = np.stack([sfx, sfx], 1)
if len(sfx) < N: sfx = np.pad(sfx, ((0, N - len(sfx)), (0, 0)))
mix = np.stack([vo, vo], 1) * .95 + sfx * .85
rms = np.sqrt(np.mean(mix[mix != 0] ** 2)); mix *= 10 ** (-16 / 20) / rms
ceil = 10 ** (-4 / 20); mix = np.tanh(mix / ceil) * ceil
mix = mix[:int(SR * DUR)]
with wave.open(os.path.join(HERE, f'sound-{VOICE}.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('sound', round(len(mix) / SR, 2), 's')
