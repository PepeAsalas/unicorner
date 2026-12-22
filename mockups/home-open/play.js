/* What happens after an answer. First the wait: the unicorn keeps the ball up, and every touch lights the next lamp
   (Tap-in, Header, Volley, Bicycle kick, Screamer). It may stop at any touch; whatever it reached is the goal it scores.
   Then the strike, a short freeze, the net, and the unicorn runs after its ball. A tap skips to the end. */
const Play=(()=>{
const TIER=['Tap-in','Header','Volley','Bicycle kick','Screamer'],PTS=[10,30,60,85,100];
const lerp=(a,b,t)=>a+(b-a)*t,cl=t=>Math.max(0,Math.min(1,t)),out=t=>1-Math.pow(1-cl(t),3),inn=t=>cl(t)**2,io=t=>{t=cl(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
const G=Ground,R=G.R;let cam=0,x=0,y=0,pose={},ball=null,goal=null,parts=[],shake=0,flash=0,freeze=0,excite=0,dim=0,zoom=1,smear=null,trail=[],run=null,goals=[],lane=0,pts=0,la=0,lb=0,lf=1,T0=0,breath=0,count=null,home=0,rays=0,spin=0;
const on={lamp(){},strike(){},goal(){},done(){},count(){}};
// ── sound, all made here: rising touches, a thump, the net, the crowd ──
let AC=null,mute=true;const ac=()=>{if(!AC)try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch{}if(AC&&AC.state==='suspended')AC.resume();return AC};
const tone=(f,d,v=.12,type='triangle',to)=>{if(mute||!ac())return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(AC.destination);o.start();o.stop(t+d)};
const noise=(d,f,v,att=.01,q=.8,to)=>{if(mute||!ac())return;const n=AC.sampleRate*d|0,b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=Math.random()*2-1;const s=AC.createBufferSource(),l=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=b;l.type='bandpass';l.Q.value=q;l.frequency.setValueAtTime(f,t);if(to)l.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(l).connect(g).connect(AC.destination);s.start()};
const S={touch:i=>{tone([262,330,392,494,622][i],.22,.13);tone(90,.08,.2,'sine',50)},kick:p=>{tone(150,.16,.35,'sine',42);noise(.09,1400,.22+p*.2)},net:()=>noise(.4,3200,.16,.01,.6,900),crowd:(d,v)=>{noise(d,650,v,d*.22,.5,900);noise(d,1100,v*.6,d*.3,.7)},gasp:()=>noise(.7,500,.1,.45,1.1,1000),step:()=>tone(95,.05,.09,'sine',60)};
// ── small pixel effects ──
const puff=(X,Y,n,c,v=1)=>{for(let i=0;i<n;i++)parts.push({X,Y,vx:(Math.random()-.5)*.07*v,vy:-(.01+Math.random()*.05)*v,g:.00009,t:0,l:260+Math.random()*320,c,s:1+(Math.random()>.6)})};
const star=(X,Y,big)=>parts.push({X,Y,star:big,t:0,l:big?260:170});
const feetY=()=>G.foot+lane;
const REST={},look={neck:-26,face:'up'};
// where the ball sits when it waits at the feet
const at0=()=>({X:x+14,Y:feetY()-3});
const TOUCH=[ // the keepie-uppies: where it is touched (from the body), how high it goes, the pose of the touch
 {h:20,p:{fn:[62,-58,1.1],neck:10,face:'focus'},bx:13,by:-13},{h:30,p:{fn:[78,-96,1.1],neck:6,face:'focus',rot:-4},bx:14,by:-17},{h:42,p:{ff:[82,-40,1.1],rot:-9,neck:2,face:'focus',bn:[-8,0,1]},bx:17,by:-16},{h:64,p:{neck:-22,rot:-7,face:'focus',fn:[-8,0,1],sy:1.04},bx:12,by:-33}];
function reset(at=0){const px=undefined;run=null;goals=[];lane=0;pts=0;la=lb=at;lf=1;G.road=[{s:at,x:0}];parts=[];trail=[];smear=null;goal=null;freeze=0;zoom=1;dim=0;excite=0;shake=0;flash=0;y=0;x=px??G.X0;cam=x-G.X0;home=cam;pose={};ball=at0();count=null}
/** tier 0..4, or -1 for a miss. Points that reach a new level put its ground further along the road, and the shot flies there */
function answer(t){if(run&&run.ph==='on'){run.next=t;return}if(run)finish();ac();run={t:0,tier:t,ph:'wait',i:-1,x0:x,lit:-1};trail=[];if(ball===null)ball=at0();dist=t<0?0:Math.round(G.W-G.X0+14+PTS[t]*(G.small?1.1:1.7));
 if(t>=0){pts=Math.min(500,pts+PTS[t]);const to=G.stage(pts);if(to>lb){let e=Math.ceil(cam*G.N)+G.W+6;for(let k=lb+1;k<=to;k++){G.ready(k);if(k>lb+1)e+=G.small?170:250;G.road.push({s:k,x:e})}la=lb;lb=to;lf=0;run.up=1;dist=Math.round((e-.1*G.W)/G.N+G.W*(G.small?.5:.52)+26-16-x)}}goal=t<0?null:{x:x+dist+16,bulge:0};if(goal)goals.push(goal);goals=goals.filter(q=>q.x>cam-120);if(t<0){S.touch(0)}}
let dist=0;
/** on to the next question: round the goal with the ball and further along, the world never cuts. Good answers carry further */
function onward(){if(run&&run.ph==='on')finish();const t=run?run.tier:run0;run=null;smear=null;trail=[];rays=0;freeze=0;if(goal)goal.bulge*=.5;const far=(70+(t<0?0:PTS[t]*1.4))*(G.small?.6:1),to=(t<0||!goal?x+(G.small?26:44):goal.x+far);run={t:0,tier:-1,ph:'on',x0:x,to,c0:cam,b0:{...ball},y0:y,g:0,gx:t<0||!goal?null:goal.x}}
let run0=-1;
function on_(dt){const r=run,D=r.to-r.x0,dur=(r.gx===null?420:520+D*2.4)*(r.next!==undefined?.6:1);r.u=Math.min(1,(r.u||0)+dt/dur);const u=r.u,e=u<.2?inn(u/.2)*.1:u>.8?.9+.1*out((u-.8)/.2):lerp(.1,.9,(u-.2)/.6),px=x;
 x=r.x0+D*e;cam=lerp(r.c0,r.to-G.X0,io(u)*.55+e*.45);
 lane=r.gx===null?0:21*Math.min(io((x-r.x0)/20),1-io((x-r.gx-26)/40));
 r.g+=(x-px)/34;pose=u<1?Object.assign(Rig.gallop(r.g),{face:'happy'}):{};y=r.y0*(1-io(u/.12))-Math.abs(Math.sin(r.g*Math.PI*2))*2;zoom=lerp(zoom,1,Math.min(1,dt*.005));dim=lerp(dim,0,Math.min(1,dt*.008));const s=Math.floor(r.g*2);if(s!==r.st){r.st=s;S.step();puff(x-9,feetY()-1,2,'#86a26c')}
 const k=io(u/.22),bx=x+14+5*Math.abs(Math.sin(r.g*Math.PI))*(1-inn(u));ball={X:lerp(r.b0.X,bx,k),Y:lerp(r.b0.Y,feetY()-3,k)};spin+=(x-px)*.12;
 if(u>=1){x=r.to;cam=x-G.X0;y=0;lane=0;ball=at0();const n=r.next;run=null;if(n!==undefined)answer(n)}}
const flight=(a,b,h,u)=>({X:lerp(a.X,b.X,u),Y:lerp(a.Y,b.Y,u)-h*4*u*(1-u)});
function key(ks,t){let i=0;while(i<ks.length-1&&t>=ks[i+1][0])i++;const a=ks[i],b=ks[i+1];if(!b)return a[1];const u=cl((t-a[0])/(b[0]-a[0]));return Rig.blend(a[1],b[1],(b[2]||io)(u))}
// phases ------------------------------------------------------------------
function wait(dt){const r=run,n=r.tier;r.t-=dt*(1-(r.i<0?.62:[.8,.74,.67,.6][r.i]));dt*=.75; // n touches, then the strike
 if(r.i<0){const d=n<0?420:300;pose=key([[0,{}],[90,{fn:[-34,-40],neck:12,face:'focus'}],[190,{fn:[40,-30,1.1],neck:8,face:'focus'}],[d,{neck:-10,face:'up'}]],r.t);
  if(r.t>110){if(!r.f){r.f=1;S.touch(0);puff(x+13,feetY()-1,3,'#7c9a62')}ball=flight({X:x+14,Y:feetY()-3},{X:x+13,Y:feetY()-15},n<0?14:18,cl((r.t-110)/(d-110)))}
  dim=lerp(dim,n<0?0:.3,dt*.006);zoom=lerp(zoom,1.12,dt*.004);
  if(r.t>=d){r.t=0;if(n<0){r.ph='miss';return}lamp(0);r.i=0;if(n===0){r.ph='strike';begin()}}return}
 const k=TOUCH[r.i],next=TOUCH[r.i+1],dur=250+k.h*7.2,u=r.t/dur,by=feetY()+k.by,to=next&&r.i+1<n?{X:x+next.bx,Y:feetY()+next.by}:strikePoint();
 ball=flight({X:x+k.bx,Y:by},to,k.h,cl(u));spin+=dt*.012;
 pose=key([[0,k.p],[120,Rig.blend(k.p,look,.35)],[dur*.55,look],[dur*.86,Rig.blend(look,(next&&r.i+1<n?next.p:{sy:.95,neck:-8,face:'focus'}),.7)],[dur,next&&r.i+1<n?next.p:{sy:.95,neck:-8,face:'focus'}]],r.t);
 y=r.i===3?-6*Math.sin(cl(r.t/220)*Math.PI):0;excite=lerp(excite,.16+.2*r.i,dt*.005);dim=lerp(dim,.42+.16*r.i,dt*.005);zoom=lerp(zoom,1.14+.085*r.i,dt*.0035);
 if(u>=1){r.t=0;if(r.i+1<n){r.i++;lamp(r.i)}else{lamp(n);r.ph='strike';begin()}}}
function lamp(i){if(run.lit>=i)return;run.lit=i;S.touch(i);if(i>1)S.gasp();on.lamp(i);const k=TOUCH[i];star(ball.X,ball.Y,0);if(k)puff(ball.X,ball.Y,2,'#ffe9b0',.6)}
const strikePoint=()=>({X:x+[14,12,18,-2,17][run.tier],Y:feetY()+[-4,-46,-17,-44,-14][run.tier]});
function begin(){run.b0={...ball};run.hit=0}
// the five finishes: poses in time, the moment of contact, how the ball leaves
const FIN=[
 {c:150,end:430,arc:3,fly:820,k:t=>key([[0,{fn:[-30,-30],neck:14,face:'focus'}],[150,{fn:[44,0,1.15],neck:10,face:'joy',rot:2},inn],[430,{neck:-4,face:'joy'}]],t)},
 {c:430,end:900,arc:16,fly:640,k:t=>key([[0,{sy:.86,sx:1.08,fn:[28,-64],ff:[28,-64],bn:[24,-60],bf:[24,-60],neck:-6,face:'up'}],[150,{sy:1.08,rot:-14,neck:-20,fn:[20,-60],ff:[40,-70],bn:[-10,0],bf:[-4,0],face:'focus'}],[360,{rot:-24,neck:-40,fn:[46,-96],ff:[62,-100],bn:[-34,-34],bf:[-20,-36],face:'focus',tail:26}],[430,{rot:8,neck:30,fn:[24,-70],ff:[12,-60],bn:[-58,-16],bf:[-44,-20],face:'joy',tail:-14},inn],[560,{rot:10,neck:34,fn:[20,-60],ff:[10,-50],bn:[-50,-16],bf:[-40,-20],face:'joy',tail:-8}],[740,{sy:.84,sx:1.1,fn:[30,-60],ff:[30,-60],bn:[24,-58],bf:[24,-58],face:'joy'}],[900,{}]],t),jump:t=>t<130?0:-27*Math.sin(cl((t-130)/600)*Math.PI)},
 {c:400,end:880,arc:9,fly:470,k:t=>key([[0,{neck:-14,face:'up'}],[170,{rot:-6,neck:-4,fn:[-40,-60,1.1],ff:[10,0],face:'focus'}],[320,{rot:-15,neck:-2,fn:[-88,-74,1.15],ff:[16,0],bn:[4,0],bf:[-10,0],face:'focus',tail:18}],[400,{rot:-24,neck:8,fn:[104,4,1.62],ff:[12,0],bn:[14,0],bf:[-6,0],face:'joy',tail:34},inn],[520,{rot:-27,neck:12,fn:[136,0,1.5],ff:[14,0],bn:[16,0],bf:[-4,0],face:'joy',tail:38}],[720,{rot:-6,fn:[40,-50,1.1],face:'joy',tail:10}],[880,{face:'joy'}]],t)},
 {c:760,end:1560,arc:20,fly:640,k:t=>key([[0,{flip:0,neck:-20,face:'up'}],[110,{flip:0,sx:.72,neck:-12,face:'up'}],[111,{flip:1,sx:.72,neck:-12,face:'up'}],[220,{flip:1,neck:-22,face:'up'}],[380,{flip:1,sy:.84,sx:1.1,rot:-6,neck:-16,fn:[34,-70],ff:[34,-70],bn:[26,-62],bf:[26,-62],face:'focus'}],[520,{flip:1,rot:-62,neck:-10,fn:[56,-90],ff:[76,-96],bn:[-12,0],bf:[4,0],face:'focus',tail:10}],[660,{flip:1,rot:-128,neck:-4,fn:[70,-100],ff:[92,-96],bn:[-62,-40,1.1],bf:[42,-10,1.2],face:'focus',tail:-10}],[760,{flip:1,rot:-166,neck:4,fn:[60,-100],ff:[84,-90],bn:[26,0,1.72],bf:[-44,-50,1],face:'scream',tail:-20},inn],[930,{flip:1,rot:-178,neck:6,fn:[40,-90],ff:[64,-80],bn:[52,0,1.4],bf:[-30,-50],face:'joy',tail:-20}],[1090,{flip:1,rot:-180,neck:14,sy:.86,fn:[36,-40],ff:[-10,-60],bn:[30,-30],bf:[-20,-20],face:'joy',tail:20}],[1290,{flip:1,rot:-176,neck:2,fn:[10,-90],ff:[44,-40],bn:[-20,-60],bf:[24,-20],face:'joy',tail:0}],[1400,{flip:1,rot:-90,neck:-10,fn:[50,-90],ff:[30,-80],bn:[10,-40],bf:[20,-40],face:'joy'}],[1470,{flip:1,rot:-8,sx:.8,face:'joy'}],[1471,{flip:0,sx:.8,face:'joy'}],[1560,{flip:0,face:'joy'}]],t),
  jump:t=>t<390?0:t<1080?-lerp(0,30,1)*Math.sin(cl((t-390)/690)*Math.PI)+(t>800?6*cl((t-800)/280):0):t<1300?6-2*Math.abs(Math.sin((t-1080)/220*Math.PI)):lerp(6,0,cl((t-1300)/160))-8*Math.sin(cl((t-1300)/200)*Math.PI)},
 {c:1560,end:2150,arc:7,fly:420,k:t=>t<640?{neck:-40,face:'up',tail:4}:t<960?Object.assign(Rig.gallop(-(t-640)/330),{face:'focus',neck:-14}):t<1330?Object.assign(Rig.gallop((t-960)/250),{face:'focus'}):key([[1330,{rot:-4,fn:[-30,-40,1.1],neck:-4,face:'focus'}],[1470,{rot:-22,neck:-10,fn:[-104,-70,1.25],ff:[18,0,1.05],bn:[8,0],bf:[-16,0],face:'focus',tail:26}],[1560,{rot:-30,neck:12,fn:[110,6,1.95],ff:[16,0,1.05],bn:[20,0],bf:[-14,0],face:'scream',tail:46},inn],[1700,{rot:-34,neck:12,fn:[146,0,1.7],ff:[18,0],bn:[22,0],bf:[-10,0],face:'scream',tail:50}],[1960,{rot:-10,fn:[50,-40,1.1],face:'scream',tail:20}],[2150,{face:'joy'}]],t)}];
function strike(dt){const r=run,F=FIN[r.tier];if(!r.hit)r.t-=dt*(1-[.42,.72,.72,.8,.86][r.tier]);const t=r.t,P=strikePoint();pose=F.k(t);y=F.jump?F.jump(t):0;
 if(r.tier===4){ // the ball goes up out of sight; everything goes quiet; three steps back, then the run at it
  dim=lerp(dim,1,dt*.004);zoom=lerp(zoom,t<640?1.16:1.42,dt*.004);x=r.x0-(t<640?0:t<960?22*io((t-640)/320):t<1330?22*(1-io((t-960)/370)):0);
  if(!r.sky){r.sky=1;S.kick(.2);star(ball.X,ball.Y,0)}if(t>980&&!r.w){r.w=1;S.gasp()}
  if(t<330)ball={X:lerp(r.b0.X,r.x0+17,t/330),Y:r.b0.Y-(G.foot+30)*out(t/330)*1.02};else if(t<1080)ball={X:r.x0+17,Y:-40};else if(t<F.c)ball={X:r.x0+17,Y:lerp(-14,feetY()-14,inn((t-1080)/(F.c-1080)))};
  if(Math.floor(t/150)!==r.st&&t>640&&t<1330){r.st=Math.floor(t/150);S.step();puff(x-6,feetY()-1,2,'#8aa570')}}
 else{zoom=lerp(zoom,1.24+.05*r.tier,dt*.004);
  if(t<F.c){const u=t/F.c;if(r.tier===3){ // it hangs up there while the unicorn turns its back on the goal
    ball=u<.5?flight(r.b0,{X:r.x0+2,Y:feetY()-82},0,out(u*2)):{X:lerp(r.x0+2,P.X,inn((u-.5)*2)),Y:lerp(feetY()-82,P.Y,inn((u-.5)*2))}}
   else if(r.tier===1)ball=flight(r.b0,P,30,u);else if(r.tier===2)ball=flight(r.b0,P,26,u);else ball=flight(r.b0,P,0,u)}}
 const winding=[0,300,300,640,1450][r.tier];
 if(t>winding&&t<F.c+60&&r.tier>=2)smear=1;else if(t>=F.c+60)smear=null;
 if(!r.hit&&t>=F.c){r.hit=1;ball={...P};r.from={...P};r.ft=0;freeze=[0,55,70,110,190][r.tier];shake=[0,1.2,2,3,6][r.tier];flash=[0,0,.1,.22,.75][r.tier];S.kick(r.tier/4);r.fly=F.fly*(1+Math.max(0,dist-G.W*.8)/(G.W*2.6));star(P.X,P.Y,r.tier>1?1:0);puff(P.X,P.Y,4+r.tier*4,r.tier===4?'#fff1b8':'#e8e2cc',1+r.tier*.35);if(r.tier===4){puff(x,feetY()-1,16,'#6f8d56',1.7);dim=0;rays=1}on.strike(r.tier)}
 if(r.hit){r.ft+=dt;fly(F)}
 if(t>=F.end){r.ph='chase';r.t=0;r.cx=x;y=0}}
function fly(F){const r=run,u=r.ft/r.fly;if(r.up)lf=Math.max(lf,cl((u-.12)/.62));const to={X:goal.x+5,Y:feetY()-[4,20,16,22,27][r.tier]};
 if(u<1){ball=flight(r.from,to,F.arc,u);spin+=.5;trail.push([ball.X,ball.Y]);if(trail.length>[0,3,6,6,14][r.tier])trail.shift();
  cam=Math.max(cam,lerp(run.x0-G.X0,ball.X-G.W*.62,io(u*1.05)));zoom=lerp(zoom,1.02,.07)}
 else{if(!r.in){r.in=1;goal.bulge=1;goal.v=0;S.net();S.crowd(1.1+r.tier*.35,.07+r.tier*.045);excite=.45+r.tier*.14;shake=Math.max(shake,r.tier*.8);r.b1={...to};on.goal(r.tier);if(r.tier===4)conf(60)}
  if(trail.length)trail.shift();const b=(r.ft-r.fly);ball={X:to.X+5*out(b/160)-7*io((b-160)/420),Y:Math.min(feetY()-3,lerp(to.Y,feetY()-3,inn(b/330)))};dim=lerp(dim,0,.08)}}
function conf(n){for(let i=0;i<n;i++)parts.push({X:goal.x-G.W*.35+Math.random()*G.W*.6,Y:-6-Math.random()*40,vx:(Math.random()-.5)*.02,vy:.03+Math.random()*.03,g:0,t:0,l:2600+Math.random()*900,c:['#f2c230','#fbf6e8','#d9443a','#8fd0a0'][i&3],s:1+(i&1),w:Math.random()*6})}
function chase(dt){const r=run,F=FIN[r.tier],D=goal.x-26-r.cx,dur=460+D*2.5*Math.min(1,G.W*.95/Math.max(1,D)*.75+.25),u=r.t/dur;r.ft+=dt;fly(F);
 const e=u<1?(u<.18?inn(u/.18)*.09:lerp(.09,1,1-Math.pow(1-(u-.18)/.82,1.7))):1;const px=x;x=r.cx+D*e;const v=Math.abs(x-px)/dt;
 r.g=(r.g||0)+(x-px)/34;pose=Object.assign(Rig.gallop(r.g),{face:r.tier===4?'joy':'happy'});y=-Math.abs(Math.sin(r.g*Math.PI*2))*2.4*Math.min(1,v*8);
 const s=Math.floor(r.g*2);if(s!==r.st){r.st=s;S.step();puff(x-9,feetY()-1,2,'#86a26c')}
 const c=Math.round(PTS[r.tier]*cl(u*1.04));if(c!==count){count=c;on.count(c,x-cam,feetY()-46)}
 cam=lerp(cam,Math.max(cam,x-G.W*(G.small?.5:.52)),dt*.004);
 if(u>=1){r.ph='joy';r.t=0;excite=Math.max(excite,.4)}}
function joy(){const r=run,t=r.t,big=r.tier===4,d=big?1400:160;   // only a Screamer is celebrated; after anything else it pulls up and stands there
 fly(FIN[r.tier]);r.ft+=16;
 pose=big?key([[0,{}],[110,{sy:.88,sx:1.08,fn:[24,-50],ff:[24,-50],bn:[22,-50],bf:[22,-50],face:'joy'}],[280,{rot:-50,neck:16,fn:[70,-80],ff:[98,-86],bn:[10,0],bf:[-8,0],face:'scream',tail:-20}],[d-300,{rot:-46,neck:12,fn:[104,-60],ff:[70,-90],bn:[8,0],bf:[-8,0],face:'scream',tail:-12}],[d,{face:'joy'}]],t):Rig.blend(Object.assign(Rig.gallop(r.g||0),{face:'happy'}),{face:'happy'},cl(t/d));
 y=big?(t>280&&t<d-200?-2-1.4*Math.sin(t*.03):0):0;
 if(t>=d){const R0=run;run=null;run0=R0.tier;pose={face:'happy'};y=0;rays=0;on.done(R0.tier)}}
function miss(){const t=run.t;ball=t<420?flight({X:x+13,Y:feetY()-15},{X:x+30,Y:feetY()-3},8,cl(t/420)):{X:x+30+9*out((t-420)/700),Y:feetY()-3};spin+=t<900?.12:0;pose=key([[0,{fn:[70,-20,1.2],face:'focus'}],[180,{rot:10,neck:12,fn:[60,-10],ff:[-20,0],face:'hurt',sy:.96}],[420,{neck:34,face:'hurt'}],[1000,{neck:30,face:'hurt'}],[1200,{}]],t);zoom=lerp(zoom,1,.06);if(t>1250){run=null;run0=-1;on.done(-1)}}
function finish(){if(!run)return;const r=run;run=null;if(r.ph!=='on')lf=1;if(r.ph==='on'){x=r.to;cam=x-G.X0;y=0;lane=0;pose={};ball=at0();if(r.next!==undefined)answer(r.next);return}run0=r.tier;if(r.tier>=0){x=goal.x-26;cam=Math.max(cam,x-G.W*(G.small?.5:.52));ball={X:goal.x+3,Y:feetY()-3};goal.bulge=0;on.lampAll&&on.lampAll(r.tier);on.count(PTS[r.tier],x-cam,feetY()-46)}else ball=at0();pose={};y=0;zoom=1;dim=0;excite=.2;trail=[];smear=null;freeze=0;flash=0;shake=0;rays=0;on.done(r.tier)}
function update(dt){T0+=dt;if(freeze>0){freeze-=dt;return}
 if(run){run.t+=dt;({wait,strike,chase,joy,miss,on:on_})[run.ph](dt)}
 else{zoom=lerp(zoom,1,dt*.004);dim=lerp(dim,0,dt*.005);const k=T0%5200;pose=k>4900&&k<5050?{face:'blink'}:{neck:Math.sin(T0*.0016)*2.4,tail:Math.sin(T0*.0021)*9,sy:1+Math.sin(T0*.0032)*.018}}
 if(!run||run.ph==='on'||run.ph==='joy')lf=1;
 excite=Math.max(0,excite-dt*.00022);shake*=Math.pow(.9,dt/16);flash*=Math.pow(.86,dt/16);
 for(const goal of goals){goal.v=(goal.v||0)-goal.bulge*dt*.0011-(goal.v||0)*dt*.007;goal.bulge+=goal.v*dt*.09}
 for(const p of parts){p.t+=dt;if(p.star===undefined){p.X+=p.vx*dt+(p.w?Math.sin(p.t*.004+p.w)*.16:0);p.Y+=p.vy*dt;p.vy+=p.g*dt;if(p.Y>feetY()+8&&!p.w)p.vy=p.vx=0}}parts=parts.filter(p=>p.t<p.l);
 breath+=dt}
const BALL=[['..KKK..','.KWWWK.','KWWKWWK','KWKKKWK','KWWKWWK','.KWWWK.','..KKK..'],['..KKK..','.KWKWK.','KKWWWKK','KWWWWWK','KWWWWWK','.KKWKK.','..KKK..'],['..KKK..','.KWWKK.','KWWWWKK','KKWWWWK','KKWWWWK','.KWWKK.','..KKK..']];
function drawBall(g){const b=ball,X=Math.round(b.X-cam),Y=Math.round(b.Y),h=Math.max(0,feetY()-3-Y);
 const w=Math.max(1,Math.round(4-h*.03));R(g,X-w,feetY()-1+(run&&run.in?1:0),w*2+1,2,'#22362aaa');
 trail.forEach(([tx,ty],i)=>{const k=(i+1)/trail.length,s=Math.max(1,Math.round(k*(run&&run.tier===4?6:3))),hot=run&&run.tier===4;for(let q=0;q<s;q++)for(let e=0;e<s+2;e++)if(k>G.bay(tx+e&3,ty+q&3))R(g,tx-cam-(s>>1)+e,ty-(s>>1)+q,1,1,hot?(k>.75?'#fff8d8':k>.4?'#ffd35a':'#f0883a'):'#f3efe0')});
 if(Y<-8){R(g,X-2,4,5,1,'#fbf6e8');R(g,X-1,3,3,1,'#fbf6e8');R(g,X,2,1,1,'#fbf6e8');return}   // out of sight, just a mark
 const m=BALL[Math.floor(spin)%3];m.forEach((r,j)=>[...r].forEach((c,i)=>{if(c!=='.')R(g,X-3+i,Y-3+j,1,1,c==='K'?'#1d1a2b':i>3&&j<4?'#fff4dc':'#e9e6ee')}))}
const burst=(g,q)=>{const PX=q.X-cam,PY=q.Y;const u=q.t/q.l,r=(q.star?17:7)*out(u*1.6),c=u<.35?'#ffffff':'#ffe28a';for(let i=0;i<8;i++){const a=i*Math.PI/4+(q.star?.2:0);const r1=Math.max(r,q.star?11:6);for(let e=4+r1*u*.8;e<4+r1*(i&1?.55:1);e++)R(g,PX+Math.cos(a)*e,PY+Math.sin(a)*e,q.star&&u<.5?2:1,q.star&&u<.5?2:1,c)}};
const last=[];
function draw(g,T){const W=G.W,o={cam,goals,a:la,b:lb,f:lf,excite,dim:dim>.02?dim*.75:0};G.back(g,T,o);if(lane>9)G.posts(g,goals);
 // the dark of the wait lies over the ground, not over the unicorn: it stands in a pool of light
 if(o.dim){g.fillStyle='rgba(10,12,30,'+(o.dim*.72).toFixed(3)+')';g.fillRect(0,0,W,G.H);const X=x-cam,Y=feetY();for(let j=-9;j<=9;j++)for(let i=-46;i<=46;i++){const d=(i/46)**2+(j/9)**2;if(d<1&&(1-d)*o.dim*1.5>G.bay(X+i&3,Y+j&3))R(g,X+i,Y+j,1,1,'#ffeebc55')}for(let r=0;r<Y;r++){const hw=8+r*.26,a=.32*o.dim;for(let i=-hw;i<hw;i++)if(a>G.bay(X+i&3,r&3))R(g,X+i,r,1,1,'#ffeebc26')}}
 const X=Math.round(x-cam),Y=feetY(),up=Math.min(9,-y*.25);R(g,X-13+up,Y-1,26-up*2,2,'#22362acc');R(g,X-22+up,Y,10,1,'#22362a88');
 if(rays>0&&run&&run.hit&&run.ft<260){const k=1-run.ft/260;for(let i=0;i<26;i++){const a=i/26*Math.PI*2+.1,r0=20+G.hsh(i,90)*16+run.ft*.2;for(let r=r0;r<r0+46*k;r++)R(g,run.from.X-cam+Math.cos(a)*r,run.from.Y+Math.sin(a)*r*.8,1,1,'#fff6d2')}}
 const p=Rig.draw(pose),ox=X-48,oy=Math.round(Y+y)-59;
 // the arc of a swinging hoof
 const k=run&&(run.tier===3?'bn':'fn');if(smear&&k){last.push([ox+48+p.feet[k][0],oy+48+p.feet[k][1]]);if(last.length>7)last.shift();for(let i=1;i<last.length;i++){const[a,b]=last[i-1],[c,d]=last[i],n=Math.hypot(c-a,d-b)|0;for(let q=0;q<=n;q++){const w=Math.ceil(i/2.4);R(g,a+(c-a)*q/(n||1)-(w>>1),b+(d-b)*q/(n||1)-(w>>1),w,w,i>4?'#fffbe8':'#f3e3b6')}}}else last.length=0;
 for(const q of parts)if(q.star)burst(g,q);
 g.drawImage(p.cv,ox,oy);
 for(const q of parts)if(q.star===0)burst(g,q);
 if(ball)drawBall(g);
 // breath in the cold
 const bt=breath%2600;if(bt<900&&!run){const u=bt/900;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)if(i*i+j*j<(1.4+u*2)**2&&(1-u)*.5>G.bay(i+9&3,j+9&3))R(g,X+19+u*8+i,Y-29-u*3+j,1,1,'#d8d6d8')}
 for(const q of parts){const PX=q.X-cam,PY=q.Y;if(q.star===undefined&&1-q.t/q.l>G.bay(PX&3,PY&3)*.7)R(g,PX,PY,q.s,q.s,q.c)}
 if(lane<=9)G.posts(g,goals);G.front(g,T,{cam});
 if(flash>.03){g.fillStyle='rgba(255,250,230,'+Math.min(.85,flash).toFixed(3)+')';g.fillRect(0,0,W,G.H)}}
const view=()=>({zoom,sx:(Math.random()-.5)*shake,sy:(Math.random()-.5)*shake,fx:x-cam,fy:feetY()-26});
return{TIER,PTS,on,reset,answer,finish,onward,set pts(v){pts=v},get level(){return lb},get up(){return !!(run&&run.up)},update,draw,view,get busy(){return!!run},set mute(v){mute=v;if(!v)ac()},get mute(){return mute},get cam(){return cam}}})();
