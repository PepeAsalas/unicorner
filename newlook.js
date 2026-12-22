/* The Daily 5's new look: a full-screen pixel-art stadium that grows with your score, and a unicorn that keeps the ball up
   before every result. Only loaded for players who switched it on (uc-look = new; see "new look" in index.html).
   It takes career.js's place (window.UCScene, same calls), so questions, scoring, timing and tracking stay index.html's.
   Parts: Rig (the unicorn), Ground (the stadiums), Play (what happens after an answer), then the page itself. */
(()=>{
const SAY=(()=>{try{return ES?{'SUNDAY LEAGUE':'PACHANGA','NON-LEAGUE':'TERCERA RFEF','SECOND TIER':'SEGUNDA','TOP FLIGHT':'PRIMERA','WORLD CUP FINAL':'FINAL DEL MUNDIAL',"BALLON D'OR":'BALÓN DE ORO',LEGEND:'LEYENDA','THE FINAL':'LA FINAL','NEW GAME AT MIDNIGHT':'PARTIDO NUEVO A MEDIANOCHE','STABLE HAND':'MANO DE CUADRA',MILLIONS:'MILLONES',SCREAMER:'QUE CHICHARRO','IN OR OUT':'DENTRO O FUERA','HOW RARE':'QUE RARA',TEA:'BAR',BAKERY:'HORNO',TIMBER:'MADERAS',ALE:'VINOS',MOTORS:'MOTOR','FISH BAR':'CHURROS','MAIN STAND':'TRIBUNA','THE COW SHED':'GRADA VIEJA',RIVERSIDE:'FONDO SUR','THE KOP':'FONDO NORTE'}
 :PT?{'SUNDAY LEAGUE':'PELADA','NON-LEAGUE':'VÁRZEA','SECOND TIER':'SÉRIE B','TOP FLIGHT':'SÉRIE A','WORLD CUP FINAL':'FINAL DA COPA',"BALLON D'OR":'BOLA DE OURO',LEGEND:'LENDA','THE FINAL':'A FINAL','NEW GAME AT MIDNIGHT':'JOGO NOVO A MEIA-NOITE',MILLIONS:'MILHOES',SCREAMER:'GOLACO','IN OR OUT':'DENTRO OU FORA','HOW RARE':'QUE RARA',TEA:'BAR',BAKERY:'PADARIA',TIMBER:'MADEIRA',ALE:'CHOPP',MOTORS:'MOTOR','FISH BAR':'PASTEL','MAIN STAND':'TRIBUNA','THE COW SHED':'GERAL',RIVERSIDE:'ARQUIBANCADA','THE KOP':'FUNDO NORTE'}:{}}catch{return{}}})();
/* The unicorn as a puppet: the same pixels as the site's sprite (index.html FRAMES[0]), cut into head, body and tail, with
   legs drawn as two joints each. Every pose is put together on the pixel grid and gets its outline afterwards, so it stays
   crisp at any angle (turning a finished picture would smear the outline). Angles in degrees, + = forwards (to the right). */
const Rig=(()=>{
const SRC=["............................KGK.....","...........................KGK......",".......................K..KGgK......",".....................KKWKKGgK.......","....................KPPVWGgKKK......","...................KPVVWWWWWWWK.....","...................KVVBWWWWWWWK.....","..................KVBBWWWWEwWWKK....","..................KBBPWWWWEWWWWWK...",".................KBPPWWWWWWWWWWWWK..",".................KPPVWWWWWWWWWWNWK..","................KPVVWWWWWWWWWWWWWK..",".........KKKKKKKKVVBWWWWKKKWLLLLWK..",".......KKWWWWWWWWWWWWWWK...KKKKKK...","......KPWWWWWWWWWWWWWWWK............",".....KPPWWWWWWWWWWWWWWWK............","....KPPKWWWWWWWWWWWWWWWK............","....KVVKWWWWWWWWWWWWWWWK............","...KVVKKWWWWWWWWWWWWWWWK............","...KVVKKWWWWWWWWWWWWWWWK............","..KBBK..KLLLLLLLLLLLLLWK............","..KBBK.............................."];
const cells=f=>{const o=[];SRC.forEach((r,y)=>[...r].forEach((c,x)=>{if(c!=='.'&&c!=='K'&&f(x,y,c))o.push([x,y,c])}));return o};
const HEAD=cells((x,y)=>x>=17&&y<=12).concat([[19,13,'W'],[20,13,'W'],[21,13,'W'],[22,13,'W'],[19,14,'W'],[20,14,'W'],[21,14,'W'],[24,12,'W']]);
const BODY=cells((x,y,c)=>y>=13&&y<=20&&x>=8&&x<=22&&(c==='W'||c==='L'));
const TAIL=cells((x,y,c)=>x<=7&&y>=14&&'PVB'.includes(c));
const N=96,C=48;                                     // work grid; the body's middle sits at its centre
const mid=[15,17],neck=[20,14],rump=[7,15],HIPS={bf:[13,19.5],bn:[9.8,19.5],ff:[18.2,19.5],fn:[21.2,19.5]};
const rad=a=>a*Math.PI/180,rot=(x,y,a)=>{const c=Math.cos(a),s=Math.sin(a);return[x*c-y*s,x*s+y*c]};
const map=part=>{const m=new Map();for(const[x,y,c]of part)m.set(x+','+y,c);return m};
let MH=map(HEAD),MB=map(BODY),MT=map(TAIL),MX=null,SKIN=null;
/** wear one of the site's own skins: {g: rows of colours for every pixel of the site's sprite, leg, eye, add: hats and antlers} (null = Club).
    The puppet is cut from the same sprite, so a shirt pattern lands on the same pixels and then moves with the body */
function wear(k){const f=k?m=>{for(const[q,c]of m)if('WLPVBGgN'.includes(c)){const[x,y]=q.split(',').map(Number),v=k.g[(c==='L'?'L':'')+q]||k.g[q];if(v)m.set(q,c+v)}return m}:m=>m;MH=f(map(HEAD));MB=f(map(BODY));MT=f(map(TAIL));SKIN=k||null;MX=null;
 if(k){const dk=(h,q)=>'#'+hex(h).map(v=>Math.round(v*q).toString(16).padStart(2,'0')).join('');k.pal=Object.assign({},PAL,{W:k.leg,L:dk(k.leg,.8),D:dk(k.leg,.6),d:dk(k.leg,.7),g:k.g.hoof,E:k.eye,w:k.w});
  if(k.add&&k.add.length){MX=new Map();for(const[x,y,w,h,c]of k.add)for(let j=0;j<h;j++)for(let i=0;i<w;i++)MX.set((x+i)+','+(y+j),'x'+c)}}}
const FACE={happy:[],blink:[[26,7,'W'],[27,7,'W'],[26,8,'K'],[25,8,'K'],[27,8,'K']],joy:[[26,7,'K'],[27,7,'W'],[26,8,'W'],[25,8,'K'],[27,8,'K']],
 focus:[[25,6,'K'],[26,6,'K'],[27,6,'K'],[27,7,'W']],up:[[26,7,'w'],[27,6,'E'],[26,6,'E'],[27,7,'E'],[26,8,'W']],
 scream:[[26,7,'E'],[27,7,'E'],[26,6,'E'],[27,6,'w'],[26,8,'W'],[29,10,'M'],[30,10,'M'],[31,10,'M'],[28,11,'M'],[29,11,'M'],[30,11,'M'],[31,11,'M'],[28,12,'M'],[29,12,'T'],[30,12,'T'],[31,12,'M']],
 hurt:[[25,6,'K'],[26,7,'K'],[27,7,'W'],[25,8,'K'],[26,8,'W']]};
// put one part (a set of cells turning about a joint) into the grid
function stamp(buf,m,px,py,wx,wy,a,face){const c=Math.cos(-a),s=Math.sin(-a),R=22;
 for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){const u=x*c-y*s,v=x*s+y*c,X=Math.round(px+u),Y=Math.round(py+v);let ch=face&&face.get(X+','+Y);if(!ch)ch=m.get(X+','+Y);else if(ch==='W'&&SKIN)ch='W'+(SKIN.g[X+','+Y]||SKIN.leg);
  if(ch){const gx=Math.round(wx+x),gy=Math.round(wy+y);if(gx>0&&gy>0&&gx<N-1&&gy<N-1)buf[gy*N+gx]=ch}}}
function leg(buf,wx,wy,hip,knee,len,wch){const L1=3.4*len,L2=3.8*len,[ax,ay]=rot(0,L1,-hip),kx=wx+ax,ky=wy+ay,[bx,by]=rot(0,L2,-(hip+knee)),fx=kx+bx,fy=ky+by;
 const seg=(x0,y0,x1,y1,f)=>{const dx=x1-x0,dy=y1-y0,l2=dx*dx+dy*dy||1;for(let y=Math.floor(Math.min(y0,y1)-2);y<=Math.max(y0,y1)+2;y++)for(let x=Math.floor(Math.min(x0,x1)-2);x<=Math.max(x0,x1)+2;x++){
   const t=Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/l2)),d=Math.hypot(x-x0-dx*t,y-y0-dy*t);if(d<=1.02&&x>0&&y>0&&x<N-1&&y<N-1)buf[y*N+x]=f(t)}};
 seg(wx,wy,kx,ky,()=>wch);seg(kx,ky,fx,fy,t=>t>.72?'g':t>.45?(wch==='W'?'L':'D'):wch);return[fx,fy]}
// a group gets one outline around all of it, then goes over what is already there
function ink(out,buf){for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const i=y*N+x;if(buf[i])out[i]=buf[i];else if(buf[i-1]||buf[i+1]||buf[i-N]||buf[i+N])out[i]='K'}}
const PAL={W:'#eee8ea',L:'#b8b2cc',D:'#8f8aab',d:'#a9a3c0',R:'#ffe6bf',K:'#17132a',P:'#34344a',V:'#22223a',B:'#434360',G:'#ffd23f',g:'#dc9a14',E:'#17132a',w:'#ffffff',N:'#e58a9a',M:'#5a1226',T:'#e8697e'};
const REST={rot:0,neck:0,tail:0,sx:1,sy:1,fn:[0,0,1],ff:[0,0,1],bn:[0,0,1],bf:[0,0,1],face:'happy',flip:0};
/** draw a pose: returns {cv, foot} ; the body's middle is at (48,48) of cv, standing hooves end about 10.5 px below it */
const cv=document.createElement('canvas');cv.width=cv.height=N;const cx=cv.getContext('2d'),img=cx.createImageData(N,N);
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const CP={},warm=h=>'#'+hex(h).map((v,i)=>Math.round(v+([255,232,196][i]-v)*.34).toString(16).padStart(2,'0')).join('');
function draw(p,pal){const P=Object.assign({},REST,p),A=rad(P.rot),out=new Array(N*N),at=(x,y)=>{const[a,b]=rot((x-mid[0])*P.sx,(y-mid[1])*P.sy,A);return[C+a,C+b]};
 let b=new Array(N*N),xb=null;const feet={};
 for(const k of['bf','ff']){const[x,y]=at(...HIPS[k]);feet[k]=leg(b,x,y,rad(P[k][0])-A,rad(P[k][1]),(P[k][2]||1)*P.sy,'d')}ink(out,b);
 b=new Array(N*N);{const[x,y]=at(...rump);stamp(b,MT,rump[0],rump[1],x,y,A+rad(P.tail))}ink(out,b);
 b=new Array(N*N);
 if(P.sx!==1||P.sy!==1){for(let y=-14;y<=14;y++)for(let x=-14;x<=14;x++){const[a,q]=rot(x,y,-A),ch=MB.get(Math.round(mid[0]+a/P.sx)+','+Math.round(mid[1]+q/P.sy));if(ch)b[(C+y)*N+C+x]=ch}}
 else stamp(b,MB,mid[0],mid[1],C,C,A);
 for(const k of['bn','fn']){const[x,y]=at(...HIPS[k]);feet[k]=leg(b,x,y,rad(P[k][0])-A,rad(P[k][1]),(P[k][2]||1)*P.sy,'W')}
 {const[x,y]=at(...neck),f=new Map((FACE[P.face]||[]).map(([X,Y,c])=>[X+','+Y,c]));stamp(b,MH,neck[0],neck[1],x,y,A+rad(P.neck),f);if(MX&&!pal){xb=new Array(N*N);stamp(xb,MX,neck[0],neck[1],x,y,A+rad(P.neck))}}
 ink(out,b);if(xb)for(let i=0;i<N*N;i++)if(xb[i])out[i]=xb[i];
 // evening light: a warm edge on the side of the sun (low, to the right), cool underneath
 const D=img.data,pl=pal||(SKIN?SKIN.pal:PAL),own={};D.fill(0);
 for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){let c=out[y*N+x],h=null;if(!c)continue;if(c.length>1){if(!pal)h=c.slice(1);c=c[0]}const X=P.flip?N-1-x:x,sun=P.flip?-1:1;
  if(c==='W'||c==='L'){const r=out[y*N+x+sun],u=out[(y-1)*N+x];if(c==='W'&&(r==='K'||u==='K'&&((x+y)&1))){if(SKIN&&!pal)h=own[h||pl.W]||(own[h||pl.W]=warm(h||pl.W));else c='R'}}
  const q=h||pl[c]||'#ff00ff',v=CP[q]||(CP[q]=hex(q)),i=(y*N+X)*4;D[i]=v[0];D[i+1]=v[1];D[i+2]=v[2];D[i+3]=255}
 cx.putImageData(img,0,0);const F={};for(const k in feet)F[k]=[(P.flip?N-1-feet[k][0]:feet[k][0])-C,feet[k][1]-C];
 const hd=at(28,8),[hx,hy]=(()=>{const n=at(...neck),q=rot(28-neck[0],7-neck[1],A+rad(P.neck));return[n[0]+q[0],n[1]+q[1]]})();
 return{cv,feet:F,head:[(P.flip?N-1-hx:hx)-C,hy-C],N,C}}
const mixv=(a,b,t)=>typeof a==='number'?a+(b-a)*t:Array.isArray(a)?a.map((v,i)=>v+((b[i]??v)-v)*t):t<.5?a:b;
const blend=(a,b,t)=>{const o={};const A=Object.assign({},REST,a),B=Object.assign({},REST,b);for(const k in B)o[k]=mixv(A[k],B[k],t);o.face=t<.5?A.face:B.face;o.flip=t<.5?A.flip:B.flip;return o};
// a gallop: each leg swings and folds on its own beat, the back rocks a little
const gallop=ph=>{const s=(o)=>{const q=(ph+o)*Math.PI*2,h=Math.sin(q)*46,k=Math.max(0,Math.cos(q))*-70;return[h,k,1.08]};
 return{fn:s(0),ff:s(.13),bn:s(.55),bf:s(.68),rot:Math.sin(ph*Math.PI*2+.6)*5,neck:Math.sin(ph*Math.PI*2+2)*6,tail:28+Math.sin(ph*Math.PI*4)*8}};
return{draw,blend,gallop,wear,PAL,REST}})();
/* One long strip of football, left to right, never cut. The game's own eight levels (same names and points as the live game)
   each have their own light, crowd and size: a park pitch, a terrace, an old stand with a clock, two tiers at night, a
   European bowl, a World Cup final by day, the gala, the statue. The road (Ground.road) says which level starts where.
   One pixel grid for everything (unicorn included). Layers slide at their own speed when the camera moves. */
const Ground=(()=>{
const hsh=(i,s=0)=>{const x=Math.sin(i*127.1+s*311.7+11.3)*43758.5453;return x-Math.floor(x)};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16),bay=(x,y)=>BAY[(y&3)*4+(x&3)];
const SKY=['#1f2f47','#27394f','#32475a','#435a68','#5c6f76','#7d8480','#a29583','#c4a37f','#dfb07b','#f0c07f','#f8d391','#fde4ab'].map(hex);
const mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),ramp=(...h)=>{const c=h.map(hex);return Array.from({length:12},(_,i)=>{const q=i/11*(c.length-1),k=Math.min(c.length-2,q|0);return mixc(c[k],c[k+1],q-k)})};
const css=c=>'#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join(''),SH={},shade=(h,f,to='#0a0a1e')=>SH[h+f+to]||(SH[h+f+to]=css(mixc(hex(to),hex(h),f)));
const NAMES=['Sunday league','Non-league','Second tier','Top flight','Champions League','World Cup final',"Ballon d'Or",'Legend'],FROM=[0,30,75,140,220,310,400,500];
// per level: sky, sunlight (0 = none), stars, tint of hills and town, clouds [tint, tint strength, opacity], pitch [light, dark, line, far edge], mud, checked mowing
const LV=[{sky:SKY,sun:1,st:1,cl:[0,0,1],g:['#5b7f4b','#4c7044','#e6e6d2','#c7a45e'],mud:1},
 {sky:ramp('#2b2852','#4b3a70','#834f86','#c0647c','#ea8f70','#fcc489'),sun:.25,st:1.3,t:['#4a2f5c',.5],cl:['#d9718a',.45,.9],g:['#5d8a4d','#4b7845','#ecebdc','#d9867a'],mud:.4},
 {sky:ramp('#1c3a49','#27505f','#376877','#558690','#83a8a8','#b3c8be'),sun:0,st:0,t:['#3d626b',.62],cl:['#5f858c',.75,1],g:['#4a8a55','#3a7849','#eef0e4','#a5c7b4'],mud:0,rain:1},
 {sky:ramp('#0f0828','#1b0f42','#2f185f','#4e2480','#783694','#a4529a'),sun:0,st:2.6,t:['#1d0f3c',.8],cl:['#5a2d7c',.8,.45],g:['#3f9150','#2f7a46','#f4f4ec','#8fd09a'],mud:0,city:1},
 {sky:ramp('#01030c','#040920','#081438','#0d2358','#153a80','#2558a8'),sun:0,st:3.4,t:['#050b24',.9],cl:['#0d2358',.9,.25],g:['#2f7d58','#216847','#eaf4ff','#7fc3d8'],mud:0,chk:1},
 {sky:ramp('#2273c2','#3a8bd6','#58a4e6','#80bff0','#add9f6','#dff2fa'),sun:0,st:0,t:['#a3c8e0',.62],cl:['#ffffff',.92,1],g:['#5fb64e','#48a043','#ffffff','#b5e08a'],mud:0,chk:1,day:1},
 {sky:ramp('#0c0306','#16060b','#220910'),sun:0,st:0,t:['#160509',.97],cl:['#160509',1,0],g:['#a01c2c','#8c1524','#e8b84a','#d8574a'],mud:0,hall:1},
 {sky:ramp('#6d4f86','#a86a8c','#df8f7e','#f7b975','#fddc94','#fff4cc'),sun:1.5,st:.5,t:['#c98566',.4],cl:['#ffd9a0',.5,1],g:['#79a04c','#668f45','#fff6dc','#ffd77e'],mud:0,chk:1}];
// small signwriter's letters, 3x5
const F35={A:[2,5,7,5,5],B:[6,5,6,5,6],C:[3,4,4,4,3],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[3,4,5,5,3],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,2],K:[5,5,6,5,5],L:[4,4,4,4,7],M:[17,27,21,17,17],N:[9,13,11,9,9],O:[2,5,5,5,2],P:[6,5,6,4,4],Q:[2,5,5,6,3],R:[6,5,6,5,5],S:[3,4,2,1,6],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[17,17,21,27,17],X:[5,5,2,5,5],Y:[5,5,2,2,2],Z:[7,1,2,4,7],'&':[2,5,2,5,3],'.':[0,0,0,0,2],"'":[2,2,0,0,0],' ':[0,0,0,0,0],'1':[2,6,2,2,7],'0':[7,5,5,5,7],'-':[0,0,7,0,0]};
const gw=c=>c==='M'||c==='W'?5:c==='N'?4:c==='.'||c==="'"?2:3;
const say=s=>(SAY[s]||s).normalize('NFD').replace(/[\u0300\u0302\u0303\u0327]/g,'');   // only the acute accent is drawn
const txt=(g,s,x,y,c,k=1)=>{g.fillStyle=c;for(const ch of say(s)){if(ch==='\u0301'){g.fillRect(x-2*k,y-2*k,k,k);continue}const m=F35[ch]||F35[' '],n=gw(ch);m.forEach((r,j)=>{for(let i=0;i<n;i++)if(r&(ch==='.'||ch==="'"?(2>>i):(1<<(n-1-i))))g.fillRect(x+i*k,y+j*k,k,k)});x+=(n+1)*k}return x};
const tw=s=>[...say(s)].reduce((a,c)=>c==='\u0301'?a:a+gw(c)+1,-1);
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);const g=c.getContext('2d');g.imageSmoothingEnabled=false;return[c,g]};
let W=0,H=0,foot=0,hz=0,top=0,L={},small=false,cam=0;                // foot: the unicorn's line; top: where the pitch begins; hz: vanishing line
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x|0,y|0,w|0,h|0)};
// dithered glow: single light pixels, denser towards the middle (never a soft blur)
const glow=(g,x,y,r,c,k=1)=>{g.fillStyle=c;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=Math.hypot(i,j)/r;if(d<1&&(1-d)*(1-d)*k>bay(x+i&3,y+j&3))g.fillRect(x+i,y+j,1,1)}};

function sky(n){const V=LV[n],h=top+4,[c,g]=mk(W,h),im=g.createImageData(W,h),sx=W*(small?.7:.6),sy=n===7?top-52:top-34,SK=V.sky,gl=V.sun;
 for(let y=0;y<h;y++)for(let x=0;x<W;x++){const t=y/(top-24),d=Math.hypot((x-sx)*.72,(y-sy)*1.25);
  let f=Math.pow(Math.min(1,t),n?1.15:1.55)*(n?10.4-gl*2:8.6)+gl*(3.6*Math.exp(-d*d/(2*34*34))+1.5*Math.exp(-d/95));f=Math.max(0,Math.min(10.99,f));
  const i=Math.floor(f),q=SK[f-i>bay(x,y)?i+1:i],p=(y*W+x)*4;im.data[p]=q[0];im.data[p+1]=q[1];im.data[p+2]=q[2];im.data[p+3]=255}
 g.putImageData(im,0,0);
 for(let i=0;i<(small?16:46)*V.st;i++){const x=hsh(i,1)*W,y=hsh(i,2)*h*(n>2?.6:.34);R(g,x,y,1,1,hsh(i,3)>.6?'#dfe4ee':'#7f8fa8')}
 if(n===0||n===7){const r=n?15:8;for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r-2)R(g,sx+x,sy+y,1,1,y>3&&(y&1)?'#fbd796':'#fff3cf')}
 if(n===5){const mx=W*(small?.8:.87)|0,my=26;for(let y=-10;y<=10;y++)for(let x=-10;x<=10;x++)if(x*x+y*y<=97)R(g,mx+x,my+y,1,1,'#fffbe0');glow(g,mx,my,34,'#fffbe0',.7)}
 if(n===3){const mx=W*(small?.16:.13)|0,my=34;for(let y=-9;y<=9;y++)for(let x=-9;x<=9;x++)if(x*x+y*y<=72&&(x+4)**2+(y+2)**2>50)R(g,mx+x,my+y,1,1,(x+y)&1||x>4?'#f4ecd2':'#d9d3c4');glow(g,mx+3,my,20,'#cfd3dc',.16)}
 return c}
const tint=(src,t)=>{if(!t||!t[1])return src;const[c,g]=mk(src.width,src.height);g.drawImage(src,0,0);g.globalCompositeOperation='source-atop';g.globalAlpha=t[1];g.fillStyle=t[0];g.fillRect(0,0,c.width,c.height);return c};
// everything behind the ground at one level, made once when it is needed
const V0={};function view(n){if(V0[n])return V0[n];const V=LV[n],o={sky:sky(n)};if(!V.hall){o.cl=tint(L.cl,V.cl);o.far=tint(L.far,V.t);o.town=tint(L.town,V.t);o.trees=tint(L.trees,V.t);
  if(n===3||n===4){const g=o.town.getContext('2d');for(const[x,y]of L.wins)if((x*7+y)%3)R(g,x,y,1,2,'#ffc97a')}
  if(V.city){const[c,g]=mk(o.town.width,H),b=top-6;let x=-6,k=0;while(x<c.width){k++;const w=16+hsh(k,140)*20|0,h=74+hsh(k,141)*68|0;R(g,x,b-h,w,h+6,k%3?'#1c1140':'#241650');R(g,x,b-h,1,h,'#4a2f7c');if(k%4===1)R(g,x+(w>>1),b-h-12,1,12,'#4a2f7c');for(let wy=b-h+4;wy<b-8;wy+=5)for(let wx=x+3;wx<x+w-3;wx+=4)if(hsh(wx*3+wy,142)>.6)R(g,wx,wy,2,2,hsh(wx+wy,143)>.8?'#ff9ad0':'#ffcf7d');x+=w+hsh(k,144)*12|0}g.drawImage(o.town,0,0);o.town=c}}
 return V0[n]=o}
// long thin winter cloud: cool on top, lit from below
function clouds(){const w=Math.max(W,320)*2,h=top,[c,g]=mk(w,h);const n=small?9:15;
 for(let k=0;k<n;k++){const cx=hsh(k,5)*w,cy=h*(.12+.62*hsh(k,6)),len=40+hsh(k,7)*110,low=cy/h;
  for(let r=0;r<5;r++){const e=Math.abs(r-2)/2.6,l=len*(1-e*e*.8)*(.7+.3*hsh(k*9+r,8));let x=cx-l/2+hsh(k+r,9)*14;
   while(x<cx+l/2){const run=5+hsh(x|0,r+k)*22;R(g,x,cy+r,run,1,r>=3?(low>.45?'#f3bf86':'#b99a86'):r===2?(low>.45?'#c89d84':'#7f7f84'):(low>.45?'#93898a':'#566a78'));x+=run+(hsh(x|0,k)*(r===2?2:7)|0)}}}
 return c}
const ridge=(x,s,a)=>Math.sin(x*.011+s)*a+Math.sin(x*.027+s*2.3)*a*.45+Math.sin(x*.07+s)*a*.12;
function far(){const w=W+420,[c,g]=mk(w,H),b=top-24;
 for(let x=0;x<w;x++){const y=b-12-ridge(x,1.2,7)|0;R(g,x,y,1,top-y+2,'#9c8f86');if(x&1)R(g,x,y,1,1,'#c7a98a')}
 // the big stadium on the hill: where all this is going
 const sx=(W*(small?.19:.2))|0,sy=b-14,s=small?.8:1,wd=34*s|0;
 glow(g,sx,sy-10,46*s|0,'#ffe9b4',.55);
 for(let i=-wd;i<=wd;i++){const e=1-(i/wd)*(i/wd),y=sy-5-9*Math.sqrt(e)*s|0;R(g,sx+i,y,1,sy+9-y,'#6f6a74');R(g,sx+i,y,1,1,'#b9a493');if(e>.12&&i%3!==0)R(g,sx+i,sy-3,1,2,'#ffe7a6')}
 for(let i=-wd;i<=wd;i+=1){const y=sy-9-16*Math.sqrt(1-(i/wd)*(i/wd))*s|0;R(g,sx+i,y,1,1,'#7d7680')}
 for(const m of[-wd-3,-wd*.45,wd*.45,wd+3]){R(g,sx+m,sy-27*s,1,32*s,'#5f5c68');R(g,sx+m-2,sy-30*s,5,3,'#fff6d6')}
 L.stad=[sx,sy];
 for(let x=0;x<w;x++){const y=b-3-ridge(x,4.1,4)|0;R(g,x,y,1,top-y+2,'#827b7c')}
 return c}
function town(){const w=W+700,[c,g]=mk(w,H),b=top-6;L.smoke=[];L.win=[];L.wins=[];let x=-4,k=0;
 const spire=(W*(small?.62:.9))|0;
 while(x<w){k++;const hw=7+hsh(k,11)*8|0,hh=7+hsh(k,12)*8|0,y=b-hh,col=['#5f5a66','#69606a','#57535f','#6e646a'][k%4],roof=['#4a4654','#524a56','#454250'][k%3];
  if(hsh(k,13)>.86){x+=5+hsh(k,14)*10|0;continue}
  R(g,x,y,hw,hh+8,col);for(let r=0;r<(hw>>1);r++)R(g,x+r,y-1-(r*.7|0),hw-r*2,1,roof);R(g,x+hw-1,y,1,hh,'#a98a7a');
  for(let r=0;r<(hw>>1);r++)R(g,x+hw-1-r,y-1-(r*.7|0),1,1,'#c79c80');
  if(hsh(k,15)>.45){const cx=x+2+(hsh(k,16)*(hw-4)|0);R(g,cx,y-6-(hw>>2),2,6,'#4a4552');if(hsh(k,17)>.5)L.smoke.push([cx,y-8-(hw>>2),k])}
  for(let wy=y+2;wy<b-2;wy+=4)for(let wx=x+1;wx<x+hw-2;wx+=3)if(hsh(wx*7+wy,18)>.62){R(g,wx,wy,1,2,'#ffd384');L.wins.push([wx,wy]);if(hsh(wx+wy*3,19)>.86)L.win.push([wx,wy])}
  x+=hw+(hsh(k,20)>.7?2:0)}
 for(const px of[spire,spire+W*.9|0]){R(g,px-4,b-24,9,26,'#565260');R(g,px+4,b-24,1,24,'#c49b80');for(let r=0;r<17;r++){const q=Math.max(0,4-(r*.27|0));R(g,px-q,b-25-r,q*2+1,1,'#4a4754');R(g,px+q,b-25-r,1,1,'#b98f7a')}R(g,px,b-45,1,4,'#4a4754');R(g,px-1,b-44,3,1,'#4a4754');R(g,px-1,b-19,3,4,'#ffe0a0')}
 L.track=b+1;return c}
function tree(g,x,y,len,a,d,c,s){if(d<0||len<1.4)return;let X=x,Y=y;const n=Math.ceil(len);for(let i=0;i<n;i++){R(g,Math.round(X),Math.round(Y),d>4?2:1,1,c);X+=Math.sin(a);Y-=Math.cos(a)}
 const k=2+(hsh(s,30)>.72?1:0);for(let i=0;i<k;i++)tree(g,X,Y,len*(.66+.18*hsh(s+i,31)),a+(i-(k-1)/2)*(.75+.35*hsh(s+i,32))+(hsh(s,33)-.5)*.3,d-1,c,s*2.3+i*7.7+1)}
function trees(){const w=W+1300,[c,g]=mk(w,H),b=top+1;
 for(let x=0;x<w;x++){const y=b-6-Math.abs(ridge(x*2.3,2.2,3))-hsh(x,40)*2|0;R(g,x,y,1,b-y+3,'#3f424b');if(hsh(x,41)>.6)R(g,x,y,1,1,'#7a6a66')}
 let k=0;for(let x=10;x<w;x+=26+hsh(k,42)*52,k++){const m=((x%(W||1))/W);if(!small&&x<W&&m>.3&&m<.66&&hsh(k,46)>.3)continue;if(hsh(k,43)>.42)tree(g,x|0,b-3,8+hsh(k,44)*4,(hsh(k,45)-.5)*.2,6,hsh(k,47)>.5?'#3b3c46':'#474550',k+3);
  else{const th=20+hsh(k,48)*16|0;for(let r=0;r<th;r++){const q=Math.max(0,Math.min(4,(r*.28)+hsh(r+k*9,49)*1.6))|0;R(g,x-q,b-th+r,q*2+1,1,'#323a42');R(g,x+q,b-th+r,1,1,r%3?'#5a4f50':'#8a6c5c')}}}
 return c}
const COAT=['#7a3b3a','#33506b','#c9a24a','#40604a','#6b4a6b','#a8a39a','#2f3850','#8c5a3a'],SKIN=['#e2ab86','#b67a55','#7a4d36','#f0c4a0'];
function fan(g,x,y,s,up){const c=COAT[hsh(s,50)*8|0],k=SKIN[hsh(s,51)*4|0];R(g,x,y-up,2,2,k);if(hsh(s,52)>.35)R(g,x,y-1-up,2,1,hsh(s,53)>.5?'#e8dcc0':c);R(g,x-1,y+2-up,4,3,c);R(g,x+2,y+2-up,1,3,'#e0a37a');if(hsh(s,54)>.72)R(g,x-1,y+2-up,4,1,'#f2c230');if(up>1){R(g,x-2,y-1-up,1,3,c);R(g,x+3,y-1-up,1,3,c)}}
const BOARDS=[["PIES & PEAS",'#9a3f34','#f6e6c4'],["THE FOX INN",'#2f5a48','#f3dca4'],["CAR WASH",'#33547d','#e8eef0'],["BOOTS MENDED",'#d8c79a','#5a3a2c'],["TILES",'#6a3f5c','#f3dcc4'],["CURRY HOUSE",'#c07a30','#2c2030'],["SCRAP METAL",'#59606a','#f0e2c0'],["MINICABS",'#e0b93e','#2a2434']];
let road=[{s:0,x:0}];const T0={};
/** a stand as you see it from the pitch: rows of people going up and back (each row further away, so smaller and narrower), stairs
    running up between the blocks, tunnel mouths, and the roof seen from underneath with its beams coming towards you.
    o: tiers (rows in each), cols(block,row) the crowd's colours, dens, bend (ends rising towards you), ins (narrower at the back),
    blocks, seat, wall, led, roof: 'old' (posts, name board, gable), 'cant' (hanging roof), up: crowd on its feet */
function stand(g,x,wd,o){const mx=x+wd/2,hw=wd/2,b=top-12,n=o.tiers.reduce((a,c)=>a+c,0),ins=o.ins??.09,bend=o.bend||0,bl=o.blocks||Math.max(2,Math.round(wd/54)),nt=o.shadeTo||'#0a0a1e';
 let y=b,d=0;const W2=()=>hw*(1-ins*d/n),lift=u=>Math.round(bend*u*u*(.55+.45*d/n));
 const span=(yy,h,c,ext=0)=>{const w=W2()+ext;if(!bend){R(g,mx-w,yy,w*2,h,c);return}for(let i=Math.floor(-w);i<w;i++)R(g,mx+i,yy-lift(i/w),1,h,typeof c==='function'?c(i,w):c)};
 if(bend)span(y,12,shade(o.wall||'#4a4d5c',.7));span(y-5,6,o.wall||'#4a4d5c');span(y-6,1,o.rail||'#c9c3bd');y-=6;let row=0;
 o.tiers.forEach((rows,ti)=>{if(ti){ // the front edge of an upper tier: overhang, shadow under it, a band of lights
   y-=3;span(y,4,shade('#14141f',1));y-=6;span(y,6,o.led?o.led[0]:'#3a3d4c',2);span(y,1,o.edge||'#9aa0b8',2);
   if(o.led)for(let q=x+10,k=0;q+tw(o.led[2][k%o.led[2].length])<x+wd-8;k++){const t=o.led[2][k%o.led[2].length];if(!bend||Math.abs((q-mx)/hw)<.55)txt(g,t,q,y+1-lift((q+tw(t)/2-mx)/hw),o.led[1]);q+=tw(t)+16}}
  const mouth=rows>4?1:-9;
  for(let r=0;r<rows;r++){const h=Math.max(3,Math.round(6-d*.24)),sp=h>4?5:h>3?4:3,f=(o.light??1)*(1-.42*r/rows-(ti<o.tiers.length-1&&r>rows-3?.16:0));y-=h;const w=W2();
   span(y,h,shade(o.seat||'#5a5f78',.55*f,nt));span(y+h-1,1,shade(o.step||'#9a96a0',.62*f,nt));
   for(let i=-w+3;i<w-3;i+=sp){const u=i/w,q=(u+1)/2*bl,bk=Math.floor(q),e=Math.abs(q-Math.round(q))*w*2/bl;const X=mx+i+((r&1)?1:0),Y=y-lift(u);if(e<2.4&&Math.round(q)>0&&Math.round(q)<bl)continue;
    const hs=hsh(Math.round(i)+r*37+ti*111+x*.13,150);if(hs>(o.dens??.86)){if(o.tip)R(g,X,Y+1,sp-2,h-2,shade(o.tip,.8*f,nt));continue}
    const P=o.cols(bk,row,u),c=shade(P[hsh(i+r*13,151+ti)*P.length|0],f,nt),k=shade(SKIN[hsh(i*3+r,152)*4|0],f,nt),j=o.up&&hsh(bk*3+(i|0),153)>.35?2:0;
    R(g,X,Y-j+(h>4?0:0),2,h>4?2:1,k);R(g,X-(h>4?1:0),Y-j+(h>4?2:1),h>4?4:3,Math.max(1,h-(h>4?3:2))+(j?1:0),c);if(j&&h>3){R(g,X-1,Y-j-1,1,2,k);R(g,X+2,Y-j-1,1,2,k)}}
   // stairs between the blocks, leaning in as they climb
   for(let q=1;q<bl;q++){const u=q/bl*2-1,X=mx+u*w,Y=y-lift(u);R(g,X-1,Y,3,h,shade('#a7a3ac',.75*f,nt));R(g,X-1,Y,3,1,shade('#5d5a68',f,nt))}
   if(r===mouth+1)for(let q=0;q<bl;q++)if((q+ti)&1||bl<4){const u=(q+.5)/bl*2-1,X=mx+u*w|0,Y=y-lift(u);R(g,X-5,Y,10,h+4,shade('#b5b0b5',.8*f,nt));R(g,X-4,Y+1,8,h+3,'#1d1a28');R(g,X-4,Y+1,8,2,'#0f0d18');R(g,X-1,Y+h+1,2,3,shade('#e2ab86',.55,nt))}
   // the sloping end walls
   {const u=1;R(g,mx-w-2,y-lift(u),3,h+1,shade('#b9b4b8',.8*(o.light??1),nt));R(g,mx+w-1,y-lift(u),3,h+1,shade('#8d8993',.8*(o.light??1),nt))}
   d++;row++}});
 const w0=W2();
 if(o.roof==='old'){ // posts in front of the crowd, a dark underside, the name board, a gable with the clock
  y-=5;span(y,5,'#1b1a25');const hr=o.big?9:6,wf=hw+5;for(let q=0;q<hr;q++){const w=w0+(wf-w0)*(1-q/hr);R(g,mx-wf+(wf-w0)*0,y-hr+q,wf*2,1,q<1?'#2c2935':'#211f2b')}
  for(let q=-6;q<=6;q++){const a=mx+q/6*w0,c=mx+q/6*wf;for(let e=0;e<hr;e++)R(g,a+(c-a)*(1-e/hr),y-hr+e,1,1,'#4b4555')}
  y-=hr;const bh=o.big?11:9;R(g,mx-wf-2,y-bh,wf*2+4,bh,o.fas||'#7a3b36');R(g,mx-wf-2,y-bh,wf*2+4,1,o.hi||'#d99a78');R(g,mx-wf-2,y-1,wf*2+4,1,'#1a1722');
  if(o.name){const t=tw(o.name);R(g,mx-t/2-6,y-bh+1,t+12,bh-2,'#efe4c6');txt(g,o.name,mx-(t>>1),y-bh+(o.big?3:2),'#4a2430')}
  for(let q=0;q<=(o.posts||4);q++){const X=mx-hw+3+(wd-8)*q/(o.posts||4);R(g,X,y,2,b-y-3,'#6d6a78');R(g,X+1,y,1,b-y-3,'#d6b69a')}
  y-=bh;if(o.gable){const gh=o.gable;for(let q=0;q<gh;q++){const w=(wf+2)*(1-q/gh*.86);R(g,mx-w,y-1-q,w*2,1,q%3===2?shade(o.fas2||'#8a4a38',.75):(o.fas2||'#8a4a38'));R(g,mx-w,y-1-q,2,1,o.hi||'#d99a78');R(g,mx+w-2,y-1-q,2,1,o.hi||'#d99a78')}
   const cy=y-gh*.5-6|0;R(g,mx-7,cy-2,15,15,'#2a2430');R(g,mx-6,cy-1,13,13,'#fbf3da');R(g,mx,cy+1,1,5,'#1d1a2b');R(g,mx,cy+5,4,1,'#1d1a2b');for(const[a,q]of[[0,0],[5,5],[-5,5],[0,10]])R(g,mx+a,cy+q,1,1,'#1d1a2b');y-=gh}}
 else if(o.roof==='cant'){ // lit boxes at the back, then the underside with its beams, and the bright front edge with the lamps
  y-=5;span(y,5,'#12111c');span(y+1,3,(i)=>((i+900)%9)<6?(o.box||'#ffd68c'):'#12111c');const hr=o.deep||12,wf=hw+(o.over??3);
  for(let i=Math.floor(-wf);i<wf;i++){const u=i/wf,l=lift(u);const y1=y-l,y0=y-hr-Math.round(bend*u*u*1.25);for(let q=y0;q<y1;q++){const e=(q-y0)/(y1-y0||1);R(g,mx+i,q,1,1,shade(o.under||'#3c4260',.42+.4*(1-e),nt))}
   R(g,mx+i,y0-4,1,4,o.fas||'#c9d0e2');R(g,mx+i,y0-4,1,1,o.hi||'#ffffff');R(g,mx+i,y0,1,1,'#0c0c18');if(((i+900)%12)<7)R(g,mx+i,y0+1,1,2,o.lamp||'#fffbe2')}
  const nb=bl*2;for(let q=0;q<=nb;q++){const u=q/nb*2-1,a=mx+u*w0,c=mx+u*wf,y1=y-Math.round(bend*u*u),y0=y-hr+3-Math.round(bend*u*u*1.25);for(let e=0;e<=1;e+=1/(hr*1.5))R(g,a+(c-a)*e,y1+(y0-y1)*e,q%2?1:2,1,o.beam||'#7d86ad')}
  y-=hr+4}
 return y}
const NEWG='NEW GAME AT MIDNIGHT';
const LED=['UNICORNER','ROSCO',NEWG,'STABLE HAND','HOW RARE','MILLIONS','SCREAMER','IN OR OUT'];
const NAT=[['#1f8a4c','#fbf6e8','#c8373a'],['#f2c230','#f2c230','#2f5fc0'],['#2f4fb0','#fbf6e8','#c8373a'],['#22202a','#c8373a','#f2c230'],['#7cc0ee','#fbf6e8','#7cc0ee'],['#f08a2c','#f08a2c','#fbf6e8']];
/** one level's strip, which repeats: A, and B with the crowd on its feet */
function tile(n){if(T0[n])return T0[n];const t={n,flags:[],flash:[],warm:[],bulbs:[],lamps:[],smoke:[],rail:[],scr:[],beams:[],spin:[]},s=small,b=top;
 const w=t.w=[s?560:W+620,s?330:600,s?320:560,s?300:560,s?320:640,s?330:660,s?260:480,s?300:620][n];
 const paint=up=>{const[c,g]=mk(w,H),first=!up,F=(...a)=>first&&t.flags.push(a);
  const pylon=(x,h2)=>{for(let y=b-h2;y<b+1;y++){R(g,x,y,1,1,'#4d4b59');R(g,x+5,y,1,1,'#8f7a72');const q=(b-y)%10;R(g,x+(q<5?q:10-q)|0,y,1,1,'#5d5a68')}R(g,x-7,b-h2-10,20,11,'#3a3846');for(let r=0;r<2;r++)for(let i=0;i<4;i++)R(g,x-5+i*5,b-h2-8+r*5,3,3,'#fffbe2');if(first)t.lamps.push([x+3,b-h2-5])};
  const boards=(list,x=6)=>{for(let q=0;q<w;q++){R(g,q,b-12,1,1,'#d8cfbb');if(q%14===0)R(g,q,b-12,1,13,'#b7ab98')}for(let i=0;;i++){const[m,bg,fg]=list[i%list.length],q=tw(m)+8;if(x+q>w-3)break;R(g,x,b-9,q,10,bg);R(g,x,b-9,q,1,'#ffffff55');R(g,x,b-1,q,1,'#1d1a2b66');txt(g,m,x+4,b-7,fg);x+=q+6+(hsh(i,66)*14|0)}};
  const led=(cs)=>{R(g,0,b-11,w,12,'#070a14');R(g,0,b-11,w,1,'#8f98b5');R(g,0,b,w,1,'#1d2233');for(let i=0,x=8;;i++){const m=LED[(i+n)%8],q=tw(m);if(x+q>w-4)break;txt(g,m,x,b-7,cs[i%cs.length]);x+=q+9;R(g,x-5,b-5,1,1,'#fff')}};
  if(n===0){ // a park pitch: houses, the tea van, a tree or two, the clubhouse with its lights on. Nobody has a seat
   const houses=(x,k)=>{for(let i=0;i<k;i++){const X=x+i*26,y=b-30,c=['#7d4a40','#8a5548','#74453f'][i%3];R(g,X,y,26,31,c);for(let r=2;r<30;r+=4)R(g,X+(r%8?2:8),y+r,5,1,shade(c,.86));for(let r=0;r<9;r++)R(g,X,y-1-r,26,1,r&1?'#3f3b49':'#464252');R(g,X,y-10,26,1,'#c79c80');R(g,X+19,y-17,5,9,'#6b3d38');R(g,X+18,y-18,7,1,'#d59a78');R(g,X+25,y,1,31,'#5d3636');
     for(const[wx,wy]of[[4,4],[15,4],[15,17]]){const on=hsh(X+wx+wy,160)>.35;R(g,X+wx-1,y+wy-1,8,8,'#d9c7a4');R(g,X+wx,y+wy,6,6,on?'#ffd384':'#33384a');R(g,X+wx+3,y+wy,1,6,'#d9c7a4')}R(g,X+4,y+16,7,15,['#2f5a48','#33547d','#8a2f33'][i%3]);if(first&&i%2===0)t.smoke.push([X+21,y-20,i+x])}};
   const van=x=>{R(g,x,b-25,46,20,'#e9e0cc');R(g,x,b-25,46,2,'#fff8e6');R(g,x+46,b-19,9,14,'#e9e0cc');R(g,x+47,b-18,6,6,'#3a4660');R(g,x,b-10,55,3,'#b5483c');R(g,x+8,b-22,24,9,'#ffdc93');R(g,x+8,b-22,24,1,'#fff3cf');for(let i=0;i<28;i++)R(g,x+6+i,b-26,1,4,(i>>2)&1?'#fbf6e8':'#b5483c');R(g,x+7,b-13,26,2,'#c9b48e');fan(g,x+15,b-18,3,0);for(const q of[8,42]){R(g,x+q,b-6,7,6,'#1d1a24');R(g,x+q+2,b-4,3,2,'#8b8791')}txt(g,'TEA',x+34,b-22,'#8a2f33');if(first)t.warm.push([x+20,b+4,16])};
   const club=x=>{const wd=92,y0=b-34;R(g,x,y0,wd,36,'#5d3636');for(let r=0;r<36;r+=3)for(let i=(r/3&1)*3;i<wd;i+=6)R(g,x+i,y0+r,5,2,hsh(i+r*17,62)>.75?'#744441':'#683d3b');R(g,x+wd-1,y0,1,36,'#d59a78');
    for(let r=0;r<13;r++)R(g,x-5+r,y0-1-r,wd+10-r*2,1,r===12?'#a5836f':(r&1)?'#3a3744':'#423e4c');for(let i=0;i<26;i++)R(g,x+4+hsh(i,63)*(wd-8),y0-2-hsh(i,64)*8,2,1,'#565060');R(g,x+70,y0-22,6,12,'#5d3636');if(first)t.smoke.push([x+72,y0-24,9]);
    const win=(X,wn)=>{R(g,X-1,y0+7,wn+2,13,'#2a2230');R(g,X,y0+8,wn,11,'#ffcf7d');R(g,X,y0+8,wn,3,'#ffe7ad');R(g,X+(wn>>1),y0+8,1,11,'#6b4a3a');R(g,X,y0+13,wn,1,'#6b4a3a');R(g,X-2,y0+20,wn+4,1,'#cdb79a');if(first)t.warm.push([X+(wn>>1),b+4,wn+7])};
    win(x+8,12);win(x+27,12);R(g,x+46,y0+9,10,26,'#2c3b4c');R(g,x+54,y0+22,1,2,'#f2c230');R(g,x+47,y0+10,8,6,'#ffd68c');R(g,x+63,y0+8,23,12,'#2a2230');R(g,x+64,y0+9,21,10,'#ffdc93');fan(g,x+72,y0+12,3,0);R(g,x+62,y0+20,25,2,'#d9c7a0');for(let i=0;i<25;i++)R(g,x+62+i,y0+5,1,3,(i>>2)&1?'#e9ddbd':'#a5433a');if(first)t.bulbs.push([x-2,y0+1,wd+4])};
   if(s){houses(-52,3);van(40);club(W-64);tree(g,W+44,b-2,12,.05,6,'#2b2a34',8);houses(W+70,5);van(W+215);tree(g,W+300,b-2,12,-.05,6,'#2b2a34',21)}
   else{houses(-14,4);van(100);tree(g,W-150,b-2,13,.04,6,'#2b2a34',8);club(W-122);houses(W+20,6);tree(g,W+196,b-2,14,-.04,6,'#2b2a34',21);van(W+220);club(W+300);tree(g,W+420,b-2,13,.05,6,'#2b2a34',33);houses(W+440,6)}
   boards(BOARDS,s?6:10);if(first)for(let i=0;i<w/26;i++)t.rail.push([8+hsh(i,67)*(w-16)|0,b-17,i*13+5])}
  if(n===1){ // concrete steps with crush barriers, and one little wooden stand
   const cs=[['#2f5fa8','#e9ddbd','#2f5fa8','#c9a24a','#3a4058'],['#2f5fa8','#fbf6e8','#6a4660','#3a4058']],steps=(x,wd)=>{stand(g,x,wd,{tiers:[5],cols:k=>cs[k&1],dens:.72,seat:'#8d8694',step:'#d8c5bd',ins:.05,light:.95,wall:'#6f6877',up,shadeTo:'#2a1a34'});for(let i=x+16;i<x+wd-14;i+=30)for(const r of[0,1]){R(g,i+r*13,b-27-r*9,12,1,'#e8c36a');R(g,i+r*13,b-27-r*9,1,4,'#b08d48');R(g,i+r*13+11,b-27-r*9,1,4,'#b08d48')}};
   const hut=(x,wd,name)=>{const y=stand(g,x,wd,{tiers:[4],cols:k=>cs[k&1],dens:.86,seat:'#8a5a44',roof:'old',name,posts:4,fas:'#2f4f80',hi:'#f0b49a',ins:.06,up,shadeTo:'#1c1428'});R(g,x+8,y-15,1,15,'#8b8791');F(x+9,y-15,'#fbf6e8','#2f5fa8')};
   if(s){steps(4,104);pylon(118,62);hut(134,112,'THE COW SHED');pylon(256,62);steps(268,58)}else{steps(6,170);pylon(186,74);hut(204,150,'THE COW SHED');pylon(366,74);steps(384,206)}
   boards(BOARDS.slice(2).concat(BOARDS.slice(0,2)))}
  if(n===2){ // the old main stand: a proper roof, posts, the clock, all amber and black
   const cs=[['#e39a2e','#e39a2e','#26222c','#f6e8c4'],['#e39a2e','#f0b04a','#26222c']],big=(x,wd,name)=>{const y=stand(g,x,wd,{tiers:[8],cols:k=>cs[k&1],dens:.92,seat:'#8a6a34',tip:'#c9822a',roof:'old',big:1,name,gable:s?15:18,posts:s?3:5,fas:'#5c3a30',fas2:'#7c4a38',hi:'#d8b196',ins:.08,up,shadeTo:'#0c161c'});R(g,x+wd/2|0,y-14,1,15,'#aeb6b8');F((x+wd/2|0)+1,y-14,'#e39a2e','#26222c')};
   if(s){big(6,136,'THE KOP');pylon(152,132);big(166,144,'RIVERSIDE')}else{pylon(8,142);big(24,240,'MAIN STAND');pylon(276,142);big(294,250,'RIVERSIDE')}
   boards([['BAKERY','#6d5a26','#f6ecc8'],['TIMBER','#4f3328','#f3dcc4'],['ALE','#8a2430','#fbe8d0'],['MOTORS','#27506e','#e8f2f4'],['FISH BAR','#2f5a48','#f3e6c4']])}
  if(n===3){ // two tiers, hanging roof, red and white, lit from the roof edge
   const cs=[['#cf3a3a','#e4574a','#cf3a3a','#f6efe2'],['#f6efe2','#e8dccb','#cf3a3a'],['#cf3a3a','#b52f38','#e4574a']],wd=w-2;for(let k=0;k<1;k++){const x=1;stand(g,x,wd,{tiers:[7,6],cols:q=>cs[(q+k)%3],dens:.96,seat:'#7a2f3c',tip:'#a83a44',led:['#0d0a1e','#5fd4ff',['UNICORNER']],roof:'cant',fas:'#8f7fc4',hi:'#e6dcff',under:'#4a3f78',beam:'#8f80c8',deep:11,bend:s?6:9,ins:.03,over:0,up,light:1,shadeTo:'#120a28',blocks:s?6:10});if(first)for(let i=0;i<wd/12;i++)t.flash.push([x+hsh(i+x,120)*wd|0,b-22-hsh(i+x,121)*64|0,i*37+x])}
   led(['#5fd4ff','#ffd35a'])}
  if(n===4){ // the bowl on a European night: blue and white, the screen with the stars, beams into the sky
   const cs=[['#2450c4','#3a6ae0','#2450c4','#e8f0ff'],['#e8f0ff','#bcd2ff','#3a6ae0'],['#2450c4','#5fd4ff','#2450c4']],y=stand(g,1,w-2,{tiers:[7,1,8],cols:(q,r)=>r===7?['#ffe2a0','#fbf6e8']:((q*2+(r>>1))%5===0?cs[1]:cs[q%3===1?2:0]),dens:.98,seat:'#1c3478',led:['#050a20','#dfe9ff',['UNICORNER']],roof:'cant',fas:'#4f7fe0',hi:'#e6f2ff',under:'#24407c',beam:'#6f97e0',box:'#9fd0ff',deep:14,bend:s?8:13,ins:.03,over:0,up,shadeTo:'#030718',blocks:s?6:12});
   const sw=s?60:78,sh=s?34:42,sx=(w-sw>>1)+(s?0:-0),sy=b-(s?104:108);R(g,sx-2,sy-2,sw+4,sh+4,'#dfe9ff');R(g,sx,sy,sw,sh,'#0a1f66');for(let q=0;q<9;q++){const a=q/9*Math.PI*2,X=sx+sw/2+Math.cos(a)*sw*.24|0,Y=sy+sh/2+Math.sin(a)*sh*.34|0;R(g,X-1,Y,3,1,'#fff');R(g,X,Y-1,1,3,'#fff')}if(first){t.spin.push([sx+sw/2,sy+sh/2]);for(let i=0;i<w/6;i++)t.flash.push([hsh(i,120)*w|0,b-20-hsh(i,121)*88|0,i*37]);for(let i=0;i<(s?3:5);i++)t.beams.push([w*(i+.5)/(s?3:5)|0,y-6,i])}
   led(['#dfe9ff','#5fd4ff'])}
  if(n===5){ // the final, in daylight: three tiers, every country, flags all along the roof
   const y=stand(g,1,w-2,{tiers:[7,7,7],cols:q=>NAT[q%6],dens:.99,seat:'#8a8f9c',led:['#f2c230','#5b2a30',['WORLD CUP FINAL','THE FINAL']],edge:'#fff3b0',roof:'cant',fas:'#fbf6e8',hi:'#ffffff',under:'#8fa3b8',beam:'#dfe8ee',box:'#dff2fa',lamp:'#ffffff',deep:13,bend:s?8:12,ins:.03,over:0,up,light:1.08,shadeTo:'#3a4660',wall:'#c9d4da',step:'#e8e4dc',blocks:s?6:12});
   for(let i=0;i<w/(s?28:30)-1;i++){const x=12+i*(s?28:30),u=(x-w/2)/(w/2),Y=y-Math.round((s?8:12)*u*u*1.25);R(g,x,Y-16,1,17,'#6b7686');F(x+1,Y-16,NAT[i%6][0],NAT[i%6][2],NAT[i%6][1])}
   if(first)for(let i=0;i<w/16;i++)t.flash.push([hsh(i,120)*w|0,b-20-hsh(i,121)*96|0,i*37]);
   R(g,0,b-11,w,12,'#fbf6e8');R(g,0,b-11,w,1,'#c9b26a');for(let x=8,i=0;;i++){const m=['WORLD CUP FINAL','UNICORNER','ROSCO','HOW RARE','STABLE HAND'][i%5],q=tw(m);if(x+q>w-4)break;txt(g,m,x,b-7,['#c8373a','#1f6bb0','#1f8a4c'][i%3]);x+=q+14;R(g,x-9,b-6,3,3,'#f2c230')}}
  if(n===6){ // the gala: velvet from floor to ceiling, chandeliers, the golden ball in its light
   for(let x=0;x<w;x++){const f=.5+.5*Math.sin(x*2*Math.PI/20)+.14*Math.sin(x*2*Math.PI/7),c=['#3e0a16','#580f1e','#7a1628','#9c2034','#b92f40'];for(let y=0;y<b+1;y++){const v=f*3.2+.5-Math.abs(y/b-.62)*1.5,i=Math.max(0,Math.min(3.99,v))|0;R(g,x,y,1,1,c[v-i>bay(x,y)?i+1:i])}}
   for(let x=0;x<w;x++){const q=(x%40)/40,d=14+Math.sin(q*Math.PI)*12|0;R(g,x,0,1,d,'#4a0c1a');R(g,x,d-4,1,3,(x&3)?'#d9a441':'#ffe29a');if(x%3===0)R(g,x,d-1,1,3,'#b98328')}
   for(let x=0;x<w;x+=40){R(g,x-1,10,3,16,'#d9a441');R(g,x-2,24,5,3,'#ffe29a')}
   for(let x=s?30:60;x<w;x+=s?130:160){R(g,x,0,1,44,'#b98328');for(const q of[-12,-6,0,6,12]){const y=50-Math.abs(q)*.5|0;R(g,x+q,y,1,4,'#fbf6e8');R(g,x+q,y-2,1,2,'#fff3b0')}R(g,x-13,54,27,2,'#d9a441');R(g,x-7,56,15,2,'#b98328');R(g,x-1,58,3,3,'#ffe29a');glow(g,x,50,30,'#ffd68c',.5)}
   for(const x of s?[150]:[170,410]){for(let r=0;r<b-34;r++){const h=6+r*.16;for(let i=-h;i<h;i++)if(.34>bay(x+i&3,r&3))R(g,x+i,34+r,1,1,'#ffe9b04a')}R(g,x-15,b-24,30,25,'#1a0d16');R(g,x-17,b-26,34,3,'#d9a441');R(g,x-15,b-6,30,2,'#7a5520');R(g,x-6,b-30,12,4,'#b98328');R(g,x-3,b-34,6,5,'#d9a441');for(let j=-11;j<=11;j++)for(let i=-11;i<=11;i++){const q=i*i+j*j;if(q<=118)R(g,x+i,b-44+j,1,1,q>95?'#8a5a1c':(i+4)**2+(j+4)**2<9?'#fffbe0':(i-j)>9?'#b98328':((i+j+40)%7===0||(i-j+40)%7===0)?'#c99433':'#f2c230')}glow(g,x,b-44,26,'#ffe9a0',.45)}
   for(let x=10;x<w;x+=30){R(g,x,b-15,2,16,'#d9a441');R(g,x-1,b-17,4,3,'#ffe29a');for(let i=2;i<30;i++)R(g,x+i,b-13+Math.sin(i/30*Math.PI)*6|0,1,2,'#d8574a')}
   if(first)for(let i=0;i<w/18;i++)t.flash.push([hsh(i,120)*w|0,b-18-hsh(i,121)*8|0,i*37])}
  if(n===7){ // outside the ground, first light: the statue
   const cx=s?128:w*.5|0;for(let x=0;x<w;x++){const u=(x-w/2)/(w/2),y=b-(s?86:96)+(u*u*14|0);R(g,x,y,1,b-y+1,(x%22)<3?'#a8705e':(x%22)<4?'#7a4a4c':'#8f5a55');R(g,x,y,1,2,'#ffe0a0');R(g,x,y+7,1,1,'#c98f70');if((x%22)>7&&(x%22)<17)R(g,x,y+16,1,b-y-30,((x%22)===8||(x%22)===16)?'#c98f70':'#4a2c3a')}
   for(let x=22;x<w-10;x+=44){if(Math.abs(x-cx)<60)continue;R(g,x,b-58,11,34,(x/44&1)?'#2f3a78':'#f2c230');R(g,x+3,b-46,5,5,'#fbf6e8')}
   const st=Rig.draw({rot:-46,neck:14,fn:[84,-70],ff:[104,-88],bn:[10,0],bf:[-8,0],face:'joy',tail:-14},{W:'#f2c230',L:'#b98328',D:'#8a5a1c',d:'#a87424',R:'#fff3b0',K:'#4a2a14',P:'#c99433',V:'#a87424',B:'#d9a441',G:'#fff3b0',g:'#8a5a1c',E:'#4a2a14',w:'#fff3b0',N:'#b98328'}),k=2,ph=s?17:30,py=b-ph;glow(g,cx,py-30,60,'#fff3c4',.6);g.drawImage(st.cv,cx-st.C*k+6,py-59*k+1,st.N*k,st.N*k);
   R(g,cx-34,py,68,ph+1,'#cdbfae');R(g,cx-38,py-3,76,5,'#efe4d2');R(g,cx-38,b-4,76,5,'#a89684');const pq=py+(s?2:8);R(g,cx-24,pq,48,s?11:13,'#4a2a14');R(g,cx-23,pq+1,46,s?9:11,'#d9a441');txt(g,'LEGEND',cx-(tw('LEGEND')>>1),pq+(s?3:4),'#4a2a14');
   if(first)for(let i=0;i<w/16;i++){const x=6+hsh(i,67)*(w-12)|0;if(Math.abs(x-cx)>42)t.rail.push([x,b-10,i*13+5])}}
  return c};
 t.A=paint(0);t.B=n&&n<6?paint(1):t.A;return T0[n]=t}
/** the sign over the way in: the level's name in big letters */
const signs={};function sign(n){if(signs[n])return signs[n];const m=NAMES[n].toUpperCase(),w=tw(m)*2+16,[c,g]=mk(w+8,64),gold=n>4;R(g,2,4,3,60,'#8b8791');R(g,3,4,1,60,'#e6d6c0');R(g,w+3,4,3,60,'#8b8791');R(g,w+4,4,1,60,'#e6d6c0');R(g,0,2,w+8,20,'#14121f');R(g,1,3,w+6,18,gold?'#5b1c2a':'#1d2a4a');R(g,1,3,w+6,1,gold?'#ffe29a':'#9fc7e8');R(g,1,20,w+6,1,gold?'#ffe29a':'#9fc7e8');txt(g,m,12,7,gold?'#ffe29a':'#fbf6e8',2);return signs[n]=c}
// the pitch, drawn as real ground going away from you: mowing stripes, lines, mud and puddles all in perspective
for(const v of LV)v.gc=v.g.map(hex);const MUD=hex('#7b6a48'),PUD=[hex('#c49f7d'),hex('#8d9593'),hex('#6d828a')];let pIm=null,GX=[];
function pitch(g){const h=H-top;if(!pIm||pIm.width!==W||pIm.height!==h)pIm=g.createImageData(W,h);const D=pIm.data,dF=foot-hz,cx=W/2,n=N();
 const bd=road.map(r=>[r.x<=0?-1e9:(r.x-cx)/n+cx,LV[r.s]]).filter((b,i,a)=>!a[i+1]||a[i+1][0]>cam-W*2);
 for(let y=0;y<h;y++){const z=dF/(y+top-hz),Z=z*100,shade=1.06-.5*Math.pow(y/h,1.35),q=y/h;
  for(let x=0;x<W;x++){const X=(x-cx)*z+cx+cam,p=(y*W+x)*4;let V=bd[0][1];for(let q=1;q<bd.length;q++)if(X>=bd[q][0])V=bd[q][1];const[G1,G2,LINE,RIM]=V.gc;let c=((Math.floor((X+Z*.35)/52)+(V.chk?Math.floor(Math.log2(Z)*2.6):0))&1)?G1:G2,m=V.hall?shade*.96:shade;
   const n=hsh(Math.floor(X)+Math.floor(Z*1.7)*57,70);if(n>.9)m*=1.13;else if(n<.1)m*=.87;
   if(q<.22&&(1-q/.22)*.4>bay(x,y)&&n>.25)c=RIM;                                       // the low sun catching the far grass
   // worn, muddy strip along the middle, and puddles in it holding the sky
   const mu=Math.sin(X*.021)*.5+Math.sin(X*.057+1)*.3+Math.sin(X*.13)*.2,dz=Math.abs(Z-93)/17;if(V.mud&&mu>.2&&dz<1&&(mu-.15)*1.5*(1-dz)*V.mud>bay(x,y)){c=MUD}
   if(V.mud===1){const k=Math.floor((X+90)/260),e=((X-k*260-(small?150:118)-hsh(k,73)*40)/(18+hsh(k,74)*14))**2+((Z-(74+hsh(k,75)*9))/4.4)**2;if(e<1.35){const wob=.12*Math.sin(X*.4+Z);if(e+wob<1){c=PUD[e+wob>.74?2:((Z*1.4|0)&1)?0:1];m=1}else c=MUD}}
   const lz=Math.abs(Z-149);if(lz<2.2&&n>.12){c=LINE;m=.95}
   for(let q=0;q<GX.length;q++){const gx=X-GX[q];if(gx>-150&&gx<14){if((Math.abs(Z-126)<1.3||Math.abs(Z-88)<.9)&&gx>-62&&gx<2||Math.abs(gx+62)<1&&Z>88&&Z<126||Math.abs(gx)<1.4&&n>.08){c=LINE;m=.95}}}
   D[p]=c[0]*m;D[p+1]=c[1]*m;D[p+2]=c[2]*(m*.96+.05);D[p+3]=255}}
 g.putImageData(pIm,0,top)}
const X0=()=>W*(small?.36:.42);
function front(){const[c,g]=mk(W*2+500,H);
 // close to the camera, almost black: a bare branch, the wall of the dressing rooms, long grass
 const K='#141722';if(!small){tree(g,-6,H*.62,34,.62,7,K,5);tree(g,-8,H*.4,26,1.15,6,K,19);for(let y=0;y<H;y++)R(g,0,y,3+Math.sin(y*.07)*2+hsh(y,72)*2,1,K)}
 else{tree(g,-5,H*.5,17,.75,5,K,5)}
 return c}
const BL=[];function resize(w,h,sm){W=w;H=h;small=sm;foot=H-(sm?56:44);top=foot-(sm?44:36);hz=foot-108;L={spans:[],smoke2:[],bulbs:[],rail:[]};
 for(const k in V0)delete V0[k];for(const k in T0)delete T0[k];road=[{s:0,x:0}];L.cl=clouds();L.far=far();L.town=town();L.trees=trees();L.front=front();view(0);tile(0);BL.length=0;const n=sm?26:70;for(let i=0;i<n;i++)BL.push([hsh(i,80)*1.6,hsh(i,81),hsh(i,82)])}
const flag=(g,x,y,a,b,T,m)=>{for(let i=0;i<13;i++){const o=Math.round(Math.sin(T*.006-i*.55)*(i/7));if(m){R(g,x+i,y+o,1,3,a);R(g,x+i,y+3+o,1,3,m);R(g,x+i,y+6+o,1,3,b)}else{R(g,x+i,y+o,1,4,a);R(g,x+i,y+4+o,1,4,b)}}};
const smoke=(g,x,y,s,T,c)=>{for(let i=0;i<7;i++){const t=((T*.00016+i/7+s*.13)%1),r=1+t*3.4;const X=x+t*16+Math.sin(t*7+s)*2,Y=y-t*20;g.fillStyle=c;for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++)if(j*j+k*k<r*r&&(1-t)*.75>bay(X+k&3,Y+j&3))g.fillRect(X+k|0,Y+j|0,1,1)}};
/** back(g,T,o): everything behind the unicorn. o: cam, excite 0..1 (the crowd), a/b/f: the light goes from level a to level b (f 0..1) */
function layers(g,T,n){const V=LV[n],v=view(n);g.drawImage(v.sky,0,0);if(V.hall)return;
 const cw=v.cl.width,off=((T*.0013+cam*.02)%cw)|0,ga=g.globalAlpha;g.globalAlpha=ga*V.cl[2];g.drawImage(v.cl,-off,0);g.drawImage(v.cl,cw-off,0);g.globalAlpha=ga;
 const fx=-((cam*.05)%400|0),tx=-((cam*.13)%680|0),rx=-((cam*.27)%1280|0);
 g.drawImage(v.far,fx,0);if(n<2){for(const[x,y,s]of L.smoke)smoke(g,x+tx,y,s,T,n?'#a06f8a':'#a99a90')}g.drawImage(v.town,tx,0);
 if(n<4)g.drawImage(v.trees,rx,0)}
function back(g,T,o){cam=o.cam;const gs=o.goals||[],ex=o.excite||0,a=o.a||0,b=o.b??a,f=o.f??1,nN=N(),cn=Math.round(cam*nN);GX=gs.map(q=>q.x).filter(x=>x>cam-W&&x<cam+W*2);
 layers(g,T,f<1?a:b);if(f<1&&a!==b&&f>0){g.globalAlpha=f;layers(g,T,b);g.globalAlpha=1}
 const now=f<.5?a:b;
 if(now<2)for(let i=0;i<9;i++){const t=(T*.000018+.2)%1.3-.15,x=t*W+((i%5)*9-(i%2)*5),y=H*.2+Math.sin(T*.0005+i)*2+Math.abs(i-4)*3.4,q=Math.sin(T*.008+i*1.7)>0;R(g,x,y,1,1,'#22303f');R(g,x-2,y+(q?-1:1),2,1,'#22303f');R(g,x+1,y+(q?-1:1),2,1,'#22303f')}
 if(now<3)for(let k=0;k<3;k++){const y=top-7+k*3,s=T*.004*(k+1)+cam*.3,c=['#c9ab92','#c98a9a','#a9c4c2'][now];for(let x=0;x<W;x++){const v=.5+.5*Math.sin((x+s)*.035+k*2);if(v*.34>bay(x+k&3,y&3))R(g,x,y,1,1,c)}}
 // the grounds, one after the other along the road
 const lit=[];for(let i=0;i<road.length;i++){const r=road[i],r1=road[i+1]?road[i+1].x:1e9;if(r1<=cn-20||r.x>=cn+W+20)continue;const t=tile(r.s);
  for(let k=Math.max(0,Math.floor((cn-60-r.x)/t.w));r.x+k*t.w<Math.min(r1,cn+W+60);k++){const o0=r.x+k*t.w,l=Math.max(o0,cn),q=Math.min(o0+t.w,r1,cn+W),nx=o0-cn;const vis=x=>x+nx>-40&&x+nx<W+40&&o0+x<r1;
   for(const[x,y,p]of t.beams)if(vis(x)){const an=Math.sin(T*.0004+p*1.7)*.5;for(let e=0;e<y;e++){const X=x+nx+Math.sin(an)*e,Y=y-e,h=2+e*.09;for(let j=-h;j<h;j++)if((1-e/y)*.36>bay(X+j&3,Y&3))R(g,X+j,Y,1,1,'#a9cdff')}}
   if(q>l){if(ex<.12||t.A===t.B)g.drawImage(t.A,l-o0,0,q-l,H,l-cn,0,q-l,H);else for(let x=l;x<q;){const c=Math.floor((x-o0)/22),e=Math.min(q,o0+(c+1)*22),up=Math.sin(T*.013+c*1.9)>1-ex*1.7;g.drawImage(up?t.B:t.A,x-o0,0,e-x,H,x-cn,0,e-x,H);x=e}}
   for(const[x,y,c,d,m]of t.flags)if(vis(x))flag(g,x+nx,y,c,d,T,m);for(const[x,y,s]of t.smoke)if(vis(x))smoke(g,x+nx,y,s,T,'#b7a79c');
   for(const[x,y,s]of t.flash)if(vis(x)&&Math.sin(T*.0017*(1+hsh(s,122))+s)>.985-ex*.1){R(g,x+nx-1,y,3,1,'#fff');R(g,x+nx,y-1,1,3,'#fff')}
   for(const[x,y]of t.spin)if(vis(x)){const s=Math.floor(T/160)%9,A=s/9*Math.PI*2;R(g,x+nx-3,y-3,7,7,'#0a1f66');for(const[i,j]of[[0,-3],[0,-2],[-3,-1],[-2,-1],[-1,-1],[0,-1],[1,-1],[2,-1],[3,-1],[-2,0],[-1,0],[0,0],[1,0],[2,0],[-1,1],[0,1],[1,1],[-2,2],[-1,2],[1,2],[2,2]])R(g,x+nx+i,y+j,1,1,Math.floor(T/400)&1?'#fff':'#ffe29a')}
   for(const[x,y,n]of t.bulbs)for(let i=0;i<n;i+=5){const s=Math.round(Math.sin(i/n*Math.PI*4)**2*2),on=(Math.floor(T/420)+i/5)%4!==0;if(vis(x+i))R(g,x+nx+i,y+s,2,2,on?['#ffcf5c','#ff7d5e','#8fd0a0','#8bc7e8'][(i/5)%4]:'#4a4350')}
   for(const[x,y,s]of t.rail)if(vis(x)){const hop=ex*(1+hsh(s,56)*3)*Math.abs(Math.sin(T*.012+s))+(Math.sin(T*.0016+s*2)>.95?1:0);fan(g,x+nx,y,s,Math.round(hop))}
   for(const[x,y,w]of t.warm)if(vis(x))lit.push(['w',x+nx,y,w]);for(const[x,y]of t.lamps)if(vis(x))lit.push(['l',x+nx,y])}
  if(i&&r.x<cn+W&&r.x+190>cn){const s=sign(r.s);g.drawImage(s,r.x-cn+4,top-(r.s>5?60:62))}}
 if(road[0].s===0){const X=(small?W*.7:W*.683)-cn;if(X>-12){R(g,X,top-1,6,3,'#5a3b2c');R(g,X+5,top-3,3,3,'#5a3b2c');R(g,X+8,top-2,1,1,'#17132a');R(g,X-1,top-2+(Math.sin(T*(.01+ex*.03))>0?-1:0),1,2,'#5a3b2c');R(g,X,top+2,1,2,'#3f2a22');R(g,X+5,top+2,1,2,'#3f2a22')}}   // somebody's dog
 pitch(g);
 g.globalAlpha=.5;for(const[k,X,y,w]of lit)if(k==='w')for(let j=0;j<14;j++)for(let i=-w-j;i<w+j;i++)if((1-j/14)*.55>bay(X+i&3,y+j&3))R(g,X+i,y+j,1,1,'#ffcf86');g.globalAlpha=1;
 // floodlights: the lamps, their glow, and light falling in dithered beams
 for(const[k,X,y]of lit)if(k==='l'){glow(g,X|0,y,26,'#fff3c4',.75);const dir=X<W/2?1:-1;for(let r=12;r<foot-y+6;r++){const half=r*.23,mx=X+dir*r*.55,q=.3*(1-r/(foot-y+30));for(let i=-half;i<half;i++)if(q>bay((mx+i)&3,(y+r)&3))R(g,mx+i,y+r,1,1,'#ffeebc22')}}
 // weather: drizzle at the old ground, ticker tape at the final
 const V=LV[now];if(V.rain)for(let i=0;i<(small?34:80);i++){const v=.16+hsh(i,170)*.08,y=(hsh(i,171)*H+T*v)%H,x=((hsh(i,172)*W*1.3-y*.25-cam*.4)%W+W)%W;R(g,x,y,1,3,'#cfe2e288')}
 if(V.day)for(let i=0;i<(small?18:40);i++){const y=(hsh(i,173)*H+T*(.012+hsh(i,174)*.014))%H,x=((hsh(i,175)*W+Math.sin(T*.0012+i)*7-cam*.7)%W+W)%W;R(g,x,y,(Math.floor(T/220+i)&1)?2:1,2,['#f2c230','#fbf6e8','#c8373a','#1f6bb0','#1f8a4c'][i%5])}
 for(const q of gs)goal(g,q,1)}
const N=()=>(foot-hz>0?(top-hz)/(foot-hz):.66);
/** screen place of a point on the ground: X along the pitch, d = 1 on the unicorn's line, bigger = further away */
const at=(X,d=1)=>[(X-cam-W/2)/d+W/2,hz+(foot-hz)/d];
function goal(g,G,layer){const b=G.bulge||0,[x1,y1]=at(G.x,1.3),[x2,y2]=at(G.x,.88),hp=34;if(x2<-60||x1>W+80)return;const dep=17;
 if(layer===1){const far=hp/1.3|0,nr=hp/.88|0;
  // the net, knots every few pixels; it swings back when the ball goes in
  for(let j=0;j<=12;j++)for(let i=0;i<=8;i++){const t=j/12,u=i/8,yb=y1+(y2-y1)*t,h=far+(nr-far)*t,xb=x1+(x2-x1)*t,k=Math.sin(u*Math.PI)*Math.sin(Math.min(1,t*1.1)*Math.PI);R(g,xb+dep*(1-u*.45)+b*12*k,yb-h*u,1,1,'#e9e6dc');if(j<12)R(g,xb+dep*(1-u*.45)+b*12*k+1,yb-h*u+1,1,1,'#b9b4b080')}
  for(let i=0;i<=dep;i+=2){R(g,x1+i,y1-far+i*.9*.5,1,1,'#d9d5cc');for(let u=0;u<=1;u+=.17)R(g,x1+i,y1-far*u,1,1,'#cfcac066')}
  R(g,x1-1,y1-far,2,far+1,'#d9d2c4');for(let k=0;k<=40;k++){const t=k/40;R(g,x1-1+(x2-x1)*t,y1-far+(y2-nr-(y1-far))*t,2,2,k<6?'#d9d2c4':'#f4efe2')}}
 else{const nr=hp/.88|0;for(let i=0;i<=dep*1.2;i+=3)for(let u=0;u<=1;u+=.14)R(g,x2+i,y2-nr*u+i*.2,1,1,'#f2eee455');R(g,x2-1,y2-nr,3,nr+1,'#fbf6e8');R(g,x2+1,y2-nr,1,nr+1,'#ffdca8');R(g,x2-2,y2,5,1,'#26301f')}}
/** things in front of the unicorn */
const posts=(g,gs)=>{for(const q of gs)goal(g,q,2)};
function frontLayer(g,T,o){const x=-(cam*1.5|0);if(x>-W-200&&road[0].s===0)g.drawImage(L.front,x,0);const last=road[road.length-1];if(last.s===6&&last.x-Math.round(cam*N())<W*.3)return dimmed(g,o);
 const K='#17212a',K2='#22312f';for(let i=0;i<BL.length;i++){const[a,b,c]=BL[i],w=W*1.6,X=((a*W-cam*1.5)%w+w)%w-W*.2,edge=Math.abs(X/W-.5)*2,h=(4+b*9)*(small?.8:1)*(.45+edge*.9);for(let k=-2;k<=2;k++){const sw=Math.sin(T*.0016+i+k)*1.4;for(let j=0;j<h-Math.abs(k)*1.6;j++)R(g,X+k*1.6+sw*(j/h)+(k*j*.12),H-j,1,1,(k&1)?K2:K)}}
 if(road[0].s<6)for(const fx of[W*(small?.06:.1)]){const[X,Y]=at(fx,.72);if(X>-30&&X<W+30){R(g,X,Y-27,2,28,'#e6dfcf');R(g,X+1,Y-27,1,28,'#b9a58d');for(let i=0;i<11;i++){const o2=Math.round(Math.sin(T*.005-i*.5)*(i/6)),hh=9-Math.abs(i-0)*.8;R(g,X-i-1,Y-27+o2+(i*.4|0),1,Math.max(1,hh),'#d9443a');R(g,X-i-1,Y-27+o2+(i*.4|0),1,1,'#f2806a')}}}
 dimmed(g,o)}
function dimmed(g,o){if(o.dim){g.fillStyle='rgba(12,14,30,'+(o.dim*.62).toFixed(3)+')';g.fillRect(0,0,W,H)}}
return{resize,back,posts,front:frontLayer,NAMES,FROM,stage:p=>{let k=0;FROM.forEach((v,i)=>{if(p>=v)k=i});return k},get road(){return road},set road(v){road=v},ready(n){view(n);tile(n)},LV,get N(){return N()},at,R,glow,bay,hsh,txt,tw,get W(){return W},get H(){return H},get foot(){return foot},get top(){return top},get small(){return small},get X0(){return X0()}}})();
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
return{TIER,PTS,on,reset,answer,finish,onward,set pts(v){pts=v},get level(){return lb},get up(){return !!(run&&run.up)},update,draw,view,get busy(){return!!run},get tier(){return run?run.tier:run0},get cam(){return cam}}})();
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
// the skin the player has on, read from the site's own kits: the colour of every pixel, and hats or antlers as they are
function wear(){const k=typeof UC_KIT!=='undefined'?UC_KIT:null;if(kit===(k?k.id:0))return;kit=k?k.id:0;if(!k){Rig.wear(null);return}
 const F=FRAMES[0],m={hoof:kitColor('g',0,0,k)};for(let y=0;y<22;y++)for(let x=0;x<36;x++){if(x>=27&&y>=21)continue;const c=(F[y]||'')[x]||'.',q=x+','+y;m[q]='PVBGgNL'.includes(c)&&c!=='.'?kitColor(c,x,y,k):kitColor('W',x,y,k);if(y>12&&y<21&&c!=='L'&&'KW'.includes(c))m['L'+q]=kitColor('L',x,y,k)}
 Rig.wear({g:m,leg:kitColor('W',10,22,k),eye:kitColor('E',26,7,k),w:kitColor('w',26,7,k),add:k.addon?k.addon(0):null})}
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
function done(restored){if(!active||restored||INF||voted()||+(get('uc-look-asked')||0)>=3)return;let n=0;const go=()=>{if(!B.classList.contains('results-view')||n++>40)return;if(D.querySelector('dialog[open],.kp,.kitpack,.ag-card'))return void setTimeout(go,1500);vote()};setTimeout(go,REDUCED?1200:5200)}
function vote(){put('uc-look-asked',+(get('uc-look-asked')||0)+1);const d=D.createElement('dialog'),lg=PT?'pt':ES?'es':'en',pic=(k,n)=>`<button type="button" class="nl-pick" data-k="${k}"><picture><source media="(max-width:700px)" srcset="/look/${k}-${lg}-p.webp"><img src="/look/${k}-${lg}-w.webp" alt=""></picture><b>${n}</b></button>`;
 d.id='dlg-look';d.className='nl-vote';d.setAttribute('aria-labelledby','nl-vh');
 d.innerHTML=`<button type="button" class="nl-x" aria-label="${L('Close','Cerrar','Fechar')}">×</button><h2 id="nl-vh">${L('Which look do you prefer?','¿Qué diseño prefieres?','Qual visual você prefere?')}</h2><p>${L('Pick one and that’s the one you’ll play with.','Elige uno y será el que tengas para jugar.','Escolha um e é com ele que você vai jogar.')}</p><div class="nl-two">${pic('old',L('Old look','Diseño de antes','Visual antigo'))}${pic('new',L('New look','Diseño nuevo','Visual novo'))}</div>`;
 B.append(d);d.showModal();track('look_ask',{score});d.addEventListener('close',()=>d.remove());d.querySelector('.nl-x').onclick=()=>d.close();
 d.querySelectorAll('.nl-pick').forEach(b=>b.onclick=()=>{const k=b.dataset.k;put('uc-look-vote',k);track('look_vote',{choice:k,score,screen:innerWidth<700?'phone':'wide'});put('uc-look',k);if(k==='old')active=false;
  d.classList.add('said');d.querySelector('h2').textContent=k==='new'?L('New look it is!','¡Pues el nuevo!','Então é o novo!'):L('Old look it is!','¡Pues el de antes!','Então é o antigo!');d.querySelector('p').textContent=k==='new'?L('Thanks for voting. Is there anything you would change?','Gracias por votar. ¿Cambiarías algo?','Valeu pelo voto. Você mudaria alguma coisa?'):L('Thanks for voting. You’ll have it back on the home page. What didn’t you like?','Gracias por votar. Lo tendrás de vuelta en la página de inicio. ¿Qué no te gustó?','Valeu pelo voto. Ele volta na página inicial. Do que você não gostou?');
  b.classList.add('on');const f=D.createElement('form');f.innerHTML=`<textarea maxlength="400" rows="3" aria-label="${L('Your comment','Tu comentario','Seu comentário')}" placeholder="${L('Optional','Opcional','Opcional')}"></textarea><div class="nl-send"><button type="submit">${L('Send','Enviar','Enviar')}</button><button type="button" class="no">${L('No thanks','No, gracias','Não, valeu')}</button></div>`;d.querySelector('.nl-two').after(f);
  f.querySelector('.no').onclick=()=>d.close();f.onsubmit=e=>{e.preventDefault();const t=f.querySelector('textarea').value.trim();if(t){track('look_feedback',{choice:k,text:t.slice(0,400)});try{showToast(L('Sent, thank you!','¡Enviado, gracias!','Enviado, valeu!'))}catch{}}d.close()}})}

// taking the old scene's place, and giving it back
const swapIn=()=>{if(active&&window.UCScene!==SCENE){OLD=window.UCScene;OLD?.show?.(false);window.UCScene=SCENE}};
window.UCLook={home,ask,done,vote,on(){active=true;swapIn()},off(){active=false;clearTimeout(off);close();if(OLD)window.UCScene=OLD},get active(){return active}};
{const css=D.createElement('link');css.rel='stylesheet';css.href='/newlook.css?v=1';css.onload=()=>{if(mode==='home')fit()};D.head.append(css)}
const boot=()=>{swapIn();if(B.classList.contains('landing'))home()};D.readyState==='loading'?addEventListener('DOMContentLoaded',boot):boot();
})();
