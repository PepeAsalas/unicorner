// usage: node scripts/promo_record_rosco.js <out-dir> <rosco day file, e.g. 2026-11-20> '<json steps>'
// steps: [["answer","Alderweireld"],["pass"],["answer","Galatasaray"],…] played in order from letter A.
// Records the real Rosco (served from this checkout, the chosen day served as today) at phone resolution and a smooth
// 30 fps: the page clock is frozen and stepped 1/30 s between screenshots. Writes f/00000.jpg…, frames.json.
const {chromium,devices}=require('playwright'),fs=require('fs'),path=require('path');
const T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',png:'image/png',jpg:'image/jpeg',woff2:'font/woff2',svg:'image/svg+xml',mp3:'audio/mpeg'};
const [,,OUT,SRC='2026-11-20',STEPS='[]']=process.argv,DAY='2026-12-27',ROOT=path.join(__dirname,'..');
const day={...JSON.parse(fs.readFileSync(ROOT+'/rosco/'+SRC+'.json','utf8')),date:DAY};const steps=JSON.parse(STEPS);
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['iPhone 13'],viewport:{width:390,height:880}});
await c.clock.install({time:new Date(DAY+'T11:00:00+01:00')});
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='unicornergame.lol')return r.fulfill({status:204,body:''});let pn=u.pathname;if(pn.endsWith('/'))pn+='index.html';
 if(pn==='/chat.js')return r.fulfill({body:'',contentType:'text/javascript'});
 if(pn==='/rosco/'+DAY+'.json')return r.fulfill({body:JSON.stringify(day),contentType:'application/json'});
 const f=path.join(ROOT,pn);if(fs.existsSync(f))r.fulfill({body:fs.readFileSync(f),contentType:T[f.split('.').pop()]});else r.fulfill({status:404})});
await c.addInitScript(()=>{try{localStorage.setItem('unicorner-sound','off')}catch{}});
const p=await c.newPage();fs.mkdirSync(OUT+'/f',{recursive:true});
await p.goto('https://unicornergame.lol/rosco.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{const st=document.createElement('style');st.textContent='#chat-btn,.chat-tab,[class*="chat"]{display:none!important}';document.head.appendChild(st)});
const cdp=await c.newCDPSession(p);const vp=p.viewportSize();const frames=[];const marks={};const taps=[];const FPS=30;let n=0;
await c.clock.pauseAt(new Date(Date.parse(DAY+'T11:00:30+01:00')));
const snap=async()=>{await p.evaluate(()=>{scrollTo(0,0);document.scrollingElement.scrollTop=0});const r=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:90,optimizeForSpeed:true,clip:{x:0,y:0,width:vp.width,height:vp.height,scale:3}});
  fs.writeFileSync(OUT+'/f/'+String(n).padStart(5,'0')+'.jpg',Buffer.from(r.data,'base64'));frames.push(n/FPS);n++};
const run=async sec=>{const k=Math.round(sec*FPS);for(let i=0;i<k;i++){await c.clock.runFor(1000/FPS);await snap()}};
const mark=m=>{marks[m]=n/FPS};
const tap=async(sel,name)=>{await p.evaluate(()=>scrollTo(0,0));const e=await p.$(sel);const bb=e&&await e.boundingBox();if(bb)taps.push({t:n/FPS,x:bb.x+bb.width/2,y:bb.y+bb.height/2,name});mark(name);await p.click(sel,{noWaitAfter:true})};
mark('start');await run(0.6);await tap('#go','tap-go');await run(1.2);mark('playing');
for(const[i,[kind,text]]of steps.entries()){await run(0.35);
  if(kind==='pass'){await tap('#pass','pass-'+i)}
  else{mark('type-'+i);for(const ch of text){await p.keyboard.type(ch);await run(0.05)}await run(0.2);await tap('#enter','enter-'+i)}
  await run(0.9)}
await run(1.0);mark('done');
fs.writeFileSync(OUT+'/frames.json',JSON.stringify({frames,marks,taps,vp,scale:3}));
console.log(frames.length,'frames',frames.at(-1).toFixed(1)+'s');await b.close()})();
