# Places the three voices with phrasing, not a fixed gap: lineups roll, a comic beat before the punchline,
# a breath between scenes. Every clip is matched to the same loudness so switching voices doesn't jump.
# Writes vo/mix/plan.json: VO[i-1] = start of line i of vo/lines.txt.
import json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, 'vo', 'mix')
# (line, pause before it)
ORDER = [(1, .25),
         (2, .5), (3, .14), (4, .18), (5, .18), (6, .18), (7, .18),      # 5 February rolls off
         (8, .45), (17, .55),                                              # "And in goal?" … "Nobody."
         (9, .75), (10, .14), (11, .18), (12, .18), (13, .18), (14, .18),  # 24 June
         (15, .3),                                                          # "And a real goalkeeper."
         (16, .6), (18, .4)]                                                # "Who wins?" … "Comment your birthday…"
def rd(p):
    with wave.open(p) as w: return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768, w.getframerate()
def rms(x): v = x[np.abs(x) > 0.02]; return np.sqrt(np.mean(v ** 2)) if len(v) else 1
t = 0; starts = {}; durs = {}; parts = []
for i, gap in ORDER:
    t += gap; x, sr = rd(os.path.join(D, f't{i}.wav')); x = x * (0.16 / rms(x))
    starts[i] = round(t, 3); durs[i] = round(len(x) / sr, 3); parts.append((t, x)); t += len(x) / sr
n = 18
json.dump({'VO': [starts[i] for i in range(1, n + 1)], 'durs': [durs[i] for i in range(1, n + 1)], 'end': round(t, 3)}, open(os.path.join(D, 'plan.json'), 'w'))
out = np.zeros(int(sr * (t + .5)))
for t0, x in parts: a = int(t0 * sr); out[a:a + len(x)] += x
out = out / np.abs(out).max() * .9
with wave.open(os.path.join(D, 'placed.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())
# the level-matched clips, for score.py
for i, _ in ORDER:
    x, sr = rd(os.path.join(D, f't{i}.wav')); x = np.clip(x * (0.16 / rms(x)), -1, 1)
    with wave.open(os.path.join(D, f'n{i}.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x * 32767).astype(np.int16).tobytes())
print('end', round(t, 2), 's')
