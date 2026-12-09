#!/usr/bin/env python3
"""Daily question video: video/question/comp.html rendered to an Instagram Reel (1080x1920, 30 fps, voice + sound effects,
no music). The question card, a 10-second clock to comment your answer, the points ladder, "time!", then the unicorn and
"play the game" on the site's pitch.

usage:
  python3 scripts/make_question_video.py --prompt "Name a Brazilian who played for Barcelona" --out reels/x.mp4
  python3 scripts/make_question_video.py --next --out-dir reels      # the next unused Daily 5 question (see pick_question)
Voice: Kokoro (am_michael, 1.1x), via the onetake skill's vo_tools.py, in the Kokoro venv (KOKORO_PY, default ~/.cache/kokoro/venv/bin/python).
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


def pick_question(used):
    """The next Daily 5 'Name a…' question about players with 12+ answers that hasn't had a video yet (oldest first)."""
    for f in sorted(glob.glob(os.path.join(ROOT, 'daily', '2*.json'))):
        for q in json.load(open(f, encoding='utf-8'))['questions']:
            if q.get('answer_type') == 'player' and q['prompt'].startswith('Name a') and len(q.get('answers', [])) >= 12 and q['id'] not in used:
                return q
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--prompt')
    ap.add_argument('--next', action='store_true')
    ap.add_argument('--out')
    ap.add_argument('--out-dir', default=os.path.join(ROOT, 'reels'))
    ap.add_argument('--voice', default='am_michael')
    a = ap.parse_args()
    qid = None
    if a.next:
        used = set()
        qf = os.path.join(ROOT, 'reels', 'queue.json')
        if os.path.exists(qf):
            used = {x.get('question') for x in json.load(open(qf, encoding='utf-8'))}
        q = pick_question(used)
        if not q:
            sys.exit('no unused question left')
        prompt, qid = q['prompt'], q['id']
    else:
        prompt = a.prompt
    prompt = plain(prompt)
    out = a.out or os.path.join(a.out_dir, f'unicorner-q-{qid or re.sub(r"[^a-z0-9]+", "-", prompt.lower())[:40]}.mp4')
    tmp = tempfile.mkdtemp(prefix='qv-')
    lines = [prompt.rstrip('?.!') + '!', "You've got ten seconds. Comment your answer!", 'The rarer your answer, the more points!', 'Time!',
             'Think you know ball? Play the game! Link in bio.']
    open(os.path.join(tmp, 'lines.txt'), 'w').write('\n'.join(lines) + '\n')
    subprocess.run([KPY, VO_TOOLS, 'tts', os.path.join(tmp, 'lines.txt'), '--voice', a.voice, '--lang', 'en-us', '--speed', '1.1', '--out', os.path.join(tmp, 'vo')], check=True, cwd=os.path.dirname(VO_TOOLS))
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
    dur = round(t_end + 4.2, 1)
    # the picture
    Q = {'prompt': prompt, 'kicker': "TODAY'S QUESTION", 'vo': vo}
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
    print(json.dumps({'file': os.path.relpath(out, ROOT), 'question': qid, 'prompt': prompt, 'dur': dur}))


if __name__ == '__main__':
    main()
