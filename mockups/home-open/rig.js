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
