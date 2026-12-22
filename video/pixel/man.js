// The cast: one jointed footballer drawn in whole art pixels, at any size from a face in the stand (s .45) to a star (s 1.4).
// Flat colour steps, light from the upper left, a coloured line between parts and one ink line round the whole.
import{ramp,mix,INK,bay,rnd}from'./px.js';import{styled}from'./styles.js';import{P as CAST}from'./cast.js';
const Q_=new URLSearchParams(location.search).get('style')||'long',STYLE=Q_==='first'?null:Q_, // the long hand is the house style; ?style=first = the original big heads
 who=P=>P.anon?undefined:Object.keys(CAST).find(k=>CAST[k]===P||CAST[k].kit===P.kit&&CAST[k].skin===P.skin&&CAST[k].style===P.style);
const HAIR={ // f(hx,hy,r,a): head space, -1 top .. 1 chin, r 1 = edge of the skull, a = angle. true = hair
 short:(x,y,r)=>r<1.13&&(y<-.44+.1*Math.abs(x)||(Math.abs(x)>.84&&y<-.02)),
 side:(x,y,r)=>r<1.16&&(y<-.6+.34*Math.max(0,x+.35)||(Math.abs(x)>.84&&y<0)),
 messy:(x,y,r,a)=>r<1.2+.07*Math.sin(a*13)&&(y<-.4+.09*Math.sin(x*11)||(Math.abs(x)>.82&&y<.05)),
 fringe:(x,y,r)=>r<1.15&&(y<-.26+.12*Math.sin(x*7+1)||(Math.abs(x)>.82&&y<.12)),
 quiff:(x,y,r)=>(r<1.1&&(y<-.52||(Math.abs(x)>.86&&y<-.05)))||(y<-.5&&y>-1.42+.5*x*x+.12*x&&Math.abs(x)<.86),
 buzz:(x,y,r)=>r<1.05&&(y<-.46+.1*Math.abs(x)||(Math.abs(x)>.86&&y<-.05)),
 monk:(x,y,r)=>r<1.08&&Math.abs(x)>.76&&y>-.55&&y<.1,
 recede:(x,y,r)=>r<1.08&&(y<-.8+.0*x||(Math.abs(x)<.22&&y<-.62)||(Math.abs(x)>.8&&y<.02)),
 slick:(x,y,r)=>r<1.12&&(y<-.62+.16*Math.abs(x)||(Math.abs(x)>.86&&y<.05)),
 bun:(x,y,r)=>HAIR.slick(x,y,r)||Math.hypot(x,(y+1.32)*1.05)<.36,
 pony:(x,y,r)=>r<1.14&&(y<-.55+.2*Math.abs(x)||(Math.abs(x)>.84&&y<.16))||Math.hypot(x-.1,(y+1.26)*1.1)<.3,
 long:(x,y,r)=>(r<1.2&&y<-.46+.3*Math.abs(x)*Math.abs(x))||(Math.abs(x)>.8&&Math.abs(x)<1.22-.1*Math.max(0,y)&&y>-.5&&y<1.12),
 curls:(x,y,r,a)=>{const b=.08*Math.sin(a*15);return(r<1.3+b&&y<-.42+.12*Math.abs(x))||(Math.abs(x)>.82&&r<1.42+b&&y>-.5&&y<1.18)},
 afro:(x,y,r,a)=>r<1.4+.05*Math.sin(a*17)&&(y<-.4+.06*Math.sin(x*12)||(Math.abs(x)>.86&&y<.12)),
 mop:(x,y,r,a)=>r<1.27+.06*Math.sin(a*15)&&(y<-.36+.08*Math.sin(x*12)||(Math.abs(x)>.84&&y<.06)),
 mohawk:(x,y,r)=>(Math.abs(x)<.42&&y<-.42&&y>-1.42+.5*Math.abs(x))||(r<1.03&&y<-.45&&Math.abs(x)<.9),
 granny:(x,y,r)=>r<1.2&&(y<-.5+.24*Math.abs(x)||(Math.abs(x)>.82&&y<.1))||Math.hypot(x,(y+1.38)*1.1)<.42,
 bald:()=>false};
const CACHE=new Map();
// a dark edge one pixel wide round the whole figure and nothing inside it: keeps soft colours clear of a busy background
const EDGE=new WeakMap();const edged=o=>{let e=EDGE.get(o);if(e)return e;const w=o.c.width,h=o.c.height,c=document.createElement('canvas');c.width=w+2;c.height=h+2;const q=c.getContext('2d');for(const[a,b]of[[0,1],[2,1],[1,0],[1,2]])q.drawImage(o.c,a,b);q.globalCompositeOperation='source-in';q.fillStyle='#0d0a1a';q.fillRect(0,0,w+2,h+2);q.globalCompositeOperation='source-over';q.drawImage(o.c,1,1);e={...o,c,ax:o.ax+1,ay:o.ay+1};EDGE.set(o,e);return e};
export function man(P,p={},s=1){if(STYLE){const o=styled(STYLE,P,p,s,who(P));return STYLE==='long'?edged(o):o}const key=JSON.stringify([P,p,s]);let o=CACHE.get(key);if(o)return o;if(CACHE.size>2600)CACHE.clear();o=draw(P,p,s);CACHE.set(key,o);return o}
function draw(P,p,s){const w=Math.ceil(76*s)+8,h=Math.ceil(104*s)+8,ax=w>>1,ay=h-Math.ceil(5*s)-2,B=new Array(w*h).fill(0);let L=null;
 const at=(x,y)=>x>=0&&y>=0&&x<w&&y<h?B[y*w+x]:0,set=(x,y,c)=>{if(x>=0&&y>=0&&x<w&&y<h)L[y*w+x]=c};
 // one part at a time; a line in its own dark tone where it covers another part
 const part=f=>{L=new Array(w*h).fill(0);f();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(L[i]||!B[i])continue;const n=L[i-1]||L[i+1]||L[i-w]||L[i+w];if(n)B[i]=mix(n,INK,.62)}for(let i=0;i<w*h;i++)if(L[i])B[i]=L[i]};
 const big=s>=.85,mid=s>=.49&&!big;const lx=-.62,ly=-.68;
 // limb: capsule from a to b, colour by distance along it
 const limb=(x0,y0,x1,y1,r0,r1,col)=>{const dx=x1-x0,dy=y1-y0,l2=dx*dx+dy*dy||1,m=Math.max(r0,r1)+1;for(let y=Math.floor(Math.min(y0,y1)-m);y<=Math.max(y0,y1)+m;y++)for(let x=Math.floor(Math.min(x0,x1)-m);x<=Math.max(x0,x1)+m;x++){const px=x+.5-x0,py=y+.5-y0,k=Math.max(0,Math.min(1,(px*dx+py*dy)/l2)),r=r0+(r1-r0)*k,qx=px-dx*k,qy=py-dy*k,d=Math.hypot(qx,qy);if(d>r)continue;const ln=Math.sqrt(l2),nx=-dy/ln,ny=dx/ln,v=l2>4?(px*nx+py*ny)*(nx*lx+ny*ly)/r:(qx*lx+qy*ly)/r,c=ramp(col(k));set(x,y,v<-.5&&r>1.6?c[1]:v>.72&&r>2.6?c[3]:c[2])}};
 const skin=P.skin,sk=ramp(skin),kit=P.kit||'#c23a34',k2=P.k2||kit,sl=P.sleeve||kit,sh=P.shorts||'#22242e',so=P.socks||kit,bo=P.boots||'#22202c',lean=(p.lean||0)*s,bob=Math.round((p.bob||0)*s);
 const X=ax,hipY=ay-Math.round(20*s)+bob,shY=hipY-Math.round((P.fat?17:17)*s),fw=P.fat||0;
 const D=Math.PI/180;
 // legs
 const seated=p.sit;if(!p.nolegs)for(const d of[-1,1]){const a=(d<0?p.ll:p.lr)||0,kn=(d<0?p.kl:p.kr)||0,hx=X+d*(4.4-1.4*Math.abs(p.turn||0))*s,L1=10*s,L2=9*s;let x1,y1,x2,y2;if(seated){x1=hx+d*3.5*s;y1=hipY+5*s;x2=x1;y2=y1+12*s}else{x1=hx+Math.sin(a*D)*L1;y1=hipY+Math.cos(a*D)*L1;x2=x1+Math.sin((a-kn)*D)*L2;y2=y1+Math.cos((a-kn)*D)*L2}
  part(()=>{limb(x1,y1,x2,y2,3.1*s,2.6*s,k=>P.long?sh:k<.12?skin:so);const bx=x2+(p.turn||0)*1.4*s,by=y2+1.2*s;for(let y=Math.round(by-1.8*s);y<Math.round(by+1.9*s);y++)for(let x=Math.round(bx-3.4*s);x<Math.round(bx+3.4*s);x++){const c=ramp(bo);set(x,y,y===Math.round(by+1.9*s)-1&&big?(P.sole||c[0]):y===Math.round(by-1.8*s)?c[3]:c[2])}
   limb(hx,hipY,x1,y1,4.6*s,(P.long?3.3:4.4)*s,k=>P.long||k<.78?sh:skin)})}
 // body
 const arm=(d)=>{const a=(d<0?p.al:p.ar)??12,b=(d<0?p.bl:p.br)??10,x0=X+d*(9.6+fw*.6)*s+lean,y0=shY+3.2*s,L1=8.6*s,L2=8.4*s,x1=x0+d*Math.sin(a*D)*L1,y1=y0+Math.cos(a*D)*L1,q=a+b,x2=x1+d*Math.sin(q*D)*L2,y2=y1+Math.cos(q*D)*L2;
  part(()=>{limb(x1,y1,x2,y2,2.7*s,2.3*s,()=>P.sleeves||P.long?sl:skin);if(big)limb(x2,y2,x2+d*Math.sin(q*D)*1.2*s,y2+Math.cos(q*D)*1.2*s,2.9*s,2.9*s,()=>P.glove||skin);else limb(x2,y2,x2,y2,2.5*s,2.5*s,()=>P.glove||skin);limb(x0,y0,x1,y1,3.5*s,3.2*s,k=>P.sleeves||P.long||k<.84?sl:skin)});return[x2+d*Math.sin(q*D)*1.5*s,y2+Math.cos(q*D)*1.5*s]};
 const hands=[];const back=d=>!((d<0?p.fl:p.fr));for(const d of[-1,1])if(back(d)&&((d<0?p.al:p.ar)??12)<=95)hands[d]=arm(d);
 const wt=Math.max(1,Math.round((P.sw||3.2)*s));part(()=>{const y0=shY,y1=hipY+Math.round(2.4*s);for(let y=y0;y<y1;y++){const v=(y-y0)/(y1-y0),hw=(v<.16?8.6+Math.sqrt(v/.16)*2.2:10.8-1.9*Math.min(1,(v-.16)*1.6)+fw*Math.sin(Math.min(1,v*1.1)*2.6))*s,cx=X+lean*(1-v);for(let x=Math.floor(cx-hw);x<=cx+hw;x++){const u=(x+.5-cx)/hw;if(Math.abs(u)>1)continue;let c=kit;const rx=x-Math.round(cx);
   if(P.pat==='v')c=(Math.floor((rx+wt*40+wt/2)/wt)&1)?k2:kit;else if(P.pat==='h')c=v>.32&&v<.62?k2:kit;else if(P.pat==='sash')c=Math.abs(u*.9+.95-v*1.9)<.3?k2:kit;else if(P.pat==='half')c=rx<0?kit:k2;else if(P.pat==='check')c=((Math.floor(rx/wt)+Math.floor((y-y0)/wt))&1)?k2:kit;
   if(P.pat==='suit'){const o=.42*(1-v*1.5);if(Math.abs(u)<o)c=Math.abs(rx)<=Math.max(.5,s)?(P.tie||'#b3202e'):'#f4f2ec';else if(Math.abs(u)<o+.16&&v<.62)c=ramp(kit)[3]}
   if(P.apron&&Math.abs(u)<.62&&v>.3)c=P.apron;const m=ramp(c);let q=u>.58?m[1]:u<-.72&&s>.8?m[3]:c;if(v<.12&&Math.abs(u)<.55)q=m[1];if(P.trim&&v<.1&&Math.abs(u)<.42)q=P.trim;if(v>.93)q=m[1];set(x,y,q)}}
  if(!P.long&&!p.nolegs)for(let y=y1;y<y1+Math.round(2*s);y++)for(let x=Math.round(X-8.4*s);x<X+8.4*s;x++)set(x,y,ramp(sh)[x>X+5*s?1:2]);
  if(P.scarf){for(let y=shY;y<shY+Math.round(3.6*s);y++)for(let x=Math.round(X-7*s);x<=X+7*s;x++)set(x,y,(Math.floor((x+90)/Math.max(2,Math.round(3*s)))&1)?P.scarf[0]:P.scarf[1]);for(let y=shY;y<shY+Math.round(12*s);y++)for(let x=Math.round(X+2*s);x<X+6*s;x++)set(x,y,(Math.floor((y+90)/Math.max(2,Math.round(3*s)))&1)?P.scarf[0]:P.scarf[1])}});
 for(const d of[-1,1])if(back(d)&&((d<0?p.al:p.ar)??12)>95)hands[d]=arm(d);
 // head
 const a=10.4*s,b=10.8*s,hx0=X+lean*1.25+(p.hx||0)*s,hy0=shY-9.4*s+(p.hy||0)*s,cx=Math.round(hx0*2)/2,cy=Math.round(hy0*2)/2,tr=p.turn||0,hc=P.hair||'#2a1a14',hr=ramp(P.style==='buzz'||P.fade?mix(skin,hc,.72):hc),F=HAIR[P.style]||HAIR.short,bc=ramp(P.beard===1||!P.beard?hc:P.beard);
 const cap=P.style==='cap'||P.style==='beanie';
 part(()=>{const m=Math.ceil(a*1.7);for(let y=Math.floor(cy-b*1.9);y<=cy+b*1.35;y++)for(let x=Math.floor(cx-m);x<=cx+m;x++){const px=(x+.5-cx)/a,py=(y+.5-cy)/b,nar=py>0?1-.15*py*py:1,qx=px/nar,r=Math.pow(Math.pow(Math.abs(qx),2.5)+Math.pow(Math.abs(py),2.5),.4),an=Math.atan2(py,px);let c=0;const fx=px-tr*.32; // features slide sideways when the head turns
   if(r<=1){c=px>.66||py>.86?sk[1]:px<-.34&&px>-.7&&py>.18&&py<.42&&big?sk[3]:skin;if(P.style==='bald'||P.style==='monk'||P.style==='recede')if(px<-.12&&px>-.55&&py<-.6&&py>-.8)c=sk[4];
    if(!p.back){const ax_=Math.abs(fx);if(P.beard||P.stubble){const inB=py>.36+(ax_>.62?-.42:0)-(ax_<.42?.06:0)&&!(ax_<.3&&py>.47&&py<.64);if(inB){if(P.beard)c=px>.55||py>.84?bc[1]:bc[2];else if(bay(x,y)<.62||!big)c=mix(skin,hc,big?.34:.2)}}
     if(P.goatee&&((ax_<.34&&py>.62)||(ax_<.4&&ax_>.28&&py>.3)||(ax_<.42&&py>.27&&py<.4)))c=hr[2];if(P.moustache&&ax_<.46&&py>.27&&py<(ax_>.3?.5:.42))c=ramp(P.moustache===1?hc:P.moustache)[2]}}
   // ears
   else if(Math.abs(px)<1.2&&Math.abs(py-.08)<.2&&(tr===0||Math.sign(px)!==Math.sign(tr)))c=px>0?sk[1]:skin;
   if(!cap){const H_=p.back?(r<1.1&&py<.55||F(px,py,r,an)):F(px-tr*.1,py,r,an);if(H_){const q=Math.round(x-cx),st=big&&(((q+40)%4===0&&py>-.72+.12*((q+40)%3))||false)&&r<1;const curly=P.style==='afro'||P.style==='curls'||P.style==='mop';let v=hr[2];if(curly){const e=Math.sin(x*1.7+Math.floor(y/2)*2.1)+Math.cos(y*1.6);v=e>1.1&&px<.4?hr[3]:e<-1||px>.75?hr[1]:hr[2]}else{if(px>.62||st)v=hr[1];if(big?(r>.8&&r<.96&&px<.2&&px>-.66&&py<-.5):(r>.7&&r<.95&&px<0&&px>-.6&&py<-.6))v=hr[3]}c=v}
    if(P.band&&r<1.1+(P.style==='curls'?.14:.03)&&py<-.4+.04*px&&py>-.62)c=px>.5?ramp(P.band)[1]:P.band}
   else{const cc=ramp(P.cap||'#c23a34');if(P.style==='cap'){if(r<1.15&&py<-.34)c=px>.55?cc[1]:px<-.2&&px>-.5&&py<-.7?cc[3]:cc[2];if(py>=-.42&&py<-.22&&px>-1.05+(tr>0?.25:0)&&px<1.05+tr*.2)c=py>-.3?cc[0]:ramp(P.cap2||P.cap)[2];if(Math.abs(px)>.84&&py>=-.22&&py<0&&r<1.08)c=hr[2]}
    else{if(r<1.2&&py<-.32)c=px>.55?cc[1]:(Math.floor(x-cx+80)%3===0&&big)?cc[1]:cc[2];if(py>=-.58&&py<-.26&&Math.abs(px)<1.12)c=(Math.floor(x-cx+80)%3===0&&big)?ramp(P.cap2||P.cap)[1]:P.cap2||P.cap;if(Math.hypot(px,(py+1.32))<.26)c=P.cap2||P.cap;if(Math.abs(px)>.84&&py>=-.26&&py<0&&r<1.08)c=hr[2]}}
   if(c)set(x,y,c)}
  if(p.back)return;
  // face, stamped by hand for each size
  const f=p.face||'smile',X0=Math.round(cx-.5+tr*.32*a),Y0=Math.round(cy),ink='#1c1420',lk=p.look||[0,0],Q=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)set(X0+x+i,Y0+y+j,c)};const br=ramp(P.brow||(['bald'].includes(P.style)?mix(skin,'#1c1420',.7):hc))[1];const low=mix(skin,'#8a2f2a',.55);
  const bl=f==='blink'||p.blink;
  if(big){const z=s>=1.25,e=z?6:4,ew=z?5:4,eh=z?5:4,pw=z?3:2,ph=z?4:3,ey=z?-2:-1;for(const d of[-1,1]){const x=d<0?-e-ew+ (z?3:2):e-(z?3:2)+1;if(P.shades){Q(x-1,ey,ew+2,eh-1,'#14121c');Q(x,ey,2,1,'#5b6a90');if(d<0)Q(x+ew,ey,e*2-ew,1,'#14121c');continue}
     if(bl){Q(x,ey+eh-2,ew,1,sk[0])}else{const wow=f==='wow';Q(x,ey-(wow?1:0),ew,eh+(wow?1:0),'#fffdf4');Q(x,ey-(wow?1:0),ew,1,z?'#cfd2e6':'#dfe0ee');const px=x+Math.round((ew-pw)/2+lk[0]*(ew-pw)/2),py=ey+Math.round((eh-ph)/2+.5+lk[1]*(eh-ph)/2);Q(px,py,pw,ph,P.eye||'#241a2c');Q(px,py,1,1,'#fffdf4');if(f==='smug'||f==='tired')Q(x,ey,ew,z?2:1,sk[1])}
     const by=ey-(z?4:3)-(f==='wow'?2:0);if(f==='angry'||f==='sad'){const u=f==='angry'?1:-1;for(let i=0;i<ew+1;i++){const q=d<0?i:ew-i;Q(x+i-(d<0?0:1),by+1+Math.round((q-ew/2)*.5*u),1,z?2:1,br)}}else Q(x-(d<0?1:0),by+(f==='smug'&&d>0?-1:0),ew+1,z?2:1,br);if(P.glasses){const c=P.glasses;Q(x-1,ey-1,ew+2,1,c);Q(x-1,ey+eh,ew+2,1,c);Q(x-1,ey,1,eh,c);Q(x+ew,ey,1,eh,c);if(d<0)Q(x+ew+1,ey+1,Math.max(1,e*2-ew-3),1,c)}}
   const ny=z?4:3;Q(0,ny-1,z?3:2,1,sk[3]);Q(0,ny,z?3:2,z?2:1,sk[1]);
   const my=z?8:6,mw=z?8:6,mx=-Math.round(mw/2)+1;if(f==='happy'){Q(mx,my-1,mw,1,'#fffdf4');Q(mx,my,mw,z?3:2,'#7a1f2a');Q(mx+1,my+(z?3:2),mw-2,1,'#7a1f2a');Q(mx+2,my+(z?2:1),mw-4,1,'#d8615a');if(P.gap)Q(0,my-1,1,1,'#7a1f2a')}else if(f==='wow'){Q(-1,my-1,4,z?5:4,'#7a1f2a')}else if(f==='sad'){Q(mx+1,my,mw-2,1,low);Q(mx,my+1,1,1,low);Q(mx+mw-1,my+1,1,1,low)}else if(f==='angry'){Q(mx,my,mw,2,'#fffdf4');Q(mx,my-1,mw,1,low);Q(mx,my+2,mw,1,low);Q(mx+2,my,1,2,low);Q(mx+mw-3,my,1,2,low)}else if(f==='flat'||f==='tired'||f==='blink')Q(mx+1,my,mw-2,1,low);else if(f==='smug'){Q(mx+1,my,mw-2,1,low);Q(mx+mw-1,my-1,1,1,low)}else{Q(mx+1,my,mw-2,1,low);Q(mx,my-1,1,1,low);Q(mx+mw-1,my-1,1,1,low)}
   if(f==='talk'){Q(mx+1,my-1,mw-2,3,'#7a1f2a')}}
  else{const d1=mid?3:2,eh=mid?3:2,ew=mid?2:1;for(const d of[-1,1]){const x=d<0?-d1-ew+1+(mid?0:0):d1;if(bl)Q(x,mid?0:0,ew,1,sk[0]);else{Q(x,-1,ew,eh,ink);if(mid)Q(x,-1,1,1,'#fffdf4')}if(mid&&(f==='sad'||f==='angry'))Q(d<0?x:x,-3,ew,1,br);else if(mid)Q(x,-3,ew,1,br)}
   const my=mid?4:3,mw=mid?4:2;if(f==='happy'){Q(mid?-1:0,my-1,mw,mid?2:1,'#7a1f2a');if(mid){Q(-1,my-1,mw,1,'#fffdf4');Q(0,my+1,2,1,'#7a1f2a')}else Q(0,my-1,2,2,'#7a1f2a')}else if(f==='sad'){Q(mid?0:0,my,2,1,low);if(mid){Q(-1,my+1,1,1,low);Q(2,my+1,1,1,low)}}else if(f==='flat')Q(mid?-1:0,my,mw,1,low);else{Q(0,my,2,1,low);if(mid){Q(-1,my-1,1,1,low);Q(2,my-1,1,1,low)}}}
  });
 for(const d of[-1,1])if(!back(d))hands[d]=arm(d);
 // one ink line round everything
 const out=B.slice();for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!B[y*w+x]&&(at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1)))out[y*w+x]=p.rim||INK;
 const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d'),im=q.createImageData(w,h);for(let i=0;i<w*h;i++)if(out[i]){const v=out[i];im.data[i*4]=parseInt(v.slice(1,3),16);im.data[i*4+1]=parseInt(v.slice(3,5),16);im.data[i*4+2]=parseInt(v.slice(5,7),16);im.data[i*4+3]=255}q.putImageData(im,0,0);
 return{c,ax,ay,w,h,hl:hands[-1]&&[Math.round(hands[-1][0]-ax),Math.round(hands[-1][1]-ay)],hr:hands[1]&&[Math.round(hands[1][0]-ax),Math.round(hands[1][1]-ay)],head:[Math.round(cx-ax),Math.round(cy-ay)]}}
