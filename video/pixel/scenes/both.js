// Who played with both? Two stars under the lights and a mystery box between them. The rarer the answer, the bigger the moment
import*as X from'../px.js';import{man}from'../man.js';import{P}from'../cast.js';import{ground,ball,shadow}from'../props.js';const{g,W,H,R,O,text,tw,rnd,clamp,seg,lerp,smooth,back,outC,step,ramp,bay,tone,field,INK,PAPER,GOLD}=X;
const V={en:{a:'messi',an:'MESSI',b:'zlatan',bn:'ZLATAN',q:['WHO PLAYED','WITH BOTH?'],hit:[{t:3.4,n:'XAVI',p:10,tier:'TAP-IN',c:'#8cc6f0',why:'BARÇA, WITH BOTH',f:'xavi'},{t:7.6,n:'DI MARÍA',p:30,tier:'SHOT',c:'#7fe0a8',why:'ARGENTINA + PSG',f:'dimaria'},{t:13.2,n:'VAN BOMMEL',p:100,tier:'SCREAMER',c:'#ffd23f',why:'BARÇA + MILAN',f:'vanbommel'}],d:['AND THE','RARE ONE?'],y:['YOUR TURN','RAREST WINS'],y2:'50+ POSSIBLE ANSWERS',card:['BEAT 100 POINTS?','PLAY FREE TODAY','LINK IN BIO']},
 es:{a:'messi',an:'MESSI',b:'ramos',bn:'RAMOS',q:['¿QUIÉN JUGÓ','CON LOS DOS?'],hit:[{t:3.4,n:'BUSQUETS',p:10,tier:'A PUERTA VACÍA',c:'#8cc6f0',why:'BARÇA + ESPAÑA',f:'busquets'},{t:7.6,n:'HIGUAÍN',p:60,tier:'VOLEA',c:'#c79bff',why:'ARGENTINA + REAL MADRID',f:'higuain'},{t:13.2,n:'RAKITIĆ',p:100,tier:'GOLAZO',c:'#ffd23f',why:'BARÇA + SEVILLA (2023)',f:'rakitic'}],d:['¿Y UNO','MÁS RARO?'],y:['TE TOCA','¿EL MÁS RARO?'],y2:'HAY MÁS DE 50 RESPUESTAS',card:['¿LLEGAS A 100?','JUEGA GRATIS HOY','LINK EN LA BIO']}};
export const DATA=V;
// the mystery box: a crate with a brass frame and a question mark
const box=(x,y,near)=>{x=Math.round(x);y=Math.round(y);O(x-19,y-19,38,38,'#2f6cc0');field(x-19,y-19,38,38,(a,b)=>tone(['#182b62','#234893','#2f6cc0','#4f97dd'],.72-(a-x+19)/90-(b-y+19)/80,a,b));for(const[a,b,w,h]of[[-19,-19,38,4],[-19,15,38,4],[-19,-19,4,38],[15,-19,4,38]])R(x+a,y+b,w,h,'#dc9824');R(x-19,y-19,38,1,'#ffe48a');R(x-19,y-19,1,38,'#ffe48a');R(x-15,y+15,30,1,'#ffe48a');R(x-15,y-15,30,1,'#7a4216');R(x+18,y-19,1,38,'#7a4216');R(x-19,y+18,38,1,'#7a4216');for(const a of[-18,16])for(const b of[-18,16])R(x+a,y+b,2,2,'#7a4216');text('?',x+1,y-10,{k:2,c:near?'#fffbd8':GOLD,ol:'#0e1638'})};
export default lang=>{const C=V[lang],Y0=17.6,hold=[3.5,3.6,4.2],FY=256;
 return{dur:24,frame(t){let h=-1;C.hit.forEach((q,i)=>{if(t>=q.t)h=i});const on=h>=0&&t<C.hit[h].t+hold[h]&&t<Y0,q=h>=0?C.hit[h]:null,u=q?t-q.t:0,big=on&&q.p===100,rare=t>11.4&&t<13.2,cel=on&&u<2.4;
  ground(4,308,{T:9000+t*1000,excite:cel?1:.35});const dk=rare?Math.min(1,Math.floor((t-11.4)*10)/5):0;R(0,308,W,H-308,'#0c2420');field(0,308,W,H-308,(x,y)=>{const a=(x-108)/(y-190)*60;return tone(Math.floor(a/17+99)&1?['#0c2420','#123a30','#17543f']:['#081a18','#0e2f28','#124536'],.8-(y-308)/110,x,y)});
  X.calm(0,150,.42);if(dk)X.light((x,y)=>1-dk*(1-clamp(1.5-Math.hypot((x-108)/46,(y-222)/62))),'#05060f',.9);
  if(big&&u<3.6)X.rays(108,206,170,t*.5,u*8%2<1?'#ffe48a':'#f7c545',.8);else if(on&&u<3)X.glow(108,206,74,q.c,.6);
  // the two stars
  const near=(()=>{const n=C.hit.find(z=>z.t>t);return n?seg(t,n.t-(n.p===100?1.7:.8),n.t):0})(),w=Math.floor(t*6)%2;[[36,C.a,1],[180,C.b,-1]].forEach(([x,k,d])=>{shadow(x,FY,22);const up=cel&&q.p>10,cl=cel&&q.p===10,hop=cel&&q.p===100?-Math.round(Math.abs(Math.sin(t*7+d))*8):cel?-w:0;X.put(man(P[k],up?{al:148+w*12,ar:148+w*12,bl:10,br:10,face:'happy',turn:d*.3}:cl?{al:30,ar:30,bl:-100-w*10,br:-100-w*10,face:'happy',fl:1,fr:1,turn:d*.5}:near>.1?{al:14,ar:14,face:'wow',turn:d*.8,look:[d,0]}:{al:14,ar:14,bl:6,br:6,face:'smile',turn:on?d*.7:d*.1,look:[on?d:0,0],blink:((t+x)%2.8)<.12},1.4),x,FY+hop)});
  // box or answer
  if(on){const j=u<.07?.5:1,y=FY-Math.round(Math.max(0,Math.sin(clamp(u/.55)*3.14))*36)-(big&&u>.6?Math.round(Math.abs(Math.sin(u*6))*7):0);shadow(108,FY,24);const s=Math.floor(u*14);X.put(man(P[q.f],u<.5?(s%4===1?{back:1,al:150,ar:150}:{al:150,ar:150,face:'happy',turn:[0,0,-1,1][s%4]}):big?{al:150+w*14,ar:150+w*14,bl:10,br:10,face:'happy'}:u<1.7?{al:16,bl:4,ar:158,br:6+w*10,face:'happy'}:{al:16,ar:16,bl:6,br:6,face:'smile'},1.4),108,y);
   if(u<.45)for(let i=0;i<26;i++){const a=i*2.4,r=12+u*150*(.5+rnd(i)*.7);R(108+Math.cos(a)*r,212+Math.sin(a)*r*.8+u*u*120,3,3,['#dc9824','#4f97dd','#234893','#ffe48a'][i%4])}
   if(u<.06)X.dim(.7,'#fffbe6')}
  else{const v=h>=0?t-(h===2?Y0:C.hit[h].t+hold[h]):9,y=214+Math.round(Math.sin(step(t,10)*2.4)*4)-near*6,sx=near?Math.round(Math.sin(t*46)*2*near):0;if(v>.08){X.glow(108,y,44,near?'#ffe48a':'#8cc6f0',.45+near*.5);box(108+sx,y+(v<.16?5:0),near>.3)}shadow(108,FY+1,near?14:17)}
  let bx=54,by=FY+6;if(on){const a=seg(u,.5,.95),b=seg(u,1.05,1.5);bx=lerp(lerp(54,108,smooth(a)),162,smooth(b));by=FY+6-Math.sin(a*3.14)*22-Math.sin(b*3.14)*22}ball(bx,by,Math.floor(bx/7));
  if(on&&q.p>=60)X.confetti(u-.1,q.p===100?120:54,108,206);
  for(const[x,n]of[[36,C.an],[180,C.bn]])X.pill(n,x,FY+12);
  X.topShade(on?(big?92:82):70,.6);
  // words
  if(on){const d=u<.1?-5:u<.16?2:0;text(q.tier,108,26,{k:tw(q.tier,2)<200?2:1,c:PAPER});if(u>.1)text('+'+q.p,108,54+d,{k:big?4:3,c:q.c,w:3});if(u>.12)X.pill(q.n,108,288+(u<.18?3:0),{k:2,bg:q.c});if(u>.5)text(q.why,108,327,{c:PAPER})}
  else{const L=t>=Y0?C.y:rare?C.d:C.q;L.forEach((s,i)=>text(s,108,24+i*25,{k:2,c:i?GOLD:PAPER}));if(t>=Y0)text(C.y2,108,80);if(t<C.hit[0].t&&near<.2||t>=Y0){}}
  X.endcard(t,21.2,...C.card)}}};
