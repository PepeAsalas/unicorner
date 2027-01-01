/* Everything the new look is drawn with, in code: Rig (the unicorn, in any skin), mkGround (the eight stadiums), Troph (the
   trophies) and the scenes and rooms. Only pixels, no page: newlook.js (Daily 5, home) and newgames.js (the other games) use it.
   Loaded only for players who switched the new look on. */
window.UCArt=(()=>{
const PT=location.pathname.startsWith('/pt/'),ES=location.pathname.startsWith('/es/');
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
 return{cv,img,feet:F,head:[(P.flip?N-1-hx:hx)-C,hy-C],N,C}}
const mixv=(a,b,t)=>typeof a==='number'?a+(b-a)*t:Array.isArray(a)?a.map((v,i)=>v+((b[i]??v)-v)*t):t<.5?a:b;
const blend=(a,b,t)=>{const o={};const A=Object.assign({},REST,a),B=Object.assign({},REST,b);for(const k in B)o[k]=mixv(A[k],B[k],t);o.face=t<.5?A.face:B.face;o.flip=t<.5?A.flip:B.flip;return o};
// a gallop: each leg swings and folds on its own beat, the back rocks a little
const gallop=ph=>{const s=(o)=>{const q=(ph+o)*Math.PI*2,h=Math.sin(q)*46,k=Math.max(0,Math.cos(q))*-70;return[h,k,1.08]};
 return{fn:s(0),ff:s(.13),bn:s(.55),bf:s(.68),rot:Math.sin(ph*Math.PI*2+.6)*5,neck:Math.sin(ph*Math.PI*2+2)*6,tail:28+Math.sin(ph*Math.PI*4)*8}};
return{SRC,draw,blend,gallop,wear,PAL,REST}})();
/* One long strip of football, left to right, never cut. The game's own eight levels (same names and points as the live game)
   each have their own light, crowd and size: a park pitch, a terrace, an old stand with a clock, two tiers at night, a
   European bowl, a World Cup final by day, the gala, the statue. The road (Ground.road) says which level starts where.
   One pixel grid for everything (unicorn included). Layers slide at their own speed when the camera moves. */
const mkGround=()=>{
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
const BL=[];function resize(w,h,sm,low=44){W=w;H=h;small=sm;foot=H-(sm?56:low);top=foot-(sm?44:36);hz=foot-108;L={spans:[],smoke2:[],bulbs:[],rail:[]};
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
return Ground};
/* The trophies, drawn by code on a 48x54 pixel grid. One light (up and to the left), one dark outline, and metals that go from
   shadow to shine in a few steps, so every trophy belongs to the same set and to the stadium of the new look. */
const Troph=(()=>{
const W=48,H=54,K='#17132a';
const M={gold:['#4a2412','#7a4216','#ad6a1a','#dc9824','#f7c545','#ffe48a','#fffbe6'],silver:['#23263a','#434b66','#6a7694','#98a5bf','#c6d0e0','#e9eff7','#ffffff'],
 bronze:['#3a1814','#662c1a','#944722','#bd672e','#dd8f4a','#f4bd7c','#ffe9c2'],iron:['#15161f','#262a38','#3b4153','#555e74','#79849b','#a5b0c4','#dfe6f0'],wood:['#1c0f12','#301a18','#48281e','#653a26','#875433','#a97448','#cf9d6a'],
 red:['#3a0f1c','#661523','#93202a','#c23a34','#de5d47','#f28e6c','#ffd0b0'],blue:['#0e1638','#182b62','#234893','#2f6cc0','#4f97dd','#8cc6f0','#dcf3ff'],green:['#0c2420','#14463a','#1d6b4b','#2f955c','#5fbf77','#a0e09a','#e4fbd0'],
 violet:['#1f0f3c','#3b1b69','#5e2f9b','#8650c8','#b07fe6','#d8b4f8','#fbeeff'],cream:['#4a3a38','#7c6656','#ab9276','#d2bd9a','#efe0bf','#fbf3df','#ffffff'],fire:['#6a1420','#a8261f','#dc4a1e','#f57f22','#fdb52f','#ffe06a','#fffbd8']};
let G;const inb=(x,y)=>x>=0&&y>=0&&x<W&&y<H,put=(x,y,c)=>{x|=0;y|=0;if(inb(x,y))G[y*W+x]=c},get=(x,y)=>inb(x,y)?G[y*W+x]:0;
const B4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
// light 0..1 to a colour of the ramp; a little ordered dither where two steps meet
const lit=(r,v,x,y,d=.35)=>r[Math.max(0,Math.min(6,Math.floor(v*7+(B4[(y&3)*4+(x&3)]/16-.5)*d)))];
/** something turned on a lathe: half widths row by row, from the top */
function lathe(cx,y,ws,r,o={}){ws.forEach((w,j)=>{if(w<=0)return;const sl=((ws[j+1]??w)-(ws[j-1]??w))*.5;for(let x=Math.ceil(cx-w);x<=cx+w-.01;x++){const u=(x+.5-cx)/w;let v=.62-u*.36-Math.pow(Math.abs(u),4)*.2-sl*.1;if(Math.abs(u+.5)<.13+.4/w)v+=.32;if(u>.74&&u<.93)v+=.13;put(x,y+j,lit(r,v+(o.l||0),x,y+j,o.d??.35))}})}
/** any flat shape, given thickness: height grows from its edge inwards, and the light falls on that */
function emboss(f,r,o={}){const R=o.R||4,D=new Float32Array(W*H),m=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)m[y*W+x]=f(x+.5,y+.5)?1:0;const at=(x,y)=>inb(x,y)?m[y*W+x]:0;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(at(x,y)){let d=R;for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++)if(!at(x+i,y+j))d=Math.min(d,Math.hypot(i,j)-.5);D[y*W+x]=Math.sqrt(1-Math.pow(1-Math.min(1,d/R),2))*R*(o.h||.9)}
 const h=(x,y)=>inb(x,y)?D[y*W+x]:0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(at(x,y)){const nx=h(x-1,y)-h(x+1,y),ny=h(x,y-1)-h(x,y+1),n=Math.hypot(nx,ny,2),l=(-nx*.52-ny*.62+2*.58)/n;put(x,y,lit(r,(o.b??.1)+l*.74+(o.l||0),x,y,o.d??.35))}}
const ball=(cx,cy,R,r,foot)=>{const I=[];if(foot){const p=1.618,n=Math.hypot(1,p);for(const a of[-1,1])for(const b of[-p,p])I.push([0,a,b],[a,b,0],[b,0,a]);I.forEach(v=>{v.forEach((q,i)=>v[i]=q/n);const c=Math.cos(.42),s=Math.sin(.42),[x,y,z]=v;v[0]=x*c+z*s;v[2]=-x*s+z*c;const c2=Math.cos(-.3),s2=Math.sin(-.3),y2=v[1]*c2-v[2]*s2;v[2]=v[1]*s2+v[2]*c2;v[1]=y2})}
 for(let y=Math.floor(cy-R);y<=cy+R;y++)for(let x=Math.floor(cx-R);x<=cx+R;x++){const a=(x+.5-cx)/R,b=(y+.5-cy)/R,q=a*a+b*b;if(q>1)continue;const z=Math.sqrt(1-q);let v=.18+Math.max(0,-a*.5-b*.6+z*.62)*.82;if(foot&&I.some(i=>i[0]*a+i[1]*b+i[2]*z>.925)){if(foot===2){put(x,y,v>.55?'#5b647c':v>.3?'#3a4157':'#232838');continue}v*=.42}if(foot===2&&q>.86&&a+b>.2){put(x,y,'#8a7a78');continue}put(x,y,lit(r,v,x,y))}};
// a bent bar: points joined, with a thickness
const tube=(P,t,r,o={})=>{const S=P.slice(1).map((b,i)=>[P[i],b]);emboss((x,y)=>S.some(([a,b])=>{const dx=b[0]-a[0],dy=b[1]-a[1],k=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a[0]-dx*k,y-a[1]-dy*k)<=t}),r,{R:Math.max(2,Math.ceil(t)),...o})};
const arc=(cx,cy,rx,ry,a,b,n=14)=>Array.from({length:n+1},(_,i)=>{const q=(a+(b-a)*i/n)*Math.PI/180;return[cx+Math.cos(q)*rx,cy+Math.sin(q)*ry]});
const poly=P=>(x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[d,e]=P[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
const star=(cx,cy,R,r=R*.45,k=5)=>poly(Array.from({length:k*2},(_,i)=>{const a=-Math.PI/2+i*Math.PI/k,q=i%2?r:R;return[cx+Math.cos(a)*q,cy+Math.sin(a)*q]}));
const px=(rows,x,y,pal)=>rows.forEach((s,j)=>[...s].forEach((c,i)=>{if(pal[c])put(x+i,y+j,pal[c])}));
const F={0:'777/7.7/7.7/7.7/777',1:'.7./77./.7./.7./777',2:'777/..7/777/7../777',3:'777/..7/777/..7/777',5:'777/7../777/..7/777',M:'7...7/77.77/7.7.7/7...7/7...7',A:'777/7.7/777/7.7/7.7',B:'77./7.7/77./7.7/77.',C:'777/7../7../7../777'};
const word=(s,x,y,c)=>{for(const l of s){const R=F[l].split('/');px(R,x,y,{7:c});x+=R[0].length+1}};
// wooden foot with a brass plate, the same for the whole set; w = half width
const foot=(w=13,y=45,m='gold')=>{const r=M.wood;for(let j=0;j<8;j++)for(let x=24-w-(j>5?1:0);x<24+w+(j>5?1:0);x++){const u=(x-24)/w;put(x,y+j,j===0?r[5]:j===6?r[4]:lit(r,.44-u*.22-j*.014,x,y+j,.5))}
 for(let j=2;j<5;j++)for(let x=24-6;x<24+6;x++)put(x,y+j,M[m][j===2?5:j===4?3:4])};
const stem=(y,m,a=[3,2,2,3,5,8,9])=>lathe(24,y,a,M[m]);
const cup=(m,y,o={})=>{const s=o.s||1;lathe(24,y,[12,12.5,12.5,12,12,12,11.6,11.4,11,10.4,9.8,9,8,6.8,5.4,4,3,2.6,2.4,2.6,3.6,3,2.4,2.6,4,6,8,9].map(v=>v*s),M[m]);for(let x=13;x<35;x++)if(get(x,y+1))put(x,y+2,M[m][x<18?4:x>30?1:2])};
const D={
champion(){foot(13);for(const s of[-1,1])tube(arc(24+s*11.5,24,8.6,8.4,s<0?100:80,s<0?282:-102),1.7,M.gold);cup('gold',15);lathe(24,8,[1.4,2.2,2.2,1.4,4,7,9.6,11.4],M.gold);emboss(star(24,25,6.4,2.9),M.red,{R:3});put(22,23,M.red[6])},
boot(){foot(14);lathe(24,38,[3,2.4,2.4,3,5,8,9],M.gold);emboss(poly([[9,15],[13,12],[18,14],[19,20],[24,22],[30,26],[38,27.5],[42,30],[42.5,35],[39,37],[9.5,37],[8,30],[9.5,24]]),M.gold,{R:6});for(let x=9;x<43;x++){if(get(x,35))put(x,35,M.gold[1]);if(get(x,36))put(x,36,M.gold[2])}
 for(const x of[11,16,30,36,40]){put(x,37,M.silver[5]);put(x+1,37,M.silver[3]);put(x,38,M.silver[4]);put(x+1,38,M.silver[2])}for(const[x,y]of[[20,19],[23,21],[26,23]]){for(let i=0;i<4;i++){put(x+i-1,y+i-1,'#fffbe6');put(x+i-1,y+i,M.gold[1])}}for(let i=0;i<9;i++){put(27+i,30+(i>>2),M.gold[2]);put(27+i,33-(i>5?0:0),M.gold[2])}lathe(13.5,12,[4,4.4],M.gold,{l:.1})},
deepcut(){foot(13,45,'silver');lathe(24,31,[9.5,9,8,6.5,4.6,3,2.4,2.4,3,2.4,3,5,8,9],M.silver);const T=[[24,5],[34,12],[34.5,20],[24,34],[13.5,20],[14,12]],r=M.violet;const f=(P,i)=>{const q=poly(P);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(q(x+.5,y+.5))put(x,y,lit(r,i,x,y,.12))};
 f([[14,12],[24,5],[34,12],[29,14],[19,14]],.86);f([[13.5,20],[14,12],[19,14],[19,20.5]],.98);f([[19,14],[29,14],[29,20.5],[19,20.5]],.72);f([[29,14],[34,12],[34.5,20],[29,20.5]],.42);f([[13.5,20],[19,20.5],[24,34]],.64);f([[19,20.5],[29,20.5],[24,34]],.5);f([[29,20.5],[34.5,20],[24,34]],.24);
 for(const s of[-1,1]){tube([[24+s*8,34],[24+s*11.5,28],[24+s*10.6,22]],1.4,M.silver)}px(['..7..','..7..','77777','..7..','..7..'],14,6,{7:'#ffffff'})},
clean(){foot(13,45,'silver');lathe(24,40,[8,8.4,8.4,9.4,10],M.silver);emboss((x,y)=>poly([[15,38],[14,24],[17,20],[33,20],[35,26],[33,38]])(x,y),M.silver,{R:6,l:.06});for(const[x,y,q]of[[16.4,10,22],[21.6,6.6,22],[26.8,6.6,22],[31.8,10.4,22]])tube([[x,y],[x+(24-x)*.12,q]],2.25,M.silver,{l:.06});tube([[35,29],[39.4,20.5]],2.4,M.silver,{l:.06});
 for(let y=0;y<4;y++)for(let x=14;x<34;x++)if(get(x,35+y))put(x,35+y,lit(M.blue,.66-(x-14)/40-(y===3?.14:0),x,y));px(['.77777777.','7........7','7........7','7........7','7........7','.77777777.'],19,24,{7:M.silver[2]});for(const x of[16,21,26,31])for(let i=0;i<2;i++)put(x,13+i*3,M.silver[2])},
ever(){foot(14);lathe(24,40,[2.6,2.6,4,7,9],M.gold);emboss(poly([[13,9],[16,6],[32,6],[35,9],[33.5,26],[14.5,26]]),M.red,{R:4});for(let j=0;j<3;j++)for(let x=18;x<30;x++)put(x,11+j*4,M.red[1]);emboss(poly([[13,27],[35,27],[38,35],[36,38],[12,38],[10,35]]),M.red,{R:4,l:.05});for(let x=12;x<36;x++){put(x,37,M.red[1]);put(x,38,M.red[0])}for(const s of[-1,1])tube([[24+s*12.5,20],[24+s*15,22],[24+s*15,34]],1.5,M.gold);px(['777','..7','.7.','.7.','.7.'],22,18,{7:M.gold[5]})},
top10(){foot(13,45,'silver');for(const s of[-1,1])for(let i=0;i<8;i++){const a=(80-i*21)*Math.PI/180,x=24+s*Math.cos(a)*16.5*(s>0?1:1),y=25+Math.sin(a)*17;const X=x,Y=y,c=Math.atan2(Math.cos(a)*17,-s*Math.sin(a)*16.5)+Math.PI;emboss((q,w)=>{const u=(q-X)*Math.cos(c)+(w-Y)*Math.sin(c),v=-(q-X)*Math.sin(c)+(w-Y)*Math.cos(c);return u*u/14+v*v/4<=1},M.gold,{R:2})}
 lathe(24,39,[4,3,3,5,8,9],M.silver);emboss(poly([[13,11],[24,8.5],[35,11],[35,24],[31,33],[24,39],[17,33],[13,24]]),M.silver,{R:3});emboss(poly([[16,14],[24,12],[32,14],[32,24],[28.6,31],[24,35],[19.4,31],[16,24]]),M.blue,{R:2});px(['.77..7777.','777..7777.','.77.77..77','.77.77..77','.77.77..77','.77.77..77','.77.77..77','7777.7777.','7777.7777.'],19,18,{7:'#fffbe6'})},
improve(){foot(14,45,'bronze');[[11,33,12],[18,27,18],[25,21,24]].forEach(([x,y,h],i)=>{for(let j=0;j<h;j++)for(let q=0;q<7;q++)put(x+q,y+j,j<1?M.bronze[6]:j<2?M.bronze[5]:lit(M.bronze,.66-q*.07-j*.006,x+q,y+j,.4))});for(let j=0;j<30;j++)for(let q=0;q<6;q++)put(32+q,15+j,j<1?M.bronze[6]:j<2?M.bronze[5]:lit(M.bronze,.62-q*.08,q,j,.4));emboss(poly([[7,28],[10,30.6],[27,13.4],[30,16.5],[31,4],[18.6,5],[22,8.2]]),M.green,{R:3})},
motm(){foot(12);for(const s of[-1,1])emboss(poly([[24+s*2,24],[24+s*14,4],[24+s*5,4],[24-s*3.4,18]]),s<0?M.red:M.blue,{R:3});for(const s of[-1,1])for(let i=0;i<15;i++)put(24+s*(9.6-i*.55)-(s<0?0:1),5+i,'#fbf3df');lathe(24,41,[3,5,8,9],M.gold);emboss(star(24,29,14.6,11.8,12),M.gold,{R:2});emboss((x,y)=>Math.hypot(x-24,y-29)<10.4,M.gold,{R:3,l:-.12});emboss(star(24,29.6,7.6,3.4),M.gold,{R:3,l:.14})},
hattrick(){foot(14);ball(13.4,12.5,7,M.cream,2);ball(34.6,12.5,7,M.cream,2);ball(24,9,8.6,[K,K,K,K,K,K,K]);ball(24,8.6,7.6,M.cream,2);lathe(24,17,[11,11.4,11.4,11,10.8,10.6,10.5,10.4,10.4,10.4,10.4,10.4,10.5,10.6,10.8,11,11.2,11.4,11.6,11.8],M.iron,{l:-.12});for(let j=0;j<4;j++)for(let x=12;x<36;x++)if(get(x,31+j))put(x,31+j,lit(M.red,.68-(x-12)/36,x,j));lathe(24,37,[16,18.6,19.4,18.6,14],M.iron,{l:-.04});lathe(24,42,[8,9,10],M.gold)},
reliable(){foot(13,45,'silver');lathe(24,42,[5,8,9],M.silver);tube([[24,13],[24,38]],2.1,M.silver);tube(arc(24,24,14,15.4,8,172,16),2.1,M.silver);for(const s of[-1,1])emboss(poly([[24+s*17.6,21.4],[24+s*18.4,30.4],[24+s*10,27.4]]),M.silver,{R:3});tube([[16.4,17],[31.6,17]],1.9,M.silver);tube(arc(24,8,4.2,4.2,0,360,18),1.6,M.gold);tube([[20,20],[28,24],[20,28.5],[28,33]],1.1,M.cream)},
ironman(){const r=M.iron;foot(13,46,'silver');lathe(24,40,[6,7,9,11,12,12],r);emboss(poly([[6,30],[16,30],[16,29],[42,29],[42,35],[34,36],[31,41],[17,41],[14,36],[8,33.4]]),r,{R:4,l:.05});for(let x=16;x<42;x++)put(x,29,r[6]);
 const fl=(k,m,l)=>emboss(poly([[24,30-26*k],[27+3*k,30-17*k],[31.4*k+24*(1-k)+.6,30-20*k],[24+10.5*k,30-8*k],[24+7*k,30],[24-7*k,30],[24-10.6*k,30-8*k],[24-9*k,30-15*k],[24-5*k,30-12*k],[24-4*k,30-20*k]]),m,{R:5,l});fl(1,M.fire,-.22);fl(.68,M.fire,.02);fl(.38,M.fire,.34);px(['7',],10,14,{7:M.fire[4]});put(37,9,M.fire[5]);put(39,15,M.fire[3]);put(12,8,M.fire[3])},
spoon(){foot(12,45,'bronze');lathe(24,41,[4,6,8,9],M.wood,{l:.1});tube([[24,20],[24,42]],1.9,M.wood,{l:.2});lathe(24,29,[3,3.4,3],M.red);emboss((x,y)=>((x-24)**2)/81+((y-13.5)**2)/108<=1,M.wood,{R:4,l:.24});emboss((x,y)=>((x-24)**2)/36+((y-13)**2)/52<=1,M.wood,{R:4,l:-.04,h:-.8});for(let i=0;i<6;i++)put(20-(i>3?1:0),9+i,M.wood[6])},
early(){foot(13);for(let i=0;i<11;i++){const a=(180+i*18)*Math.PI/180;tube([[23+Math.cos(a)*15.5,29+Math.sin(a)*15.5],[23+Math.cos(a)*(i&1?18.6:21),29+Math.sin(a)*(i&1?18.6:21)]],1.2,M.fire)}
 for(let y=12;y<36;y++)for(let x=8;x<38;x++){const d=Math.hypot(x+.5-23,y+.5-29);if(d<13.6)put(x,y,lit(M.fire,.98-d/22,x,y,.5))}
 lathe(24,40,[5,6,7,8,9],M.gold);tube([[7,38],[17,37],[29,38.4],[40,36.6]],1.9,M.wood,{l:.12});emboss((x,y)=>((x-39.5)*.9+(y-33.5)*.5)**2/9+((y-33.5)*.9-(x-39.5)*.5)**2/3<1,M.green,{R:2});
 for(const x of[20,25]){put(x,34,M.gold[1]);put(x,35,M.gold[1]);put(x+1,35,M.gold[2])}
 emboss(poly([[5,30],[14,24],[18,31],[7,33]]),M.blue,{R:2,l:-.05});emboss((x,y)=>((x-22)/9.4)**2+((y-27)/7.4)**2<1||((x-28.5)/6.4)**2+((y-18.6)/6)**2<1||(x>21&&x<33&&y>19&&y<27),M.blue,{R:5,l:.1});
 emboss((x,y)=>((x-29)/4.6)**2+((y-27.4)/4.8)**2<1&&x>25,M.cream,{R:3,l:.12});emboss(poly([[11,24],[21,22.5],[24,27],[17,31],[10,28.6]]),M.blue,{R:3,l:-.12});for(let i=0;i<3;i++)for(let q=0;q<4;q++)put(12+i*3+q,27+(q>>1)-i%2,M.blue[1]);
 emboss(poly([[34,16.4],[40.6,18.6],[34,21]]),M.fire,{R:2});put(30,16,K);put(31,16,K);put(30,17,K);put(31,17,K);put(30,16,'#ffffff');put(26,14,M.blue[6]);put(27,13,M.blue[6]);tube([[39,19],[41,22],[38.6,25],[41,28.6]],1.25,M.red,{l:.22})},
treble(){foot(17);const c=(x,y,s,m,rb)=>{for(const q of[-1,1])tube(arc(x+q*5.4*s,y+6*s,3.6*s,4*s,q<0?100:80,q<0?282:-102,8),1.05,M[m],{R:2});lathe(x,y,[6,6.3,6.2,6,5.8,5.4,4.9,4.2,3.2,2.2,1.5,1.4,2,1.5,1.6,2.6,4.2,5].map(v=>v*s),M[m]);for(let j=0;j<2;j++)for(let i=-5;i<5;i++)if(get(x+i,y+3+j))put(x+i,y+3+j,lit(M[rb],.7-i*.05,i,j))};
 for(let j=0;j<10;j++)for(let x=17;x<31;x++)put(x,35+j,j?lit(M.wood,.52-(x-17)*.02,x,j):M.wood[6]);c(24,10,1.42,'gold','red');for(let j=0;j<5;j++)for(const a of[6,31])for(let x=a;x<a+11;x++)put(x,40+j,j?lit(M.wood,.5-(x-a)*.02,x,j):M.wood[6]);c(11.5,21,1.06,'silver','blue');c(36.5,21,1.06,'bronze','green')},
belt(){foot(13);lathe(24,38,[3,3,4,5,7,9,10],M.gold);emboss((x,y)=>{const q=Math.abs(x-24),t=y-24+q*q*.012;return q<23&&Math.abs(t)<7-q*.05},M.red,{R:3,l:-.08});for(const s of[-1,1])for(let i=0;i<8;i++){const q=6+i*2;for(const d of[-4,4]){const Y=24-q*q*.012+d;put(24+s*q-(s>0?0:1),Y,M.gold[5])}}for(const s of[-1,1])emboss((x,y)=>Math.abs(x-24-s*15.6)<3.4&&Math.abs(y-21.4)<4.6,M.gold,{R:2});emboss(star(24,23,13,10.6,10),[K,K,K,K,K,K,K],{R:2});emboss(star(24,23,12.2,9.8,10),M.gold,{R:3});emboss((x,y)=>Math.hypot(x-24,y-23)<7.6,M.blue,{R:2});
 px(['7.7.777','7.7.7..','7.7.777','7.7...7','.7..777'],21,21,{7:'#fffbe6'})},
rosco(){foot(13,45,'gold');lathe(24,38,[4,3,3,4,6,8,9],M.gold);tube(arc(24,21,14.6,14.6,0,360,26),1.4,M.gold);const n=10;for(let i=0;i<n;i++){const a=-Math.PI/2+i*2*Math.PI/n,x=Math.round(24+Math.cos(a)*14.8)-3,y=Math.round(21+Math.sin(a)*14.8)-3,m=i===0?M.gold:i===4||i===7?M.red:M.green;for(let j=0;j<7;j++)for(let q=0;q<7;q++)if(!((q%6===0)&&(j%6===0)))put(x+q,y+j,j===0||q===0?m[5]:j===6||q===6?m[2]:m[3+(i===0?1:0)]);for(let j=0;j<7;j++)for(let q=0;q<7;q++){}px(['777','7.7','777'],x+2,y+2,{7:i===0?K:'#fffbe6'})}
 for(let y=12;y<31;y++)for(let x=14;x<34;x++)if(Math.hypot(x+.5-24,y+.5-21)<8.6)put(x,y,lit(M.blue,.42-(x-24)*.02-(y-21)*.02,x,y));px(['..777..','.77.77.','.77.77.','77...77','7777777','7777777','77...77','77...77','77...77'],21,17,{7:'#ffe48a'})},
million(){foot(16);const bar=(x,y,l)=>{const w=13,h=8,r=M.gold;for(let j=0;j<h;j++){const i=j<3?3-j:0,o=j<3?0:0;for(let q=i-1;q<w-i+1;q++)put(x+q,y+j,j<3?r[j===0?6:5]:lit(r,.6-q*.028+l,x+q,y+j,.3))}for(let q=1;q<w-1;q++)put(x+q,y+3,r[6]);for(let q=3;q<w-3;q++){put(x+q,y+5,r[2]);}for(let j=3;j<h;j++)put(x+w,y+j,r[1])};
 bar(3,37,-.04);bar(17,37,0);bar(31,37,-.08);bar(10,29,0);bar(24,29,-.05);bar(17,21,.06);ball(24,11.6,8.4,M.gold);emboss((x,y)=>Math.hypot(x-24,y-11.6)<8.4&&Math.hypot(x-24,y-11.6)>6.4,M.gold,{R:2,l:.1});px(['..7..7...7','.77..77.77','7.7..7.7.7','..7..7.7.7','..7..7...7','..7..7...7','.777.7...7'],19,8,{7:M.gold[0]})},
house(){foot(14);lathe(24,40,[5,5,6,8,10],M.gold);const card=(cx,cy,a,s,c)=>{const C=Math.cos(a),S=Math.sin(a),f=(w,h)=>(x,y)=>{const u=(x-cx)*C+(y-cy)*S,v=-(x-cx)*S+(y-cy)*C;return Math.abs(u)<w&&Math.abs(v)<h};const q=f(8.6,12.4),e=f(7.6,11.4);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(q(x+.5,y+.5)){const inn=e(x+.5,y+.5);put(x,y,inn?lit(M.cream,.9-(x-cx)*.012,x,y,.3):K)}s&&s()};
 card(14,24,-.42);card(34,24,.42);card(24,20,0);for(const[x,y]of[[9,15],[36,13]])px(['.7.7.','77777','77777','.777.','..7..'],x-1,y,{7:M.red[3]});emboss((x,y)=>{const a=Math.abs(x-24),b=y-19;return b>-5&&(Math.hypot(a-2.6,b+1.6)<3.1||(b>-1.6&&a*.92+b<4.6))},M.red,{R:2,l:.05});ball(24,37,7.4,M.green);emboss((x,y)=>{const d=Math.hypot(x-24,y-37);return d<7.4&&d>4.6},M.green,{R:2,l:.1});for(let i=0;i<8;i++){const a=i*Math.PI/4;for(const r of[5.4,6.4])put(24+Math.cos(a)*r,37+Math.sin(a)*r,'#fffbe6')}px(['..7..','.777.','77777','.777.','..7..'],22,35,{7:M.gold[5]})},
door(){foot(12);lathe(24,41,[4,6,8,9],M.gold);emboss((x,y)=>{const d=Math.hypot(x-24,y-13);if(d<10.4&&d>4.4)return true;if(Math.abs(x-24)<2.3&&y>22&&y<42)return true;return x>25&&x<34&&((y>31&&y<34.6)||(y>36.4&&y<40))||(x>31&&x<34&&y>29.6&&y<35.6)},M.gold,{R:3});lathe(24,24,[4,4.6,4],M.gold);emboss(star(24,13.2,3.9,1.8),M.violet,{R:2,l:.2})},
century(){foot(13);emboss(poly([[7,28],[6,14],[12,5],[22,2],[33,4],[40,11],[41,19],[36,17],[31,11],[24,9.4],[17,11],[13,17],[12.4,28]]),M.red,{R:4});for(let i=0;i<14;i++){const a=(188+i*12.4)*Math.PI/180;for(let r=0;r<5;r++){const x=24+Math.cos(a)*(14.6+r),y=20+Math.sin(a)*(13.6+r);if(get(x,y))put(x,y,M.red[1])}}
 lathe(24,10,[5,7.6,9.4,10.6,11.4,11.8,12,12,12,12,12,12,12,11.8,11.8,11.8,11.6,11.6,11.4,11.2,11,11,11.6,12.6,13.6,14,13,9],M.gold);for(let y=20;y<37;y++)for(let x=19;x<37;x++){const o=y<24?(x>21&&x<35):(x>25&&x<30+(y-24)*.0)||(y<27&&x>21&&x<35);if(o&&get(x,y))put(x,y,K)}for(let x=13;x<36;x++){put(x,18,M.gold[6]);put(x,19,M.gold[2])}for(const x of[23,24,31,32])put(x,22,'#fffbe6');lathe(24,39,[8,7,8,9,10,10],M.gold);word('100',19,40,M.gold[0])}};
const cache={};
/** a canvas with the trophy; mode 'lock' = only its dark shape, waiting on the shelf */
function get2(id,mode){const k=id+(mode||'');if(cache[k])return cache[k];G=new Array(W*H).fill(0);D[id]();const o=G.slice();for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!G[y*W+x]&&(get(x-1,y)||get(x+1,y)||get(x,y-1)||get(x,y+1)))o[y*W+x]=K;
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');o.forEach((v,i)=>{if(!v)return;const x=i%W,y=i/W|0;if(mode==='lock'){const e=v===K;v=e?'#0d1220':(G[(y-1)*W+x]||0)&&(G[y*W+x-1]||0)?'#1d2638':'#3d4d68'}g.fillStyle=v;g.fillRect(x,y,1,1)});return cache[k]=c}
return{get:get2,ids:Object.keys(D),W,H,M,lit,K}})();
/* The pictures of the new look: rooms for Horacio's games, the podium, the final stadium, Duels, the Archive and the trophy
   shelves. They use the same ground, crowd and unicorn as the Daily 5. A room fills any size: as a card it has Horacio in it
   (his own drawings, look/horacio.png, untouched), as the background of a page it is empty and the page's own Horacio talks. */
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
const BY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16),bay=(x,y)=>BY[(y&3)*4+(x&3)],M=Troph.M,K=Troph.K,lit=Troph.lit,hs=(a,b=0)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
const RGB={},rgb=h=>RGB[h]||(RGB[h]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
/** a colour for every pixel of a box (null = leave what is there) */
const field=(g,x0,y0,w,h,f)=>{x0|=0;y0|=0;w|=0;h|=0;if(w<1||h<1)return;const im=g.getImageData(x0,y0,w,h),d=im.data;for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const c=f(x+x0,y+y0);if(c){const v=rgb(c);d[i]=v[0];d[i+1]=v[1];d[i+2]=v[2];d[i+3]=255}}g.putImageData(im,x0,y0)};
const glow=(g,x,y,r,c,s=.8)=>{g.fillStyle=c;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=Math.hypot(i,j*1.15)/r;if(d<1&&(1-d)*(1-d)*s>bay(x+i&3,y+j&3))g.fillRect(x+i|0,y+j|0,1,1)}};
// a lamp's beam; lean = how far it moves sideways per row
const cone=(g,x,y,h,a,b,c,s=.4,lean=0)=>{g.fillStyle=c;for(let j=0;j<h;j++){const w=a+(b-a)*j/h,X=x+lean*j;for(let i=-w;i<w;i++)if(s*(1-j/h*.55)*(1-Math.abs(i/w)**3)>bay(X+i&3,y+j&3))g.fillRect(X+i|0,y+j|0,1,1)}};
const L3={A:'75755',B:'65656',C:'74447',D:'65556',E:'74647',F:'74644',G:'74557',H:'55755',I:'72227',J:'11157',K:'55655',L:'44447',M:'57755',N:'65555',O:'75557',P:'75744',Q:'75571',R:'75655',S:'74717',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55722',Z:'71247',0:'75557',1:'26227',2:'71747',3:'71317',4:'55711',5:'74717',6:'74757',7:'71122',8:'75757',9:'75717','.':'00002',',':'00024',' ':'00000'};
const t3=(g,s,x,y,c,k=1)=>{for(const l of String(s)){const m=L3[l]||L3[' '];[...m].forEach((r,j)=>{for(let i=0;i<3;i++)if(+r&(4>>i))R(g,x+i*k,y+j*k,k,k,c)});x+=4*k}};
const O=(g,x,y,w,h,c,k=K)=>{R(g,x-1,y-1,w+2,h+2,k);R(g,x,y,w,h,c)};
const shadow=(g,x,y,w,c='#0c1a14')=>{for(let i=-w;i<w;i++)for(let j=-2;j<=2;j++)if((i/w)**2+(j/2.6)**2<1&&bay(x+i&3,y+j&3)<.62)R(g,x+i,y+j,1,1,c)};
// ── Horacio, as he is on the site: five of his poses, 80 pixels wide each, feet on the bottom line ──
const HIM=new Image(),POSE={door:0,talk:1,cheer:2,deal:3,point:4};const ready=new Promise(ok=>{HIM.onload=()=>ok();HIM.onerror=()=>ok();HIM.src='/look/horacio.png'});
const HRIM={},him=(g,p,x,foot,rim)=>{if(!HIM.naturalWidth)return;g.imageSmoothingEnabled=false;const X=Math.round(x-40),Y=Math.round(foot-80),k=POSE[p];
 if(rim){const id=p+rim,c=HRIM[id]||(HRIM[id]=(()=>{const c=document.createElement('canvas');c.width=c.height=80;const q=c.getContext('2d');q.drawImage(HIM,k*80,0,80,80,0,0,80,80);q.globalCompositeOperation='source-in';q.fillStyle=rim;q.fillRect(0,0,80,80);return c})());for(const[i,j]of[[1,0],[-1,0],[0,-1],[0,1]])g.drawImage(c,X+i,Y+j)}
 g.drawImage(HIM,k*80,0,80,80,X,Y,80,80)};
// ── a unicorn in any skin; o.rim = one bright line all around it, so it stands out from whatever is behind ──
const rimC=document.createElement('canvas');rimC.width=rimC.height=96;const rimG=rimC.getContext('2d');
const uni=(g,x,foot,pose,skin,o={})=>{Rig.wear(skin||null);const p=Rig.draw({...pose,flip:o.flip?1:0}),X=Math.round(x-48),Y=Math.round(foot-59);
 if(o.rim){rimG.globalCompositeOperation='source-over';rimG.clearRect(0,0,96,96);rimG.drawImage(p.cv,0,0);rimG.globalCompositeOperation='source-in';rimG.fillStyle=o.rim;rimG.fillRect(0,0,96,96);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])g.drawImage(rimC,X+a,Y+b)}
 g.drawImage(p.cv,X,Y);Rig.wear(null)};
/** the site's own kit, as the puppet wears it: the colour of every pixel of the sprite, and hats or antlers as they are */
const SKINS={};function skinOf(k){if(!k||k.id==='classic')return null;if(SKINS[k.id])return SKINS[k.id];
 const F=FRAMES[0],m={hoof:kitColor('g',0,0,k)};for(let y=0;y<22;y++)for(let x=0;x<36;x++){if(x>=27&&y>=21)continue;const c=(F[y]||'')[x]||'.',q=x+','+y;m[q]='PVBGgNL'.includes(c)&&c!=='.'?kitColor(c,x,y,k):kitColor('W',x,y,k);if(y>12&&y<21&&c!=='L'&&'KW'.includes(c))m['L'+q]=kitColor('L',x,y,k)}
 return SKINS[k.id]={g:m,leg:kitColor('W',10,22,k),eye:kitColor('E',26,7,k),w:kitColor('w',26,7,k),add:k.addon?k.addon(0):null}}
/** a real ground of the new look, cut to size: n = level 0..7, cut = rows hidden at the bottom, up = rows hidden at the top */
const GR={};function ground(g,W,H,n,o={}){const h=H+(o.cut||0)+(o.up||0),sm=W<230,key=W+'x'+h;let G=GR[key];if(!G){G=GR[key]=mkGround();G.resize(W,h,sm)}G.road=[{s:n,x:0}];G.ready(n);const c=document.createElement('canvas');c.width=W;c.height=h;
 G.back(c.getContext('2d'),o.T||9000,{cam:0,a:n,b:n,f:1,goals:[],excite:o.excite||0});g.drawImage(c,0,-(o.up||0));return{foot:G.foot-(o.up||0),top:G.top-(o.up||0)}}
const JOY={rot:-32,neck:16,fn:[66,-66],ff:[84,-80],bn:[12,-6],bf:[-8,0],tail:-14,face:'joy'};

/* ── rooms ── */
const ROOM={
// the TV studio: rings of light on the back wall, a rig of lamps, people in the dark on both sides, a stage of light
rosco(g,W,H,o={}){const cx=o.cx??W/2|0,cy=o.cy??(H*.45|0),fl=o.fl??(H*.84|0),big=W>170;
 field(g,0,0,W,fl,(x,y)=>{const r=Math.hypot(x-cx,(y-cy)*1.1),v=1-r/(Math.max(W,H)*.62),k=r%26;return lit(M.blue,.03+Math.max(0,v)*.3+(k<1.2?.13:k<2.4?-.05:0)-(x%16===0?.035:0),x,y,.9)});
 if(big)for(const s of[-1,1]){const n=Math.min(10,(W/2-110)/12|0);for(let r=5;r>=0;r--)for(let k=0;k<n+r;k++){const x=cx+s*(W/2-6-k*12-(r&1)*6),y=fl-10-r*11+(k*k*.16|0);if(Math.abs(x-cx)<100)continue;const q=hs(k+r*17,s+4),c=q>.5?'#101a40':'#0c1330';for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)if(i*i+j*j<17)R(g,x+i,y+j,1,1,c);R(g,x-6,y+4,13,8,c);for(let j=-3;j<4;j++)R(g,x-s*4,y+j,1,1,'#2f6cc0');R(g,x-s*6,y+5,1,5,'#234893');if(q>.88){R(g,x-1,y+5,3,4,'#8cc6f0');R(g,x,y+6,1,2,'#dcf3ff')}}}
 field(g,0,fl,W,H-fl,(x,y)=>{const j=y-fl,q=Math.abs(x-cx)/(W*.6);return j===0?'#8cc6f0':j===1?'#2f6cc0':lit(M.blue,.3-j/Math.max(20,H-fl)*.2-q*.22+((x-cx+400)%22===0?.05:0),x,y,.9)});
 const n=Math.max(3,Math.round(W/70));R(g,0,2,W,1,'#434b66');R(g,0,7,W,1,'#434b66');for(let x=0;x<W;x++)if(x%10===(x/10|0)%2*0)R(g,x,3,1,4,'#262a38');
 for(let i=0;i<n;i++){const x=(i+.5)*W/n|0,l=(cx-x)/fl*.55;cone(g,x,11,fl-12,3,big?26:16,'#8cc6f0',.3,l);O(g,x-4,3,8,6,'#262a38');R(g,x-3,9,6,2,'#dcf3ff')}},
// the prize stage: a red curtain pulled aside, a golden sunburst, a polished floor and money, lots of money
money(g,W,H,o={}){const cx=W/2|0,fl=o.fl??(H*.76|0),big=W>170,hw=o.open??(big?W*.3:W*.36),cy=o.cy??fl*.55;
 field(g,0,0,W,fl,(x,y)=>{const a=Math.atan2(y-cy,x-cx),r=Math.hypot(x-cx,y-cy),ray=((a*9/Math.PI+18|0)&1);return lit(M.red,(ray?.12:.045)+Math.max(0,1-r/(hw*1.3))*.26,x,y,.9)});
 const edge=y=>{const t=y/fl;return hw*(1.12-.0*t)+Math.pow(Math.abs(t-.62),1.6)*hw*-.0+(t<.62?Math.pow(1-t/.62,1.7)*-hw*.62:Math.pow((t-.62)/.38,1.5)*-hw*.16)};
 field(g,0,0,W,fl,(x,y)=>{const d=Math.abs(x-cx),e=edge(y);if(d<e)return null;const f=Math.sin((d-e*.55)*.55+Math.sin(y*.03)*1.2);return d-e<1.5?'#f28e6c':lit(M.red,.3+f*.17-Math.min(.12,(d-e)/W*.4),x,y,.5)});
 for(const s of[-1,1]){const y=fl*.62|0,e=edge(y);for(let i=0;i<Math.min(26,W/2-e);i++){const Y=y-i*.12;R(g,cx+s*(e+i),Y,1,4,M.gold[i%4<2?4:3]);R(g,cx+s*(e+i),Y+4,1,1,M.gold[1])}O(g,cx+s*(e+3)-2,y+5,4,7,M.gold[4]);R(g,cx+s*(e+3)-2,y+9,4,1,M.gold[2])}
 const sw=big?46:28;for(let x=0;x<W;x++){const u=((x-cx+sw*40)%sw)/sw,d=7+Math.sin(u*Math.PI)*(big?13:7)|0;for(let j=0;j<d;j++)R(g,x,j,1,1,lit(M.red,.42+Math.sin(j*.9+u*7)*.1-j/d*.12,x,j,.5));R(g,x,d,1,1,M.gold[5]);R(g,x,d+1,1,2,x&1?M.gold[4]:M.gold[2])}
 field(g,0,fl,W,H-fl,(x,y)=>{const j=y-fl,p=(x-cx)/(1+j*.018);return j===0?'#ffe48a':j===1?'#ad6a1a':lit(M.wood,.36-j/Math.max(40,H-fl)*.2+Math.max(0,1-Math.abs(x-cx)/(W*.3))*.16+(Math.abs(((p%19)+19)%19)<1?-.14:0),x,y,.6)});
 const N=big?Math.round(W/34):5;for(let i=0;i<N;i++){const x=(i+.5)*W/N|0;glow(g,x,fl,big?12:7,'#fff2b8',.7);O(g,x-2,fl-1,4,3,'#ffe48a')}
 const stack=(x,y,n)=>{for(let k=0;k<n;k++){const q=(k*7%3)-1,Y=y-k*4;O(g,x-8+q,Y-4,16,4,'#5fbf77');R(g,x-8+q,Y-4,16,1,'#a0e09a');R(g,x-8+q,Y-1,16,1,'#1d6b4b');R(g,x-1+q,Y-4,3,4,'#efe0bf')}};ROOM.stack=(G,x,y,n)=>{const o=g;g=G;stack(x,y,n);g=o};
 if(big)for(const s of[-1,1])for(const[d,n,y]of[[W*.47,9,14],[W*.47-19,12,16],[W*.47-39,7,17],[W*.47-10,5,27],[W*.47-30,4,29],[W*.47-54,3,28]])stack(cx+s*d|0,fl+y,n)},
// the card room: green wallpaper, panelling, football pictures, brass lamps over a big felt table
cards(g,W,H,o={}){const cx=W/2|0,ty=o.ty??(H*.5|0),big=W>170,wp=Math.min(ty-6,big?ty*.6:ty*.62)|0;
 field(g,0,0,W,wp,(x,y)=>{const k=((x>>2)+(y>>2))%4===0&&((x&3)+(y&3))%3===0,v=.1+.13*Math.max(0,1-Math.abs(((x/(W/3))%1)-.5)*1.6);return lit(M.green,v+(k?.1:0),x,y,.6)});
 field(g,0,wp,W,ty-wp+4,(x,y)=>{const j=y-wp,p=((x-cx)%34+34)%34;return j<2?M.wood[j?3:5]:lit(M.wood,.26-j*.002+(p<1?-.16:p<2?.12:p>28&&p<30?-.08:0)+(j===7||j===8&&p>4&&p<26?-.1:0),x,y,.5)});
 const pic=(x,y,w,h,f)=>{O(g,x,y,w,h,M.gold[2]);R(g,x,y,w,1,M.gold[5]);R(g,x+2,y+2,w-4,h-4,'#0f1a24');f(x+2,y+2,w-4,h-4)};
 const pitch=(x,y,w,h)=>{field(g,x,y,w,h,(a,b)=>((a-x)/5|0)&1?'#2f955c':'#1d6b4b');R(g,x+w/2,y,1,h,'#e4fbd0');R(g,x,y,w,1,'#e4fbd0')},shirt=c=>(x,y,w,h)=>{const m=x+w/2;R(g,m-5,y+3,10,h-6,c);R(g,m-8,y+3,16,4,c);R(g,m-2,y+3,4,1,'#fffbe6');R(g,m-1,y+7,3,4,'#fffbe6')},cup=k=>(x,y,w,h)=>{g.imageSmoothingEnabled=false;g.drawImage(Troph.get(k),x+w/2-12,y+1,24,27)};
 if(big&&wp>46){const y=Math.max(8,wp-42);[[-.4,0],[-.27,1],[.2,2],[.33,3]].forEach(([a,i])=>{const x=cx+a*W|0;i===0?pic(x,y+6,40,24,pitch):i===1?pic(x,y,26,32,shirt('#c23a34')):i===2?pic(x,y,26,32,shirt('#4f97dd')):pic(x,y+2,30,32,cup('champion'))})}
 const n=big?3:2;for(let i=0;i<n;i++){const x=big?cx+(i-1)*W*.3|0:i?W-17:17,s=big?1:.62,Y=big?6:2;cone(g,x,Y+12*s|0,ty-10,9*s,(big?62:26),'#ffe0a0',.3);R(g,x-1,0,2,Y,M.gold[2]);const h=12*s|0;for(let j=0;j<h;j++){const w=(5+j*1.5/s*.8)|0;R(g,x-w-1,Y+j,w*2+2,1,K);for(let k=-w;k<w;k++)R(g,x+k,Y+j,1,1,lit(M.green,.66-k/w*.3-j*.02,k,j,.3))}R(g,x-h*1.1,Y+h,h*2.2,2,'#ffe48a')}
 // the table: a wooden rim curving away, felt with its line
 const top=x=>ty+Math.pow(Math.abs(x-cx)/(W*.5),2)*(big?26:9);
 field(g,0,ty,W,H-ty,(x,y)=>{const t=top(x),j=y-t;if(j<0)return null;if(j<1)return M.wood[6];if(j<(big?9:4))return lit(M.wood,.62-j*.05-Math.abs(x-cx)/W*.3,x,y,.4);if(j<(big?11:5))return'#0c2420';const q=Math.hypot((x-cx)/(W*.62),(y-ty-(H-ty)*.3)/(H-ty+20));return lit(M.green,.47-q*.3+(hs(x,y)>.93?.05:0),x,y,.8)});
 for(let x=0;x<W;x++)if((x&7)<5)R(g,x,top(x)*1+(big?22:9)+((x-cx)/W)**2*(big?30:6),1,1,'#a0e09a')},
// the door is only a card: the game itself has its own night street (inout/scene.js)
door(g,W,H,o={}){const b=H-15,cx=W/2|0,dx=Math.min(48,Math.max(38,W/2-19))|0;R(g,0,0,W,H,'#33284f');for(let y=0;y<b;y+=5)for(let x=-6+(y/5&1)*5;x<W;x+=11){const v=hs(x,y);R(g,x,y,10,4,v>.75?'#6f5790':v>.35?'#5f4a80':'#523f72')}
 for(const[x,c,r,s]of[[cx-dx,'#7dd88f',M.green,'IN'],[cx+dx,'#ff7a6a',M.red,'OUT']]){glow(g,x,22,34,r[3],.75);O(g,x-15,24,30,b-24,'#0f0c1c');const open=s==='IN';field(g,x-13,26,26,b-26,(X,Y)=>{const v=1-Math.hypot((X-x)/16,(Y-56)/44);return open?lit(M.fire,.52+v*.42,X,Y,1):lit(M.red,.16+v*.24,X,Y,.8)});
  if(open){R(g,x-13,26,4,b-26,'#1a6b46');R(g,x-9,26,1,b-26,'#0c2420');for(let j=0;j<12;j++)for(let i=0;i<34;i++)if(bay(i,j)<.75-j*.06)R(g,x-15+i+j*.7,b+j,1,1,'#e0903a')}else{for(let k=0;k<2;k++)R(g,x-9+k*10,31,8,b-37,'#4a1420'),R(g,x-9+k*10,31,8,1,'#8a2a34');R(g,x-10,52,2,3,M.gold[5])}
  R(g,x-15,7,31,14,'#120e20');t3(g,s,x-(s==='IN'?7:11),9,c,2);R(g,x-15,7,31,1,c);R(g,x-15,20,31,1,c);R(g,x-15,7,1,14,c);R(g,x+15,7,1,14,c)}
 field(g,0,b,W,H-b,(x,y)=>{const j=y-b;if(Math.abs(x-(cx-dx)-j*.5)<17&&bay(x,y)<.5-j*.03)return'#a8662e';return((x+j*2)%22<1||j%7===0)?'#2c2644':'#403760'});
 glow(g,cx,b*.5|0,40,'#e8b866',.8);cone(g,cx,0,b+4,8,34,'#ffe6b0',.3)}};

const card10=(g,x,y,s,c,dn)=>{O(g,x,y,15,21,dn?'#234893':'#fbf3df');if(dn){for(let j=1;j<20;j++)for(let i=1;i<14;i++)if((i+j)%4===0||(i-j+40)%4===0)R(g,x+i,y+j,1,1,'#8cc6f0');return}R(g,x+14,y,1,21,'#d2bd9a');R(g,x,y+20,15,1,'#d2bd9a');t3(g,s,x+2,y+2,c);const X=x+7,Y=y+13;for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const a=Math.abs(i);if(c===M.red[3]?(j<0?Math.hypot(a-2,j+1.4)<2.4:a+j<4.4):(j<=0?a*1.1-j<3.2&&j>-5:Math.hypot(a-2,j-1.2)<2.3||(a<1&&j<5)))R(g,X+i,Y+j,1,1,c)}};
const chip=(g,x,y,m,n)=>{for(let k=0;k<n;k++){const Y=y-k*3;for(let j=-3;j<=3;j++)for(let i=-6;i<=6;i++)if((i/6.4)**2+(j/3)**2<=1.25)R(g,x+i,Y+j+1,1,1,K);for(let j=-3;j<=3;j++)for(let i=-6;i<=6;i++){const d=(i/6)**2+(j/2.6)**2;if(d<=1)R(g,x+i,Y+j,1,1,d>.62&&((Math.atan2(j*2.2,i)*4/Math.PI+8|0)&1)?'#fffbe6':d<.4?m[4]:m[3])}}};
const note=(g,x,y,f)=>{f?(O(g,x,y,7,4,'#5fbf77'),R(g,x,y,7,1,'#a0e09a'),R(g,x+3,y+1,1,2,'#1d6b4b')):(O(g,x,y+1,5,2,'#a0e09a'),R(g,x,y+2,5,1,'#5fbf77'))};

const SC={
/* the podium stands on a floodlit night pitch turned down low, each unicorn in its own light with a bright line around it */
podium(g,W,H,s,mood){const f=ground(g,W,H,4,{up:Math.max(0,190-H),excite:.9,cut:W<230?30:40}),cx=W/2|0,b=Math.min(H-7,f.foot+7),ww=Math.min(62,Math.floor(W/3.15)),pos=[];SC.pod=b;
 field(g,0,0,W,H,(x,y)=>{const v=Math.min(.86,.44+Math.abs(x-cx)/W*.5+(y<f.top?.22:0));return v>bay(x,y)?'#0a1026':null});g.fillStyle='#0a102680';g.fillRect(0,0,W,H);
 const P=[[1,cx-ww,26,'silver'],[2,cx+ww,18,'bronze'],[0,cx,38,'gold']];
 for(const[i,x,h]of P)if(s[i]!==undefined){cone(g,x,0,b-h,5,24,'#6f9fe0',i?.36:.5);for(let j=-22;j<4;j++){const w=20*Math.sqrt(Math.max(0,1-((j+9)/14)**2));for(let k=-w;k<w;k++)if(bay(x+k&3,b-h-9+j&3)<.3)R(g,x+k,b-h-9+j,1,1,'#28467e')}}
 for(const[i,x,h,m]of P){const w=ww-2,r=M[m],y=b-h;R(g,x-w/2-1,y-1,w+2,h+2,K);field(g,Math.round(x-w/2),y,w,h,(X,Y)=>lit(r,.62-(X-x+w/2)/w*.3-(Y-y)/h*.2,X,Y,.4));R(g,x-w/2,y,w,2,r[6]);R(g,x-w/2,y+2,w,1,r[4]);const q=String(i+1),z=i===2?2:3;t3(g,q,x-z*1.5+1,y+(i===2?6:9),r[0],z);t3(g,q,x-z*1.5,y+(i===2?5:8),r[6],z);
  if(s[i]!==undefined)uni(g,x-2,y,i===0?JOY:i===1?{neck:-8}:{},s[i],{flip:i===2,rim:'#fffbe6'});pos[i]=[x,y-(i===0?42:33)]}
 const c=['#f7c545','#fbf3df','#de5d47','#4f97dd','#5fbf77'];for(let i=0;i<W/7;i++){const x=hs(i,1)*W|0,y=hs(i,2)*b*.7|0;R(g,x,y,1+(i&1),2-(i&1),c[i%5])}
 return pos},
/** full time: the ground you reached, with your unicorn; from 300 points on it is up on its hind legs */
full(g,W,H,skin,lv=4,happy=true){const f=ground(g,W,H,lv,{excite:happy?1:.3,cut:W<230?27:38,up:Math.max(0,170-H)}),x=W*(W<230?.74:.76)|0;shadow(g,x,f.foot,16);uni(g,x,f.foot+1,happy?JOY:{neck:-6},skin,{rim:'#fffbe6'});if(happy){const c=['#f7c545','#fbf3df','#de5d47','#4f97dd','#5fbf77'];for(let i=0;i<W/4;i++)R(g,hs(i,1)*W,hs(i,2)*f.foot*1.05,1+(i&1),2-(i&1),c[i%5])}},
door(g,W,H){ROOM.door(g,W,H);const cx=W/2|0;shadow(g,cx,H-3,30,'#141026');him(g,'door',cx+1,H,'#fdf3dc')},
rosco(g,W,H){const cx=W/2|0,cy=H*.5|0;ROOM.rosco(g,W,H,{cx,cy:cy-2,fl:H-9});glow(g,cx,cy,44,'#2f6cc0',.9);
 const S='ABCDEFGHIJKLMNOPQRSTUVWXYZ',n=22,r=Math.min(cy-6,H*.44),rx=Math.min(r+16,W/2-7);
 for(let i=0;i<n;i++){const a=-Math.PI/2+i*2*Math.PI/n,x=Math.round(cx+Math.cos(a)*rx)-4,y=Math.round(cy+Math.sin(a)*r)-4,m=i<9?(i===3||i===6?M.red:M.green):i===9?M.gold:M.blue;if(y>H-9)continue;O(g,x,y,8,8,m[3]);R(g,x,y,8,1,m[5]);R(g,x,y,1,8,m[4]);R(g,x,y+7,8,1,m[2]);t3(g,S[i],x+3,y+2,i===9?K:'#fffbe6')}
 him(g,'talk',cx,H)},
money(g,W,H){const cx=W/2|0,fl=H-12;ROOM.money(g,W,H,{fl,open:Math.min(52,W*.42),cy:50});
 O(g,cx-43,4,86,20,M.gold[2]);R(g,cx-43,4,86,1,M.gold[5]);R(g,cx-40,7,80,14,'#160f22');t3(g,'1,000,000',cx-35,9,'#ffe48a',2);R(g,cx-43,23,86,1,M.gold[1]);for(let i=0;i<15;i++)for(const y of[5,22])R(g,cx-41+i*5.8,y,1,1,(i+(y>9?1:0))%2?'#fffbe6':'#fdb52f');
 for(const s of[-1,1]){ROOM.stack(g,cx+s*54,H-3,8);ROOM.stack(g,cx+s*38,H-1,4)}him(g,'cheer',cx,H);for(let i=0;i<9;i++){const s=i&1?1:-1;note(g,cx+s*(30+hs(i,3)*30),28+hs(i,4)*40|0,i%3)}},
cards(g,W,H){const cx=W/2|0,ty=H-27;ROOM.cards(g,W,H,{ty:ty+1});him(g,'deal',cx+7,H-13);field(g,0,ty,W,H-ty,(x,y)=>{const t=ty+13+Math.pow(Math.abs(x-cx)/(W*.5),2)*-1,j=y-t;if(j<0)return null;return j<1?M.wood[6]:j<4?lit(M.wood,.56-j*.05,x,y,.4):lit(M.green,.42,x,y,.8)});
 card10(g,cx-58,H-29,'10',M.red[3]);card10(g,cx-41,H-24,'8',K);chip(g,cx+44,H-6,M.red,5);chip(g,cx+57,H-5,M.gold,3);chip(g,cx+31,H-4,M.blue,1)},
duel(g,W,H,s){const f=ground(g,W,H,3,{up:Math.max(0,176-H),cut:W<230?29:40,excite:.9}),cx=W/2|0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const e=cx+Math.round((H/2-y)*.22),l=x<e,d=Math.abs(x-e)/W*2,k=Math.min(3,Math.floor(d*3+bay(x,y)*.6));R(g,x,y,1,1,l?`rgba(196,30,44,${.12+k*.12})`:`rgba(28,70,200,${.14+k*.13})`)}
 for(let y=0;y<H;y++){const e=cx+Math.round((H/2-y)*.22);if(y<16||y>f.foot-26&&y<f.foot-4)continue;R(g,e,y,1,1,'#fffbe6');if(y%3===0)R(g,e+(hs(y,9)>.5?1:-1),y,1,1,'#ffe48a')}
 const y=f.foot+1,d=Math.min(34,W*.19);for(const[x,k,fl]of[[cx-d,s[0],0],[cx+d,s[1],1]]){shadow(g,x,y,17);uni(g,x,y+1,{neck:-12,fn:[26,-52],tail:16,face:'focus'},k,{flip:fl,rim:'#fffbe6'})}
 glow(g,cx,y-14,12,'#fff6cf',.9);const B=['..KKK..','.KwwwK.','KwwkwwK','KwkkkwK','KwwkwwK','.KwwwK.','..KKK..'];B.forEach((r,j)=>[...r].forEach((v,i)=>v!=='.'&&R(g,cx-3+i,y-17+j,1,1,{K,w:'#fbf6e8',k:'#3a4157'}[v])));
 const bw=Math.min(60,W*.32|0);for(const[l,v]of[[1,.78],[0,.46]]){const x=l?cx-12-bw:cx+12;O(g,x-1,7,bw+2,8,'#0d1220');const w=bw*v|0,m=l?M.red:M.blue,X=l?x+bw-w:x;R(g,X,8,w,6,m[3]);R(g,X,8,w,1,m[5]);R(g,X,13,w,1,m[2])}t3(g,'VS',cx-7,6,K,2);t3(g,'VS',cx-7,5,'#ffe48a',2)},
/* the storeroom: shelves to the ceiling, a match on the old TV, and a reading lamp over your unicorn. o.page = background of the Archive itself */
arch(g,W,H,skin,o={}){const cx=o.cx??(W*.5|0),b=o.b??H-13;R(g,0,0,W,H,'#1f1629');const sp=[M.red,M.blue,M.gold,M.green,M.violet,M.cream,M.bronze],rows=Math.ceil((b-4)/22);
 for(let r=0;r<rows;r++){const y=b-22-r*22;R(g,0,y,W,20,'#2c1d33');for(let x=1,k=0;x<W;k++){const v=hs(k+r*31,5);if(v>.93){g.imageSmoothingEnabled=false;g.drawImage(Troph.get(['champion','rosco','boot','million','deepcut'][(k+r)%5]),0,10,48,44,x,y+1,19,17.4);x+=21;continue}if(v>.8){O(g,x+1,y+7,17,12,M.wood[3]);R(g,x+1,y+7,17,2,M.wood[5]);O(g,x+5,y+11,9,4,'#efe0bf');R(g,x+6,y+13,7,1,'#7c6656');x+=21;continue}const w=2+(v*10|0)%4,h=11+(hs(k,r+3)*7|0),m=sp[(hs(k,r+9)*7)|0];R(g,x,y+20-h,w+1,h,K);R(g,x,y+21-h,w,h-1,m[2]);R(g,x,y+21-h,1,h-1,m[3]);if(w>2)R(g,x+1,y+24-h,w-1,2,m[5]);x+=w+1}R(g,0,y+20,W,2,M.wood[4]);R(g,0,y+22,W,1,M.wood[1])}
 for(let x=W*.02|0;x<W;x+=Math.max(58,W/(W>300?6:3)|0)){O(g,x,0,4,b,M.wood[2]);R(g,x,0,1,b,M.wood[4])}for(let j=0;j<H-b;j++)for(let i=0;i<W;i++)R(g,i,b+j,1,1,j===0?M.wood[4]:(j%5===0||(i+((j/5|0)&1)*17)%34===0)?M.wood[1]:M.wood[2]);
 const ux=cx-22,rx=o.page?W*.34:W*.4;field(g,0,0,W,b,(x,y)=>{const d=o.page?1.1:Math.hypot((x-cx)/rx,(y-b+16)/(Math.min(H,150)*.7)),k=Math.min(3,Math.floor(d*1.9+bay(x,y)*.5-.3));if(k<=0)return null;return k>=3||bay(x+1,y+2)<[0,.34,.62][k]?'#150d20':null});
 // behind the unicorn the shelves fall into shadow and the lamp's light takes over, so white, black and gold skins all stand out
 field(g,ux-30,b-52,60,52,(x,y)=>Math.hypot((x-ux)/29,(y-b+20)/32)<1?(bay(x,y)<.8-Math.hypot((x-ux)/29,(y-b+20)/32)*.35?'#3a2740':null):null);cone(g,ux,b-62>0?b-62:0,Math.min(62,b)+4,6,27,'#ffdf9a',.4);R(g,ux,0,1,Math.max(1,b-68),'#0d0810');for(let j=0;j<6;j++){const w=4+j*1.5|0;R(g,ux-w-1,b-69+j,w*2+2,1,K);R(g,ux-w,b-69+j,w*2,1,j<2?M.gold[5]:M.gold[3])}
 const tx=cx+27,ty=b-37;glow(g,tx-6,ty+12,34,'#2f955c',.5);O(g,tx-19,b-7,38,8,M.wood[3]);R(g,tx-19,b-7,38,1,M.wood[5]);O(g,tx-17,ty,34,29,M.wood[2]);R(g,tx-17,ty,34,1,M.wood[4]);O(g,tx-14,ty+3,23,21,'#0c2420');for(let j=0;j<21;j++)for(let i=0;i<23;i++)R(g,tx-14+i,ty+3+j,1,1,j<7?((i*3+j*5)%7<3?'#dcf3ff':'#4f97dd'):(j&1)?'#5fbf77':((i/5|0)&1)?'#a0e09a':'#7fd08c');R(g,tx-3,ty+3+7,1,14,'#fffbe6');R(g,tx-8,ty+15,3,3,'#de5d47');R(g,tx+2,ty+13,3,3,'#fffbe6');R(g,tx-14,ty+3,8,1,'#ffffff');for(let k=0;k<3;k++)O(g,tx+12,ty+6+k*6,3,3,k?M.gold[4]:M.red[4]);for(let i=0;i<10;i++){R(g,tx-2-i*.8,ty-1-i,1,1,'#c6d0e0');R(g,tx+2+i*.8,ty-1-i,1,1,'#c6d0e0')}
 for(let j=0;j<9;j++)for(let i=-26-j;i<26+j;i++)if(bay(i+99,j)<.55-j*.05)R(g,ux+i,b+1+j,1,1,'#c99a5e');shadow(g,ux+1,b+4,16,'#2a1a18');uni(g,ux,b+5,{neck:-4},skin,{rim:'#fffbe6'});for(const[x,n]of[[cx-56,4],[cx+60,3]])for(let k=0;k<n;k++){const m=sp[(k*3+n)%7],q=(k*5%3)-1;O(g,x-9+q,b-2-k*5,19,4,m[2]);R(g,x-9+q,b-2-k*5,19,1,m[4]);R(g,x+7+q,b-1-k*5,2,2,'#efe0bf')}}};
/* the same games when the picture is small: one flat colour, Horacio's head close up and one big thing that says which game it is.
   Drawn about 52 high, so every pixel stays big enough to read */
const MINI={rosco:['talk','#1f4f9c','#3f86d6',68,0],money:['cheer','#8a1f2c','#d2513f',68,1],cards:['deal','#17634a','#33a06a',77,-2],door:['door','#c9742a','#f6bd4e',75,3]};
function mini(g,W,H,id){const[p,c0,c1,ft,ox]=MINI[id],s=Math.max(0,W-62),cx=Math.round(W*.5+Math.min(20,(W<60?13:11)+s*.12)),lx=Math.max(16,Math.round(cx-31-Math.min(9,s*.12))),cy=H*.5|0;
 R(g,0,0,W,H,c0);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(Math.hypot(x-cx,y-H*.56)<H*.52)R(g,x,y,1,1,c1);R(g,0,H-3,W,3,'#0003');
 him(g,p,cx+ox,ft+Math.max(0,H-52)*.6,'#fdf3dc');
 const tile=(x,y,w,h,m,t,k)=>{O(g,x,y,w,h,m[3]);R(g,x,y,w,2,m[5]);R(g,x,y+h-3,w,3,m[2]);t3(g,t,Math.round(x+(w-t.length*4*k+k)/2),Math.round(y+(h-5*k)/2),'#fffbe6',k)};
 if(id==='rosco')tile(lx-11,cy-12,22,24,M.green,'A',3);
 if(id==='money'){for(let i=0;i<3;i++){O(g,lx-13+(i&1),cy+14-i*6,26,5,'#5fbf77');R(g,lx-13+(i&1),cy+14-i*6,26,1,'#a0e09a');R(g,lx-3+(i&1),cy+14-i*6,6,5,'#fdf3dc')}tile(lx-13,cy-19,26,17,M.gold,'1M',2)}
 if(id==='cards'){O(g,lx-13,cy-17,18,27,'#234893');R(g,lx-11,cy-15,14,23,'#4f97dd');O(g,lx-6,cy-12,19,28,'#fbf3df');R(g,lx+12,cy-12,1,28,'#d2bd9a');['.XX..XX.','XXXXXXXX','XXXXXXXX','XXXXXXXX','.XXXXXX.','..XXXX..','...XX...'].forEach((r,j)=>[...r].forEach((v,i)=>v==='X'&&R(g,lx-5+i*2,cy-4+j*2,2,2,'#c23a34')))}
 if(id==='door'){tile(lx-13,cy-17,27,16,M.green,'IN',2);tile(lx-13,cy+3,27,16,M.red,'OUT',2)}}
/* the four games as icons, 18 dots square: one thing each, nothing behind it. For the row of games under the stadium */
function icon(g,id){
 if(id==='rosco'){O(g,2,2,14,14,M.green[3]);R(g,2,2,14,1,M.green[5]);R(g,2,14,14,2,M.green[2]);['..XX..','.XXXX.','XX..XX','XXXXXX','XX..XX','XX..XX','XX..XX'].forEach((r,j)=>[...r].forEach((v,i)=>v==='X'&&R(g,6+i,5+j,1,1,'#fffbe6')))}
 if(id==='money'){for(const[x,y]of[[2,11],[3,7],[1,3]]){O(g,x,y,14,4,'#5fbf77');R(g,x,y,14,1,'#a0e09a');R(g,x,y+3,14,1,'#2f955c');R(g,x+5,y,4,4,'#fdf3dc');R(g,x+5,y+3,4,1,'#d2bd9a')}}
 if(id==='cards'){O(g,2,2,9,12,'#2d5aa0');R(g,3,3,7,10,'#4f97dd');O(g,6,4,10,12,'#fbf3df');R(g,15,4,1,12,'#d2bd9a');['.X.X.','XXXXX','XXXXX','.XXX.','..X..'].forEach((r,j)=>[...r].forEach((v,i)=>v==='X'&&R(g,8+i,7+j,1,1,'#c23a34')))}
 if(id==='door'){O(g,3,1,12,15,'#cfc6d6');R(g,5,3,8,13,'#1d1a2b');R(g,5,3,8,13,'#ffd98a');R(g,5,3,8,2,'#fff2b8');O(g,5,3,4,13,'#8a4b2a');R(g,5,3,1,13,'#b56a3c');R(g,7,9,1,2,'#f7c545');R(g,1,16,16,1,K)}}
/* the Archive when small: a wall of numbered boxes, one open on the floor with old match days sticking out, and your unicorn */
function miniArch(g,W,H,skin){const fl=H-7,wide=W>104;R(g,0,0,W,H,'#4a2f3c');const bw=25,rh=19,n=Math.ceil(W/bw)+1,x0=Math.round((W-n*bw)/2),col=[M.blue,M.red,M.green,M.gold];
 for(let r=0;r*rh<fl;r++){const y=fl-rh*(r+1);for(let i=0;i<n;i++){const x=x0+i*bw,m=col[(i+r*3)%4];R(g,x+2,y+2,bw-4,rh-5,m[2]);R(g,x+2,y+2,bw-4,3,m[3]);R(g,x+7,y+8,bw-14,5,'#e9dcb8')}R(g,0,y+rh-3,W,3,'#8a5a36');R(g,0,y+rh-1,W,1,'#5c3826')}
 g.fillStyle='#2a182466';g.fillRect(0,0,W,fl);R(g,0,fl,W,H-fl,'#8a5a36');R(g,0,fl,W,1,'#c08a52');
 const solo=W<68,ux=Math.round(W/2+(wide?Math.min(26,W*.15):16)),bx=solo?W>>1:Math.round(W/2-(wide?Math.min(26,W*.15):17));for(let y=0;y<fl;y++)for(let x=0;x<W;x++){const d=Math.hypot(x-W/2,(y-fl+16)*1.15);if(d<(wide?48:33))R(g,x,y,1,1,d<(wide?46:31)?'#e8b866':'#c98f4e')}
 // the open box: three match-day cards, the box and its label
 [[-13,-11,'#fdf3dc'],[-4,-16,'#fbe08a'],[6,-10,'#bfe4ff']].forEach(([x,y,c],i)=>{O(g,bx+x-1,fl-17+y,11,22,c);R(g,bx+x-1,fl-17+y,11,3,i===1?'#c23a34':'#de5d47');t3(g,String([7,21,14][i]),bx+x+(i?1:3),fl-13+y,K)});
 O(g,bx-17,fl-18,34,19,'#c98f4e');R(g,bx-17,fl-18,34,3,'#e6b36c');R(g,bx-17,fl-2,34,3,'#8a5a36');O(g,bx-9,fl-12,18,8,'#fdf3dc');R(g,bx-6,fl-10,12,1,K);R(g,bx-6,fl-7,8,1,'#8d7c62');
 if(solo)return;shadow(g,ux+1,fl+1,15,'#4a2a20');uni(g,ux,fl+2,{neck:-4},skin,{rim:'#fdf3dc'})}
/** one shelf of the cabinet, lit from above; list = [{id, won}] */
function shelf(g,W,H,list,sel,n=list.length,put){const r=M.wood,b=H-19;for(let y=0;y<H;y++)for(let x=0;x<W;x++)R(g,x,y,1,1,lit(M.blue,.035+.05*(1-y/H),x,y,.5));
 for(let x=0;x<W;x+=16)for(let y=6;y<b;y++)if(bay(x,y)<.4)R(g,x,y,1,1,'#0c142c');
 list.forEach((t,i)=>{const cx=Math.round(W/n*(i+.5));if(t.won){for(let y=6;y<b;y++){const w=7+(y-6)*.22;for(let k=-w;k<w;k++)if((.62-(y/b)*.2)*(1-Math.abs(k/w)**2.4)>bay(cx+k&3,y&3))R(g,cx+k,y,1,1,y<b*.45?'#3a5f9e':'#2c4c86')}for(let q=0;q<14;q++)for(let j=-3;j<=3;j++);}
  O(g,cx-4,3,8,3,M.gold[t.won?4:1]);R(g,cx-3,6,6,1,t.won?'#fffbe6':'#241a20')});
 R(g,0,0,W,3,r[2]);R(g,0,3,W,1,r[0]);R(g,0,0,W,1,r[4]);
 R(g,0,b,W,5,'#16264a');for(let x=0;x<W;x++)if(bay(x,1)<.5)R(g,x,b,1,1,'#5c7fb8');
 list.forEach((t,i)=>{const cx=Math.round(W/n*(i+.5));if(put)put(g,t,cx,b);else{const c=Troph.get(t.id,t.won?'':'lock');if(t.won){for(let j=0;j<5;j++)g.drawImage(c,0,50-j,48,1,cx-24,b+1+j,48,1);for(let j=0;j<5;j++)for(let k=-22;k<22;k++)if(bay(k+cx,j)<.35+j*.13)R(g,cx+k,b+j,1,1,'#16264a')}g.drawImage(c,cx-24,b-53+1)}
  if(sel===t.id){const q=t.hw||24,u=t.up||54,e=b-(t.hw?3:1);for(const s of[-1,1])for(const y of[b-u,e])R(g,cx+s*q-(s>0?6:0),y,7,1,'#ffe48a');for(const s of[-1,1]){R(g,cx+s*q,b-u,1,7,'#ffe48a');R(g,cx+s*q,e-6,1,7,'#ffe48a')}}});
 R(g,0,b+5,W,14,r[2]);for(let y=0;y<14;y++)for(let x=0;x<W;x++)R(g,x,b+5+y,1,1,lit(r,.42-y*.014+Math.sin(x*.05+Math.sin(y*1.9)*1.6)*.05,x,y,.7));R(g,0,b+5,W,1,r[6]);R(g,0,b+6,W,1,r[4]);R(g,0,H-1,W,1,r[0]);
 list.forEach((t,i)=>{const cx=Math.round(W/n*(i+.5)),w=Math.min(W/n-4,t.hw?84:58)|0;O(g,cx-w/2,b+8,w,8,t.won?M.gold[3]:'#3a2a26',r[0]);if(t.won){R(g,cx-w/2,b+8,w,1,M.gold[5]);R(g,cx-w/2,b+15,w,1,M.gold[2])}if(t.tc){R(g,cx-w/2,b+7,w,1,r[0]);O(g,cx-w/2,b+6,w,2,t.tc,r[0])}});
 if(!put)for(let y=4;y<b;y++)for(const[o,w]of[[W*.18,5],[W*.18+9,2],[W*.71,4]]){const x=o+(b-y)*.5;for(let i=0;i<w;i++)if(bay(x+i&3,y&3)<.16)R(g,x+i,y,1,1,'#a9c8ee')}}
/* a unicorn on a shelf: its kit on, in its own light; one you haven't won is only a shape with a padlock; a surprise is a wrapped present */
const silC=document.createElement('canvas');silC.width=silC.height=96;const silG=silC.getContext('2d');
const lockI=(g,x,y)=>{O(g,x-4,y,9,7,M.gold[4]);R(g,x-4,y,9,1,M.gold[5]);R(g,x-4,y+6,9,1,M.gold[2]);R(g,x,y+2,1,3,K);for(const[a,b,w,h]of[[-3,-4,1,4],[3,-4,1,4],[-2,-5,5,1]])R(g,x+a,y+b,w,h,'#c6d0e0')};
function unicornOn(g,t,cx,b,o={}){const f=b+1;R(g,cx-17,b-1,35,1,'#0a0e18');R(g,cx-17,b,35,3,t.won?M.gold[3]:'#26304a');R(g,cx-17,b,35,1,t.won?M.gold[5]:'#34445f');R(g,cx-18,b,1,3,K);R(g,cx+18,b,1,3,K);
 if(t.gift){const m=t.gift===2?M.green:M.red;O(g,cx-12,b-21,24,20,m[2]);R(g,cx-12,b-21,24,5,m[3]);R(g,cx-12,b-21,24,1,m[4]);R(g,cx-2,b-21,4,20,M.gold[4]);R(g,cx-12,b-12,24,3,M.gold[4]);for(const s of[-1,1]){O(g,cx+(s<0?-9:2),b-27,7,5,M.gold[4]);R(g,cx+(s<0?-7:4),b-25,3,1,M.gold[2])}return}
 if(t.won)return uni(g,cx-1,f,o.pose||{neck:-3},t.skin,{rim:'#fdf3dc'});
 Rig.wear(t.skin||null);const p=Rig.draw({neck:-3});silG.globalCompositeOperation='source-over';silG.clearRect(0,0,96,96);silG.drawImage(p.cv,0,0);Rig.wear(null);silG.globalCompositeOperation='source-in';silG.fillStyle='#3a4e78';silG.fillRect(0,0,96,96);for(const[i,j]of[[1,0],[-1,0],[0,-1]])g.drawImage(silC,cx-49+i,f-59+j);silG.fillStyle='#1c2844';silG.fillRect(0,0,96,96);g.drawImage(silC,cx-49,f-59);lockI(g,cx-3,b-22)}
/* a picture in a gold frame, hung on the back wall; covered with a cloth until you win it. im = image or a painter */
function framed(g,x,y,w,h,t){const r=t.won?M.gold:M.wood;O(g,x,y,w,h,r[3]);R(g,x,y,w,1,r[5]);R(g,x,y,1,h,r[5]);R(g,x,y+h-1,w,1,r[1]);R(g,x+w-1,y,1,h,r[1]);R(g,x+2,y+2,w-4,h-4,r[1]);const X=x+3,Y=y+3,a=w-6,b=h-6;
 if(!t.won){field(g,X,Y,a,b,(i,j)=>lit(M.violet,.2+Math.abs(Math.sin((i-X)*.32+Math.sin((j-Y)*.12)))*.24-(j-Y)/b*.08,i,j,.5));return lockI(g,x+(w>>1),y+(h>>1)-1)}
 if(typeof t.im==='function')t.im(g,X,Y,a,b);else if(t.im&&t.im.naturalWidth){const s=Math.max(a/t.im.naturalWidth,b/t.im.naturalHeight),sw=a/s,sh=b/s;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(t.im,(t.im.naturalWidth-sw)/2,(t.im.naturalHeight-sh)/2,sw,sh,X,Y,a,b);g.imageSmoothingEnabled=false}else R(g,X,Y,a,b,'#16264a')}
const pictureOn=(g,t,cx,b,w)=>{const h=Math.min(b-14,w*.6|0),y=(b-h>>1)+2;for(let j=0;j<6;j++){R(g,cx-j-1,y-6+j,1,1,M.gold[2]);R(g,cx+j+1,y-6+j,1,1,M.gold[2])}R(g,cx-1,y-8,3,2,M.gold[4]);framed(g,cx-(w>>1),y,w,h,t);t.hw=(w>>1)+3;t.up=b-y+3};
/* the wooden case. frame(): a 24px tile, 9px of moulding on each side (for border-image); cornice(): the top with its brass plate; drawer(): one tab */
const grain=(r,x,y,v,vert)=>{const a=vert?y:x,c=vert?x:y;return lit(r,v+Math.sin(a*.21+Math.sin(c*1.7)*1.8)*.05+(hs(c,(a/24|0)+3)>.8?-.06:0),x,y,.6)};
function frame(k=4){const n=42,B=9,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),r=M.wood;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const l=x,t=y,R_=n-1-x,b=n-1-y,d=Math.min(l,t,R_,b);if(d>=B)continue;const vert=Math.min(l,R_)<Math.min(t,b),lite=d===l||d===t;let q;if(d===0)q=K;else if(d===1)q=r[lite?6:3];else if(d===2)q=r[lite?5:2];else if(d<6)q=grain(r,vert?x:(x%24),vert?(y%24):y,lite?.56:.44,vert);else if(d===6)q=r[lite?2:4];else if(d===7)q=M.gold[lite?3:4];else q='#0a0e18';R(g,x,y,1,1,q)}
 for(const[X,Y,sx,sy]of[[0,0,1,1],[n-1,0,-1,1],[0,n-1,1,-1],[n-1,n-1,-1,-1]]){const p=(i,j,cl)=>R(g,X+i*sx,Y+j*sy,1,1,cl);for(let j=1;j<9;j++)for(let i=1;i<9;i++){const e=i===1||j===1,z=i===8||j===8;p(i,j,z?M.gold[1]:e?M.gold[5]:M.gold[(i+j)%5===0?4:3])}for(let j=3;j<6;j++)for(let i=3;i<6;i++)p(i,j,i===3&&j===3?M.gold[6]:i+j>8?M.gold[1]:M.gold[2])}
 const o=document.createElement('canvas');o.width=o.height=n*k;const q=o.getContext('2d');q.imageSmoothingEnabled=false;q.drawImage(c,0,0,n*k,n*k);return o.toDataURL()}
function cornice(g,W,H,pw=0){const r=M.wood,cx=W>>1;const st=[[0,3,0,6,5],[3,4,2,4,3],[7,2,4,5,3],[9,5,4,3,2],[14,2,5,5,4],[16,H-16,6,4,3]];
 for(const[y,h,i]of st)R(g,i,y,W-i*2,h+1,K);for(const[y,h,q,a]of st)for(let j=0,i=q+1;j<h;j++)for(let x=i;x<W-i;x++)R(g,x,y+j,1,1,j===0?r[Math.min(6,a+1)]:grain(r,x,y+j,a/7+.04-j*.012));
 for(let x=6+((W-12)%8>>1);x<W-10;x+=8){R(g,x,9,5,4,r[5]);R(g,x,9,5,1,r[6]);R(g,x,13,5,1,r[1]);R(g,x+5,9,3,5,r[1])}R(g,6,14,W-12,1,r[0]);R(g,5,7,W-10,1,M.gold[3]);
 if(pw){const x=cx-(pw>>1),y=17,h=H-20;O(g,x,y,pw,h,M.gold[3]);R(g,x,y,pw,1,M.gold[5]);R(g,x,y+h-1,pw,1,M.gold[1]);R(g,x+2,y+2,pw-4,h-4,M.gold[4]);R(g,x+2,y+2,pw-4,1,M.gold[2]);for(const i of[3,pw-5])for(const j of[3,h-5]){R(g,x+i,y+j,2,2,M.gold[1]);R(g,x+i,y+j,1,1,M.gold[6])}}
 else R(g,0,H-1,W,1,K)}
function drawer(g,W,H,on){const r=M.wood;R(g,0,0,W,H,K);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)R(g,x,y,1,1,grain(r,x,y,on?.66:.42));R(g,1,1,W-2,1,r[on?6:5]);R(g,1,1,1,H-2,r[on?6:5]);R(g,1,H-2,W-2,1,r[1]);R(g,W-2,1,1,H-2,r[1]);const m=on?M.gold:r,X=4,w=W-8,h=H-8;R(g,X-1,3,w+2,h+2,r[on?1:0]);R(g,X,4,w,h,on?m[4]:r[2]);R(g,X,4,w,1,on?m[6]:r[1]);R(g,X,3+h,w,1,on?m[2]:r[3])}
/** draw f(g,W,H) into el at px screen pixels per art pixel; the middle stays in view. Returns what f returned */
function into(el,px,f){let c=el.querySelector(':scope>canvas.uca');if(!c){c=document.createElement('canvas');c.className='uca';c.setAttribute('aria-hidden','true');el.prepend(c)}const w=el.clientWidth,h=el.clientHeight,W=Math.ceil(w/px/2)*2,H=Math.ceil(h/px);if(!W||!H)return null;if(c.width!==W||c.height!==H){c.width=W;c.height=H}else c.getContext('2d').clearRect(0,0,W,H);
 c.style.cssText=`position:absolute;top:0;left:${Math.round((w-W*px)/2)}px;width:${W*px}px;height:${H*px}px;max-width:none;image-rendering:pixelated`;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;return{r:f(g,W,H),W,H,c}}
return{Rig,mkGround,ground,Troph,SC,mini,icon,miniArch,ROOM,shelf,unicornOn,framed,pictureOn,frame,cornice,drawer,JOY,skinOf,into,ready,R,bay,hs,glow,cone,field,lit,M,note,him,uni}})();
