// The pixel stage: 216x384 art pixels, shown at exactly 5x (1080x1920). Everything, letters included, sits on that one grid.
export const W=216,H=384,INK='#15111f',PAPER='#fbf6e8',GOLD='#f2c230',CREAM='#efe0bf';
export const cv=document.createElement('canvas');cv.width=W;cv.height=H;export const g=cv.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;
export const A=window.UCArt,M=A.M;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),seg=(t,a,b)=>clamp((t-a)/(b-a)),lerp=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=clamp(x);return x*x*(3-2*x)},outC=x=>1-Math.pow(1-clamp(x),3),back=x=>{x=clamp(x);return 1+2.2*Math.pow(x-1,3)+1.2*Math.pow(x-1,2)};
export const rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const B4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];export const bay=(x,y)=>(B4[((y&3)<<2)+(x&3)]+.5)/16;
/** animation runs in steps, like a sprite sheet: time snapped to n drawings a second */
export const step=(t,n=12)=>Math.floor(t*n+1e-6)/n;
const HX={};export const rgb=h=>HX[h]||(HX[h]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));export const hex=a=>'#'+a.map(v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,'0')).join('');
export const mix=(a,b,k)=>{const p=rgb(a),q=rgb(b);return hex(p.map((v,i)=>v+(q[i]-v)*k))};
/** five steps of one colour: shadows drift to violet, lights to warm cream */
const lumk=h=>{const v=rgb(h);return .3+.7*Math.min(1,(v[0]*.3+v[1]*.6+v[2]*.1)/120)};const RP={};export const ramp=h=>RP[h]||(RP[h]=[mix(hex(rgb(h).map(v=>v*.5)),'#241a4a',.34),mix(hex(rgb(h).map(v=>v*.77)),'#40307a',.18),h,mix(h,'#fff1c4',.3*lumk(h)),mix(h,'#fffbe6',.62*lumk(h))]);
export const R=(x,y,w,h,c,q=g)=>{q.fillStyle=c;q.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
/** a box with an ink line round it */
export const O=(x,y,w,h,c,k=INK,q=g)=>{R(x-1,y-1,w+2,h+2,k,q);R(x,y,w,h,c,q)};
/** colour of every pixel of a box; null leaves what is there */
export const field=(x0,y0,w,h,f,q=g)=>{x0=Math.round(x0);y0=Math.round(y0);w=Math.round(w);h=Math.round(h);const X=q.canvas.width,Y=q.canvas.height,ax=Math.max(0,x0),ay=Math.max(0,y0),bx=Math.min(X,x0+w),by=Math.min(Y,y0+h);if(bx<=ax||by<=ay)return;const im=q.getImageData(ax,ay,bx-ax,by-ay),d=im.data;let i=0;for(let y=ay;y<by;y++)for(let x=ax;x<bx;x++,i+=4){const c=f(x,y);if(c){const v=rgb(c);d[i]=v[0];d[i+1]=v[1];d[i+2]=v[2];d[i+3]=255}}q.putImageData(im,ax,ay)};
/** pick from a ramp by light 0..1, with ordered dither only where two steps meet */
export const tone=(r,v,x,y,d=.6)=>r[clamp(Math.floor(v*r.length+(bay(x,y)-.5)*d),0,r.length-1)];
/** dithered pool of light */
export const glow=(x,y,r,c,k=1,sy=1,q=g)=>{q.fillStyle=c;x|=0;y|=0;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=Math.hypot(i,j*sy)/r;if(d<1&&(1-d)*(1-d)*k>bay(x+i&3,y+j&3))q.fillRect(x+i,y+j,1,1)}};
/** the light of a whole scene: f(x,y) 0..1, in four flat steps with dithered seams, falling to a night colour */
export const light=(f,night='#0b0a26',deep=.86,y0=0,y1=H,q=g)=>{const im=q.getImageData(0,y0,W,y1-y0),d=im.data,n=rgb(night);let i=0;for(let y=y0;y<y1;y++)for(let x=0;x<W;x++,i+=4){const v=clamp(Math.floor(f(x,y)*4+(bay(x,y)-.5)*.9+.5),0,4)/4,k=(1-v)*deep;if(k<=0)continue;d[i]+=(n[0]-d[i])*k;d[i+1]+=(n[1]-d[i+1])*k;d[i+2]+=(n[2]-d[i+2])*k}q.putImageData(im,0,y0)};
/** everything where f is true goes k of the way to c: a clean change of colour, no mesh */
export const dim=(k,c,f)=>{const im=g.getImageData(0,0,W,H),d=im.data,n=rgb(c);let i=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++,i+=4)if(!f||f(x,y)){d[i]+=(n[0]-d[i])*k;d[i+1]+=(n[1]-d[i+1])*k;d[i+2]+=(n[2]-d[i+2])*k}g.putImageData(im,0,0)};
/** a calmer sky behind the headline: three flat steps with a dithered edge */
/** quieten what is behind the people: everything between y0 and y1 sinks towards night, the last 24 rows dithered */
export const calm=(y0,y1,k=.4,c='#0a0d28')=>{const im=g.getImageData(0,y0,W,y1-y0),d=im.data,n=rgb(c);let i=0;for(let y=y0;y<y1;y++)for(let x=0;x<W;x++,i+=4){if((y1-y)/24<bay(x,y))continue;for(let j=0;j<3;j++)d[i+j]+=(n[j]-d[i+j])*k}g.putImageData(im,0,y0)};
export const topShade=(h=92,k=.72,c='#070a1c')=>{const im=g.getImageData(0,0,W,h+16),d=im.data,n=rgb(c);let i=0;for(let y=0;y<h+16;y++){for(let x=0;x<W;x++,i+=4){const v=clamp((h+16-y)/40)*3,q=Math.min(3,Math.floor(v+bay(x,y)))/3*k;if(q>0){d[i]+=(n[0]-d[i])*q;d[i+1]+=(n[1]-d[i+1])*q;d[i+2]+=(n[2]-d[i+2])*q}}}g.putImageData(im,0,0)};
/** checkerboard veil: k 0..1 of the pixels turned to c */
export const veil=(k,c,f)=>{g.fillStyle=c;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(k>bay(x,y)&&(!f||f(x,y)))g.fillRect(x,y,1,1)};
// ── letters: Jersey 10, drawn at the size where one dot of the font is one art pixel, then only whole multiples of that ──
const TC=new Map(),FS=1400/75;
export function mask(s,k=1){const key=s+k;if(TC.has(key))return TC.get(key);const c=document.createElement('canvas'),q=c.getContext('2d',{willReadFrequently:true});q.font=`${FS}px 'Jersey 10'`;const w=Math.ceil(q.measureText(s).width)+2;c.width=w;c.height=22;q.font=`${FS}px 'Jersey 10'`;q.textBaseline='alphabetic';q.fillText(s,0,16);const d=q.getImageData(0,0,w,22).data,on=[];let x0=1e9,x1=0;for(let y=0;y<22;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>127){on.push([x,y-6]);x0=Math.min(x0,x);x1=Math.max(x1,x)}const o={on:on.map(([x,y])=>[(x-x0)*k,y*k]),w:(x1-x0+1)*k,k};TC.set(key,o);return o}
export const tw=(s,k=1)=>mask(s,k).w;
/** text(s, x, top of the capitals, {k size 1/2/3, c colour, ol outline colour or 0, sh shadow, al 0 left .5 centre 1 right}) */
export function text(s,x,y,o={}){const{k=1,c=PAPER,ol=INK,sh=1,al=.5,q=g,w:ow=k>1?2:1,hi}=o,m=mask(s,k);x=Math.round(x-m.w*al);y=Math.round(y);if(ol){q.fillStyle=ol;for(const[a,b]of m.on)q.fillRect(x+a-ow,y+b-ow,k+ow*2,k+ow*2+(sh?ow:0))}q.fillStyle=c;for(const[a,b]of m.on)q.fillRect(x+a,y+b,k,k);if(hi){q.fillStyle=hi;for(const[a,b]of m.on)if(b<4*k)q.fillRect(x+a,y+b,k,k)}return m.w}
/** line with some words in another colour */
export function words(L,x,y,o={}){const k=o.k||1,sp=4*k,W_=L.split(' '),w=W_.reduce((a,s)=>a+tw(s,k)+sp,-sp);let X=Math.round(x-w/2);for(const s of W_){const h=(o.hot||[]).includes(s.replace(/[.,?!¿¡]/g,''));text(s,X,y,{...o,al:0,c:h?GOLD:o.c||PAPER});X+=tw(s,k)+sp}}
/** a headline of one or two lines that drops in, one word colour for the hot ones */
export function caption(lines,u,y=26,o={}){lines.split(' / ').forEach((l,i)=>{const v=u-i*.12;if(v<0)return;const f=Math.floor(v*30),dy=[-7,-2,2,1][f]??0;words(l,W/2,y+i*(o.lh||26)+dy,{k:2,...o})})}
/** label on a card: cream or coloured, ink edge, a darker foot like the site's buttons */
export function pill(s,x,y,o={}){const{k=1,bg=PAPER,c=INK,px=k*5,py=k*4}=o,w=tw(s,k)+px*2,h=10*k+py*2,X=Math.round(x-w/2);R(X-1,y-1,w+2,h+4,INK);R(X-2,y,w+4,h+2,INK);R(X,y,w,h+2,bg);R(X,y+h,w,2,ramp(bg)[1]);R(X,y,w,1,ramp(bg)[3]);text(s,x,y+py,{k,c,ol:0});return w}
/** the dark glass card of the new look */
export const card=(x,y,w,h,o={})=>{R(x-1,y-1,w+2,h+2,INK);R(x,y,w,h,o.c||'#131a30');R(x,y,w,1,o.e||'#3a4a6e');R(x,y,1,h,o.e||'#3a4a6e');R(x+w-1,y,1,h,'#0c1022');R(x,y+h-1,w,1,'#0c1022')};
export const bar=(k,x,y,w,c)=>{O(x,y,w,6,'#0c1022');const v=Math.round(w*clamp(k));if(v>0){R(x,y,v,6,c);R(x,y,v,1,ramp(c)[3]);R(x,y+5,v,1,ramp(c)[1])}};
/** draw a canvas so that its (ax,ay) lands on x,y */
export const put=(s,x,y,q=g)=>q.drawImage(s.c,Math.round(x)-s.ax,Math.round(y)-s.ay);
/** pixels thrown in the air */
export function confetti(u,n,x,y,cols=['#f7c545','#fbf3df','#de5d47','#4f97dd','#5fbf77'],s=1){if(u<0||u>3.4)return;for(let i=0;i<n;i++){const v=u-rnd(i+3)*.25;if(v<0)continue;const a=rnd(i+9)*6.283,p=(26+rnd(i+19)*70)*s,X=x+Math.cos(a)*p*(1-Math.exp(-v*2.4))*1.3,Y=y-(60+rnd(i+29)*110)*s*(1-Math.exp(-v*2.6))+58*v*v*(.35+.5*rnd(i+4))+4*Math.sin(v*7+i);if(Y>H)continue;const f=(Math.floor(v*9+i)&1);R(X,Y,f?2:1,f?1:2,cols[i%cols.length])}}
/** sun rays behind something big, in two flat colours */
export const rays=(x,y,r,t,c,k=.5)=>{g.fillStyle=c;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=Math.hypot(i,j)/r;if(d<1&&d>.05&&((Math.atan2(j,i)/6.283*12+t)%1+1)%1<.5&&(1-d)*k*1.6>bay(x+i&3,y+j&3))g.fillRect(x+i|0,y+j|0,1,1)}};
export const zoom2=(x,y)=>{const c=document.createElement('canvas');c.width=W/2;c.height=H/2;const X=clamp(Math.round(x-W/4),0,W/2),Y=clamp(Math.round(y-H/4),0,H/2);c.getContext('2d').drawImage(cv,-X,-Y);g.drawImage(c,0,0,W,H);return[(x-X)*2,(y-Y)*2]};
// ── the end card: mown pitch, cream box logo, the default unicorn ──
const im=new Image();im.src='/bg/pat-mowed-stripes-tall.webp';
export const ready=async()=>{await Promise.all([im.decode(),A.ready,document.fonts.load("20px 'Jersey 10'")])};
let EB;export function endcard(t,t0,l1,l2,l3){if(t<t0)return;const u=t-t0,k=Math.round(outC(seg(u,0,.27))*H);if(!EB){EB=document.createElement('canvas');EB.width=W;EB.height=H;const q=EB.getContext('2d',{willReadFrequently:true});const a=ramp('#2f9a62');field(0,0,W,H,(x,y)=>{const s=(Math.floor((x+4)/28)&1),v=rnd(x*3+y*977);return s?(v>.93?'#3fae72':v<.05?'#2a8b58':'#339f67'):(v>.94?'#339f67':v<.05?'#24794c':'#2a8b58')},q);const L='#e8f3d8';R(0,262,W,1,L,q);for(let a=0;a<720;a++){const X=108+Math.cos(a/720*6.283)*48,Y=262+Math.sin(a/720*6.283)*48;R(X,Y,1,1,L,q)}}
 g.save();g.beginPath();g.rect(0,H-k,W,k);g.clip();g.drawImage(EB,0,0);
 const w=tw('UNICORNER',2)+20,x=Math.round(108-w/2);R(x-2,72,w+7,37,INK);R(x,74,w,30,PAPER);R(x,102,w,2,'#e9dfc2');text('UNICORNER',108,78,{k:2,c:'#1d1a2b',ol:0});
 let ly=122;const wrap=s=>{if(tw(s,2)<=204)return[s];const q=s.split(' ');let b=null,m=1e9;for(let i=1;i<q.length;i++){const p=[q.slice(0,i).join(' '),q.slice(i).join(' ')],w2=Math.max(tw(p[0],2),tw(p[1],2));if(w2<m){m=w2;b=p}}return b};const l1w=wrap(l1);if(l1w.length>1)ly=114;l1w.forEach((s,i)=>{if(u>.2+i*.06)text(s,108,ly+i*23,{k:2})});ly+=l1w.length*23+(l1w.length<2?2:0);if(u>.34)text(l2,108,ly+2,{k:l1w.length<2&&tw(l2,2)<=204?2:1,c:GOLD});
 const S=3,q=outC(seg(u,.05,.62)),ux=Math.round(lerp(-120,54,q)),run=q<1&&Math.floor(t*10)%2,F=FRAMES[run?2:0],by=262-26*S-(run?3:0);R(ux+18,261,76,4,'#1f6b44');R(ux+26,265,60,2,'#1f6b44');
 for(let r=0;r<F.length;r++)for(let c=0;c<F[r].length;c++){const ch=F[r][c];if(ch!=='.')R(ux+c*S,by+r*S,S,S,kitColor(ch,c,r,null))}
 if(u>.5){const b=u%1.2<.6?0:1;pill(l3,108,300+b,{k:2,bg:GOLD})}g.restore()}
