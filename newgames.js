/* The new look on the game pages (Rosco, Millions, Stable Hand, In or Out, Duels): only the scenery and the dressing.
   The games themselves, their buttons, texts, ads and Horacio stay the pages' own. Loaded by the small script in each page's
   head when "uc-look" is "new"; drawings come from newart.js, styles from newgames.css (everything there hangs on html.nlg). */
(()=>{'use strict';
const D=document,H=D.documentElement,A=window.UCArt,page=(location.pathname.match(/(rosco|millon|stablehand|inout|duel)/)||[])[1];
if(!A||!page||!H.classList.contains('nlg'))return;H.classList.add('g-'+page);
const{ROOM,SC,ground,into,ready,skinOf}=A,ES=/^\/es\//.test(location.pathname),PT=/^\/pt\//.test(location.pathname),L=(e,s,p)=>PT?p:ES?s:e;
const cv=(w,h,f)=>{const c=D.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;f(g,w,h);return c},url=(w,h,f)=>cv(w,h,f).toDataURL();
// ── the living set behind Rosco, Millions and Stable Hand (fx/set.js): same lights, moods and coins, on the new rooms.
//    The rooms are drawn once, 480x270 and 270x480; one drawn pixel is 4 of the set's
const SETS={
 rosco:()=>{const F=(W,HH)=>{const fl=HH*.84|0,n=Math.round(W/70),cx=W/2,cy=HH*.42;return[{id:'ring',type:'glow',x:cx*4,y:cy*4,r:W>300?420:330,col:'#4f97dd',i:.24,flick:.05,seed:1},...Array.from({length:n},(_,i)=>{const x=(i+.5)*W/n;return{id:'beam',type:'cone',x:x*4,y:44,ang:Math.PI/2+(cx-x)/fl*.5,len:fl*3.7,half:.07,col:'#bfe4ff',i:.12,sweep:.07,period:7000+i*700,seed:i*1.7}}),{type:'flashes',rect:[40,(fl-60)*4,(W-10)*4,(fl-14)*4],col:'#dcf3ff',n:2,every:2600}]};
  return{room:(g,W,HH)=>ROOM.rosco(g,W,HH,{cy:HH*.42|0}),shade:'linear-gradient(rgba(10,14,24,.12),rgba(10,14,24,.42))',F}},
 millon:()=>{const F=(W,HH)=>{const fl=(HH*.76|0)*4,N=Math.round(W/34),pts=[];for(let i=0;i<N;i++)pts.push([(i+.5)*W/N*4,fl]);return[{type:'bulbs',pts,col:'#fff2b8',r:40,i:.6,mode:'twinkle'},{type:'glow',x:W*2,y:fl*.5,r:380,col:'#ff9a6c',i:.2,flick:.06,seed:3},...[0,1,2,3].map(k=>({id:'p'+k,type:'cone',x:W*4*(.2+.2*k),y:36,ang:Math.PI/2,len:fl-40,half:.085,col:'#ffe48a',i:.13,sweep:.03,period:6000+k*500,seed:k}))]};
  return{room:(g,W,HH)=>ROOM.money(g,W,HH,W>300?{open:150}:{open:104}),shade:'linear-gradient(rgba(10,14,24,.18),rgba(10,14,24,.5))',F}},
 stablehand:()=>{const F=(W,HH)=>{const ty=(HH*(W>300?.4:.3)|0)*4;return[...[-1,0,1].map(i=>({id:'lamp',type:'glow',x:(W/2+i*W*.3)*4,y:78,r:190,col:'#ffe0a0',i:.35,flick:.04,sway:4,period:6000+i*400,seed:i+2})),{id:'rim',type:'glow',x:W*2,y:ty+160,r:520,col:'#ffd89a',i:.14,flick:.04,seed:7}]};
  return{room:(g,W,HH)=>ROOM.cards(g,W,HH,{ty:HH*(W>300?.4:.3)|0}),shade:'linear-gradient(rgba(10,14,24,.1),rgba(10,14,24,.3))',F}}};
if(SETS[page]){let real;const S=SETS[page]();
 Object.defineProperty(window,'UCSet',{configurable:true,get:()=>real,set(v){const m=v.mount;v.mount=c=>m({...c,color:'#0a0e18',shade:S.shade,wide:{src:url(480,270,S.room),w:1920,h:1080,art:4},tall:{src:url(270,480,S.room),w:1080,h:1920,art:4},feats:{wide:S.F(480,270),tall:S.F(270,480)}});real=v}});
 // someone who turned the living set off still gets the new room
 addEventListener('load',()=>setTimeout(()=>{if(real)return;const p=innerHeight>innerWidth;D.body.style.setProperty('background',`#0a0e18 url(${url(p?270:480,p?480:270,S.room)}) center/cover fixed`,'important')},400))}
// ── Duels: the lobby and the battle on a packed ground at night, one half red, one half blue
if(page==='duel'){const night=()=>D.body.classList.contains('night'),split=(g,W,HH)=>{const m=night()?1:.55;for(let y=0;y<HH;y++)for(let x=0;x<W;x++){const e=W/2+Math.round((HH/2-y)*.16),l=x<e,d=Math.abs(x-e)/W*2,k=Math.min(3,Math.floor(d*3+A.bay(x,y)*.6));A.R(g,x,y,1,1,l?`rgba(196,30,44,${(.08+k*.09)*m})`:`rgba(28,70,200,${(.1+k*.1)*m})`)}};
 const lob=(W,HH)=>url(W,HH,g=>{ground(g,W,HH,night()?4:5,{excite:.7});split(g,W,HH)});
 // dark mode: the European night; light mode: the final in the sun. Drawn once each, swapped with the button in the lobby
 const bgs={};let was=null;const setBg=()=>{const n=night();if(n===was)return;was=n;const b=bgs[n]=bgs[n]||[lob(480,270),lob(220,440)];H.style.setProperty('--dbg-w',`url(${b[0]})`);H.style.setProperty('--dbg-t',`url(${b[1]})`);D.body.style.removeProperty('--dbg-w');D.body.style.removeProperty('--dbg-t')};setBg();new MutationObserver(setBg).observe(D.body,{attributes:true,attributeFilter:['class']});
 let pic=null;window.UCArena=(g,t,label,W,HH,px)=>{if(!pic){const w=W/3|0,h=HH/3|0,k=h-42,b=cv(w,k,(c,x,y)=>{ground(c,x,y,5,{excite:.9});c.fillStyle='rgba(8,12,24,.3)';c.fillRect(0,0,x,y-74)});
   pic=cv(w,h,c=>{c.drawImage(b,0,0);for(let y=k-42;y<h;y++)c.drawImage(b,0,k-42+((y-k+42)>>1),w,1,0,y,w,1);split(c,w,h)})};g.imageSmoothingEnabled=false;g.drawImage(pic,0,0,W,HH);
  // the big screen over the stand
  g.fillStyle='#0a0e18';g.fillRect(147,96,246,78);g.fillStyle='#121927';g.fillRect(153,102,234,66);g.fillStyle='#3a4a5e';g.fillRect(153,102,234,3);g.fillRect(153,165,234,3);px(label,W/2,label.length>9?148:152,label.length>9?36:46,'#f7c545',{out:false});
  // camera flashes in the crowd
  for(let i=0;i<4;i++){const n=Math.floor(t*3+i*1.7),x=((n*97+i*53)%180)*3,y=200+((n*41+i*29)%26)*3;g.fillStyle='#dcf3ff';g.fillRect(x,y,3,9);g.fillRect(x-3,y+3,9,3)}return true}}
// ── light and dark: the same choice as the home page (uc-theme). Duels has its own button for it already
const mode=()=>{if(page==='duel')return;const x=D.querySelector('#exit,#x-out,#home2');if(!x)return;const b=D.createElement('button');b.type='button';b.id='ng-mode';b.className=(x.className.replace('x-out','').trim()||'xo')+' ng-mode';
 const set=()=>{const n=H.classList.contains('nl-night');b.innerHTML=`<svg viewBox="0 0 13 13" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${n?'M5 4h3v1h1v3h-1v1h-3v-1h-1v-3h1zM6 0h1v2h-1zM6 11h1v2h-1zM0 6h2v1h-2zM11 6h2v1h-2zM2 2h1v1h-1zM10 2h1v1h-1zM2 10h1v1h-1zM10 10h1v1h-1z':'M5 1h3v1h-1v1h-1v4h1v1h4v-1h1v2h-1v1h-1v1h-1v1h-4v-1h-2v-1h-1v-2h-1v-4h1v-2h1v-1h2z'}"/></svg>`;b.title=n?L('Light mode','Modo claro','Modo claro'):L('Dark mode','Modo oscuro','Modo escuro');b.setAttribute('aria-label',b.title)};
 b.onclick=()=>{const n=H.classList.toggle('nl-night');try{localStorage.setItem('uc-theme',n?'dark':'light')}catch{}set()};set();x.before(b)};
// ── the same pictures as the home page on the "what next" cards
const SCN={rosco:'rosco',millon:'money',stablehand:'cards',inout:'door'},seen=new WeakSet(),half=Math.round(1.5*(devicePixelRatio||1))/(devicePixelRatio||1);
const pic=(e,id,big)=>{const p=D.createElement('span');p.className='ng-pic'+(big?' big':'');p.setAttribute('aria-hidden','true');e.prepend(p);let w=0;const go=()=>{if(!p.clientWidth||p.clientWidth===w)return;w=p.clientWidth;const h=p.clientHeight,r=devicePixelRatio||1,px=h<176?Math.max(1,Math.round(Math.max(h/62,Math.min(h/50,w/54))*r)/r):[3,2,half].find(q=>h/q>=78&&w/q>=80)||1;into(p,px,(g,W,HH)=>HH<70?A.mini(g,W,HH,SCN[id]):SC[SCN[id]](g,W,HH))};new ResizeObserver(go).observe(p);ready.then(()=>{w=0;go()})};
const kit=()=>{try{const k=localStorage.getItem('uc-kit')||'';return typeof KITS!=='undefined'?KITS.find(x=>x.id===k):null}catch{return null}};
const dress=()=>{D.querySelectorAll('.uc-more .up-c,.uc-more a.r').forEach(e=>{if(seen.has(e)||!SCN[e.dataset.more])return;seen.add(e);pic(e,e.dataset.more,e.classList.contains('up-c'))})};
let q=0;const later=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;dress()})};
const go=()=>{mode();dress();new MutationObserver(later).observe(D.body,{childList:true,subtree:true})};D.body?go():addEventListener('DOMContentLoaded',go);
})();
