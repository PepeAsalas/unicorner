/* "More from Horacio": picture tiles for the other Horacio games, under each game (rosco, millon, stablehand).
   Fills <div class="uc-more" data-g="rosco">, leaving out the game you're on. A tile shows "✓ Played today" once
   that game's state for today is finished. In or Out joins on its launch day. */
(() => {
  const P = location.pathname, PT = P.startsWith('/pt/'), ES = P.startsWith('/es/'), L = (en, es, pt) => PT ? pt : ES ? es : en;
  const HOME = PT ? '/pt/' : ES ? '/es/' : '/';
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const done = k => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return !!(v && v.done) } catch { return false } };
  const GAMES = [
    { g: 'rosco', name: 'Rosco', tag: L('A to Z against the clock', 'De la A a la Z contra el reloj', 'De A a Z contra o relógio'), key: 'uc-rosco-v3-' + today },
    { g: 'millon', name: L('Millions', 'Millones', 'Milhões'), tag: L('Keep your million', 'Conserva tu millón', 'Segure seu milhão'), key: 'millon-' + today },
    { g: 'stablehand', name: L('Stable Hand', 'Mano de Cuadra', 'Stable Hand'), tag: L('Football blackjack', 'Blackjack futbolero', 'Blackjack do futebol'), key: 'uc-rb-' + today },
    { g: 'inout', name: L('In or Out', 'Dentro o Fuera', 'Dentro ou Fora'), tag: L('Who gets past the door?', '¿Quién pasa la puerta?', 'Quem passa pela porta?'), key: 'uc-inout-' + today, from: '2026-12-26' },
  ];
  const CSS = `.uc-more{max-width:640px;margin:40px auto 0;width:100%;box-sizing:border-box}
.uc-more h3{margin:0 0 12px;text-align:center;font:400 26px/1 "Jersey 10",monospace!important;color:#f2c230;letter-spacing:.03em;text-shadow:2px 2px 0 #000}
.uc-more .mg{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px}
.uc-more a.t{display:block;text-decoration:none;color:#fbf6e8;background:#14102a;border:3px solid #000;box-shadow:4px 4px 0 #000;overflow:hidden;transition:transform .16s cubic-bezier(.23,1,.32,1),box-shadow .16s cubic-bezier(.23,1,.32,1)}
.uc-more a.t:active{transform:translate(2px,2px);box-shadow:2px 2px 0 #000}
@media (hover:hover){.uc-more a.t:hover{transform:translate(-2px,-2px);box-shadow:6px 6px 0 #000,0 0 0 3px #f2c230}}
.uc-more .im{display:block;width:100%;aspect-ratio:16/10;background:#0b0820 center/cover no-repeat;border-bottom:3px solid #000}
.uc-more .b{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 11px 10px}
.uc-more .n{display:block;font:400 22px/1 "Jersey 10",monospace!important;color:#fbf6e8}
.uc-more small{display:block;margin-top:3px;font:500 13px/1.25 Barlow,system-ui,sans-serif;color:rgba(251,246,232,.65)}
.uc-more em{flex:none;display:grid;place-items:center;width:30px;height:30px;font:400 18px/1 "Jersey 10",monospace!important;font-style:normal;background:#f2c230;color:#1d1a2b;border:2px solid #000}
.uc-more a.t.d small{color:#7ee08a}.uc-more a.t.d em{background:#2a2442;color:#7ee08a}
.uc-more a.t.d .im{filter:saturate(.5) brightness(.75)}`;
  function fill(el) {
    if (el.dataset.done) return; el.dataset.done = '1';
    const here = el.dataset.g, list = GAMES.filter(x => x.g !== here && (!x.from || today >= x.from));
    el.innerHTML = `<h3>${L('More from Horacio', 'Más de Horacio', 'Mais do Horacio')}</h3><div class="mg">${list.map(x => {
      const d = done(x.key);
      return `<a class="t${d ? ' d' : ''}" href="${HOME}${x.g}.html" data-more="${x.g}" aria-label="${x.name}: ${d ? L('played today', 'jugado hoy', 'jogado hoje') : x.tag}"><span class="im" style="background-image:url(/bg/more-${x.g}.webp)"></span><span class="b"><span><span class="n">${x.name}</span><small>${d ? '✓ ' + L('Played today', 'Jugado hoy', 'Jogado hoje') : x.tag}</small></span><em aria-hidden="true">${d ? '✓' : '▶'}</em></span></a>`
    }).join('')}</div>`;
    el.addEventListener('click', e => { const a = e.target.closest('a[data-more]'); if (a) try { if (typeof window.track === 'function') window.track('more_games_click', { from: here, to: a.dataset.more }) } catch {} });
  }
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const scan = () => document.querySelectorAll('.uc-more:not([data-done])').forEach(fill);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
})();
