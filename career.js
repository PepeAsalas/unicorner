/* The unicorn's career: the Daily 5 scene. Each answer carries the unicorn through the game's own levels
   (Sunday league ... Ballon d'Or); a perfect 500 ends at its statue. Hand-placed pixel art, synthesised sound.
   Built from mockups/career-d5-v2.html. Loaded by index.html (and es/, pt/); index.html calls UCScene. */
(()=>{

// ── the unicorn's career: one world for the whole Daily 5. Points carry the unicorn from a park kickabout to the Ballon d'Or ──
// ?w= and ?h= size the scene (desktop mock-up), ?embed=1 hides the test buttons, ?art=1 shows the artwork alone (no unicorn, no HUD)
const EMBED=true,ART=false,P=3,H=400;          // the world is 400 px tall; a taller screen gets more sky above it
let cv=null,g=null,W=390,H0=400,OFFY=0;
const GROUND=300;                        // ground line (screen y)
let PX_PER_PT=10;                       // world px per point; wider screens get longer stages (resize)
const STAGES=[ // from points, name (exactly the level bar's names and thresholds), banner, (kit unused)
 [0,'Sunday league','SUNDAY LEAGUE',null],
 [30,'Non-league','UP TO NON-LEAGUE',null],
 [75,'Second tier','SIGNED: SECOND TIER',null],
 [140,'Top flight','TOP FLIGHT DEBUT',null],
 [220,'Champions League','CHAMPIONS LEAGUE NIGHT',null],
 [310,'World Cup final','WORLD CUP FINAL',null],
 [400,"Ballon d'Or","BALLON D'OR",null],
 [500,'Legend','',null]];
const stageAt=pts=>{let s=0;for(let i=0;i<STAGES.length;i++)if(pts>=STAGES[i][0])s=i;return s};
const sx=pts=>pts*PX_PER_PT;             // world x of a points value
// palette per stage: sky top, sky bottom, far colour, ground, ground2
const SKY=[['#8a96a6','#c8cdd4','#5d6a5a','#5b8a3a','#6b7a35'],['#f08a4b','#ffd59a','#3b3450','#3f8f45','#387f3d'],
 ['#7aa6c8','#d8e4ec','#5a6a7a','#3f9a4c','#388c44'],['#2a1f5c','#7a4a9c','#151030','#2f8f4a','#2a8043'],
 ['#070a26','#1a2a6a','#0b0f2a','#256f45','#21643e'],['#2f8fe0','#9fdcff','#d9c27a','#3aa050','#349347'],
 ['#1a0710','#4a1020','#2a0a14','#8a0f22','#7a0c1d'],['#ffb36b','#ffe7b0','#c2a26a','#4aa04a','#43923f']];
const mix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(a),B=p(b);return'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')+')'};
const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x/P)*P,Math.round(y/P)*P,Math.ceil(w/P)*P,Math.ceil(h/P)*P)};
const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};

// ── state ──
let legend=null,pts=0,cam=0,uni={x:0,y:0,vx:0,anim:'idle',t:0,sq:1,trip:0},run=null,parts=[],banner=null,shake=0,flash=0,ctr=0,ctrShown=0,last=performance.now(),qn=0;
const SND=()=>{try{return soundOn()}catch{return false}},VOLM=()=>{try{return VOL.sfx}catch{return 1}};
// the unicorn wears the player's own skin (UC_KIT from index.html; null is the default look)
const IMG={};const spr=(f,kit,mood)=>{const kk=typeof UC_KIT!=='undefined'?UC_KIT:null,k=f+'|'+(kk?kk.id:'classic')+'|'+mood;if(!IMG[k]){const i=new Image();i.src=sprite(mood||'happy',f,false,kk).slice(5,-2);IMG[k]=i}return IMG[k]};

// ── sound: WebAudio, all synthesised. Steps thud; a pluck every 5 points climbing a major scale; a bell at each
//    marker; the landing resolves on the home note ("just right"); a new stage = crowd swell + fanfare ──
const ac=()=>{const a=getAC();if(a.state==='suspended')a.resume();return a};
const tone=(f,t0,d,type='triangle',v=.18,slide=0)=>{if(!SND())return;const a=ac(),o=a.createOscillator(),e=a.createGain();o.type=type;o.frequency.setValueAtTime(f,a.currentTime+t0);if(slide)o.frequency.exponentialRampToValueAtTime(f*slide,a.currentTime+t0+d);
 e.gain.setValueAtTime(0,a.currentTime+t0);e.gain.linearRampToValueAtTime(v*VOLM(),a.currentTime+t0+.006);e.gain.exponentialRampToValueAtTime(.0008,a.currentTime+t0+d);o.connect(e).connect(a.destination);o.start(a.currentTime+t0);o.stop(a.currentTime+t0+d+.02)};
const noise=(t0,d,{f=800,q=1,v=.2,type='bandpass',fEnd=0,att=.01}={})=>{if(!SND())return;const a=ac(),n=a.sampleRate*d,b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=Math.random()*2-1;
 const s=a.createBufferSource();s.buffer=b;const fl=a.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,a.currentTime+t0);if(fEnd)fl.frequency.exponentialRampToValueAtTime(fEnd,a.currentTime+t0+d);fl.Q.value=q;
 const e=a.createGain();e.gain.setValueAtTime(0,a.currentTime+t0);e.gain.linearRampToValueAtTime(v*VOLM(),a.currentTime+t0+att);e.gain.exponentialRampToValueAtTime(.0008,a.currentTime+t0+d);s.connect(fl).connect(e).connect(a.destination);s.start(a.currentTime+t0)};
const SCALE=[0,2,4,7,9,12,14,16,19,21,24,26,28,31,33,36];   // major pentatonic: every step sounds good
const note=n=>262*Math.pow(2,n/12);
const sStep=()=>{noise(0,.07,{f:180,q:.8,v:.22,type:'lowpass'});};
const sTick=i=>tone(note(SCALE[Math.min(i,SCALE.length-1)]),0,.12,'triangle',.11);
const sBell=i=>{tone(note(24+SCALE[i%6]),0,.5,'sine',.14);tone(note(36+SCALE[i%6]),0,.25,'sine',.05)};
const sLand=top=>{const r=note(SCALE[Math.min(top,SCALE.length-1)]);[0,4,7,12].forEach((s,i)=>tone(r*Math.pow(2,s/12)/2,i*.05,.5,'triangle',.12));noise(0,.18,{f:600,q:.6,v:.12,type:'lowpass'})};
const sStage=()=>{noise(0,2.2,{f:700,q:.4,v:.26,att:.5});noise(.1,1.8,{f:1800,q:.6,v:.08,att:.6});[0,4,7,12,16].forEach((s,i)=>tone(note(12+s),.05+i*.09,.35,'square',.06));tone(note(24),.55,.8,'square',.06)};
const sLegend=()=>{[0,7,12,16,19].forEach((x,i)=>{tone(note(x-12),.2+i*.12,4.5,'sine',.07);tone(note(x),.25+i*.12,4.2,'triangle',.025)});   // a slow, warm chord
 noise(.4,5,{f:520,q:.5,v:.12,att:2.2});noise(.6,5,{f:900,q:.9,v:.05,att:2.6})};                                       // the crowd far away
const sWhoosh=()=>noise(0,.45,{f:400,fEnd:4000,q:1.2,v:.16,type:'bandpass',att:.2});
const sWrong=()=>{tone(220,0,.35,'sawtooth',.07,.6);tone(165,.18,.45,'sawtooth',.06,.55);noise(0,.12,{f:220,v:.2,type:'lowpass'})};
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch{}};

// ── answering: anticipation (crouch) → run with rising ticks → skid and land exactly on the mark ──
let onLand=null;
function answer(p,cb){if(run)finishRun();onLand=cb||null;qn++;gainShow=null;for(const m of p>=100?['joy','scream']:['joy','hurt'])for(const f of[0,1])spr(f,null,m);   // decode the landing faces before they're needed
 
 if(!p){uni.anim='trip';uni.t=0;sWrong();buzz([20,40,20]);setTimeout(()=>{const f=onLand;onLand=null;f&&f()},REDUCED?0:900);return}
 const from=pts,to=Math.min(500,pts+p),dur=REDUCED?1:1300+p*24;run={from,to,p,t:REDUCED?0:-320,dur,ticks:0,steps:0,marks:0,stage:stageAt(from)};pts=to;
 uni.anim='crouch';uni.t=0;if(p>=85)sWhoosh()}
function finishRun(){if(!run)return;run.t=Math.max(run.t,run.dur);update(0)}
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;            // slow off the mark, fast in the middle, gentle stop
function update(dt){
 if(run){run.t+=dt;
  if(run.t<0){uni.sq=1-.18*Math.sin(Math.min(1,(run.t+320)/320)*Math.PI/2)}   // crouch
  else{const k=Math.min(1,run.t/run.dur),e=ease(k),cur=run.from+(run.to-run.from)*e;uni.anim='run';
   const prev=uni.x;uni.x=sx(cur);uni.vx=(uni.x-prev)/dt;ctr=cur;uni.sq=1+Math.min(.12,Math.abs(uni.vx)*.06);
   const nt=Math.floor((cur-run.from)/5);while(run.ticks<nt){run.ticks++;sTick(run.ticks)}               // a pluck every 5 points, climbing
   const ns=Math.floor(uni.x/56);if(ns!==run.steps){run.steps=ns;sStep();dust(uni.x-14,2)}
   const mk=Math.floor(cur/25);if(mk>Math.floor(run.from/25)+run.marks){run.marks++;sBell(mk);buzz(8);pop(sx(mk*25))}
   const st=stageAt(cur);if(st!==run.stage){run.stage=st;newStage(st)}
   if(k>=1){uni.anim='land';uni.t=0;uni.sq=.78;if(run.p>=100&&!REDUCED){uni.anim='scream';shake=7;flash=.3;try{window.playSfx&&playSfx(100)}catch{}buzz([30,40,30,40,60])}sLand(run.ticks);dust(uni.x+10,8);buzz(14);ctr=run.to;run=null;const f=onLand;onLand=null;f&&f()}}}
 // springs: squash back to 1, camera follows with a little lag
 uni.sq+=(1-uni.sq)*Math.min(1,dt*.012);uni.t+=dt;
 const tgt=legend?uni.x-W*.22:uni.x-W*.38;cam+=(tgt-cam)*Math.min(1,dt*.0045);
 ctrShown+=(ctr-ctrShown)*Math.min(1,dt*.02);if(Math.abs(ctr-ctrShown)<.5)ctrShown=ctr;
 for(const q of parts){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=q.gr*dt}parts=parts.filter(q=>q.t<q.life);
 if(legend)legend.t+=dt;if(gainShow&&!run)gainShow.t+=dt;if(banner)banner.t+=dt;if(banner&&banner.t>2600)banner=null;shake*=.88;flash*=.9;
 if(uni.anim==='trip'&&uni.t>1100)uni.anim='idle';if(uni.anim==='scream'&&uni.t>2400){uni.anim='land';uni.t=700}}
function newStage(i){if(i===7){legend={t:0};sLegend();buzz([20,80,40]);return}
 // the banner goes just under the question panel, in the sky over the stadium; no room there (a tall panel on desktop): no banner, the panel already says it
 banner={i,t:0};shake=6;flash=.5;sStage();buzz([15,30,15]);
 for(let k=0;k<40;k++)parts.push({x:uni.x+(rnd(k)-.5)*200,y:FOOT-220-rnd(k+9)*60,vx:(rnd(k+3)-.5)*.12,vy:-.05-rnd(k+5)*.1,gr:.0004,t:0,life:1800,c:['#e6dcc0','#d9b45a','#bfb6a0'][k%3],s:3})}
function firework(){const x=cam+80+Math.random()*(W-160),y=70+Math.random()*90,c=['#ffd23f','#ff6fb5','#4fc3ff','#7dd8a8','#ffffff'][Math.floor(Math.random()*5)];
 for(let k=0;k<26;k++){const a=k/26*Math.PI*2,v=.09+Math.random()*.05;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,gr:.00012,t:0,life:1100,c,s:3})}}
function dust(x,n){for(let k=0;k<n;k++)parts.push({x,y:FOOT-3,vx:-.02-Math.random()*.06,vy:-.02-Math.random()*.05,gr:.0002,t:0,life:420,c:'rgba(240,230,210,.8)',s:3})}
function pop(x){for(let k=0;k<8;k++)parts.push({x,y:FOOT-14,vx:(Math.random()-.5)*.14,vy:-.08-Math.random()*.08,gr:.0005,t:0,life:600,c:'#d9b45a',s:3})}

// ── drawing ──
// ── depth: the stands stop at GROUND; the unicorn runs on the pitch in front of them (FOOT), with a shadow, the scene's
//    light on its coat, and things in the foreground passing in front of it ──
const FOOT=356;
// the light of each stage, laid over the unicorn (r,g,b,strength): grey morning, sunset, floodlights, night, gala reds, dawn
const LIGHT=[[140,155,175,.20],[255,160,100,.12],[255,240,215,.05],[100,95,160,.18],[40,55,130,.28],[255,225,170,.06],[255,205,140,.12],[255,175,120,.14]];
const TINT={};function lit(im,st,key){const k=key+'|'+st;if(TINT[k])return TINT[k];if(!im.complete||!im.naturalWidth)return im;
 const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);const[r,gg,b,a]=LIGHT[st];
 x.globalCompositeOperation='source-atop';x.fillStyle=`rgba(${r},${gg},${b},${a})`;x.fillRect(0,0,c.width,c.height);
 if(st===3||st===4){x.fillStyle='rgba(255,246,210,.18)';x.fillRect(0,0,c.width,c.height*.18)}                     // floodlight from above
 return TINT[k]=c}
function bronze(im){if(TINT.bronze)return TINT.bronze;if(!im.complete||!im.naturalWidth)return im;const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');
 x.drawImage(im,0,0);x.globalCompositeOperation='saturation';x.fillStyle='#808080';x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='multiply';x.fillStyle='#8a5a2e';x.fillRect(0,0,c.width,c.height);
 const hl=x.createLinearGradient(0,0,c.width*.7,c.height);hl.addColorStop(0,'rgba(255,225,170,.55)');hl.addColorStop(.45,'rgba(255,225,170,0)');hl.addColorStop(1,'rgba(30,18,8,.45)');x.globalCompositeOperation='source-atop';x.fillStyle=hl;x.fillRect(0,0,c.width,c.height);
 x.globalCompositeOperation='destination-in';x.drawImage(im,0,0);return TINT.bronze=c}
// the pitch between the stands and the bottom of the screen, in bands that get taller towards you (perspective)
function pitch(i,x0,x1){const a=Math.max(-3,x0),b=Math.min(W+3,x1);if(b<=a)return;const c=SKY[i];let y=GROUND,h=3,k=0;
 if(i===6){R(a,GROUND,b-a,H-GROUND,'#1c0c12');for(let yy=GROUND;yy<H;yy+=6)R(a,yy,b-a,3,'#22101a');R(a,FOOT-14,b-a,22,'#6e1220');R(a,FOOT-14,b-a,3,'#8a6a2a');R(a,FOOT+8,b-a,3,'#4a0c16');return}
 if(i===7){R(a,GROUND,b-a,H-GROUND,'#5a5056');let yy=GROUND,hh=6;while(yy<H){R(a,yy,b-a,3,'#4a4248');for(let xx=Math.floor((a+cam)/30)*30-cam+((yy/hh)%2)*15;xx<b;xx+=30)R(xx,yy,3,hh,'#4a4248');yy+=hh;hh=Math.min(24,hh+3)}return}
 while(y<H){R(a,y,b-a,h,k%2?c[3]:c[4]);y+=h;h=Math.min(18,h+2);k++}
 if(i!==7){R(a,GROUND+6,b-a,3,'rgba(240,240,225,.75)')}                                                        // touchline
 if(i===0)for(let m=0;m<14;m++){const mx=sx(STAGES[0][0])-cam+40+m*37,my=FOOT-6+(m%3)*14;if(mx>a&&mx<b)for(let d=0;d<10;d++)if((d+m)%2===0)R(mx+d*3,my+(d%3),3,3,'rgba(90,60,30,.55)')}   // mud
 if(false)for(let m=0;m<30;m++){const mx=sx(0)-cam+m*23+(m%4)*5,my=GROUND+12+(m*7)%60;if(mx>a&&mx<b)R(mx,my,3,3,m%3?'#e8e0b0':'#f0f0f0')}                                              // daisies
}
// the foreground: dark shapes close to the camera that slide past faster than the unicorn
function foreground(i,x0,x1){const par=1.35,o=cam*(par-1);g.save();g.beginPath();g.rect(x0,0,x1-x0,H);g.clip();const D='rgba(10,8,16,.92)';
 const base=sx(STAGES[i][0])-cam*par;
 for(let k=0;k<12;k++){const fx=base+k*150+((k*53)%40);if(fx<-120||fx>W+60)continue;
  if(i===7){for(let t=0;t<7;t++)R(fx+t*6,H-12-((t*5)%4)*6,3,24,D)}                                             // tall grass
  else if(i===0){R(fx,H-60,6,60,D);R(fx-30,H-48,60,3,D)}                                                               // fence post and rail
  else if(i===1||i===2){R(fx,H-36,72,6,D);R(fx+6,H-30,3,30,D);R(fx+60,H-30,3,30,D)}                                           // the dugout roof
  else if(i===3||i===4||i===5){if(k%2){R(fx,H-30,24,18,D);R(fx+24,H-27,15,9,D);R(fx+3,H-12,3,12,D);R(fx+18,H-12,3,12,D)}else{R(fx,H-24,18,24,D);R(fx+3,H-33,12,9,D);R(fx+15,H-27,12,6,D)}}   // TV camera, a photographer
  else if(i===6){R(fx,H-42,3,42,D);R(fx-3,H-45,9,3,D);R(fx+3,H-36,100,3,'rgba(60,8,16,.92)');R(fx+40,H-24,18,24,D);R(fx+43,H-33,12,9,D)}}                // rope posts and guests
 g.restore()}
// ordered-dither mask for the sky blend: full strength (50%) at the boundary, nothing BL px away, and nothing below
// the top of the stands (fading out over the 36 px above it); cells of 3 px like the rest of the art
const SKYCUT=126,BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];let _mk=null;
function ditherMask(BL){const hgt=OFFY+SKYCUT;if(_mk&&_mk.width===BL&&_mk.height===hgt)return _mk;const c=document.createElement('canvas');c.width=BL;c.height=hgt;const x=c.getContext('2d');x.fillStyle='#000';
 for(let cx=0;cx<BL;cx+=3){const t=cx/BL,e=t*t*(3-2*t),ax=.5*(1-e);for(let cy=0;cy<hgt;cy+=3){const wy=cy-OFFY,ay=wy<SKYCUT-36?1:Math.max(0,(SKYCUT-wy)/36);
  if(ax*ay>(BAYER[((cy/3)%4)*4+(cx/3)%4]+.5)/16)x.fillRect(cx,cy,3,3)}}return _mk=c}
function draw(){
 const sh=shake>.3?(Math.random()-.5)*shake:0;g.save();g.translate(Math.round(sh),Math.round(sh*.6)+OFFY);
 const zoom=legend?1+.06*Math.min(1,legend.t/2500):1;if(zoom!==1){g.translate(W/2,FOOT);g.scale(zoom,zoom);g.translate(-W/2,-FOOT)}
 const cp=(cam+W*.5)/PX_PER_PT,si=stageAt(cp);R(-10,-10,W+20,GROUND+10,SKY[si][0]);
 const BL=Math.round(Math.max(150,Math.min(480,W*.3))),OC=window._oc||(window._oc=Object.assign(document.createElement('canvas'),{width:W,height:H0})),oc=OC.getContext('2d');oc.setTransform(1,0,0,1,0,OFFY);
 const rng=i=>[sx(STAGES[i][0])-cam-(i?0:W*1.2),(STAGES[i+1]?sx(STAGES[i+1][0]):sx(640))-cam];
 const STOP=['#8a96a6','#d86a44','#6e9cc4','#1b1238','#05071e','#3a7ec8','#2a0810','#2e2a44'];
 const paint=(ctx,i,c0,c1)=>{const[g0,g1]=rng(i),keep=g;g=ctx;ctx.save();ctx.beginPath();ctx.rect(c0,-OFFY,c1-c0,H+OFFY);ctx.clip();ctx.fillStyle=STOP[i];ctx.fillRect(c0,-OFFY,c1-c0,OFFY+2);farScene(i,g0-BL,g1+BL);pitch(i,c0,c1);ctx.restore();g=keep};
 for(let i=0;i<STAGES.length;i++){const[g0,g1]=rng(i);if(g1<-BL||g0>W+BL)continue;paint(g,i,g0,g1)}
 for(let i=1;i<STAGES.length;i++){const b=rng(i)[0];if(b<-BL||b>W+BL)continue;
  // only the sky and skyline blend (pixel-dithered, half and half at the boundary); stands, boards and pitch cut cleanly at the stage post
  const bb=Math.round(b),DB=48,M=ditherMask(DB);   // a narrow dithered seam: wide blends between very different skies read as dotted patches
  for(const[k,c0,c1,flip]of[[i-1,bb,bb+DB,0],[i,bb-DB,bb,1]]){oc.clearRect(0,-OFFY,W,H0);paint(oc,k,c0,c1);
   oc.globalCompositeOperation='destination-in';if(flip){oc.save();oc.translate(c1,0);oc.scale(-1,1);oc.drawImage(M,0,-OFFY);oc.restore()}else oc.drawImage(M,c0,-OFFY);
   oc.globalCompositeOperation='source-over';g.drawImage(OC,0,-OFFY)}
  R(bb-3,SKYCUT-48,6,GROUND-SKYCUT+48,'#100c18');R(bb-3,SKYCUT-48,6,3,'#2a2236')}
 // rain on the Sunday-league morning
 {const s0=sx(STAGES[0][0])-cam-BL,s1=sx(STAGES[1][0])-cam;if(s1>0&&s0<W){const T=performance.now();for(let k=0;k<70;k++){const x=((hsh(k)*W*1.6+T*.06)%(W*1.6))-W*.3+s0*0,y=((hsh(k+90)*H+T*.35)%H);if(x>s0&&x<s1)R(x,y,3,9,'rgba(200,210,225,.35)')}}}
 // the bronze statue outside the ground, part of the legend scene
 {const stx=sx(500)+150-cam;if(stx>-120&&stx<W+120){R(stx-48,FOOT-54,96,54,'#4a3e38');R(stx-54,FOOT-60,108,9,'#5e524a');R(stx-24,FOOT-36,48,15,'#7a5a2a');
   const im=spr(0,null,'happy');g.save();g.translate(stx,FOOT-60);g.drawImage(bronze(im),-76,-126,152,126);g.restore()}}
 if(!ART){// where a stage begins: one slim post with a small plaque, nothing more (the scenery itself changes softly around it)
 for(let i=1;i<STAGES.length-1;i++){const x=sx(STAGES[i][0])-cam;if(x<-80||x>W+80)continue;R(x-2,FOOT-66,3,66,'#2a2a36');R(x-40,FOOT-84,80,18,'rgba(20,18,30,.85)');
  g.fillStyle='#d8cfb4';g.font='13px "Jersey 10",monospace';g.textAlign='center';g.fillText(zname(i).toUpperCase(),x,FOOT-71)}
 // markers every 25 points: small posts in the grass that light up when passed
 for(let m=1;m<=20;m++){const x=sx(m*25)-cam;if(x<-30||x>W+30)continue;const passed=m*25<=ctr+.01;R(x-2,FOOT-15,3,15,passed?'#d9b45a':'rgba(230,230,220,.45)');R(x-5,FOOT,9,3,'rgba(0,0,0,.25)');
  g.font='15px VT323,monospace';g.textAlign='center';g.fillStyle=passed?'#f2d27a':'rgba(240,236,220,.6)';g.fillText(String(m*25),x,FOOT+17)}
 
 }
 if(!ART){
 // the unicorn: shadow on the grass, the stage's light on its coat, a faint reflection on the gala floor
 const stg=stageAt(uni.x/PX_PER_PT),running=uni.anim==='run',f=running?Math.floor(uni.t/160)%2:uni.anim==='scream'?Math.floor(uni.t/90)%2:(uni.anim==='land'&&uni.t<200?1:0),mood=uni.anim==='scream'?'scream':uni.anim==='trip'?'hurt':uni.anim==='land'&&uni.t<700?'joy':'happy';
 const raw=spr(f,null,mood),im=lit(raw,stg,f+mood),ux=uni.x-cam,bob=running?Math.abs(Math.sin(uni.t/160*Math.PI))*-3:0;
 {const sw=34+bob*2;for(let d=-sw;d<=sw;d+=3){const hh=Math.round(Math.sqrt(Math.max(0,1-(d/sw)**2))*3)*3;if(hh)R(ux+d-6,FOOT-hh/2,3,hh,'rgba(0,0,0,.28)')}}
 if(stg===6&&im){g.save();g.globalAlpha=.16;g.translate(Math.round(ux),FOOT);g.scale(2-uni.sq,-uni.sq);g.drawImage(im,-54,-90,108,90);g.restore()}
 g.save();g.translate(Math.round(ux),FOOT+bob);
 if(uni.anim==='trip'){const k=Math.min(1,uni.t/250);g.rotate(-.35*k*(uni.t<900?1:Math.max(0,1-(uni.t-900)/200)))}
 if(uni.anim==='scream'){const k=uni.t,sc=k<250?1+.35*Math.ceil(k/250*3)/3:1.35;g.translate(k<1350?(Math.floor(k/90)%2?3:-3):0,0);g.scale(sc,sc)}   // the scream: bigger in three steps, then shaking
 g.scale(2-uni.sq,uni.sq);if(im)g.drawImage(im,-54,-90,108,90);g.restore();
 gain(ux);if(uni.anim==='scream')screamBubble(ux);
 if(uni.anim==='trip'&&uni.t<1000)for(let k=0;k<3;k++){const a=uni.t/150+k*2.1;R(ux+Math.cos(a)*22-2,FOOT-96+Math.sin(a)*6,6,6,'#d9b45a')}
 }
 for(const q of parts){g.globalAlpha=Math.max(0,1-q.t/q.life);R(q.x-cam,q.y,q.s,q.s,q.c)}g.globalAlpha=1;
 for(let i=0;i<STAGES.length;i++){const g0=sx(STAGES[i][0])-cam,g1=(STAGES[i+1]?sx(STAGES[i+1][0]):sx(640))-cam;if(g1<0||g0>W)continue;foreground(i,g0,g1)}
 // night stages: darker corners
 const stgV=stageAt((cam+W/2)/PX_PER_PT);if(stgV===3||stgV===4||stgV===6){const v=g.createRadialGradient(W/2,H*.55,H*.35,W/2,H*.55,H*.85);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=v;g.fillRect(0,0,W,H)}
 g.restore();
 if(ART)return;
 if(!EMBED){
 // HUD: career counter and where you are
 R(0,0,W,42,'rgba(11,8,18,.72)');g.fillStyle='#f6efd9';g.font='16px VT323,monospace';g.textAlign='left';g.fillText('CAREER',12,17);
 g.font='26px "Jersey 10",monospace';g.fillStyle='#ffd23f';g.fillText(Math.round(ctrShown)+' pts',12,37);
 g.textAlign='right';g.fillStyle='#f6efd9';g.font='16px VT323,monospace';g.fillText('NOW',W-12,17);g.font='22px "Jersey 10",monospace';g.fillText(STAGES[stageAt(ctrShown)][1],W-12,37);
 // progress strip with the stages
 R(12,48,W-24,6,'rgba(255,255,255,.18)');R(12,48,(W-24)*ctrShown/500,6,'#ffd23f');for(const s of STAGES.slice(1))R(12+(W-24)*s[0]/500-1,46,3,10,'#0b0812');
 }
 // banner when a new stage begins
 // the banner sits just under the question panel (measured every frame: the panel slides in), in the sky over the stadium;
 // no room there (a tall panel on desktop): no banner, the panel already says it
 let by=Math.max(OFFY+70,Math.round(HDR)+10);if(banner){try{const c=document.querySelector('#screen .card'),r=cv.getBoundingClientRect();if(c&&!c.classList.contains('scn-wait'))by=Math.max(by,(c.getBoundingClientRect().bottom-r.top)/ZM()/SCL+8)}catch{}}   // while the panel waits (hidden) the band can use its space
 if(banner&&STAGES[banner.i][2]&&by<OFFY+GROUND-110){promo(banner.t,by);}
 if(legend)drawLegend();
 if(HDR>4){const sg=g.createLinearGradient(0,0,0,HDR*1.3);sg.addColorStop(0,'rgba(11,8,18,.62)');sg.addColorStop(1,'rgba(11,8,18,0)');g.fillStyle=sg;g.fillRect(0,0,W,HDR*1.3)}
 if(flash>.02){g.fillStyle=`rgba(255,255,255,${flash*.5})`;g.fillRect(0,0,W,H0)}
}
// a new level: a band opens from the middle, PROMOTED in small gold letters, then the level's name rises in
function promo(t,y){const out=t>2250?Math.max(0,1-(t-2250)/300):1;if(!out)return;const o=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
 const hw=Math.round(W/2*o(t/280)),h=60;g.save();g.globalAlpha=out;
 R(W/2-hw,y,hw*2,h,'rgba(11,8,18,.8)');R(W/2-hw,y,hw*2,2,'#c9a23a');R(W/2-hw,y+h-2,hw*2,2,'#c9a23a');
 const a=o((t-140)/260);if(a>0){g.globalAlpha=out*a;g.textAlign='center';g.textBaseline='alphabetic';
  const lab=(typeof L==='function'?L('PROMOTED','ASCENSO','PROMOVIDO'):'PROMOTED').split('').join(' ');g.font='15px VT323,monospace';g.fillStyle='#f2c230';g.fillText(lab,W/2,y+18);
  const tw=g.measureText(lab).width;R(W/2-tw/2-14,y+12,3,3,'#c9a23a');R(W/2+tw/2+11,y+12,3,3,'#c9a23a');
  const ny=y+47+Math.round(6*(1-o((t-200)/320)));g.font='30px "Jersey 10",monospace';g.fillStyle='#0b0812';g.fillText(zname(banner.i).toUpperCase(),W/2+2,ny+2);g.fillStyle='#f6efd9';g.fillText(zname(banner.i).toUpperCase(),W/2,ny)}
 g.restore()}
// the AAAAAH! bubble beside its open mouth (pops in, holds, then goes)
function screamBubble(ux){const t=uni.t;if(t<150||t>2250)return;const txt=(typeof L==='function'?L('AAAAAH!','¡AAAAAH!','AAAAAH!'):'AAAAAH!');
 g.save();g.font='30px "Jersey 10",monospace';const tw=Math.ceil(g.measureText(txt).width),bw=tw+24,bh=36;let x=Math.round(ux+66),y=FOOT-150;if(x+bw>W-6)x=Math.max(6,W-6-bw);
 const k=Math.min(1,(t-150)/150),s=t>2100?Math.max(0,1-(t-2100)/150):Math.ceil(k*3)/3;g.translate(x,y+bh);g.scale(s,s);g.translate(0,-bh);
 R(0,0,bw,bh,'#000');R(3,3,bw-6,bh-6,'#fff27a');R(6,bh,9,9,'#000');R(9,bh-3,3,9,'#fff27a');R(5,bh+6,3,3,'#000');
 g.fillStyle='#1d1a2b';g.textAlign='left';g.textBaseline='alphabetic';g.fillText(txt,12,bh-9);g.restore()}
// the points of this answer, climbing over the unicorn's head while it runs, with the tier it has reached so far
let gainShow=null;const TIERX=[[100,'Screamer','#f2c230'],[85,'Bicycle kick','#ff8fc8'],[60,'Volley','#b48cff'],[30,'Header','#7dd8a8'],[10,'Tap-in','#cfd8e6']];
function gain(ux){const a=run&&run.t>=0?{v:ctr-run.from,t:0}:gainShow;if(run&&run.t>=0)gainShow={v:run.to-run.from,t:0,end:true};if(!a)return;
 const v=Math.round(a.v),age=a.end?a.t:0,al=a.end?Math.max(0,1-Math.max(0,age-1200)/500):1;if(al<=0){gainShow=null;return}
 const tr=TIERX.find(x=>v>=x[0]),name=tr?(()=>{try{return tl(tr[1])}catch{return tr[1]}})():'';
 g.globalAlpha=al;g.textAlign='center';const y=FOOT-112;g.font='30px "Jersey 10",monospace';g.fillStyle='#0b0812';g.fillText('+'+v,ux+2,y+2);g.fillStyle='#ffd23f';g.fillText('+'+v,ux,y);
 if(name){g.font='16px "Jersey 10",monospace';const tw=g.measureText(name.toUpperCase()).width+12;g.fillStyle='rgba(11,8,18,.75)';g.fillRect(ux-tw/2,y+6,tw,18);g.fillStyle=tr[2];g.fillText(name.toUpperCase(),ux,y+20)}
 g.globalAlpha=1}
function drawLegend(){const t=legend.t,a=Math.min(1,Math.max(0,(t-1600)/1200));if(!a)return;
 g.fillStyle=`rgba(12,8,6,${.55*a})`;g.fillRect(0,H0-58,W,58);g.globalAlpha=a;g.textAlign='center';
 g.fillStyle='#d9b45a';g.font='30px "Jersey 10",monospace';const word=L('L E G E N D','L E Y E N D A','L E N D A');g.fillText(word,W/2,H0-28);
 g.fillStyle='#cfc6b0';g.font='17px VT323,monospace';g.fillText(L('500 / 500 · a perfect career','500 / 500 · una carrera perfecta','500 / 500 · uma carreira perfeita'),W/2,H0-9);g.globalAlpha=1}
// ── hand-placed pixel art: the top-flight stadium. One unit = 3 screen px, a 16-colour palette, nothing random-looking:
//    a cantilever roof with its truss, lit boxes, a crowd drawn as heads and shoulders (aisles, empty seats, scarves),
//    LED boards that scroll, floodlight towers with a dithered glow. The crowd near the unicorn stands up as it passes. ──
const TP={sky:['#1b1238','#26194a','#3a2460','#5c3070','#8a4a74'],dark:'#120e1c',stand:'#231d36',roof:'#3a3354',roofHi:'#6e6890',truss:'#4c4568',
 red:'#c8473b',redD:'#8f2f2a',white:'#e8e0d0',yel:'#f2c230',skin:'#e0b48a',skin2:'#a8754f',hair:'#3a2418',seat:'#2a3a6a',box:'#ffd98a',led:'#0b0812',cyan:'#4fd7ff',lamp:'#fff6c0'};
function U(ox,x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(ox+x*3),y*3,w*3,h*3)}   // draw in units of 3 px
const hsh=n=>{n=(n^61)^(n>>>16);n=n+(n<<3);n=n^(n>>>4);n=Math.imul(n,0x27d4eb2d);n=n^(n>>>15);return(n>>>0)/4294967296};
function stadium(x0,x1){const w=Math.ceil((x1-x0)/3)+2,T=performance.now();
 // sky in bands with a dithered seam between them (no smooth gradient)
 const bands=[[0,26],[26,40],[40,50],[50,58],[58,100]];bands.forEach(([a,b],k)=>{U(x0,0,a,w,b-a,TP.sky[k]);if(k)for(let x=0;x<w;x++)if(x%2===0)U(x0,x,a,1,1,TP.sky[k-1])});
 for(let k=0;k<14;k++){const x=Math.floor(hsh(k+3)*w),y=2+Math.floor(hsh(k+40)*30);U(x0,x,y,1,1,k%4?'#8a7ab0':'#f6efd9')}
 skyline(x0,w,46,'#1e1636','#c9a860',41);hazeBand(x0,w,40,6,'rgba(120,90,150,.25)');
 // floodlight towers every 70 units, standing above the roof: lattice mast, a bank of lamps, a dithered glow
 for(let fx=24;fx<w-6;fx+=70){for(let y=26;y<44;y++){U(x0,fx,y,1,1,TP.truss);U(x0,fx+2,y,1,1,TP.truss);if(y%3===0)U(x0,fx+1,y,1,1,TP.truss)}
  U(x0,fx-3,20,9,6,TP.truss);for(let r=0;r<2;r++)for(let c=0;c<4;c++)U(x0,fx-2+c*2,21+r*2,1,1,TP.lamp);
  for(let rr=6;rr<15;rr+=3)for(let a=0;a<36;a++){const ang=a/36*Math.PI*2,gx=Math.round(fx+1+Math.cos(ang)*rr),gy=Math.round(23+Math.sin(ang)*rr*.6);if((gx+gy)%2===0&&gy<44&&gy>19)U(x0,gx,gy,1,1,'rgba(255,246,192,'+(0.3-rr*0.016)+')')}}
 for(let fx=24;fx<w-6;fx+=70)beams(x0,fx+1,21,34,'rgba(255,246,200,.16)',T);
 // the stand: back wall with lit boxes, roof on top
 const L=2,Rr=w-2;U(x0,L,52,Rr-L,10,TP.dark);for(let x=L+3;x<Rr-3;x+=6)U(x0,x,56,3,2,hsh(x)>.25?TP.box:'#5a4a30');
 U(x0,L-4,44,Rr-L+8,3,TP.roof);U(x0,L-4,44,Rr-L+8,1,TP.roofHi);U(x0,L-2,47,Rr-L+4,3,TP.dark);
 for(let x=L-2;x<Rr+2;x++)U(x0,x,47+((x>>1)%2?1:0),1,1,TP.truss);
 for(let x=L+20;x<Rr;x+=40)U(x0,x,47,1,15,TP.truss);
 // the crowd: clear little people (head over shirt, a gap between them), mostly home red, an away pocket in white,
 // aisles every 32 units, the odd empty seat; the ones near the unicorn jump up with an arm in the air
 for(let row=0;row<5;row++){const y=62+row*5;U(x0,L,y,Rr-L,5,TP.stand);U(x0,L,y+4,Rr-L,1,TP.dark);
  for(let x=L+1+(row%2)*2;x<Rr-3;x+=4){const xi=x-L;if(xi%32<3)continue;const h=hsh(x*31+row*977);
   if(h<.06){U(x0,x,y+2,3,2,TP.seat);continue}
   const away=Math.floor(xi/32)%5===3,shirt=away?(h<.8?TP.white:TP.redD):(h<.86?TP.red:h<.95?TP.white:TP.yel),skin=hsh(x*7+row)<.72?TP.skin:TP.skin2;
   const d=Math.abs((uni.x-cam-x0)/3-x),up=d<12?1:0,yy=y-up;
   U(x0,x,yy+2,3,2,shirt);U(x0,x+0.5,yy,2,2,skin);if(hsh(x+row*5)<.55)U(x0,x+0.5,yy,2,1,TP.hair);
   if(up&&h>.45)U(x0,x+3,yy-1,1,2,skin)}}
 for(let a=L+1;a<Rr;a+=32)U(x0,a,62,2,25,TP.roof);twinkles(x0,L,Rr,62,5,T,.02,'#ffffff');                                                    // the aisles
 // front wall and the LED boards: "UNICORNER" in a 3x5 pixel font, scrolling
 U(x0,L-4,87,Rr-L+8,3,TP.roof);U(x0,0,90,w,8,TP.led);
 const F={U:'101101101101111',N:'111101101101101',I:'111010010010111',C:'111100100100111',O:'111101101101111',R:'110101110101101',E:'111100110100111',' ':'000000000000000','·':'000000010000000'};
 const msg='UNICORNER · ',cw=4,len=msg.length*cw,off=Math.floor(performance.now()/90)%len;
 for(let x=0;x<w;x++){const p=(x+off)%len,ch=msg[Math.floor(p/cw)],cx=p%cw;if(cx>2)continue;const bits=F[ch]||F[' '];
  for(let r=0;r<5;r++)if(bits[r*3+cx]==='1')U(x0,x,91+r,1,1,(Math.floor((x+off)/len)%2)?TP.yel:TP.cyan)}
 U(x0,0,98,w,2,TP.dark);hazeBand(x0,w,94,6,'rgba(200,190,230,.08)')}
// ── the other seven stages, same rules: units of 3 px, flat colours from a small palette, every shape placed on purpose ──
const PF={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',
 J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',Q:'010101101110011',R:'110101110101101',
 S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',' ':'000000000000000',
 "'":'010010000000000','·':'000000010000000','!':'010010010000010','0':'111101101101111','1':'010110010010111','2':'110001010100111','5':'111100110001110'};
function txt(ox,x,y,s,c){for(let i=0;i<s.length;i++){const b=PF[s[i]]||PF[' '];for(let r=0;r<5;r++)for(let k=0;k<3;k++)if(b[r*3+k]==='1')U(ox,x+i*4+k,y+r,1,1,c)}}
function spr8(ox,x,y,map,pal){map.forEach((row,r)=>{for(let k=0;k<row.length;k++){const c=pal[row[k]];if(c)U(ox,x+k,y+r,1,1,c)}})}
function skyBands(ox,w,cols,edges){for(let k=0;k<cols.length;k++){const a=edges[k],b=edges[k+1];U(ox,0,a,w,b-a,cols[k]);if(k)for(let x=0;x<w;x++)if(x%2===0)U(ox,x,a,1,1,cols[k-1])}}
// a crowd of little people (head over shirt); shirt(x,row,h) picks the colour; fans near the unicorn stand with an arm up
function crowd(ox,L,Rr,y0,rows,shirt,{aisle=32,step=4,bg=TP.stand,empty=.06}={}){for(let row=0;row<rows;row++){const y=y0+row*5;U(ox,L,y,Rr-L,5,bg);U(ox,L,y+4,Rr-L,1,TP.dark);
 for(let x=L+1+(row%2)*2;x<Rr-3;x+=step){const xi=x-L;if(aisle&&xi%aisle<3)continue;const h=hsh(x*31+row*977+y0);if(h<empty){U(ox,x,y+2,3,2,TP.seat);continue}
  const sc=shirt(xi,row,h),sk=hsh(x*7+row)<.72?TP.skin:TP.skin2,up=Math.abs((uni.x-cam-ox)/3-x)<12?1:0,yy=y-up;U(ox,x,yy+2,3,2,sc);U(ox,x+.5,yy,2,2,sk);if(hsh(x+row*5)<.55)U(ox,x+.5,yy,2,1,TP.hair);if(up&&h>.45)U(ox,x+3,yy-1,1,2,sk)}}
 if(aisle)for(let a=L+1;a<Rr;a+=aisle)U(ox,a,y0,2,rows*5,TP.roof)}
const TREE=['...gggg...','..gGGGgg..','.gGGGGGgg.','gGGGGGGGgg','gGGGGGGgGg','.gGGGgGgg.','..ggggggg.','....tt....','....tt....','....tt....','...tttt...'];
const CLOUD=['..wwww....','.wwwwwww..','wwwwwwwwww','.ssssssss.'];
const PERSON=['.k.','sss','sss','.p.','p.p'];
// 0 · local park, a sunny morning: hills, trees, a bench, a lamp post, jumpers for goalposts, a dog walker
function stPark(ox,w){const T=performance.now();skyBands(ox,w,['#6fb8ea','#8ccaf0','#a9daf4','#c9e8f8'],[0,40,58,72,100]);sunDisc(ox,Math.round(w*.8),36,5,'#fff6d8','rgba(255,246,216,.45)');skyline(ox,w,80,'#a6c4d8',null,7);hazeBand(ox,w,74,6,'rgba(220,236,246,.5)');birds(ox,w,T,'#3a4a5a');
 for(let k=0;k<5;k++)spr8(ox,10+k*47+Math.floor(hsh(k)*10),24+Math.floor(hsh(k+9)*14),CLOUD,{w:'#ffffff',s:'#dbe9f2'});
 for(let x=0;x<w;x++){const hy=78+Math.round(Math.sin(x/17)*4+Math.sin(x/7)*1.5);U(ox,x,hy,1,100-hy,'#7fb069');if(x%2)U(ox,x,hy,1,1,'#a9daf4')}
 for(let x=0;x<w;x++){const hy=86+Math.round(Math.sin(x/11+2)*3);U(ox,x,hy,1,100-hy,'#5d9a4e')}
 for(let k=6;k<w-10;k+=26)spr8(ox,k+Math.floor(hsh(k)*6),82-Math.floor(hsh(k+3)*3),TREE,{g:'#3f7f3a',G:'#56a048',t:'#6a4a2a'});
 spr8(ox,w*.55|0,92,['bbbbbbbb','b......b','l......l'],{b:'#8a5a32',l:'#4a3020'});                                   // bench
 U(ox,w*.8|0,74,1,26,'#2a2a3a');U(ox,(w*.8|0)-1,72,3,2,'#2a2a3a');U(ox,w*.8|0,73,1,1,'#fff6c0');                     // lamp post
 spr8(ox,8,95,['rr.rr','rrrrr','.rrr.'],{r:'#c8473b'});spr8(ox,26,95,['bb.bb','bbbbb','.bbb.'],{b:'#3a6ad1'});        // jumpers for goalposts
 spr8(ox,w*.33|0,95,PERSON,{k:TP.hair,s:'#e88a3a',p:'#2a2440'});spr8(ox,(w*.33|0)+4,98,['d.dd','dddd'],{d:'#8a6a4a'})}   // a dog walker and the dog
// 1 · Sunday league, grey morning: terraced houses, a chain-link fence, a dozen people, a burger van
const HOUSE=['....cc..........','rrrrrrrrrrrrrrrr','RRRRRRRRRRRRRRRR','bbbbbbbbbbbbbbbb','bwwbbbbbbbbwwbbb','bwwbbbbbbbbwwbbb','bbbbbbbbbbbbbbbb','bwwbbbddbbbwwbbb','bwwbbbddbbbwwbbb','bbbbbbddbbbbbbbb'];
function stSunday(ox,w){const T=performance.now();skyBands(ox,w,['#8a96a6','#9aa5b3','#aeb7c2','#c2c9d1'],[0,40,60,76,100]);skyline(ox,w,72,'#8c95a2',null,21);for(let x=30;x<w;x+=90){U(ox,x,42,4,30,'#7a828e');smoke(ox,x+1,42,T+x*40,'rgba(200,205,212,.7)')}hazeBand(ox,w,66,6,'rgba(190,196,204,.45)');
 for(let k=0;k<w;k+=16){const hue=['#9a5a44','#a8684c','#8a4e3c','#b07454'][(k/16|0)%4];spr8(ox,k,70,HOUSE,{c:'#6a4a3a',r:'#4a3a44',R:'#5a4a54',b:hue,w:hsh(k)>.3?'#e8d9a0':'#5a6a7a',d:'#3a2a30'})}
 for(let k=0;k<w;k+=16)smoke(ox,k+5,70,T+k*70,'rgba(210,214,220,.65)');smoke(ox,Math.max(4,w-40)+12,80,T,'rgba(240,240,240,.6)');
 for(let x=0;x<w;x++){U(ox,x,86,1,1,'#7a8088');for(let y=87;y<98;y++)if((x+y)%3===0)U(ox,x,y,1,1,'rgba(120,128,136,.55)')}   // chain-link fence
 for(let k=0;k<w;k+=40)U(ox,k,84,1,14,'#5a6068');
 for(let k=0;k<12;k++){const x=14+k*9+Math.floor(hsh(k)*4);if(x>w-30)break;spr8(ox,x,93,PERSON,{k:hsh(k+2)<.5?TP.hair:'#c9a06a',s:['#2a5a3a','#c8473b','#3a3a5a','#8a8a8a'][k%4],p:'#2a2440'})}
 const vx=Math.max(4,w-40);U(ox,vx,82,26,14,'#f6efd9');U(ox,vx,82,26,2,'#c8473b');U(ox,vx+3,86,14,5,'#3a2a30');U(ox,vx+3,86,14,1,'#ffd23f');U(ox,vx-1,74,31,8,'#2a2440');txt(ox,vx+1,75,'BURGERS',TP.yel);U(ox,vx+5,82,1,0,'#000');
 U(ox,vx+3,96,4,3,'#1a1a1a');U(ox,vx+19,96,4,3,'#1a1a1a')}
// 2 · non-league ground at sunset: a covered terrace with a corrugated roof, a clubhouse, two floodlight poles, local adverts
function stNonLeague(ox,w){const T=performance.now();skyBands(ox,w,['#d86a44','#e88a52','#f0a864','#f6c486'],[0,36,54,70,100]);sunDisc(ox,Math.round(w*.55),56,10,'#ffe2a0','rgba(255,226,160,.4)');skyline(ox,w,62,'#6a3a3c',null,33);birds(ox,w,T,'#4a2a2a');
 U(ox,0,62,w,2,'#5a3a2a');for(let x=0;x<w;x++)if(x%3===0)U(ox,x,61,1,1,'#7a5a40');                                   // the corrugated roof edge
 for(let x=10;x<w;x+=30)U(ox,x,63,1,12,'#3a2a2a');
 crowd(ox,2,w-2,64,3,(xi,row,h)=>h<.6?'#1a5ad1':h<.85?'#f6efd9':'#f2c230',{aisle:0,step:5,bg:'#4a3a3a',empty:.22});
 U(ox,0,79,w,6,'#6a5a5a');const ads=[['PIES','#c8473b'],['CAR WASH','#1a5ad1'],['BUILDERS','#2a7a3a'],['FISH','#a8754f']];
 for(let k=0,x=2;x<w-10;k++){const[a,c]=ads[k%ads.length],len=a.length*4+3;U(ox,x,85,len,8,c);txt(ox,x+2,86,a,'#f6efd9');x+=len+3}
 for(const fx of[8,w-14])beams(ox,fx,37,40,'rgba(255,240,200,.22)',T,.4);
 for(const fx of[8,w-14]){U(ox,fx,40,1,45,'#2a2440');U(ox,fx-3,36,7,4,'#2a2440');for(let c=0;c<3;c++)U(ox,fx-2+c*2,37,1,2,TP.lamp)}
 U(ox,w*.42|0,70,0,0,'#000')}
// 4 · Champions League night: two tiers, a starball made of cards in the crowd, the big screen
function stUCL(ox,w){const T=performance.now();skyBands(ox,w,['#05071e','#0a0f30','#121a48','#1a2a6a'],[0,30,46,60,100]);skyline(ox,w,40,'#0a0e28','#8aa0e0',57);for(let fx=10;fx<w;fx+=46)beams(ox,fx,40,40,'rgba(220,230,255,.14)',T,.6);
 for(let k=0;k<24;k++)U(ox,Math.floor(hsh(k+50)*w),2+Math.floor(hsh(k+80)*44),1,1,k%3?'#7a86c0':'#ffffff');
 U(ox,-2,40,w+4,3,TP.roof);U(ox,-2,40,w+4,1,TP.roofHi);U(ox,0,43,w,2,TP.dark);
 const cx=w/2,cy=56;
 crowd(ox,2,w-2,45,3,(xi,row,h)=>{const dx=(xi+2-cx)/1.6,dy=(row*5-8)/1,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx),star=r<14+5*Math.cos(5*a);return star?'#f6efd9':'#1a2a6a'},{aisle:0,step:4,bg:'#0e1430',empty:0});
 {const bw=56,bx=Math.round(cx-bw/2);U(ox,bx-1,43,bw+2,19,'#f6efd9');U(ox,bx,44,bw,17,'#0e1a5a');
  const ST=['..w..','wwwww','.www.','w.w.w'];for(let k=0;k<8;k++){const a=k/8*Math.PI*2-Math.PI/2;spr8(ox,Math.round(cx-2+Math.cos(a)*14),Math.round(51+Math.sin(a)*6),ST,{w:'#f6efd9'})}
  spr8(ox,Math.round(cx-3),49,['.www.','wbwbw','wwbww','wbwbw','.www.'],{w:'#f6efd9',b:'#0e1a5a'})}
 U(ox,0,60,w,2,'#2a2a5a');
 crowd(ox,2,w-2,62,5,(xi,row,h)=>h<.7?'#1a2a6a':h<.9?'#f6efd9':'#4fd7ff',{aisle:36,step:4,bg:TP.stand});
 twinkles(ox,2,w-2,45,8,T,.05,'#ffffff');
 U(ox,0,87,w,3,TP.roof);U(ox,0,90,w,8,'#0b0812');for(let x=0;x<w;x+=10){for(let k=0;k<5;k++){const a=k/5*Math.PI*2-Math.PI/2;U(ox,x+4+Math.round(Math.cos(a)*2.5),93+Math.round(Math.sin(a)*2.5),1,1,'#f6efd9')}}
 U(ox,0,98,w,2,TP.dark)}
// 5 · World Cup, a summer evening: flags of many nations on the roof, a crowd in blocks of national colours, bunting
const FLAGS=[['#c8473b','#f6efd9','#c8473b'],['#1a8a3a','#f6efd9','#c8473b'],['#f2c230','#1a5ad1','#f2c230'],['#1a5ad1','#f6efd9','#c8473b'],['#000000','#c8473b','#f2c230'],['#6ab4e8','#f6efd9','#6ab4e8'],['#1a8a3a','#f2c230','#1a5ad1']];
function stWC(ox,w){const T=performance.now();skyBands(ox,w,['#3a7ec8','#5e98d4','#8ab4dc','#c8cfc0'],[0,30,44,56,100]);sunDisc(ox,Math.round(w*.3),34,6,'#fff0c8','rgba(255,240,200,.35)');skyline(ox,w,48,'#7a8ca0',null,77);
 for(let k=0;k<4;k++)spr8(ox,12+k*60,26+Math.floor(hsh(k+5)*8),CLOUD,{w:'#ffffff',s:'#d8ecf8'});
 U(ox,-2,48,w+4,3,'#d9d2c0');U(ox,-2,51,w+4,2,'#a8a090');
 for(let k=0,x=6;x<w-8;k++,x+=18){U(ox,x,36,1,12,'#5a5a5a');const f=FLAGS[k%FLAGS.length],wv=Math.floor(performance.now()/300+k)%2;for(let r=0;r<6;r++)U(ox,x+1,36+r+(r>2?wv:0)*0,7,1,f[Math.floor(r/2)])}
 crowd(ox,2,w-2,53,6,(xi,row,h)=>{const b=FLAGS[Math.floor(xi/36)%FLAGS.length];return h<.55?b[0]:h<.8?b[1]:b[2]},{aisle:36,step:4,bg:'#5a5450'});
 for(let x=0;x<w;x++){const y=84+Math.round(Math.abs(Math.sin(x/6))*2);U(ox,x,y,1,1,'#3a3a3a');if(x%6===3)U(ox,x,y+1,2,2,FLAGS[(x/6|0)%7][0])}
 twinkles(ox,2,w-2,53,6,T,.03,'#ffffff');tape(ox,w,T);
 U(ox,0,90,w,8,'#0b0812');txt(ox,4,91,'WORLD CUP · UNICORNER · WORLD CUP · UNICORNER · WORLD CUP',TP.yel);U(ox,0,98,w,2,TP.dark)}
// 6 · Ballon d'Or gala: velvet curtains in folds, spotlights, the golden ball on a stand, photographers with flashes, rope barriers
const BALL=['..yyyy..','.yYYyyy.','yYYyyyyy','yYyyyyoy','yyyyyyoy','yyyyyooy','.yyyooo.','..yyyy..','...bb...','..bbbb..','.bbbbbb.'];
function stGala(ox,w){U(ox,0,18,w,82,'#2a0810');
 for(let x=0;x<w;x++){const f=x%12;U(ox,x,18,1,74,f<4?'#5a0f1e':f<8?'#7a1426':f<10?'#3a0a14':'#4a0c18')}                 // curtain folds
 for(let x=0;x<w;x++)U(ox,x,18+(x%12<6?(x%12)/2:(12-x%12)/2),1,2,'#c89a3a');                                          // gold swag
 const T=performance.now();for(let k=0;k<3;k++){const bx=(w/4)*(k+1)+Math.sin(T/900+k*2)*12;for(let y=18;y<92;y++){const hw=(y-18)*.28;for(let x=Math.round(bx-hw);x<=bx+hw;x++)if((x+y)%2===0)U(ox,x,y,1,1,'rgba(255,236,170,.10)')}}
 for(let x=Math.round(w/6);x<w;x+=Math.round(w/3))chandelier(ox,x,32,T);dustMotes(ox,w/2,w*.8,T);
 const cx=(w/2|0)-4;U(ox,cx-3,80,14,12,'#1a1020');U(ox,cx-3,80,14,1,'#c89a3a');spr8(ox,cx,68,BALL,{y:'#ffd23f',Y:'#fff6c0',o:'#c8901a',b:'#c89a3a'});
 for(let k=0;k*16<w;k++){const x=k*16+4;U(ox,x,86,1,6,'#c89a3a');U(ox,x-1,85,3,1,'#c89a3a');if(k*16+20<w)for(let i=0;i<16;i++)U(ox,x+i,87+Math.round(Math.sin(i/16*Math.PI)*2),1,1,'#a1102a')}
 for(let k=0;k<7;k++){const x=6+k*(w/7|0);spr8(ox,x,92,['.kk.','ssss','scss','ssss','.pp.'],{k:'#1a1a1a',s:'#2a2a3a',c:'#8a8a9a',p:'#1a1a1a'});
  if(Math.floor(T/250+k*3)%9===0){U(ox,x-2,90,8,6,'rgba(255,255,255,.85)')}}}
// 7 · legend: sunrise over the city, the stadium where it all happened far away
// 7 · legend: dawn outside the stadium where it all happened; the bronze statue stands on the plaza in front
function stLegend(ox,w){const T=performance.now();skyBands(ox,w,['#2e2a44','#4e3e5a','#7e5462','#b07466','#d0957a'],[0,26,40,52,62,100]);sunDisc(ox,Math.round(w*.62),46,9,'#ffd8a0','rgba(255,216,160,.35)');for(let k=0;k<9;k++){const an=Math.PI+k/8*Math.PI;for(let d=14;d<44;d++)if(d%2===0)U(ox,Math.round(w*.62+Math.cos(an)*d*1.3),Math.round(46+Math.sin(an)*d*.8),1,1,'rgba(255,220,170,.18)')}birds(ox,w,T,'#2a2236');
 for(let k=0;k<6;k++)U(ox,Math.floor(hsh(k+300)*w),4+Math.floor(hsh(k+320)*20),1,1,'#8a82a0');
 const top=46;U(ox,0,top,w,54,'#4a4250');for(let x=0;x<w;x+=8)U(ox,x,top,2,54,'#40384a');U(ox,0,top,w,2,'#5e5466');U(ox,0,top+12,w,1,'#3a3242');
 for(let x=6;x<w-14;x+=22){U(ox,x,top+26,12,28,'#1c1822');for(let y=top+27;y<top+54;y+=3)U(ox,x+1,y,10,1,'#2a2430');U(ox,x-1,top+24,14,2,'#5e5466')}   // turnstile gates
 const name='UNICORNER PARK',nx=Math.max(2,Math.round(w/2-name.length*2));U(ox,nx-3,top+3,name.length*4+5,8,'#2a2432');txt(ox,nx,top+4,name,'#c9b48a');
 for(let x=14;x<w;x+=44){U(ox,x,top-20,1,20,'#2a2432');U(ox,x-1,top-22,3,2,'#2a2432');U(ox,x,top-21,1,1,'#f0d8a0')}                                  // lamps along the wall
 U(ox,w-20,14,1,32,'#2a2432');U(ox,w-19,14,10,6,'#6a4a52');hazeBand(ox,w,90,10,'rgba(230,200,190,.18)')}
// ── v2 atmosphere: what makes a backdrop feel big. Everything here is still placed pixel by pixel from the palette ──
function skyline(ox,w,yb,col,win,seed){let x=0,k=seed;while(x<w){const bw=6+Math.floor(hsh(k)*9),bh=6+Math.floor(hsh(k+7)*18);U(ox,x,yb-bh,bw,bh,col);
  if(hsh(k+3)<.25){U(ox,x+Math.floor(bw/2),yb-bh-4,1,4,col)}                                                             // an aerial
  if(win)for(let wy=yb-bh+2;wy<yb-1;wy+=3)for(let wx=x+1;wx<x+bw-1;wx+=2)if(hsh(wx*13+wy*7+seed)<.33)U(ox,wx,wy,1,1,win);
  x+=bw+(hsh(k+11)<.3?1:0);k++}}
function sunDisc(ox,cx,cy,r,col,glow){for(let rr=r+12;rr>r;rr-=2)for(let a=0;a<80;a++){const an=a/80*Math.PI*2,x=Math.round(cx+Math.cos(an)*rr),y=Math.round(cy+Math.sin(an)*rr*.9);if((x+y+rr)%2===0)U(ox,x,y,1,1,glow)}
 for(let y=-r;y<=r;y++){const hw=Math.round(Math.sqrt(r*r-y*y));U(ox,cx-hw,cy+y,hw*2+1,1,col)}}
function beams(ox,x,y,len,col,T,spread=0.55){for(const side of[-1,1]){const sw=Math.sin(T/1800+x)*0.06;for(let d=2;d<len;d++){const cx=x+side*(d*(spread*.5)+d*sw),hw=Math.max(1,d*.18);for(let k=-hw;k<=hw;k++){const px=Math.round(cx+k),py=Math.round(y-d*.55);if((px+py)%2===0&&py>0)U(ox,px,py,1,1,col)}}}}
function birds(ox,w,T,col){for(let k=0;k<5;k++){const x=((T/90+hsh(k)*w*1.5)%(w+40))-20,y=26+Math.floor(hsh(k+5)*16)+Math.round(Math.sin(T/400+k)*1),f=Math.floor(T/220+k)%2;
  U(ox,x,y,1,1,col);U(ox,x-1,y-f,1,1,col);U(ox,x+1,y-f,1,1,col);U(ox,x-2,y-1+f,1,1,col);U(ox,x+2,y-1+f,1,1,col)}}
function twinkles(ox,L,Rr,y0,rows,T,rate,col){const n=Math.floor((Rr-L)*rows*rate);for(let k=0;k<n;k++){const ph=Math.floor(T/140)+k*7;if(hsh(ph*31+k)>.22)continue;
  U(ox,L+Math.floor(hsh(k*17+3)*(Rr-L)),y0+Math.floor(hsh(k*29+5)*rows*5),1,1,col)}}
function hazeBand(ox,w,y,h,col){for(let yy=y;yy<y+h;yy++)for(let x=(yy%2);x<w;x+=2)U(ox,x,yy,1,1,col)}
function smoke(ox,x,y,T,col){for(let k=0;k<6;k++){const t=((T/1400+k/6)%1),px=x+Math.round(Math.sin(t*6+k)*1.5+t*4),py=y-Math.round(t*16),r=1+Math.floor(t*2.5);if(t<.92)U(ox,px,py,r,r,col)}}
function tape(ox,w,T){for(let k=0;k<46;k++){const x=Math.floor(hsh(k)*w)+Math.round(Math.sin(T/600+k)*2),y=Math.floor((hsh(k+50)*100+T/(70+hsh(k+9)*60))%100);U(ox,x,y,1,(Math.floor(T/200+k)%2)+1,k%3?'#d8cfb4':'#c9a85a')}}
function chandelier(ox,x,y,T){U(ox,x,18,1,y-18,'#8a6a2a');U(ox,x-6,y,13,1,'#c89a3a');U(ox,x-4,y+1,9,1,'#c89a3a');U(ox,x-2,y+2,5,1,'#c89a3a');
 for(let k=-6;k<=6;k+=2){U(ox,x+k,y-1,1,1,'#fff2c0');if(hsh(Math.floor(T/180)+k*9)<.25)U(ox,x+k,y-2,1,1,'#ffffff')}
 for(let rr=4;rr<12;rr+=2)for(let a=0;a<40;a++){const an=a/40*Math.PI*2,gx=Math.round(x+Math.cos(an)*rr),gy=Math.round(y+Math.sin(an)*rr*.6);if((gx+gy)%2===0)U(ox,gx,gy,1,1,'rgba(255,230,160,.12)')}}
function dustMotes(ox,cx,w,T){for(let k=0;k<26;k++){const x=Math.round(cx+(hsh(k)-.5)*w+Math.sin(T/1500+k)*3),y=Math.floor(20+((hsh(k+40)*70+T/(160+k*9))%72));U(ox,x,y,1,1,'rgba(255,225,150,.55)')}}
// second tier, a bright afternoon: an old single-tier stand with a gabled roof and a clock, a corner pylon, a town with a spire behind
function stSecond(ox,w){const T=performance.now();skyBands(ox,w,['#6e9cc4','#8cb2d2','#acc6dc','#d0dee8'],[0,34,52,66,100]);
 for(let k=0;k<4;k++)spr8(ox,8+k*52+Math.floor(hsh(k+70)*12),22+Math.floor(hsh(k+71)*10),CLOUD,{w:'#ffffff',s:'#d6e2ec'});
 skyline(ox,w,62,'#9aa8b6',null,91);for(let x=40;x<w;x+=120){U(ox,x,40,3,22,'#8a98a6');U(ox,x+1,32,1,8,'#8a98a6')}                      // the church spire
 birds(ox,w,T,'#3a4656');
 const L=4,Rr=w-4;U(ox,L,54,Rr-L,2,'#5a3a2e');for(let x=L;x<Rr;x++){const k=(x-L)%60,h=k<30?k/5:(60-k)/5;U(ox,x,49-Math.round(h),1,5+Math.round(h),'#7a4a36')}   // gabled roof
 for(let x=L+30;x<Rr;x+=60){U(ox,x-4,40,9,8,'#f0e8d8');U(ox,x-3,41,7,6,'#ffffff');U(ox,x,42,1,3,'#2a2a2a');U(ox,x,44,2,1,'#2a2a2a')}                      // a clock on every gable
 U(ox,L,56,Rr-L,6,'#2a2030');for(let x=L+6;x<Rr;x+=20)U(ox,x,56,1,32,'#4a3a40');
 crowd(ox,L,Rr,62,5,(xi,row,h)=>h<.62?'#d89a2a':h<.82?'#1a1a1a':'#e8e0d0',{aisle:40,step:4,bg:'#3a2e36'});
 twinkles(ox,L,Rr,62,5,T,.008,'#ffffff');
 U(ox,0,87,w,3,'#5a4a4a');const ads=[['TIMBER','#5a3a2a'],['ALE','#8a2a2a'],['MOTORS','#2a4a6a'],['BAKERY','#6a5a2a']];
 for(let k=0,x=2;x<w-10;k++){const[a,c]=ads[k%ads.length],len=a.length*4+3;U(ox,x,90,len,8,c);txt(ox,x+2,91,a,'#e8dcc0');x+=len+3}
 {const fx=w-16;for(let y=20;y<88;y++){U(ox,fx,y,1,1,'#3a3a44');U(ox,fx+4,y,1,1,'#3a3a44');if(y%4===0)for(let k=0;k<5;k++)U(ox,fx+k,y,1,1,'#3a3a44')}
  U(ox,fx-3,12,11,8,'#3a3a44');for(let r=0;r<3;r++)for(let c=0;c<5;c++)U(ox,fx-2+c*2,13+r*2,1,1,'#fff0c0')}}
const HANDS=[stSunday,stNonLeague,stSecond,null,stUCL,stWC,stGala,stLegend];
function farScene(i,x0,x1){const w=x1-x0,base=GROUND,c=SKY[i][2];
 if(window.HAND!==false){if(i===3)return stadium(x0,x1);if(HANDS[i])return HANDS[i](x0,Math.ceil((x1-x0)/3)+2)}
 if(i===0){for(let k=0;k*60<w;k++){const x=x0+k*60+rnd(k)*20;R(x,base-70,8,70,'#5a3a22');R(x-22,base-110,52,48,c);R(x-14,base-126,36,20,c)}R(x0+w*.5,base-30,10,30,'#ffffff');R(x0+w*.5+40,base-30,10,30,'#ffffff')}            // trees, jumpers-for-posts
 else if(i===1){for(let k=0;k*70<w;k++){const x=x0+k*70;R(x,base-54,56,54,'#8a7a6a');R(x-4,base-66,64,14,'#6a4a3a');R(x+20,base-38,12,16,'#3a3040')}R(x0+40,base-26,40,26,'#ffffff');R(x0+46,base-22,28,10,'#d12a2a')}  // houses, burger van
 else if(i===2){R(x0+20,base-60,w-40,60,'#4a4060');for(let k=0;k*12<w-60;k++)R(x0+30+k*12,base-52+(k%2)*4,6,6,['#d12a2a','#f6efd9','#1a2a6a'][k%3]);for(const fx of[x0+10,x1-20]){R(fx,base-150,6,150,'#2a2440');R(fx-12,base-162,30,12,'#fff6c0')}}
 else if(i===3||i===4||i===5){const hgt=i===3?150:i===4?175:165;R(x0,base-hgt,w,hgt,c);for(let r=0;r<10;r++)for(let k=0;k*9<w;k++)R(x0+k*9+(r%2)*4,base-hgt+10+r*12,4,4,['#d12a2a','#f6efd9','#ffd23f','#4fc3ff'][(k+r)%4]);
  for(const fx of[x0+20,x1-40]){R(fx,base-hgt-60,6,60,'#1a1a2a');R(fx-14,base-hgt-72,34,14,'#fff6c0')}
  if(i===4){g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=3;for(let k=0;k<5;k++){const a=k/5*Math.PI*2-Math.PI/2;R(x0+w/2+Math.cos(a)*30-4,base-hgt-40+Math.sin(a)*30-4,9,9,'#ffffff')}}
  if(i===5)for(let k=0;k*40<w;k++){R(x0+k*40,base-hgt-40,3,40,'#3a3a3a');R(x0+k*40+3,base-hgt-40,18,12,['#d12a2a','#1a8a3a','#f2c230','#1a5ad1'][k%4])}}
 else if(i===6){R(x0,base-220,w,220,'#3a0a16');for(let k=0;k*30<w;k++)R(x0+k*30,base-220,15,220,'#4a0c1c');R(x0+w/2-30,base-90,60,90,'#2a2440');g.fillStyle='#ffd23f';g.beginPath();g.arc(x0+w/2,base-112,22,0,Math.PI*2);g.fill();
  for(let k=0;k<4;k++){g.fillStyle='rgba(255,240,180,.08)';g.beginPath();g.moveTo(x0+w*(k+.5)/4,-10);g.lineTo(x0+w*(k+.5)/4-60,base);g.lineTo(x0+w*(k+.5)/4+60,base);g.fill()}}
 else if(i===7){}}

// level names as the bar shows them (translated by the game's own zl)
const zname=i=>{try{return zl(STAGES[i][1])}catch{return STAGES[i][1]}};
// ── the game's side ──
let on=false,raf=0,host=null;
// the site is zoomed (html{zoom:.9}): on-screen rectangles are divided by the zoom to get CSS / canvas pixels
let SCL=1;const ZM=()=>parseFloat(getComputedStyle(document.documentElement).zoom)||1;
// the canvas fills the whole window (behind the header too); its scale is chosen so the unicorn and the
// counter above its head always stand below the question panel, whatever the panel's height (PB: the lowest
// the panel has reached this game, so the scene doesn't jump in scale between the question and the answer)
// the phone keyboard shrinks the window while you type: keep the tallest height seen at this width, so the scene
// never re-scales when the keyboard opens or closes (the bottom just goes behind the keyboard for a moment)
let PB=0,HDR=0,VW0=0,VH0=0;
function size(){if(!cv)return;if(innerWidth!==VW0){VW0=innerWidth;VH0=innerHeight}else VH0=Math.max(VH0,innerHeight);const Z=ZM(),A=Math.max(200,Math.round(VH0/Z));cv.style.top='0px';cv.style.height=A+'px';
 let pb=0,st=0;try{const c=document.querySelector('#screen .card:not(.result-screen)');if(c){const m=c.querySelector('#msg');pb=(c.getBoundingClientRect().bottom-(m?m.getBoundingClientRect().height:0))/Z}st=(document.getElementById('screen')||document.body).getBoundingClientRect().top/Z}catch{}
 if(pb>PB)PB=pb;const k=Math.max(.7,Math.min(2.4,A/400,cv.clientWidth/320,(A-PB-10)/170));SCL=k;   // one scale for both axes: never stretchedHDR=Math.max(0,st/k);
 const w=Math.max(320,Math.round(cv.clientWidth/k)),h=Math.max(400,Math.round(A/k));if(w===W&&h===H0)return;W=w;H0=h;OFFY=H0-400;cv.width=W;cv.height=H0;g=cv.getContext('2d');g.imageSmoothingEnabled=false;
 PX_PER_PT=Math.max(10,Math.min(22,W/40));window._oc=null;uni.x=sx(pts);cam=uni.x-W*.38}
// while nothing is running the scene still breathes (flags, smoke, flashes) but at half rate, to spare older phones
let fr=0,szc=0;function loop(now){const dt=Math.min(50,now-last);last=now;if(!run&&++szc%30===0)size();update(dt);const idle=!run&&!banner&&!legend&&!parts.length&&uni.anim==='idle';if(!idle||(fr++&1)){draw();if(legend)drawLegend()}raf=on?requestAnimationFrame(loop):0}
function mount(){if(cv)return;cv=document.createElement('canvas');cv.id='uc-scene';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);
 g=cv.getContext('2d');addEventListener('resize',()=>on&&!run&&size());cv.addEventListener('pointerdown',()=>finishRun());document.addEventListener('pointerdown',e=>{if(run&&!e.target.closest('button,a,input,dialog'))finishRun()},true)}
window.UCScene={
 // show or hide the scene (Daily 5 questions and answers only)
 show(v){mount();if(v===on)return;on=v;document.body.classList.toggle('scene-on',v);if(v){PB=0;size();last=performance.now();if(!raf)raf=requestAnimationFrame(loop)}},
 // put the unicorn at a score without running (a new game, a page reload in the middle of a game)
 place(score){if(run)return;mount();pts=Math.max(0,Math.min(500,score||0));ctr=ctrShown=pts;uni.x=sx(pts);uni.anim='idle';cam=uni.x-W*.38;legend=null;banner=null;parts=[]},
 // an answer worth p points: the unicorn runs to the new score; cb when it has landed
 answer(p,cb){mount();if(!on)this.show(true);size();answer(p||0,cb)},
 skip(){finishRun()},
 get busy(){return!!run},get at(){return pts}};
})();
