# Places the narration lines with hand-set pauses and writes vo2/<voice>/plan.json + an audition file.
# usage: python3 assemble_vo.py <voice> [--audition]
import json, os, sys, wave, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
voice = sys.argv[1]
D = os.path.join(HERE, 'vo2', voice)
LEAD = 0.5
# pause BEFORE each line (line 1 gets LEAD): where the story breathes
GAP = {2: .35, 3: .12, 4: .55, 5: .28, 6: .28, 7: .75, 8: 1.0, 9: .85, 10: .6, 11: .6, 12: .3, 13: .75, 14: .3,
       15: .85, 16: .45, 17: .3, 18: .25, 19: .5, 20: .55, 21: .6, 22: .7, 23: .55, 24: .8, 25: .3, 26: .75}
def rd(p):
    with wave.open(p) as w:
        sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
    return x, sr
n = len([l for l in open(os.path.join(HERE, 'vo2/lines.txt')) if l.strip()])
t = LEAD; starts = []; durs = []; parts = []
for i in range(1, n + 1):
    if i > 1: t += GAP.get(i, .35)
    x, sr = rd(os.path.join(D, f't{i}.wav')); starts.append(round(t, 3)); durs.append(round(len(x) / sr, 3)); parts.append((t, x)); t += len(x) / sr
end = t
json.dump({'VO': starts, 'durs': durs, 'end': round(end, 3)}, open(os.path.join(D, 'plan.json'), 'w'))
out = np.zeros(int(sr * (end + .5)))
for t0, x in parts: a = int(t0 * sr); out[a:a + len(x)] += x
out = out / np.abs(out).max() * .9
wp = os.path.join(D, 'placed.wav')
with wave.open(wp, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())
if '--audition' in sys.argv:
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wp, '-c:a', 'aac', '-b:a', '128k', os.path.join(HERE, f'audition-{voice}.m4a')], check=True)
print(voice, 'end', round(end, 2), 's')
