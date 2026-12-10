#!/usr/bin/env python3
"""Game promo videos: the real game recorded on the site, cut into shots, Horacio presenting, his pixel hand tapping.
Daily 5 ("Love Krillion? You'll love the football version"): Brazilians in the Premier League, Roberto Firmino =
tap-in, rewind, Fábio Rochemback = SCREAMER.
Home (the advent calendar): through door 2 into the penalty shootout (3 goals, a new background), back out, down the
whole home page.
Rosco ("Can you go A to Z in 5 minutes?"): an old Rosco played from A: five green in a row, a pass, a wrong one in red.

usage: python3 scripts/make_promo_video.py daily5|rosco|home --out reels/promo-daily5.mp4 [--free]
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


def voices(items, tmp, free):
    """items: (text, voice, lang); 'H' = Horacio (ElevenLabs Chris, or Kokoro when free). Returns the clips, levelled."""
    if free:
        Mw.kokoro(items, os.path.join(tmp, 'vo'))
    else:
        others = [x for x in items if x[1] != 'H']
        if others:
            Mw.kokoro(others, os.path.join(tmp, 'names'))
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
    return clips


def gapfill(shots):
    """no gaps: each shot holds its last frame until the next one starts"""
    shots.sort(key=lambda x: x['at'])
    for s_, n_ in zip(shots, shots[1:]):
        need = (n_['at'] - s_['at']) * s_['speed']
        if s_['to'] - s_['from'] < need:
            s_['to'] = s_['from'] + need


def finish(a, tmp, recs_, Q, items, clips, starts, events, cap_idx, hi, extra=None):
    """Horacio's mouth and the captions from the voice, render the comp frame by frame, mix the sound, encode."""
    dur = Q['dur']
    # never two lines at once
    sp = sorted((t0, t0 + len(x) / SR, i) for i, (t0, x) in enumerate(zip(starts, clips)))
    for (a0, a1_, i), (b0, _, j) in zip(sp, sp[1:]):
        if b0 < a1_ - 0.02:
            raise SystemExit(f'voice lines overlap: {items[i][0]!r} ends {a1_:.2f}s, {items[j][0]!r} starts {b0:.2f}s')
    vob = np.zeros(int(SR * (dur + 0.5)))
    for t0, x in zip(starts, clips):
        Mq.put(vob, x, t0)
    hop = SR // 30
    lv = np.array([np.sqrt(np.mean(vob[i * hop:(i + 1) * hop] ** 2)) for i in range(int(dur * 30) + 2)])
    pk = np.percentile(lv[lv > 1e-4], 95)
    loud = lv >= pk * 0.12
    mouth = [2 if loud[max(0, i - 3):i + 4].any() else 0 for i in range(len(lv))]
    words = []
    for idx in cap_idx:
        ws = items[idx][0].split(); tot = sum(len(w) + 2 for w in ws); acc = 0
        for w in ws:
            k = w.strip('!?,.…')
            words.append([round(starts[idx] + len(clips[idx]) / SR * acc / tot, 3), k, k.lower() in hi]); acc += len(w) + 2
    words.sort()
    Q = dict(Q, mouth=mouth, words=words, recs={r: {'dir': 'file://' + os.path.join(tmp, r), 'frames': R['rel'], 'vp': R['vp']} for r, R in recs_.items()})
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
    for name, t0, gain in events:
        sfx(name, t0, gain)
    for t0, x in zip(starts, clips):
        Mq.put(buf, x, t0)
    for tp in Q['taps']:
        Mq.put(buf, Mq.tone(1400, .04, .12, 90), tp['t'])
    if extra:
        extra(buf)
    buf = np.clip(buf / max(1e-9, np.abs(buf).max()) * 0.9, -1, 1)
    wav = os.path.join(tmp, 'mix.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((buf * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', os.path.join(frames, '%05d.jpg'), '-i', wav, '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                    '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', a.out], check=True)
    shutil.rmtree(tmp, ignore_errors=True)
    print(json.dumps({'file': a.out, 'dur': dur}))


def rosco(a, tmp):
    """The Rosco: one question per letter round the ring, 5 minutes. Recorded from an old day (served as today, so
    nothing current is spoiled): A to E right, F passed, G wrong. No player names spoken (Alderweireld is Flemish,
    which Kokoro can't say): Horacio calls the game instead."""
    out = os.path.join(tmp, 'r1')
    subprocess.run(['node', os.path.join(ROOT, 'scripts', 'promo_record_rosco.js'), out, '2026-11-20', json.dumps(
        [['answer', 'Alderweireld'], ['answer', 'Batistuta'], ['answer', 'Casa Pia'], ['answer', 'Dortmund'], ['answer', 'Essien'], ['pass'], ['answer', 'Galatasaray']])], check=True)
    r1 = json.load(open(os.path.join(out, 'frames.json')))
    r1['rel'] = r1['frames']
    m = r1['marks']
    H = lambda s: (s, 'H', 'en-us')
    items = [H('Can you go A to Z in five minutes?'), H('One football question for every letter.'), H('Right answer? Green!'), H('Five in a row!'),
             H("Stuck? Pass. You'll come back to it."), H('Get one wrong...'), H("It's red!"),
             H('A new Rosco every day. How far can you get? Comment your score!'), H('Unicorner. Free, every day. Link in bio!')]
    clips = voices(items, tmp, a.free)
    d = [len(x) / SR for x in clips]
    shots, starts, taps, titles, poses = [], [0.0] * len(items), [], [], []
    def shot(frm, to, at, mode='phone', speed=1, **kw):
        if mode == 'phone':
            kw = dict(FULL, **kw); mode = kw.pop('mode')
        shots.append(dict(rec='r1', **{'from': frm}, to=to, at=at, mode=mode, speed=speed, **kw))
        return at + (to - frm) / speed
    def tap(name, at, frm, speed):
        for x in r1['taps']:
            if x['name'] == name:
                taps.append(dict(rec='r1', t=at + (x['t'] - frm) / speed, x=x['x'], y=x['y']))
    # the game fills the screen: FULL is the whole board down to the buttons, RING the ring, card and the game's reply
    FULL = dict(mode='zoom', crop=[0, 40, 390, 860], w=800, cy=880)
    RING = dict(mode='zoom', crop=[0, 45, 390, 650], w=1000, cy=880)
    # 0: the hook over the ring, dimmed
    h0 = max(2.2, d[0] + 0.5)
    t = shot(m['playing'] + 0.3, m['playing'] + 0.35, 0, 'phone', 0.05 / h0, dim=0.55)
    starts[0] = 0.2
    titles.append([0.1, t, [['A TO Z', 190, 'gold'], ['IN 5 MINUTES?', 112, 'cream']], 760, True])
    poses.append([0, t, 'wink'])
    # 1: the start screen; the hand taps "Start"
    a1, f1, sp1 = t, m['tap-go'] - 0.5, 1.0
    t = shot(f1, m['playing'] + 0.2, t, 'phone', sp1)
    tap('tap-go', a1, f1, sp1)
    starts[1] = a1 + 0.05
    t = max(t, starts[1] + d[1] - 0.3)
    shots[-1]['to'] = shots[-1]['from'] + (t - a1) * sp1
    # 2: quick fire, A to E all green
    a2, f2, sp2 = t, m['type-0'] - 0.1, 2.2
    t = shot(f2, m['enter-4'] + 0.9, t, 'phone', sp2)
    for i in range(5):
        tap(f'enter-{i}', a2, f2, sp2)
    starts[2] = a2 + (m['enter-0'] - f2) / sp2
    five = a2 + (m['enter-4'] - f2) / sp2
    starts[3] = max(five + 0.05, starts[2] + d[2] + 0.1)
    poses.append([five, five + 1.2, 'excited'])
    t = max(t, starts[3] + d[3] + 0.1)
    shots[-1]['to'] = shots[-1]['from'] + (t - a2) * sp2
    # 3: F, a pass
    a3, f3, sp3 = t, m['enter-4'] + 0.9, 1.3
    t = shot(f3, m['pass-5'] + 0.9, t, 'phone', sp3)
    tap('pass-5', a3, f3, sp3)
    starts[4] = a3 + 0.05
    t = max(t, starts[4] + d[4] + 0.1)
    shots[-1]['to'] = shots[-1]['from'] + (t - a3) * sp3
    # 4: G, typed and wrong: close on the ring as it goes red
    a4, f4, sp4 = t, m['type-6'] - 0.1, 1.6
    t = shot(f4, m['enter-6'] + 0.1, t, 'phone', sp4)
    starts[5] = a4 + 0.1
    a5 = t
    t = shot(m['enter-6'] + 0.1, m['done'], t, 'zoom', 1.0, **{k: v for k, v in RING.items() if k != 'mode'}, push=True)
    starts[6] = a5 + 0.2
    poses.append([a5 + 0.1, a5 + 1.3, 'surprised'])
    t = max(t, starts[6] + d[6] + 0.5)
    # 5: the daily rule and the comment prompt, over the ring
    t_rule = t
    rl = max(2.6, d[7] + 0.4)
    titles.append([t, t + rl, [['A NEW ROSCO', 124, 'gold'], ['EVERY DAY', 124, 'cream'], ['COMMENT', 92, 'cream'], ['YOUR SCORE', 110, 'gold']], 760, False])
    shots.append(dict(rec='r1', **{'from': m['done'] - 0.05}, to=m['done'], at=t, speed=0.05 / rl, dim=0.6, **FULL))
    starts[7] = t + 0.1
    t += rl
    t_end = t
    starts[8] = t_end + 0.5
    dur = round(max(t_end + 4.0, starts[8] + d[8] + 0.8), 1)
    gapfill(shots)
    events = [('whistle-start', 0.0, 0.8)] + [('crowd', c, 0.12) for c in range(0, int(dur), 8)] + [('whoosh', x['at'] - 0.1, 0.35) for x in shots[1:4]] + \
             [('pop', tp['t'], 0.35) for tp in taps[1:6]] + [('pop', five, 0.9), ('whistle-time', a5 + 0.05, 0.6), ('whoosh', t_rule - 0.1, 0.35), ('whistle-full', dur - 3.6, 0.7)]
    Q = {'shots': shots, 'taps': taps, 'titles': titles, 'poses': poses, 'confetti': five, 'flash': [[a5 + 0.05, 'clay']], 'hostOnDim': True, 'capY': 1815, 'end': t_end, 'dur': dur,
         'endLines': [['FREE DAILY FOOTBALL QUIZ', 'cream'], ["TODAY'S ROSCO IS UP", 'gold']]}
    finish(a, tmp, {'r1': r1}, Q, items, clips, starts, events, (2, 3, 5, 6), ('green', 'five', 'row', 'wrong', 'red', 'pass'))


def home(a, tmp, day='2026-12-13'):
    """The home page with the advent calendar, one camera: the calendar → into door 2 → the penalty shootout played
    live (3 goals win the Snowy stadium background) → back out to the whole phone → down the home page → the comment
    prompt. Recorded on the posting day with the doors before it opened (scripts/promo_record_home.js)."""
    out = os.path.join(tmp, 'r1')
    subprocess.run(['node', os.path.join(ROOT, 'scripts', 'promo_record_home.js'), out, day, '2', '3'], check=True)
    r1 = json.load(open(os.path.join(out, 'frames.json')))
    r1['rel'] = r1['frames']
    m, R = r1['marks'], r1['rects']
    H = lambda s: (s, 'H', 'en-us')
    items = [H('This football quiz has an advent calendar!'), H('Behind every door, a football game.'), H('Score three goals...'),
             H('and win a new background!'), H('A new door every day, until Christmas Eve.'), H('Which door are you on? Comment below!'),
             H('Unicorner. Free, every day. Link in bio!')]
    clips = voices(items, tmp, a.free)
    d = [len(x) / SR for x in clips]
    shots, starts, taps, titles, poses = [], [0.0] * len(items), [], [], []
    def shot(frm, to, at, speed=1, **kw):
        shots.append(dict(rec='r1', **{'from': frm}, to=to, at=at, speed=speed, **kw))
        return at + (to - frm) / speed
    def tap(name, at, frm, speed):
        for x in r1['taps']:
            if x['name'] == name:
                taps.append(dict(rec='r1', t=at + (x['t'] - frm) / speed, x=x['x'], y=x['y']))
    cal = R['cal']; door = R['door']
    CAL = [cal['x'] - 8, cal['y'] - 20, cal['w'] + 16, cal['h'] + 40]
    DOOR = [door['x'] + door['w'] / 2 - 21, door['y'] + door['h'] / 2 - 18, 42, 36]
    GAME = [30, 322, 330, 350]
    TOUR = [0, 60, r1['vp']['width'], 720]   # the page filling the screen (a whole phone is too small to read)
    # 0: the hook, close on the real calendar
    h0 = max(2.4, d[0] + 0.45)
    t = shot(m['start'], m['start'] + 0.6, 0, 0.6 / h0, mode='zoom', crop=CAL, w=1000, cy=1080, dim=0.4)
    starts[0] = 0.2
    titles.append([0.1, t, [['24 DOORS', 190, 'gold'], ['24 FOOTBALL GAMES', 92, 'cream']], 560, True])
    poses.append([0, t, 'wink'])
    # 1: the hand taps door 2 and the camera dives into it
    a1 = t
    f1 = m['start'] + 0.6
    t = shot(f1, m['tap-door'] + 0.45, t, 1.0, mode='zoom', crop=CAL, crop2=DOOR, w=1000, w2=1000, cy=1080, cy2=960, ease='in', nopop=True)
    tap('tap-door', a1, f1, 1.0)
    starts[1] = a1 + 0.05
    # 2: out of the door into the shootout, played live
    a2, f2, sp2 = t, m['tap-door'] + 0.45, 1.35
    t = shot(f2, m['prize'] + 1.0, t, sp2, mode='zoom', crop=DOOR, crop2=GAME, w=1000, w2=1000, cy=960, cy2=900, nopop=True,
             hold1=((m['prize'] + 1.0 - f2) / sp2) - 0.8)
    for k in ('aim-0', 'shot-0', 'aim-1', 'shot-1', 'aim-2', 'shot-2'):
        tap(k, a2, f2, sp2)
    goals = [a2 + (m[f'goal-{g}'] - f2) / sp2 for g in range(3)]
    starts[2] = max(starts[1] + d[1] + 0.15, a2 + (m['shot-0'] - f2) / sp2 - 0.3)
    prize = a2 + (m['prize'] - f2) / sp2
    starts[3] = max(starts[2] + d[2] + 0.1, prize - 0.4)
    t = max(t, starts[3] + d[3] + 0.2)
    shots[-1]['to'] = shots[-1]['from'] + (t - a2) * sp2
    shots[-1]['hold1'] = (t - a2) - 0.8
    # 3: back out to the whole phone, then down the home page
    a3, f3 = t, m['closed'] - 0.15
    t = shot(f3, m['closed'] + 0.75, t, 1.0, mode='zoom', crop=GAME, crop2=TOUR, w=1000, w2=1000, cy=900, cy2=960, nopop=True)
    a4, f4, sp4 = t, m['closed'] + 0.75, 1.45
    t = shot(f4, m['modes'] + 0.3, t, sp4, mode='zoom', crop=TOUR, w=1000, cy=960, nopop=True)
    starts[4] = a3 + 0.3
    t = max(t, starts[4] + d[4] + 0.2)
    # 4: the comment prompt over the last frame
    t_rule = t
    rl = max(2.4, d[5] + 0.5)
    titles.append([t, t + rl, [['WHICH DOOR', 130, 'gold'], ['ARE YOU ON?', 130, 'cream'], ['COMMENT BELOW', 84, 'cream']], 760, False])
    shots.append(dict(rec='r1', **{'from': m['done'] - 0.05}, to=m['done'], at=t, speed=0.05 / rl, mode='zoom', crop=TOUR, w=1000, cy=960, nopop=True, dim=0.6))
    starts[5] = t + 0.1
    t += rl
    t_end = t
    starts[6] = t_end + 0.5
    dur = round(max(t_end + 4.0, starts[6] + d[6] + 0.8), 1)
    gapfill(shots)
    events = [('whistle-start', 0.0, 0.8)] + [('crowd', c, 0.12) for c in range(0, int(dur), 8)] + [('whoosh', a1 + 0.5, 0.45), ('whoosh', a3, 0.4), ('whoosh', t_rule - 0.1, 0.3)] + \
             [('pop', g, 0.8) for g in goals] + [('whistle-time', prize, 0.5), ('whistle-full', dur - 3.6, 0.7)]
    Q = {'shots': shots, 'taps': taps, 'titles': titles, 'poses': poses, 'hostOnDim': True, 'capY': 1815, 'end': t_end, 'dur': dur,
         'endLines': [['THE ADVENT CALENDAR IS OPEN', 'cream'], ["TODAY'S DOOR IS WAITING", 'gold']]}
    finish(a, tmp, {'r1': r1}, Q, items, clips, starts, events, (1, 2, 3, 4), ('door', 'football', 'three', 'goals', 'background', 'every', 'day'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('game', choices=['daily5', 'rosco', 'home'])
    ap.add_argument('--out', required=True)
    ap.add_argument('--free', action='store_true')
    a = ap.parse_args()
    tmp = tempfile.mkdtemp(prefix='promo-')
    if a.game == 'rosco':
        return rosco(a, tmp)
    if a.game == 'home':
        return home(a, tmp)
    # a question people love (Brazilians in the Premier League), a well-known tap-in and a deep-cut screamer,
    # each take with the game's unicorn in a different skin
    r1 = record(os.path.join(tmp, 'r1'), 'Roberto Firmino', 'w109', 'leopard')
    r2 = record(os.path.join(tmp, 'r2'), 'Fábio Rochemback', 'w109', 'gold')
    H = lambda s: (s, 'H', 'en-us')
    items = [H("Love Krillion? You'll love the football version!"), H('Five football questions, every day.'), H('Name a player from Brazil who played in the Premier League.'),
             ('Roberto Firmino?', 'pm_alex', 'pt-br'), H('Tap-in. Ten points.'), H('But!'), ('Fábio Rochemback?', 'pm_alex', 'pt-br'),
             H('Screamer! A hundred points!'), H('The rarer your answer, the more you score!'), H('Unicorner. Free, every day. Link in bio!')]
    clips = voices(items, tmp, a.free)
    d = [len(x) / SR for x in clips]
    m1, m2 = r1['m'], r2['m']
    shots, starts, taps, titles, poses = [], [0.0] * len(items), [], [], []
    def shot(rec, frm, to, at, mode='phone', speed=1, **kw):
        s = dict(rec=rec, **{'from': frm}, to=to, at=at, mode=mode, speed=speed, **kw)
        shots.append(s)
        return at + (to - frm) / speed
    CARD = [10, 135, 370, 440]   # the question card on the phone, CSS px
    # 0: the hook over the real question screen, dimmed
    h0 = max(2.0, d[0] + 0.4)   # the hook holds until the line is finished
    t = shot('r1', m1['question'] + 0.2, m1['question'] + 0.25, 0, 'phone', 0.05 / h0, dim=0.6)
    starts[0] = 0.25
    titles.append([0.1, t, [['LOVE KRILLION?', 150, 'gold'], ["YOU'LL LOVE THE", 96, 'cream'], ['FOOTBALL VERSION', 104, 'cream']], 760, True])
    poses.append([0, t, 'wink'])
    # 1: the home page, the hand taps PLAY
    a1 = t
    t = shot('r1', m1['home'] - 0.1, m1['question'] + 0.3, t)
    starts[1] = a1 + 0.1
    t = max(t, starts[1] + d[1] + 0.1)
    taps.append(dict(rec='r1', t=a1 + (m1['tap-play'] - (m1['home'] - 0.1)), x=r1['boxes']['play']['x'] + r1['boxes']['play']['width'] / 2, y=r1['boxes']['play']['y'] + r1['boxes']['play']['height'] / 2))
    # 2: close on the question; the hand taps the box, types, taps SUBMIT
    a2 = t
    sp = 1.25
    t = shot('r1', m1['question'] + 0.3, m1['tap-submit'] + 0.35, t, 'zoom', sp, crop=CARD)
    starts[2] = a2 + 0.05
    for k, b in (('tap-input', 'inp'), ('tap-submit', 'sub')):
        bx = r1['boxes'][b]
        taps.append(dict(rec='r1', t=a2 + (m1[k] - (m1['question'] + 0.3)) / sp, x=bx['x'] + bx['width'] * (0.3 if b == 'inp' else 0.5), y=bx['y'] + bx['height'] / 2))
    # 3: the reveal: tap-in (not before the question has been read out)
    rs = 1.5
    t = max(t, starts[2] + d[2] + 0.2 - 2.0 / rs)
    a3 = t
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
    scream = a6 + (3.05 - 0.35) / rs2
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
    gapfill(shots)
    events = [('whistle-start', 0.0, 0.8)] + [('crowd', c, 0.12) for c in range(0, int(dur), 8)] + [('whoosh', x['at'] - 0.1, 0.35) for x in shots[1:]] + \
             [('pop', starts[3], 0.6), ('pop', scream, 1.0), ('whistle-full', dur - 3.6, 0.7)]
    Q = {'shots': shots, 'taps': taps, 'titles': titles, 'poses': poses, 'rewind': rw, 'confetti': scream, 'end': t_end, 'dur': dur,
         'endLines': [['FREE DAILY FOOTBALL QUIZ', 'cream'], ["TODAY'S 5 ARE UP", 'gold']]}
    finish(a, tmp, {'r1': r1, 'r2': r2}, Q, items, clips, starts, events, (1, 2, 4, 7), ('tap-in', 'ten', 'screamer', 'hundred', 'five', 'every', 'day'),
           extra=lambda buf: Mq.put(buf, Mq.noise(.7, .25, 3, .5), rw[0]))


if __name__ == '__main__':
    main()
