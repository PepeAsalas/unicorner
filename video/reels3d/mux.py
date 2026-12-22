"""python3 mux.py <LIB folder with mp4/ and wav/> <out folder> [video,...] : pictures + sound -> the files to post, named as in posts.json"""
import json, os, subprocess, sys
L, O = sys.argv[1:3]; H = os.path.dirname(os.path.abspath(__file__)); os.makedirs(O, exist_ok=True); only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
for p in json.load(open(H + '/posts.json')):
    if only and p['id'] not in only: continue
    f = f"{O}/{p['file']}"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f"{L}/mp4/{p['id']}.mp4", '-i', f"{L}/wav/{p['id']}.wav", '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-maxrate', '12M', '-bufsize', '24M', '-threads', '2', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11,aresample=44100', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', f], check=True)
    d = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,size', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip(); print(p['id'], d)
