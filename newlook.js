/* The Daily 5's new look: a full-screen pixel-art stadium that grows with your score, and a unicorn that keeps the ball up
   before every result. Only loaded for players who switched it on (uc-look = new; see "new look" in index.html).
   It takes career.js's place (window.UCScene, same calls), so questions, scoring, timing and tracking stay index.html's.
   Parts: Rig (the unicorn), Ground (the stadiums), Play (what happens after an answer), then the page itself. */
(()=>{
const {Rig,mkGround,skinOf}=UCArt,Ground=mkGround();
/* What happens after an answer. First the wait: the unicorn keeps the ball up, and every touch lights the next lamp
   (Tap-in, Header, Volley, Bicycle kick, Screamer). It may stop at any touch; whatever it reached is the goal it scores.
   Then the strike, a short freeze, the net, and the unicorn runs after its ball. A tap skips to the end. */
const Play=(()=>{
const TIER=['Tap-in','Header','Volley','Bicycle kick','Screamer'],PTS=[10,30,60,85,100];
const lerp=(a,b,t)=>a+(b-a)*t,cl=t=>Math.max(0,Math.min(1,t)),out=t=>1-Math.pow(1-cl(t),3),inn=t=>cl(t)**2,io=t=>{t=cl(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
const G=Ground,R=G.R;let cam=0,x=0,y=0,pose={},ball=null,goal=null,parts=[],shake=0,flash=0,freeze=0,excite=0,dim=0,zoom=1,smear=null,trail=[],run=null,goals=[],lane=0,pts=0,la=0,lb=0,lf=1,T0=0,breath=0,count=null,home=0,rays=0,spin=0;
const on={lamp(){},strike(){},goal(){},done(){},count(){}};
// ── sound, all made here: rising touches, a thump, the net, the crowd ──
let AC=null;const vol=()=>{try{return soundOn()?VOL.sfx:0}catch{return 0}},ac=()=>{try{AC=getAC()}catch{}return AC};
const tone=(f,d,v=.12,type='triangle',to)=>{v*=vol();if(!v||!ac())return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(AC.destination);o.start();o.stop(t+d)};
const noise=(d,f,v,att=.01,q=.8,to)=>{v*=vol();if(!v||!ac())return;const n=AC.sampleRate*d|0,b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=Math.random()*2-1;const s=AC.createBufferSource(),l=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=b;l.type='bandpass';l.Q.value=q;l.frequency.setValueAtTime(f,t);if(to)l.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(l).connect(g).connect(AC.destination);s.start()};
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
function answer(t){if(run&&run.ph==='on'){run.next=t;return}if(run)finish();run={t:0,tier:t,ph:'wait',i:-1,x0:x,lit:-1};trail=[];if(ball===null)ball=at0();dist=t<0?0:Math.round(G.W-G.X0+14+PTS[t]*(G.small?1.1:1.7));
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
  Play.wear&&Play.wear();const p=Rig.draw(pose),ox=X-48,oy=Math.round(Y+y)-59;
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
return{wear:null,TIER,PTS,on,reset,answer,finish,onward,set pts(v){pts=v},get level(){return lb},get up(){return !!(run&&run.up)},update,draw,view,get busy(){return!!run},get tier(){return run?run.tier:run0},get cam(){return cam}}})();
// ── the page ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const D=document,B=D.body,C={10:'#cfd8e6',30:'#7dd8a8',60:'#b48cff',85:'#ff8fc8',100:'#f7c545'},esc=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches,TOUCH=matchMedia('(pointer: coarse)').matches,get=k=>{try{return localStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const level=i=>i===7?L('Legend','Leyenda','Lenda'):zl(Ground.NAMES[i]),KIND=t=>({club:L('Club','Club','Clube'),country:L('Country','País','País'),manager:L('Manager','Míster','Técnico')})[t]||L('Player','Jugador','Jogador');
let mode='off',active=true,OLD=null,box=null,cv,g,px=3,sW=0,sH=0,raf=0,lt=0,odd=0,pts=0,cb=null,card=null,upFrom=0,kit,off=0,fc=0,ft=-1;
const zoomOf=()=>+getComputedStyle(D.documentElement).zoom||1;
function mount(){if(box)return;box=D.createElement('div');box.id='nl-stage';box.setAttribute('aria-hidden','true');box.innerHTML='<canvas></canvas><i></i>';B.appendChild(box);cv=box.firstChild;g=cv.getContext('2d');
 addEventListener('resize',()=>{if(mode!=='off')size()});
 // a tap anywhere that isn't a button skips to the result
 D.addEventListener('pointerdown',e=>{if(cb&&Play.busy&&!e.target.closest('button,a,input,dialog'))Play.finish()},true)}
// the skin the player has on, read from the site's own kits
const mine=()=>typeof UC_KIT!=='undefined'?UC_KIT:null;
function wear(){const k=mine();kit=k?k.id:0;Rig.wear(skinOf(k))}
// the stage is measured in real pixels whatever zoom the page uses. On a phone the keyboard and the browser's bars change the
// height all the time: only a new width, or a much taller screen, draws it again
function size(){mount();const w=innerWidth,h=Math.max(520,innerHeight);box.style.zoom=1/zoomOf();if(w===sW&&(h===sH||(TOUCH&&h<sH+140)))return fit();sW=w;sH=h;const sm=w<700;px=sm?2:Math.max(2,Math.round(Math.min(w/480,h/230)));
 const W=Math.ceil(w/px),H=Math.ceil(h/px);box.style.height=h+'px';cv.width=W;cv.height=H;cv.style.width=W*px+'px';cv.style.height=H*px+'px';g.imageSmoothingEnabled=false;
 const again=cb;cb=null;Ground.resize(W,H,sm);Play.reset(Ground.stage(pts));Play.pts=pts;if(again)again();B.classList.toggle('nl-short',!sm&&h<800);fit()}
// the first screen of the landing is exactly the stage; everything else starts below it
function fit(){const n=D.getElementById('nl-home');if(!n)return;const z=zoomOf(),t=n.getBoundingClientRect().top+scrollY,q=t+'|'+sH+'|'+z;if(q===ft&&n.style.minHeight)return;ft=q;n.style.minHeight=Math.max(0,(sH-t)/z)+'px';D.documentElement.style.setProperty('--nl-h',sH/z+'px')}
function frame(T){raf=mode==='off'?0:requestAnimationFrame(frame);if(!raf)return;if(D.hidden||(mode==='home'&&scrollY>sH)){lt=T;return}if(mode==='home'&&++fc%20===0)fit();
 if(!Play.busy&&(odd^=1))return;let dt=Math.min(50,T-lt||16);lt=T;while(dt>0){Play.update(Math.min(17,dt));dt-=17}
 Play.draw(g,REDUCED?9000:T+9000);const v=Play.view(),z=v.zoom,fx=Math.max(0,Math.min(Ground.W,v.fx));cv.style.transform=z>1.004||v.sx||v.sy?`translate(${(-(fx*(z-1))+v.sx)*px}px,${(-(v.fy*(z-1))+v.sy)*px}px) scale(${z})`:'none'}
function open(m){clearTimeout(off);mode=m;mount();wear();B.classList.add('nl');B.classList.toggle('nl-home',m==='home');B.classList.toggle('nl-play',m==='play');B.classList.toggle('scene-on',m==='play');size();if(!raf){lt=0;raf=requestAnimationFrame(frame)}}
function close(){mode='off';card=null;cb=null;B.classList.remove('nl','nl-home','nl-play','nl-past','scene-on')}
const stand=p=>{pts=Math.max(0,Math.min(500,p||0));if(sW){Play.reset(Ground.stage(pts));Play.pts=pts}};
addEventListener('scroll',()=>{if(mode==='home')B.classList.toggle('nl-past',scrollY>sH*.6)},{passive:true});

// ── the landing: the stage with a board on it. The real ticket (button, streak, sign-in line) moves onto the board as it is ──
function home(){if(!active)return;const lw=D.querySelector('.landing-wrap:not([data-pre])'),hero=lw?.querySelector('.lp-hero'),tk=lw?.querySelector('.tk-wrap');if(!hero||!tk||lw.querySelector('#nl-home'))return;
 const played=getPlayed(),n=D.createElement('div');n.id='nl-home';hero.before(n);for(let e=hero;e&&!e.classList.contains('lx-h');){const x=e.nextElementSibling;n.append(e);e=x}n.append(tk);
 const day=new Date(amsterdamDay()+'T12:00:00Z').toLocaleDateString(LOC,{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).replace(/[,.]/g,''),m=tk.querySelector('.tk-meta span');
 if(m)m.innerHTML=`<b>${m.textContent}</b> ${day}`;else tk.querySelector('.tk-body').insertAdjacentHTML('afterbegin',`<div class="tk-meta"><span><b>${L('Daily 5','Las 5 del día','Diário 5')}</b> ${day}</span></div>`);
 n.insertAdjacentHTML('beforeend',`<div class="nl-foot"><button type="button" data-look="old">${L('Back to the old look','Volver al diseño de antes','Voltar ao visual antigo')}</button><button type="button" data-more>${L('More games','Más juegos','Mais jogos')} ▾</button></div>`);
 n.querySelector('[data-more]').onclick=()=>n.nextElementSibling?.scrollIntoView({behavior:REDUCED?'auto':'smooth'});
 pts=Math.max(0,Math.min(500,played?.score||0));open('home');stand(pts);fit();requestAnimationFrame(fit);D.fonts?.ready.then(fit)}

// ── a question: the day, your level, and the five questions as a row of lamps on top of the card ──
function ask(){if(mode!=='play')return;const c=D.querySelector('#screen .card');if(!c)return;cb=null;card=null;
 c.insertAdjacentHTML('afterbegin',`<div class="nl-top"><span><b>${INF?L('Archive','Archivo','Arquivo'):L('Daily 5','Las 5 del día','Diário 5')}</b> ${qi?esc(level(Ground.stage(score)))+' · '+score+' pts':L('Question 1 of 5','Pregunta 1 de 5','Pergunta 1 de 5')}</span></div><ol class="nl-marks" aria-hidden="true">${Q.map((q,i)=>`<li class="${i===qi?'now':results[i]?(results[i].pts?'ok':'no'):''}" style="--c:${C[results[i]?.pts]||'#fff'}">${KIND(q.answer_type)}</li>`).join('')}</ol>`);
 if(qi>0){Play.onward();if(REDUCED)Play.finish()}}

// ── the wait: the card is only a strip with five lamps until the ball is in the net ──
const lamps=i=>{const l=card?.querySelectorAll('.nl-lad li');l&&l.forEach((e,k)=>{if(k<=i)e.classList.add('on');e.classList.toggle('maybe',k===i+1)})};
Play.on.lamp=lamps;Play.on.lampAll=lamps;
const strike=i=>{const l=card?.querySelector('.nl-lad ol');if(!l)return;l.classList.add('set');[...l.children].forEach((e,k)=>{e.classList.remove('maybe');e.classList.toggle('top',k===i);if(k<=i)e.classList.add('on')})};
Play.on.strike=strike;
Play.on.goal=t=>{if(t===4){try{playSfx(100)}catch{}try{navigator.vibrate&&navigator.vibrate([30,40,30,40,60])}catch{}}const f=cb;if(sW<700&&!REDUCED)setTimeout(()=>{if(cb===f)land()},650);else land()};   // on a phone the new ground is seen for a moment before the result covers part of it
Play.on.done=()=>land();
function land(){const f=cb;if(!f)return;cb=null;const t=Play.tier;strike(t);if(card){card.classList.add('nl-res');card.style.setProperty('--c',C[Play.PTS[t]]||'#e58a7a');const to=Ground.stage(pts);if(to>upFrom)card.querySelector('.pts')?.insertAdjacentHTML('afterend',`<p class="nl-up">${L('Up to','Subes a','Subiu para')} <b>${esc(level(to))}</b></p>`)}f()}
function answer(p,done){open('play');cb=done||(()=>{});card=D.querySelector('#screen .card.rv');const r=results[qi],t=p?Play.PTS.indexOf(p):-1;upFrom=Ground.stage(pts);
 card?.insertAdjacentHTML('afterbegin',`<div class="nl-lad"><p>${qt(r.q,'prompt')}</p><b>${r.ans?esc(an(r.ans)):L('No answer','Sin respuesta','Sem resposta')}</b><ol>${Play.TIER.map((n,i)=>`<li class="${i?'':'maybe'}" style="--c:${C[Play.PTS[i]]}">${tl(n)}</li>`).join('')}</ol></div>`);
 Play.pts=pts;pts=Math.min(500,pts+(p||0));if(t<0)try{playSfx('miss')}catch{}Play.answer(t);if(REDUCED)Play.finish()}

const SCENE={nl:1,
 show(v){if(v)open('play');else if(mode!=='off'){clearTimeout(off);off=setTimeout(close,260)}},   // going back to the landing: the stage stays while the cards change
 place(p){if(!Play.busy)stand(p)},answer,skip(){Play.finish()},get busy(){return!!cb||Play.busy},get at(){return pts}};

// ── after a game: which look do you want to keep? Asked once; put off at most twice ──
const voted=()=>get('uc-look-vote');
function done(restored){if(!active)return;card5();dress();if(restored||INF||voted()||+(get('uc-look-asked')||0)>=3)return;let n=0;const go=()=>{if(!B.classList.contains('results-view')||n++>40)return;if(D.querySelector('dialog[open],.kp,.kitpack,.ag-card'))return void setTimeout(go,1500);vote()};setTimeout(go,REDUCED?1200:5200)}
function vote(){put('uc-look-asked',+(get('uc-look-asked')||0)+1);const d=D.createElement('dialog'),lg=PT?'pt':ES?'es':'en',pic=(k,n)=>`<button type="button" class="nl-pick" data-k="${k}"><picture><source media="(max-width:700px)" srcset="/look/${k}-${lg}-p.webp"><img src="/look/${k}-${lg}-w.webp" alt=""></picture><b>${n}</b></button>`;
 d.id='dlg-look';d.className='nl-vote';d.setAttribute('aria-labelledby','nl-vh');
 d.innerHTML=`<button type="button" class="nl-x" aria-label="${L('Close','Cerrar','Fechar')}">×</button><h2 id="nl-vh">${L('Which look do you prefer?','¿Qué diseño prefieres?','Qual visual você prefere?')}</h2><p>${L('Pick one and that’s the one you’ll play with.','Elige uno y será el que tengas para jugar.','Escolha um e é com ele que você vai jogar.')}</p><div class="nl-two">${pic('old',L('Old look','Diseño de antes','Visual antigo'))}${pic('new',L('New look','Diseño nuevo','Visual novo'))}</div>`;
 B.append(d);d.showModal();track('look_ask',{score});d.addEventListener('close',()=>d.remove());d.querySelector('.nl-x').onclick=()=>d.close();
 d.querySelectorAll('.nl-pick').forEach(b=>b.onclick=()=>{const k=b.dataset.k;put('uc-look-vote',k);track('look_vote',{choice:k,score,screen:innerWidth<700?'phone':'wide'});put('uc-look',k);if(k==='old')active=false;
  d.classList.add('said');d.querySelector('h2').textContent=k==='new'?L('New look it is!','¡Pues el nuevo!','Então é o novo!'):L('Old look it is!','¡Pues el de antes!','Então é o antigo!');d.querySelector('p').textContent=k==='new'?L('Thanks for voting. Is there anything you would change?','Gracias por votar. ¿Cambiarías algo?','Valeu pelo voto. Você mudaria alguma coisa?'):L('Thanks for voting. You’ll have it back on the home page. What didn’t you like?','Gracias por votar. Lo tendrás de vuelta en la página de inicio. ¿Qué no te gustó?','Valeu pelo voto. Ele volta na página inicial. Do que você não gostou?');
  b.classList.add('on');const f=D.createElement('form');f.innerHTML=`<textarea maxlength="400" rows="3" aria-label="${L('Your comment','Tu comentario','Seu comentário')}" placeholder="${L('Optional','Opcional','Opcional')}"></textarea><div class="nl-send"><button type="submit">${L('Send','Enviar','Enviar')}</button><button type="button" class="no">${L('No thanks','No, gracias','Não, valeu')}</button></div>`;d.querySelector('.nl-two').after(f);
  f.querySelector('.no').onclick=()=>d.close();f.onsubmit=e=>{e.preventDefault();const t=f.querySelector('textarea').value.trim();if(t){track('look_feedback',{choice:k,text:t.slice(0,400)});try{showToast(L('Sent, thank you!','¡Enviado, gracias!','Enviado, valeu!'))}catch{}}d.close()}})}

// ── the rest of the page: every card, board and shelf gets its own drawing, in the page's own boxes (same links, same data) ──
const H=D.documentElement,{SC,Troph,into,ready}=UCArt,kitBy=id=>typeof KITS!=='undefined'?KITS.find(k=>k.id===id):null,sk=id=>skinOf(kitBy(id)),mySkin=()=>skinOf(mine()),SCN={rosco:'rosco',millon:'money',stablehand:'cards',inout:'door'};
const jobs=new WeakMap(),paint=e=>{const j=jobs.get(e);if(j&&j.seen&&e.clientWidth)j.f(e)};
const RO=new ResizeObserver(l=>l.forEach(x=>paint(x.target))),IO=new IntersectionObserver(l=>l.forEach(x=>{const j=jobs.get(x.target);if(x.isIntersecting&&j&&!j.seen){j.seen=1;IO.unobserve(x.target);paint(x.target);RO.observe(x.target)}}),{rootMargin:'400px'});
// f draws into the box when it is nearly on screen, and again whenever its size changes
const art=(e,px,f)=>{if(!e||jobs.has(e))return;e.classList.add('uca-h');jobs.set(e,{f:()=>{const p=typeof px==='function'?px(e):px,r=into(e,p,f);if(r&&f.after)f.after(r,p)}});IO.observe(e)};
const dpr=Math.max(1,window.devicePixelRatio||1),half=Math.round(1.5*dpr)/dpr,pxG=e=>[3,2,half].find(p=>e.clientHeight/p>=78&&e.clientWidth/p>=80)||1,pxB=e=>e.clientWidth<520?2:3;
const game=id=>(g,W,H)=>SC[SCN[id]](g,W,H),pic=(c='')=>{const e=D.createElement('span');e.className='nl-pic '+c;e.setAttribute('aria-hidden','true');return e};
function podium(box){const c=[1,2,3].map(n=>box.querySelector('.p'+n)),kits=c.map(e=>e?sk(e.querySelector('.ucw-u')?.dataset.k):undefined);
 const f=(g,W,H)=>SC.podium(g,W,H,kits);f.after=(r,px)=>c.forEach((e,i)=>{if(!e)return;const[x,y]=r.r[i],w=box.clientWidth,bw=Math.min(62,Math.floor(r.W/3.15))*px;e.style.cssText=`left:${x*px+(w-r.W*px)/2-bw/2}px;width:${bw}px;top:0;height:${y*px+(i?36:44)*px}px;padding-bottom:${(i?36:45)*px}px`});
 art(box,pxB,f)}
/** the trophy cabinet: shelves on the left, the one you tapped on the right. Taps stay with index.html (data-tr) */
const CAB=['champion','boot','motm','deepcut','treble','clean','ever','reliable','improve','top10','hattrick','early','ironman','century','spoon','rosco','million','house','door','belt'];
function cab(el,o){const L0=CAB.map(id=>o.list.find(x=>x[0]===id)).filter(Boolean),best=CAB.find(id=>o.won[id]),sel=o.sel||best||'champion',S=L0.find(x=>x[0]===sel),w=o.won[sel],n=el.clientWidth<520?3:el.clientWidth<760?4:5,left=L0.filter(x=>o.won[x[0]]).length;
 const tag=k=>{const q=o.won[k];return q?`<i>${q.length>1?'×'+q.length:o.wk(q[0].week_no)}</i>`:''};let h='';
 for(let i=0;i<L0.length;i+=n)h+=`<div class="nl-sh" data-row="${i}">${L0.slice(i,i+n).map(([k,t])=>`<button type="button" data-tr="${k}" class="${o.won[k]?'':'k'}" aria-pressed="${k===sel}"><span>${t}</span>${tag(k)}</button>`).join('')}</div>`;
 el.innerHTML=`<div class="nl-cab" style="--n:${n}"><div class="nl-shs">${h}</div><div class="nl-det" aria-live="polite"><canvas width="60" height="60" aria-hidden="true"></canvas><div class="nl-dt">${o.sel?o.tip:`<b>${S[1]}</b><br>${S[2]}`}</div>${w?'':`<small>${L('Still to win','Aún por ganar','Ainda por ganhar')}</small>`}${o.sel?'':`<div class="nl-wk">${o.tip}</div>`}<small class="nl-tot">${left}/${L0.length}</small></div></div>${o.signed?'':`<button type="button" class="cta tr-cta" data-tr-join>${L('Get a nickname','Elige tu apodo','Escolher um apelido')}</button>`}`;
 el.querySelectorAll('.nl-sh').forEach(r=>{const i=+r.dataset.row,l=L0.slice(i,i+n).map(x=>({id:x[0],won:!!o.won[x[0]]}));art(r,e=>{const p=Math.max(1,Math.min(2,e.clientWidth/n/60));e.style.height=92*p+'px';e.style.setProperty('--p',p);return p},(g,W)=>UCArt.shelf(g,W,92,l,sel,n))});
 const g=el.querySelector('.nl-det canvas').getContext('2d');if(w)for(let y=0;y<60;y++)for(let x=0;x<60;x++){const a=Math.atan2(y-27,x-30),r=Math.hypot(x-30,y-27);if(((a*8/Math.PI+16|0)&1)&&(1-r/31)*.9>UCArt.bay(x,y))UCArt.R(g,x,y,1,1,'#2c4c86')}g.drawImage(Troph.get(sel,w?'':'lock'),6,4)}
/** the results card: the ground you reached with your unicorn in it, the five answers with how many others gave them, and the
    curve. The site's own score, level, chart and buttons are moved into it, not copied */
function card5(){const A=D.querySelector('.rsA'),me=A?.querySelector('.rsA-me'),dist=A?.querySelector('#dist');if(!me||A.querySelector('.nl-ft')||INF)return;
 const F=D.createElement('section');F.className='nl-ft';F.innerHTML=`<div class="nl-fp"></div><ol class="nl-five">${results.map((r,i)=>r?`<li style="--c:${C[r.pts]||'#e58a7a'}"><button type="button" data-i="${i}"><i>${r.pts?'+'+r.pts:'0'}</i><b>${r.ans?esc(an(r.ans)):L('No answer','Sin respuesta','Sem resposta')}</b><span>${r.pts?tl(tierName(r.pts)):L('Miss','Fallo','Errou')}</span><small data-cr="${i}"></small></button></li>`:'').join('')}</ol>`;
 me.before(F);F.querySelector('.nl-fp').append(me);if(dist)F.append(dist);
 const lv=Ground.stage(score);art(F.querySelector('.nl-fp'),pxB,(g,W,H)=>SC.full(g,W,H,mySkin(),lv,score>=300));
 F.querySelector('.nl-five').onclick=e=>{const b=e.target.closest('button');if(!b)return;const t=A.querySelector('.rsA-tabs [data-t=ans]');if(t&&!t.classList.contains('on'))t.click();const d=A.querySelector(`details[data-ri="${b.dataset.i}"]`);if(d){if(!d.classList.contains('ab-on'))d.querySelector('summary').click();d.scrollIntoView({behavior:REDUCED?'auto':'smooth',block:'center'})}};
 // the next game goes above the small ones
 const up=A.querySelector('.upn'),nx=A.querySelector('.nx5');if(up&&nx&&up.parentNode===nx.parentNode&&matchMedia('(min-width:900px)').matches)nx.before(up)}
// anything new on the page is dressed as it appears
const DRESS=[
 ['.ucw-pod',podium],
 ['.hgl-r',e=>{const id=Object.keys(SCN).find(k=>e.classList.contains(k)),p=pic();e.prepend(p);e.insertAdjacentHTML('beforeend',`<span class="nl-go">${e.classList.contains('d')?'✓':L('Play','Jugar','Jogar')}</span>`);art(p,pxG,game(id))}],
 ['.nx5-r',e=>{const id=(e.dataset.track||'').replace('_end5',''),p=pic();if(!SCN[id])return;e.prepend(p);art(p,pxG,game(id))}],
 ['.upn',e=>{const p=pic();e.querySelector('.upn-card').prepend(p);art(p,pxG,game(e.dataset.g))}],
 ['.modes .m-duel .m-pic',e=>art(e,pxB,(g,W,H)=>{const me=mine()?.id;SC.duel(g,W,H,[me&&me!=='classic'?mySkin():sk('stripes'),sk(me==='zebra'?'ocean':'zebra')])})],
 ['.modes .m-inf .m-pic',e=>art(e,pxB,(g,W,H)=>SC.arch(g,W,H,mySkin()))],
 ['.inf-hub',e=>{const p=pic('w');e.prepend(p);art(p,pxB,(g,W,H)=>SC.arch(g,W,H,mySkin()));const d=e.querySelector('.ih-daily'),q=pic();if(d){d.prepend(q);art(q,2,(g,W,H)=>SC.full(g,W,H,mySkin(),6,true))}}],
 ['.ih-arch',e=>{const id=Object.keys(SCN).find(k=>e.classList.contains('ih-'+k)),p=pic();e.prepend(p);art(p,pxG,game(id))}],
 ['.inf-nudge',e=>{const p=pic('n');e.querySelector('.inf-in').prepend(p);art(p,()=>1,(g,W,H)=>SC.arch(g,W,H,mySkin(),{cx:W*.45|0}))}],
 ['.inf-pay .ip-hero',e=>art(e,pxB,(g,W,H)=>SC.arch(g,W,H,mySkin()))]];
const dressed=new WeakSet(),dress=()=>{if(!active)return;for(const[s,f]of DRESS)D.querySelectorAll(s).forEach(e=>{if(!dressed.has(e)){dressed.add(e);f(e)}});room()};
let dq=0;const later=()=>{if(!dq&&active)dq=requestAnimationFrame(()=>{dq=0;dress()})};
// behind the Archive's pages: the storeroom itself
let RM=null;function room(){const on=active&&mode==='off'&&!!D.querySelector('#screen :is(.inf-hub,.inf-wall,.inf-intro,.inf-load,.inf-break)');if(on&&!RM){RM=D.createElement('div');RM.id='nl-room';RM.setAttribute('aria-hidden','true');B.prepend(RM);art(RM,e=>e.clientWidth<700?2:3,(g,W,H)=>SC.arch(g,W,H,mySkin(),{cx:-60,page:1}))}if(RM)RM.hidden=!on}
// taking the old scene's place, and giving it back
const swapIn=()=>{if(!active)return;H.classList.add('nlx');later();if(window.UCScene!==SCENE){OLD=window.UCScene;OLD?.show?.(false);window.UCScene=SCENE}};
window.UCLook={home,ask,done,vote,cab,on(){active=true;swapIn()},off(){active=false;H.classList.remove('nlx');if(RM)RM.hidden=true;clearTimeout(off);close();if(OLD)window.UCScene=OLD},get active(){return active}};
{const css=D.createElement('link');css.rel='stylesheet';css.href='/newlook.css?v=2';css.onload=()=>{if(mode==='home')fit()};D.head.append(css)}
Play.wear=()=>Rig.wear(mySkin());
new MutationObserver(later).observe(B,{childList:true,subtree:true});ready.then(()=>D.querySelectorAll('.nl-pic').forEach(paint));
// under the first screen the page carries on as the same mown grass, darker
{const c=D.createElement('canvas');c.width=96;c.height=64;const g=c.getContext('2d'),b=UCArt.bay;for(let y=0;y<64;y++)for(let x=0;x<96;x++){const v=(y<32?.2:.6)+Math.sin(x*2.3+y*5.1)*.22;g.fillStyle=b(x,y)<v?'#1d4a37':'#1a4333';g.fillRect(x,y,1,1)}H.style.setProperty('--nl-grass',`url(${c.toDataURL()})`)}
const boot=()=>{swapIn();if(B.classList.contains('landing'))home()};D.readyState==='loading'?addEventListener('DOMContentLoaded',boot):boot();
})();
