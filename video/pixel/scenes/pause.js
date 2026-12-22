// Pause now: that's your front three. A fruit machine in the card room of the site
import*as X from'../px.js';import{man}from'../man.js';import{P}from'../cast.js';import{cone}from'../props.js';const{g,W,H,R,O,text,tw,rnd,clamp,seg,outC,step,ramp,mix,bay,tone,field,INK,PAPER,GOLD}=X;
export const SP=[['messi','MESSI',99],['r9','RONALDO',97],['henry','HENRY',95],['zlatan','ZLATAN',91],['haaland','HAALAND',93],['kane','KANE',90],['totti','TOTTI',90],['mbappe','MBAPPÉ',94],['dinho','RONALDINHO',96],['salah','SALAH',92],['beckham','BECKHAM',89],['zidane','ZIDANE',96],['kaka','KAKÁ',92],['lewa','LEWANDOWSKI',93],['buffon','A GOALKEEPER',34],['dave','DAVE FROM WORK',11],['ref','THE REFEREE',22],['cone','TRAFFIC CONE',3]];
export const VD=s=>s>=94?['TREBLE WINNERS',GOLD]:s>=90?['TOP FOUR','#5fbf77']:s>=65?['MID-TABLE','#8cc6f0']:s>=38?['RELEGATED','#f59a4a']:['SACKED BY MONDAY','#e4574a'];
const PS=.98;export default()=>{const END=13.2,N=SP.length,pick=t=>{const st=t<END-1.6?Math.floor(t*12+1e-6):900+Math.floor(outC((t-END+1.6)/1.6)*9);const p=[0,1,2].map(c=>Math.floor(rnd(st*3+c*17+5)*N));if(p[1]===p[0])p[1]=(p[1]+7)%N;while(p[2]===p[0]||p[2]===p[1])p[2]=(p[2]+5)%N;return t>=END?[17,15,16]:p};
 const X0=9,MW=182,WX=[X0+7,X0+65,X0+123],WW=52,WY=106,WH=100;
 const bg=document.createElement('canvas');bg.width=W;bg.height=H;{R(0,0,W,H,'#1c0f12');X.A.ROOM.cards(g,W,H,{ty:326});
  // cabinet: lacquered red with gold edges
  const r=['#3a0f1c','#661523','#93202a','#c23a34','#de5d47','#f28e6c'];R(X0+4,334,MW-8,6,'#0a1512');O(X0,84,MW,250,r[2]);field(X0,84,MW,250,(x,y)=>{const u=(x-X0)/MW;return tone(r,.5-Math.abs(u-.32)*.55+(y<90?.25:0)-(y>318?.18:0),x,y,.55)});R(X0,84,MW,1,r[5]);for(const x of[X0,X0+MW-3])R(x,84,3,250,M('gold',x===X0?4:2));R(X0,84,1,250,'#ffe48a');
  R(X0+3,100,MW-6,3,'#dc9824');R(X0+3,100,MW-6,1,'#ffe48a');R(X0+3,WY+WH+4,MW-6,3,'#dc9824');R(X0+3,WY+WH+4,MW-6,1,'#ffe48a');
  bg.getContext('2d').drawImage(X.cv,0,0)}function M(m,i){return X.M[m][i]}
 return{dur:20,frame(t){const p=pick(t),stop=t>=END,u=t-END;g.drawImage(bg,0,0);
  X.topShade(66,.55,'#061812');
  // sign with running bulbs
  O(X0+10,76,MW-20,22,'#1a1026');R(X0+10,76,MW-20,1,'#5e2f9b');text('FRONT THREE',100,82,{c:'#ffe48a',ol:'#7a4216',sh:0});const ph=Math.floor(t*(stop?12:7));for(let i=0;i<20;i++)for(const y of[78,94]){const on=(i+ph+(y>80?1:0))%3===0;R(X0+14+i*8,y,2,2,on?'#fffbd8':'#ad6a1a');if(on)R(X0+13+i*8,y,1,2,'#f7c545')}
  // the lever
  const lv=t<.5?Math.sin(clamp(t/.5)*3.14):0,ly=Math.round(130+lv*62);O(X0+MW+1,178,5,20,'#98a5bf');R(X0+MW+1,178,1,20,'#e9eff7');R(X0+MW+6,Math.min(ly,188),3,Math.abs(188-ly)+2,INK);R(X0+MW+7,Math.min(ly,188),1,Math.abs(188-ly)+2,'#c6d0e0');for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){const d=Math.hypot(i,j);if(d<5.4)R(X0+MW+8+i,ly+j,1,1,d>4.3?INK:i+j<-3?'#f28e6c':i+j>3?'#93202a':'#c23a34')}
  WX.forEach((x,i)=>{const s=SP[p[i]],bad=p[i]>13;O(x-1,WY-1,WW+2,WH+2,'#dc9824');R(x-1,WY-1,WW+2,1,'#ffe48a');field(x,WY,WW,WH,(a,b)=>{const v=1-Math.hypot((a-x-26)/44,(b-WY-52)/70)*.8;return tone(bad?['#6e2430','#a8443f','#d9786a','#f2b39a']:['#2b5a4c','#4f8a6a','#8fc08c','#d8ecc0'],v,a,b,.7)});R(x,WY,WW,2,bad?'#6e2430':'#2b5a4c');R(x,WY+WH-7,WW,7,'#875433');R(x,WY+WH-7,WW,1,'#cf9d6a');
   g.save();g.beginPath();g.rect(x,WY,WW,WH);g.clip();const hop=stop?-Math.round(Math.abs(Math.sin(Math.min(u*7,9.42)))*9*Math.exp(-u*2)):0,fy=WY+WH-4+hop;if(s[0]==='cone')cone(x+26,fy,1.35);else{const w=stop?Math.floor(u*5)%2:0;X.put(man(P[s[0]],s[0]==='dave'?{al:16,bl:6,ar:150+w*16,br:10,face:'happy',blink:(t%2.6)<.1}:s[0]==='ref'?{al:12,ar:168,br:4,face:'angry'}:s[0]==='buffon'?{al:42,ar:42,bl:20,br:20,face:'flat'}:{al:18,ar:18,bl:16,br:16,face:i&1?'happy':'smile'},PS),x+26,fy);if(s[0]==='ref'&&stop){const h=man(P.ref,{al:12,ar:168,br:4,face:'angry'},PS).hr;O(x+26+h[0]-3,fy+h[1]-14,7,11,'#e4574a');R(x+26+h[0]-3,fy+h[1]-14,7,1,'#f28e6c')}}g.restore();
   for(let k=0;k<16;k++)R(x+4+k,WY+22-k,2,1,bad?'#f7d9cc':'#f4fbe6')});
  // names and marks
  WX.forEach((x,i)=>{const s=SP[p[i]],y=218+i*19,c=p[i]>13?'#e4574a':'#5fbf77';X.card(X0+7,y,MW-14,16);text(s[1],X0+13,y+3,{al:0,ol:0});const w=22;R(X0+MW-7-w,y,w,16,c);R(X0+MW-7-w,y,w,1,ramp(c)[3]);text(String(s[2]),X0+MW-7-w/2,y+3,{c:INK,ol:0})});
  const sc=Math.round(p.reduce((a,n)=>a+SP[n][2],0)/3),[v,vc]=VD(sc);X.card(X0+7,278,MW-14,34);R(X0+7,278,38,34,vc);R(X0+7,278,38,1,ramp(vc)[3]);R(X0+7,310,38,2,ramp(vc)[1]);text(String(sc),X0+26,285,{k:2,c:INK,ol:0});text(v,X0+45+(MW-52)/2,290,{c:vc,ol:0});
  O(X0+50,319,MW-100,9,'#0c0a14');R(X0+50,319,MW-100,2,'#dc9824');
  if(!stop){const b=Math.floor(t*3)%2;text('PAUSE NOW!',108,16+b,{k:2,c:GOLD});text("THAT'S YOUR FRONT THREE",108,48,{})}else{const d=u<.07?-6:u<.12?2:0;text('OURS IS',108,12+d,{k:2,c:'#f0766a'});text('TERRIBLE',108,35+d,{k:2,c:'#f0766a'});if(u>1.6)text('WHAT DID YOU GET? COMMENT IT',108,60,{})}
  if(stop&&u<.1)X.dim(.6*(1-u/.1),'#fffbe6');X.endcard(t,17.2,'BETTER THAN OURS?','PLAY FREE TODAY','LINK IN BIO')}}};
