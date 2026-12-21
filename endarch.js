/* End-of-game Archive row for the daily games (rosco, millon, stablehand, inout).
   Fills any <div class="uc-arch" data-g="rosco" data-first="2026-10-30"> with one row; moregames.js moves it to the top
   of the "Next" list, under the result:
   - not a member, free past day still unused: "Past day archive" -> claims the latest past day you haven't played as the free day and opens it
   - not a member, free day already used: "Past day archive" -> the Archive hub on the home page (where it unlocks)
   - member: "The day before" -> the previous day of this game
   The game pages let a past day through when you're a member or it's your free day (localStorage uc-taste-<game>). */
(() => {
  const P = location.pathname, PT = P.startsWith('/pt/'), ES = P.startsWith('/es/'), L = (en, es, pt) => PT ? pt : ES ? es : en;
  const HOME = PT ? '/pt/' : ES ? '/es/' : '/';
  const ls = k => { try { return localStorage.getItem(k) } catch { return null } };
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const prev = d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10) };
  const NAME = {
    rosco: [L('Rosco', 'Rosco', 'Rosco'), L('a past Rosco', 'un Rosco anterior', 'um Rosco anterior')],
    millon: [L('Millions', 'Millones', 'Milhões'), L('a past Millions', 'una partida de Millones anterior', 'uma partida de Milhões anterior')],
    stablehand: [L('Stable Hand', 'Mano de Cuadra', 'Stable Hand'), L('a past Stable Hand', 'una Mano de Cuadra anterior', 'um Stable Hand anterior')],
    inout: [L('In or Out', 'Dentro o Fuera', 'Dentro ou Fora'), L('a past In or Out', 'un Dentro o Fuera anterior', 'um Dentro ou Fora anterior')],
  };
const INF = `<svg viewBox="0 0 9 5" width="30" height="17" shape-rendering="crispEdges" aria-hidden="true"><path fill="#f2c230" d="M1 0h2v1H1zM6 0h2v1H6zM0 1h1v3H0zM3 1h1v1H3zM5 1h1v1H5zM8 1h1v3H8zM4 2h1v1H4zM3 3h1v1H3zM5 3h1v1H5zM1 4h2v1H1zM6 4h2v1H6z"/></svg>`;
  // each game's Archive teaser: one fixed past day, the best rated by players (feedback ratings, Nov-Dec 2026)
  const TEASER = { rosco: '2026-12-01', millon: '2026-11-24', stablehand: '2026-11-15', inout: '2026-12-18' };   // In or Out opened on 21 Dec with five past nights (from 16 Dec) in the Archive
  const CSS = `.uc-arch{display:block}.uc-arch:empty{display:none}
.uc-more a.r.ar .i{background:#2a2350}.uc-more a.r.ar .i svg{display:block;filter:drop-shadow(1px 1px 0 #000)}
.uc-archbar{display:flex;align-items:center;gap:10px;margin:0 0 12px;padding:8px 12px;background:#0b0728;border:3px solid #5ef0ff;box-shadow:0 0 12px rgba(94,240,255,.45),4px 4px 0 #000;color:#fbf6e8;text-decoration:none;box-sizing:border-box;width:100%}
.uc-archbar b{font:400 22px/1 "Jersey 10",monospace;color:#5ef0ff;letter-spacing:.04em}.uc-archbar span{font:400 18px/1 "VT323",monospace;color:#e9dfc2}
.uc-taste-over{margin:14px 0 4px;padding:14px 14px 16px;text-align:center;background:#0b0728;border:3px solid #5ef0ff;box-shadow:0 0 14px rgba(94,240,255,.45),5px 5px 0 #000;color:#fbf6e8}
.uc-taste-over .e{display:block;font:400 16px/1.1 "VT323",monospace;letter-spacing:.08em;color:#5ef0ff}
.uc-taste-over b{display:block;margin:6px 0 4px;font:400 30px/1 "Jersey 10",monospace;color:#fbf6e8}
.uc-taste-over p{margin:0 0 12px;font:500 15px/1.3 Barlow,system-ui,sans-serif;color:rgba(251,246,232,.8)}
.uc-taste-over a{display:block;background:#f2c230;color:#1d1a2b;border:3px solid #000;box-shadow:0 4px 0 #000;padding:11px 0 9px;font:400 24px/1 "Jersey 10",monospace;text-decoration:none}
.uc-galaxy{position:fixed;inset:0;z-index:5;pointer-events:none;
 background:radial-gradient(1.4px 1.4px at 12% 18%,#fff 60%,transparent),radial-gradient(1px 1px at 68% 9%,#cfe9ff 60%,transparent),radial-gradient(1.6px 1.6px at 86% 34%,#fff 60%,transparent),radial-gradient(1px 1px at 33% 52%,#5ef0ff 60%,transparent),radial-gradient(1.3px 1.3px at 6% 74%,#fff 60%,transparent),radial-gradient(1px 1px at 54% 81%,#d9c2ff 60%,transparent),radial-gradient(1.5px 1.5px at 92% 88%,#fff 60%,transparent),radial-gradient(1px 1px at 44% 26%,#fff 60%,transparent),
  radial-gradient(ellipse at 50% 45%,transparent 66%,rgba(52,18,110,.24) 100%),linear-gradient(rgba(44,16,100,.05),rgba(44,16,100,.05));
 box-shadow:inset 0 0 0 2px rgba(94,240,255,.35),inset 0 0 28px rgba(94,240,255,.1);animation:ucTw 4s ease-in-out infinite alternate}
@keyframes ucTw{from{opacity:.85}to{opacity:1}}@media (prefers-reduced-motion:reduce){.uc-galaxy{animation:none}}
.uc-lock{box-sizing:border-box;width:100%;max-width:420px;margin:14px auto;padding:16px 16px 14px;text-align:center;background:#0b0728;border:3px solid #5ef0ff;box-shadow:0 0 14px rgba(94,240,255,.4),4px 4px 0 #000;color:#fbf6e8}
.uc-lock .e{display:block;font:400 15px/1 "VT323",monospace;letter-spacing:.14em;color:#5ef0ff}.uc-lock b{display:block;margin:6px 0 12px;font:400 26px/1.05 "Jersey 10",monospace;color:#fff}
.uc-lock a{display:block;background:#f2c230;color:#1d1a2b;border:3px solid #000;box-shadow:0 4px 0 #000;padding:11px 0 9px;font:400 24px/1 "Jersey 10",monospace;text-decoration:none;transition:transform .12s}.uc-lock a:active{transform:translateY(2px)}
.uc-archbar em{margin-left:auto;font:400 18px/1 "Jersey 10",monospace;font-style:normal;color:#f2c230;white-space:nowrap}`;
  const track = (n, d) => { try { if (typeof window.track === 'function') window.track(n, d) } catch {} };

  function fill(el) {
    if (el.dataset.done) return; el.dataset.done = '1';
    const g = el.dataset.g, first = el.dataset.first || '2026-01-01', page = `${HOME}${g}.html`;
    if (!NAME[g]) return;
    const q = new URLSearchParams(location.search).get('day'), cur = /^\d{4}-\d{2}-\d{2}$/.test(q || '') && q < today ? q : today;
    const member = ls('uc-inf-sub') === '1', taste = ls('uc-taste-' + g), [name, aPast] = NAME[g];
    // the free day: the latest past day you haven't finished (yesterday is often one you played as the daily)
    const KEY = { rosco: d => 'uc-rosco-v3-' + d, millon: d => 'millon-' + d + (d === '2026-11-03' ? '-r1' : ''), stablehand: d => 'uc-rb-' + d, inout: d => 'uc-inout-' + d }[g];
    const played = d => [KEY(d), KEY(d) + '-prev'].some(k => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return !!(v && v.done) } catch { return false } });
    let yest = prev(today); for (let i = 0; i < 90 && yest >= first && played(yest); i++) yest = prev(yest);
    const before = prev(cur), T = TEASER[g];
    let h;
    const row = (state, href, text, d) => `<a class="r ar" data-arch="${state}"${d ? ` data-d="${d}"` : ''} href="${href}"><span class="i" aria-hidden="true">${INF}</span><b class="n">${text}</b><em aria-hidden="true">▶</em></a>`;
    if (member) h = before < first ? row('member', `${HOME}?inf=open`, L('The Archive', 'El Archivo', 'O Arquivo'))
      : row('member', `${page}?day=${before}`, L('The day before', 'El día anterior', 'O dia anterior'));
    // not a member (freemium): the first time it opens a past game straight away; once the taste is used, the paywall
    // not a member: the game's teaser, always the same past day (like the Daily 5's 5 teaser questions), once a day;
    // played today -> the paywall
    else if (T && T < today && !(ls('uc-taste-' + g + '-on') === today && played(T))) h = row('free', `${page}?day=${T}`, L('Past day archive', 'Archivo de días anteriores', 'Arquivo de dias anteriores'), T);
    else h = row('wall', `${HOME}?inf=wall`, L('Past day archive', 'Archivo de días anteriores', 'Arquivo de dias anteriores'));
    el.innerHTML = h;
    // the end of the taste: take it away and offer it back (loss aversion), right under the result
    if (!member && cur !== today && !document.querySelector('.uc-taste-over')) {
      const box = el.closest('#s-end,#panel,section') || document, anchor = box.querySelector('#chal2');
      const card = `<div class="uc-taste-over"><span class="e">${L('THAT WAS YOUR TASTE OF THE ARCHIVE', 'ESA ERA TU PRUEBA DEL ARCHIVO', 'ESSA FOI SUA AMOSTRA DO ARQUIVO')}</span><b>${L(`Keep every past ${name}`, `Quédate con todos los ${name} anteriores`, `Fique com todos os ${name} anteriores`)}</b><p>${L('And every past day of every other game.', 'Y todos los días anteriores de los demás juegos.', 'E todos os dias anteriores dos outros jogos.')}</p><a href="${HOME}?inf=wall" data-arch="tasteover">${L('Keep playing', 'Seguir jugando', 'Continuar jogando')} ▶</a></div>`;
      const cols = box.querySelector('.uc-cols');
      if (cols) cols.insertAdjacentHTML('beforebegin', card); else if (anchor) anchor.insertAdjacentHTML('afterend', card);
    }
    if (h) track('archive_endcard', { game: g, state: member ? 'member' : taste ? 'wall' : 'free' });
    el.addEventListener('click', e => {
      const a = e.target.closest('a[data-arch]'); if (!a) return;
      // the teaser: let the game page through, and a fresh game once a day (yesterday's result is cleared)
      // decided on the tap (the row is drawn before the game is played): teaser already played today -> the paywall
      if (a.dataset.arch === 'free' && ls('uc-taste-' + g + '-on') === today && played(a.dataset.d)) { e.preventDefault(); track('archive_endcard_click', { game: g, state: 'wall' }); location.href = `${HOME}?inf=wall`; return }
      if (a.dataset.arch === 'free') { try { localStorage.setItem('uc-taste-' + g, a.dataset.d); if (ls('uc-taste-' + g + '-on') !== today) { localStorage.removeItem(KEY(a.dataset.d)); localStorage.removeItem(KEY(a.dataset.d) + '-prev'); localStorage.setItem('uc-taste-' + g + '-on', today) } } catch {} }
      track('archive_endcard_click', { game: g, state: a.dataset.arch });
    });
  }
  const scan = () => document.querySelectorAll('.uc-arch:not([data-done])').forEach(fill);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  // a past day: a clear Archive bar at the top, with the way back
  const pd = new URLSearchParams(location.search).get('day');
  if (/^\d{4}-\d{2}-\d{2}$/.test(pd || '') && pd < today) {
    const bar = () => {
      const host = document.querySelector('main') || document.querySelector('.wrap'); if (!host || document.querySelector('.uc-archbar')) return;
      const d = new Date(pd + 'T12:00:00Z').toLocaleDateString(PT ? 'pt-BR' : ES ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
      document.body.insertAdjacentHTML('beforeend', '<div class="uc-galaxy" aria-hidden="true"></div>'); document.body.classList.add('uc-archive');
      const html = `<a class="uc-archbar" href="${HOME}?inf=open">${INF}<b>${L('THE ARCHIVE', 'EL ARCHIVO', 'O ARQUIVO')}</b><span>${d}</span><em>◀ ${L('Archive', 'Archivo', 'Arquivo')}</em></a>`;
      // a grid page (Stable Hand on desktop) places its blocks on numbered rows: a bar inside it would shift every row,
      // so there it sits just above the page instead, lined up with it
      if (/grid/.test(getComputedStyle(host).display)) {
        host.insertAdjacentHTML('beforebegin', html);
        const b = host.previousElementSibling, fit = () => { const r = host.getBoundingClientRect(), cs = getComputedStyle(host); b.style.width = (r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) + 'px'; b.style.marginLeft = (r.left + parseFloat(cs.paddingLeft) + scrollX) + 'px'; b.style.marginTop = '12px'; b.style.position = 'relative'; b.style.zIndex = '6' };
        fit(); addEventListener('resize', fit);
      } else host.insertAdjacentHTML('afterbegin', html);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bar); else bar();
  }
  scan(); new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
})();
