// The 3D toolkit for the reels: toy footballers, lights, text. Everything is a pure function of time.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export {T,mergeGeometries,RoundedBoxGeometry};
export const W=1080,H=1920;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,seg=(t,a,b)=>clamp((t-a)/(b-a)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},outC=x=>1-Math.pow(1-clamp(x),3),inC=x=>Math.pow(clamp(x),3),
 back=x=>{x=clamp(x);const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)},spring=(t,f=3,d=5)=>t<=0?0:1-Math.exp(-d*t)*Math.cos(f*2*Math.PI*t);
export const rnd=n=>{let x=Math.imul(n^0x9e3779b9,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);x^=x>>>16;x=Math.imul(x^x>>>15,0x2c1b3c6d);x^=x>>>12;x=Math.imul(x,0x297a2d39);x^=x>>>15;return(x>>>0)/4294967296};
export const rng=s=>()=>rnd(s++*7919+13);
// ---------- stage
export function stage({bg='#0c1420',env=.55,exposure=1.05,shadow=2048}={}){
 const r=new T.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,stencil:true,preserveDrawingBuffer:true});r.setSize(W,H,false);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=exposure;
 const s=new T.Scene();s.background=new T.Color(bg);const pm=new T.PMREMGenerator(r);s.environment=pm.fromScene(new RoomEnvironment(),.04).texture;s.environmentIntensity=env;
 const cam=new T.PerspectiveCamera(32,W/H,.1,200);
 return{r,s,cam,sun(x,y,z,o={}){const l=new T.DirectionalLight(o.color||'#fff3dd',o.i??2.6);l.position.set(x,y,z);const q=o.size||6;Object.assign(l.shadow.camera,{left:-q,right:q,top:q,bottom:-q,near:.5,far:60});l.shadow.mapSize.set(o.map||shadow,o.map||shadow);l.shadow.bias=-.0004;l.shadow.normalBias=.02;l.shadow.radius=o.soft||5;l.castShadow=o.cast!==false;if(o.at)l.target.position.set(...o.at);s.add(l,l.target);return l},
 spot(x,y,z,o={}){const l=new T.SpotLight(o.color||'#fff',o.i??60,0,o.angle||.5,o.pen??.6,1.6);l.position.set(x,y,z);l.target.position.set(...(o.at||[0,0,0]));if(o.cast){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0005;l.shadow.normalBias=.02;l.shadow.radius=4}s.add(l,l.target);return l},
 look(x,y,z,tx,ty,tz,fov){cam.position.set(x,y,z);cam.lookAt(tx,ty,tz);if(fov)cam.fov=fov;cam.updateProjectionMatrix()},
 draw(){if(!window.__noGL)r.render(s,cam)}}}
export const mat=(c,rough=.5,metal=0,o={})=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal,...o});
export const mesh=(g,m,x=0,y=0,z=0,o={})=>{const q=new T.Mesh(g,typeof m==='string'?mat(m):m);q.position.set(x,y,z);q.castShadow=o.cast!==false;q.receiveShadow=o.recv!==false;if(o.r)q.rotation.set(...o.r);if(o.s)q.scale.set(...o.s);return q};
export const box=(w,h,d,m,x,y,z,o={})=>mesh(new RoundedBoxGeometry(w,h,d,o.seg||3,o.rad??Math.min(w,h,d)*.18),m,x,y,z,o);
export const texc=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
// ---------- toy footballers. Every part keeps its colour per face, so one material draws them all
const FM=new T.MeshStandardMaterial({vertexColors:true,roughness:.48});const col=new T.Color();
function part(g,c,m){g=g.index?g.toNonIndexed():g.clone();g.deleteAttribute('uv');if(m)g.applyMatrix4(m);const p=g.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i+=3){let k=c;if(typeof c==='function'){const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;k=c(x,y,z)}col.set(k);for(let j=0;j<3;j++){a[(i+j)*3]=col.r;a[(i+j)*3+1]=col.g;a[(i+j)*3+2]=col.b}}g.setAttribute('color',new T.BufferAttribute(a,3));return g}
const M4=(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
const shade=(c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString();
const geoCache={};
function headGeo(s,face,hi){const q=[];const S=(a,b)=>new T.SphereGeometry(1,hi?a*2:a,hi?b*2:b),sk=s.skin,h=s.hair||'#222',E=(x,y,z,sx,sy,sz,c,rx=0,ry=0,rz=0,a=10,b=8)=>q.push(part(S(a,b),c,M4(x,y,z,sx,sy,sz,rx,ry,rz)));
 const capf=(tilt,ang,k=1.06,c=h)=>q.push(part(new T.SphereGeometry(1,hi?48:22,hi?28:12,0,Math.PI*2,0,ang),c,M4(0,.03,-.015,.42*k,.44*k,.41*k,tilt)));
 E(0,0,0,.42,.44,.4,sk,0,0,0,22,16);E(0,-.17,.05,.33,.26,.31,sk,0,0,0,16,10);E(-.41,-.03,-.02,.07,.1,.07,sk);E(.41,-.03,-.02,.07,.1,.07,sk);E(0,-.06,.41,.055,.05,.06,shade(sk,.93));
 // eyes
 if(face!=='none'){const sl=face==='sleep'||face==='blink';for(const d of[-1,1]){if(sl)E(d*.145,.03,.375,.06,.012,.02,'#241a18');else{E(d*.145,.03,.365,.062,.078,.035,'#fdfdfb',0,d*.3);E(d*.14,.028,.392,.036,.05,.02,s.eye||'#221613',0,d*.3);E(d*.14+.014,.05,.41,.011,.013,.008,'#fff')}
  const bz=face==='sad'?-d*.45:face==='angry'?d*.45:face==='smug'&&d>0?-.25:d*-.08;q.push(part(new RoundedBoxGeometry(.13,.034,.04,2,.015),s.brow||shade(h,.8),M4(d*.15,face==='wow'?.17:.145,.365,1,1,1,-.2,d*.32,bz)))}
 // mouth
 const mz=.355;if(face==='happy'){E(0,-.185,mz,.13,.075,.03,'#5b1a1c');E(0,-.155,mz+.018,.105,.026,.02,'#fff');E(0,-.23,mz+.008,.07,.025,.02,'#d9605c')}else if(face==='wow')E(0,-.2,mz,.06,.08,.03,'#5b1a1c');else{const tq=new T.TorusGeometry(.09,.014,5,12,Math.PI*.7);const up=face==='sad'||face==='angry';q.push(part(tq,'#7c3b34',M4(face==='smug'?.03:0,up?-.27:-.13,mz+.01,1,face==='flat'?.15:1,1,0,0,up?Math.PI*.15:Math.PI*1.15)))}}
 if(s.teeth&&face!=='none'){for(const d of[-1,1])E(d*.03,-.165,.385,.028,.036,.016,'#fff')}
 // beard
 if(s.beard||s.stubble){const c=s.beard||shade(sk,.72);q.push(part(new T.SphereGeometry(1,hi?44:22,hi?26:12,0,Math.PI*2,Math.PI*.56,Math.PI*.44),(x,y,z)=>c,M4(0,-.1,.03,.37,s.beard?.36:.325,.355)));if(face!=='none')for(const d of[-1,1])E(d*.06,-.115,.375,.075,.022,.025,c,0,0,d*.25)}
 if(s.moustache)for(const d of[-1,1])E(d*.07,-.12,.385,.085,.03,.03,s.moustache,0,0,d*-.2);
 // hair
 const st=s.style;if(st==='short'){capf(-.42,1.5);E(0,.3,.25,.3,.12,.15,h)}
 if(st==='quiff'){capf(-.45,1.5);E(.03,.4,.22,.27,.13,.18,h,.2);E(-.12,.36,.27,.14,.09,.1,h)}
 if(st==='messy'){capf(-.42,1.55);for(let i=0;i<9;i++)E(-.28+i*.07,.32+rnd(i+3)*.08,.2+rnd(i+9)*.08,.09,.1,.09,h,0,0,rnd(i)*2-1)}
 if(st==='buzz')capf(-.5,1.42,1.025);
 if(st==='tuft'){capf(-.5,1.42,1.02,shade(sk,.8));q.push(part(new T.SphereGeometry(1,hi?40:18,hi?20:8,Math.PI*.28,Math.PI*.44,.12*Math.PI,Math.PI*.2),h,M4(0,.02,.0,.45,.465,.44)))}
 if(st==='bald')E(0,0,0,.424,.444,.404,sk,0,0,0,22,16);
 if(st==='bun'){capf(-.5,1.5);E(0,.32,-.36,.15,.15,.14,h);E(0,.28,-.26,.1,.06,.1,shade(h,.75))}
 if(st==='long'||st==='longband'){capf(-.42,1.62,1.1);for(const d of[-1,1]){E(d*.36,-.15,-.05,.12,.34,.18,h,0,0,d*.08);E(d*.24,.27,.24,.2,.1,.13,h,0,0,d*-.5)}E(0,-.15,-.26,.36,.42,.2,h);if(st==='longband'){const b=new T.TorusGeometry(.445,.032,6,hi?60:28);q.push(part(b,s.band||'#fff',M4(0,.2,0,1,.96,1.4,Math.PI/2-.2)))}}
 if(st==='curls'||st==='curlsband'){capf(-.42,1.65,1.08);const n=hi?520:46;for(let i=0;i<n;i++){const a=rnd(i+50)*Math.PI*2,y=.42-rnd(i+9000)*(hi?1.12:.95),rr=.4+rnd(i+1300)*.12,f=Math.sin(a);if(f>.35&&y<.24)continue;const b=hi?.05+rnd(i+70)*.025:.1;E(Math.cos(a)*rr*(y>.2?.8:1),y,f*rr*.9-.06,b,hi?b*1.7:b,b,i%3?h:shade(h,1.6),0,0,hi?rnd(i+44)*1.2-.6:0,8,6)}if(st==='curlsband'){q.push(part(new T.TorusGeometry(.46,.045,6,hi?60:28),s.band||'#fff',M4(0,.2,.01,1,.95,1.8,Math.PI/2-.16)))}}
 if(st==='afro'){const n=hi?420:90;E(0,.16,-.12,.62,.56,.48,h,0,0,0,18,12);for(let i=0;i<n;i++){const u=rnd(i+7)*2-1,a=rnd(i+77)*Math.PI*2,k=Math.sqrt(1-u*u),x=k*Math.cos(a)*.64,y=u*.58+.14,z=k*Math.sin(a)*.5-.12;if(z>.12&&y<.26&&Math.abs(x)<.42)continue;const b=hi?.075+rnd(i)*.045:.13;E(x,y,z,b,b,b,i%3===0?shade(h,1.18):i%3===1?h:shade(h,.82),0,0,0,8,6)}}
 if(st==='cap'){capf(-.12,1.42,1.09,s.cap||'#b3262e');q.push(part(new T.CylinderGeometry(.33,.33,.03,20),s.cap||'#b3262e',M4(0,.12,.38,1,1,.8,.12)))}
 if(st==='beanie'){capf(-.2,1.5,1.12,s.cap||'#b3262e');q.push(part(new T.TorusGeometry(.43,.07,8,26),s.cap2||'#fff',M4(0,.13,-.01,1,1,1,Math.PI/2-.18)));E(0,.53,-.06,.11,.11,.11,s.cap2||'#fff')}
 if(s.shades){for(const d of[-1,1])q.push(part(new RoundedBoxGeometry(.2,.13,.05,2,.02),'#0b0b10',M4(d*.13,.04,.4,1,1,1,0,d*.2)));q.push(part(new T.BoxGeometry(.8,.03,.03),'#0b0b10',M4(0,.07,.3)))}
 return mergeGeometries(q)}
function bodyGeo(s){const q=[];const pat=(x,y,z)=>{const a=Math.atan2(x,z);if(y<.6605)return s.shorts;if(y>1.2)return s.trim||s.kit;if(s.pat==='v')return Math.floor((a+Math.PI)/(Math.PI/6)+.5)%2?s.k2:s.kit;if(s.pat==='h')return Math.floor((y-.66)/.1)%2?s.k2:s.kit;if(s.pat==='half')return x>0?s.k2:s.kit;if(s.pat==='sash')return Math.abs(x*.9+y-.98)<.08?s.k2:s.kit;if(s.pat==='suit')return z>.1&&Math.abs(x)<(y-.75)*.28?'#f4f1ea':s.kit;return s.kit};
 const pr=[[.0,.5],[.24,.5],[.29,.54],[.3,.6601],[.302,.6602],[.31,.76],[.33,.9],[.35,1.02],[.345,1.12],[.27,1.2],[.17,1.24],[.15,1.25],[.14,1.27],[0,1.27]].map(([x,y])=>new T.Vector2(x,y));const pts=[];for(let i=0;i<pr.length-1;i++){const n=i>4&&i<9?4:1;for(let j=0;j<n;j++)pts.push(pr[i].clone().lerp(pr[i+1],j/n))}pts.push(pr.at(-1));
 q.push(part(new T.LatheGeometry(pts,36),pat,M4(0,0,0,1,1,.78)));q.push(part(new T.CylinderGeometry(.12,.13,.14,14),s.skin,M4(0,1.29,0)));
 if(s.pat==='suit')q.push(part(new T.BoxGeometry(.07,.36,.02),s.tie||'#111',M4(0,1.0,.275,1,1,1,-.06)));
 if(s.scarf){const f=(x,y,z)=>Math.floor((Math.atan2(x,z)+3.2)*3)%2?s.scarf[0]:s.scarf[1];q.push(part(new T.TorusGeometry(.2,.085,8,30),f,M4(0,1.26,.02,1,1,.9,Math.PI/2)));q.push(part(new RoundedBoxGeometry(.15,.42,.06,2,.02,),(x,y)=>Math.floor(y*12)%2?s.scarf[0]:s.scarf[1],M4(.12,1.03,.29,1,1,1,-.05,0,.05)))}
 return mergeGeometries(q)}
const legGeo=s=>mergeGeometries([part(new T.CylinderGeometry(.135,.15,.16,14),s.shorts,M4(0,-.06,0)),part(new T.CylinderGeometry(.092,.088,.16,12),s.skin,M4(0,-.2,0)),part(new T.CylinderGeometry(.1,.09,.2,12),(x,y)=>y>-.27?(s.sockTop||s.socks):s.socks,M4(0,-.34,0)),part(new T.SphereGeometry(1,14,10),s.boots||'#17181d',M4(0,-.47,.045,.105,.07,.17)),part(new RoundedBoxGeometry(.2,.03,.33,2,.012),'#f4f4f0',M4(0,-.525,.045))]);
const upGeo=s=>mergeGeometries([part(new T.CapsuleGeometry(.098,.13,5,12),(x,y)=>y<-.12?(s.trim||s.kit):(s.sleeve||s.kit),M4(0,-.07,0)),part(new T.CylinderGeometry(.07,.066,.12,10),s.long?s.kit:s.skin,M4(0,-.2,0))]);
const foreGeo=s=>mergeGeometries([part(new T.CapsuleGeometry(.066,.12,4,10),s.long?s.kit:s.skin,M4(0,-.07,0)),part(new T.SphereGeometry(1,12,9),s.glove||s.skin,M4(0,-.19,.0,.085,.095,.075))]);
const memo=(k,f)=>geoCache[k]||(geoCache[k]=f());
export function figure(s,face='smile',hi=false){const key=JSON.stringify(s),g=new T.Group(),m=(k,f)=>{const x=new T.Mesh(memo(k+key,f),FM);x.castShadow=x.receiveShadow=true;return x};
 const F={g,s};F.body=m('b',()=>bodyGeo(s));F.head=new T.Group();F.head.position.set(0,1.66,0);F.up=new T.Group();F.up.add(F.body,F.head);g.add(F.up);
 F.face=f=>{const k='h'+f+hi;let c=null;F.head.children.forEach(x=>{x.visible=x.userData.k===k;if(x.visible)c=x});if(!c){c=m(k,()=>headGeo(s,f,hi));c.userData.k=k;F.head.add(c)}return F};F.face(face);
 F.arms=[-1,1].map(d=>{const a=new T.Group(),e=new T.Group();a.position.set(d*.34,1.12,0);e.position.set(0,-.26,0);a.add(m('u',()=>upGeo(s)),e);e.add(m('f',()=>foreGeo(s)));a.rotation.z=d*.16;F.up.add(a);return{a,e,d}});
 F.legs=[-1,1].map(d=>{const l=new T.Group();l.position.set(d*.145,.54,0);l.add(m('l',()=>legGeo(s)));g.add(l);return l});
 // pose: [out, forward, bend] per arm in radians; out PI = straight up
 F.arm=(i,out,fwd=0,bend=0,tw=0)=>{const{a,e,d}=F.arms[i];a.rotation.set(-fwd,0,d*out);e.rotation.set(-bend,0,-d*tw);return F};
 F.both=(o,f,b,w)=>F.arm(0,o,f,b,w).arm(1,o,f,b,w);F.leg=(i,f,o=0)=>{F.legs[i].rotation.set(-f,0,(i?1:-1)*o);return F};F.at=(x,y,z,ry=0,k)=>{g.position.set(x,y,z);g.rotation.y=ry;if(k)g.scale.setScalar(k);return F};
 F.sit=()=>{F.legs.forEach((l,i)=>{l.rotation.set(-1.5,(i?1:-1)*.12,0)});return F};
 return F}
export const label=(s,o={})=>{const w=o.w||512,h=o.h||128,t=texc(w,h,(g)=>{if(o.bg){g.fillStyle=o.bg;g.beginPath();g.roundRect(0,0,w,h,o.r??h*.2);g.fill()}g.fillStyle=o.c||'#fff';g.textAlign='center';g.textBaseline='middle';let z=o.size||h*.7;do{g.font=`900 ${z}px Rubik`;z-=2}while(g.measureText(s).width>w*.92);g.fillText(s,w/2,h*.54)});const m=new T.Mesh(new T.PlaneGeometry(o.pw||1,(o.pw||1)*h/w),o.lit?new T.MeshStandardMaterial({map:t,transparent:true,roughness:.6}):new T.MeshBasicMaterial({map:t,transparent:true,toneMapped:false}));return m};
// ---------- footballs
export const ballTex=texc(1024,512,(g,w,h)=>{g.fillStyle='#f7f6f1';g.fillRect(0,0,w,h);const v=[],p=(1+Math.sqrt(5))/2;for(const a of[-1,1])for(const b of[-p,p])v.push([0,a,b],[a,b,0],[b,0,a]);const n=v.map(q=>{const l=Math.hypot(...q);return q.map(x=>x/l)});const im=g.getImageData(0,0,w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const th=y/h*Math.PI,ph=x/w*2*Math.PI,q=[-Math.cos(ph)*Math.sin(th),Math.cos(th),Math.sin(ph)*Math.sin(th)];const d=n.map(a=>a[0]*q[0]+a[1]*q[1]+a[2]*q[2]).sort((a,b)=>b-a);const i=(y*w+x)*4;let c=null;if(d[0]>.935)c=[26,27,34];else if(d[0]-d[1]<.016&&d[0]<.95)c=[190,190,186];if(c){im.data[i]=c[0];im.data[i+1]=c[1];im.data[i+2]=c[2]}}g.putImageData(im,0,0)});
export const football=r=>mesh(new T.SphereGeometry(r,36,24),new T.MeshStandardMaterial({map:ballTex,roughness:.35}));
// ---------- flat text on top
export const g2=document.getElementById('ui').getContext('2d');
export const clearUI=()=>g2.clearRect(0,0,W,H);
export function text(s,x,y,o={}){const g=g2;g.save();g.globalAlpha=o.a??1;g.translate(x,y);if(o.rot)g.rotate(o.rot);const k=o.k??1;g.scale(k,k);g.textAlign=o.align||'center';g.textBaseline='middle';let z=o.size||80;z=Math.round(z*1.26);const F=()=>g.font=`${z}px 'Jersey 10'`;F();if(o.max)while(g.measureText(s).width>o.max&&z>12){z-=2;F()}
 const lw=o.stroke??z*.17;if(lw){g.lineJoin='miter';g.miterLimit=2;g.lineWidth=lw;g.strokeStyle=o.sc||'#14121f';g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=z*.22;g.shadowOffsetY=z*.08;g.strokeText(s,0,0);g.shadowColor='transparent'}g.fillStyle=o.c||'#fff';g.fillText(s,0,0);g.restore();return z}
export function pill(s,x,y,o={}){const g=g2,z=Math.round((o.size||54)*1.26);g.save();g.globalAlpha=o.a??1;g.translate(x,y);if(o.rot)g.rotate(o.rot);const k=o.k??1;g.scale(k,k);g.font=`${z}px 'Jersey 10'`;const w=o.w||g.measureText(s).width+z*.8,h=o.h||z*1.2;g.fillStyle='#14121f';g.fillRect(-w/2-6,-h/2-6,w+18,h+20);g.fillStyle=o.bg||'#ffd23f';g.fillRect(-w/2,-h/2,w,h);g.fillStyle=o.c||'#14161f';g.textAlign='center';g.textBaseline='middle';g.fillText(s,0,z*.05);g.restore();return w}
export function bar(k,y,c='#ffd23f',w=760,x=(W-w)/2){const g=g2;g.save();g.fillStyle='rgba(8,10,18,.6)';g.beginPath();g.roundRect(x-6,y-6,w+12,34,17);g.fill();g.fillStyle=c;if(k>.01){g.beginPath();g.roundRect(x,y,Math.max(22,w*clamp(k)),22,11);g.fill()}g.restore()}
export function vignette(a=.45){const g=g2,q=g.createRadialGradient(W/2,H*.5,H*.32,W/2,H*.5,H*.66);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,`rgba(2,4,12,${a})`);g.fillStyle=q;g.fillRect(0,0,W,H)}
export function topShade(h=560,a=.6){const q=g2.createLinearGradient(0,0,0,h);q.addColorStop(0,`rgba(4,7,16,${a})`);q.addColorStop(1,'rgba(4,7,16,0)');g2.fillStyle=q;g2.fillRect(0,0,W,h)}
// words that arrive one by one, wrapped (TikTok-style captions)
export function caption(s,t,y,o={}){const z=o.size||76,g=g2,ws=s.split(' '),max=o.max||900;g.font=`900 ${z}px Rubik`;const L=[[]];let w=0;ws.forEach(q=>{const m=g.measureText(q+' ').width;if(q==='/'){L.push([]);w=0;return}if(w+m>max){L.push([]);w=0}L.at(-1).push([q,w,m]);w+=m});let i=0;const sp=o.step??.11;L.forEach((l,r)=>{const tw=l.reduce((a,b)=>a+b[2],0);l.forEach(([q,x,m])=>{const k=(t-i++*sp)/.16;if(k<=0)return;const hot=o.hot&&o.hot.includes(q.replace(/[.,!?¿¡]/g,''));text(q,W/2-tw/2+x+m/2-z*.12,y+r*z*1.18,{size:z,k:.75+.25*back(k),a:clamp(k),c:hot?'#ffd23f':'#fff'})})})}
export const ready=()=>Promise.all(["40px 'Jersey 10'",'900 40px Rubik','700 40px Rubik'].map(f=>document.fonts.load(f,'Áñ¿')));

/** pixel confetti: the same little squares as in the 2D reels */
const CC=['#ffd23f','#e4574a','#5fbf77','#4f97dd','#fbf6e8','#c79bff'];
export function confetti(t,x,y,n=130,o={}){if(t<0||t>3.2)return;for(let i=0;i<n;i++){const a=rnd(i*3+1)*6.283,v=(400+rnd(i*3+2)*1100)*(o.v||1),e=1-Math.exp(-t*2.6),px=x+Math.cos(a)*v*e/2.2+Math.sin(t*5+i)*14,py=y+Math.sin(a)*v*e/2.2-260*e+430*t*t*(.5+rnd(i)*.5),s=(10+10*(i%3===0))*(1-seg(t,2.2,3.2));if(s<=1)continue;g2.fillStyle=CC[i%6];g2.fillRect(Math.round(px/5)*5,Math.round(py/5)*5,s,s*(.4+.6*Math.abs(Math.sin(t*7+i))))}}
export const flash=(k,c='#fffbe6')=>{if(k>0){g2.save();g2.globalAlpha=clamp(k);g2.fillStyle=c;g2.fillRect(0,0,W,H);g2.restore()}};
/** the last seconds before the off: 5 4 3 2 1 */
export function countdown(t,from,x,y,size=420){const n=Math.ceil(from-t);if(n<1||n>from)return;const u=1-(from-t-Math.floor(from-t));const v=(t%1+1)%1;text(String(n),x,y,{size,k:1+.55*Math.exp(-v*9)-.12*v,c:n<3?'#ff6a5a':n<4?'#ffd23f':'#fff',a:1-seg(v,.86,1)*.5})}
/** a stadium of the site as a big pixel poster behind the 3D scene */
export function poster(n,w,h,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;window.UCArt.ground(c.getContext('2d',{willReadFrequently:true}),w,h,n,o);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;return t}
/** mown grass on the dot grid */
export const pixGrass=(w=256,h=256,b=32)=>{const t=texc(w,h,g=>{const a=['#2a8b58','#339f67'],d=['#24794c','#2a8b58'],l=['#339f67','#3fae72'];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const s=Math.floor(y/b)&1,v=rnd(x*3+y*977);g.fillStyle=v<.05?d[s]:v>.94?l[s]:a[s];g.fillRect(x,y,1,1)}});t.magFilter=T.NearestFilter;t.wrapS=t.wrapT=T.RepeatWrapping;return t};
