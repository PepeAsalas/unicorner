// The duel battle replay (from the arena mock-up). startBattle(canvas, rounds, p1, p2, onEnd)

const W=540,H=780,RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const K=id=>KITS.find(k=>k.id===id)||null;const IMG={};
// "away:<kit>": the rival's away kit when both players would look the same (no kit clash): that kit in negative colours
function negImg(src){const i=new Image(),o=new Image();o.onload=()=>{try{const c=document.createElement('canvas');c.width=o.naturalWidth;c.height=o.naturalHeight;const x=c.getContext('2d');x.drawImage(o,0,0);
 const d=x.getImageData(0,0,c.width,c.height),p=d.data;for(let n=0;n<p.length;n+=4){p[n]=255-p[n];p[n+1]=255-p[n+1];p[n+2]=255-p[n+2]}x.putImageData(d,0,0);i.src=c.toDataURL()}catch{i.src=src}};o.src=src;i.src=src;return i}
const sp=(m,f,kit)=>{f=f===2?2:((f%2)+2)%2||0;const k=m+f+kit,away=String(kit||'').startsWith('away:'),base=away?kit.slice(5)||null:kit;if(!IMG[k]){const u=spriteDraw(m,f,false,K(base)).slice(5,-2);if(away)IMG[k]=negImg(u);else{const i=new Image();i.src=u;IMG[k]=i}}return IMG[k]};
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),seg=(t,a,b)=>cl((t-a)/(b-a)),eo=x=>1-Math.pow(1-x,3),eob=x=>{const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const rnd=s=>{let x=Math.sin(s*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const TC={'TAP-IN':'#cfd8e6','HEADER':'#7fe0a8','VOLLEY':'#b48cff','BICYCLE KICK':'#ff7ac8','SCREAMER':'#ffd23f'};
const sq=(g,x,y,s,c)=>{g.fillStyle=c;g.fillRect(Math.round(x-s/2),Math.round(y-s/2),s,s)};
const eio=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
/* a unicorn at (x,y) (sprite centre), turned about a pivot cell: hind hooves (14,28) for rearing, the middle (18,15) for flips */
function uniDraw(img,x,y,flip,u){const ox=(u.px-18)*5,oy=(u.py-15)*5;g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.translate(ox,oy);g.rotate(u.rot);g.scale(u.sx,u.sy);g.translate(-ox,-oy);g.drawImage(img,-90,-75,180,150);g.restore()}
function hornAt(x,y,flip,u){const ox=(u.px-18)*5,oy=(u.py-15)*5,lx=(29-18)*5-ox,ly=(0-15)*5-oy,c=Math.cos(u.rot),s=Math.sin(u.rot),hx=ox+(lx*c-ly*s)*u.sx,hy=oy+(lx*s+ly*c)*u.sy;return[x+(flip?-hx:hx),y+hy]}
function star(x,y){sq(g,x,y-7,5,'#fff27a');sq(g,x,y+7,5,'#fff27a');sq(g,x-7,y,5,'#fff27a');sq(g,x+7,y,5,'#fff27a');sq(g,x,y,7,'#ffffff')}
function confetti(x,y,e,kit){if(e<0||e>2.4)return;const k=K(kit),P=k&&k.pal||{},C=[P.P||'#ff6fb5',P.V||'#7c4dff',P.B||'#4fc3ff','#ffd23f','#f3ead2'];g.globalAlpha=1-seg(e,1.8,2.4);
 for(let i=0;i<44;i++){const vx=(rnd(i)-.5)*360,vy=-(160+rnd(i+50)*260),px=x+vx*e,py=y+vy*e+300*e*e;if(py>500)continue;g.fillStyle=C[i%5];g.fillRect(Math.round(px),Math.round(py),(Math.floor(e*11+i)%2)*5+5,5)}g.globalAlpha=1}
/* ── kit attacks: a = 0..1 progress, from attacker (sx,sy) to target (tx,ty), z = scale ── */
const ATK={
 classic:{name:'Rainbow Beam',d:'A wavy rainbow trail fires straight through.',f(g,a,sx,sy,tx,ty,z){const C=['#ff5a5a','#ff9a1f','#ffd23f','#39d353','#4fc3ff','#b48cff'],e=eo(cl(a/.5)),x1=sx+(tx-sx)*e,fade=1-seg(a,.7,1);g.globalAlpha=fade;
  for(let i=0;i<6;i++)for(let x=sx;x<x1;x+=6*z){g.fillStyle=C[i];g.fillRect(x,sy-15*z+i*5*z+Math.sin(x*.08+a*20)*3*z,6*z,5*z)}g.globalAlpha=1}},
 fire:{name:'Fireball',d:'A flaming ball arcs over and bursts into flames.',f(g,a,sx,sy,tx,ty,z){const k=cl(a/.55),x=sx+(tx-sx)*k,y=sy+(ty-sy)*k-Math.sin(k*Math.PI)*70*z;
  if(a<.55){for(let i=0;i<8;i++){const b=Math.max(0,k-i*.03);sq(g,sx+(tx-sx)*b,sy+(ty-sy)*b-Math.sin(b*Math.PI)*70*z,(14-i)*z,['#ffd23f','#ff9a1f','#ff5a1f','#d12a2a'][i%4])}}
  else{const b=seg(a,.55,1);for(let i=0;i<16;i++){const an=i/16*Math.PI*2,r=(10+b*60)*z;sq(g,tx+Math.cos(an)*r,ty+Math.sin(an)*r*.6-b*30*z,(10*(1-b)+2)*z,['#ffd23f','#ff9a1f','#d12a2a'][i%3])}}}},
 galaxy:{name:'Meteor Shower',d:'Stars rain down on the rival from deep space.',f(g,a,sx,sy,tx,ty,z){for(let i=0;i<9;i++){const b=cl((a-i*.05)/.45);if(b<=0||b>=1)continue;const x=tx-60*z+rnd(i)*120*z+(1-b)*60*z,y=ty-160*z+b*160*z;
  for(let j=0;j<5;j++)sq(g,x+j*6*z,y-j*8*z,(8-j)*z,j?'#9fd8ff':'#ffffff')}if(a>.5){const b=seg(a,.5,1);for(let i=0;i<10;i++){const an=i*.63;sq(g,tx+Math.cos(an)*b*50*z,ty+Math.sin(an)*b*30*z,6*z*(1-b)+2,'#b06bff')}}}},
 ice:{name:'Deep Freeze',d:'Ice shards fly in and freeze the rival solid.',f(g,a,sx,sy,tx,ty,z){for(let i=0;i<6;i++){const b=cl((a-i*.05)/.4);if(b<=0)continue;if(b<1){const x=sx+(tx-sx)*b,y=sy-30*z+i*12*z+(ty-sy)*b;g.fillStyle='#dff6ff';g.fillRect(x,y,18*z,4*z);g.fillStyle='#9fd8ff';g.fillRect(x+12*z,y-2*z,8*z,8*z)}}
  if(a>.45){const b=seg(a,.45,.65),fade=1-seg(a,.85,1);g.globalAlpha=.55*b*fade;g.fillStyle='#9fd8ff';g.fillRect(tx-60*z,ty-55*z,120*z,100*z);g.globalAlpha=b*fade;g.strokeStyle='#ffffff';g.lineWidth=3*z;g.strokeRect(tx-60*z,ty-55*z,120*z,100*z);g.globalAlpha=1}}},
 zebra:{name:'Stampede',d:'Black and white stripes charge across the pitch.',f(g,a,sx,sy,tx,ty,z){const e=cl(a/.6);for(let s=0;s<7;s++){const x=sx+(tx-sx+80*z)*e-s*22*z;if(x<sx-10)continue;g.fillStyle=s%2?'#111':'#fff';g.save();g.translate(x,sy);g.transform(1,0,-.4,1,0,0);g.fillRect(0,-40*z,14*z,80*z);g.restore()}
  if(a>.55){const b=seg(a,.55,1);for(let i=0;i<8;i++)sq(g,tx+(rnd(i)-.5)*90*z,ty+30*z-b*40*z*rnd(i+3),6*z*(1-b)+1,'#c8b89a')}}},
 gold:{name:'Coin Storm',d:'Gold coins pour out of the sky onto the rival.',f(g,a,sx,sy,tx,ty,z){for(let i=0;i<14;i++){const b=cl((a-rnd(i)*.4)/.45);if(b<=0)continue;const x=tx+(rnd(i+5)-.5)*110*z,y=ty-150*z+b*b*170*z,w=Math.abs(Math.cos(a*20+i))*10*z+2*z;
  g.fillStyle='#c08a10';g.fillRect(x-w/2-1,y-7*z,w+2,14*z);g.fillStyle='#ffd23f';g.fillRect(x-w/2,y-6*z,w,12*z)}}},
 matrix:{name:'Glitch',d:'Green code rains over the rival and glitches them out.',f(g,a,sx,sy,tx,ty,z){const k=seg(a,.2,.9);for(let c=0;c<12;c++){const x=tx-60*z+c*10*z,h=(rnd(c)*.5+.5)*k*130*z;for(let j=0;j<h;j+=8*z)sq(g,x,ty-70*z+j,5*z,j>h-9*z?'#d8ffe0':'#39ff6a')}
  if(a>.45&&Math.floor(a*30)%3===0){g.fillStyle='rgba(57,255,106,.35)';g.fillRect(tx-70*z,ty-20*z+rnd(Math.floor(a*30))*40*z,140*z,8*z)}}},
 lava:{name:'Eruption',d:'Lava bursts up from the ground under the rival.',f(g,a,sx,sy,tx,ty,z){const b=seg(a,.25,.7),fade=1-seg(a,.8,1);g.globalAlpha=fade;for(let c=0;c<9;c++){const x=tx-40*z+c*10*z,h=b*(60+rnd(c)*60)*z*Math.sin(b*Math.PI*.9+.2);g.fillStyle='#d12a2a';g.fillRect(x,ty+40*z-h,10*z,h);g.fillStyle='#ff9a1f';g.fillRect(x+2*z,ty+40*z-h*.7,6*z,h*.7)}
  for(let i=0;i<10;i++){const e=(a*1.5+rnd(i))%1;sq(g,tx+(rnd(i+2)-.5)*80*z,ty+40*z-e*140*z*b,5*z,e<.5?'#ffd23f':'#ff5a1f')}g.globalAlpha=1}},
 ref:{name:'Red Card',d:'The ref unicorn flashes a red card. Straight off.',f(g,a,sx,sy,tx,ty,z){const k=eo(cl(a/.45)),x=sx+(tx-sx)*k,y=sy-60*z+(ty-sy-10*z)*k,r=a<.45?a*30:0,s=1+.6*seg(a,.45,.6)-.3*seg(a,.6,.75);
  g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);g.fillStyle='#06041a';g.fillRect(-16*z,-22*z,32*z,44*z);g.fillStyle='#e8263a';g.fillRect(-13*z,-19*z,26*z,38*z);g.restore()}},
 keeper:{name:'Glove Punch',d:'A giant goalkeeper glove punches the rival away.',f(g,a,sx,sy,tx,ty,z){const k=a<.45?eo(a/.45):1-.15*seg(a,.45,.6),x=sx+(tx-20*z-sx)*k,s=z*(1+.4*seg(a,.3,.45));
  g.save();g.translate(x,sy);g.scale(s,s);g.fillStyle='#06041a';g.fillRect(-24,-22,48,44);g.fillStyle='#7dff3b';g.fillRect(-20,-18,40,36);g.fillStyle='#ffffff';g.fillRect(-20,-18,12,36);g.fillStyle='#56cc22';g.fillRect(14,-18,6,36);g.restore();
  if(a>.43&&a<.7){const b=seg(a,.43,.7);for(let i=0;i<8;i++){const an=i/8*Math.PI*2;sq(g,tx-10*z+Math.cos(an)*b*40*z,sy+Math.sin(an)*b*40*z,5*z,'#ffffff')}}}},
};
const ORDER=['classic','fire','galaxy','ice','zebra','gold','matrix','lava','ref','keeper'];
/* ── the duel ── */
let cv,g;
// the K.O.! burst stamped over the arena at a knockout (falls back to drawn letters if it hasn't loaded)
const KOIMG=new Image();KOIMG.src='/duel/ko.png';
let P1,P2,R,N,HP,TOTAL,KO=false,onEnd=null,ended=false,O={},RUN=0,TICK=null;
const R_DEMO=[
 ['PLAYED FOR ENGLAND AT EURO 2024',['ANTHONY GORDON','SCREAMER',100],['HARRY KANE','TAP-IN',10]],
 ['PLAYED FOR ARGENTINA AT THE 2022 WORLD CUP',['RODRIGO DE PAUL','TAP-IN',10],['RODRIGO DE PAUL','TAP-IN',10]],
 ['SCORED FOR REAL MADRID IN THE CHAMPIONS LEAGUE, 2020-21 TO 2024-25',['LIONEL MESSI',null,0],['LUCAS VAZQUEZ','BICYCLE KICK',85]],
 ['A CLUB THAT PLAYED IN THE PREMIER LEAGUE, 2020-21 TO 2026-27',['SUNDERLAND','SCREAMER',100],['ARSENAL','TAP-IN',10]],
 ['PLAYED FOR INTER IN A TITLE SEASON, 2020-21 OR 2023-24',['TAJON BUCHANAN','SCREAMER',100],['LAUTARO MARTINEZ','TAP-IN',10]],
];
const RD=5;let INTRO=1.6;
function setup(){INTRO=O.intro==='vs'?3.6:O.intro==='sd'?3.8:1.6;N=R.length;HP=[(O.hp||[300,300]).slice()];for(let i=0;i<N;i++){const[a,b]=HP[i],[,y,o]=R[i];const blk=!!y[0]&&y[0]===o[0];const gap=O.dmg==='diff';/* damage 'diff': only the better answer hits, by the gap */HP.push(gap?[Math.max(0,a-(blk?0:Math.max(0,o[2]-y[2]))),Math.max(0,b-(blk?0:Math.max(0,y[2]-o[2])))]:[Math.max(0,a-(blk?0:o[2])),Math.max(0,b-(blk?0:y[2]))]);{const h=HP[i+1];if((O.q0||0)+i>=15&&h[0]&&h[0]===h[1]&&(blk||y[2]===o[2])&&y[2]>0&&o[2]>0&&y[3]>0&&o[3]>0&&y[3]!==o[3])h[y[3]>o[3]?0:1]-=1}/* extra time: the slower right answer loses 1 HP */if(!HP[i+1][0]||!HP[i+1][1]){N=i+1;R=R.slice(0,N);break}}
 KO=!!O.final&&(!HP[N][0]||!HP[N][1]);TOTAL=INTRO+RD*N+(KO?5.6+(SW/SLOW-SW):O.final?3.4:3)}
function px(s,x,y,size,col,{align='center',out=true,font='disp'}={}){g.font=`${size}px ${font==='disp'?'"Jersey 10","Pixelify Sans"':'VT323'},monospace`;g.textAlign=align;g.textBaseline='alphabetic';
 if(out){g.fillStyle='#06041a';const o=Math.max(2,Math.round(size*.06));for(const[dx,dy]of[[-o,0],[o,0],[0,-o],[0,o],[o,o],[-o,o],[0,o*2],[o,o*2]])g.fillText(s,x+dx,y+dy)}g.fillStyle=col;g.fillText(s,x,y)}
function wrap(s,max,size){g.font=`${size}px "Jersey 10",monospace`;const w=s.split(' '),L=[];let l='';for(const x of w){const t=l?l+' '+x:x;if(g.measureText(t).width>max&&l){L.push(l);l=x}else l=t}L.push(l);return L}
/* night arena: a bowl of stands, floodlight towers, the big screen, a lit pitch */
function arena(t,label){if(window.UCArena&&UCArena(g,t,label,W,H,px))return;g.fillStyle='#0b0a24';g.fillRect(0,0,W,H);for(let i=0;i<30;i++)sq(g,rnd(i)*W,rnd(i+7)*120,2,'rgba(255,255,255,.5)');
 // city skyline, windows flick on and off
 for(let i=0;i<14;i++){const w=30+rnd(i)*40,h=120+rnd(i+1)*180,x=i*40-10;g.fillStyle=i%2?'#1d1a3a':'#26224a';g.fillRect(x,330-h,w,h);
  for(let j=0;j<24;j++)if(rnd(i*30+j+Math.floor(t/3))>.55){g.fillStyle=rnd(j)>.5?'#ffd23f':'#4fd7ff';g.fillRect(x+4+(j%3)*10,338-h+Math.floor(j/3)*16,5,7)}}
 // radio mast with a blinking light
 g.fillStyle='#ff6fb5';g.fillRect(470,70,6,120);g.fillRect(462,62,22,8);if(Math.floor(t*2)%2){g.fillStyle='#ff3b30';g.fillRect(469,52,8,8)}
 // rooftop sign
 g.fillStyle='#06041a';g.fillRect(150,104,240,74);g.fillStyle='#120c38';g.fillRect(156,110,228,62);g.fillStyle='#2b2357';g.fillRect(190,178,8,60);g.fillRect(342,178,8,60);
 px(label,W/2,156,label.length>9?34:44,'#ffd23f',{out:false});
 // railing and the roof edge
 g.fillStyle='#9aa3b5';g.fillRect(0,326,W,10);for(let x=0;x<W;x+=30)g.fillRect(x,300,4,30);g.fillRect(0,300,W,4);
 // pitch in perspective: stripes get taller towards the camera
 const top=336,hw=W*1.05;let y=top;for(let i=0;i<18;i++){const h=8+i*5.2,t0=(y-top)/(H-top),t1=(y+h-top)/(H-top),w0=hw+(W*1.6-hw)*t0,w1=hw+(W*1.6-hw)*t1;
  g.fillStyle=i%2?'#2f8a8a':'#349595';g.beginPath();g.moveTo(W/2-w0/2,y);g.lineTo(W/2+w0/2,y);g.lineTo(W/2+w1/2,y+h);g.lineTo(W/2-w1/2,y+h);g.fill();y+=h}
 g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=3;g.beginPath();g.moveTo(0,top+2);g.lineTo(W,top+2);g.stroke();g.beginPath();g.moveTo(W/2,top);g.lineTo(W/2,H);g.stroke();g.beginPath();g.ellipse(W/2,top+150,150,48,0,0,Math.PI*2);g.stroke()}
function hpBar(x,y,w,hp,shown,name,right){g.fillStyle='#06041a';g.fillRect(x-4,y-4,w+8,72);g.fillStyle=document.documentElement.classList.contains('nlg')?'#121927':'#1a1240';g.fillRect(x,y,w,64);
 px(name,right?x+w-12:x+12,y+30,name.length>9?20:name.length>6?24:30,'#f3ead2',{align:right?'right':'left',out:false});px(Math.round(shown)+' HP',right?x+12:x+w-12,y+30,24,'#ffd23f',{align:right?'left':'right',out:false,font:'mono'});
 g.fillStyle='#06041a';g.fillRect(x+10,y+40,w-20,16);const f=hp/300,col=f>.5?'#39d353':f>.2?'#ffb000':'#ff4d4d';
 const bx=right?x+w-12:x+12,dir=right?-1:1;g.fillStyle='#ffffff';g.fillRect(right?bx-(w-24)*cl(shown/300):bx,y+42,(w-24)*cl(shown/300),12);g.fillStyle=col;g.fillRect(right?bx-(w-24)*cl(hp/300):bx,y+42,(w-24)*cl(hp/300),12)}
let t0=performance.now(),paused=false,pausedAt=0;
// question timeline (seconds into each question): answers reveal, rarity labels spin and land, attacks fly, hit
const REV=1.6,LAND=[REV+.45,REV+.75],A0=2.5,HIT=2.9,A1=4.0;
const TIERS=['TAP-IN','HEADER','VOLLEY','BICYCLE KICK','SCREAMER'],TPTS={'TAP-IN':10,'HEADER':30,'VOLLEY':60,'BICYCLE KICK':85,'SCREAMER':100};
// a KO goes into slow motion around the last hit: real time -> story time
const SLOW=.35,SW=.9;function warp(r){if(!KO)return r;const s=INTRO+RD*(N-1)+HIT-.5;return r<s?r:r<s+SW/SLOW?s+(r-s)*SLOW:r-(SW/SLOW-SW)}
const PAPER=['#f7efdc','#eadcb9'];
function fw(x,y,a,c){if(a<0||a>1)return;for(let i=0;i<18;i++){const an=i/18*Math.PI*2,r=eo(a)*70;sq(g,x+Math.cos(an)*r,y+Math.sin(an)*r+a*a*30,5*(1-a)+2,c)}}
function resultCard(a){const k=eob(seg(a,0,.35));if(k<=0)return;g.globalAlpha=.55*seg(a,0,.3);g.fillStyle='#06041a';g.fillRect(0,0,W,H);g.globalAlpha=1;
 const a0=HP[N][0],b0=HP[N][1],res=a0===b0?'DRAW':a0>b0?'WIN':'LOSS',me=P1.name==='YOU';
 g.save();g.translate(W/2,430);g.scale(k,k);g.fillStyle='#06041a';g.fillRect(-224,-300,448,600);const gr=g.createLinearGradient(0,-292,0,292);gr.addColorStop(0,PAPER[0]);gr.addColorStop(1,PAPER[1]);g.fillStyle=gr;g.fillRect(-216,-292,432,584);
 const win=res==='LOSS'?P2:P1;g.drawImage(sp(res==='DRAW'?'happy':'wow',Math.floor(a*4)%2,win.kit),-90,-264-Math.abs(Math.sin(a*6))*10,180,150);g.restore();if(k<.6)return;
 const st=seg(a,.4,.65),sc=st<1?3-2*st:1;if(st>0){const col=res==='WIN'?'#1f9a3a':res==='LOSS'?'#d12a2a':'#2f6bff',txt=me?res:(res==='DRAW'?'DRAW':win.name.toUpperCase().slice(0,10)+' WINS');
  g.save();g.translate(W/2,385);g.rotate(-.12);g.scale(sc,sc);g.globalAlpha=Math.min(1,st*2);g.strokeStyle=col;g.lineWidth=8;g.font='80px "Jersey 10",monospace';const w=Math.max(220,g.measureText(txt).width+60);g.strokeRect(-w/2,-52,w,92);px(txt,0,26,txt.length>6?60:84,col,{out:false});g.restore()}
 px((a0<=0||b0<=0?'KO · ':'ON POINTS · ')+Math.round(a0)+' – '+Math.round(b0)+' HP',W/2,468,26,'#06041a',{out:false,font:'mono'});
 const R2=O.rec;if(!R2&&O.practice&&a>=.9){px('PRACTICE',W/2,540,34,'#5a4a2a',{out:false});px('YOUR RATING DID NOT CHANGE',W/2,580,24,'#5a4a2a',{out:false,font:'mono'})}if(!R2||a<.9)return;px('YOUR DUEL RECORD',W/2,515,26,'#5a4a2a',{out:false,font:'mono'});const ch=res==='WIN'?0:res==='DRAW'?1:2;
 for(let i=0;i<3;i++){const x=W/2-110+i*110,flip=i===ch?seg(a,1.3,1.7):1,show=i===ch&&flip<.5?R2[i]-1:R2[i];g.fillStyle='#06041a';g.fillRect(x-40,528,80,92);g.fillStyle=i===ch&&flip>=.5?(['#39d353','#4fc3ff','#ff6b6b'][i]):'#2a1f78';g.fillRect(x-34,534,68,80);
  g.save();g.translate(x,574);if(i===ch&&flip<1)g.scale(1,Math.abs(Math.cos(flip*Math.PI))||.05);px(String(show),0,28,80,'#ffffff',{out:false});g.restore();px(['W','D','L'][i],x,650,26,'#06041a',{out:false,font:'mono'})}
 // rating change for this duel: counts up from the old number to the new one
 const E=O.elo;if(E&&a>1.5){const k2=seg(a,1.5,2.3),now=Math.round(E.b+(E.a-E.b)*k2),d=E.a-E.b;
  px(`${duelTier(now,E.g)}${E.g<5?'':' · '+now}`,W/2,688,24,'#06041a',{out:false,font:'mono'});
  if(k2>=1)px(E.x?'DAILY LIMIT · NOT RATED':d===0?'±0':(d>0?'+':'')+d+(d>0?' ▲':' ▼'),W/2,712,E.x?18:24,E.x?'#5a4a2a':d>0?'#1f9a3a':d<0?'#d12a2a':'#5a4a2a',{out:false,font:'mono'})}}
function frame(now){if(!cv.isConnected)return;let r=paused?pausedAt:(now-t0)/1000;if(RM)r=TOTAL-.1;if(r>=TOTAL-.05){r=TOTAL-.05;if(!ended){ended=true;skipBtn(false);onEnd&&onEnd()}}
 const t=warp(r);g.setTransform(1,0,0,1,0,0);const ri=Math.min(N,Math.floor(Math.max(0,t-INTRO)/RD)),lt=t-INTRO-ri*RD,inR=t>=INTRO&&ri<N,end=t-INTRO-RD*N;
 const [q,yo,op]=R[Math.min(ri,N-1)],blk=inR&&!!yo[0]&&yo[0]===op[0];
 const hit=inR&&lt>HIT&&lt<HIT+.5;let shake=hit&&!blk?7*(1-(lt-HIT)/.5)*(yo[1]==='SCREAMER'||op[1]==='SCREAMER'?2:1):0;if(O.intro==='vs'&&t>1.38&&t<1.52)shake=9*(1-seg(t,1.38,1.52));
 g.translate(shake?(rnd(t*91)-.5)*shake*2:0,shake?(rnd(t*37)-.5)*shake*2:0);
 arena(t,t<INTRO?(O.title||'DUEL'):ri<N?'Q'+((O.q0||0)+ri+1):(O.final?'FULL TIME':'HALF TIME'));
 if(KO&&end>.8)for(let i=0;i<5;i++){const c=['#ffd23f','#ff6fb5','#4fd7ff','#39ff6a','#ffffff'][i];fw(70+i*100,90+rnd(i)*90,((end-.8-i*.35)%2.2)/1.1,c)}
 const prev=HP[Math.min(ri,N)],next=HP[Math.min(ri+1,N)];let hp=prev,shown=prev;
 if(t<INTRO)hp=shown=HP[0];else if(ri>=N)hp=shown=HP[N];else if(lt>HIT){const k=eo(seg(lt,HIT,HIT+.4)),k2=eo(seg(lt,HIT+.5,HIT+1.2));hp=prev.map((v,i)=>v+(next[i]-v)*k);shown=prev.map((v,i)=>v+(next[i]-v)*k2)}
 // danger zone: under 60 HP the edges pulse red like a heartbeat
 const beat=Math.pow(Math.max(0,Math.sin(t*Math.PI*2.4)),6),dz=[0,1].map(i=>ri<N&&hp[i]>0&&hp[i]<60);
 if(dz[0]){const v=g.createRadialGradient(W/2,H/2,200,W/2,H/2,520);v.addColorStop(0,'rgba(255,0,0,0)');v.addColorStop(1,`rgba(255,0,40,${.2+.4*beat})`);g.fillStyle=v;g.fillRect(0,0,W,H)}
 hpBar(18,20,240,hp[0],shown[0],P1.name.toUpperCase().slice(0,12),false);hpBar(282,20,240,hp[1],shown[1],P2.name.toUpperCase().slice(0,12),true);
 for(const k of[0,1])if(dz[k]){const x=k?282:18;if(Math.floor(t*6)%2){g.strokeStyle='#ff3b30';g.lineWidth=5;g.strokeRect(x-4,16,248,72)}px('DANGER',x+120,118,30+beat*8,'#ff3b30')}
 if(t<INTRO&&!O.intro){const T=O.title||'DUEL';px(T,W/2,300,(T.length>10?54:T.length>8?70:110)*eob(seg(t,.1,.5)),'#ffd23f')}
 const ko=[ri>=N&&HP[N][0]<=0,ri>=N&&HP[N][1]<=0],pos=[[150,420],[390,420]];
 // attacks fly between them
 if(inR&&lt>A0&&lt<A1&&!blk){for(const k of[0,1]){const mine=k?op:yo;if(!mine[1])continue;const P=k?P2:P1,[sx,sy]=pos[k],[tx,ty]=pos[1-k];g.save();ATK[P.atk].f(g,seg(lt,A0,A1-.1),sx+(k?-50:50),sy,tx,ty,1);g.restore()}}
 const res=O.final&&ri>=N?(HP[N][0]===HP[N][1]?-1:HP[N][0]>HP[N][1]?0:1):-1;
 for(const k of[0,1]){const P=k?P2:P1,mine=k?op:yo,their=k?yo:op,took=blk?0:O.dmg==='diff'?Math.max(0,their[2]-mine[2]):their[2];let mood='happy';if(inR&&lt>LAND[k])mood=!mine[1]?'sad':mine[1]==='SCREAMER'?'scream':'wow';if(ri>=N&&!ko[k])mood=res>=0&&res!==k?'sad':'wow';
  const f=Math.floor(t*4+k)%2,bob=-Math.abs(Math.sin(t*3+k))*4,rec=inR&&lt>HIT&&lt<HIT+.4&&took>0?(k?1:-1)*22*Math.sin(seg(lt,HIT,HIT+.4)*Math.PI):0;
  let u={rot:0,sx:1,sy:1,px:14,py:28},fr=f,dx=0,dy=0,horn=false;
  // blink now and then while nothing is happening
  if(mood==='happy'&&((t+k*1.3)%3.2)<.13)mood='sleep';
  // your answer lands: crouch, rear up with the horn glinting, lunge as the attack leaves
  if(inR&&!blk&&mine[1]&&lt>A0-.45&&lt<A0+.6){if(mood!=='scream')mood='angry';
   if(lt<A0-.3){const c=eo(seg(lt,A0-.45,A0-.3));u.sy=1-.1*c;u.sx=1+.06*c}
   else if(lt<A0){u.rot=-.32*eo(seg(lt,A0-.3,A0));horn=true}
   else if(lt<A0+.12){const c=eo(seg(lt,A0,A0+.12));u.rot=-.32+.4*c;dx=28*c;horn=true}
   else{const c=eio(seg(lt,A0+.12,A0+.6));u.rot=.08*(1-c);dx=28*(1-c)}}
  // their answer lands on you: two white flashes, rocked back, hurt squint, a bead of sweat
  const hurt=inR&&took>0&&lt>HIT&&lt<HIT+.9;
  if(hurt){mood='hurt';const c=Math.sin(seg(lt,HIT,HIT+.6)*Math.PI);u.rot=-.14*c;const fl=lt-HIT;if(fl<.07||(fl>.14&&fl<.21))mood='flash'}
  if(ko[k]&&KO){// knocked out: wobble, flip onto its back, legs kicking in the air, stars going round
   const fl=seg(end,.05,.4);u={rot:Math.PI*eio(fl),sx:1,sy:1,px:18,py:15};mood='ko';
   const cx=pos[k][0],cy=pos[k][1]-Math.sin(fl*Math.PI)*60+fl*8;if(end<.05)u.rot=Math.sin(t*14)*.08;
   if(end>.4&&end<.52){u.sx=1.12;u.sy=.88}fr=end>.4&&end<2.4?Math.floor(end*7)%2:0;
   if(end>.4&&end<1)for(let i=0;i<6;i++){const a=seg(end,.4+i*.03,.9+i*.03);g.globalAlpha=1-a;sq(g,cx+(i<3?-1:1)*(70+a*50)+(i%3)*8,486-a*14,8+a*10,'#f3ead2');g.globalAlpha=1}
   uniDraw(sp(mood,fr,P.kit),cx,cy,k,u);
   for(let i=0;i<3;i++){const an=t*7+i*2.1;star(cx+(end<.4?(k?-40:40):(k?45:-45))+Math.cos(an)*42,(end<.4?cy-80:cy+40)+Math.sin(an)*12)}
   continue}
  if(ko[k]){uniDraw(sp('ko',0,P.kit),pos[k][0],470,k,{rot:.5,sx:1,sy:1,px:18,py:15});continue}
  // the winner: three bouncy hops with squash and stretch, confetti in their kit's colours, then rears up with the horn shining
  if(res===k&&end>.2){mood='joy';const e=end-.2;
   if(e<1.35){const h=e%.45;if(h<.08){u.sy=.88;u.sx=1.08}else if(h<.38){const v=(h-.08)/.3;dy=-Math.sin(v*Math.PI)*46;if(v<.5){u.sy=1.08;u.sx=.95}fr=2}else{u.sy=.9;u.sx=1.06}}
   else{u.rot=-.26*eo(seg(e,1.35,1.6));horn=true}
   confetti(pos[k][0],pos[k][1]-120,e,P.kit)}
  const x=pos[k][0]+rec+(k?-dx:dx),y=pos[k][1]+(res===k&&end>.2?0:bob)+dy;g.fillStyle='rgba(0,0,0,.3)';g.fillRect(pos[k][0]+rec-60,488,120,10);
  if(dz[k]&&inR)for(let i=0;i<3;i++){const a=(t*1.2+i/3)%1;g.globalAlpha=1-a;sq(g,x+(k?-55:55)+i*(k?-10:10),350+a*40,6,'#4fc3ff');g.globalAlpha=1}
  if(hurt){const a=seg(lt,HIT+.05,HIT+.8);g.globalAlpha=1-a;sq(g,x+(k?-28:28),y-70+a*30,7,'#9fd8ff');g.globalAlpha=1}
  uniDraw(sp(mood,fr,P.kit),x,y,k,u);
  if(horn&&Math.floor(t*14)%3){const[hx,hy]=hornAt(x,y,k,u);star(hx,hy)}}
 if(blk&&lt>A0+.1&&lt<A1){const s=eob(seg(lt,A0+.1,A0+.35));g.save();g.translate(W/2,420);g.scale(s,s);g.fillStyle='#06041a';g.fillRect(-90,-38,180,64);g.fillStyle='#4fc3ff';g.fillRect(-84,-32,168,52);g.restore();if(s>.3)px('BLOCK!',W/2,430,46,'#06041a',{out:false})}
 if(inR&&lt>HIT&&lt<HIT+1.5&&!blk){for(const k of[0,1]){const dealt=O.dmg==='diff'?Math.max(0,(k?yo:op)[2]-(k?op:yo)[2]):(k?yo:op)[2];if(!dealt)continue;const a=lt-HIT,sc=(k?yo:op)[1]==='SCREAMER';if(sc){const z=1+.12*Math.sin(a*18)*(1-seg(a,0,.8));g.save();g.translate(Math.min(W-170,Math.max(170,pos[k][0])),300-a*40);g.scale(z,z);px('-'+dealt+' CRIT!',0,0,50,'#ffd23f');g.restore()}else px('-'+dealt,pos[k][0],330-a*40,44,'#ffffff')}}
 crit(lt,inR,blk,yo,op,pos);
 // move names
 if(inR&&lt>A0-.15&&lt<A0+.5&&!blk)for(const k of[0,1]){const m=k?op:yo;if(!m[1])continue;px(ATK[(k?P2:P1).atk].name.toUpperCase()+'!',pos[k][0],515,26,'#ffffff')}
 if(KO&&inR&&ri===N-1&&lt>HIT-.5&&lt<HIT+.4){g.fillStyle='rgba(255,255,255,.08)';g.fillRect(0,0,W,H)}
 if(t>=INTRO&&ri<N&&document.documentElement.classList.contains('nlg'))boards(lt,q,yo,op);
 else if(t>=INTRO&&ri<N){const s=eob(seg(lt,0,.3));g.save();g.translate(W/2,600);g.scale(s,s);g.fillStyle='#06041a';g.fillRect(-250,-62,500,128);g.fillStyle='#2a1f78';g.fillRect(-244,-56,488,116);g.strokeStyle='#f3ead2';g.lineWidth=4;g.strokeRect(-238,-50,476,104);g.restore();
  if(s>.6){let z=32,L=wrap(q,440,z);if(L.length>2){z=26;L=wrap(q,450,z)}L.forEach((l,i)=>px(l,W/2,612-(L.length-1)*z/2+i*z,z,'#ffffff'))}
  const left=Math.max(0,Math.ceil(15*(1-seg(lt,0,REV))));g.fillStyle='#06041a';g.fillRect(W/2-34,522,68,34);g.fillStyle=left<=5?'#ff4d4d':'#ffd23f';g.fillRect(W/2-30,526,60,26);px(String(left),W/2,548,30,'#06041a',{out:false});
  for(const k of[0,1]){const a=k?op:yo,x=k?W-138:138,y=706;if(lt<.6)continue;const rev=lt>REV,none=a[0]==='NO ANSWER',landed=lt>=LAND[k]||(none&&rev);/* no answer: nothing to spin, it lands at once */g.fillStyle='#06041a';g.fillRect(x-124,y-30,248,72);g.fillStyle='#120c38';g.fillRect(x-118,y-24,236,60);
   g.strokeStyle=landed?(a[1]?TC[a[1]]:'#ff4d4d'):'#7a62d8';g.lineWidth=4;g.strokeRect(x-116,y-22,232,56);
   if(!rev){px('LOCKED IN',x,y+16,28,'#7a62d8',{out:false});continue}
   px(a[0],x,y+12,a[0].length>18?18:a[0].length>13?24:30,'#ffffff');
   // rarity roulette: the label spins through the tiers, then lands
   const spin=TIERS[Math.floor(lt*14+k*2)%5],lab=landed?(a[1]?a[1]+' '+a[2]:none?'0 PTS':'VAR: NO GOAL'):spin+' '+TPTS[spin],col=landed?(a[1]?TC[a[1]]:'#ff4d4d'):TC[spin];
   const pop=landed&&!none?eob(seg(lt,LAND[k],LAND[k]+.25)):1;g.save();g.translate(x,y+56);g.scale(pop,pop);g.font='20px VT323,monospace';const w=g.measureText(lab).width+16;g.fillStyle=col;g.fillRect(-w/2,-12,w,24);px(lab,0,6,20,'#06041a',{out:false,font:'mono'});g.restore();
   if(landed&&a[1]==='SCREAMER'&&lt<LAND[k]+1.4)for(let i=0;i<22;i++){const e=((lt-LAND[k])*.9+rnd(i))%1;sq(g,x+(rnd(i+3)-.5)*230,660+e*120,6,i%2?'#ffd23f':'#fff3a0')}}}
 if(ri>=N){if(O.final){
   if(KO){flash(1-seg(end,0,.3));const ka=seg(end,.5,1.05);if(ka>0){if(KOIMG.complete&&KOIMG.naturalWidth){const s=eob(ka);g.save();g.translate(W/2,270);g.rotate(-.06-(1-Math.min(1,ka*1.4))*.35);g.scale(s,s);g.imageSmoothingEnabled=false;g.drawImage(KOIMG,-220,-110,440,220);g.restore()}else['K','.','O','.'].forEach((c,i)=>{const a=seg(end,.5+i*.15,.75+i*.15);if(a>0)px(c,W/2-120+i*80,-100+eob(a)*370,150,i%2?'#ffffff':'#ff3b30')})}resultCard(end-2.2)}
   else resultCard(end)}
  else{const s=eob(seg(end,0,.35));g.save();g.translate(W/2,630);g.scale(s,s);g.fillStyle='#06041a';g.fillRect(-230,-70,460,150);g.fillStyle='#ffd23f';g.fillRect(-222,-62,444,134);g.restore();
   if(s>.5){const a0=HP[N][0],b0=HP[N][1];px((O.next||'NO KO YET').toUpperCase(),W/2,625,66,'#06041a',{out:false});px(Math.round(a0)+' – '+Math.round(b0)+' HP',W/2,668,26,'#06041a',{out:false,font:'mono'})}}}
 introFX(t);
 requestAnimationFrame(TICK)}
// the new look: the question and both answers on solid boards, dark on cream (or cream on navy in dark mode). The text is sized to the board, never past it
function fit(txt,w,h,max,min){for(let z=max;;z-=2){const L=wrap(txt,w,z);if(z<=min||(L.length*z*.98<=h&&L.every(l=>g.measureText(l).width<=w)))return{z,L}}}
function boards(lt,q,yo,op){const dk=document.documentElement.classList.contains('nl-night'),C=dk?{b:'#121927',l:'#3a4a5e',k:'#0a0e18',t:'#fdf3dc',s:'#b9c4cf',n:'#1b2536'}:{b:'#fdf3dc',l:'#e2cf9f',k:'#1d1a2b',t:'#1d1a2b',s:'#5b5068',n:'#ecdbab'};
 const board=(x,y,w,h,edge)=>{g.fillStyle='rgba(10,14,24,.45)';g.fillRect(x,y+h,w,6);g.fillStyle=C.k;g.fillRect(x,y,w,h);g.fillStyle=edge||C.l;g.fillRect(x+4,y+4,w-8,h-8);g.fillStyle=C.b;g.fillRect(x+(edge?9:7),y+(edge?9:7),w-(edge?18:14),h-(edge?18:14))};
 const s=eob(seg(lt,0,.3));g.save();g.translate(W/2,596);g.scale(s,s);board(-258,-70,516,136);g.restore();
 if(s>.6){const f=fit(q,476,104,38,20),lh=f.z*.98;f.L.forEach((l,i)=>px(l,W/2,602-(f.L.length*lh)/2+lh*(i+.74),f.z,C.t,{out:false}))}
 const left=Math.max(0,Math.ceil(15*(1-seg(lt,0,REV))));g.fillStyle=C.k;g.fillRect(W/2-36,508,72,38);g.fillStyle=left<=5?'#c23a34':'#f7c545';g.fillRect(W/2-32,512,64,30);px(String(left),W/2,536,32,left<=5?'#ffffff':'#1d1a2b',{out:false});
 if(lt<.6)return;
 for(const k of[0,1]){const a=k?op:yo,x=k?W-138:138,y=680,rev=lt>REV,none=a[0]==='NO ANSWER',landed=lt>=LAND[k]||(none&&rev),tier=a[1],col=landed?(tier?TC[tier]:'#d9523d'):null;board(x-126,y,252,84,col);
  if(!rev){px('LOCKED IN',x,y+52,32,C.s,{out:false});continue}
  const n=fit(a[0],224,34,34,18);px(n.L.length>1?a[0].slice(0,24):a[0],x,y+36+(n.z<26?-2:0),n.L.length>1?18:n.z,C.t,{out:false});
  const spin=TIERS[Math.floor(lt*14+k*2)%5],lab=landed?(tier?tier+' '+a[2]:none?'0 PTS':'VAR: NO GOAL'):spin+' '+TPTS[spin],c=col||TC[spin],pop=landed&&!none?eob(seg(lt,LAND[k],LAND[k]+.25)):1;
  g.save();g.translate(x,y+61);g.scale(pop,pop);g.font='24px "Jersey 10",monospace';const w=Math.max(80,g.measureText(lab).width+22);g.fillStyle=C.k;g.fillRect(-w/2-3,-15,w+6,30);g.fillStyle=c;g.fillRect(-w/2,-12,w,24);px(lab,0,8,24,tier||!landed?'#1d1a2b':'#ffffff',{out:false});g.restore();
  if(landed&&tier==='SCREAMER'&&lt<LAND[k]+1.4)for(let i=0;i<22;i++){const e=((lt-LAND[k])*.9+rnd(i))%1;sq(g,x+(rnd(i+3)-.5)*240,650+e*120,6,i%2?'#ffd23f':'#fff3a0')}}}
// a screamer hit: quick gold flash, a shockwave ring round whoever took it, the screen jolts
function crit(lt,inR,blk,yo,op,pos){if(!inR||blk||lt<HIT||lt>HIT+.9)return;const a=lt-HIT;
 for(const k of[0,1]){if((k?yo:op)[1]!=='SCREAMER')continue;const [x,y]=pos[k];
  for(const d of[0,.12]){const e=seg(a,d,d+.6);if(e<=0||e>=1)continue;g.globalAlpha=1-e;g.strokeStyle=d?'#ffffff':'#ffd23f';g.lineWidth=8*(1-e)+2;g.beginPath();g.ellipse(x,y+20,30+e*150,12+e*55,0,0,Math.PI*2);g.stroke()}
  g.globalAlpha=1}
 if(yo[1]==='SCREAMER'||op[1]==='SCREAMER'){const f=.35*(1-seg(a,0,.18));if(f>0){g.globalAlpha=f;g.fillStyle='#ffe27a';g.fillRect(0,0,W,H);g.globalAlpha=1}}}
// round 1 opens with a VS card, sudden death with the lights going out
const VS=[{bg:'#3a2240',edge:'#9a6a8c'},{bg:'#1f2c48',edge:'#6b84b3'}];
// duel rating tiers (shared with duel.html): 5 placement duels, then a league name for the number
function duelTier(r,g){if(g<5)return'PLACEMENT '+g+'/5';return r<900?'SUNDAY LEAGUE':r<1000?'NON-LEAGUE':r<1100?'CHAMPIONSHIP':r<1200?'PREMIER LEAGUE':r<1400?'CHAMPIONS LEAGUE':"BALLON D'OR"}
function duelRating(e){return e.g<5?duelTier(e.r,e.g):duelTier(e.r,e.g)+' '+e.r}
function introFX(t){if(!O.intro||t>=INTRO)return;const out=1-seg(t,INTRO-.35,INTRO);
 if(O.intro==='vs'){g.globalAlpha=.9*out;g.fillStyle='#06041a';g.fillRect(0,0,W,H);g.globalAlpha=out;
  for(const k of[0,1]){const P=k?P2:P1,c=VS[k],e=eo(seg(t,.1+k*.15,.7+k*.15)),dir=k?1:-1,y=k?420:120,h=230,off=dir*(1-e)*W;
   g.save();g.translate(off,0);g.fillStyle='#06041a';g.beginPath();g.moveTo(14,y-6);g.lineTo(W-14,y-6+(k?0:0));g.lineTo(W-14,y+h+6);g.lineTo(14,y+h+6);g.fill();
   g.fillStyle=c.bg;g.fillRect(20,y,W-40,h);g.strokeStyle=c.edge;g.lineWidth=4;g.strokeRect(26,y+6,W-52,h-12);
   const ux=k?W-150:150;g.fillStyle='rgba(255,255,255,.08)';g.beginPath();g.arc(ux,y+h/2,95,0,Math.PI*2);g.fill();
   g.save();g.translate(ux,y+h/2+6);if(k)g.scale(-1,1);g.drawImage(sp('wow',Math.floor(t*4+k)%2,P.kit),-110,-92,220,184);g.restore();
   const tx=k?170:W-170;px(P.name.toUpperCase().slice(0,12),tx,y+h/2-6,P.name.length>9?32:P.name.length>6?40:56,'#f3ead2');
   const r=P.rec;if(r){px(`${r.w}-${r.d}-${r.l}`,tx,y+h/2+40,34,'#ffd23f',{font:'mono'});px('W-D-L',tx,y+h/2+68,20,'#c9bff5',{font:'mono',out:false})}
   if(P.elo)px(duelRating(P.elo),tx,y+h/2+96,20,'#9fe7ff',{font:'mono',out:false})
   if(String(P.kit||'').startsWith('away:'))px('AWAY KIT · NO KIT CLASH',tx,y+h/2+(P.elo?122:P.rec?96:40),20,'#f3ead2',{font:'mono',out:false})
   g.restore()}
  const v=seg(t,1.2,1.4);if(v>0){const sc=(v<1?3-2*v:1+.05*Math.sin(t*10));g.save();g.translate(W/2,395);g.scale(sc,sc);g.fillStyle='#06041a';g.fillRect(-62,-44,124,88);g.fillStyle='#ffd23f';g.fillRect(-56,-38,112,76);px('VS',0,28,84,'#06041a',{out:false});g.restore()}
  if(t>2.3)px('FIGHT!',W/2,720,70*eob(seg(t,2.3,2.6)),'#ffd23f');g.globalAlpha=1}
 else if(O.intro==='sd'){const k=seg(t,.1,1.1)*out;g.fillStyle=`rgba(0,0,10,${.86*k})`;g.fillRect(0,0,W,H);
  // red sirens sweep from the top corners
  if(t>1)for(const sd of[0,1]){const an=Math.sin(t*3+sd*Math.PI)*.7;g.save();g.globalAlpha=out;g.translate(sd?W:0,0);g.rotate(sd?-an-.6:an+.6);const gr=g.createLinearGradient(0,0,0,460);gr.addColorStop(0,'rgba(255,40,40,.55)');gr.addColorStop(1,'rgba(255,40,40,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,0);g.lineTo(-70,460);g.lineTo(70,460);g.fill();g.restore()}
  // a spotlight beam drops onto each unicorn, from above the frame down to a pool of light on the pitch
  for(const i of[0,1]){const a=seg(t,1.5+i*.4,1.8+i*.4)*out;if(a<=0)continue;const x=i?390:150,P=i?P2:P1;
   const gr=g.createLinearGradient(0,0,0,500);gr.addColorStop(0,`rgba(255,250,215,${.05*a})`);gr.addColorStop(1,`rgba(255,250,215,${.28*a})`);g.fillStyle=gr;g.beginPath();g.moveTo(x-18,0);g.lineTo(x+18,0);g.lineTo(x+105,495);g.lineTo(x-105,495);g.fill();
   const pool=g.createRadialGradient(x,495,6,x,495,110);pool.addColorStop(0,`rgba(255,250,215,${.45*a})`);pool.addColorStop(1,'rgba(255,250,215,0)');g.fillStyle=pool;g.save();g.translate(x,495);g.scale(1,.3);g.translate(-x,-495);g.fillRect(x-110,385,220,220);g.restore();
   g.globalAlpha=a;g.save();g.translate(x,420);if(i)g.scale(-1,1);g.drawImage(sp('happy',Math.floor(t*4+i)%2,P.kit),-90,-75,180,150);g.restore();g.globalAlpha=1}
  if(t>2.4){g.globalAlpha=out;const b=1+.08*Math.pow(Math.max(0,Math.sin(t*Math.PI*2.4)),4);g.save();g.translate(W/2,640);g.scale(b,b);px('SUDDEN DEATH',0,0,64,'#ff3b30');g.restore();px('ONE QUESTION AT A TIME. GET AHEAD TO WIN.',W/2,690,22,'#ffffff',{font:'mono'});g.globalAlpha=1}}}
function flash(a){if(a<=0)return;g.globalAlpha=a;g.fillStyle='#ffffff';g.fillRect(0,0,W,H);g.globalAlpha=1}

// the Skip button (#bat-skip on the page) shows while a battle plays and jumps straight to the result
const skipBtn=on=>{const b=document.getElementById('bat-skip');if(b)b.hidden=!on};
window.skipBattle=()=>{if(ended||!cv)return;t0=performance.now()-(TOTAL-.1)*1000;paused=false;skipBtn(false)};
window.startBattle=(canvas,rounds,p1,p2,done,opts={})=>{skipBtn(true);O=opts;cv=canvas;g=cv.getContext('2d');g.imageSmoothingEnabled=false;R=rounds;P1=p1;P2=p2;onEnd=done;ended=false;setup();t0=performance.now();paused=false;
 [P1,P2].forEach(p=>{if(!ATK[p.kit||'classic'])p.atk='classic';else p.atk=p.kit||'classic'});const my=++RUN;TICK=n=>{if(my===RUN)frame(n)};requestAnimationFrame(TICK)};
