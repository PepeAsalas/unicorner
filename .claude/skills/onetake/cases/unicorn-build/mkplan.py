# vo2/<voice>/{plan,words}.json -> vo_plan.js (PLAN + WORDS2 for comp2.html)
import json,sys,os
v=sys.argv[1];D=os.path.join(os.path.dirname(os.path.abspath(__file__)),os.environ.get('VODIR','vo2'),v)
p=json.load(open(D+'/plan.json'));w=json.load(open(D+'/words.json'))
out=[]
for i,t0 in enumerate(p['VO']):
    for x in w[str(i+1)]: out.append([round(t0+x[1],3),x[0]])
open(os.path.join(os.path.dirname(D),'..','vo_plan.js'),'w').write('window.PLAN='+json.dumps(p)+';window.WORDS2='+json.dumps(out)+';window.VOICE='+json.dumps(v)+';')
print(v,len(out),'words, end',p['end'])
