/* the first screen: question, answer, wait, finish, next */
{const Q=/*QS*/[],$=i=>document.getElementById(i),st=$('stage'),cv=$('st-cv'),g=cv.getContext('2d'),C=['#cfd8e6','#7dd8a8','#b48cff','#ff8fc8','#f7c545'],calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),cap=s=>s[0].toUpperCase()+s.slice(1),norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
let n=0,res=[],px=3,clock=null,wipe=0,mid=null,sW=0,sH=0,cur=null;
// everything on the stage is measured in real pixels, whatever zoom the page uses
function size(){const z=+getComputedStyle(document.documentElement).zoom||1;st.style.zoom=1/z;const w=innerWidth,h=st.clientHeight||innerHeight,sm=w<700;if(w===sW&&h===sH)return;sW=w;sH=h;px=sm?2:Math.max(2,Math.round(w/480));
 const W=Math.ceil(w/px),H=Math.ceil(h/px);cv.width=W;cv.height=H;cv.style.width=W*px+'px';cv.style.height=H*px+'px';g.imageSmoothingEnabled=false;Ground.resize(W,H,sm);Play.reset();
 const hd=document.querySelector('.wrap>header'),gap=$('st-gap');if(hd){const b=hd.getBoundingClientRect().bottom+scrollY;st.style.setProperty('--hd',b+(sm?8:h<800?6:22)+'px');gap.style.height=Math.max(0,(h-b+(sm?14:18))/z)+'px'}}
const marks=()=>$('st-marks').innerHTML=Q.map((q,i)=>`<li class="${i<res.length?(res[i]<0?'no':'ok'):i===n?'now':''}" style="--c:${C[res[i]]||'#fff'}">${cap(q.t)}</li>`).join('');
function ask(){st.dataset.s='ask';st.classList.toggle('on',n>0);const q=Q[n];marks();$('st-q').textContent=q.q;$('st-q').dataset.a='';$('st-sub').textContent=q.s;$('st-a').value='';$('st-a').placeholder=`Type a ${q.t}`;stop();const c=$('st-clock');c.className='bd-clock';c.lastChild.textContent='30 seconds, and they start when you tap the box'}
const stop=()=>{clearInterval(clock);clock=null};
$('st-a').addEventListener('focus',()=>{if(clock||st.dataset.s!=='ask')return;const t0=performance.now(),c=$('st-clock');c.className='bd-clock go';const f=()=>{const l=30-(performance.now()-t0)/1000;c.style.setProperty('--p',Math.max(0,l/30*100)+'%');c.lastChild.textContent=Math.max(0,Math.ceil(l));if(l<=0)go(-1,'Out of time')};f();clock=setInterval(f,200)});
$('st-form').addEventListener('submit',e=>{e.preventDefault();const v=$('st-a').value.trim();if(!v){$('st-a').focus();return}const k=norm(v),h=Q[n].a.find(a=>[a[0],...a[2]].some(x=>norm(x)===k));go(h?h[1]:-1,h?h[0]:v)});
function go(t,name){stop();$('st-a').blur();cur={t,name};$('st-q').dataset.a=name;$('st-lad').className='bd-lad';$('st-lad').innerHTML=Play.TIER.map((x,i)=>`<li style="--c:${C[i]}">${x}</li>`).join('');st.dataset.s='play';Play.answer(t);if(calm)Play.finish()}
Play.on.lamp=i=>{const l=$('st-lad').children;for(let k=0;k<=i;k++)l[k]?.classList.add('on')};
Play.on.lampAll=i=>Play.on.lamp(i);
Play.on.strike=i=>{$('st-lad').classList.add('set');$('st-lad').children[i]?.classList.add('top')};
Play.on.goal=()=>result();Play.on.done=()=>{if(st.dataset.s==='play')result()};
function result(){if(st.dataset.s!=='play')return;const{t,name}=cur,q=Q[n],rare=q.a.filter(a=>a[1]>t).sort((a,b)=>b[1]-a[1]).slice(0,3).map(a=>a[0]);Play.on.strike(t);res.push(t);Play.level=res.reduce((a,t)=>a+(t<0?0:Play.PTS[t]),0)/500;
 $('st-res').innerHTML=`<div class="rs" style="--c:${t<0?'#e58a7a':C[t]}"><span>${t<0?'Missed':Play.TIER[t]+'!'}</span><em>${t<0?'0':'+'+Play.PTS[t]}</em></div><p class="rs-w">${t<0?`<b>${esc(name)}</b>${name==='Out of time'?'.':' isn’t on the list.'}`:`<b>${esc(name)}</b> is on the list.`} ${t<0?`You could have said ${esc([1,2,3].map(k=>(q.a.find(a=>a[1]===k)||q.a[0])[0]).join(', '))}.`:rare.length?`Rarer: ${esc(rare.join(', '))}.`:'Nothing on the list is rarer.'}</p><button type="button" class="nx" id="st-nx">${n<Q.length-1?'Next question':'Full time'}</button>`;
 st.dataset.s='res';$('st-nx').onclick=next}
// the world is never cut: the unicorn runs on to the next question while the board already shows it
function next(){if(n>=Q.length-1){Play.finish();end();return}n++;Play.onward();if(calm)Play.finish();ask()}
const cross=f=>{if(calm){f();return}mid=f;wipe=.001};
function end(){marks();const p=res.reduce((a,t)=>a+(t<0?0:Play.PTS[t]),0);$('st-res').innerHTML=`<div class="rs" style="--c:#f7c545"><span>Full time</span><em>${p}/500</em></div><button type="button" class="nx" id="st-nx">Play the mock-up again</button>`;st.dataset.s='end';$('st-nx').onclick=()=>{n=0;res=[];cross(()=>{Play.reset();ask()})}}
// a tap on the stadium skips the show
cv.addEventListener('click',()=>{if(st.dataset.s!=='ask'&&Play.busy)Play.finish()});
$('st-more').onclick=()=>$('st-gap').nextElementSibling.scrollIntoView({behavior:calm?'auto':'smooth'});
$('st-how').onclick=()=>$('st-a').focus();
$('st-devb').onclick=()=>{const l=$('st-devl');l.hidden=!l.hidden;$('st-devb').setAttribute('aria-expanded',!l.hidden)};
$('st-devl').innerHTML=[4,3,2,1,0,-1].map(t=>`<button type="button" data-t="${t}">${t<0?'Miss':Play.TIER[t]}</button>`).join('');
$('st-devl').onclick=e=>{const b=e.target.closest('button');if(!b)return;const t=+b.dataset.t;$('st-devl').hidden=true;$('st-devb').setAttribute('aria-expanded','false');if(res.length>n)res.pop();const again=st.dataset.s==='res';Play.finish();if(Play.far)Play.reset();else if(again)Play.onward();const o=Q[n].a.filter(a=>a[1]===t);go(t,t<0?'Atlantis':(o[0]||Q[n].a[0])[0])};
const snd=document.querySelector('header .icons #snd,header [id*=snd],header [aria-label*=ound]');Play.mute=true;if(snd){snd.onclick=()=>{Play.mute=!Play.mute;snd.setAttribute('aria-pressed',!Play.mute);snd.style.opacity=Play.mute?.55:1};snd.style.opacity=.55}
document.addEventListener('click',e=>{const a=e.target.closest('.wrap a[href],.app-strip a');if(a){e.preventDefault()}});
let lt=0,odd=0;function frame(T){requestAnimationFrame(frame);if(!Play.busy&&!wipe&&(odd^=1))return;if(document.hidden||scrollY>sH){lt=T;return}let dt=Math.min(50,T-lt||16);lt=T;while(dt>0){Play.update(Math.min(17,dt));dt-=17}
 Play.draw(g,calm?9000:T+9000);if(wipe){wipe+=.045;if(wipe>=1&&mid){mid();mid=null}const W=Ground.W,H=Ground.H,k=wipe<1?wipe:2-wipe;g.fillStyle='#0a0e18';for(let y=0;y<H;y+=6)for(let x=0;x<W;x+=6)if(k*1.6-(wipe<1?x/W:1-x/W)*.6>Ground.bay(x/6&3,y/6&3))g.fillRect(x,y,6,6);if(wipe>=2)wipe=0}
 const v=Play.view(),z=v.zoom,fx=Math.max(0,Math.min(Ground.W,v.fx)),fy=v.fy;cv.style.transform=z>1.004||v.sx||v.sy?`translate(${(-(fx*(z-1))+v.sx)*px}px,${(-(fy*(z-1))+v.sy)*px}px) scale(${z})`:'none'}
addEventListener('resize',size);size();setTimeout(size,400);document.fonts?.ready.then(()=>{sW=0;size()});ask();requestAnimationFrame(frame)}
