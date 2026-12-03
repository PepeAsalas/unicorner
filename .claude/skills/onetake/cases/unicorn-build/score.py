# Sound for "You built a unicorn": narration plus a few effects in one room. No music (added by hand later).
import json, sys, wave, os
import numpy as np
from scipy import signal
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'scripts'))
import sfx_palette as P
SR = P.SR
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'am_fenrir'
VD = os.environ.get('VODIR', 'vo2')
plan = json.load(open(os.path.join(HERE, f'{VD}/{VOICE}/plan.json')))
VO = plan['VO']; L = lambda i: VO[i - 1]
DUR = float(int(plan['end'] + 3.0) + 1); N = int(SR * (DUR + 1))
def rd(path):
    with wave.open(path) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
        if w.getnchannels() == 2: x = x.reshape(-1, 2).mean(1)
        sr = w.getframerate()
    return signal.resample_poly(x, SR, sr) if sr != SR else x
vo = np.zeros(N)
for i, t0 in enumerate(VO):
    x = rd(os.path.join(HERE, f'{VD}/{VOICE}/t{i+1}.wav')); a = int(t0 * SR); vo[a:a + len(x)] += x[:N - a]
vo = vo / (np.abs(vo).max() + 1e-9) * 0.9
rng = np.random.default_rng(7)
def noise(d): return rng.standard_normal(int(SR * d))
S = P.Score(dur=DUR + 1, T60=0.8)
# a night forest under it all: very quiet wind
wind = P.sweep_bp(noise(DUR), 220, 380, q=1.5) * .06; S.place(wind * np.minimum(1, np.arange(len(wind)) / SR / 2), 0, .35)
# wolves: low growls
for k, t in enumerate([L(1) + 1.9, L(1) + 2.7]):
    n = noise(1.0); tt = np.arange(len(n)) / SR
    g = signal.lfilter(*signal.butter(2, [70, 260], 'band', fs=SR), n) * (1 + .6 * np.sin(2 * np.pi * 22 * tt)) * np.sin(np.pi * tt / tt[-1]) * 2.5
    S.place(g, t, .55, pan=[-.5, .5][k])
# horn grows: rising glass run
for i in range(6): S.place(P.glass(440 * 2 ** (i / 4), .35, .5), L(2) + .55 + i * .08, .3)
S.place(P.wood(700, .05), L(2) + 1.3, .25)                       # the measure tick
S.place(P.air(.4, 2500, 400, q=1.2), L(3) + .1, .35)              # wolves back off
S.place(P.sub(60, .5), L(3) + 2.2, .7); S.place(P.wood(160, .12), L(3) + 2.2, .6)   # nose into the mud
S.place(P.sub(48, .6), L(4) + .4, .8); S.place(P.bubble(300, .25), L(4) + .45, .4)  # the neck bulks up
S.place(P.air(.9, 400, 5000, q=1.0), L(6) + .4, .4)              # coat turns white
S.place(P.bubble(700, .2), L(7) + 1.7, .35)                      # no partner
for i, f in enumerate([523, 659, 784, 1046, 1318, 1568, 2093]): S.place(P.glass(f, .5, .6), L(8) + .5 + i * .1, .22, pan=-.6 + i * .2)   # rainbow
S.place(P.wood(300, .08), L(9) + 1.6, .4); S.place(P.wood(250, .08), L(9) + 1.75, .4)   # WANTED stamp
for i in range(14): S.place(P.glass(1800 + 900 * ((i * 7) % 5), .6, .9), L(10) + .4 + i * .07, .12, pan=((i * 5) % 9 - 4) / 5)   # sparkle
S.place(P.sub(40, 1.4), L(11), .4)                                # the twist: a soft low swell
S.place(P.glass(1046, 1.2, 1.0), L(12), .4)                      # congratulations
S.place(P.air(.5, 300, 3200, q=1.2), L(13) + 1.1, .55, pan=-.3, pan_to=.3)   # whoosh to the pitch
crowd = signal.lfilter(*signal.butter(2, [300, 2500], 'band', fs=SR), noise(DUR - L(13) - 1.3)); tc = np.arange(len(crowd)) / SR
S.place(crowd * np.minimum(1, tc / 1.2) * (.6 + .4 * np.sin(2 * np.pi * .7 * tc) ** 2) * .5, L(13) + 1.35, .4)
for i in range(9): S.place(P.wood(220 + i * 18, .09), L(14) + .05 + i * .055, .35)   # logo letters
S.place(P.glass(784, .8, .8), L(14) + 2.2, .3)                   # the URL
sfx = S.mix(peak_db=-6)[:N]
if sfx.ndim == 1: sfx = np.stack([sfx, sfx], 1)
if len(sfx) < N: sfx = np.pad(sfx, ((0, N - len(sfx)), (0, 0)))
mix = np.stack([vo, vo], 1) * .95 + sfx * .8
rms = np.sqrt(np.mean(mix[mix != 0] ** 2)); mix *= 10 ** (-17 / 20) / rms
ceil = 10 ** (-4 / 20); mix = np.tanh(mix / ceil) * ceil
mix = mix[:int(SR * DUR)]
with wave.open(os.path.join(HERE, f'sound-{VOICE}.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('sound', round(len(mix) / SR, 2), 's')
