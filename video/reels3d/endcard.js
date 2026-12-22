// The site's own look: mowed pitch, cream box logo, the default white unicorn (sprites come from duel/sprites.js)
import {g2 as g,W,H,clamp,seg,lerp,outC,back} from './kit.js';
const im=new Image();im.src='/bg/pat-mowed-stripes-tall.webp';await im.decode();await document.fonts.load("80px 'Jersey 10'");
const INK='#1d1a2b',J=(s,x,y,z,c,st,max)=>{g.font=`${z}px 'Jersey 10'`;g.textAlign='center';g.textBaseline='middle';while(max&&g.measureText(s).width>max){z-=2;g.font=`${z}px 'Jersey 10'`}g.lineJoin='round';if(st){g.lineWidth=st;g.strokeStyle=INK;g.strokeText(s,x,y+6);g.strokeText(s,x,y)}g.fillStyle=c;g.fillText(s,x,y)};
const slab=(x,y,w,h,f)=>{g.fillStyle=INK;g.fillRect(x+9,y+9,w,h);g.fillStyle=f;g.fillRect(x,y,w,h);g.lineWidth=7;g.strokeStyle=INK;g.strokeRect(x,y,w,h)};
export function endcard(t,t0,l1,l2,l3){if(t<t0)return;const u0=t-t0,sw=outC(seg(u0,0,.28));g.save();g.beginPath();g.rect(0,H*(1-sw),W,H*sw);g.clip();const ih=im.naturalHeight*W/im.naturalWidth;for(let y=0;y<H;y+=ih)g.drawImage(im,0,y,W,ih);
 g.strokeStyle='rgba(239,231,200,.85)';g.lineWidth=7;g.beginPath();g.moveTo(0,1250);g.lineTo(W,1250);g.stroke();g.beginPath();g.arc(W/2,1250,230,0,7);g.stroke();
 g.font="150px 'Jersey 10'";const w=g.measureText('UNICORNER').width+56;slab(540-w/2,330,w,160,'#fbf6e8');J('UNICORNER',540,416,150,INK);J(l1,540,630,104,'#fbf6e8',18,900);J(l2,540,750,104,'#f2c230',18,900);
 const S=17,u=outC(seg(u0,.05,.6)),ux=Math.round(lerp(-700,W/2-18*S+30,u)),run=u<1&&Math.floor(t*10)%2;g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(ux+18*S-20,1256,250,50,0,0,7);g.fill();
 const F=FRAMES[u<1?(run?2:0):0],y=1250-27*S-(run?S:0);g.imageSmoothingEnabled=false;for(let r=0;r<F.length;r++)for(let c=0;c<F[r].length;c++){const ch=F[r][c];if(ch==='.')continue;g.fillStyle=kitColor(ch,c,r,null);g.fillRect(ux+c*S,y+r*S,S,S)}
 g.font="84px 'Jersey 10'";const q=g.measureText(l3).width+56;slab(540-q/2,1420,q,104,'#f2c230');J(l3,540,1475,84,INK);g.restore()}
