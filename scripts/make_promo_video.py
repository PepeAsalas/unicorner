#!/usr/bin/env python3
"""Game promo videos: the real game recorded on the site, cut into shots, Horacio presenting, his pixel hand tapping.
Daily 5 ("Love Krillion? You'll love the football version"): Brazilians in the Premier League, Roberto Firmino =
tap-in, rewind, Fábio Rochemback = SCREAMER.

usage: python3 scripts/make_promo_video.py daily5 --out reels/promo-daily5.mp4 [--free]
--free: Kokoro voices (mock-ups). Otherwise Horacio is ElevenLabs Chris. Player names in their own language (CLAUDE.md).
"""
import argparse, json, os, shutil, subprocess, sys, tempfile, wave
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_question_video as Mq  # noqa: E402
import make_wavelength_video as Mw  # noqa: E402

ROOT, SR = Mq.ROOT, Mq.SR


def record(out, answer, qid, kit):
    subprocess.run(['node', os.path.join(ROOT, 'scripts', 'promo_record_daily.js'), out, answer, qid, kit], check=True)
    d = json.load(open(os.path.join(out, 'frames.json')))
    f0 = d['frames'][0]
    d['m'] = {k: v - f0 for k, v in d['marks'].items()}
    d['rel'] = [x - f0 for x in d['frames']]
    return d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('game', choices=['daily5'])
    ap.add_argument('--out', required=True)
    ap.add_argument('--free', action='store_true')
    a = ap.parse_args()
    tmp = tempfile.mkdtemp(prefix='promo-')
    # a question people love (Brazilians in the Premier League), a well-known tap-in and a deep-cut screamer,
    # each take with the game's unicorn in a different skin
    r1 = record(os.path.join(tmp, 'r1'), 'Roberto Firmino', 'w109', 'leopard')
    r2 = record(os.path.join(tmp, 'r2'), 'Fábio Rochemback', 'w109', 'gold')
    H = lambda s: (s, 'H', 'en-us')
    items = [H("Love Krillion? You'll love the football version!"), H('Five football questions, every day.'), H('Name a player from Brazil who played in the Premier League.'),
             ('Roberto Firmino?', 'pm_alex', 'pt-br'), H('Tap-in. Ten points.'), H('But!'), ('Fábio Rochemback?', 'pm_alex', 'pt-br'),
             H('Screamer! A hundred points!'), H('The rarer your answer, the more you score!'), H('Unicorner. Free, every day. Link in bio!')]
    if a.free:
        Mw.kokoro(items, os.path.join(tmp, 'vo'))
    else:
        Mw.kokoro([x for x in items if x[1] != 'H'], os.path.join(tmp, 'names'))
        Mq.tts([x[0] for x in items], os.path.join(tmp, 'vo'))
        j = 0
        for i, x in enumerate(items, 1):
            if x[1] != 'H':
                j += 1
                shutil.copy(os.path.join(tmp, 'names', f't{j}.wav'), os.path.join(tmp, 'vo', f't{i}.wav'))
    clips = []
    for i in range(1, len(items) + 1):
        x, _ = Mq.rd(os.path.join(tmp, 'vo', f't{i}.wav'))
        clips.append(x * (0.16 / Mq.rms(x)))
    d = [len(x) / SR for x in clips]
    m1, m2 = r1['m'], r2['m']
    shots, starts, taps, titles, poses = [], [0.0] * len(items), [], [], []
    def shot(rec, frm, to, at, mode='phone', speed=1, **kw):
        s = dict(rec=rec, **{'from': frm}, to=to, at=at, mode=mode, speed=speed, **kw)
        shots.append(s)
        return at + (to - frm) / speed
    CARD = [10, 135, 370, 440]   # the question card on the phone, CSS px
    # 0: the hook over the real question screen, dimmed
    t = shot('r1', m1['question'] + 0.2, m1['question'] + 0.25, 0, 'phone', 0.025, dim=0.6)
    starts[0] = 0.25
    titles.append([0.1, t, [['LOVE KRILLION?', 150, 'gold'], ["YOU'LL LOVE THE", 96, 'cream'], ['FOOTBALL VERSION', 104, 'cream']], 760, True])
    poses.append([0, t, 'wink'])
    # 1: the home page, the hand taps PLAY
    a1 = t
    t = shot('r1', m1['home'] - 0.1, m1['question'] + 0.3, t)
    starts[1] = a1 + 0.1
    taps.append(dict(rec='r1', t=a1 + (m1['tap-play'] - (m1['home'] - 0.1)), x=r1['boxes']['play']['x'] + r1['boxes']['play']['width'] / 2, y=r1['boxes']['play']['y'] + r1['boxes']['play']['height'] / 2))
    # 2: close on the question; the hand taps the box, types, taps SUBMIT
    a2 = t
    sp = 1.25
    t = shot('r1', m1['question'] + 0.3, m1['tap-submit'] + 0.35, t, 'zoom', sp, crop=CARD)
    starts[2] = a2 + 0.05
    for k, b in (('tap-input', 'inp'), ('tap-submit', 'sub')):
        bx = r1['boxes'][b]
        taps.append(dict(rec='r1', t=a2 + (m1[k] - (m1['question'] + 0.3)) / sp, x=bx['x'] + bx['width'] * (0.3 if b == 'inp' else 0.5), y=bx['y'] + bx['height'] / 2))
    # 3: the reveal: tap-in
    a3 = t
    rs = 1.5
    t = shot('r1', m1['tap-submit'] + 0.35, m1['tap-submit'] + 4.0, t, 'zoom', rs, crop=CARD)
    starts[3] = a3 + (2.0 / rs)
    starts[4] = starts[3] + d[3] + 0.1
    t = max(t, starts[4] + d[4] + 0.1)
    # 4: rewind, "but…"
    rw = [t, t + 0.75]
    starts[5] = t + 0.1
    t += 0.75
    # 5: take two: Michael Owen typed and submitted, quicker
    a5 = t
    sp2 = 1.6
    t = shot('r2', m2['tap-input'] - 0.15, m2['tap-submit'] + 0.35, t, 'zoom', sp2, crop=CARD)
    for k, b in (('tap-input', 'inp'), ('tap-submit', 'sub')):
        bx = r2['boxes'][b]
        taps.append(dict(rec='r2', t=a5 + (m2[k] - (m2['tap-input'] - 0.15)) / sp2, x=bx['x'] + bx['width'] * (0.3 if b == 'inp' else 0.5), y=bx['y'] + bx['height'] / 2))
    # 6: the screamer
    a6 = t
    rs2 = 1.35
    t = shot('r2', m2['tap-submit'] + 0.35, m2['tap-submit'] + 4.4, t, 'zoom', rs2, crop=CARD, push=True)
    scream = a6 + (3.25 - 0.35) / rs2
    starts[6] = scream - d[6] - 0.05
    starts[7] = scream + 0.05
    poses.append([scream, scream + 1.2, 'excited'])
    t = max(t, starts[7] + d[7] + 0.15)
    shots[-1]['to'] = shots[-1]['from'] + (t - a6) * rs2   # hold the last frame long enough
    # 7: the rule, over the screamer
    titles.append([t, t + max(1.9, d[8] + 0.3), [['THE RARER', 120, 'gold'], ['YOUR ANSWER,', 104, 'cream'], ['THE MORE', 104, 'cream'], ['YOU SCORE', 120, 'gold']], 760, False])
    shots.append(dict(rec='r2', **{'from': m2['done'] - 0.2}, to=m2['done'] - 0.15, at=t, mode='zoom', speed=0.02, crop=CARD, dim=0.6))
    starts[8] = t + 0.1
    t += max(1.9, d[8] + 0.3)
    t_end = t
    starts[9] = t_end + 0.5
    dur = round(max(t_end + 4.0, starts[9] + d[9] + 0.8), 1)
    # no gaps: each shot holds its last frame until the next one starts
    shots.sort(key=lambda x: x['at'])
    for s_, n_ in zip(shots, shots[1:]):
        need = (n_['at'] - s_['at']) * s_['speed']
        if s_['to'] - s_['from'] < need:
            s_['to'] = s_['from'] + need
    # mouth + captions
    vob = np.zeros(int(SR * (dur + 0.5)))
    for t0, x in zip(starts, clips):
        Mq.put(vob, x, t0)
    hop = SR // 30
    lv = np.array([np.sqrt(np.mean(vob[i * hop:(i + 1) * hop] ** 2)) for i in range(int(dur * 30) + 2)])
    pk = np.percentile(lv[lv > 1e-4], 95)
    loud = lv >= pk * 0.12
    mouth = [2 if loud[max(0, i - 3):i + 4].any() else 0 for i in range(len(lv))]
    words = []
    for idx in (1, 2, 4, 7):
        ws = items[idx][0].split(); tot = sum(len(w) + 2 for w in ws); acc = 0
        for w in ws:
            words.append([round(starts[idx] + d[idx] * acc / tot, 3), w.strip('!?,.'), w.strip('!?,.').lower() in ('tap-in', 'ten', 'screamer', 'hundred', 'five', 'every', 'day')]); acc += len(w) + 2
    words.sort()
    recs = {r: {'dir': 'file://' + os.path.join(tmp, r), 'frames': R['rel'], 'vp': R['vp']} for r, R in (('r1', r1), ('r2', r2))}
    Q = {'recs': recs, 'shots': shots, 'taps': taps, 'titles': titles, 'poses': poses, 'rewind': rw, 'confetti': scream, 'end': t_end, 'dur': dur,
         'mouth': mouth, 'words': words, 'endLines': [['FREE DAILY FOOTBALL QUIZ', 'cream'], ["TODAY'S 5 ARE UP", 'gold']]}
    frames = os.path.join(tmp, 'out'); os.makedirs(frames)
    js = os.path.join(tmp, 'render.js')
    open(js, 'w').write(r"""
const {chromium}=require('playwright');
(async()=>{const [,,url,q,dir]=process.argv;const b=await chromium.launch({args:['--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1080,height:1920}});await p.addInitScript(q=>{window.Q=JSON.parse(q)},q);
await p.goto(url);await p.evaluate(()=>window.__ready);const m=await p.evaluate(()=>window.__meta);const n=Math.round(m.dur*m.fps);
for(let i=0;i<n;i++){await p.evaluate(t=>window.__seek(t),i/m.fps);await p.screenshot({path:`${dir}/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:92})}
await b.close()})();""")
    subprocess.run(['node', js, 'file://' + os.path.join(ROOT, 'video', 'promo', 'comp.html'), json.dumps(Q), frames], check=True)
    buf = np.zeros(int(SR * (dur + 0.5)))
    def sfx(name, t0, gain=1.0):
        f = os.path.join(ROOT, 'audio', 'sfx', name + '.mp3')
        w = os.path.join(tmp, name + '.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-ac', '1', '-ar', str(SR), w], check=True)
        x, _ = Mq.rd(w)
        Mq.put(buf, x / max(1e-9, Mq.rms(x)) * 0.16 * gain, t0)
    sfx('whistle-start', 0.0, 0.8)
    for c in range(0, int(dur), 8):
        sfx('crowd', c, 0.12)
    for t0, x in zip(starts, clips):
        Mq.put(buf, x, t0)
    for tp in taps:
        Mq.put(buf, Mq.tone(1400, .04, .12, 90), tp['t'])
    for s in shots[1:]:
        sfx('whoosh', s['at'] - 0.1, 0.35)
    Mq.put(buf, Mq.noise(.7, .25, 3, .5), rw[0])
    sfx('pop', starts[3], 0.6)
    sfx('pop', scream, 1.0)
    sfx('whistle-full', dur - 3.6, 0.7)
    buf = np.clip(buf / max(1e-9, np.abs(buf).max()) * 0.9, -1, 1)
    wav = os.path.join(tmp, 'mix.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((buf * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', os.path.join(frames, '%05d.jpg'), '-i', wav, '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                    '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', a.out], check=True)
    shutil.rmtree(tmp, ignore_errors=True)
    print(json.dumps({'file': a.out, 'dur': dur}))


if __name__ == '__main__':
    main()
