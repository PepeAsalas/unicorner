/* Ads (Google AdSense). The rules: few of them, only where there is room, never while someone is playing, and never for
   Archive members (they pay). Loaded in the <head> of the landing page and the Horacio games.

   Display ads   UCAds.box(parent, slot, id)   one box in a cream frame, hidden again if Google has no ad.
   Side ad       UCAds.rail({...})             ONE tall ad right of the column, never a pair: Google allows one sticky ad on
                                                 screen at a time and no mirrored side ads. It sticks only if it fits the window.
   Every box cancels the page's zoom, so a 300x250 ad is drawn as 300x250.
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
    'duel-list': '8072791353', 'duel-wait': '6034977492', 'duel-replay': '3036087093',
    // new places (Dec 2026): until their own unit exists they use the unit after the colon in ALT
    'd5-results-control': '5762750416', 'd5-results-early': '7831198919', 'd5-results-desktop': '9510423735', 'rail-home': '3571701343', 'rail-ends': '1296891796', 'rail-articles': '8632456338' };
  const ALT = { 'd5-results-control': 'd5-results', 'd5-results-early': 'd5-results', 'd5-results-desktop': 'd5-results', 'rail-home': 'side', 'rail-ends': 'side', 'rail-articles': 'side' };
  const slot = k => SLOTS[k] || SLOTS[ALT[k]] || '6459386468';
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
.uc-ad ins{max-width:100%}.uc-ad>span{display:block;text-align:left;font:400 12px/1 VT323,monospace;letter-spacing:1px;text-transform:uppercase;color:#5b5070;margin:0 0 4px}.uc-ad,.ad-box,.uc-track{zoom:var(--uc-unz,1)}
.uc-track{position:absolute;left:calc(100% + 32px);z-index:1;pointer-events:none}.uc-rail{pointer-events:auto;position:sticky;top:12px;box-sizing:border-box;width:100%;padding:6px;background:#fbf6e8;border:3px solid #1d1a2b;box-shadow:4px 4px 0 rgba(0,0,0,.35)}
@media (max-height:679px){.uc-rail{top:6px}}@media (max-height:639px){.uc-rail{position:static}}.uc-rail>span{display:block;text-align:left;font:400 12px/1 VT323,monospace;letter-spacing:1px;text-transform:uppercase;color:#5b5070;margin:0 0 4px}.uc-rail ins{display:block;margin:0 auto}.uc-rail:not(:has(ins[data-ad-status=filled])){visibility:hidden;opacity:0;pointer-events:none}.uc-rail:not(:has(ins[data-ad-status=filled])) *{pointer-events:none!important}body.playing .uc-track{display:none}
html.uc-railed,html.uc-railed body{overflow-x:clip}
.ad-hold.ad-hold{height:auto!important;min-height:290px;padding:6px!important;border:3px solid #1d1a2b!important;margin-top:14px!important;margin-bottom:6px!important;overflow:hidden!important}
.uc-ad:not(:has(ins[data-ad-status=filled])){height:0;padding:0;margin:0;border:0;box-shadow:none;overflow:hidden}   /* nothing until Google fills it (no empty frames with an ad blocker) */
body.playing .uc-ad{display:none!important}
html .uc-ad:not(.ad-hold):not(:has(ins[data-ad-status=filled])){border:0!important;padding:0!important;margin:0!important;box-shadow:none!important}   /* the new look frames ad boxes with !important: no thin empty strip when there is no ad */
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
  // kind 'strip' = a wide low banner, 'rect' = always a rectangle; without a kind wide spaces stay responsive
  function ins(slot, avail, kind) {
    const t = TEST ? ' data-adtest="on"' : '', fix = (w, h) => `<ins class="adsbygoogle"${t} style="display:inline-block;width:${w}px;height:${h}px" data-ad-client="${PUB}" data-ad-slot="${slot}"></ins>`;
    if (kind === 'strip' && avail >= 728) return avail >= 970 ? fix(970, 90) : fix(728, 90);
    if (avail >= 600 && kind !== 'rect') return `<ins class="adsbygoogle"${t} style="display:block" data-ad-client="${PUB}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="false"></ins>`;
    return avail >= 336 && kind !== 'rect' ? fix(336, 280) : avail >= 300 ? fix(300, 250) : fix(250, 250);
  }

  // the page is zoomed (0.9 on phones and in the games, 1.035 on a big screen): ad boxes are zoomed back, so ads keep their real size
  const HT = document.documentElement;
  let unzT = 0; const unz = () => { const z = parseFloat(getComputedStyle(HT).zoom) || 1, v = String(+(1 / z).toFixed(4)); if (HT.style.getPropertyValue('--uc-unz') !== v) HT.style.setProperty('--uc-unz', v) };
  unz(); addEventListener('resize', () => { clearTimeout(unzT); unzT = setTimeout(unz, 120) });
  new MutationObserver(unz).observe(HT, { attributes: true, attributeFilter: ['class'] });   // the new look and the start of a game change the zoom
  const NEW = () => HT.classList.contains('nlx') || HT.classList.contains('nlg'), PHONE = innerWidth < 700;

  // ask Google for an ad only when its box is about one screen away from view: no requests for ads nobody scrolls to, and
  // none for boxes that are hidden (during a game the landing's boxes are hidden, so they never ask)
  function lazy(w, fill) {
    if (!('IntersectionObserver' in window)) return fill();
    w.classList.add('ad-wait');
    // inside a panel that scrolls by itself (In or Out's result) the panel is the root, or the early start wouldn't work there
    let root = w.parentElement; while (root && root !== document.body && !/auto|scroll/.test(getComputedStyle(root).overflowY)) root = root.parentElement; if (root === document.body) root = null;
    // unz() right before measuring: the style sheet can change the page's zoom after the box was made, and it would ask for an ad that is too wide
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting && w.clientWidth)) { io.disconnect(); unz(); w.classList.remove('ad-wait'); fill() } }, { root, rootMargin: '0px 0px 100% 0px' });
    io.observe(w);
  }

  function box(parent, slot, id, before, o = {}) {
    if (!ON || !parent || (id && document.getElementById(id))) return null;
    // a box in a hidden screen (the end screen is in the page from the start) waits until it is shown: Google can't fill a box with no width
    if (!parent.offsetWidth) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting && e.target.offsetWidth)) { io.disconnect(); box(parent, slot, id, before, o) } }); io.observe(parent); return null }
    const w = document.createElement('div'); w.className = 'uc-ad'; if (id) w.id = id; if (o.spot) w.dataset.spot = o.spot;
    w.innerHTML = `<span>${L('Advertisement', 'Publicidad', 'Publicidade')}</span>`;
    before ? parent.insertBefore(w, before) : parent.appendChild(w);
    lazy(w, () => { w.insertAdjacentHTML('beforeend', ins(slot, w.clientWidth - 12, o.kind)); try { window.adsbygoogle.push({}) } catch {} });
    return w
  }

  /* The one side ad. It travels in a track beside `col` (from `from` px below its top to its end) and stops with it.
     300 wide where it fits, else 160, else none. `shift` = how far (px) the column may move left to make room; `keep` = a part
     of the column that must not move (the stadium), or a function that returns it (null: everything moves, and `along`, the page's header, moves with it). 56 px stay free on the right for the chat tab. */
  function rail(o) {
    const col = o.col; if (!ON || !col || !matchMedia('(min-width:1100px)').matches || col.querySelector('.uc-track')) return null;
    for (let e = col; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).overflowY !== 'visible' && getComputedStyle(e).overflowY !== 'clip') return null;   // a panel with its own scroll would cut it off (In or Out)
    if (!col.offsetWidth) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting && e.target.offsetWidth)) { io.disconnect(); rail(o) } }); io.observe(col); return null }
    const tr = document.createElement('div'); tr.className = 'uc-track'; let asked = 0, w = 0, kept = null, el = null;
    const f = () => { const b = document.body.getBoundingClientRect().width || innerWidth, k = innerWidth / b; return Math.abs(k - 1) < .03 ? 1 : k };   // browsers that measure in zoomed px
    const place = () => {
      if (o.along && o.along._rail === tr) o.along.style.left = '';
      if (!col.isConnected || !col.offsetWidth) return; const k = f(), W = document.body.getBoundingClientRect().width * k; col.style.left = ''; if (kept) { kept.style.left = ''; kept.style.removeProperty('--rail') } const keep = kept = typeof o.keep === 'function' ? o.keep() : o.keep;
      const r = col.getBoundingClientRect(), R = r.right * k, fits = x => R + 32 + x + 18 + 56 - W;   // how many px are missing
      const max = Math.min(o.shift ?? 40, r.left * k - 16);
      if (!asked) w = (typeof o.max === 'function' ? o.max() : o.max) !== 160 && fits(300) <= max ? 300 : fits(160) <= max ? 160 : 0;
      const miss = Math.max(0, Math.ceil(fits(w)));
      if (!w || miss > max) { tr.style.display = 'none'; return }
      if (getComputedStyle(col).position === 'static') col.style.position = 'relative';
      // the column only makes room once there is an ad to show; without one everything stays centred
      const z = parseFloat(getComputedStyle(HT).zoom) || 1, full = !!(el && el.querySelector('ins[data-ad-status=filled]')); if (miss && full) { col.style.left = -miss / z + 'px'; if (keep) { keep.style.position = 'relative'; keep.style.left = miss / z + 'px'; keep.style.setProperty('--rail', miss / z + 'px') } else if (o.along) { o.along._rail = tr; o.along.style.position = 'relative'; o.along.style.left = -miss / z + 'px' } }
      const top = o.from ? Math.max(0, (o.from.getBoundingClientRect().top - r.top) * k + (o.skip || 0)) : 0, end = o.to ? (o.to.getBoundingClientRect().bottom - r.top) * k : r.height * k;
      tr.style.cssText = `${miss && !full ? `left:calc(100% + ${32 - miss}px);` : ''}width:${w + 18}px;top:${Math.round(top)}px;height:${Math.max(0, Math.round(end - top))}px`; if (end - top < 640) tr.style.display = 'none';
    };
    col.appendChild(tr); place(); if (!w) { tr.remove(); return null }
    HT.classList.add('uc-railed');
    el = document.createElement('div'); el.className = 'uc-rail'; el.dataset.spot = o.spot || 'side'; el.innerHTML = `<span>${L('Advertisement', 'Publicidad', 'Publicidade')}</span>`; tr.appendChild(el);
    const ask = () => { asked = 1; el.insertAdjacentHTML('beforeend', `<ins class="adsbygoogle"${TEST ? ' data-adtest="on"' : ''} style="width:${w}px;height:600px" data-ad-client="${PUB}" data-ad-slot="${o.slot}"></ins>`); try { window.adsbygoogle.push({}) } catch {} };
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && tr.offsetWidth) { io.disconnect(); ask() } }, { rootMargin: '0px 0px 50% 0px' }); io.observe(tr);
    let t = 0; const again = () => { if (!t) t = setTimeout(() => { t = 0; place() }, 150) };
    new MutationObserver(place).observe(el, { subtree: true, attributes: true, attributeFilter: ['data-ad-status'] });
    if (window.ResizeObserver) new ResizeObserver(again).observe(col); addEventListener('resize', again);
    return tr;
  }

  /* Test (from 4 January 2027): on phones in the new look, does the results ad earn more right after the challenge and share
     result (B, after "Up next") than under it (A, the default)? Half and half, chosen once at the first finished Daily 5 and kept in
     this browser. It only runs when both spots have their own ad unit, so AdSense can tell their earnings apart. */
  function d5Group() {
    if (!ON || MEMBER || !PHONE || !NEW() || TODAY < '2027-01-04' || !SLOTS['d5-results-control'] || !SLOTS['d5-results-early']) return null;
    let g = ls('uc-ab-d5ad'); if (g !== 'A' && g !== 'B') { g = Math.random() < .5 ? 'A' : 'B'; ls('uc-ab-d5ad', g); if (ls('uc-ab-d5ad') !== g) return null; post('ab_d5ad', { group: g }) }
    return g;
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
  const wide = () => innerWidth < 700 ? 'phone' : innerWidth < 1100 ? 'tablet' : innerWidth < 1500 ? 'laptop' : 'wide';
  const post = (name, data) => { try { fetch(SB + '/rest/v1/events', { method: 'POST', keepalive: true, headers: { apikey: SBK, Authorization: 'Bearer ' + SBK, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ name, visitor: VIS, seconds: 0, game_day: TODAY, event_version: 2, data: { v: 4, language: LANG, page: location.pathname, width: wide(), look: NEW() ? 'new' : 'old', theme: HT.classList.contains('nl-night') ? 'dark' : 'light', group: ls('uc-ab-d5ad') || undefined, ...data } }) }).catch(() => {}) } catch {} };
  const send = (name, data) => { if (SAMPLE) post(name, data) };
  const BOX = '.uc-ad,.ad-box,.uc-rail';
  const spotOf = ins => { const c = ins.closest(BOX); return c ? (c.dataset.spot || c.id || [...c.classList].pop()) : 'other' };
  // seen = at least half of a filled ad on screen for one unbroken second, with the tab in front
  const HALF = new Set(), begin = c => { clearTimeout(c._seenT); if (c._seen || document.hidden) return; c._seenT = setTimeout(() => { if (HALF.has(c) && !document.hidden && c.querySelector('ins[data-ad-status=filled]')) { c._seen = 1; HALF.delete(c); seenIO.unobserve(c); send('ad_seen', { spot: c._spot, size: c._size }) } }, 1000) };
  const seenIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { const c = e.target;
    if (e.isIntersecting && e.intersectionRatio >= .5) { if (!HALF.has(c)) { HALF.add(c); begin(c) } } else { HALF.delete(c); clearTimeout(c._seenT) } }), { threshold: [0, .5] }) : null;
  document.addEventListener('visibilitychange', () => HALF.forEach(c => document.hidden ? clearTimeout(c._seenT) : begin(c)));
  // Google's final answers are filled, unfilled and unfill-optimized; anything else ("loading") means it is still deciding.
  // Each box reports once: its final answer, or after 20 seconds (or when the player leaves) 'loading' = Google was still busy,
  // 'none' = no answer at all (an ad blocker), 'left' = gone within 6 seconds, too soon to tell.
  const FINAL = st => /^(filled|unfill)/.test(st || ''), OPEN = new Set();
  let BLOCKED = false; const adJs = document.querySelector('script[src*="adsbygoogle.js"]');   // an ad blocker: no empty places
  if (adJs) adJs.addEventListener('error', () => { BLOCKED = true; document.querySelectorAll('.ad-hold').forEach(c => c.classList.remove('ad-hold')) });
  function watch(ins) {
    if (ins._w) return; const c = ins.closest(BOX); if (!c) return;   // Google's own hidden helpers are not ad spots
    ins._w = 1; const spot = spotOf(ins), t0 = performance.now(), now = () => ins.dataset.adStatus;
    // every box keeps its place while Google decides, so a slow ad never pushes what you are reading or about to tap
    if (!BLOCKED && !c.classList.contains('uc-rail')) c.classList.add('ad-hold');
    const free = () => c.classList.remove('ad-hold'), size = () => ins.offsetWidth ? ins.offsetWidth + 'x' + ins.offsetHeight : undefined;
    const report = st => { if (ins._d) return; ins._d = 1; OPEN.delete(gone); send('ad_slot', { spot, status: st, size: size(), ms: Math.round(performance.now() - t0) }) };
    const gone = () => report(now() || (performance.now() - t0 < 6000 ? 'left' : 'none')); OPEN.add(gone);
    const check = () => { const st = now(); if (!FINAL(st)) return false; mo.disconnect(); free(); const late = ins._d; report(st);
      if (st === 'filled') { SHOWN.add(c); near(); if (seenIO && !late) { c._spot = spot; c._size = size(); seenIO.observe(c) } } return true };
    const mo = new MutationObserver(check); mo.observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
    if (check()) return;
    setTimeout(() => { if (!now()) free() }, 6000); setTimeout(free, 12000); setTimeout(gone, 20000);   // still loading: keep its place a little longer
  }
  addEventListener('pagehide', () => [...OPEN].forEach(f => f()));
  // the chat button must never lie on an ad: it slides away while one passes behind it (chat.js reads the class)
  const SHOWN = new Set(); let nearQ = 0;
  const near = () => { if (nearQ) return; nearQ = requestAnimationFrame(() => { nearQ = 0; const ph = innerWidth <= 700, k = innerWidth / (document.body.getBoundingClientRect().width || innerWidth), q = Math.abs(k - 1) < .03 ? 1 : k;
    const x = innerWidth - (ph ? 96 : 56), y0 = ph ? innerHeight - 190 : innerHeight / 2 - 70, y1 = ph ? innerHeight - 60 : innerHeight / 2 + 70;
    let hit = false; for (const c of SHOWN) { if (!c.isConnected) { SHOWN.delete(c); continue } const r = c.getBoundingClientRect(); if (r.width && r.right * q > x && r.bottom * q > y0 && r.top * q < y1) hit = true }
    HT.classList.toggle('uc-ad-near', hit) }) };
  addEventListener('scroll', near, { passive: true, capture: true }); addEventListener('resize', near);
  if (ANCHOR) {
    let shown = false, gone = false;
    const check = () => {
      const a = document.querySelector('ins.adsbygoogle[data-anchor-status]') || [...document.querySelectorAll('ins.adsbygoogle')].find(i => { const b = i.getBoundingClientRect(); return getComputedStyle(i).position === 'fixed' && b.height > 20 && b.bottom >= innerHeight - 4 });
      const st = a ? (a.dataset.anchorStatus || '') : '', b = a && a.getBoundingClientRect(), on = !!(a && st !== 'dismissed' && b.height > 0 && getComputedStyle(a).display !== 'none' && b.top < innerHeight);
      document.documentElement.classList.toggle('uc-anchored', on); document.documentElement.style.setProperty('--uc-anchor', on ? Math.ceil(innerHeight - b.top) + 'px' : '0px');
      if (on && !shown) { shown = true; send('ad_anchor', { status: 'shown' }) }
      if (st === 'dismissed' && shown && !gone) { gone = true; send('ad_anchor', { status: 'dismissed' }) }
    };
    setInterval(check, 1000);
  }
  const scanAds = () => { if (ON) document.querySelectorAll('ins.adsbygoogle').forEach(watch) };
  const scan = () => { document.querySelectorAll('.uc-lock').forEach(lockOffer); scanAds() };
  const start = () => { scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.UCAds = { on: ON, rewardOn: REWARD, test: TEST, anchor: ANCHOR, ins, lazy, box, rail, d5Group, reward, slot, label: L('Advertisement', 'Publicidad', 'Publicidade'), phone: PHONE, today: TODAY };
})();
