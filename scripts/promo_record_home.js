// usage: node scripts/promo_record_home.js <out-dir> [day=2026-12-13] [door=2] [goals=3]
// Records the real home page on <day> (doors before it already opened) at a smooth 30 fps for the advent promo:
//   the calendar in view → tap door <door> (the penalty shootout) → score <goals> goals (wins its background)
//   → close → a scroll down the whole home page (today's game, Horacio's games, the calendar, Duels, Archive).
// The page clock is frozen and stepped 1/30 s between screenshots. The keeper's random choices are pinned so every
// shot goes in (he always dives bottom right; we aim top left with the power bar in the gold).
// Writes f/00000.jpg…, frames.json {frames, marks, taps, rects, vp, scale}.
const {chromium,devices}=require('playwright'),fs=require('fs'),path=require('path');
const T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',png:'image/png',jpg:'image/jpeg',woff2:'font/woff2',svg:'image/svg+xml',mp3:'audio/mpeg'};
const [,,OUT,DAY='2026-12-13',DOOR='2',GOALS='3']=process.argv,ROOT=path.join(__dirname,'..'),FPS=30;
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['iPhone 13'],viewport:{width:390,height:844}});
await c.clock.install({time:new Date(DAY+'T12:00:00+01:00')});
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='unicornergame.lol')return r.fulfill({status:204,body:''});let pn=u.pathname;if(pn.endsWith('/'))pn+='index.html';
 if(pn==='/chat.js')return r.fulfill({body:'',contentType:'text/javascript'});
 const f=path.join(ROOT,pn);if(fs.existsSync(f))r.fulfill({body:fs.readFileSync(f),contentType:T[f.split('.').pop()]});else r.fulfill({status:404})});
await c.addInitScript(([day])=>{try{if(localStorage.getItem('rec-init'))return;localStorage.setItem('rec-init','1');
 // a player who has opened every door so far, sound off, no app strip, a skin on (promos never show the default unicorn)
 for(let d=1;d<+day.slice(8);d++)localStorage.setItem('unicorner-played-2026-12-'+String(d).padStart(2,'0'),JSON.stringify({score:260+d*7,picks:[]}));
 localStorage.setItem('unicorner-sound','off');localStorage.setItem('uc-snow','on');localStorage.setItem('uc-app-strip','x');localStorage.setItem('uc-kit','xm-santa');
 localStorage.setItem('uc-kit-done',JSON.stringify(['xm-reindeer','xm-santa']))}catch{}},[DAY]);
const p=await c.newPage();fs.mkdirSync(OUT+'/f',{recursive:true});
await p.goto('https://unicornergame.lol/');await p.waitForTimeout(3500);
await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());const st=document.createElement('style');
 st.textContent='#ucc-host,[class*="app-strip"],.app-strip,#appStrip,.otd-fact{display:none!important}';document.head.appendChild(st)});
const cdp=await c.newCDPSession(p);const vp=p.viewportSize();const frames=[],marks={},taps=[],rects={};let n=0;
await c.clock.pauseAt(new Date(Date.parse(DAY+'T12:00:30+01:00')));
const snap=async()=>{const sy=await p.evaluate(()=>scrollY);const r=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:90,optimizeForSpeed:true,clip:{x:0,y:sy,width:vp.width,height:vp.height,scale:3}});   // clip is in page coordinates
 fs.writeFileSync(OUT+'/f/'+String(n).padStart(5,'0')+'.jpg',Buffer.from(r.data,'base64'));frames.push(n/FPS);n++};
const step=async()=>{await c.clock.runFor(1000/FPS);await snap()};
const run=async sec=>{for(let i=0,k=Math.round(sec*FPS);i<k;i++)await step()};
const mark=m=>{marks[m]=n/FPS};
const rect=async(name,sel)=>{rects[name]=await p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}},sel)};
const scrollTo=y=>p.evaluate(y=>window.scrollTo(0,y),y);
const tapAt=async(x,y,name)=>{taps.push({t:n/FPS,x,y,name});mark(name);await p.mouse.click(x,y)};
const tapSel=async(sel,name,fx=.5,fy=.5)=>{const bb=await (await p.$(sel)).boundingBox();await tapAt(bb.x+bb.width*fx,bb.y+bb.height*fy,name)};
// the calendar in the middle of the screen
const calY=await p.evaluate(()=>{const e=document.getElementById('xm-cal');return e.getBoundingClientRect().top+scrollY-120});
await scrollTo(calY);await run(0.2);
mark('start');await rect('cal','#xm-cal');await rect('box','#xm-cal .xm-box');await rect('door',`#xm-cal [data-adv="${DOOR}"]`);
await run(1.6);
// the keeper always reads it wrong
await p.evaluate(()=>{window.__rnd=Math.random;Math.random=()=>0.99});
await tapSel(`#xm-cal [data-adv="${DOOR}"]`,'tap-door');await run(1.2);mark('game');
await rect('dlg','#adv-dlg');await rect('goal','#adv-dlg .pk-goal');await rect('pk','#adv-dlg .pk');
for(let g=0;g<+GOALS;g++){
 await run(0.5);await tapSel('#adv-dlg .pk-z[data-z="0"]','aim-'+g);
 // wait for the power needle to reach the gold (66-74 %), then tap the pitch to shoot
 for(let k=0;k<120;k++){await step();const pw=await p.evaluate(()=>{const m=/translateX\(([\d.]+)%\)/.exec(document.querySelector('#adv-dlg .pm-n').style.transform||'');return m?+m[1]:0});if(pw>=68&&pw<=72)break}
 const pk=await (await p.$('#adv-dlg .pk')).boundingBox();await tapAt(pk.x+pk.width*0.5,pk.y+pk.height*0.9,'shot-'+g);
 await run(0.55);mark('goal-'+g);await run(0.9)}
mark('prize');await run(1.4);
await p.evaluate(()=>{Math.random=window.__rnd;document.getElementById('adv-dlg')?.close()});mark('closed');await run(0.3);
// the tour: up to the top, then one glide down the page to the Archive card
const tops=await p.evaluate(()=>{const y=s=>{const e=document.querySelector(s);return e?e.getBoundingClientRect().top+scrollY:null};return{today:y('.lx-today'),games:y('.hg')||y('.hz3'),cal:y('#xm-cal'),modes:y('section.modes'),end:document.documentElement.scrollHeight-innerHeight}});
rects.tops=tops;const y0=await p.evaluate(()=>scrollY),ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
for(let i=1,N=Math.round(1.2*FPS);i<=N;i++){await scrollTo(Math.round(y0*(1-ease(i/N))));await step()}
mark('top');await run(0.5);
// down the page, stopping with Duels and Archive in view (the leaderboard below needs the live server)
const target=Math.min(tops.end,(tops.modes||tops.end)-200),dur=4.2,N=Math.round(dur*FPS);
for(let i=1;i<=N;i++){await scrollTo(Math.round(target*ease(i/N)));await step()}
mark('modes');await run(1.0);mark('done');
fs.writeFileSync(OUT+'/frames.json',JSON.stringify({frames,marks,taps,rects,vp,scale:3}));
console.log(frames.length,'frames',frames.at(-1).toFixed(1)+'s',JSON.stringify(marks));await b.close()})();
