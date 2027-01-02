# Print one day's Daily 5, Millions and Rosco to read them like an editor. Usage: python3 scripts/readday.py YYYY-MM-DD
import json,sys,unicodedata as u
n=lambda s:''.join(c for c in u.normalize('NFD',s) if not u.combining(c)).lower()
D=sys.argv[1];d=json.load(open(f'daily/{D}.json'))
for q in d['questions'] if isinstance(d,dict) else d: print('\n##',q.get('prompt'),'|',q.get('prompt_es'),'|',q.get('subtitle'),len(q['answers']),'\n',', '.join(f"{a['name']}:{a['fame']}" for a in q['answers']))
print('\nMILLON')
for q in json.load(open(f'millon/{D}.json'))['questions']: print('-',q['q'],'|',q['q_es'],'|',q['o'],'=>',q['o'][q['a']],'|',q['why'])
print('\nROSCO');j=json.load(open(f'rosco/{D}.json'))
for x in j.get('letters') or j.get('questions') or j:
    l=x['letter'].lower();f=[o for o in x['others'] if (l in n(o) if x['mode']=='contains' else any(w.startswith(l) for w in n(o).split()))]
    print(x['letter'],x['mode'],'|',x['prompt'],'|',x['prompt_es'],'|',x['subtitle'],'|',[a['name'] for a in x['answers']],'+',f,'| rest:',', '.join(o for o in x['others'] if o not in f)[:420])
