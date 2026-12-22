// shared: the local copy served under the live address; database writes, ads and analytics blocked
const {chromium,devices}=require('playwright');const fs=require('fs');const R='/home/user/unicorner';
const types={js:'application/javascript',css:'text/css',html:'text/html',json:'application/json',png:'image/png',webp:'image/webp',woff2:'font/woff2',svg:'image/svg+xml',jpg:'image/jpeg',mp3:'audio/mpeg',gif:'image/gif'};
async function ctx(b,phone,init){const c=await b.newContext(phone?{...devices['iPhone 13']}:{viewport:{width:1440,height:900}});
 await c.route(/https:\/\/unicornergame\.lol\//,r=>{const x=new URL(r.request().url());let f=decodeURIComponent(x.pathname);if(f.endsWith('/'))f+='index.html';const fp=R+f;if(!fs.existsSync(fp))return r.fulfill({status:404,body:''});r.fulfill({path:fp,contentType:types[f.split('.').pop()]||'application/octet-stream'})});
 await c.route(/supabase\.co/,r=>r.request().method()==='GET'?r.continue():r.abort());await c.route(/googlesyndication|googletagmanager|doubleclick/,r=>r.abort());
 await c.addInitScript(init||(()=>{try{localStorage.setItem('uc-inf-sub','1');localStorage.setItem('uc-howto-seen','1')}catch{}}));return c}
module.exports={chromium,devices,ctx};
