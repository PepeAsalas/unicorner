// La regla secreta: who gets into the club? (rule: never won the Champions League). Brick, two lanterns, a red carpet, a door with a party behind it
import*as X from'../px.js';import{man}from'../man.js';import{P}from'../cast.js';import{shadow}from'../props.js';const{g,W,H,R,O,text,tw,rnd,clamp,seg,lerp,smooth,outC,step,ramp,bay,tone,field,INK,PAPER,GOLD}=X;
const ST=[0,2.3,4.4,6.4,8.3,10.1,11.9],DE=[1.15,.95,.95,.85,.85,.85,3.1],Q=[['r9','RONALDO NAZÁRIO',1],['messi','MESSI',0],['buffon','BUFFON',1],['iniesta','INIESTA',0],['zlatan','IBRAHIMOVIĆ',1],['modric','MODRIĆ',0],['totti','TOTTI',1]];
const FL=272,DX=108,DW=30,DT=158,LX=[56,160],LY=190; // floor line, door middle, half width, top of the door, lanterns
const inDoor=(x,y,m=0)=>{const a=Math.abs(x-DX+.5),r=DW+m,cy=DT+DW;return a<r&&y<FL&&(y>=cy||Math.hypot(a,y-cy)<r)};
export default()=>{const COOL=['#0b0a18','#141226','#1e1a36','#2a2447','#372f59'],WARM=['#2a1420','#51231f','#7d3423','#a94c2a','#d2713a','#f0a25a'];
 const lamp=(x,y)=>Math.max(...LX.map(a=>1-Math.hypot((x-a)*1.05,(y-LY)*.9)/78),0);
 const wall=document.createElement('canvas');wall.width=W;wall.height=H;{field(0,0,W,FL,(x,y)=>{const row=Math.floor((FL-y)/6),ly=(FL-y)%6,off=row&1?6:0,col=Math.floor((x+off)/12),lx=(x+off)%12,l=lamp(x,y),j=ly===0||lx===0,v=rnd(row*37+col*3)*.22;if(j)return l>.25+bay(x,y)*.12?'#3a1c20':'#0d0b1a';const hi=ly===5?.12:0;return l>.12+bay(x,y)*.2?tone(WARM,l*.72+v+hi,x,y,.5):tone(COOL,.34+v+hi-(y<120?.12:0),x,y,.5)});
  // pavement, wet, with the light lying on it
  field(0,FL,W,H-FL,(x,y)=>{const d=y-FL,row=Math.floor(Math.sqrt(d*2.2)),ly=Math.abs(Math.sqrt(d*2.2)-row)<.09,w=20+row*3,off=row&1?w/2:0,lx=Math.floor((x+off+300)%w)===0,l=Math.max(...LX.map(a=>1-Math.hypot((x-a)*.8,(y-FL-14)*1.4)/70),0);if(ly||lx)return'#0f0f20';const v=rnd(row*31+Math.floor((x+off+300)/w))*.25;return l>.2+bay(x,y)*.25?tone(['#3a2430','#6b4030','#a0653a','#d59a55'],l*.7+v*.5,x,y):tone(['#12132a','#1a1c38','#242748','#30355c'],.4+v,x,y)});R(0,FL,W,1,'#4a4d78');
  // red carpet
  for(let y=FL+2;y<H;y++){const k=(y-FL)/(H-FL),w=Math.round(26+k*34);field(DX-w,y,w*2,1,x=>{const e=Math.abs(x-DX+.5)/w;return e>.94?INK:e>.86?(x<DX?'#f7c545':'#dc9824'):tone(['#661523','#93202a','#b72c32','#d2453c'],.62-k*.12-e*.25+(k<.2?.2:0),x,y)})}
  // stone arch
  field(DX-44,DT-14,88,FL-DT+14,(x,y)=>{if(inDoor(x,y)||!inDoor(x,y,11))return null;if(inDoor(x,y,1)||!inDoor(x,y,10))return INK;const cy=DT+DW,a=y<cy?Math.floor((Math.atan2(y-cy,x-DX)+3.1416)/3.1416*9):Math.floor((y-cy)/14)+20,b=y<cy?Math.abs(((Math.atan2(y-cy,x-DX)+3.1416)/3.1416*9)%1)<.08:(y-cy)%14===0;return b?'#3a2a34':tone(['#4a3a44','#76594e','#a9805c','#d8ad72','#f3d59a'],.35+lamp(x,y)*.55+rnd(a*7+(x<DX?0:50))*.16,x,y)});
  // lanterns
  for(const x of LX){O(x-1,LY-26,3,8,'#2a2438');O(x-6,LY-18,13,3,'#875433');R(x-6,LY-18,13,1,'#cf9d6a');O(x-5,LY-15,11,17,'#fdb52f');R(x-4,LY-14,9,15,'#ffe06a');R(x-2,LY-10,5,9,'#fffbd8');R(x-5,LY-7,11,1,'#7a4216');R(x,LY-15,1,17,'#7a4216');O(x-6,LY+3,13,3,'#875433');O(x-1,LY+7,3,2,'#875433')}
  wall.getContext('2d').drawImage(X.cv,0,0)}
 const rope=(d,front)=>{const x=DX+d*(front?44:33),y=front?FL+38:FL+14,h=front?34:26;O(x-5,y-1,11,3,'#ad6a1a');R(x-5,y-1,11,1,'#ffe48a');O(x-1,y-h,3,h,'#dc9824');R(x-1,y-h,1,h,'#ffe48a');O(x-2,y-h-4,5,5,'#f7c545');R(x-2,y-h-4,2,2,'#fffbd8')};
 const ropes=d=>{for(let i=0;i<=22;i++){const k=i/22,x=DX+d*lerp(33,44,k),y=lerp(FL-10,FL+6,k)+Math.sin(k*3.14)*9;R(x-1,y-1,3,5,INK)}for(let i=0;i<=22;i++){const k=i/22,x=DX+d*lerp(33,44,k),y=lerp(FL-10,FL+6,k)+Math.sin(k*3.14)*9;R(x-1,y,3,3,'#c23a34');R(x-1,y,3,1,'#f28e6c')}};
 return{dur:21.9,frame(t){let c=0;ST.forEach((s,i)=>{if(t>=s)c=i});const u=t-ST[c],d=DE[c],dec=u>=d,ok=Q[c][2],w=dec?u-d:0;g.drawImage(wall,0,0);
  const open=dec&&ok&&t<16.3||t>=15&&c===6?smooth(w/.22)*(c===6?1:1-smooth((w-.72)/.22)):0,who=P[Q[c][0]],mv=(k)=>{const i=Math.floor(k*11)%4;return[{ll:13,lr:-9,al:26,ar:4},{ll:0,lr:0,bob:-1},{ll:-9,lr:13,al:4,ar:26},{ll:0,lr:0,bob:-1}][i]};
  // the party behind the door
  if(open>0){field(DX-DW,DT,DW*2,FL-DT,(x,y)=>{if(!inDoor(x,y))return null;const b=Math.floor(t*4)%2,a=((Math.atan2(y-DT-24,x-DX)+t*.8)*3.2)%1;return y>FL-14?tone(['#3b1b69','#8650c8','#d8b4f8'],.5+((x>>3)+(y>>2)+b&1)*.35,x,y):tone(Math.abs(a)<.35?['#5e2f9b','#b0449a','#ff7ac8']:['#1f0f3c','#3b1b69','#5e2f9b'],.85-Math.hypot(x-DX,y-DT-24)/130,x,y)});for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++)if(Math.hypot(i,j)<6.3)R(DX+i,DT+24+j,1,1,((i+20+Math.floor(t*6))%4<2)^((j+20)%4<2)?'#e9eff7':i+j>3?'#6a7694':'#98a5bf');R(DX,DT,1,18,'#98a5bf');
   for(let i=0;i<5;i++){const x=DX-22+i*11,y=FL-12-Math.round(Math.abs(Math.sin(t*7+i*2))*4);R(x-3,y-14,7,14,'#1a0c30');R(x-2,y-20,5,6,'#1a0c30')}}
  if(open>0){g.fillStyle='#ff9ad8';for(let y=FL+2;y<H-30;y++)for(let x=DX-50;x<DX+50;x++){const m=26+(y-FL)*.5;if(Math.abs(x-DX)<m&&open*.4*(1-(y-FL)/90)>bay(x,y))g.fillRect(x,y,1,1)}}
  // a guest who gets in walks to the door, his back to us
  const inn=outC(u/.5);if(t<16.2&&dec&&ok&&w<.85){const k=smooth((w-.1)/.7),y=lerp(FL+30,FL-4,k),s=k>.6?1:k>.3?1.15:1.3;X.put(man(who,{back:1,...mv(u)},s),DX,y)}
  // the two leaves of the door swing inwards
  const lw=Math.round(DW*(1-open*.86));for(const q of[-1,1])field(q<0?DX-DW:DX+DW-lw,DT,lw,FL-DT,(x,y)=>{if(!inDoor(x,y))return null;const e=q<0?x-(DX-DW):DX+DW-1-x,f=e/lw;if(e===lw-1)return INK;const px=f*DW,panel=px>6&&px<24&&((y>DT+26&&y<DT+58)||(y>DT+66&&y<FL-8));const edge=panel&&(px<7.6||px>22.4||y===DT+27||y===DT+57||y===DT+67||y===FL-9);if(edge)return'#dc9824';return tone(['#120d20','#1d1532','#2a1e46','#3a2a5c'],(panel?.62:.44)+(q<0?-f*.15:f*.12)+lamp(x,y)*.25,x,y)});if(open<.1)for(const q of[-1,1]){O(DX+q*5-1,DT+62,2,5,'#f7c545')}
  ropes(-1);ropes(1);rope(-1,0);rope(1,0);
  // the bouncer
  const no=dec&&!ok;shadow(34,FL+22,20);X.put(man(P.bouncer,no?{al:14,ar:72,br:-4,face:'flat',hx:Math.round(Math.sin(w*22)*2*Math.exp(-w*3))}:dec?{al:14,ar:38,br:60,face:'flat',hy:w<.3?1:0}:{al:22,bl:-112,ar:22,br:-112,fl:1,fr:1,face:'flat',hy:Math.sin(t*2)>.6?.8:0},1.45),34,FL+22);
  // the guest on the carpet
  if(t<16.2&&!(dec&&ok)){let x=lerp(250,DX,inn),p={al:14,ar:14,bl:6,br:6,face:'smile'};if(u<.5)p={...mv(u*1.6),turn:-1,face:'smile'};if(dec){const k=smooth((w-.15)/.75);x=lerp(DX,262,k);p=w<.15?{al:14,ar:14,face:'sad'}:{...mv(u*1.6),turn:1,face:'sad'}}else if(c===6&&u>.6)p={al:22,bl:-100,ar:22,br:-100,face:u%2.2<.12?'blink':'flat',look:[u%1.6<.8?-1:1,0]};shadow(x,FL+31,20);X.put(man(who,p,1.3),x,FL+30)}
  rope(-1,1);rope(1,1);
  // rain in the lantern light
  for(let i=0;i<46;i++){const v=.9+rnd(i)*.5,y=(rnd(i+90)*H+t*330*v)%H,x=(rnd(i+40)*W-y*.06+W)%W;R(x,y,1,4,y>FL?'#3a4170':lamp(x,y)>.3?'#f0c080':'#5a6296')}
  X.topShade(118,.66,'#080718');
  text('¿CUÁL ES',108,14,{k:2});text('LA REGLA?',108,37,{k:2,c:GOLD});
  [['DENTRO','#2f955c',8],['FUERA','#c23a34',111]].forEach(([a,col,x],k)=>{X.card(x,64,97,74,{c:'#0e1024'});R(x,64,97,14,col);R(x,64,97,1,ramp(col)[3]);text(a,x+48,66,{ol:0});let r=0;Q.forEach(([,n,o],i)=>{if((o?0:1)!==k||t<ST[i]+DE[i]+.15)return;const q=t-ST[i]-DE[i]-.15,m=n==='RONALDO NAZÁRIO'?'RONALDO N.':n;text(m,x+48,82+r*14+(q<.05?-3:0),{ol:0,c:q<.4&&Math.floor(q*12)%2?GOLD:PAPER});r++})});
  if(t<16&&!dec){const n=Q[c][1];if(u>.06)X.pill(n,108,320+(u<.12?3:0),{k:tw(n,2)<196?2:1});if(c===6&&u>.9)text('¿TÚ QUÉ DICES?',108,360,{c:GOLD})}
  if(dec&&t<16.3){const b=w<.05?4:w<.1?-2:0;X.pill(ok?'DENTRO':'FUERA',108,316+b,{k:2,bg:ok?'#2f955c':'#c23a34',c:PAPER})}
  if(t>=16.3){const b=t<16.36?4:0;text('¿YA LA TIENES?',108,312+b,{k:tw('¿YA LA TIENES?',2)<206?2:1});if(t>16.6)X.pill('COMENTA LA REGLA',108,340,{bg:GOLD})}
  X.endcard(t,18.8,'¿ERES DE LOS QUE SABEN?','JUEGA GRATIS HOY','LINK EN LA BIO')}}};
