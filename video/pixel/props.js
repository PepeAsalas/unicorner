// Small things that turn up in more than one film
import{R,O,g,W,H,ramp,mix,field,tone,bay,rnd,INK,PAPER,GOLD,A}from'./px.js';
const BG=['..77777..','.7755777.','775555777','777557755','577777755','557777777','.7755777.','.7755577.','..77777..'],BH=['..77777..','.7777557.','777775555','755777557','555577777','755777777','.777755..','.7777557.','..77777..'];
export const ball=(x,y,f=0)=>{const B=(f&1)?BH:BG;x=Math.round(x)-4;y=Math.round(y)-8;for(let j=0;j<9;j++)for(let i=0;i<9;i++)if(B[j][i]!=='.'){for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if((B[j+b]||'')[i+a]===undefined||B[j+b][i+a]==='.')R(x+i+a,y+j+b,1,1,INK)}for(let j=0;j<9;j++)for(let i=0;i<9;i++){const c=B[j][i];if(c!=='.')R(x+i,y+j,1,1,c==='5'?'#2a2438':i+j>12?'#c3c0d4':PAPER)}};
export const cone=(x,y,s=1)=>{const o=['#7a2a10','#c2521a','#f57f22','#fdb52f','#ffe06a'],w=ramp('#f2efe6'),h=Math.round(46*s);const w0=k=>(2.4+k*10.5)*s;for(let j=0;j<h;j++){const k=j/h,hw=w0(k),r=(k>.3&&k<.47)||(k>.66&&k<.82)?w:o;R(x-hw-1,y-7*s-h+j,hw*2+2,1,INK);for(let i=-Math.round(hw);i<hw;i++){const u=i/hw;R(x+i,y-7*s-h+j,1,1,r[u<-.45&&u>-.75?3:u>.45?1:2])}}R(x-3*s,y-7*s-h-1,6*s,1,INK);O(x-17*s,y-7*s,34*s,6*s,o[2]);R(x-17*s,y-7*s,34*s,1,o[3]);R(x-17*s,y-3*s,34*s,2*s,o[1])};
/** a real ground of the site, cut to height h; n = which one. Returns where the feet go */
const GC={};export const ground=(n,h,o={})=>{let c=GC[h];if(!c){c=GC[h]=document.createElement('canvas');c.width=W;c.height=h}const q=c.getContext('2d',{willReadFrequently:true}),f=A.ground(q,W,h,n,o);g.drawImage(c,0,0);return f};
export const shadow=(x,y,w)=>{for(let j=-2;j<=2;j++){const u=Math.round(w*Math.sqrt(1-j*j/7));for(let i=-u;i<=u;i++)if(.62>bay(x+i&3,y+j&3))R(x+i,y+j,1,1,'#0c1a1c')}};
/** wood, with a little grain */
export const wood=(x,y,w,h,r=['#301a18','#48281e','#653a26','#875433','#a97448'],v=.55,vert)=>field(x,y,w,h,(a,b)=>{const p=vert?a:b,q=vert?b:a;return tone(r,v+.16*Math.sin(p*1.3+Math.sin(q*.07+p)*1.2)+.05*Math.sin(q*.31),a,b,.5)});
/** a phone in someone's hands, seen from the front: the light on their face is drawn by the scene */
export const phoneBack=(x,y,w=13,h=22)=>{O(x-(w>>1),y,w,h,'#2a2d42');R(x-(w>>1),y,w,1,'#5b6a90');R(x-(w>>1),y,1,h,'#454e72');O(x-(w>>1)+2,y+2,4,4,'#11131f');R(x-(w>>1)+3,y+3,1,1,'#8fa6e8')};
