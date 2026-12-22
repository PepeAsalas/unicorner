/* Builds the mock-up: takes a picture of the real home page as it is today (every section, as HTML), swaps its first
   screen for the stadium stage and writes one folder that can be opened or published. Usage: node build.js <base.js> <questions.json> <out dir> */
const fs=require('fs'),path=require('path');const[,,base,qs,out]=process.argv;const B=require(path.resolve(base)),R='/home/user/unicorner',D=__dirname+'/';
(async()=>{const b=await B.chromium.launch();const c=await B.ctx(b,false,()=>{try{localStorage.removeItem('uc-inf-sub');localStorage.setItem('uc-kit','classic')}catch{}});
 // the league table: made-up names, so nobody's real score is in the mock-up
 const rows=(k)=>['SampleOne','SampleTwo','SampleThree','SampleFour','SampleFive','SampleSix','SampleSeven','SampleEight'].map((n,i)=>({rank:i+1,nickname:n,score:k-i*17}));
 await c.route(/supabase\.co/,r=>/lg_global_board/.test(r.request().url())?r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({day:{rows:rows(446),total:8},week:{rows:rows(1980),total:8}})}):r.request().method()==='OPTIONS'?r.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.abort());
 const p=await c.newPage();await p.goto('https://unicornergame.lol/');await p.waitForTimeout(2500);
 // the site's own skins, read out of its own code: the colour of every pixel of the unicorn, and hats as they are
 const skins=await p.evaluate(all=>{const F=FRAMES[0],o=[],ids=['xm-reindeer','stripes','zebra','xm-santa','leopard','shadow','gold','boardroom','frost','royal'];
  for(const k of KITS){if(k.id==='classic'||(!all&&!ids.includes(k.id)))continue;const g={hoof:kitColor('g',0,0,k)};for(let y=0;y<22;y++)for(let x=0;x<36;x++){const c=(F[y]||'')[x]||'.',q=x+','+y;if(x>=27&&y>=21)continue;if('PVBGgNL'.includes(c)&&c!=='.')g[q]=kitColor(c==='v'?'V':c,x,y,k);else g[q]=kitColor('W',x,y,k);if(y>12&&y<21&&c!=='L'&&'KW'.includes(c))g['L'+q]=kitColor('L',x,y,k)}
   o.push({id:k.id,n:k.en,g,leg:kitColor('W',10,22,k),eye:kitColor('E',26,7,k),w:kitColor('w',26,7,k),add:k.addon?k.addon(0):null})}
  return all?o:ids.map(i=>o.find(k=>k.id===i)).filter(Boolean)},!!process.env.ALLSKINS);
 if(process.env.ALLSKINS){fs.writeFileSync(process.env.ALLSKINS,JSON.stringify(skins));console.log('skins',skins.length);await b.close();return}
 // same colours written once, to keep the page small
 const pack=skins.map(k=>{const p=[...new Set(Object.values(k.g))];return{...k,g:0,p,i:Object.entries(k.g).map(([q,c])=>q+':'+p.indexOf(c)).join(' ')}});
 const S=await p.evaluate(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,90))}
  const css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n');const w=document.querySelector('.wrap').cloneNode(true);
  for(const s of['script','.lp-home-hero','.landing-wrap>.lx-h:first-of-type','.tk-wrap','#ad-foot','#uc-awards'])w.querySelectorAll(s).forEach(e=>e.remove());
  w.querySelectorAll('.off-view').forEach(e=>e.classList.remove('off-view'));const ad=w.querySelector('#ad-home');if(ad)ad.outerHTML='<div class="mk-ad">Ad space, as today</div>';
  const gap=document.createElement('div');gap.id='st-gap';gap.className='st-gap';w.querySelector('header').after(gap);
  return{css,html:w.outerHTML,hc:document.documentElement.className,bc:document.body.className,app:document.querySelector('#app-strip')?.outerHTML||''}});
 await b.close();
 const read=f=>fs.readFileSync(D+f,'utf8'),used=new Set();const fonts=fs.readFileSync(R+'/fonts/fonts.css','utf8').replace(/url\((['"]?)(?!data:|\/|http)/g,'url($1/fonts/');
 const fix=s=>s.replace(/(url\(\s*['"]?|src="|srcset="|poster=")(?:https:\/\/unicornergame\.lol)?\/(?!\/)([^'")\s?#]+)(\?[^'")\s]*)?/g,(m,a,f)=>{if(fs.existsSync(R+'/'+f)&&fs.statSync(R+'/'+f).isFile()){used.add(f);return a+'a/'+f}return m});
 const page=`<title>Unicorner home mock-up</title>
<meta name="claude:search" content="Mock-up of a football trivia home page that opens like a game already running: a full-screen pixel-art stadium at dusk, the first question on a board, a unicorn that plays keepie-uppies before each result, and every existing home page section below.">
<style>${fix(fonts+S.css)}</style><style>${read('stage.css')}</style>
<script>document.documentElement.className=${JSON.stringify(S.hc)};document.body.className=${JSON.stringify(S.bc)}</script>
${read('stage.html')}
${fix(S.html)}
<span class="mk-chat" aria-hidden="true">CHAT</span>
<script>${['rig.js','ground.js','play.js'].map(read).join('\n')}</script>
<script>${read('page.js').replace('/*SKINS*/[]',()=>JSON.stringify(pack).replace(/</g,'\\u003c')+".map(k=>(k.g=Object.fromEntries(k.i.split(' ').map(s=>{const[a,b]=s.split(':');return[a,k.p[b]]})),k))").replace('/*QS*/[]',()=>fs.readFileSync(qs,'utf8').replace(/</g,'\\u003c'))}</script>
`;
 fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/home.html',page);
 let kb=0;for(const f of used){const t=out+'/a/'+f;fs.mkdirSync(path.dirname(t),{recursive:true});fs.copyFileSync(R+'/'+f,t);kb+=fs.statSync(t).size/1024}
 console.log('page',(page.length/1024|0)+'KB','files',used.size,(kb|0)+'KB')})();
