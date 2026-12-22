/* One long strip of football, left to right, never cut: a Sunday-league ground, then a town ground, a proper stadium and a
   final. The light goes on with the score (o.level 0..1): sunset, violet, night. It starts at the Sunday-league ground: a late December afternoon, the sun going down behind the town, floodlights just on.
   One pixel grid for everything (unicorn included). Far things take the colour of the haze; detail sits at the sides, the
   middle stays calm for the board. Layers slide at their own speed when the camera moves. */
const Ground=(()=>{
const hsh=(i,s=0)=>{const x=Math.sin(i*127.1+s*311.7+11.3)*43758.5453;return x-Math.floor(x)};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16),bay=(x,y)=>BAY[(y&3)*4+(x&3)];
const SKY=['#1f2f47','#27394f','#32475a','#435a68','#5c6f76','#7d8480','#a29583','#c4a37f','#dfb07b','#f0c07f','#f8d391','#fde4ab'].map(hex);
const MIDS=['#1a1f45','#222752','#2d2f5e','#3d3a6a','#524675','#6b527c','#875f7f','#a46d7e','#c17d7b','#da917a','#eda980','#f9c592'].map(hex),NIGHT=['#060a1c','#090e26','#0d1430','#121b3b','#192547','#223052','#2c3a5e','#384669','#475375','#5a6080','#70708c','#8c8399'].map(hex);
const mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),skyAt=l=>SKY.map((c,i)=>l<.5?mixc(c,MIDS[i],l*2):mixc(MIDS[i],NIGHT[i],l*2-1));
// small signwriter's letters, 3x5
const F35={A:[2,5,7,5,5],B:[6,5,6,5,6],C:[3,4,4,4,3],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[3,4,5,5,3],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,2],K:[5,5,6,5,5],L:[4,4,4,4,7],M:[17,27,21,17,17],N:[9,13,11,9,9],O:[2,5,5,5,2],P:[6,5,6,4,4],Q:[2,5,5,6,3],R:[6,5,6,5,5],S:[3,4,2,1,6],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[17,17,21,27,17],X:[5,5,2,5,5],Y:[5,5,2,2,2],Z:[7,1,2,4,7],'&':[2,5,2,5,3],'.':[0,0,0,0,2],"'":[2,2,0,0,0],' ':[0,0,0,0,0],'1':[2,6,2,2,7],'0':[7,5,5,5,7]};
const gw=c=>c==='M'||c==='W'?5:c==='N'?4:c==='.'||c==="'"?2:3;
const txt=(g,s,x,y,c)=>{g.fillStyle=c;for(const ch of s){const m=F35[ch]||F35[' '],n=gw(ch);m.forEach((r,j)=>{for(let i=0;i<n;i++)if(r&(ch==='.'||ch==="'"?(2>>i):(1<<(n-1-i))))g.fillRect(x+i,y+j,1,1)});x+=n+1}return x};
const tw=s=>[...s].reduce((a,c)=>a+gw(c)+1,-1);
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);const g=c.getContext('2d');g.imageSmoothingEnabled=false;return[c,g]};
let W=0,H=0,foot=0,hz=0,top=0,L={},small=false,cam=0;                // foot: the unicorn's line; top: where the pitch begins; hz: vanishing line
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x|0,y|0,w|0,h|0)};
// dithered glow: single light pixels, denser towards the middle (never a soft blur)
const glow=(g,x,y,r,c,k=1)=>{g.fillStyle=c;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=Math.hypot(i,j)/r;if(d<1&&(1-d)*(1-d)*k>bay(x+i&3,y+j&3))g.fillRect(x+i,y+j,1,1)}};

function sky(lv=0){const h=top+4,[c,g]=mk(W,h),im=g.createImageData(W,h),sx=W*(small?.7:.6),sy=top-34+lv*46,SK=skyAt(lv),gl=1-lv*.75;
 for(let y=0;y<h;y++)for(let x=0;x<W;x++){const t=y/(top-24),d=Math.hypot((x-sx)*.72,(y-sy)*1.25);
  let f=Math.pow(Math.min(1,t),1.55)*8.6+gl*(3.6*Math.exp(-d*d/(2*34*34))+1.5*Math.exp(-d/95));f=Math.max(0,Math.min(SKY.length-1.01,f));
  const i=Math.floor(f),q=SK[f-i>bay(x,y)?i+1:i],p=(y*W+x)*4;im.data[p]=q[0];im.data[p+1]=q[1];im.data[p+2]=q[2];im.data[p+3]=255}
 g.putImageData(im,0,0);
 for(let i=0;i<(small?16:46)*(1+lv*2.4);i++){const x=hsh(i,1)*W,y=hsh(i,2)*h*.34;R(g,x,y,1,1,hsh(i,3)>.6?'#c9d3d2':'#7f929c')}
 for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++)if(x*x+y*y<=62)R(g,sx+x,sy+y,1,1,y>3&&(y&1)?'#fbd796':'#fff3cf');
 if(lv>.45){const mx=W*(small?.16:.13)|0,my=top*(.62-.36*(lv-.45)/.55)|0;for(let y=-9;y<=9;y++)for(let x=-9;x<=9;x++)if(x*x+y*y<=72&&(x+4)**2+(y+2)**2>50)R(g,mx+x,my+y,1,1,(x+y)&1||x>4?'#f4ecd2':'#d9d3c4');glow(g,mx+3,my,20,'#cfd3dc',.16)}
 L.sun=[sx|0,sy|0];return c}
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
function town(){const w=W+700,[c,g]=mk(w,H),b=top-6;L.smoke=[];L.win=[];let x=-4,k=0;
 const spire=(W*(small?.62:.9))|0;
 while(x<w){k++;const hw=7+hsh(k,11)*8|0,hh=7+hsh(k,12)*8|0,y=b-hh,col=['#5f5a66','#69606a','#57535f','#6e646a'][k%4],roof=['#4a4654','#524a56','#454250'][k%3];
  if(hsh(k,13)>.86){x+=5+hsh(k,14)*10|0;continue}
  R(g,x,y,hw,hh+8,col);for(let r=0;r<(hw>>1);r++)R(g,x+r,y-1-(r*.7|0),hw-r*2,1,roof);R(g,x+hw-1,y,1,hh,'#a98a7a');
  for(let r=0;r<(hw>>1);r++)R(g,x+hw-1-r,y-1-(r*.7|0),1,1,'#c79c80');
  if(hsh(k,15)>.45){const cx=x+2+(hsh(k,16)*(hw-4)|0);R(g,cx,y-6-(hw>>2),2,6,'#4a4552');if(hsh(k,17)>.5)L.smoke.push([cx,y-8-(hw>>2),k])}
  for(let wy=y+2;wy<b-2;wy+=4)for(let wx=x+1;wx<x+hw-2;wx+=3)if(hsh(wx*7+wy,18)>.62){R(g,wx,wy,1,2,'#ffd384');if(hsh(wx+wy*3,19)>.86)L.win.push([wx,wy])}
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
const WLD=3400,ZONES=()=>small?[430,760,1080]:[830,1500,2150];
function near(){const w=WLD+W,[c,g]=mk(w,H),b=top;L.fans=[];L.lamps=[];L.warm=[];L.flags=[];
 const stand=(x,n,name)=>{const wd=n*7+12,y0=b-56;L.spans.push([x-8,x+wd+8]);
  R(g,x,y0+8,wd,48,'#2a2b36');for(let r=0;r<4;r++){R(g,x+2,b-34+r*8,wd-4,1,'#575363');R(g,x+2,b-33+r*8,wd-4,7,r&1?'#343442':'#302f3d')}
  for(let r=0;r<3;r++)for(let i=0;i<n;i++)if(hsh(x+i*3+r*41,60)>.24)L.fans.push([x+7+i*7+((r&1)*3),b-32+r*8,x+i*7+r*31]);
  for(let i=0;i<=wd;i+=Math.max(26,wd>>2))R(g,x+Math.min(i,wd-2),y0+6,2,50,'#6d6a78'),R(g,x+Math.min(i,wd-2)+1,y0+6,1,50,'#c7a084');
  // corrugated roof with a painted name board
  for(let r=0;r<7;r++)R(g,x-6-(r>>1),y0+r,wd+12+(r&~1),1,r<2?'#c08468':r<5?'#8f4c40':'#6b3a38');for(let i=x-6;i<x+wd+6;i+=3)R(g,i,y0+1,1,5,'#7b413b');R(g,x-9,y0+7,wd+18,2,'#231f2b');
  const t=tw(name);R(g,x+(wd-t>>1)-5,y0+8,t+10,9,'#e9ddbd');R(g,x+(wd-t>>1)-5,y0+16,t+10,1,'#a8956e');txt(g,name,x+(wd-t>>1),y0+10,'#5b2a30');
  R(g,x+8,y0-18,1,18,'#8b8791');L.flags.push([x+9,y0-18,'#f2c230','#8a2f33'])};
 const club=(x)=>{const wd=92,y0=b-34;L.spans.push([x-8,x+wd+8]);R(g,x,y0,wd,36,'#5d3636');for(let r=0;r<36;r+=3)for(let i=(r/3&1)*3;i<wd;i+=6)R(g,x+i,y0+r,5,2,hsh(i+r*17,62)>.75?'#744441':'#683d3b');R(g,x+wd-1,y0,1,36,'#d59a78');
  for(let r=0;r<13;r++)R(g,x-5+r,y0-1-r,wd+10-r*2,1,r===12?'#a5836f':(r&1)?'#3a3744':'#423e4c');for(let i=0;i<26;i++)R(g,x+4+hsh(i,63)*(wd-8),y0-2-hsh(i,64)*8,2,1,'#565060');
  R(g,x+70,y0-22,6,12,'#5d3636');L.smoke2.push([x+72,y0-24,9]);
  const win=(X,wn)=>{R(g,X-1,y0+7,wn+2,13,'#2a2230');R(g,X,y0+8,wn,11,'#ffcf7d');R(g,X,y0+8,wn,3,'#ffe7ad');R(g,X+(wn>>1),y0+8,1,11,'#6b4a3a');R(g,X,y0+13,wn,1,'#6b4a3a');R(g,X-2,y0+20,wn+4,1,'#cdb79a');L.warm.push([X+(wn>>1),b+4,wn+7])};
  win(x+8,12);win(x+27,12);R(g,x+46,y0+9,10,26,'#2c3b4c');R(g,x+54,y0+22,1,2,'#f2c230');R(g,x+47,y0+10,8,6,'#ffd68c');
  R(g,x+63,y0+8,23,12,'#2a2230');R(g,x+64,y0+9,21,10,'#ffdc93');fan(g,x+72,y0+12,3,0);R(g,x+62,y0+20,25,2,'#d9c7a0');for(let i=0;i<25;i++)R(g,x+62+i,y0+5,1,3,(i>>2)&1?'#e9ddbd':'#a5433a');
  L.bulbs.push([x-2,y0+1,wd+4])};
 const pylon=(x,h2)=>{for(let y=b-h2;y<b+1;y++){R(g,x,y,1,1,'#4d4b59');R(g,x+5,y,1,1,'#8f7a72');const q=(b-y)%10;R(g,x+(q<5?q:10-q)|0,y,1,1,'#5d5a68')}R(g,x-7,b-h2-10,20,11,'#3a3846');for(let r=0;r<2;r++)for(let i=0;i<4;i++)R(g,x-5+i*4+i,b-h2-8+r*5,3,3,'#fffbe2');L.lamps.push([x+3,b-h2-5])};
 L.spans=[];L.smoke2=[];L.bulbs=[];L.flash=[];L.eaves=[];L.scr=[];
 if(small){stand(-34,12,'UNICORNER F.C.');club(W-64);pylon(W-86|0,72)}
 else{pylon(W*.5-134|0,112);pylon(W*.5+132|0,112);stand(Math.max(4,W*.035)|0,15,'UNICORNER F.C.');club(W-128)}
 // further on: a town ground, a stadium, a final (Z: where each begins)
 const row=(x,y,wd,d,s)=>{for(let i=0;i<wd;i+=3)if(hsh(x+i,s)>d){R(g,x+i,y,2,1,SKIN[hsh(i+x,s+1)*4|0]);R(g,x+i,y+1,2,2,hsh(i,s+2)>.55?COAT[hsh(i+x,s+3)*8|0]:hsh(i,s+4)>.5?'#e9ddbd':'#8a2f33')}};
 const terrace=(x,wd)=>{L.spans.push([x,x+wd]);for(let q=0;q<5;q++){R(g,x,b-30+q*6,wd,6,q&1?'#5a5868':'#514f60');R(g,x,b-30+q*6,wd,1,'#8b8592');row(x+3,b-32+q*6,wd-6,.32,70+q)}for(let i=0;i<=wd;i+=26)R(g,x+i,b-38,1,38,'#8f8a96');R(g,x,b-38,wd,1,'#b9b1ae')};
 const town=(x,wd,name)=>{const y0=b-68;L.spans.push([x-6,x+wd+6]);R(g,x,y0+9,wd,59,'#262a38');for(let q=0;q<6;q++){R(g,x+2,b-46+q*7,wd-4,1,'#54546a');row(x+4,b-49+q*7,wd-8,.25,80+q)}
  for(let i=0;i<=wd;i+=38){R(g,x+Math.min(i,wd-2),y0+6,2,62,'#7a7888');R(g,x+Math.min(i,wd-2)+1,y0+6,1,62,'#c7a084')}
  for(let q=0;q<9;q++)R(g,x-6-(q>>1),y0+q,wd+12+(q&~1),1,q<2?'#7fa39a':q<6?'#3f6e68':'#2c4f4e');for(let i=x-4;i<x+wd+4;i+=4)R(g,i,y0+2,1,5,'#35605b');R(g,x-10,y0+9,wd+20,2,'#1b2029');
  const t=tw(name),tx=x+(wd-t>>1);R(g,tx-7,y0-9,t+14,11,'#20303c');R(g,tx-7,y0-9,t+14,1,'#d9b45a');R(g,tx-7,y0+1,t+14,1,'#d9b45a');txt(g,name,tx,y0-6,'#f6e6c4');for(const f of[x+4,x+wd-6]){R(g,f,y0-16,1,16,'#8b8791');L.flags.push([f+1,y0-16,'#e9ddbd','#2f5a48'])}};
 const big=(x,wd,fin)=>{const y0=b-(fin?100:86);L.spans.push([x,x+wd]);R(g,x,y0+10,wd,b-y0-10,'#171b2b');
  const tier=(y,n,s)=>{for(let q=0;q<n;q++){R(g,x,y+q*5+3,wd,1,'#2b3148');row(x+1,y+q*5,wd-2,.12,s+q)}};tier(b-24,5,90);R(g,x,b-31,wd,6,'#0c1120');R(g,x,b-31,wd,1,fin?'#f2c230':'#7f8bb0');
  for(let i=x+6;i+50<x+wd;i+=64)txt(g,fin?'FINAL':'UNICORNER',i,b-29,fin?'#ffd98a':'#9fc7e8');tier(b-(fin?62:58),fin?6:5,100);
  if(fin){R(g,x,b-68,wd,4,'#0c1120');R(g,x,b-68,wd,1,'#f2c230');tier(b-86,3,110)}
  for(let q=0;q<7;q++)R(g,x,y0+q,wd,1,q<1?(fin?'#ffe29a':'#c9d2e4'):q<3?(fin?'#b98f36':'#76819f'):'#3a4260');R(g,x,y0+7,wd,3,'#10142a');for(let i=x+4;i<x+wd;i+=10)R(g,i,y0+8,5,1,'#fffbe2');
  for(let i=x;i<x+wd;i+=48){R(g,i,y0-7,1,8,'#76819f');for(let q=0;q<16;q++)R(g,i+q,y0-7+(q*.45|0),1,1,'#5b6584')}
  for(let i=x+24;i<x+wd-10;i+=96){R(g,i,y0-15,1,15,'#8b93ad');L.flags.push([i+1,y0-15,fin?'#f2c230':'#fbf6e8',fin?'#fbf6e8':'#c8473b'])}
  for(let i=0;i<wd/9;i++)L.flash.push([x+hsh(i+x,120)*wd|0,b-(fin?84:56)+hsh(i+x,121)*(fin?76:50)|0,i*37+x]);for(let i=x+40;i<x+wd;i+=80)L.eaves.push([i,y0+9,fin])};
 const screen=(x)=>{R(g,x+4,b-60,2,60,'#4a5270');R(g,x+38,b-60,2,60,'#4a5270');R(g,x,b-92,44,32,'#0a0e1c');R(g,x,b-92,44,1,'#76819f');R(g,x+2,b-90,40,28,'#16324a');L.scr.push([x+2,b-90])};
 const Z=ZONES();let k=0,x=W+(small?30:90);
 for(;x<Z[0];k++){const t=k%3;if(t===0){stand(x,small?9:14,['VISITORS','THE COW SHED'][(k/3|0)%2]);x+=small?100:150}else if(t===1){pylon(x+10,104);x+=54}else{terrace(x,small?70:104);x+=small?90:140}}
 x=Math.max(x,Z[0]);R(g,x-6,b-46,5,46,'#5d3636');k=0;for(;x<Z[1];k++){const t=k%4;if(t===0){town(x,small?130:200,['TOWN END','THE KOP','MAIN STAND'][(k/4|0)%3]);x+=small?146:222}else if(t===1){terrace(x,small?64:96);x+=small?72:108}else if(t===2){pylon(x+6,122);x+=36}else{town(x,small?100:150,'RIVERSIDE');x+=small?116:176}}
 x+=8;for(k=0;x<Z[2];k++){big(x,small?150:260,false);x+=small?150:260;screen(x+3);x+=50}
 for(k=0;x<w;k++){big(x,small?170:300,true);x+=small?170:300;screen(x+3);x+=50}
 // the rail and its hand-painted boards
 for(let x=0;x<w;x+=1){R(g,x,b-12,1,1,'#d8cfbb');if(x%14===0){R(g,x,b-12,1,13,'#b7ab98')}}
 const LED=[['UNICORNER','#0c1120','#9fc7e8'],['SCREAMER','#0c1120','#f2c230'],['NEW GAME AT MIDNIGHT','#0c1120','#fbf6e8'],['HOW RARE','#0c1120','#ff8fc8']];let i=0;for(let x=small?6:10;x<w;i++){const[s,bg,fg]=x>ZONES()[1]?LED[i%4]:BOARDS[(i*3+1)%8],q=tw(s)+8;R(g,x,b-9,q,10,bg);R(g,x,b-9,q,1,'#ffffff55');R(g,x,b-1,q,1,'#1d1a2b66');txt(g,s,x+4,b-7,fg);x+=q+6+(hsh(i,66)*14|0)}
 for(let n=0;n<(small?3:9);n++)L.rail.push([(small?W*(.34+.09*n):W*(.3+.055*n))+hsh(n,67)*6|0,b-17,n*13+5]);for(let n=0;n<46;n++)L.rail.push([W+40+hsh(n,68)*(ZONES()[1]-W)|0,b-17,n*17+90]);
 return c}
// the pitch, drawn as real ground going away from you: mowing stripes, lines, mud and puddles all in perspective
const G1=hex('#5b7f4b'),G2=hex('#4c7044'),MUD=hex('#7b6a48'),LINE=hex('#e6e6d2'),RIM=hex('#c7a45e'),PUD=[hex('#c49f7d'),hex('#8d9593'),hex('#6d828a')];let pIm=null,GX=[],clean=1e9;
function pitch(g){const h=H-top;if(!pIm||pIm.width!==W||pIm.height!==h)pIm=g.createImageData(W,h);const D=pIm.data,dF=foot-hz,cx=W/2,ux=X0();
 for(let y=0;y<h;y++){const z=dF/(y+top-hz),Z=z*100,shade=1.06-.5*Math.pow(y/h,1.35),q=y/h;
  for(let x=0;x<W;x++){const X=(x-cx)*z+cx+cam,p=(y*W+x)*4;let c=(Math.floor((X+Z*.35)/52)&1)?G1:G2,m=shade;
   const n=hsh(Math.floor(X)+Math.floor(Z*1.7)*57,70);if(n>.9)m*=1.13;else if(n<.1)m*=.87;
   if(q<.22&&(1-q/.22)*.4>bay(x,y)&&n>.25)c=RIM;                                       // the low sun catching the far grass
   // worn, muddy strip along the middle, and puddles in it holding the sky
   const mu=Math.sin(X*.021)*.5+Math.sin(X*.057+1)*.3+Math.sin(X*.13)*.2,dz=Math.abs(Z-93)/17;if(X<clean&&mu>.2&&dz<1&&(mu-.15)*1.5*(1-dz)>bay(x,y)){c=MUD}
   {const k=Math.floor((X+90)/260),e=((X-k*260-(small?150:118)-hsh(k,73)*40)/(18+hsh(k,74)*14))**2+((Z-(74+hsh(k,75)*9))/4.4)**2;if(X<clean&&e<1.35){const wob=.12*Math.sin(X*.4+Z);if(e+wob<1){c=PUD[e+wob>.74?2:((Z*1.4|0)&1)?0:1];m=1}else c=MUD}}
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
const BL=[];function resize(w,h,sm){W=w;H=h;small=sm;foot=H-(sm?70:44);top=foot-(sm?44:36);hz=foot-108;L={spans:[],smoke2:[],bulbs:[],rail:[]};
 L.lv=0;L.sky=sky(0);L.cl=clouds();L.far=far();L.town=town();L.trees=trees();L.rail=[];L.near=near();L.front=front();BL.length=0;const n=sm?26:70;for(let i=0;i<n;i++)BL.push([hsh(i,80)*1.6,hsh(i,81),hsh(i,82)])}
const flag=(g,x,y,a,b,T)=>{for(let i=0;i<13;i++){const o=Math.round(Math.sin(T*.006-i*.55)*(i/7));R(g,x+i,y+o,1,4,a);R(g,x+i,y+4+o,1,4,b)}};
const smoke=(g,x,y,s,T,c)=>{for(let i=0;i<7;i++){const t=((T*.00016+i/7+s*.13)%1),r=1+t*3.4;const X=x+t*16+Math.sin(t*7+s)*2,Y=y-t*20;g.fillStyle=c;for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++)if(j*j+k*k<r*r&&(1-t)*.75>bay(X+k&3,Y+j&3))g.fillRect(X+k|0,Y+j|0,1,1)}};
/** back(g,T,o): everything behind the unicorn. o: cam, excite 0..1 (the crowd), dim 0..1, goal {x, bulge} */
function back(g,T,o){cam=o.cam;const gs=o.goals||[],lv=o.level||0,ex=o.excite||0;GX=gs.map(q=>q.x).filter(x=>x>cam-W&&x<cam+W*2);clean=(ZONES()[0]+40)/N();
 if(Math.abs(lv-L.lv)>.03||(lv===0||lv===1)&&L.lv!==lv){L.lv=lv;L.sky=sky(lv)}
 g.drawImage(L.sky,0,0);const cw=L.cl.width,off=((T*.0013+cam*.02)%cw)|0;g.globalAlpha=1-lv*.72;g.drawImage(L.cl,-off,0);g.drawImage(L.cl,cw-off,0);g.globalAlpha=1;
 // birds going home to roost
 for(let i=0;i<9;i++){const t=(T*.000018+.2)%1.3-.15,x=t*W+((i%5)*9-(i%2)*5),y=H*.2+Math.sin(T*.0005+i)*2+Math.abs(i-4)*3.4,f=Math.sin(T*.008+i*1.7)>0;R(g,x,y,1,1,'#22303f');R(g,x-2,y+(f?-1:1),2,1,'#22303f');R(g,x+1,y+(f?-1:1),2,1,'#22303f')}
 const fx=-(cam*.05|0),tx=-(cam*.13|0),rx=-(cam*.27|0),nx=Math.round(-cam*N());
 g.drawImage(L.far,fx,0);{const[s,y]=L.stad;if(Math.sin(T*.0011)>.2)for(const a of[-.5,.42]){const k=a+Math.sin(T*.0002+a)*.16;for(let r=8;r<70;r++){const X=s+fx+Math.sin(k)*r,Y=y-26-Math.cos(k)*r;if((1-r/70)*.42>bay(X&3,Y&3))R(g,X,Y,2,1,'#ffedbd')}}}
 for(const[x,y,s]of L.smoke)smoke(g,x+tx,y,s,T,'#a99a90');g.drawImage(L.town,tx,0);
 for(const[x,y]of L.win)if(Math.sin(T*.0004+x)>.55)R(g,x+tx,y,1,2,'#5f5a66');
 {const t=(T*.00006)%1.8,x=(1.15-t)*(W+90);for(let k=0;k<4;k++){R(g,x+k*15,L.track-5,14,5,'#3b3a48');for(let i=2;i<12;i+=3)R(g,x+k*15+i,L.track-4,2,2,'#ffd890')}}   // the 16:12 going past
 g.drawImage(L.trees,rx,0);
 if(lv>.02){const v=g.createLinearGradient(0,top*.3,0,top*.85);v.addColorStop(0,'rgba(14,18,50,0)');v.addColorStop(1,'rgba(14,18,50,'+(lv*.55).toFixed(3)+')');g.fillStyle=v;g.fillRect(0,(top*.3)|0,W,top*.7+2)}   // later on, the town goes dark
 // evening mist lying along the trees
 for(let k=0;k<3;k++){const y=top-7+k*3,s=T*.004*(k+1)+cam*.3;for(let x=0;x<W;x+=1){const v=.5+.5*Math.sin((x+s)*.035+k*2);if(v*.34*(1-lv*.8)>bay(x+k&3,y&3))R(g,x,y,1,1,'#c9ab92')}}
 g.drawImage(L.near,nx,0);
 for(const[x,y,s]of L.fans){const X=x+nx;if(X<-6||X>W+6)continue;const hop=ex*(2+hsh(s,55)*3)*Math.abs(Math.sin(T*.011+s))+(Math.sin(T*.0016+s*2)>.93?1:0);fan(g,X,y,s,Math.round(hop))}
 for(const[x,y,c,d]of L.flags)flag(g,x+nx,y,c,d,T);for(const[x,y,s]of L.smoke2)smoke(g,x+nx,y,s,T,'#b7a79c');
 for(const[x,y,s]of L.flash){const X=x+nx;if(X>0&&X<W&&Math.sin(T*.0017*(1+hsh(s,122))+s)>.985-ex*.1)R(g,X-1,y,3,1,'#fff'),R(g,X,y-1,1,3,'#fff')}
 for(const[x,y,f]of L.eaves){const X=x+nx;if(X>-60&&X<W+60)for(let r=0;r<34;r++){const hw=5+r*.7;for(let i=-hw;i<hw;i++)if((1-r/34)*.42>bay(X+i&3,y+r&3))R(g,X+i,y+r,1,1,f?'#ffe29a33':'#dfe9ff2b')}}
 for(const[x,y]of L.scr){const X=x+nx;if(X>-44&&X<W){R(g,X,y+20,40,8,'#2f6a45');R(g,X+18+Math.sin(T*.002)*12,y+22,3,2,'#fff');txt(g,'LIVE',X+3,y+4,Math.floor(T/500)&1?'#ff7d5e':'#9b4a3a')}}
 for(const[x,y,n]of L.bulbs)for(let i=0;i<n;i+=5){const s=Math.round(Math.sin(i/n*Math.PI*4)**2*2),on=(Math.floor(T/420)+i/5)%4!==0;R(g,x+nx+i,y+s,2,2,on?['#ffcf5c','#ff7d5e','#8fd0a0','#8bc7e8'][(i/5)%4]:'#4a4350')}
 for(const[x,y,s]of L.rail){const X=x+nx;if(X>-6&&X<W+6){const hop=ex*(1+hsh(s,56)*3)*Math.abs(Math.sin(T*.012+s));fan(g,X,y,s,Math.round(hop))}}
 {const X=(small?W*.7:W*.683)+nx;R(g,X,top-1,6,3,'#5a3b2c');R(g,X+5,top-3,3,3,'#5a3b2c');R(g,X+8,top-2,1,1,'#17132a');R(g,X-1,top-2+(Math.sin(T*(.01+ex*.03))>0?-1:0),1,2,'#5a3b2c');R(g,X,top+2,1,2,'#3f2a22');R(g,X+5,top+2,1,2,'#3f2a22')}   // somebody's dog
 pitch(g);
 g.globalAlpha=.5;for(const[x,y,w]of L.warm){const X=x+nx;for(let j=0;j<14;j++)for(let i=-w-j;i<w+j;i++)if((1-j/14)*.55>bay(X+i&3,y+j&3))R(g,X+i,y+j,1,1,'#ffcf86')}g.globalAlpha=1;
 // floodlights: the lamps, their glow, and light falling in dithered beams
 for(const[x,y]of L.lamps){const X=x+nx;if(X<-90||X>W+90)continue;glow(g,X|0,y,26,'#fff3c4',.75);const dir=X<W/2?1:-1;for(let r=12;r<foot-y+6;r+=1){const half=r*.23,mx=X+dir*r*.55,a=.3*(1-r/(foot-y+30));for(let i=-half;i<half;i++)if(a>bay((mx+i)&3,(y+r)&3))R(g,mx+i,y+r,1,1,'#ffeebc22')}}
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
function frontLayer(g,T,o){const x=-(cam*1.5|0);if(x>-W-200)g.drawImage(L.front,x,0);
 const K='#17212a',K2='#22312f';for(let i=0;i<BL.length;i++){const[a,b,c]=BL[i],w=W*1.6,X=((a*W-cam*1.5)%w+w)%w-W*.2,edge=Math.abs(X/W-.5)*2,h=(4+b*9)*(small?.8:1)*(.45+edge*.9);for(let k=-2;k<=2;k++){const sw=Math.sin(T*.0016+i+k)*1.4;for(let j=0;j<h-Math.abs(k)*1.6;j++)R(g,X+k*1.6+sw*(j/h)+(k*j*.12),H-j,1,1,(k&1)?K2:K)}}
 for(const fx of[W*(small?.06:.1)]){const[X,Y]=at(fx,.72);if(X>-30&&X<W+30){R(g,X,Y-27,2,28,'#e6dfcf');R(g,X+1,Y-27,1,28,'#b9a58d');for(let i=0;i<11;i++){const o2=Math.round(Math.sin(T*.005-i*.5)*(i/6)),hh=9-Math.abs(i-0)*.8;R(g,X-i-1,Y-27+o2+(i*.4|0),1,Math.max(1,hh),'#d9443a');R(g,X-i-1,Y-27+o2+(i*.4|0),1,1,'#f2806a')}}}
 if(o.dim){g.fillStyle='rgba(12,14,30,'+(o.dim*.62).toFixed(3)+')';g.fillRect(0,0,W,H)}}
return{resize,back,posts,front:frontLayer,get end(){return (WLD-20)/N()-W},at,R,glow,bay,hsh,txt,tw,get W(){return W},get H(){return H},get foot(){return foot},get top(){return top},get small(){return small},get X0(){return X0()}}})();
