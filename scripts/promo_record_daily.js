// usage: node scripts/promo_record_daily.js <out-dir> "<answer>"
// records a Daily 5 answer on the real site at full phone resolution: screenshots in a loop (~15 fps) while the
// actions run; writes f/00000.jpg… + frames.json (timestamps) + marks (when each step happened)
const {chromium,devices}=require('playwright'),fs=require('fs'),path=require('path');
const T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',png:'image/png',jpg:'image/jpeg',woff2:'font/woff2',svg:'image/svg+xml',mp3:'audio/mpeg'};
// usage: node scripts/promo_record_daily.js <out-dir> "<answer>" <question id> [skin]
const [,,OUT,ANSWER,QID='b002',KIT='']=process.argv,DAY='2026-12-27',ROOT=path.join(__dirname,'..');
// today's game made of the chosen bank question first (plus four others), so no current answers are spoiled
let src=null,q0=null;for(const f of fs.readdirSync(ROOT+'/daily').filter(f=>/^2.*\.json$/.test(f)).sort()){const d=JSON.parse(fs.readFileSync(ROOT+'/daily/'+f,'utf8'));const q=d.questions.find(x=>x.id===QID);if(q){src=d;q0=q;break}}
const day={...src,date:DAY,questions:[q0,...src.questions.filter(x=>x!==q0)]};
(async()=>{const b=await chromium.launch();
const c=await b.newContext({...devices['iPhone 13']});
await c.clock.install({time:new Date(DAY+'T11:00:00+01:00')});
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='unicornergame.lol')return r.fulfill({status:204,body:''});let pn=u.pathname;if(pn.endsWith('/'))pn+='index.html';
 if(pn==='/daily/'+DAY+'.json')return r.fulfill({body:JSON.stringify(day),contentType:'application/json'});
 const f=path.join('/home/user/unicorner',pn);if(fs.existsSync(f))r.fulfill({body:fs.readFileSync(f),contentType:T[f.split('.').pop()]});else r.fulfill({status:404})});
await c.addInitScript(KIT=>{try{localStorage.setItem('uc-howto-seen','1');localStorage.setItem('uc-volume','{"music":0,"sfx":1}');if(KIT)localStorage.setItem('uc-kit',KIT)}catch{}},KIT);
const p=await c.newPage();fs.mkdirSync(OUT+'/f',{recursive:true});
await p.goto('https://unicornergame.lol/');await p.waitForTimeout(2200);
await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());const st=document.createElement('style');st.textContent='#chat-btn,.chat-tab,[class*="app-strip"],.app-strip,#appStrip,.card .q-sub{display:none!important}';document.head.appendChild(st)});
// the game only lets a fresh browser wear unlocked skins: put the chosen one on directly for the recording
if(KIT)await p.evaluate(k=>{try{UC_KIT=KITS.find(x=>x.id===k)||UC_KIT;buildSprites()}catch(e){}},KIT);
const cdp=await c.newCDPSession(p);const vp=p.viewportSize();let rec=true;const frames=[];const marks={};const mark=n=>{marks[n]=Date.now()/1000};
const loop=(async()=>{while(rec){const r=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:90,optimizeForSpeed:true,clip:{x:0,y:0,width:vp.width,height:vp.height,scale:3}});
  fs.writeFileSync(OUT+'/f/'+String(frames.length).padStart(5,'0')+'.jpg',Buffer.from(r.data,'base64'));frames.push(Date.now()/1000)}})();
mark('start');await p.waitForTimeout(500);
// where things are, for the hoof cursor (CSS px)
const box=async sel=>{const e=await p.$(sel);const bb=e&&await e.boundingBox();return bb};
mark('home');const play=await box('text=/PLAY TODAY/i');await p.waitForTimeout(600);mark('tap-play');await p.click('text=/PLAY TODAY/i');await p.waitForTimeout(1300);
mark('question');const inp=await box('#in');await p.waitForTimeout(500);mark('tap-input');await p.click('#in');await p.waitForTimeout(250);mark('typing');await p.type('#in',ANSWER,{delay:80});await p.waitForTimeout(450);
const sub=await box('text=SUBMIT');mark('tap-submit');await p.click('text=SUBMIT');await p.waitForTimeout(4200);mark('done');
rec=false;await loop;fs.writeFileSync(OUT+'/frames.json',JSON.stringify({frames,marks,boxes:{play,inp,sub},vp,scale:3}));console.log(frames.length,'frames',(frames.at(-1)-frames[0]).toFixed(1)+'s');await b.close()})();
