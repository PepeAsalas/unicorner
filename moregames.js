/* End of each Horacio game (rosco, millon, stablehand, inout):
   1. "More from Horacio": the other games as a list with pixel-bevel icons (A, 1M, the chip, IN), above the feedback box.
      Fills <div class="uc-more" data-g="rosco">, leaving out the game you're on; played-today games are ticked and dimmed.
      In or Out joins on its launch day.
   2. The feedback box shows only the 1-10 row until you tap a number; then the comment box and Send appear. */
(() => {
  const P = location.pathname, PT = P.startsWith('/pt/'), ES = P.startsWith('/es/'), L = (en, es, pt) => PT ? pt : ES ? es : en;
  const HOME = PT ? '/pt/' : ES ? '/es/' : '/';
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const done = k => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return !!(v && v.done) } catch { return false } };
  const GAMES = [
    { g: 'rosco', name: 'Rosco', icon: '<span class="t">A</span>', key: 'uc-rosco-v3-' + today },
    { g: 'millon', name: L('Millions', 'Millones', 'Milhões'), icon: '<span class="t">1M</span>', key: 'millon-' + today },
    { g: 'stablehand', name: L('Stable Hand', 'Mano de Cuadra', 'Stable Hand'), icon: '<img src="/blackjack/art/chip.png" alt="">', key: 'uc-rb-' + today },
    { g: 'inout', name: L('In or Out', 'Dentro o Fuera', 'Dentro ou Fora'), icon: '<svg class="dr" viewBox="0 0 16 16" width="34" height="34" shape-rendering="crispEdges" aria-hidden="true"><path fill="#1d1a2b" d="M5 1h6v1H5zM4 2h1v1H4zM11 2h1v1h-1zM3 3h1v11H3zM12 3h1v11h-1z"/><path fill="#cfc6d6" d="M5 2h6v1H5zM4 3h1v11H4zM11 3h1v11h-1z"/><path fill="#6b4632" d="M6 3h4v1H6zM5 4h6v10H5z"/><path fill="#4a2e22" d="M7 4h1v10H7zM9 4h1v10H9z"/><path fill="#f2c230" d="M10 9h1v1h-1zM1 8h2v2H1zM13 8h2v2h-2zM1 10h1v5H1zM14 10h1v5h-1zM0 15h3v1H0zM13 15h3v1h-3z"/><path fill="#c8473b" d="M2 10h2v1H2zM4 11h2v1H4zM6 12h4v1H6zM10 11h2v1h-2zM12 10h2v1h-2zM5 14h6v2H5z"/></svg>', key: 'uc-inout-' + today, from: '2026-12-21' },
  ];
  // the Up next card: the first game not played today, Millions first (the most clicked from end screens)
  const UP = ['millon', 'rosco', 'inout', 'stablehand'];
  const ART = { rosco: ['/rosco/host/think.png', '#1d4486'], millon: ['/rosco/host/happy-talk.png', '#c8473b'], stablehand: ['/blackjack/art/horacio-deal-thumb.png', '#2f9a62'], inout: ['/inout/host/welcome.webp', '#6b2a7a'] };
  const LINE = {
    millon: L('Start with 1,000,000. Keep what lands on the right answer.', 'Empiezas con 1.000.000. Te quedas con lo que caiga en la respuesta correcta.', 'Comece com 1.000.000. Fique com o que cair na resposta certa.'),
    rosco: L('One football clue for every letter, against the clock.', 'Una pista de fútbol por cada letra, contra el reloj.', 'Uma pista de futebol para cada letra, contra o relógio.'),
    inout: L('Name footballers, see who gets in, crack the rule.', 'Nombra futbolistas, mira quién entra y descubre la regla.', 'Cite jogadores, veja quem entra e descubra a regra.'),
    stablehand: L("Football blackjack. Beat the house, don't go bust.", 'Blackjack de fútbol. Gánale a la casa sin pasarte.', 'Vinte-e-um do futebol. Vença a banca sem estourar.') };
  // stepped pixel corners for the icon tiles
  const STEP = 'polygon(0 6px,3px 6px,3px 3px,6px 3px,6px 0,calc(100% - 6px) 0,calc(100% - 6px) 3px,calc(100% - 3px) 3px,calc(100% - 3px) 6px,100% 6px,100% calc(100% - 6px),calc(100% - 3px) calc(100% - 6px),calc(100% - 3px) calc(100% - 3px),calc(100% - 6px) calc(100% - 3px),calc(100% - 6px) 100%,6px 100%,6px calc(100% - 3px),3px calc(100% - 3px),3px calc(100% - 6px),0 calc(100% - 6px))';
  const CSS = `.uc-more{max-width:none;margin:18px 0 0;width:100%;box-sizing:border-box}.uc-more:empty{display:none}
.uc-more h3{margin:0 0 10px;text-align:center;font:400 24px/1 "Jersey 10",monospace!important;color:#f2c230;letter-spacing:.02em;text-shadow:2px 2px 0 #000}
.uc-more .ml{display:flex;flex-direction:column;gap:8px}
.uc-more a.r{display:flex;align-items:center;gap:12px;text-decoration:none;color:#fbf6e8;background:#14102a;border:3px solid #000;box-shadow:3px 3px 0 #000;padding:5px 14px 5px 5px;transition:transform .14s cubic-bezier(.23,1,.32,1),box-shadow .14s cubic-bezier(.23,1,.32,1)}
.uc-more a.r:active{transform:translate(2px,2px);box-shadow:1px 1px 0 #000}
@media (hover:hover){.uc-more a.r:hover{transform:translate(-1px,-1px);box-shadow:4px 4px 0 #000;background:#1c1638}}
.uc-more .i{width:54px;height:54px;flex:none;display:grid;place-items:center;background:var(--a);clip-path:${STEP};box-shadow:inset 0 0 0 3px #000,inset 6px 6px 0 rgba(255,255,255,.22),inset -6px -6px 0 rgba(0,0,0,.3)}
.uc-more .i .t{font:400 31px/1 "Jersey 10",monospace!important;color:#f2c230;text-shadow:2px 2px 0 #000}
.uc-more .i img{width:64%;image-rendering:pixelated}.uc-more .i .dr{display:block;filter:drop-shadow(2px 2px 0 #000)}
.uc-more .rosco{--a:#2246a8}.uc-more .millon{--a:#c2401f}.uc-more .stablehand{--a:#2c8a3e}.uc-more .inout{--a:#6b2a7a}
.uc-more b.n{flex:1;text-align:left;font:400 25px/1 "Jersey 10",monospace!important;color:#fbf6e8}
.uc-more em{font:400 20px/1 "Jersey 10",monospace!important;font-style:normal;color:#f2c230}
.uc-more .up{background:#14102a;border:3px solid #000;box-shadow:3px 3px 0 #000;padding:12px;margin-bottom:10px}
.uc-more .up-c{display:flex;align-items:center;gap:12px;text-decoration:none;color:#fbf6e8;margin-bottom:12px}
.uc-more .up-a{flex:none;width:64px;height:64px;border:3px solid #000;display:grid;place-items:center;overflow:hidden}.uc-more .up-a img{width:58px;height:58px;image-rendering:pixelated}
.uc-more .up-c b{display:block;font:400 30px/1 "Jersey 10",monospace!important;color:#fbf6e8}.uc-more .up-c small{display:block;margin-top:4px;font:400 16px/1.25 VT323,monospace;color:#c9c2d6}
.uc-more .up-go{display:block;text-align:center;background:#f2c230;color:#1d1a2b;border:3px solid #000;box-shadow:0 4px 0 #000;font:400 26px/1 "Jersey 10",monospace!important;letter-spacing:1px;padding:12px 0 10px;text-decoration:none;text-transform:uppercase;transition:transform .12s ease,box-shadow .12s ease}
.uc-more .up-go:active{transform:translateY(3px);box-shadow:0 1px 0 #000}
.uc-more .up-more{font:400 15px/1 VT323,monospace;color:#9b93b3;letter-spacing:1px;margin:2px 0 8px}
.uc-more a.d .i{filter:saturate(.35) brightness(.75)}.uc-more a.d b.n{opacity:.6}.uc-more a.d em{color:#7ee08a}
#fb:not(.uc-rated) #fb-t,#fb:not(.uc-rated) #fb-send,#fb:not(.uc-rated) .uc-fbc{display:none!important}
#fb{background:#fbf6e8!important;color:#1d1a2b!important;border:3px solid #000!important;box-shadow:4px 4px 0 #000!important;padding:12px!important;display:grid!important;gap:9px!important;text-align:left;max-width:none!important;margin-left:0!important;margin-right:0!important;box-sizing:border-box;width:100%!important}
#fb .fb-q{margin:0!important;font:600 16px/1.25 Barlow,system-ui,sans-serif!important;color:#1d1a2b!important}
#fb .fb-q b{display:inline!important;font:inherit!important;color:inherit!important;margin:0!important}
#fb .r10-l{display:none!important}
#fb #r10 button{height:36px!important;background:#fff!important;color:#1d1a2b!important;border:2px solid #000!important;font:400 20px/1 "Jersey 10",monospace!important;padding:0!important;border-radius:0}
#fb #r10 button.on{background:#f2c230!important}
#fb .uc-fbc{margin:2px 0 -3px;font:600 15px/1.2 Barlow,system-ui,sans-serif;color:#1d1a2b}
#fb textarea{border:3px solid #000!important;background:#fff!important;color:#1d1a2b!important}
#fb .fb-ok{color:#2c8a3e!important}
#fb #fb-send{width:100%!important;justify-self:stretch!important}
.uc-more{background:rgba(10,8,26,.55);border:3px solid #000;padding:12px;margin-top:16px}
.uc-more h3{text-align:left!important;font-size:22px!important;margin-bottom:9px!important}
.uc-tidy .ek:not(.uc-open),.uc-tidy .ek-links,.uc-tidy .uc-ch small,.uc-tidy .uc-ch-go:not(.uc-sc){display:none!important}
.uc-tidy .uc-sc{margin-top:2px}.uc-tidy .uc-sc[aria-expanded="true"]{box-shadow:0 1px 0 #000;transform:translateY(3px)}
.ek-t[hidden]{display:none!important}
.uc-cols>div{display:flex;flex-direction:column;gap:12px;min-width:0}.uc-cols .uc-more{margin-top:0!important}.uc-cols{display:flex;flex-direction:column;gap:12px;width:100%}
/* desktop: the game across the full width on top, then two columns: result + sharing | Next + feedback */
@media (min-width:1100px){
.uc-cols{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:start}
.uc-tidy-page .wrap{grid-template-columns:1fr!important;grid-template-rows:none!important}.uc-tidy-page .wrap>*{grid-column:1/-1!important;grid-row:auto!important}
.uc-tidy-page .wrap>.panel{max-width:1100px;width:100%;justify-self:center;margin-top:18px}.uc-tidy-page .wrap>.hand{max-width:1100px;justify-self:center;width:100%}
#s-end.uc-tidy:not([hidden]){padding-left:0!important;align-items:center;max-width:1100px!important;width:100%!important;box-sizing:border-box;margin-left:auto;margin-right:auto}
#s-end.uc-tidy #ring2{position:relative!important;left:auto!important;top:auto!important;width:min(470px,58vh)!important;margin:0 auto}
#s-end.uc-tidy>*:not(#ring2){width:100%!important;max-width:1100px!important;align-self:center}
}
.ek-h{font:400 22px/1 "Jersey 10",monospace!important;letter-spacing:.04em!important;color:#f2c230!important}
.ek-t{font-family:"Jersey 10",monospace!important;font-size:20px!important}
.ek-tiles .ek-ch{grid-column:1/-1;flex-direction:row;min-height:62px;--ic:#f2c230}
.ek-ch::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'%3E%3Cpath fill='%231d1a2b' d='M0 3h4V1h1v1h1v1h1v2H6v1H5v1H4V5H0z'/%3E%3C/svg%3E")}
.uc-tidy #lb:not(.uc-open),.uc-tidy #recap:not(.uc-open){display:none!important}
.uc-tidy-page p.rules{display:none!important}
.uc-links{display:flex;justify-content:center;flex-wrap:wrap;gap:6px 20px;margin:12px 0 4px}
.uc-links button{display:inline-flex;align-items:center;gap:8px;background:none;border:0;padding:6px 4px;color:#fbf6e8;font:400 22px/1 "Jersey 10",monospace!important;text-decoration:underline;text-decoration-color:rgba(242,194,48,.7);text-underline-offset:4px;cursor:pointer;box-shadow:none;width:auto;min-height:0}
.uc-links button::before{content:'';width:20px;height:20px;flex:none;background-repeat:no-repeat;background-size:20px 20px;image-rendering:pixelated}
.uc-links button[aria-expanded="true"]{color:#f2c230}`;
  const track = (n, d) => { try { if (typeof window.track === 'function') window.track(n, d) } catch {} };
  function fill(el) {
    if (el.dataset.done) return; el.dataset.done = '1';
    const here = el.dataset.g, all = GAMES.filter(x => x.g !== here && (!x.from || today >= x.from));
    const up = UP.map(g => all.find(x => x.g === g)).find(x => x && !done(x.key)), list = all.filter(x => x !== up);
    const upHtml = up ? `<div class="up"><a class="up-c" href="${HOME}${up.g}.html" data-more="${up.g}" data-up="1"><span class="up-a" style="background:${ART[up.g][1]}"><img src="${ART[up.g][0]}" alt="" width="58" height="58" loading="lazy"></span><span><b>${up.name}</b><small>${LINE[up.g]}</small></span></a><a class="up-go" href="${HOME}${up.g}.html" data-more="${up.g}" data-up="1">${L('Play', 'Jugar', 'Jogar')} ${up.name} ▶</a></div><div class="up-more">${L('More from Horacio', 'Más de Horacio', 'Mais do Horacio')}</div>` : '';
    if (up) track('upnext_shown', { from: here, to: up.g });
    el.innerHTML = `<h3>${up ? L('Up next', 'Lo siguiente', 'A seguir') : L('Next', 'Lo siguiente', 'A seguir')}</h3>${upHtml}<div class="ml">${list.map(x => {
      const d = done(x.key);
      return `<a class="r ${x.g}${d ? ' d' : ''}" href="${HOME}${x.g}.html" data-more="${x.g}" aria-label="${x.name}${d ? ': ' + L('played today', 'jugado hoy', 'jogado hoje') : ''}"><span class="i" aria-hidden="true">${x.icon}</span><b class="n">${x.name}</b><em aria-hidden="true">${d ? '✓' : '▶'}</em></a>`
    }).join('')}</div>`;
    el.addEventListener('click', e => { const a = e.target.closest('a[data-more]'); if (a) track('more_games_click', { from: here, to: a.dataset.more, up: !!a.dataset.up }) });
    // the Archive row (endarch.js) goes first in the list
    const box = el.closest('#s-end,#panel,section') || document, arch = box.querySelector('.uc-arch');
    if (arch) el.querySelector('.ml').prepend(arch);
    tidy(box, here, el);
  }
  // one share button (the challenge link) and a row of small links under the result; ranking and answers open from there
  function tidy(box, here, more) {
    if (box === document || box.dataset.tidy) return; box.dataset.tidy = '1'; box.classList.add('uc-tidy');
    if (here === 'stablehand') document.body.classList.add('uc-tidy-page');
    const q = s => box.querySelector(s), links = q('.ek-links'), lb = q('#lb'), recap = q('#recap'), ans = q('#ans'), show = q('#show'), rk = q('#rklink'), img = q('#shareimg');
    if (!links) return;
    const row = document.createElement('div'); row.className = 'uc-links';
    const add = (text, fn, open, cls) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (cls) b.className = cls; if (open) b.setAttribute('aria-expanded', 'false'); b.onclick = () => fn(b); row.appendChild(b) };
    const toggle = (el, b, name) => { const on = !el.classList.contains('uc-open'); el.classList.toggle('uc-open', on); b.setAttribute('aria-expanded', on); if (on) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); track('end_link', { game: here, link: name, open: on }) };
    const past = /[?&]day=\d/.test(location.search); // a past day: today's ranking doesn't apply
    if (past) {}
    else if (lb) add(L('Ranking', 'Ranking', 'Ranking'), b => toggle(lb, b, 'ranking'), 1, 'ek-rk');
    else if (rk) add(L('Ranking', 'Ranking', 'Ranking'), () => { track('end_link', { game: here, link: 'ranking' }); location.href = rk.href }, 0, 'ek-rk');
    if (recap) add(L('Your answers', 'Tus respuestas', 'Suas respostas'), b => toggle(recap, b, 'answers'), 1, 'ek-ans');
    else if (ans && show) add(L('Your answers', 'Tus respuestas', 'Suas respostas'), b => { show.click(); b.setAttribute('aria-expanded', !ans.hidden); track('end_link', { game: here, link: 'answers', open: !ans.hidden }) }, 1, 'ek-ans');
    links.after(row);
    // "Share & challenge" opens the share cards (image, save, copy) with the challenge link as the first card
    const ek = q('.ek'), chal = q('#chal2');
    if (ek) {
      const go = document.createElement('button'); go.type = 'button'; go.className = 'uc-ch-go uc-sc'; go.setAttribute('aria-expanded', 'false');
      go.innerHTML = `<span>${L('Share & challenge', 'Compartir y retar', 'Compartilhar e desafiar')} ▶</span>`;
      go.onclick = () => { const on = !ek.classList.contains('uc-open'); ek.classList.toggle('uc-open', on); go.setAttribute('aria-expanded', on); track('end_link', { game: here, link: 'share', open: on }) };
      (chal || ek).after(go); go.after(ek);
      const tiles = ek.querySelector('.ek-tiles');
      if (tiles && chal) {
        const t = document.createElement('button'); t.type = 'button'; t.className = 'ek-t ek-ch'; t.textContent = L('Challenge a mate', 'Reta a un amigo', 'Desafie um amigo');
        t.onclick = () => { const o = chal.querySelector('.uc-ch-go:not(.uc-sc)'); if (!o) return; o.click(); const nm = chal.querySelector('.uc-ch-name:not([hidden])'); if (nm) nm.scrollIntoView({ behavior: 'smooth', block: 'center' }) };
        tiles.prepend(t);
        go.addEventListener('click', () => { t.hidden = !chal.querySelector('.uc-ch-go:not(.uc-sc)') });
      }
    }
    // two groups: result + sharing (left on desktop), Next + feedback (right); on phones they simply stack
    const first = q('.uc-sc') || row, fb = q('#fb');
    const cols = document.createElement('div'); cols.className = 'uc-cols'; const ca = document.createElement('div'), cb = document.createElement('div'); cols.append(ca, cb);
    first.before(cols);
    const over = q('.uc-taste-over'); if (over) cols.before(over); // the end of an Archive taste stays right under the result
    [q('.uc-sc'), ek, row, lb, recap, ans].forEach(x => { if (x) ca.appendChild(x) });
    [more, fb].forEach(x => { if (x) cb.appendChild(x) });
    // one ad at most (ads.js; never for members): in the left column under sharing when there are two columns; on a phone
    // right after the score, sharing and Next, above the feedback (where people still look, not at the very bottom)
    if (window.UCAds && UCAds.on) { const two = getComputedStyle(cols).display === 'grid', sl = UCAds.slot('end-' + here);
      const o = { spot: 'end-' + here };
      if (two) UCAds.box(ca, sl, 'uc-ad-end', null, o); else UCAds.box(cb, sl, 'uc-ad-end', fb && fb.parentNode === cb ? fb : null, o); if (two) UCAds.rail({ col: cols, slot: UCAds.slot('rail-ends'), spot: 'rail-ends' }) }
    // what opens from the links sits right under them
    [lb, recap].forEach(x => { if (x) row.after(x) });
  }
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const scan = () => document.querySelectorAll('.uc-more:not([data-done])').forEach(fill);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  // feedback: the comment box opens once a rating is picked
  document.addEventListener('click', e => {
    const b = e.target.closest('#r10 [data-r]'); if (!b) return; const f = b.closest('#fb'); if (!f) return;
    f.classList.add('uc-rated');
    const t = f.querySelector('#fb-t');
    if (t && !f.querySelector('.uc-fbc')) t.insertAdjacentHTML('beforebegin', `<p class="uc-fbc">${L('Add a comment?', '¿Añades un comentario?', 'Quer deixar um comentário?')}</p>`);
  }, true);
})();
