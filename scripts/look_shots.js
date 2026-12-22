/* Takes the pictures for the "which look do you prefer?" vote and the offer on the landing, from the real game.
   Usage: node scripts/look_shots.js en|es|pt   (writes look/*.png; then scripts turn them into webp) */
const{chromium,devices}=require('playwright'),fs=require('fs'),R=require('path').resolve(__dirname,'..'),lang=process.argv[2]||'en';
const T={js:'application/javascript',css:'text/css',html:'text/html',json:'application/json',png:'image/png',webp:'image/webp',woff2:'font/woff2'};
(async()=>{const b=await chromium.launch();await Promise.all(['old','new'].flatMap(look=>['w','p'].map(async s=>{
 const c=await b.newContext(s==='p'?{...devices['iPhone 13'],viewport:{width:390,height:560},deviceScaleFactor:1.2}:{viewport:{width:1200,height:750},deviceScaleFactor:.7});
 await c.route(/unicornergame\.lol\//,r=>{let f=decodeURIComponent(new URL(r.request().url()).pathname);if(f.endsWith('/'))f+='index.html';fs.existsSync(R+f)?r.fulfill({path:R+f,contentType:T[f.split('.').pop()]||'application/octet-stream'}):r.fulfill({status:404,body:''})});
 await c.route(/supabase\.co/,r=>r.request().method()==='GET'?r.continue():r.abort());await c.route(/googlesyndication|googletagmanager/,r=>r.abort());
 await c.addInitScript(k=>{for(const[a,v]of Object.entries({'uc-inf-sub':'1','uc-howto-seen':'1','uc-kit':'classic','uc-look':k}))localStorage.setItem(a,v)},look);
 const p=await c.newPage();await p.goto('https://unicornergame.lol/'+(lang==='en'?'':lang+'/'));await p.waitForTimeout(3500);
 if(look==='new'&&s==='w'&&lang==='en'){await p.addStyleTag({content:'.wrap,.chat-tab,[class*=snow],[id*=snow],.ucc-tab{visibility:hidden!important}'});await p.screenshot({path:R+'/look/offer.png',clip:{x:300,y:290,width:825,height:450}});await p.reload();await p.waitForTimeout(3000)}
 await p.addStyleTag({content:'[class*=snow],[id*=snow],.ucc-tab,.app-strip{display:none!important}'});await p.click('#go');await p.waitForTimeout(900);
 await p.evaluate(()=>{results=[60,30,60].map((v,i)=>({q:Q[i],ans:Q[i].answers.find(a=>a.pts===v)||Q[i].answers[0],pts:v}));score=170;qi=3;UCScene.place(170);ask()});await p.waitForTimeout(900);
 await p.waitForFunction(()=>qi===3&&/170/.test(document.querySelector('.nl-top')?.textContent||'170')&&!document.querySelector('.q-progress')?.textContent.includes('1/5'));await p.waitForTimeout(500);
 await p.evaluate(()=>{const a=Q[3].answers.find(a=>a.pts===100);document.getElementById('in').value=a.name;document.getElementById('f').requestSubmit()});await p.waitForSelector('.card.rv');await p.waitForTimeout(600);await p.evaluate(()=>UCScene.skip());await p.waitForTimeout(2600);
 await p.screenshot({path:`${R}/look/${look}-${lang}-${s}.png`})})));await b.close()})()
