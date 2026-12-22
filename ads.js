/* Ads (Google AdSense). The rules: few of them, only where there is room, never while someone is playing, and never for
   Archive members (they pay). Loaded in the <head> of the landing page and the Horacio games.

   Display ads   UCAds.box(parent, slot, id)   one responsive box in a cream frame, hidden again if Google has no ad.
   Rewarded ads  UCAds.reward(name)            -> Promise<true|false>: a short ad the player chose to watch (Ad Placement API,
                                                 "H5 Games Ads"). Each reward needs its own tap, as Google's policy asks.
     - keep your streak: the landing page offers it the day after a missed day (index.html)
     - one more Archive game a day: offered on the lock card of a past game (below)
   H5 Games Ads need their own approval from Google. Until H5_LIVE is true the two offers only show in test mode
   (?adtest=1, remembered; ?adtest=0 turns it off), with Google's test ads. */
(() => {
  if (window.UCAds) return;
  const PUB = 'ca-pub-9034426912596924', H5_LIVE = false;
  // one ad unit per spot, so AdSense reports show which spot earns. Units made so far are shared; a new unit only needs its id here.
  const SLOTS = { home: '9974222502', 'home-foot': '3157532719', 'd5-results': '2185205707', 'end-rosco': '9531369373', 'end-millon': '8218287702',
    'end-stablehand': '6905206036', 'end-inout': '4695818978', side: '4279042696', 'content-mid': '3382737302', 'content-end': '8912422272',
    'duel-list': '8072791353', 'duel-wait': '6034977492', 'duel-replay': '3036087093' };
  const slot = k => SLOTS[k] || '6459386468';
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch { return null } };
  const q = new URLSearchParams(location.search);
  if (q.get('adtest') === '1') ls('uc-adtest', '1'); if (q.get('adtest') === '0') ls('uc-adtest', null);
  const TEST = ls('uc-adtest') === '1', MEMBER = ls('uc-inf-sub') === '1', ON = !MEMBER || TEST, REWARD = ON && (H5_LIVE || TEST);
  const LANG = location.pathname.startsWith('/es/') ? 'es' : location.pathname.startsWith('/pt/') ? 'pt' : 'en', L = (en, es, pt) => LANG === 'es' ? es : LANG === 'pt' ? pt : en;
  const TODAY = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' });

  // Google's bottom anchor (the sticky ad, dismissible): only on phones, only on the content pages (answers, questions, quizzes,
  // guides), where people read and scroll. Never on the home page or the games: an anchor can't be removed once a page has
  // loaded, and there it would sit by the answer box, the keyboard and the paywall. 'collapsed-bottom' = the standard small
  // anchor at the bottom, never the taller expanding one. AdSense reports it separately (Auto ads > Anchor).
  const ANCHOR = ON && !MEMBER && !!document.querySelector('script[src="/ads-content.js"]') && matchMedia('(max-width:760px)').matches;
  // the one AdSense script (members never load it)
  if (ON && !document.querySelector('script[src*="adsbygoogle.js"]')) {
    const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + PUB;
    s.setAttribute('data-ad-client', PUB); if (ANCHOR) s.setAttribute('data-overlays', 'collapsed-bottom'); if (TEST && !H5_LIVE) s.setAttribute('data-adbreak-test', 'on'); document.head.appendChild(s)
  }
  window.adsbygoogle = window.adsbygoogle || [];
  if (REWARD) window.adsbygoogle.push({ preloadAdBreaks: 'on', sound: 'on' });   // adConfig

  const css = document.createElement('style');
  css.textContent = `.uc-ad{box-sizing:border-box;overflow:hidden;width:100%;max-width:354px;margin:14px auto 6px;padding:6px;text-align:center;background:#fbf6e8;border:3px solid #1d1a2b;box-shadow:4px 4px 0 rgba(0,0,0,.35)}
.uc-ad ins{max-width:100%}.uc-ad>span{display:block;text-align:left;font:400 12px/1 VT323,monospace;letter-spacing:1px;text-transform:uppercase;color:#5b5070;margin:0 0 4px}.uc-rail{position:fixed;top:110px;z-index:3;width:172px;box-sizing:border-box;padding:6px;background:#fbf6e8;border:3px solid #1d1a2b;box-shadow:4px 4px 0 rgba(0,0,0,.35)}.uc-rail-l{right:calc(50% + 560px)}.uc-rail-r{left:calc(50% + 560px)}
.uc-rail>span{display:block;font:400 12px/1 VT323,monospace;letter-spacing:1px;text-transform:uppercase;color:#5b5070;margin:0 0 4px}.uc-rail:not(:has(ins[data-ad-status=filled])){visibility:hidden}body.playing .uc-rail{display:none}
.ad-hold.ad-hold{height:auto!important;min-height:290px;padding:6px!important;border:3px solid #1d1a2b!important;margin-top:14px!important;margin-bottom:6px!important;overflow:hidden!important}
.uc-ad:not(:has(ins[data-ad-status=filled])){height:0;padding:0;margin:0;border:0;box-shadow:none;overflow:hidden}   /* nothing until Google fills it (no empty frames with an ad blocker) */
body.playing .uc-ad,body.playing .ad-side{display:none!important}
.uc-ad.ad-wait,.ad-box.ad-wait{height:1px!important}
html.uc-anchored .bar{bottom:var(--uc-anchor)!important}html.uc-anchored .ucc-tab{bottom:calc(84px + var(--uc-anchor) + env(safe-area-inset-bottom,0px))!important}
.uc-rw{box-sizing:border-box;max-width:100%;display:flex;gap:12px;align-items:center;text-align:left;background:#1d1a2b;color:#fbf6e8;border:3px solid #000;box-shadow:4px 4px 0 rgba(0,0,0,.4);padding:10px 12px;margin:10px 0;font:400 18px/1.2 VT323,monospace}
.uc-rw>span:nth-child(2){flex:1 1 auto;min-width:0;overflow-wrap:anywhere}.uc-rw b{display:block;font:400 22px/1 "Jersey 10",monospace;color:#f2c230;margin-bottom:2px}.uc-rw small{display:block;color:#c9c2d6;font-size:15px;margin-top:2px}
.uc-rw .tv{flex:none;width:34px;height:28px;background:#4fa3ff;border:3px solid #000;box-shadow:inset 0 0 0 3px #1d4486;position:relative}.uc-rw .tv:after{content:'';position:absolute;left:11px;top:6px;border:6px solid transparent;border-left:8px solid #fbf6e8;border-right:0}
.uc-rw button{all:unset;box-sizing:border-box;flex:none;cursor:pointer;background:#f2c230!important;color:#1d1a2b!important;border:3px solid #000;box-shadow:0 3px 0 #000;padding:8px 12px;font:400 20px/1 "Jersey 10",monospace;white-space:nowrap;text-align:center}
.uc-rw button:active{transform:translateY(2px);box-shadow:0 1px 0 #000}.uc-rw button[disabled]{opacity:.6;cursor:default}
@media (max-width:560px){.uc-rw{flex-wrap:wrap}.uc-rw>span:nth-child(2){flex:1 1 calc(100% - 50px)}.uc-rw button{flex:1 1 100%}}`;
  document.head.appendChild(css);

  // On a phone Google's responsive ads come out as wide as the screen and get cut off by the frame, so narrow spaces ask
  // for a fixed size that fits (336x280 or 300x250, the two that earn most); wide spaces stay responsive.
  function ins(slot, avail) {
    const t = TEST ? ' data-adtest="on"' : '';
    if (avail >= 600) return `<ins class="adsbygoogle"${t} style="display:block" data-ad-client="${PUB}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="false"></ins>`;
    const [w, h] = avail >= 336 ? [336, 280] : avail >= 300 ? [300, 250] : [250, 250];
    return `<ins class="adsbygoogle"${t} style="display:inline-block;width:${w}px;height:${h}px" data-ad-client="${PUB}" data-ad-slot="${slot}"></ins>`;
  }

  // ask Google for an ad only when its box is about one screen away from view: no requests for ads nobody scrolls to, and
  // none for boxes that are hidden (during a game the landing's boxes are hidden, so they never ask)
  function lazy(w, fill) {
    if (!('IntersectionObserver' in window)) return fill();
    w.classList.add('ad-wait');
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting && w.clientWidth)) { io.disconnect(); w.classList.remove('ad-wait'); fill() } }, { rootMargin: '0px 0px 100% 0px' });
    io.observe(w);
  }

  function box(parent, slot, id, before) {
    if (!ON || !parent || (id && document.getElementById(id))) return null;
    // a box in a hidden screen (the end screen is in the page from the start) waits until it is shown: Google can't fill a box with no width
    if (!parent.offsetWidth) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting && e.target.offsetWidth)) { io.disconnect(); box(parent, slot, id, before) } }); io.observe(parent); return null }
    const w = document.createElement('div'); w.className = 'uc-ad'; if (id) w.id = id;
    w.innerHTML = `<span>${L('Advertisement', 'Publicidad', 'Publicidade')}</span>`;
    before ? parent.insertBefore(w, before) : parent.appendChild(w);
    lazy(w, () => { w.insertAdjacentHTML('beforeend', ins(slot, w.clientWidth - 12)); try { window.adsbygoogle.push({}) } catch {} });
    return w
  }

  // the empty space on each side of a wide screen: one tall ad per side, only on wide screens and never while playing
  function rails(slot) {
    if (!ON || document.getElementById('uc-rail-l') || !matchMedia('(min-width:1460px) and (min-height:700px)').matches) return;
    for (const sd of ['l', 'r']) { const w = document.createElement('div'); w.className = 'uc-rail uc-rail-' + sd; w.id = 'uc-rail-' + sd;
      w.innerHTML = `<span>${L('Advertisement', 'Publicidad', 'Publicidade')}</span><ins class="adsbygoogle"${TEST ? ' data-adtest="on"' : ''} style="display:inline-block;width:160px;height:600px" data-ad-client="${PUB}" data-ad-slot="${slot}"></ins>`;
      document.body.appendChild(w); try { window.adsbygoogle.push({}) } catch {} }
  }
  // a rewarded ad: resolves true only if the player watched it to the end
  function reward(name) {
    return new Promise(res => {
      if (!REWARD) return res(false);
      let viewed = false, done = false, started = false; const root = document.documentElement, z0 = root.style.zoom;
      const fin = v => { if (done) return; done = true; document.body.classList.remove('uc-ad-on'); root.style.zoom = z0; res(v) };
      setTimeout(() => { if (!started) fin(false) }, 10000);   // no ad started (none available, blocked, offline); a playing ad is never cut short
      try {
        window.adsbygoogle.push({ type: 'reward', name,
          beforeAd() { started = true; document.body.classList.add('uc-ad-on'); root.style.zoom = '1' },   // the site zooms pages to 90%: the ad gets the whole screen
          afterAd() { root.style.zoom = z0; if (viewed) fin(true) },
          beforeReward(show) { show() }, adDismissed() {}, adViewed() { viewed = true }, adBreakDone() { fin(viewed) } })
      } catch { fin(false) }
    })
  }
  const track = (n, d) => { try { window.ucTrack ? window.ucTrack(n, d) : 0 } catch {} };

  // ── one more Archive game a day: the lock card of a past game offers a short ad (once a day, for the day you opened) ──
  const GAME = (location.pathname.match(/(millon|rosco|stablehand|inout)\.html/) || [])[1];
  function lockOffer(card) {
    if (!REWARD || !GAME || card.dataset.rw) return; const day = new URLSearchParams(location.search).get('day'); if (!day) return;
    card.dataset.rw = '1'; const used = ls('uc-adpass-day') === TODAY;
    const el = document.createElement('div'); el.className = 'uc-rw';
    el.innerHTML = `<span class="tv" aria-hidden="true"></span><span><b>${L('One more game today', 'Una partida más hoy', 'Mais uma partida hoje')}</b>${used ? L("You've had today's extra game. Come back tomorrow!", 'Ya jugaste tu partida extra de hoy. ¡Vuelve mañana!', 'Você já jogou a partida extra de hoje. Volte amanhã!') : L('Watch a short ad to play this one.', 'Mira un anuncio corto para jugar esta.', 'Assista a um anúncio curto para jogar esta.')}<small>${L('One a day · members never see ads', 'Una al día · los miembros nunca ven anuncios', 'Uma por dia · membros nunca veem anúncios')}</small></span>${used ? '' : `<button type="button">${L('Watch', 'Ver', 'Assistir')} ▶</button>`}`;
    card.appendChild(el);
    const b = el.querySelector('button'); if (!b) return;
    b.onclick = async () => { b.disabled = true; track('ad_reward_start', { kind: 'archive', game: GAME });
      const ok = await reward('archive-' + GAME);
      if (ok) { ls('uc-adpass', GAME + '|' + day + '|' + TODAY); ls('uc-adpass-day', TODAY); track('ad_reward_done', { kind: 'archive', game: GAME }); location.reload() }
      else { b.disabled = false; b.textContent = L('No ad right now · try again', 'Ahora no hay anuncio · prueba otra vez', 'Sem anúncio agora · tente de novo') } }
  }
  // ── measuring each spot (one visitor in four reports): did Google fill it, and was a filled ad really seen (half of it on
  //    screen for a second)? Events ad_slot {spot, status, ms} and ad_seen {spot} in Supabase ──
  const SB = 'https://yujhjepukzdahsppntua.supabase.co', SBK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1amhqZXB1a3pkYWhzcHBudHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2NDMzNDcsImV4cCI6MjEwNTIxOTM0N30.YIOdtL7tJnNLPFPy19QuXe6w3Dcnz6Xedw0tFGdV_CE';
  const VIS = ls('uc-visitor') || 'anon', SAMPLE = [...VIS].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 4 === 0;
  const send = (name, data) => { if (!SAMPLE) return; try { fetch(SB + '/rest/v1/events', { method: 'POST', keepalive: true, headers: { apikey: SBK, Authorization: 'Bearer ' + SBK, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ name, visitor: VIS, seconds: 0, game_day: TODAY, event_version: 2, data: { language: LANG, page: location.pathname, wide: innerWidth >= 1460, ...data } }) }).catch(() => {}) } catch {} };
  const spotOf = ins => { const c = ins.closest('.uc-ad,.ad-box,.ad-side,.uc-rail'); return c ? (c.id || [...c.classList].pop()) : 'other' };
  const seenIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    const c = e.target; clearTimeout(c._seenT); if (e.isIntersecting && !c._seen) c._seenT = setTimeout(() => { if (c.querySelector('ins[data-ad-status=filled]')) { c._seen = 1; seenIO.unobserve(c); send('ad_seen', { spot: c._spot }) } }, 1000) }), { threshold: .5 }) : null;
  function watch(ins) {
    if (ins._w) return; ins._w = 1; const c = ins.closest('.uc-ad,.ad-box,.ad-side,.uc-rail'), spot = spotOf(ins), t0 = performance.now();
    // a box that would push what is on screen keeps its place while Google decides (no jump); one further down stays folded until filled
    const r = c && c.getBoundingClientRect(); if (c && r.top < innerHeight && !c.classList.contains('ad-side') && !c.classList.contains('uc-rail')) c.classList.add('ad-hold');
    const done = st => { if (ins._d) return; ins._d = 1; if (c) c.classList.remove('ad-hold'); send('ad_slot', { spot, status: st, ms: Math.round(performance.now() - t0) }); if (st === 'filled' && c && seenIO) { c._spot = spot; seenIO.observe(c) } };
    if (ins.dataset.adStatus) return done(ins.dataset.adStatus);
    new MutationObserver((m, o) => { if (ins.dataset.adStatus) { o.disconnect(); done(ins.dataset.adStatus) } }).observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
    setTimeout(() => done('none'), 6000);   // no answer at all: an ad blocker, or the script never loaded
  }
  if (ANCHOR) {
    let shown = false, gone = false;
    const check = () => {
      const a = document.querySelector('ins.adsbygoogle[data-anchor-status]') || [...document.querySelectorAll('ins.adsbygoogle')].find(i => { const b = i.getBoundingClientRect(); return getComputedStyle(i).position === 'fixed' && b.height > 20 && b.bottom >= innerHeight - 4 });
      const st = a ? (a.dataset.anchorStatus || '') : '', b = a && a.getBoundingClientRect(), on = !!(a && st !== 'dismissed' && b.height > 0 && getComputedStyle(a).display !== 'none' && b.top < innerHeight);
      document.documentElement.classList.toggle('uc-anchored', on); document.documentElement.style.setProperty('--uc-anchor', on ? Math.ceil(innerHeight - b.top) + 'px' : '0px');
      if (on && !shown) { shown = true; send('ad_slot', { spot: 'anchor', status: 'shown' }) }
      if (st === 'dismissed' && shown && !gone) { gone = true; send('ad_slot', { spot: 'anchor', status: 'dismissed' }) }
    };
    setInterval(check, 1000);
  }
  const scanAds = () => { if (ON) document.querySelectorAll('ins.adsbygoogle').forEach(watch) };
  const scan = () => { document.querySelectorAll('.uc-lock').forEach(lockOffer); scanAds() };
  const start = () => { scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.UCAds = { on: ON, rewardOn: REWARD, test: TEST, anchor: ANCHOR, ins, lazy, box, rails, reward, slot, today: TODAY };
})();
