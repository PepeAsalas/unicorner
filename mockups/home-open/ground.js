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
const txt=(g,s,x,y,c,k=1)=>{g.fillStyle=c;for(const ch of s){const m=F35[ch]||F35[' '],n=gw(ch);m.forEach((r,j)=>{for(let i=0;i<n;i++)if(r&(ch==='.'||ch==="'"?(2>>i):(1<<(n-1-i))))g.fillRect(x+i*k,y+j*k,k,k)});x+=(n+1)*k}return x};
const tw=s=>[...s].reduce((a,c)=>a+gw(c)+1,-1);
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
const LED=['UNICORNER','ROSCO','NEW GAME AT MIDNIGHT','STABLE HAND','HOW RARE','MILLIONS','SCREAMER','IN OR OUT'];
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
