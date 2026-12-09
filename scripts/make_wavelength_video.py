#!/usr/bin/env python3
"""Football Wavelength video: video/wavelength/comp.html rendered to a Reel. "99% of you will say the same player as me":
Horacio names a nationality, counts 3-2-1, reveals the obvious player; said him? you're out. Three rounds, then "still in?
comment who you said" and the unicorn ending.

usage: python3 scripts/make_wavelength_video.py --out reels/x.mp4 [--free]
--free uses the free Kokoro voices (mock-ups); otherwise Horacio is ElevenLabs Chris, as in the question videos.
Player names are always said in the player's own language (CLAUDE.md): Kokoro's French, Portuguese and Spanish voices.
"""
import argparse, json, os, shutil, subprocess, sys, tempfile
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_question_video as Mq  # noqa: E402

ROOT, SR = Mq.ROOT, Mq.SR
KPY = Mq.KPY
# label, the category's country (its flag on the card, or None), the player Horacio "thinks of", short name for the stamp,
# how to say him (Kokoro voice, language; 'H' = Horacio's own voice, for English players), what Horacio says, the player's country
PT, ES, FR, IT, EN = ('pm_alex', 'pt-br'), ('em_alex', 'es'), ('ff_siwis', 'fr-fr'), ('im_nicola', 'it'), ('H', 'en-us')
def rd_(label, cat, name, short, voice, say, nat):
    return (label, cat, name, short, voice[0], voice[1], say, nat)
# each episode mixes the obvious pick with twists
EPISODES = [
    [rd_('A REAL MADRID PLAYER', None, 'Cristiano Ronaldo', 'Ronaldo', PT, 'A player who played for Real Madrid.', 'Portugal'),
     rd_('A PLAYER FROM BRAZIL', 'Brazil', 'Kaká', 'Kaká', PT, 'A player from Brazil.', 'Brazil'),
     rd_('A STRIKER FROM ENGLAND', 'England', 'Wayne Rooney', 'Rooney', EN, 'A striker from England.', 'England')],
    [rd_('A BARCELONA PLAYER', None, 'Lionel Messi', 'Messi', ES, 'A player who played for Barcelona.', 'Argentina'),
     rd_('A PLAYER FROM FRANCE', 'France', 'Thierry Henry', 'Henry', FR, 'A player from France.', 'France'),
     rd_('A PLAYER FROM ITALY', 'Italy', 'Paolo Maldini', 'Maldini', IT, 'A player from Italy.', 'Italy')],
    [rd_('A CHELSEA PLAYER', None, 'Didier Drogba', 'Drogba', FR, 'A player who played for Chelsea.', 'Ivory Coast'),
     rd_('A PLAYER FROM SPAIN', 'Spain', 'Andrés Iniesta', 'Iniesta', ES, 'A player from Spain.', 'Spain'),
     rd_('A PLAYER FROM BRAZIL', 'Brazil', 'Ronaldinho', 'Ronaldinho', PT, 'A player from Brazil.', 'Brazil')],
    [rd_('A LIVERPOOL PLAYER', None, 'Steven Gerrard', 'Gerrard', EN, 'A player who played for Liverpool.', 'England'),
     rd_('A PLAYER FROM PORTUGAL', 'Portugal', 'Luís Figo', 'Figo', PT, 'A player from Portugal.', 'Portugal'),
     rd_('A PLAYER FROM ARGENTINA', 'Argentina', 'Ángel Di María', 'Di María', ES, 'A player from Argentina.', 'Argentina')],
    [rd_('A MAN UNITED PLAYER', None, 'David Beckham', 'Beckham', EN, 'A player who played for Manchester United.', 'England'),
     rd_('A PLAYER FROM FRANCE', 'France', 'Zinedine Zidane', 'Zidane', FR, 'A player from France.', 'France'),
     rd_('A PLAYER FROM BRAZIL', 'Brazil', 'Roberto Carlos', 'Roberto Carlos', PT, 'A player from Brazil.', 'Brazil')],
    [rd_('AN ARSENAL PLAYER', None, 'Thierry Henry', 'Henry', FR, 'A player who played for Arsenal.', 'France'),
     rd_('A PLAYER FROM ITALY', 'Italy', 'Francesco Totti', 'Totti', IT, 'A player from Italy.', 'Italy'),
     rd_('A PLAYER FROM SPAIN', 'Spain', 'Fernando Torres', 'Torres', ES, 'A player from Spain.', 'Spain')],
]
ROUNDS = EPISODES[0]
HOOK = 'Football wavelength! Eighty-seven point three percent of you will name the same footballer as me!'
# mix the obvious pick with twists: an obvious one catches people who go with their gut, a twist catches people who
# dodged the obvious one. Kokoro has no European Portuguese: Portuguese names use its Brazilian voice.


def kokoro(items, out):
    """items: [(text, voice, lang)] -> t1.wav… The English lines use Horacio's free voice (Michael mixed with Puck)."""
    os.makedirs(out, exist_ok=True)
    code = ("import os,sys,json,soundfile as sf\nfrom kokoro_onnx import Kokoro\nK=os.path.expanduser('~/.cache/kokoro')\n"
            "t=Kokoro(K+'/kokoro-v1.0.onnx',K+'/voices-v1.0.bin');H=0.6*t.get_voice_style('am_michael')+0.4*t.get_voice_style('am_puck')\n"
            "for i,(l,v,lg) in enumerate(json.loads(sys.argv[1]),1):\n x,sr=t.create(l,voice=H if v=='H' else v,speed=1.12,lang=lg);sf.write(sys.argv[2]+f'/r{i}.wav',x,sr)")
    subprocess.run([KPY, '-c', code, json.dumps(items), out], check=True)
    fx = ('asetrate=24000*1.06,aresample=24000,atempo=0.97,acompressor=threshold=0.1:ratio=4:attack=5:release=60:makeup=2,equalizer=f=3000:t=q:w=1:g=3,'
          'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,aresample=48000')
    for i in range(1, len(items) + 1):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{out}/r{i}.wav', '-af', fx, '-ac', '1', '-sample_fmt', 's16', f'{out}/t{i}.wav'], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--free', action='store_true')
    ap.add_argument('--episode', type=int, default=1)
    a = ap.parse_args()
    global ROUNDS
    ROUNDS = EPISODES[a.episode - 1]
    tmp = tempfile.mkdtemp(prefix='wl-')
    H = lambda s: (s, 'H', 'en-us')
    items = [H(HOOK), H("Say a different one, or you're out!")]
    for lab, _, name, short, v, lg, say, _n in ROUNDS:
        items += [H(say), H('Three!'), H('Two!'), H('One!'), (name + '!', v, lg), H("Out!")]
    items += [H('Still in?'), H("Today's Unicorner is up, and Horacio's games are ready to play! Unicorner game dot lol, link in bio!")]
    if a.free:
        kokoro(items, os.path.join(tmp, 'vo'))
    else:   # Horacio's ElevenLabs voice for his lines, the names still in their own language with Kokoro
        kokoro([x for x in items if x[1] != 'H'] or [H('.')], os.path.join(tmp, 'names'))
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
    # timing: hook, rules, then per round: label, 3, 2, 1 (0.75 s apart), the name (card flips), "you're out" (stamp)
    # the ball smashes the screen at 0.9 s; the voice starts on the hit; the hook text lands on "ninety-nine"
    starts, t = [], 0.95
    hook0 = t + d[0] * 0.3; starts.append(t); t += d[0] + 0.2
    hook1 = t
    rules0 = t; starts.append(t); t += d[1] + 0.3
    rules1 = t
    rounds, k = [], 2
    for lab, country, name, short, v_, lg_, say_, nat in ROUNDS:
        r0 = t; starts.append(t); t += d[k] + 0.08
        count = []
        for n in range(3):
            count.append(t); starts.append(t); t = t + max(0.55, d[k + 1 + n] + 0.06)
        reveal = t; starts.append(t); t += d[k + 4] + 0.15
        out = t; starts.append(t); t += d[k + 5] + 0.3
        rounds.append({'label': lab, 'name': name, 'short': short, 'flag': Mq.flag_for(country, tmp) if country else None, 'natflag': Mq.flag_for(nat, tmp), 't': r0, 'count': count, 'reveal': reveal, 'out': out})
        k += 6
    after = t; starts.append(t + 0.1); t_end = t + 0.1 + d[k] + 0.35
    starts.append(t_end + 0.3)
    dur = round(max(t_end + 3.6, t_end + 0.3 + d[k + 1] + 0.9), 1)
    # Horacio's mouth: one talking frame through each line, closed in pauses
    vob = np.zeros(int(SR * (dur + 0.5)))
    for t0, x in zip(starts, clips):
        Mq.put(vob, x, t0)
    hop = SR // 30
    lv = np.array([np.sqrt(np.mean(vob[i * hop:(i + 1) * hop] ** 2)) for i in range(int(dur * 30) + 2)])
    pk = np.percentile(lv[lv > 1e-4], 95)
    loud = lv >= pk * 0.12
    mouth = [2 if loud[max(0, i - 3):i + 4].any() else 0 for i in range(len(lv))]
    # captions: Horacio's lines only (the rules and the end), a word at a time
    words = []
    for idx in (1,):
        ws = items[idx][0].split(); tot = sum(len(w) + 2 for w in ws); acc = 0
        for w in ws:
            words.append([round(starts[idx] + d[idx] * acc / tot, 3), w.strip('!?,.'), w.strip('!?,.').lower() in ('out', 'same', 'unicorner', 'link', 'bio', 'still', "horacio's", 'games', 'lol')]); acc += len(w) + 2
    Q = {'hook': [hook0, hook1], 'rules': [rules0, rules1], 'rounds': rounds, 'after': after, 'end': t_end, 'dur': dur, 'mouth': mouth, 'words': words}
    frames = os.path.join(tmp, 'f'); os.makedirs(frames)
    js = os.path.join(tmp, 'render.js')
    open(js, 'w').write(r"""
const {chromium}=require('playwright');
(async()=>{const [,,url,q,dir]=process.argv;const b=await chromium.launch({args:['--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1080,height:1920}});await p.addInitScript(q=>{window.Q=JSON.parse(q)},q);
await p.goto(url);await p.evaluate(()=>window.__ready);const m=await p.evaluate(()=>window.__meta);const n=Math.round(m.dur*m.fps);
for(let i=0;i<n;i++){await p.evaluate(t=>window.__seek(t),i/m.fps);await p.screenshot({path:`${dir}/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:92})}
await b.close()})();""")
    subprocess.run(['node', js, 'file://' + os.path.join(ROOT, 'video', 'wavelength', 'comp.html'), json.dumps(Q), frames], check=True)
    # sound: crowd underneath, whistle to start, a beat on 3-2-1 rising, a whoosh on the flip, a buzzer on OUT, full time
    buf = np.zeros(int(SR * (dur + 0.5)))
    def sfx(name, t0, gain=1.0, length=None):
        f = os.path.join(ROOT, 'audio', 'sfx', name + '.mp3')
        if not os.path.exists(f):
            return False
        w = os.path.join(tmp, name + '.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-ac', '1', '-ar', str(SR), w], check=True)
        x, _ = Mq.rd(w)
        if length:
            x = x[:int(SR * length)] * np.minimum(1, (int(SR * length) - np.arange(min(len(x), int(SR * length)))) / (SR * 0.3))
        Mq.put(buf, x / max(1e-9, Mq.rms(x)) * 0.16 * gain, t0)
        return True
    for c in range(0, int(dur), 8):
        sfx('crowd', c, 0.14)
    sfx('whistle-start', 0.02, 0.9)
    for t0, x in zip(starts, clips):
        Mq.put(buf, x, t0)
    for r in rounds:
        sfx('whoosh', r['t'] - 0.15, 0.6)
        for n, c in enumerate(r['count']):
            Mq.put(buf, Mq.tone(220 * (1 + n * 0.26), .18, .28, 14), c); Mq.put(buf, Mq.noise(.12, .12, 30, .3), c)
        sfx('pop', r['reveal'], 0.8)
        Mq.put(buf, Mq.tone(130, .45, .3, 5, -40) + Mq.tone(97, .45, .25, 5, -30), r['out'])
    sfx('whistle-full', dur - 3.6, 0.8)
    buf = np.clip(buf / max(1e-9, np.abs(buf).max()) * 0.9, -1, 1)
    import wave
    wav = os.path.join(tmp, 'mix.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((buf * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', os.path.join(frames, '%05d.jpg'), '-i', wav, '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                    '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', a.out], check=True)
    shutil.rmtree(tmp, ignore_errors=True)
    print(json.dumps({'file': a.out, 'dur': dur, 'reveals': [round(r['reveal'], 2) for r in rounds], 'outs': [round(r['out'], 2) for r in rounds]}))


if __name__ == '__main__':
    main()
