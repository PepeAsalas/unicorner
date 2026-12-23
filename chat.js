// Global chat, docked on the right of every page (a "CHAT" tab on the edge opens it; on phones it's a full-screen sheet).
// Reading is open to everyone, posting needs a nickname. Rules (rate limit, reports, blocks, moderators) live in the database:
// supabase/socials_chat.sql. Today's Daily 5 answers are shown as SPOILER so nobody gets the game spoiled.
(()=>{
if(window.__ucChat)return;window.__ucChat=1;
const SB_URL="https://yujhjepukzdahsppntua.supabase.co",SB_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1amhqZXB1a3pkYWhzcHBudHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2NDMzNDcsImV4cCI6MjEwNTIxOTM0N30.YIOdtL7tJnNLPFPy19QuXe6w3Dcnz6Xedw0tFGdV_CE";
const ES=location.pathname.startsWith('/es/'),PT=location.pathname.startsWith('/pt/'),L=(en,es,pt)=>PT?(pt??en):ES?es:en,HOME=PT?'/pt/':ES?'/es/':'/';
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{return null}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let ROOT=null;const $=id=>ROOT?ROOT.getElementById(id):null;
function sess(){try{const s=JSON.parse(ls('uc-player-session'));return s&&s.access_token?s:null}catch{return null}}
async function token(){let s=sess();if(!s)return null;
 if((s.exp||0)<Date.now()+60000){try{const r=await fetch(SB_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.refresh_token})});const j=await r.json();if(!r.ok||!j.access_token)return null;
  s={...s,access_token:j.access_token,refresh_token:j.refresh_token||s.refresh_token,exp:Date.now()+Math.max(60,(+j.expires_in||3600))*1000};ls('uc-player-session',JSON.stringify(s))}catch{return null}}
 return s.access_token}
async function call(fn,args){const t=await token();const r=await fetch(SB_URL+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+(t||SB_KEY),'Content-Type':'application/json'},body:JSON.stringify(args||{})});
 const j=await r.json().catch(()=>null);if(!r.ok)throw new Error((j&&(j.message||j.hint))||L('Something went wrong. Try again.','Algo ha fallado. Inténtalo de nuevo.',"Algo deu errado. Tente de novo."));return j}
const track=(name,data)=>{try{fetch(SB_URL+'/rest/v1/events',{method:'POST',keepalive:true,headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({name,session:'c'+Math.random().toString(36).slice(2,8),visitor:ls('uc-visitor'),seconds:0,game_day:DAY,event_version:2,data:{page:location.pathname,...(data||{})}})}).catch(()=>{})}catch{}};
const DAY=new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Amsterdam'});

// ── spoilers: every answer (and alias) to today's Daily 5, plus close misspellings, becomes SPOILER ──
const norm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ø/g,'o').replace(/ß/g,'ss').toLowerCase();
let SPOIL=null;
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 3;const d=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)]);for(let j=1;j<=b.length;j++)d[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[a.length][b.length]}
const STOP=new Set(['fc','cf','sc','ac','as','the','de','del','la','le','van','von','der','den','da','do','dos','di','el','al','city','united','real','club','sporting','athletic','atletico','inter','olympique','town','rovers','sport']);
async function loadSpoilers(){try{const r=await fetch('/daily/'+DAY+'.json',{cache:'no-cache'});if(!r.ok)throw 0;const d=await r.json();const phrases=new Set(),words=new Set();
 for(const q of d.questions||[])for(const a of q.answers||[])for(const n of [a.name,...(a.aliases||[])]){const t=norm(n).replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();if(t.length<2)continue;
  if(t.includes(' '))phrases.add(t);else if(t.length>=3&&!STOP.has(t))words.add(t);
  // a player's surname on its own gives the answer away too
  if(q.answer_type!=='club'&&q.answer_type!=='country'){const w=t.split(' ').filter(x=>!STOP.has(x));const last=w[w.length-1];if(last&&last.length>=4)words.add(last)}}
 SPOIL={phrases:[...phrases].sort((a,b)=>b.length-a.length),words}}catch{SPOIL={phrases:[],words:new Set()}}}
function spoil(text){if(!SPOIL)return esc(text);
 // work on the normalised text, map hits back onto the original characters
 const src=String(text);let n='';for(const ch of src){const c=norm(ch)[0]||' ';const k=/[a-z0-9]/.test(c)?c:' ';n+=k.padEnd(ch.length,' ')}const hit=new Uint8Array(src.length);
 for(const p of SPOIL.phrases){let i=0;while((i=n.indexOf(p,i))>-1){const a=i,b=i+p.length;if((a===0||!/[a-z0-9]/.test(n[a-1]))&&(b>=n.length||!/[a-z0-9]/.test(n[b])))hit.fill(1,a,b);i=b}}
 const re=/[a-z0-9]+/g;let m;while((m=re.exec(n))){const w=m[0];if(w.length<3)continue;let bad=SPOIL.words.has(w);
  if(!bad&&w.length>=5){const tol=w.length>=9?2:1;for(const t of SPOIL.words){if(t.length>=5&&Math.abs(t.length-w.length)<=tol&&lev(w,t)<=tol){bad=true;break}}}
  if(bad)hit.fill(1,m.index,m.index+w.length)}
 let out='',i=0;while(i<src.length){if(hit[i]){let j=i;while(j<src.length&&(hit[j]||(src[j]===' '&&hit[j+1])))j++;out+=`<mark class="ucc-sp" title="${L("Today's Daily 5 answer",'Respuesta del Daily 5 de hoy',"Resposta do Diário 5 de hoje")}">SPOILER</mark>`;i=j}else{let j=i;while(j<src.length&&!hit[j])j++;out+=esc(src.slice(i,j));i=j}}
 return out}

// ── the unicorn next to each name: whichever sprite helper this page has ──
let spriteReady=null;
function ensureSprites(){if(typeof spriteDraw==='function'||typeof sprite==='function')return Promise.resolve();if(spriteReady)return spriteReady;
 spriteReady=new Promise(res=>{const s=document.createElement('script');s.src='/duel/sprites.js';s.onload=res;s.onerror=res;document.head.appendChild(s)});return spriteReady}
function uni(kit){try{const K=typeof KITS!=='undefined'?KITS:[];const k=K.find(x=>x.id===kit)||null;const kk=k&&k.id!=='classic'?k:null;
 if(typeof spriteDraw==='function')return spriteDraw('happy',0,false,kk).replace(/"/g,"'");if(typeof sprite==='function')return sprite('happy',0,false,kk||K.find(x=>x.id==='classic')).replace(/"/g,"'")}catch{}return'none'}

const CSS=`
.ucc-tab{position:fixed;z-index:8000;right:0;top:50%;transform:translateY(-50%);all:unset;position:fixed;z-index:8000;right:0;top:50%;transform:translateY(-50%);cursor:pointer;background:#f2c230;color:#1d1a2b;border:3px solid #1d1a2b;border-right:0;box-shadow:-4px 4px 0 rgba(0,0,0,.35);padding:14px 8px;writing-mode:vertical-rl;font:400 22px/1 "Jersey 10",Impact,sans-serif;letter-spacing:.12em;display:flex;align-items:center;gap:8px}
.ucc-tab{transition:translate .18s ease-out}.ucc-tab.off:not(:focus-visible){translate:120% 0;pointer-events:none}.ucc-tab:hover{background:#ffd64d}.ucc-tab:focus-visible{outline:3px solid #4fd7ff}
.ucc-tab i{writing-mode:horizontal-tb;font-style:normal;background:#c8473b;color:#fff;border:2px solid #1d1a2b;font:400 15px/1 "Jersey 10",sans-serif;padding:3px 5px 1px;letter-spacing:0}
.ucc{position:fixed;z-index:8001;top:0;right:0;bottom:0;width:min(380px,100vw);display:flex;flex-direction:column;background:#fbf6e8;color:#1d1a2b;border-left:4px solid #1d1a2b;box-shadow:-8px 0 0 rgba(0,0,0,.25);transform:translateX(105%);transition:transform 240ms cubic-bezier(.32,.72,0,1);font:400 20px/1.25 VT323,ui-monospace,monospace;padding-bottom:env(safe-area-inset-bottom,0px)}
.ucc[data-open="1"]{transform:none}
.ucc-h{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#1d1a2b;color:#fbf6e8;padding:calc(10px + env(safe-area-inset-top,0px)) 12px 10px 14px}
.ucc-h b{font:400 26px/1 "Jersey 10",Impact,sans-serif;color:#f2c230;letter-spacing:.04em}.ucc-h small{display:block;font:400 16px VT323,monospace;color:#bdb4dc;margin-top:2px}
.ucc-x{all:unset;box-sizing:border-box;flex:none;cursor:pointer;width:38px;height:38px;display:grid;place-items:center;line-height:0;border:3px solid #fbf6e8;font:400 20px/1 "Jersey 10",sans-serif;color:#fbf6e8}.ucc-x:hover{background:#fbf6e8;color:#1d1a2b}
.ucc-btns{display:flex;gap:8px;flex:none}.ucc-r.spin svg{animation:uccSpin .6s steps(8) infinite}@keyframes uccSpin{to{transform:rotate(360deg)}}.ucc-x svg{display:block}.ucc-x:focus-visible{outline:3px solid #4fd7ff}
.ucc-rules{margin:0;padding:8px 12px;font-size:16px;color:#6b6480;border-bottom:3px solid #1d1a2b;background:#f3e6bf}
.ucc-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 8px;scrollbar-width:thin;scrollbar-color:#c9a24a transparent}
.ucc-list::-webkit-scrollbar{width:6px}.ucc-list::-webkit-scrollbar-thumb{background:#c9a24a}
.ucc-empty{margin:40px 10px;text-align:center;color:#6b6480}
.ucc-m{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:1px 8px;align-items:start;padding:7px 4px 8px;border-bottom:2px dashed #e3d9bd}
.ucc-m.mine{background:#fff3c4}
.ucc-av{width:30px;height:26px;background:center/contain no-repeat;image-rendering:pixelated;margin-top:2px}
.ucc-hd{display:flex;gap:7px;align-items:baseline;min-width:0}
.ucc-n{all:unset;cursor:pointer;font:400 20px/1 "Jersey 10",Impact,sans-serif;color:#1d1a2b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ucc-n:hover{text-decoration:underline}.ucc-n:focus-visible{outline:2px solid #4fd7ff}
.ucc-mod{font:400 12px/1 "Jersey 10",sans-serif;background:#c8473b;color:#fff;padding:2px 4px 1px}
.ucc-t{font-size:15px;color:#6b6480;flex:none}
.ucc-b{grid-column:2;font-size:21px;line-height:1.2;overflow-wrap:anywhere;white-space:pre-wrap}
.ucc-sp{background:#1d1a2b;color:#f2c230;font:400 15px/1 "Jersey 10",sans-serif;letter-spacing:.08em;padding:2px 5px 0;vertical-align:1px}
.ucc-more{all:unset;cursor:pointer;grid-row:1/span 2;grid-column:3;width:28px;height:28px;display:grid;place-items:center;font:400 20px/1 "Jersey 10",sans-serif;color:#6b6480}.ucc-more:hover{background:#e3d9bd;color:#1d1a2b}
.ucc-menu{grid-column:2/-1;display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.ucc-menu button{all:unset;cursor:pointer;font:400 16px/1 "Jersey 10",sans-serif;padding:7px 9px 5px;border:2px solid #1d1a2b;background:#fbf6e8;box-shadow:0 2px 0 #1d1a2b}
.ucc-menu button.danger{background:#c8473b;color:#fff}
.ucc-f{display:flex;gap:8px;padding:10px;border-top:3px solid #1d1a2b}
.ucc-f input{flex:1;min-width:0;font:400 21px VT323,monospace;padding:9px 10px 7px;border:3px solid #1d1a2b;background:#fff;color:#1d1a2b;border-radius:0}
.ucc-f button{all:unset;cursor:pointer;font:400 22px/1 "Jersey 10",sans-serif;padding:10px 16px 8px;border:3px solid #1d1a2b;background:#f2c230;box-shadow:0 3px 0 #1d1a2b}
.ucc-f button:disabled{opacity:.6}
.ucc-info{margin:0;padding:10px 12px;border-top:3px solid #1d1a2b;font-size:18px;color:#6b6480}.ucc-info a{color:#1d1a2b;font-weight:700}.ucc-info.bad{color:#c8473b}
.ucc-err{margin:0 10px 8px;color:#c8473b;font-size:17px}
.ucc-as{margin:0;padding:8px 12px 0;font-size:17px;color:#6b6480}.ucc-as b{color:#1d1a2b}
.ucc-cn{all:unset;cursor:pointer;color:#1d1a2b;text-decoration:underline;font:inherit}.ucc-cn:focus-visible{outline:2px solid #4fd7ff}
.ucc-toast{position:absolute;left:12px;right:12px;bottom:80px;background:#1d1a2b;color:#fbf6e8;padding:8px 10px;font-size:18px;text-align:center}
@media (max-width:700px){.ucc{width:100vw;border-left:0}.ucc-tab{top:auto;bottom:calc(var(--ucc-b,84px) + env(safe-area-inset-bottom,0px));transform:none;writing-mode:horizontal-tb;padding:10px 12px 8px;border-right:0;font-size:20px}}
@media (max-width:700px){:host([data-top]) .ucc-tab{display:none}}
@media (prefers-reduced-motion:reduce){.ucc{transition:none}}
.ucc.kb .ucc-rules,.ucc.kb .ucc-h small{display:none}.ucc.kb .ucc-h{padding-top:8px;padding-bottom:8px}
.ucc.nt{background:#121927;color:#fdf3dc;border-color:#0a0e18}.ucc.nt .ucc-h{background:#0a0e18}.ucc.nt .ucc-rules{background:#1b2536;color:#b9c4cf;border-color:#0a0e18}.ucc.nt :is(.ucc-empty,.ucc-t,.ucc-more,.ucc-info,.ucc-as){color:#b9c4cf}.ucc.nt :is(.ucc-n,.ucc-info a,.ucc-as b,.ucc-cn){color:#fdf3dc}
.ucc.nt .ucc-m{border-color:#27354a}.ucc.nt .ucc-m.mine{background:#27354a}.ucc.nt .ucc-av{filter:drop-shadow(1px 0 #fdf3dc) drop-shadow(-1px 0 #fdf3dc)}.ucc.nt .ucc-menu button:not(.danger){background:#27354a;color:#fdf3dc;border-color:#0a0e18}.ucc.nt :is(.ucc-f,.ucc-info){border-color:#0a0e18}.ucc.nt .ucc-f button{color:#1d1a2b;border-color:#0a0e18}.ucc.nt .ucc-f input{border-color:#0a0e18}.ucc.nt :is(.ucc-info.bad,.ucc-err){color:#ff9d8c}`;

const C={rows:[],last:0,me:null,open:null,loaded:false,busy:false,isOpen:false,unread:0,seen:+(ls('uc-chat-seen')||0)};
const tm=at=>new Date(at).toLocaleTimeString(PT?'pt-BR':ES?'es-ES':'en-GB',{hour:'2-digit',minute:'2-digit'});
function row(m){const open=C.open===m.id,me=C.me;
 const menu=open?`<div class="ucc-menu">${m.mine?`<button type="button" data-c="del" data-id="${m.id}">${L('Delete','Borrar',"Apagar")}</button>`:`<button type="button" data-c="report" data-id="${m.id}">${L('Report','Denunciar',"Denunciar")}</button><button type="button" data-c="block" data-nick="${esc(m.nick)}">${L('Block','Bloquear',"Bloquear")} ${esc(m.nick)}</button>`}${me?.mod&&!m.mine?`<button type="button" class="danger" data-c="del" data-id="${m.id}">${L('Delete','Borrar',"Apagar")}</button><button type="button" class="danger" data-c="mute" data-nick="${esc(m.nick)}" data-h="24">${L('Mute 24h','Silenciar 24h',"Silenciar 24h")}</button><button type="button" class="danger" data-c="mute" data-nick="${esc(m.nick)}" data-h="9999">${L('Mute for good','Silenciar siempre',"Silenciar para sempre")}</button>`:''}${me?.owner&&!m.mine?`<button type="button" data-c="mod" data-nick="${esc(m.nick)}" data-on="${m.mod?0:1}">${m.mod?L('Remove mod','Quitar mod',"Remover mod"):L('Make mod','Hacer mod',"Tornar mod")}</button>`:''}</div>`:'';
 return`<div class="ucc-m${m.mine?' mine':''}"><i class="ucc-av" style="background-image:${uni(m.kit)}"></i><div class="ucc-hd"><button type="button" class="ucc-n" data-nick="${esc(m.nick)}" data-kit="${esc(m.kit)}">${esc(m.nick)}</button>${m.mod?'<span class="ucc-mod">MOD</span>':''}<span class="ucc-t">${tm(m.at)}</span></div>${sess()?`<button type="button" class="ucc-more" data-c="menu" data-id="${m.id}" aria-label="${L('Options','Opciones',"Opções")}" aria-expanded="${open}">⋯</button>`:''}<div class="ucc-b">${spoil(m.body)}</div>${menu}</div>`}
function draw(keep){const el=$('ucc-list');if(!el)return;const near=el.scrollHeight-el.scrollTop-el.clientHeight<80;
 el.innerHTML=C.rows.length?C.rows.map(row).join(''):`<p class="ucc-empty">${C.loaded?L('No messages yet. Say hello!','Aún no hay mensajes. ¡Saluda!',"Nenhuma mensagem ainda. Diga oi!"):L('Loading the chat…','Cargando el chat…',"Carregando o chat…")}</p>`;
 if(!keep||near)el.scrollTop=el.scrollHeight}
function compose(){const box=$('ucc-c');if(!box)return;const me=C.me;
 if(!sess()){box.innerHTML=`<p class="ucc-info"><a href="${HOME}#signin" data-uc-signin>${L('Sign in','Inicia sesión',"Entre")}</a> ${L('to chat with everyone. It\'s free.','para chatear con todos. Es gratis.',"para conversar com todo mundo. É grátis.")}</p>`;return}
 if(!me?.nick){box.innerHTML=`<p class="ucc-info">${L('Pick a nickname on the','Elige un apodo en la',"Escolha um apelido na")} <a href="${HOME}">${L('home page','página principal',"página inicial")}</a> ${L('to start chatting.','para chatear.',"para começar a conversar.")}</p>`;return}
 if(me.muted_until){box.innerHTML=`<p class="ucc-info bad">${L('A moderator muted you until','Un moderador te ha silenciado hasta',"Um moderador te silenciou até")} ${new Date(me.muted_until).toLocaleString(PT?'pt-BR':ES?'es-ES':'en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}.</p>`;return}
 if($('ucc-in'))return;
 box.innerHTML=`<p class="ucc-as">${L('Chatting as','Chateas como',"Conversando como")} <b>${esc(me.nick)}</b> · <button type="button" class="ucc-cn" data-c="nick">${L('Change','Cambiar',"Trocar")}</button></p><p class="ucc-err" id="ucc-err" hidden></p><form class="ucc-f" id="ucc-f"><input id="ucc-in" maxlength="280" autocomplete="off" enterkeyhint="send" placeholder="${L('Message as','Escribe como',"Mensagem como")} ${esc(me.nick)}" aria-label="${L('Message','Mensaje',"Mensagem")}"><button type="submit" id="ucc-send">${L('Send','Enviar',"Enviar")}</button></form>`;
 $('ucc-f').onsubmit=async e=>{e.preventDefault();const v=$('ucc-in').value.trim();if(!v)return;$('ucc-send').disabled=true;$('ucc-err').hidden=true;
  try{const m=await call('chat_send',{p_body:v});$('ucc-in').value='';if(m&&!C.rows.some(r=>r.id===m.id)){C.rows.push(m);C.last=Math.max(C.last,m.id);draw()}track('chat_send',{len:v.length})}
  catch(err){$('ucc-err').textContent=err.message;$('ucc-err').hidden=false}finally{$('ucc-send').disabled=false;$('ucc-in').focus()}}}
let toastT;function toast(t){const p=$('ucc');if(!p)return;let e=p.querySelector('.ucc-toast');if(!e){e=document.createElement('div');e.className='ucc-toast';e.setAttribute('role','status');p.appendChild(e)}e.textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>e.remove(),2400)}
function badge(){const t=$('ucc-tab');if(!t)return;let i=t.querySelector('i');const n=C.isOpen?0:C.unread;if(TOP){TOP.lastElementChild.hidden=!n;TOP.lastElementChild.textContent=n>9?'9+':n;TOP.setAttribute('aria-label',L('Chat','Chat','Chat')+(n?` (${n})`:''))}if(!n){i?.remove();return}if(!i){i=document.createElement('i');t.appendChild(i)}i.textContent=n>9?'9+':n}
async function load(){C.who=signedKey();try{const j=await call('chat_recent',{});C.rows=j?.rows||[];C.me=j?.me||null;C.last=C.rows.reduce((a,m)=>Math.max(a,m.id),0);C.loaded=true;
 C.unread=C.rows.filter(m=>m.id>C.seen&&!m.mine).length;draw();compose();badge()}catch{C.loaded=true;draw()}}
async function poll(){if(C.busy||!C.loaded||document.hidden)return;C.busy=true;
 try{const j=await call('chat_since',{p_after:C.last});const gone=new Set(j?.gone||[]),add=(j?.rows||[]).filter(m=>!C.rows.some(r=>r.id===m.id));const n0=C.rows.length;
  C.rows=C.rows.filter(r=>!gone.has(r.id)).concat(add).slice(-200);C.last=C.rows.reduce((a,m)=>Math.max(a,m.id),C.last);
  if(!C.isOpen)C.unread+=add.filter(m=>!m.mine).length;else markSeen();badge();if(add.length||C.rows.length!==n0)draw(true)}catch{}finally{C.busy=false}}
function markSeen(){C.seen=C.last;ls('uc-chat-seen',String(C.seen));C.unread=0}
// signing in happens without a page reload (in the app too): whenever the chat opens or the session changes, it asks
// again who you are, so it never keeps saying "Sign in" after you have
const signedKey=()=>{const x=sess();return x?String(x.refresh_token||x.access_token||'1').slice(-12):''};
function recheck(){const k=signedKey();if(k!==C.who){C.who=k;load()}}
addEventListener('storage',e=>{if(e.key==='uc-player-session')recheck()});
setInterval(()=>{if(!document.hidden)recheck()},4000);
window.ucChatRefresh=()=>{C.who=null;recheck()};
// phones: a floating tab covered scores and answers, so the chat is a button in the page's top bar (next to the light/dark button;
// on Duels next to "How duels work"). A page without that bar keeps the tab, and so do big screens.
let TOP=null;   // (its styles beat the page's own button styles, which use !important)
function topBtn(){if(TOP&&TOP.isConnected)return;const at=document.getElementById('nl-mode')||document.getElementById('ng-mode'),how=document.getElementById('how-open'),x=at||how;if(!x||!x.offsetParent&&!x.getClientRects().length)return;
 const b=document.createElement('button');b.type='button';b.id='ucc-top';b.className=x.className;b.title='Chat';b.innerHTML=(at?'<svg viewBox="0 0 11 10" width="22" height="20" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 0h9v1H1zM0 1h1v6H0zM10 1h1v6h-1zM1 7h2v1H1zM5 7h5v1H5zM2 8h1v2H2zM3 9h1v1H3zM4 8h1v1H4zM3 3h1v2H3zM5 3h1v2H5zM7 3h1v2H7z"/></svg>':'<span>Chat</span>')+'<i hidden></i>';
 if(!document.getElementById('ucc-topcss')){const s=document.createElement('style');s.id='ucc-topcss';s.textContent=`#ucc-top{display:none!important}@media (max-width:700px){#ucc-top:not([hidden]){position:relative!important;overflow:visible!important}#ucc-top:not([hidden]):has(svg){display:grid!important;place-items:center;background-image:none!important;padding:0!important;color:#1d1a2b!important}#ucc-top:not([hidden]).sound-toggle{width:40px!important;min-width:40px!important;flex:none!important}#ucc-top:not([hidden]):has(span){display:inline-block!important;margin-left:8px}#ucc-top>i{position:absolute;right:-6px;top:-8px;z-index:3;font:400 14px/1 "Jersey 10",sans-serif;background:#c8473b;color:#fff;border:2px solid #1d1a2b;padding:1px 4px 0;letter-spacing:0;text-decoration:none}#ucc-top>i[hidden]{display:none}html.g-rosco .top-r:has(#ucc-top:not([hidden])) .tag{display:none}}`;document.head.appendChild(s)}
 b.onclick=()=>setOpen(true,'top');at?at.before(b):how.after(b);TOP=b;document.getElementById('ucc-host').dataset.top='1';badge()}
const back=()=>{const t=TOP&&TOP.offsetWidth?TOP:$('ucc-tab');t.focus()};
function setOpen(on,how){if(on)recheck();C.isOpen=on;if(matchMedia('(max-width:700px)').matches)document.documentElement.style.overflow=on?'hidden':'';const p=$('ucc');p.dataset.open=on?'1':'0';p.inert=!on;ls('uc-chat-open',on?'1':null);$('ucc-tab').hidden=on;$('ucc-tab').setAttribute('aria-expanded',String(on));
 if(on){markSeen();draw();if(how)track('chat_open',{how})}badge()}
function playerOpen(nick,kit){if(typeof window.ucPlayerCard==='function'){if(matchMedia('(max-width:700px)').matches)setOpen(false);window.ucPlayerCard(nick,kit);return}location.href=HOME+'squad.html#player='+encodeURIComponent(nick)}
function build(){const host=document.createElement('div');host.id='ucc-host';document.body.appendChild(host);ROOT=host.attachShadow({mode:'open'});const st=document.createElement('style');st.textContent=CSS;ROOT.appendChild(st);
 // a page whose bottom is full of game (In or Out) can lift the phone tab: <body data-chat-top="24%">
 {const ct=document.body.dataset.chatTop;if(/^\d{1,2}%$/.test(ct||'')){const s2=document.createElement('style');s2.textContent=`@media (max-width:700px){.ucc-tab{top:${ct};bottom:auto}}`;ROOT.appendChild(s2)}}
 const tab=document.createElement('button');tab.type='button';tab.id='ucc-tab';tab.className='ucc-tab';tab.textContent=L('CHAT','CHAT',"CHAT");tab.setAttribute('aria-controls','ucc');tab.setAttribute('aria-expanded','false');
 const p=document.createElement('aside');p.id='ucc';p.className='ucc';p.setAttribute('aria-label',L('Global chat','Chat global',"Chat geral"));p.dataset.open='0';p.inert=true;const nt=()=>{const h=document.documentElement.classList;p.classList.toggle('nt',h.contains('nl-night'));/* never on top of an ad (ads.js) */$('ucc-tab')?.classList.toggle('off',h.contains('uc-ad-near'))};nt();new MutationObserver(nt).observe(document.documentElement,{attributes:true,attributeFilter:['class']});/* the new look's dark mode */
 p.innerHTML=`<div class="ucc-h"><div><b>${L('GLOBAL CHAT','CHAT GLOBAL',"CHAT GERAL")}</b><small>${L("Keep it football. Today's Daily 5 answers show as SPOILER.",'De fútbol. Las respuestas del Daily 5 de hoy salen como SPOILER.',"Só futebol. As respostas do Diário 5 de hoje aparecem como SPOILER.")}</small></div><span class="ucc-btns"><button type="button" class="ucc-x ucc-r" id="ucc-r" aria-label="${L('Refresh chat','Actualizar chat',"Atualizar chat")}" title="${L('Refresh','Actualizar',"Atualizar")}"><svg viewBox="0 0 9 8" width="18" height="16" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M3 0h1v1H3zM4 0h1v1H4zM5 0h1v1H5zM6 0h1v1H6zM8 0h1v1H8zM2 1h1v1H2zM7 1h1v1H7zM8 1h1v1H8zM1 2h1v1H1zM6 2h1v1H6zM7 2h1v1H7zM8 2h1v1H8zM1 3h1v1H1zM0 4h1v1H0zM0 5h1v1H0zM8 5h1v1H8zM1 6h1v1H1zM7 6h1v1H7zM2 7h1v1H2zM3 7h1v1H3zM4 7h1v1H4zM5 7h1v1H5zM6 7h1v1H6z"/></svg></button><button type="button" class="ucc-x" id="ucc-x" aria-label="${L('Close chat','Cerrar chat',"Fechar chat")}"><svg viewBox="0 0 9 8" width="18" height="16" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h1v1H0zM0 7h1v1H0zM1 0h1v1H1zM1 1h1v1H1zM1 6h1v1H1zM1 7h1v1H1zM2 1h1v1H2zM2 2h1v1H2zM2 5h1v1H2zM2 6h1v1H2zM3 2h1v1H3zM3 3h1v1H3zM3 4h1v1H3zM3 5h1v1H3zM4 3h1v1H4zM4 4h1v1H4zM5 2h1v1H5zM5 3h1v1H5zM5 4h1v1H5zM5 5h1v1H5zM6 1h1v1H6zM6 2h1v1H6zM6 5h1v1H6zM6 6h1v1H6zM7 0h1v1H7zM7 1h1v1H7zM7 6h1v1H7zM7 7h1v1H7zM8 0h1v1H8zM8 7h1v1H8z"/></svg></button></span></div>
  <p class="ucc-rules">${L("Say what you want. Anything nasty: tap ⋯ and report it. Three reports and it's gone.",'Di lo que quieras. Si algo es ofensivo: toca ⋯ y denúncialo. Con tres denuncias desaparece.',"Fale o que quiser. Algo ofensivo: toque em ⋯ e denuncie. Três denúncias e some.")}</p>
  <div class="ucc-list" id="ucc-list" aria-live="polite"></div><div id="ucc-c"></div>`;
 ROOT.append(tab,p);
 tab.onclick=()=>setOpen(true,'tab');$('ucc-r').onclick=async()=>{const b=$('ucc-r');if(b.classList.contains('spin'))return;b.classList.add('spin');const t0=Date.now();await load();markSeen();badge();setTimeout(()=>b.classList.remove('spin'),Math.max(0,600-(Date.now()-t0)));try{track('chat_refresh',{})}catch{}};$('ucc-x').onclick=()=>{setOpen(false);back()};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&C.isOpen){setOpen(false);back()}});
 ROOT.addEventListener('click',e=>{if(e.target.closest('[data-uc-signin]'))ls('uc-return',location.pathname+location.search);if(e.target.closest('[data-c=nick]'))window.ucChangeNick()});
 $('ucc-list').addEventListener('click',async e=>{const n=e.target.closest('.ucc-n');if(n){playerOpen(n.dataset.nick,n.dataset.kit);return}
  const b=e.target.closest('[data-c]');if(!b)return;const k=b.dataset.c,id=+b.dataset.id;
  if(k==='menu'){C.open=C.open===id?null:id;draw(true);return}
  try{if(k==='report'){const r=await call('chat_report',{p_id:id});toast(r==='hidden'?L('Removed. Thanks for reporting.','Eliminado. Gracias por avisar.',"Removido. Obrigado por denunciar."):L('Reported. Thanks.','Denunciado. Gracias.',"Denunciado. Obrigado."));if(r==='hidden')C.rows=C.rows.filter(m=>m.id!==id);track('chat_report',{})}
   else if(k==='del'){await call('chat_delete',{p_id:id});C.rows=C.rows.filter(m=>m.id!==id);toast(L('Deleted','Borrado',"Apagado"))}
   else if(k==='block'){await call('chat_block',{p_nick:b.dataset.nick,p_on:true});C.rows=C.rows.filter(m=>m.nick!==b.dataset.nick);toast(L("You won't see them in the chat any more.",'Ya no lo verás en el chat.',"Você não vai mais ver essa pessoa no chat."));track('chat_block',{})}
   else if(k==='mute'){await call('chat_mute',{p_nick:b.dataset.nick,p_hours:+b.dataset.h});C.rows=C.rows.filter(m=>m.nick!==b.dataset.nick);toast(b.dataset.nick+L(' is muted',' está silenciado'," está silenciado"))}
   else if(k==='mod'){const on=b.dataset.on==='1',nk=b.dataset.nick;await call('chat_set_mod',{p_nick:nk,p_on:on});C.rows.forEach(m=>{if(m.nick===nk)m.mod=on});toast(nk+(on?L(' is now a mod',' ahora es mod'," agora é mod"):L(' is no longer a mod',' ya no es mod'," não é mais mod")));track('chat_set_mod',{on})}
   C.open=null;draw(true)}catch(err){toast(err.message)}});
// phones: the keyboard covers the page instead of shrinking it, so size the chat to the space that's actually visible
 // (above the keyboard) and keep the newest messages and the text box in view
 const vv=window.visualViewport;
 if(vv){const fit=()=>{if(!matchMedia('(max-width:700px)').matches){p.style.top=p.style.height='';return}
   p.style.top=vv.offsetTop+'px';p.style.height=vv.height+'px';p.style.bottom='auto';p.classList.toggle('kb',vv.height<window.innerHeight*.8||vv.height<520);
   if(C.isOpen&&ROOT.activeElement?.id==='ucc-in'){const l=$('ucc-list');if(l)l.scrollTop=l.scrollHeight}};
  vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);fit()}
 // while the chat is open on a phone, the page underneath doesn't scroll
 ROOT.addEventListener('focusin',e=>{if(e.target.id==='ucc-in')setTimeout(()=>{const l=$('ucc-list');if(l)l.scrollTop=l.scrollHeight},300)});
 window.ucChatOpen=()=>setOpen(true,'link');
 // out of the way during a round (Daily 5, Rosco, Millions, Duels, Stable Hand): the tab hides and an open chat closes, then it comes back
 const inRound=()=>document.body.classList.contains('playing')||!!document.querySelector('#s-play:not([hidden]),#panel #a,#panel #hit,.lb-mates.open');let wasRound=false;
 setInterval(()=>{topBtn();const r=inRound();if(TOP)TOP.hidden=r;if(r===wasRound)return;wasRound=r;document.getElementById('ucc-host').style.display=r?'none':'';if(r&&C.isOpen)setOpen(false)},500);
 // wide screens remember an open chat between pages; phones always start closed
 if(ls('uc-chat-open')==='1'&&matchMedia('(min-width:1200px)').matches)setOpen(true);
}

// ── change your nickname (once every 7 days, checked by the database: supabase/nick_change.sql) ──
const NCSS=`.ucn-bg{position:fixed;inset:0;z-index:9500;background:rgba(10,8,20,.6);display:grid;place-items:center;padding:16px}
.ucn{box-sizing:border-box;width:min(380px,100%);background:#fbf6e8;color:#1d1a2b;border:4px solid #1d1a2b;box-shadow:6px 6px 0 rgba(0,0,0,.45);padding:16px 16px 14px;font:400 19px/1.25 VT323,ui-monospace,monospace}
.ucn h3{margin:0 0 4px;font:400 28px/1 "Jersey 10",Impact,sans-serif}.ucn p{margin:0 0 10px;color:#5b5070}
.ucn input{box-sizing:border-box;width:100%;font:400 22px VT323,monospace;padding:9px 10px 7px;border:3px solid #1d1a2b;background:#fff;color:#1d1a2b;border-radius:0}
.ucn .r{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}
.ucn button{all:unset;cursor:pointer;font:400 21px/1 "Jersey 10",Impact,sans-serif;padding:9px 14px 7px;border:3px solid #1d1a2b;box-shadow:0 3px 0 #1d1a2b;background:#fbf6e8}
.ucn button.y{background:#f2c230}.ucn button:disabled{opacity:.55;cursor:default}.ucn button:focus-visible{outline:3px solid #4fd7ff}
.ucn .e{color:#c8473b;margin:8px 0 0}.ucn .ok{color:#2f8f5b}`;
window.ucChangeNick=async()=>{if(!sess()){location.href=HOME+'#signin';return}
 const host=document.createElement('div');document.body.appendChild(host);const R=host.attachShadow({mode:'open'});
 R.innerHTML=`<style>${NCSS}</style><div class="ucn-bg"><form class="ucn" role="dialog" aria-modal="true" aria-labelledby="ucn-h"><h3 id="ucn-h">${L('Change your nickname','Cambia tu apodo',"Trocar seu apelido")}</h3><p id="ucn-p">${L('Loading…','Cargando…',"Carregando…")}</p><input id="ucn-i" maxlength="16" autocomplete="nickname" aria-label="${L('New nickname','Nuevo apodo',"Novo apelido")}" disabled><p class="e" id="ucn-e" hidden></p><div class="r"><button type="button" id="ucn-x">${L('Cancel','Cancelar',"Cancelar")}</button><button type="submit" class="y" id="ucn-s" disabled>${L('Save','Guardar',"Salvar")}</button></div></form></div>`;
 const q=id=>R.getElementById(id),close=()=>host.remove();
 q('ucn-x').onclick=close;R.querySelector('.ucn-bg').onclick=e=>{if(e.target.classList.contains('ucn-bg'))close()};
 R.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 let st=null;try{st=await call('lg_nick_status',{})}catch(e){q('ucn-p').textContent=e.message;return}
 if(!st){q('ucn-p').textContent=L('Pick a nickname on the home page first.','Elige primero un apodo en la página principal.',"Escolha um apelido na página inicial primeiro.");return}
 const when=st.next_change&&new Date(st.next_change).toLocaleDateString(PT?'pt-BR':ES?'es-ES':'en-GB',{day:'numeric',month:'long'});
 q('ucn-i').value=st.nickname;
 if(when){q('ucn-p').innerHTML=`${L("You're",'Eres',"Você é")} <b>${esc(st.nickname)}</b>. ${L('You can change your nickname once a week: next time on','Puedes cambiar tu apodo una vez por semana: la próxima el',"Você pode trocar o apelido uma vez por semana: a próxima vez é em")} <b>${esc(when)}</b>.`;return}
 q('ucn-p').innerHTML=`${L('2–16 letters or numbers. You can only change it once a week, so pick a good one.','De 2 a 16 letras o números. Solo puedes cambiarlo una vez por semana, así que elige bien.',"De 2 a 16 letras ou números. Só dá para trocar uma vez por semana, então escolha bem.")}`;
 q('ucn-i').disabled=false;q('ucn-s').disabled=false;q('ucn-i').focus();q('ucn-i').select();
 R.querySelector('form').onsubmit=async e=>{e.preventDefault();const v=q('ucn-i').value.trim();if(!v||v===st.nickname){close();return}
  q('ucn-s').disabled=true;q('ucn-e').hidden=true;
  try{const r=await call('lg_rename',{p_nickname:v});ls('uc-nick',r.nickname);track('nickname_change',{});
   q('ucn-p').innerHTML=`<span class="ok">✓ ${L("You're now",'Ahora eres',"Agora você é")} <b>${esc(r.nickname)}</b></span>`;R.querySelector('.r').innerHTML='';setTimeout(()=>location.reload(),1100)}
  catch(err){q('ucn-e').textContent=err.message;q('ucn-e').hidden=false;q('ucn-s').disabled=false}}};
async function start(){build();await Promise.all([loadSpoilers(),ensureSprites()]);await load();setInterval(()=>{if(C.isOpen||Date.now()%30000<4000)poll()},4000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()})}
document.readyState==='loading'?addEventListener('DOMContentLoaded',start,{once:true}):start();
})();
