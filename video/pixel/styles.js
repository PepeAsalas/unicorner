// Other hands for the same cast: man(P,pose,s) drawn in four ways, chosen with ?style= (long, toon, chunk, arcade). Same joints and return value as man.js,
// so every film can be shot again in any of them. Nobody here faces the camera like a passport photo: heads are drawn three-quarter, to the right, and mirrored.
import{ramp,mix,INK,bay}from'./px.js';
const D=Math.PI/180,LX=-.62,LY=-.68;
// ── drawing on a small grid ──
function sheet(w,h,o){const B=new Array(w*h).fill(0);let L=null;const S={w,h,B,set(x,y,c){x|=0;y|=0;if(c&&x>=0&&y>=0&&x<w&&y<h)L[y*w+x]=c},
 /** one part: a line in its own dark tone where it covers another, and a small contact shadow on what lies under it */
 part(f,q={}){L=new Array(w*h).fill(0);f();const ln=q.line??o.line,sh=q.cast??o.cast;const C=B.slice();if(sh)for(let y=0;y<h-sh;y++)for(let x=0;x<w-1;x++)if(L[y*w+x])for(let k=1;k<=sh;k++){const i=(y+k)*w+x+(k>1?1:0);if(!L[i]&&B[i])C[i]=mix(B[i],'#2a1c50',.34)}
  if(ln)for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(L[i]||!B[i])continue;const n=L[i-1]||L[i+1]||L[i-w]||L[i+w];if(n)C[i]=mix(n,INK,ln)}for(let i=0;i<w*h;i++)B[i]=L[i]||C[i]},
 poly(P,f){let a=1e9,b=-1e9;for(const p of P){a=Math.min(a,p[1]);b=Math.max(b,p[1])}for(let y=Math.floor(a);y<=b;y++){const Y=y+.5,X=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];if((p[1]<=Y)!==(q[1]<=Y))X.push(p[0]+(Y-p[1])/(q[1]-p[1])*(q[0]-p[0]))}X.sort((m,n)=>m-n);for(let i=0;i+1<X.length;i+=2)for(let x=Math.ceil(X[i]-.5);x+.5<=X[i+1];x++)S.set(x,y,typeof f==='function'?f(x,y,(x+.5-X[i])/(X[i+1]-X[i]),(y-a)/(b-a)):f)}},
 blob(P,f){S.poly(round(P),f)},
 /** a tube through points with a radius at each; f(k along, v light -1..1, side) */
 tube(P,r,f){const n=P.length-1;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const m=Math.max(...r)+1;for(const p of P){x0=Math.min(x0,p[0]-m);x1=Math.max(x1,p[0]+m);y0=Math.min(y0,p[1]-m);y1=Math.max(y1,p[1]+m)}for(let y=Math.floor(y0);y<=y1;y++)for(let x=Math.floor(x0);x<=x1;x++){let best=9,bk=0,bv=0;for(let i=0;i<n;i++){const[a,b]=P[i],dx=P[i+1][0]-a,dy=P[i+1][1]-b,l=dx*dx+dy*dy||1e-6,px=x+.5-a,py=y+.5-b,k=Math.max(0,Math.min(1,(px*dx+py*dy)/l)),R=r[i]+(r[i+1]-r[i])*k,qx=px-dx*k,qy=py-dy*k,d=Math.hypot(qx,qy)/Math.max(R,.5);if(d<best){best=d;bk=(i+k)/n;bv=-(qx*LX+qy*LY)/Math.max(R,.5)}}if(best<=1)S.set(x,y,f(bk,bv))}},
 done(ax,ay,X,q){let out=B.slice();if(q!==0){for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(B[i])continue;const n=(x&&B[i-1])||(x<w-1&&B[i+1])||(y&&B[i-w])||(y<h-1&&B[i+w])||(q===2&&((x&&y&&B[i-w-1])||(x>1&&B[i-2]&&0)));if(n)out[i]=o.own?mix(n,INK,o.own):INK}}
  const z=o.z||1,c=document.createElement('canvas');c.width=w*z;c.height=h*z;const g=c.getContext('2d');for(let i=0;i<w*h;i++)if(out[i]){g.fillStyle=out[i];g.fillRect(i%w*z,(i/w|0)*z,z,z)}const H=p=>p&&[Math.round((p[0]-ax)*z),Math.round((p[1]-ay)*z)];return{c,ax:Math.round(ax*z),ay:Math.round(ay*z),w:w*z,h:h*z,hl:H(X.hl),hr:H(X.hr),head:H(X.head)}}};return S}
const round=P=>{const n=P.length,o=[];for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n];for(let k=0;k<5;k++){const t=k/5,u=t*t,v=u*t;o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*u+(3*b[j]-a[j]-3*c[j]+d[j])*v)))}}return o};
// ── hair, in head space: x -.5 back .. .5 forehead, y -.5 crown .. .5 chin. [behind the head, on top of it] ──
const cl=(...a)=>({dots:a});
const HAIR={
 short:[0,[[-.5,.06],[-.58,-.22],[-.44,-.52],[-.05,-.63],[.32,-.58],[.5,-.4],[.46,-.25],[.28,-.33],[.02,-.32],[-.14,-.24],[-.18,.02],[-.28,.08],[-.3,-.12],[-.4,.02]]],
 fringe:[0,[[-.5,.12],[-.6,-.22],[-.46,-.54],[-.05,-.67],[.34,-.62],[.56,-.42],[.56,-.2],[.42,-.12],[.36,-.26],[.2,-.13],[.1,-.26],[-.12,-.18],[-.16,.06],[-.28,.12],[-.32,-.1],[-.4,.04]]],
 side:[0,[[-.5,.06],[-.58,-.22],[-.46,-.52],[-.1,-.64],[.2,-.74],[.5,-.66],[.56,-.44],[.4,-.36],[.14,-.36],[-.12,-.26],[-.18,.02],[-.28,.06],[-.32,-.1],[-.4,.02]]],
 quiff:[0,[[-.5,.02],[-.55,-.24],[-.42,-.52],[-.05,-.68],[.26,-.88],[.56,-.84],[.6,-.56],[.47,-.36],[.22,-.36],[-.06,-.32],[-.17,-.18],[-.19,.02],[-.28,.04],[-.33,-.12]]],
 messy:[0,[[-.52,.14],[-.68,-.02],[-.58,-.2],[-.7,-.4],[-.48,-.46],[-.46,-.7],[-.2,-.6],[-.02,-.8],[.12,-.62],[.36,-.76],[.4,-.56],[.64,-.5],[.5,-.36],[.56,-.2],[.36,-.28],[.24,-.18],[.1,-.3],[-.1,-.2],[-.16,.04],[-.28,.1],[-.34,-.1]],1],
 buzz:[0,[[-.46,.02],[-.52,-.2],[-.42,-.46],[-.08,-.55],[.28,-.52],[.45,-.36],[.4,-.27],[.2,-.33],[-.04,-.3],[-.15,-.2],[-.19,0],[-.28,.02],[-.32,-.1]]],
 slick:[0,[[-.5,.12],[-.58,-.2],[-.48,-.5],[-.1,-.62],[.26,-.6],[.47,-.45],[.45,-.33],[.2,-.35],[-.02,-.3],[-.14,-.14],[-.18,.03],[-.28,.05],[-.36,-.08]]],
 long:[[[-.3,-.6],[.2,-.6],[.5,-.3],[.42,.3],[.3,.62],[-.4,.8],[-.72,.66],[-.68,.1],[-.62,-.3]],[[-.56,.62],[-.66,.1],[-.6,-.3],[-.4,-.58],[0,-.66],[.36,-.58],[.54,-.32],[.52,.02],[.42,-.22],[.16,-.4],[-.08,-.24],[-.18,.14],[-.24,.6]]],
 bald:[0,0],monk:[0,[[-.5,.12],[-.55,-.14],[-.44,-.26],[-.24,-.2],[-.17,0],[-.26,.1],[-.34,-.02],[-.4,.12]]],
 recede:[0,[[-.5,.08],[-.56,-.22],[-.42,-.5],[-.1,-.6],[.14,-.55],[.22,-.44],[-.02,-.38],[-.16,-.22],[-.19,.02],[-.28,.06],[-.34,-.1]]],
 mohawk:[0,[[-.5,-.1],[-.54,-.34],[-.3,-.72],[.1,-.86],[.46,-.72],[.46,-.48],[.2,-.46],[-.2,-.4]]],
 curls:[cl([-.5,-.2,.24],[-.6,.1,.22],[-.56,.4,.2],[-.44,.6,.16],[.3,.1,.12]),cl([-.4,-.46,.24],[-.1,-.6,.24],[.2,-.58,.22],[.42,-.42,.17],[-.52,-.16,.18],[-.44,.1,.16],[-.4,.34,.15],[-.2,-.34,.14])],
 mop:[0,cl([-.42,-.42,.24],[-.14,-.6,.23],[.16,-.6,.21],[.4,-.46,.17],[-.52,-.14,.17],[.1,-.36,.1],[.32,-.32,.09],[-.3,-.2,.16],[-.4,.04,.1])],
 afro:[cl([-.4,-.3,.4],[0,-.5,.42],[.3,-.4,.3],[-.55,0,.25]),cl([-.4,-.4,.3],[0,-.62,.32],[.34,-.5,.24],[-.5,-.05,.2])],
 granny:[cl([-.36,-.72,.24]),cl([-.44,-.4,.2],[-.16,-.56,.22],[.14,-.58,.2],[.38,-.44,.16],[-.52,-.12,.16],[-.42,.08,.12])]};
HAIR.bun=[cl([-.38,-.74,.19]),HAIR.slick[1]];HAIR.pony=[[[-.5,-.4],[-.8,-.3],[-.86,.1],[-.72,.4],[-.66,0]],HAIR.slick[1]];
// ── who has which head: w skull, j jaw, h height, n nose, nw nose bulb, ch chin, e ear, br brow (1 = average) ──
const FACE={messi:{h:.95,n:1.05,j:1,ch:.8,e:1.15,small:.92},zlatan:{w:.92,h:1.2,n:1.55,nw:1.1,j:.88,ch:1.5,e:1,br:1.2,small:1.08},xavi:{w:1.02,h:.98,n:1.15,j:.9,ch:.9,e:1.15,br:1.35,small:.93},vanbommel:{w:1,h:1.12,n:1.25,j:1.22,ch:1.6,e:1.1,br:1.1,small:1.05},dimaria:{w:.86,h:1.12,n:1.35,j:.74,ch:.9,e:1.55,small:.96},bouncer:{w:1.05,h:1.08,n:.8,nw:1,j:1.3,ch:1.3,e:.9,br:1.4,small:1.06},cunado:{w:1.02,h:1,n:1.45,nw:1.6,j:1.22,ch:.6,e:1.1,br:1.5},abuela:{w:.94,h:.9,n:1.25,nw:1.2,j:.86,ch:1.2,e:1,br:.6,small:.88},madre:{w:.92,h:1.02,n:.95,j:.8,ch:.9,e:.7,br:.7,small:.95},primo:{w:.96,h:1,n:.9,nw:1.3,j:.9,ch:.7,e:1.4,br:.8},heroes:{w:.95,h:1.05,n:1.2,j:.84,ch:.8,e:1.3,br:1.1},r9:{w:1.06,h:1,n:1,nw:1.4,j:1.08,e:1,br:1},ramos:{w:.94,h:1.12,n:1.2,j:1,ch:1.2},rakitic:{w:.9,h:1.14,n:1.1,j:.9,ch:1.2},busquets:{w:.86,h:1.18,n:1.35,j:.78,e:1.4,br:1.5},higuain:{w:1.06,h:1.05,n:1.2,j:1.2}};
const kitAt=(P,rx,v,u,wt)=>{const k=P.kit||'#c23a34',b=P.k2||k;return P.pat==='v'?((Math.floor((rx+wt*40+wt/2)/wt)&1)?b:k):P.pat==='h'?(v>.32&&v<.62?b:k):P.pat==='sash'?(Math.abs(u*.9+.95-v*1.9)<.3?b:k):P.pat==='half'?(rx<0?k:b):P.pat==='check'?(((Math.floor(rx/wt)+Math.floor(v*26/wt*1.2))&1)?b:k):k};
// ── the three drawn with joints ──
const ST={
 // tall, loose, almost no face: a silhouette with a shirt on
 long:{K:1.2,KN:1.62,line:0,cast:1,out:0,leg:[17.5,17],torso:17.5,sh:7.4,wa:5.6,hem:6.6,arm:[10.4,10],rT:[2.5,2],rS:[1.9,1.7,1.1],rA:[1.9,1.5],rF:[1.5,1.05],hand:1.45,neck:3.4,nr:1.7,short:.66,sw:3.9,sock:.36,head:[8,9.8],slv:.72,sr:2.9,lv:[9,.38,9]},
 // a cartoonist's hand: long noses, real jaws, barrel chest on thin legs
 toon:{K:1.04,KN:1.06,line:.8,cast:2,out:2,leg:[8.6,8.6],torso:15.5,sh:9.2,wa:9.4,hem:8.6,arm:[8.8,8],rT:[2.3,1.9],rS:[1.8,2,1.4],rA:[2.4,2],rF:[2,1.7],hand:2.7,neck:.4,nr:3.4,short:.72,sw:3.9,sock:.5,head:[20,24],slv:.7,sr:3.7,lv:[-.5,.5,9]},
 // the athlete of a 1992 arcade cabinet: seven heads tall, muscle, folds, a real face
 arcade:{K:1.26,KN:1.62,line:.6,cast:1,out:1,own:.8,leg:[15,15.5],torso:17.5,sh:9.6,wa:7,hem:7.6,arm:[9.6,9],rT:[3.7,3.2,2.5],rS:[2.3,2.9,1.5],rA:[2.7,2.8,2.1],rF:[2.1,2.3,1.4],hand:1.75,neck:2.8,nr:2.6,short:.6,sw:5,sock:.3,head:[9.6,12],slv:.58,sr:3.5,lv:[-.35,.3,.74]}};
// variations on "long" (o.base): lv = light steps, cut = straight scissors edges, split = half of everybody in shadow, face = readable faces, rim = light along the edge
const V=(q)=>({...ST.long,base:'long',...q});
ST.long2=V({head:[10.6,12.4],neck:2.6,nr:1.8,face:1,lv:[9,.42,9],leg:[16,15.6]});
ST.long3=V({K:1.26,KN:1.7,head:[6.6,8.4],neck:4.6,nr:1.35,leg:[22,21],torso:15.5,sh:6.4,wa:4.6,hem:5.4,arm:[12,11.6],rT:[1.9,1.5],rS:[1.4,1.3,.9],rA:[1.5,1.2],rF:[1.2,.9],hand:1.25,sr:2.5,sw:3.2,lv:[-9,.42,9]});
ST.long4=V({head:[9,11],out:1,line:.72,own:0,face:1,lv:[-.45,.4,9]});
ST.long5=V({head:[8.8,10.6],sh:9.6,wa:8.6,hem:9.4,torso:19,sr:4.4,slv:.98,sw:5.6,short:.98,rS:[1.7,1.5,1],rA:[1.7,1.4],neck:3,face:1,lv:[-9,.34,9],folds:1});
ST.long6=V({head:[8.8,10.8],split:1,face:1,lv:[-9,-.05,9]});
const CACHE=new Map();let WHO=null;
export function styled(st,P,p={},s=1,who){const key=st+JSON.stringify([P,p,s]);let o=CACHE.get(key);if(o)return o;if(CACHE.size>2600)CACHE.clear();o=st==='chunk'?chunk(P,p,s,who):jointed(st,P,p,s,who);CACHE.set(key,o);return o}
function jointed(id,P,p,s,who){const o=ST[id],st=o.base||id,F={w:1,j:1,h:1,n:1,nw:1,ch:1,e:1,br:1,small:1,...FACE[who]},close=p.nolegs||p.sit,U=s*(close?o.KN:o.K)*F.small,fat=(P.fat||0)*(st==='toon'?1.1:.8);
 const w=Math.ceil(96*U)+10,h=Math.ceil(104*U)+14,ax=w>>1,ay=h-Math.ceil(6*U)-3,S=sheet(w,h,o),BL=(P,f)=>o.cut?S.poly(P,f):S.blob(P,f),dir=(p.turn||0)<0?-1:1,tone=(c,v)=>{const r=ramp(c);return v<o.lv[0]?r[3]:v>o.lv[2]?r[0]:v>o.lv[1]?r[1]:r[2]};
 const skin=P.skin,sk=ramp(skin),bob=(p.bob||0)*U,walk=p.ll||p.lr||p.kl||p.kr,LG=o.leg[0]+o.leg[1]+1.6;
 const X=ax,hipY=close?ay-20*s:ay-LG*U+bob,lean=(p.lean||0)*U,shY=hipY-o.torso*U,sw=P.shorts||'#22242e',so=P.socks||P.kit,bo=P.boots||'#22202c',wt=Math.max(1,Math.round((st==='toon'?3:2.3)*U)),slc=P.sleeve||P.kit,X_={};
 // legs: weight on one, the other relaxed
 if(!p.nolegs)for(const d of[dir,-dir]){const st0=walk||p.sit?0:d===dir?9:-3,kk=walk||p.sit?0:d===dir?9:0,sgn=d<0?-1:1;const a=((d<0?p.ll:p.lr)||0)*(walk?1.5:1)+st0*dir,kn=((d<0?p.kl:p.kr)||(walk?Math.abs((d<0?p.ll:p.lr)||0)*.6*dir:0))+kk*dir,hx=X+sgn*(st==='toon'?4.3:3.1)*U;let x1,y1,x2,y2;
  if(p.sit){x1=hx+sgn*4*U;y1=hipY+4*s;x2=x1+sgn*U;y2=ay-1.5*s}else{x1=hx+Math.sin(a*D)*o.leg[0]*U;y1=hipY+Math.cos(a*D)*o.leg[0]*U;x2=x1+Math.sin((a-kn)*D)*o.leg[1]*U;y2=y1+Math.cos((a-kn)*D)*o.leg[1]*U}
  const far=d!==dir&&st!=='toon',c_=(c,v)=>tone(c,far?Math.max(v,.45):v);
  S.part(()=>{const xm=(x1+x2)/2,ym=y1+(y2-y1)*.36,rs=o.rS.map(r=>r*U);S.tube([[x1,y1],[xm*.7+x1*.3,ym],[x2,y2]],[rs[0],rs[1],rs[2]],(k,v)=>c_(P.long?sw:k<o.sock?skin:k<o.sock+.07&&st!=='long'?ramp(so)[3]:so,v))});
  S.part(()=>{const b=1.7*U,l=(st==='toon'?5.4:3.9)*U;S.blob([[x2-1.7*U*dir,y2-b*.7],[x2+1.2*U*dir,y2-b*.8],[x2+l*dir,y2+b*.35],[x2+l*dir,y2+b],[x2-1.9*U*dir,y2+b]],(x,y,u,v)=>v>.78?ramp(bo)[0]:v<.35?ramp(bo)[3]:ramp(bo)[2])});
  S.part(()=>{S.tube(o.rT.length>2?[[hx,hipY],[(hx+x1)/2,(hipY+y1)/2],[x1,y1]]:[[hx,hipY],[x1,y1]],o.rT.map(r=>r*U),(k,v)=>c_(P.long?sw:skin,v))});
  // shorts: cloth with a hem, not paint
  if(!P.long)S.part(()=>{const k=o.short,ex=hx+(x1-hx)*k,ey=hipY+(y1-hipY)*k,q=o.sw*U,nx=(y1-hipY)/(o.leg[0]*U||1),ny=-(x1-hx)/(o.leg[0]*U||1);S.poly([[hx-sgn*3.6*U,hipY-2*U],[hx+sgn*3.4*U,hipY-2*U],[ex+sgn*q*nx,ey+sgn*q*ny+.4*U],[ex-sgn*q*.82*nx,ey-sgn*q*.82*ny+.7*U]],(x,y,u,v)=>{const m=ramp(sw);return v>.86?m[1]:st==='arcade'&&Math.abs(u-.35-v*.2)<.09?m[1]:c_(sw,(u-.4)*1.5)})})}
 // arms
 const arm=d=>{let a=(d<0?p.al:p.ar)??12,b=(d<0?p.bl:p.br)??10;if(a<20&&Math.abs(b)<12&&st!=='toon'){a+=d===dir?2:-1;b=d===dir?-14:-8}const x0=X+d*(o.sh+fat*.4-1)*U+lean,y0=shY+2.4*U,x1=x0+d*Math.sin(a*D)*o.arm[0]*U,y1=y0+Math.cos(a*D)*o.arm[0]*U,q=a+b,x2=x1+d*Math.sin(q*D)*o.arm[1]*U,y2=y1+Math.cos(q*D)*o.arm[1]*U,full=P.sleeves||P.long;
  S.part(()=>{const f=o.rF.length>2?[[x1,y1],[x1+(x2-x1)*.35,y1+(y2-y1)*.35],[x2,y2]]:[[x1,y1],[x2,y2]];S.tube(f,o.rF.map(r=>r*U*(full?1.25:1)),(k,v)=>tone(full?slc:skin,v))},{line:0});
  S.part(()=>{const hx=x2+d*Math.sin(q*D)*1.2*U,hy=y2+Math.cos(q*D)*1.2*U,c=P.glove||skin;S.tube([[x2,y2],[hx,hy]],[o.hand*U*.8,o.hand*U],(k,v)=>tone(c,v));if(st!=='long'||U>1.8){const px=Math.cos(q*D),py=-d*Math.sin(q*D);S.tube([[hx,hy],[hx-px*2*U*(dir),hy-Math.abs(py)*1.6*U]],[o.hand*.42*U,o.hand*.36*U],(k,v)=>tone(c,v))}},{line:full?o.line:0});
  S.part(()=>{const f=o.rA.length>2?[[x0,y0],[(x0+x1)/2,(y0+y1)/2],[x1,y1]]:[[x0,y0],[x1,y1]];S.tube(f,o.rA.map(r=>r*U*(full?1.2:1)),(k,v)=>tone(full?slc:skin,v))},{line:0});
  if(!full)S.part(()=>{const k=o.slv,ex=x0+(x1-x0)*k,ey=y0+(y1-y0)*k;S.tube([[x0,y0],[ex,ey]],[o.sr*U,(o.sr-.1)*U],(k,v)=>k>(P.cuff||.93)&&P.trim?P.trim:tone(slc,v))});
  X_[d<0?'hl':'hr']=[x2+d*Math.sin(q*D)*1.5*U,y2+Math.cos(q*D)*1.5*U]};
 const front=d=>d<0?p.fl:p.fr,up=d=>((d<0?p.al:p.ar)??12)>95;for(const d of[-dir,dir])if(!front(d)&&!up(d))arm(d);
 // neck and shirt
 const nx=X+lean*1.1+dir*.6*U,hz=close&&st!=='toon'?1.14:1,hw=o.head[0]*U*F.w*hz,hh=o.head[1]*U*F.h*hz,cx=nx+dir*(st==='toon'?1.2:.7)*U+(p.hx||0)*U*.7,cy=shY-o.neck*U-hh*(st==='toon'?.4:.43)+(p.hy||0)*U*.7,HS=HAIR[P.style]||HAIR.short,hc=P.hair||'#2a1a14',hr=ramp(P.style==='buzz'?mix(skin,hc,.74):hc);
 const hp=(x,y)=>[cx+dir*x*hw,cy+y*hh];
 const strands=(x,y,u,v)=>{const lx=(x+.5-cx)/hw,ly=(y+.5-cy)/hh;if(st==='long')return lx>(o.split?0:.3)||ly>.3?hr[1]:o.face&&lx<-.2&&ly<-.36&&ly>-.52?hr[3]:hr[2];if(lx+ly*.35>.36)return hr[1];if(U>1.1&&Math.sin((lx*1.1+ly*.8)*23)>.86)return hr[1];if(ly<-.4+.5*lx*lx&&lx<.06&&lx>-.42&&ly>-.6)return hr[3];return hr[2]};
 const mass=(m,q)=>{if(!m)return;if(m.dots)for(const[a,b,r]of m.dots){const[x0,y0]=hp(a,b),R=r*hw;S.tube([[x0,y0],[x0+.01,y0]],[R,R],(k,v)=>v<-.55&&st!=='long'?hr[3]:v>.45?hr[1]:hr[2])}else{const pts=m.map(([a,b])=>hp(a,b));P.style==='messy'?S.poly(pts,strands):BL(pts,strands)}};
 const cap=P.style==='cap'||P.style==='beanie';
 if(!cap&&HS[0])S.part(()=>mass(HS[0]));
 S.part(()=>S.tube([[nx,cy+hh*.2],[nx,shY+1.5*U]],[o.nr*U,o.nr*U*1.1],(k,v)=>k<.72?sk[1]:tone(skin,v)));
 S.part(()=>{const L=lean,W1=(o.sh+fat*.25)*U,W2=(o.wa+fat)*U,W3=(o.hem+fat*.85)*U,y1=hipY+2.2*U,n=o.nr*U*1.15,C=x=>x+X;const pts=[[C(-n+L),shY-.6*U],[C(n+L),shY-.6*U],[C(W1*.78+L),shY+.5*U],[C(W1+L),shY+2.6*U],[C(W1*.96+L*.6),shY+7*U],[C(W2),shY+12*U],[C(W3),y1-.6*U],[C(W3*.6),y1+.3*U],[C(-W3*.5),y1+.5*U],[C(-W3),y1-.4*U],[C(-W2),shY+12*U],[C(-W1*.96+L*.6),shY+7*U],[C(-W1+L),shY+2.6*U],[C(-W1*.78+L),shY+.5*U]];
  S.poly(pts,(x,y,u,v)=>{const rx=x-Math.round(X+L*(1-v))-(st==='toon'?dir*2*U|0:0),un=(u-.5)*2;let c=kitAt(P,rx,v,un,wt);const lx=rx/U*dir,ly=(y-shY)/U;
   if(P.pat==='suit'){const q=3.3*(1-ly/11);if(Math.abs(lx)<q)return Math.abs(lx)<.8?P.tie:'#f4f2ec';if(Math.abs(lx)<q+1.5&&ly<11)return ramp(P.kit)[3];if(Math.abs(lx-.2)<.45&&ly>11)return ramp(P.kit)[0]}
   if(ly<(P.cuff?2.6:1.6)&&Math.abs(rx)<(o.nr*1.45-ly*.5+(P.cuff?.7:0))*U)return ly<.5?sk[1]:P.trim||ramp(c)[1];
   // light from the left; folds pull from the armpit to the hip
   let q=un*.72+(v-.5)*.3;if(st==='arcade'){if(Math.abs(lx+(ly-5)*.42-6.6)<.42&&ly>5&&ly<11)q+=.5;if(ly>12&&Math.abs(ly-14.6+(lx+6)*.12)<.38&&lx<1.5)q+=.5;if(ly>14&&Math.abs(ly-16+(5-lx)*.1)<.34&&lx>0)q+=.4}
   else if(st==='toon'){if(Math.abs(un)>.35&&Math.abs(ly-13.4+un*un*2.2)<.4)q+=.6}
   else if(o.split)q=un+.25*Math.sin(ly*.5);else if(o.folds){if(Math.abs(lx+(ly-6)*.35-6.4)<.4&&ly>6&&ly<15)q+=.7;if(Math.abs(ly-15.5+(lx+8)*.14)<.4&&lx<2)q+=.7;if(Math.abs(ly-17.6+(7-lx)*.1)<.36&&lx>-1)q+=.7}else if(Math.abs(lx*1+ly*.5-6)<.35&&ly>9)q+=.6;
   return v>.955?ramp(c)[1]:tone(c,q)})});
 for(const d of[-dir,dir])if(!front(d)&&up(d))arm(d);
 // ── head ──
 const f=p.face||'smile',bl=p.blink||f==='blink',j=.5*F.j,ch=.06*F.ch,px=(x,y)=>{const[a,b]=hp(x,y);return[Math.round(a-.5),Math.round(b-.5)]},dot=(x,y,ww,hh_,c)=>{const[a,b]=px(x,y),W=Math.max(1,Math.round(ww*hw)),H=Math.max(1,Math.round(hh_*hh));for(let i=0;i<W;i++)for(let k=0;k<H;k++)S.set(dir>0?a+i-(W>>1):a-i+(W>>1),b+k-(H>>1),c)},line=(a,b,c,r=.5)=>S.tube([hp(...a),hp(...b)],[Math.max(.62,r*U),Math.max(.62,r*U)],()=>c);
 const jaw=[[-.28,-.5],[.2,-.51],[.44,-.36],[.45,-.12],[.42,.06],[j*.86+ch*.3,.28],[j*.7+ch,.45],[j*.3+ch,.52],[-j*.3,.47],[-j*.78,.26],[-.44,.05],[-.5,-.2]].map(([a,b])=>hp(a,b));
 const bc=P.beard&&P.beard!==1?ramp(P.beard):ramp(hc),ink='#1c1420',low=mix(skin,'#7a2430',.6),brow=ramp(P.brow||(P.style==='bald'?mix(skin,ink,.75):hc))[st==='toon'?1:1];
 S.part(()=>BL(jaw,(x,y)=>{const lx=(x+.5-cx)/hw*dir,ly=(y+.5-cy)/hh,sx=(x+.5-cx)/hw;let c=st==='long'?(sx>(o.split?.02:o.face?.3:.16)||ly>(o.face?.42:.36)?sk[1]:skin):sx+ly*.3>.4||ly>.45?sk[1]:st==='arcade'&&sx<-.2&&ly<.1&&ly>-.12?sk[3]:st==='toon'&&sx<-.3&&ly>-.3&&ly<.15?sk[3]:skin;
  if(st==='arcade'){if(ly>-.16&&ly<-.03&&lx>-.12)c=sk[1];if(ly>.14&&ly<.3&&lx<.04&&lx>-.14+ly*.3)c=sk[1]}
  if(p.back){if(!cap&&P.style!=='bald'&&ly<.3)c=sx>.3?hr[1]:hr[2];return c}
  const bd=ly>.1&&(lx<-.1?ly>.02+(lx+.3)*.5:ly>.22-(lx>.36?.05:0)),mo=lx>.02&&lx<.36&&ly>.25&&ly<.33;if((P.beard||P.stubble)&&lx>-.32&&bd&&!mo)c=P.beard?(sx>.24||ly>.42?bc[1]:bc[2]):mix(c,hc,st==='toon'?.3:.36);
  if(P.goatee&&lx>.04&&((ly>.36&&lx<.38)||(ly>.16&&ly<.24&&lx<.4)||(lx<.1&&ly>.2)))c=hr[2];return c}));
 // ear
 if(!p.back&&P.style!=='long'&&!(P.style==='curls'))S.part(()=>{const[a,b]=hp(-.24,.0),r=(st==='toon'?2.7:1.25)*U*F.e;S.tube([[a,b-r*.35],[a+dir*r*.1,b+r*.4]],[r,r*.72],(k,v)=>k>.25&&k<.75&&v>-.2&&v<.35&&r>2?sk[1]:tone(skin,v))},{line:st==='long'?0:.45,cast:0});
 if(cap)S.part(()=>{const cc=P.cap;S.blob([[-.54,-.1],[-.56,-.4],[-.3,-.66],[.1,-.68],[.44,-.5],[.5,-.22],[0,-.2]].map(q=>hp(...q)),(x,y,u)=>u>.75?ramp(cc)[1]:cc);if(P.style==='cap')S.poly([[.1,-.3],[.5,-.32],[.92,-.2],[.9,-.13],[.1,-.18]].map(q=>hp(...q)),ramp(cc)[1])});
 else if(HS[1]&&!p.back)S.part(()=>mass(HS[1]),{line:st==='long'?0:st==='toon'?.8:.45});
 if(P.band&&!p.back)S.part(()=>line([-.5,-.24],[.46,-.34],P.band,.9));
 if(!p.back){
  const ang=f==='angry'?1:f==='sad'?-1:0,wow=f==='wow',op=f==='happy'||f==='talk';
  if(st==='toon'){ // small close-set eyes with a lid, a nose with an opinion
   S.part(()=>{for(const[x,r]of[[.02,1],[.33,.86]]){const[a,b]=hp(x,-.08-(wow?.02:0)),R=2.15*U*r;if(P.shades){line([x-.15,-.12],[x+.14,-.12],'#14121c',2);line([x-.15,-.05],[x+.12,-.05],'#14121c',1.7);continue}if(bl||f==='happy'){line([x-.08,-.05],[x,-.1],ink,.5);line([x,-.1],[x+.08,-.05],ink,.5);continue}
     S.tube([[a,b-R*.25],[a,b+R*.3]],[R,R],()=>'#fbf6ea');const lk=(p.look||[0,0]);const q=dir*(lk[0]?lk[0]*dir*.75:.45)*U,e=lk[1]*.8*U;S.tube([[a+q,b+e-.2*U],[a+q,b+e+.4*U]],[.85*U,.85*U],()=>ink);if(!wow){const L=f==='tired'?.55:f==='flat'?.3:.05;for(let y=Math.floor(b-R*1.4);y<b-R*.7+L*R*1.6;y++)for(let xx=Math.floor(a-R);xx<=a+R;xx++)if(Math.hypot(xx+.5-a,Math.max(0,Math.abs(y+.5-b)-R*.28))<=R)S.set(xx,y,sk[1])}}},{line:.6,cast:0});
   S.part(()=>{const y=-.205-(wow?.09:0),r=.55*F.br;for(const[x,l]of[[.0,.13],[.33,.1]])line([x-l,y+(x<.2?-1:1)*ang*.05],[x+l,y+(x<.2?1:-1)*ang*.05],brow,r)},{line:0,cast:0});
   if(P.glasses)S.part(()=>{for(const x of[.02,.34])for(let a=0;a<40;a++){const q=a/40*6.283,[X0,Y0]=hp(x,-.06);S.set(X0+Math.cos(q)*3.1*U,Y0+Math.sin(q)*3.1*U,P.glasses)}line([-.12,-.08],[-.3,-.04],P.glasses,.4)},{line:0,cast:0});
   // mouth
   const my=.3;S.part(()=>{if(op){const k=f==='talk'?.7:1;S.blob([[-.02,my-.05],[.2,my-.03],[.4,my-.07],[.36,my+.07*k],[.2,my+.13*k],[.04,my+.07*k]].map(q=>hp(...q)),(x,y,u,v)=>v<.3?'#fbf6ea':v>.68?'#d8615a':'#6b1826')}else if(wow)S.tube([hp(.22,my),hp(.22,my+.05)],[1.3*U,1.5*U],()=>'#6b1826');else{const c=f==='sad'||f==='tired'?.03:f==='flat'||f==='angry'?0:-.04;line([.02,my+c],[.2,my-c*.4+.01],P.beard?ink:low,.45);line([.2,my-c*.4+.01],[.38,my+c],P.beard?ink:low,.45)}},{line:0,cast:0});
   S.part(()=>{const n=.17*F.n,b=.075*F.nw,t=.12+.03*F.n;S.blob([[.14,-.13],[.23,-.13],[.25+n*.6,t-.12],[.27+n,t-.02],[.25+n,t+b*.7],[.18+n*.4,t+b],[.1,t+b*.6],[.1,t-.03]].map(q=>hp(...q)),(x,y,u,v)=>v>.82?sk[1]:v<.6&&u<.45&&dir>0||v<.6&&u>.3&&u<.6&&dir<0?sk[3]:skin)},{line:.62});
   if(P.moustache)S.part(()=>S.blob([[-.02,.27],[.12,.17],[.3,.19],[.46,.17],[.5,.27],[.3,.25]].map(q=>hp(...q)),(x,y,u,v)=>v>.6?hr[1]:hr[2]),{cast:0})}
  else if(st==='arcade'){ // a face made of shadow, not of symbols
   S.part(()=>{const z=U*hw/9.6/U>=1.9;if(P.shades){line([-.12,-.06],[.46,-.06],'#14121c',.9);dot(.05,-.1,.1,.03,'#5b6a90')}else for(const[x,l]of[[.06,.17],[.35,.11]]){if(bl||f==='happy')dot(x,-.05,l,.05,sk[0]);else{dot(x,-.06,l,wow?.13:.09,'#e9e2da');dot(x+(p.look&&p.look[0]?p.look[0]*dir*.05:.03),-.06,.07,wow?.13:.1,ink);dot(x,-.11,l+.02,.03,'#3a2230')}}
    for(const[x,l]of[[.06,.12],[.36,.07]])line([x-l,-.17-(wow?.04:0)+(x<.2?-1:1)*ang*.035],[x+l,-.18-(wow?.04:0)+(x<.2?1:-1)*ang*.035],brow,.38*F.br);
    line([.27,-.04],[.31+.05*F.n,.1],sk[3],.3);dot(.27+.04*F.n,.13,.17,.045,sk[0]);dot(.2,.04,.05,.1,sk[1]);
    if(op){dot(.2,.27,.28,.09,'#5a1520');dot(.2,.245,.24,.04,'#f6efe4')}else if(wow)dot(.23,.28,.13,.11,'#5a1520');else{dot(.21,.27,.24,.035,P.beard?ink:low);dot(.22,.31,.14,.03,sk[1]);if(f==='smile')dot(.06,.25,.05,.03,low)}
    if(P.moustache)dot(.21,.2,.34,.07,hr[1]);if(P.glasses){for(const x of[.05,.36]){dot(x,-.0,.24,.025,P.glasses);dot(x,-.13,.24,.025,P.glasses);dot(x-.12,-.06,.03,.12,P.glasses);dot(x+.12,-.06,.03,.12,P.glasses)}}},{line:0,cast:0})}
  else if(o.face)S.part(()=>{ // a small real face: brow, eye, nose, mouth
    const n=.05*F.n;line([.44,-.03],[.48+n,.09],skin,.62*F.nw);line([.44,.12],[.46+n,.12],sk[1],.3);
    if(P.shades){line([-.02,-.06],[.46,-.06],'#14121c',1);dot(.06,-.1,.1,.03,'#5b6a90')}else for(const x of[.1,.37]){if(bl||f==='happy')dot(x,-.04,.14,.04,sk[0]);else{const lk=p.look&&p.look[0]?p.look[0]*dir*.03:0;dot(x+lk,-.035,.1,wow?.17:.12,ink);if(f==='tired'||f==='flat')dot(x,-.1,.17,.05,sk[1])}}
    if(P.glasses)for(const x of[.1,.38]){dot(x,.06,.2,.03,P.glasses);dot(x,-.12,.2,.03,P.glasses);dot(x-.1,-.03,.03,.16,P.glasses)}
    for(const[x,l]of[[.09,.1],[.37,.07]])line([x-l,-.18-(wow?.06:0)+(x<.2?-1:1)*ang*.04],[x+l,-.18-(wow?.06:0)+(x<.2?1:-1)*ang*.04],brow,.4*F.br);
    if(op){dot(.25,.28,.26,.13,'#6b1826');dot(.25,.24,.22,.04,'#fbf6ea')}else if(wow)dot(.28,.29,.1,.12,'#6b1826');else{const c=f==='sad'||f==='tired'?.03:f==='smile'?-.03:0;dot(.25,.28,.18,.03,P.beard?ink:low);if(c)dot(.13,.28+c,.05,.03,P.beard?ink:low)}
    if(P.moustache)dot(.28,.19,.36,.09,hr[1])},{line:0,cast:0})
  else S.part(()=>{ // two marks and a nose
    line([.45,0],[.47+.05*F.n,.09],skin,.55*F.nw);if(P.shades)line([.0,-.06],[.44,-.06],ink,.55);else if(!bl)for(const x of[.12,.38])dot(x,-.04,.09,wow?.16:.12,ink);if(P.glasses){dot(.12,.05,.2,.03,P.glasses);dot(.38,.05,.16,.03,P.glasses)}if(ang||P.style!=='bald'&&F.br>1)for(const x of[.12,.38])dot(x,-.17,.17,.05,brow);
    if(op)dot(.26,.27,.2,.12,'#6b1826');else if(wow)dot(.28,.27,.1,.1,'#6b1826');if(P.moustache)dot(.28,.18,.34,.08,hr[1])},{line:0,cast:0})}
 for(const d of[-1,1])if(front(d))arm(d);
 return S.done(ax,ay,{...X_,head:[cx,cy]},o.out)}
// ── chunk: the unicorn's own size of pixel, a figure of thirty squares. Every square placed by hand ──
function chunk(P,p,s,who){const z=Math.max(1,Math.round(s*2.1)),w=44,h=46,ax=21,ay=42,S=sheet(w,h,{line:0,cast:0,z}),F={small:1,n:1,...FACE[who]},dir=(p.turn||0)<0?-1:1,sk=ramp(P.skin),K=c=>ramp(c),Q=(x,y,a,b,c)=>{for(let j=0;j<b;j++)for(let i=0;i<a;i++)S.set(ax+(dir>0?x+i:-x-i-(0)),ay+y+j,c)},T=F.small>1.04?1:F.small<.95?-1:0,b=Math.round((p.bob||0)*.5),f=p.face||'smile',X_={};
 const hip=-9+(b<0?-1:0)-(p.nolegs?1:0),sh=hip-9-T,kit=P.kit,so=P.socks||kit,sw=P.shorts||'#22242e',bo=P.boots||'#22202c',fat=P.fat?1:0,slc=P.sleeve||kit;
 S.part(()=>{
  if(!p.nolegs)for(const q of[-1,1]){const a=((q*dir<0?p.ll:p.lr)||0)*dir,m=Math.round(a/7),x=q<0?-3:1,up=a<-5?1:0;Q(x,hip,3,3,K(sw)[q<0?1:2]);const x1=x+(m>0?1:m<0?-1:0),x2=x+m;Q(x1,hip+3,2,2,P.long?sw:sk[q<0?1:2]);Q(x2,hip+5,2,-hip-6-up,P.long?sw:K(so)[q<0?1:2]);Q(x2,-1-up,3,1,bo)}
  const arm=(q)=>{const g=q*dir,a=((g<0?p.al:p.ar)??12),bb=((g<0?p.bl:p.br)??10),W=5+fat;let x=q*W-(q>0?0:1)+(q<0?1:0),y=sh+1;const pt=(ang,n,c)=>{for(let i=0;i<n;i++){x+=q*Math.sin(ang*D);y+=Math.cos(ang*D);Q(Math.round(x)-(q<0?1:0),Math.round(y),2,2,c(i))}};Q(q<0?-W-1:W-1,sh+1,2,2,K(slc)[2]);pt(a,4,i=>P.long||P.sleeves||i<2?slc:sk[2]);pt(a+bb,4,i=>P.long&&i<2?slc:i>2&&P.glove?P.glove:sk[2]);X_[g<0?'hl':'hr']=[ax+dir*x,ay+y]};
  const fr=q=>q*dir<0?p.fl:p.fr;for(const q of[-1,1])if(!fr(q))arm(q);
  for(let y=sh;y<=hip;y++)for(let x=-4-fat;x<=4+fat;x++){const v=(y-sh)/(hip-sh);if(y===sh&&Math.abs(x)>3)continue;if(fat&&(v<.3||v>.95)&&Math.abs(x)>4)continue;let c=kitAt(P,x,v,x/4,P.pat==='v'?2:P.pat==='check'?2:1);if(P.pat==='suit')c=Math.abs(x-1)<2&&v<.6?(x===1?P.tie:'#f4f2ec'):kit;Q(x,y,1,1,x*dir>2+fat?K(c)[1]:c)}
  if(P.trim&&!P.pat)Q(-1,sh,4,1,P.trim);
  // head, a loaf rather than a ball
  const H=sh-9-(who==='zlatan'?1:0)+(p.hy>2?1:0),hc=P.hair||INK,hr=K(P.style==='buzz'?mix(P.skin,hc,.75):hc),n=sh-H;Q(-3,H+1,8,n-1,sk[2]);Q(-4,H+2,10,n-3,sk[2]);Q(-3,sh-1,7,1,sk[1]);Q(-4,H+2,1,n-3,dir<0?sk[1]:sk[2]);
  if(p.back){if(P.style!=='bald')Q(-4,H,10,n-2,hr[2]);}
  else{Q(6,H+5,1,F.n>1.3?2:1,sk[2]);if(F.n>1.5)Q(7,H+6,1,1,sk[2]);
   const by=H+n-4;if(P.beard){const c=K(P.beard===1?hc:P.beard);Q(-2,by+1,8,2,c[2]);Q(-2,by-1,2,2,c[2]);Q(-1,by+3,6,1,c[1])}else if(P.stubble)Q(-1,by+1,7,2,mix(P.skin,hc,.35));if(P.goatee){Q(2,by,4,1,hr[2]);Q(2,by+2,3,1,hr[2]);Q(2,by,1,3,hr[2])}if(P.moustache)Q(1,by,5,1,hr[2]);
   if(P.shades)Q(0,H+4,6,2,'#14121c');else for(const x of[1,4])if(p.blink||f==='happy')Q(x,H+5,1,1,sk[0]);else Q(x,H+(f==='wow'?3:4),1,f==='wow'?3:2,INK);if(P.glasses){Q(0,H+4,1,2,P.glasses);Q(3,H+4,1,1,P.glasses);Q(1,H+6,1,1,P.glasses);Q(4,H+6,1,1,P.glasses);Q(-3,H+4,3,1,P.glasses)}if(f==='angry'||f==='sad'||F.br>1.3)for(const x of[0,4])Q(x,H+3,2,1,hr[1]);
   if(f==='happy'||f==='talk')Q(2,by+1,3,f==='talk'?1:2,'#7a1f2a');else if(f==='wow')Q(3,by+1,1,2,'#7a1f2a');else if(f==='sad')Q(2,by+1,2,1,mix(P.skin,'#7a2430',.6));
   const Z=P.style;if(Z==='cap'||Z==='beanie'){Q(-4,H-1,9,4,P.cap);Q(-3,H-2,7,1,P.cap);if(Z==='cap')Q(3,H+2,6,1,K(P.cap)[1]);else Q(-1,H-4,2,2,P.cap2)}
   else if(Z==='bald')Q(-1,H+1,2,1,sk[3]);
   else if(Z==='monk')Q(-4,H+3,2,4,hr[2]);
   else{Q(-3,H,8,Z==='buzz'?1:2,hr[2]);Q(-4,H+1,Z==='recede'?4:9,1,hr[2]);Q(-4,H+2,3,4,hr[2]);if(Z==='buzz')Q(-3,H+1,8,1,hr[2]);Q(-1,H,3,1,hr[3]);
    if(Z==='fringe'){Q(-2,H-1,7,1,hr[2]);Q(0,H+2,3,1,hr[2]);Q(4,H+2,2,1,hr[2]);Q(0,H+3,1,1,hr[2])}if(Z==='quiff'){Q(0,H-2,6,2,hr[2]);Q(3,H-3,3,1,hr[2]);Q(1,H-2,2,1,hr[3])}if(Z==='side')Q(0,H-1,6,1,hr[2]);if(Z==='messy'){Q(-4,H-1,2,1,hr[2]);Q(-1,H-2,2,2,hr[2]);Q(3,H-1,3,1,hr[2]);Q(-5,H+2,1,2,hr[2]);Q(1,H+2,1,1,hr[2]);Q(4,H+2,1,1,hr[2])}
    if(Z==='bun'){Q(-4,H-3,4,3,hr[2]);Q(-3,H-3,1,1,hr[3])}if(Z==='granny'){Q(-4,H-3,4,3,hr[2]);Q(-3,H-3,1,1,hr[3]);Q(-5,H+1,1,4,hr[2]);Q(-1,H+2,2,1,hr[2])}if(Z==='pony')Q(-6,H+1,2,5,hr[2]);if(Z==='long'){Q(-5,H+1,3,n+1,hr[2]);Q(-5,H+n,3,2,hr[1])}
    if(Z==='curls'||Z==='afro'||Z==='mop'){for(const[x,y]of[[-5,0],[-3,-2],[0,-2],[3,-1],[-6,3],[-5,2]])Q(x,H+y,3,3,hr[2]);for(const[x,y]of[[-3,-2],[0,-1],[3,0],[-5,3]])Q(x,H+y,1,1,hr[3]);if(Z==='curls'){Q(-6,H+6,3,3,hr[2]);Q(-5,H+7,1,1,hr[1])}}
    if(P.band)Q(-4,H+2,10,1,P.band)}}
  for(const q of[-1,1])if(fr(q))arm(q);X_.head=[ax,ay+H+4]});
 return S.done(ax,ay,X_,1)}
