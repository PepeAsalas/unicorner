# Places the two voices: the English narrator and the Brazilian announcer (every player name), with a pause between names.
# Writes vo/mix/plan.json: VO[i-1] = start of line i of vo/lines2.txt (lines left out start where the next one does).
import json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, 'vo', 'mix')
ORDER = [(1, .25), (2, .3), (3, .2), (4, .28), (5, .28), (6, .28), (7, .28), (8, .3), (9, .5), (10, .2), (11, .28), (12, .28), (13, .28), (14, .28), (15, .2), (16, .35)]
def rd(p):
    with wave.open(p) as w: return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768, w.getframerate()
t = 0; starts = {}; durs = {}; parts = []
for i, gap in ORDER:
    t += gap; x, sr = rd(os.path.join(D, f't{i}.wav')); starts[i] = round(t, 3); durs[i] = round(len(x) / sr, 3); parts.append((t, x)); t += len(x) / sr
n = 16; VO = []; DU = []
for i in range(1, n + 1):
    j = i
    while j not in starts: j += 1
    VO.append(starts[j]); DU.append(durs[i] if i in durs else 0)
json.dump({'VO': VO, 'durs': DU, 'end': round(t, 3)}, open(os.path.join(D, 'plan.json'), 'w'))
out = np.zeros(int(sr * (t + .5)))
for t0, x in parts: a = int(t0 * sr); out[a:a + len(x)] += x
out = out / np.abs(out).max() * .9
with wave.open(os.path.join(D, 'placed.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())
print('end', round(t, 2), 's;', {i: starts[i] for i, _ in ORDER})
