#!/usr/bin/env python3
"""Daily question video: video/question/comp.html rendered to an Instagram Reel (1080x1920, 30 fps, voice + sound effects,
no music). The question card, a 10-second clock to comment your answer, the points ladder, "time!", then the unicorn and
"play the game" on the site's pitch.

usage:
  python3 scripts/make_question_video.py --prompt "Name a Brazilian who played for Barcelona" --out reels/x.mp4
  python3 scripts/make_question_video.py --next --out-dir reels      # the next unused Daily 5 question (see pick_question)
Voice: Kokoro (Michael mixed with Puck, livelier), in the Kokoro venv (KOKORO_PY, default ~/.cache/kokoro/venv/bin/python).
"""
import argparse, glob, json, os, re, shutil, subprocess, sys, tempfile, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VO_TOOLS = os.path.join(ROOT, '.claude', 'skills', 'onetake', 'scripts', 'vo_tools.py')
KPY = os.environ.get('KOKORO_PY', os.path.expanduser('~/.cache/kokoro/venv/bin/python'))
SR = 48000


def rd(p):
    with wave.open(p) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
        return x, w.getframerate()


def rms(x):
    v = x[np.abs(x) > 0.02]
    return np.sqrt(np.mean(v ** 2)) if len(v) else 1


# ── sound effects, synthesised (one room: short, dry, quiet under the voice) ──
def tone(f, d, vol=.3, decay=30, sweep=0):
    t = np.arange(int(SR * d)) / SR
    return vol * np.sin(2 * np.pi * (f + sweep * t) * t) * np.exp(-decay * t)


def noise(d, vol=.2, decay=12, lp=0.15):
    n = np.random.default_rng(7).standard_normal(int(SR * d))
    y = np.zeros_like(n)
    for i in range(1, len(n)):
        y[i] = y[i - 1] + lp * (n[i] - y[i - 1])
    return vol * y * np.exp(-decay * np.arange(len(n)) / SR)


def put(buf, x, t):
    a = int(t * SR)
    if a >= len(buf):
        return
    b = min(len(buf), a + len(x))
    buf[a:b] += x[:b - a]


# "Name a Brazilian who…" -> "Name a player from Brazil who…": the voice says country names well, nationality words badly
DEMONYM = {'Brazilian': 'Brazil', 'Argentine': 'Argentina', 'Argentinian': 'Argentina', 'French': 'France', 'Frenchman': 'France', 'Spanish': 'Spain',
           'Spaniard': 'Spain', 'German': 'Germany', 'Italian': 'Italy', 'English': 'England', 'Englishman': 'England', 'Dutch': 'the Netherlands',
           'Dutchman': 'the Netherlands', 'Portuguese': 'Portugal', 'Belgian': 'Belgium', 'Croatian': 'Croatia', 'Uruguayan': 'Uruguay',
           'Colombian': 'Colombia', 'Chilean': 'Chile', 'Mexican': 'Mexico', 'American': 'the USA', 'Scottish': 'Scotland', 'Scot': 'Scotland',
           'Welsh': 'Wales', 'Welshman': 'Wales', 'Irish': 'Ireland', 'Irishman': 'Ireland', 'Japanese': 'Japan', 'Korean': 'South Korea',
           'South Korean': 'South Korea', 'Nigerian': 'Nigeria', 'Ghanaian': 'Ghana', 'Senegalese': 'Senegal', 'Ivorian': 'Ivory Coast',
           'Cameroonian': 'Cameroon', 'Egyptian': 'Egypt', 'Moroccan': 'Morocco', 'Algerian': 'Algeria', 'African': 'Africa', 'Danish': 'Denmark',
           'Dane': 'Denmark', 'Swedish': 'Sweden', 'Swede': 'Sweden', 'Norwegian': 'Norway', 'Swiss': 'Switzerland', 'Austrian': 'Austria',
           'Polish': 'Poland', 'Pole': 'Poland', 'Serbian': 'Serbia', 'Turkish': 'Turkey', 'Greek': 'Greece', 'Russian': 'Russia',
           'Ukrainian': 'Ukraine', 'Czech': 'the Czech Republic', 'Australian': 'Australia', 'Canadian': 'Canada', 'Paraguayan': 'Paraguay',
           'Peruvian': 'Peru', 'Ecuadorian': 'Ecuador', 'Venezuelan': 'Venezuela', 'South American': 'South America'}


def plain(prompt):
    m = re.match(r'^Name an? ((?:South )?[A-Z][a-z]+(?: [A-Z][a-z]+)?)\b(.*)$', prompt)
    if m and m.group(1) in DEMONYM:
        return f'Name a player from {DEMONYM[m.group(1)]}{m.group(2)}'
    return prompt


def tts(lines, out):
    """The voice: Kokoro's Michael mixed 60/40 with Puck at 1.15x, then a little higher, compressed and brighter (livelier).
    Writes t1.wav… at 48 kHz, silence trimmed."""
    os.makedirs(out, exist_ok=True)
    code = ("import os,sys,json,soundfile as sf\nfrom kokoro_onnx import Kokoro\nK=os.path.expanduser('~/.cache/kokoro')\n"
            "t=Kokoro(K+'/kokoro-v1.0.onnx',K+'/voices-v1.0.bin');v=0.6*t.get_voice_style('am_michael')+0.4*t.get_voice_style('am_puck')\n"
            "for i,l in enumerate(json.loads(sys.argv[1]),1):\n x,sr=t.create(l,voice=v,speed=1.15,lang='en-us');sf.write(sys.argv[2]+f'/r{i}.wav',x,sr)")
    subprocess.run([KPY, '-c', code, json.dumps(lines), out], check=True)
    fx = ('asetrate=24000*1.06,aresample=24000,atempo=0.97,acompressor=threshold=0.1:ratio=4:attack=5:release=60:makeup=2,'
          'equalizer=f=3000:t=q:w=1:g=3,silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,aresample=48000')
    for i in range(1, len(lines) + 1):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{out}/r{i}.wav', '-af', fx, '-ac', '1', '-sample_fmt', 's16', f'{out}/t{i}.wav'], check=True)


def easy_score(q):
    """How easy and how open a question is: more possible answers and an easy label make people more likely to comment."""
    return len(q.get('answers', [])) * {'easy': 1.5, 'medium': 1.0}.get(q.get('difficulty'), 0.6)


def pick_question(used, day):
    """Yesterday's easiest, most open Daily 5 question (the video says "what you would have scored in yesterday's Unicorner").
    If yesterday had nothing open enough (score under 25), the best unused question from the 60 days before."""
    import datetime
    d = datetime.date.fromisoformat(day)
    def qs(day_):
        f = os.path.join(ROOT, 'daily', day_.isoformat() + '.json')
        if not os.path.exists(f):
            return []
        return [dict(q, _day=day_.isoformat()) for q in json.load(open(f, encoding='utf-8'))['questions'] if q['prompt'].startswith('Name') and q['id'] not in used]
    y = sorted(qs(d - datetime.timedelta(days=1)), key=easy_score, reverse=True)
    if y and easy_score(y[0]) >= 25:
        return y[0]
    pool = [q for k in range(2, 62) for q in qs(d - datetime.timedelta(days=k))]
    pool.sort(key=easy_score, reverse=True)
    return pool[0] if pool and easy_score(pool[0]) >= 25 else (y[0] if y else None)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--prompt')
    ap.add_argument('--next', action='store_true')
    ap.add_argument('--out')
    ap.add_argument('--out-dir', default=os.path.join(ROOT, 'reels'))
    ap.add_argument('--day', help='the day the video is posted (default today, Amsterdam); the question is from the day before')
    a = ap.parse_args()
    qid = None
    if a.next:
        used = set()
        qf = os.path.join(ROOT, 'reels', 'queue.json')
        if os.path.exists(qf):
            used = {x.get('question') for x in json.load(open(qf, encoding='utf-8'))}
        import datetime, zoneinfo
        day = a.day or datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Amsterdam')).date().isoformat()
        q = pick_question(used, day)
        if not q:
            sys.exit('no unused question left')
        prompt, qid = q['prompt'], q['id']
        import datetime as _d
        yest = q['_day'] == (_d.date.fromisoformat(day) - _d.timedelta(days=1)).isoformat()
    else:
        prompt, yest = a.prompt, False
    prompt = plain(prompt)
    out = a.out or os.path.join(a.out_dir, f'unicorner-q-{qid or re.sub(r"[^a-z0-9]+", "-", prompt.lower())[:40]}.mp4')
    tmp = tempfile.mkdtemp(prefix='qv-')
    lines = [prompt.rstrip('?.!') + '!', "You've got ten seconds. Comment your answer!", 'The rarer your answer, the more points!', 'Time!',
             f"Comment your answer, and we'll tell you what you would have scored in {'yesterday' + chr(39) + 's ' if yest else ''}Unicorner. Link in bio to play today's!"]
    open(os.path.join(tmp, 'lines.txt'), 'w').write('\n'.join(lines) + '\n')
    tts(lines, os.path.join(tmp, 'vo'))
    clips = []
    for i in range(1, 6):
        x, sr = rd(os.path.join(tmp, 'vo', f't{i}.wav'))
        assert sr == SR
        clips.append(x * (0.16 / rms(x)))
    d = [len(x) / SR for x in clips]
    # timings: the clock starts as line 2 ends; "time!" at 10 s; the end card 1.3 s later
    v1 = 0.35
    v2 = v1 + d[0] + 0.35
    clock = v2 + 0.2
    t_time = clock + 10
    v3 = clock + 3.4
    t_end = t_time + 1.3
    v5 = t_end + 0.7
    vo = [v1, v2, v3, t_time, v5]
    dur = round(max(t_end + 4.2, v5 + d[4] + 1.0), 1)
    # the picture
    Q = {'prompt': prompt, 'kicker': "YESTERDAY'S QUESTION" if yest else "UNICORNER QUESTION", 'vo': vo, 'dur': dur}
    frames = os.path.join(tmp, 'f')
    os.makedirs(frames)
    js = os.path.join(tmp, 'render.js')
    open(js, 'w').write(r'''
const {chromium}=require('playwright');
(async()=>{const [,,url,q,dir]=process.argv;const b=await chromium.launch({args:['--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1080,height:1920}});await p.addInitScript(q=>{window.Q=JSON.parse(q)},q);
await p.goto(url);await p.evaluate(()=>window.__ready);const m=await p.evaluate(()=>window.__meta);const n=Math.round(m.dur*m.fps);
for(let i=0;i<n;i++){await p.evaluate(t=>window.__seek(t),i/m.fps);await p.screenshot({path:`${dir}/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:92})}
console.log(n);await b.close()})();''')
    subprocess.run(['node', js, 'file://' + os.path.join(ROOT, 'video', 'question', 'comp.html'), json.dumps(Q), frames], check=True)
    # the sound: voice, a whoosh as the card lands, a tick every second, a buzzer at "time!", a chime as the unicorn arrives
    buf = np.zeros(int(SR * (dur + 0.5)))
    for t0, x in zip(vo, clips):
        put(buf, x, t0)
    put(buf, noise(.35, .12, 9, .08), v1 - 0.12)
    for k in range(10):
        hot = k >= 7
        put(buf, tone(1500 if hot else 1100, .05, .12 if hot else .08, 80), clock + k)
    put(buf, tone(180, .6, .25, 4) + tone(240, .6, .15, 4), t_time)
    for j, f in enumerate((784, 988, 1175)):
        put(buf, tone(f, .5, .1, 6), t_end + 0.3 + j * 0.12)
    buf = np.clip(buf / max(1e-9, np.abs(buf).max()) * 0.9, -1, 1)
    wav = os.path.join(tmp, 'mix.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((buf * 32767).astype(np.int16).tobytes())
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', os.path.join(frames, '%05d.jpg'), '-i', wav, '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                    '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out], check=True)
    shutil.rmtree(tmp, ignore_errors=True)
    print(json.dumps({'file': os.path.relpath(out, ROOT), 'question': qid, 'from': q['_day'] if qid else None, 'prompt': prompt, 'dur': dur}))


if __name__ == '__main__':
    main()
