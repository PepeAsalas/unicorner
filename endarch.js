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
  const CSS = `.uc-arch{display:block}.uc-arch:empty{display:none}
.uc-more a.r.ar .i{background:#2a2350}.uc-more a.r.ar .i .t{font:700 30px/1 Barlow,system-ui,sans-serif!important;color:#f2c230}`;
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
    const before = prev(cur);
    let h;
    const row = (state, href, text, d) => `<a class="r ar" data-arch="${state}"${d ? ` data-d="${d}"` : ''} href="${href}"><span class="i" aria-hidden="true"><span class="t">∞</span></span><b class="n">${text}</b><em aria-hidden="true">▶</em></a>`;
    if (member) h = before < first ? row('member', `${HOME}?inf=open`, L('The Archive', 'El Archivo', 'O Arquivo'))
      : row('member', `${page}?day=${before}`, L('The day before', 'El día anterior', 'O dia anterior'));
    else if (!taste && yest >= first) h = row('free', `${page}?day=${yest}`, L('Past day archive', 'Archivo de días anteriores', 'Arquivo de dias anteriores'), yest);
    else if (!taste) h = '';
    else h = row('unlock', `${HOME}?inf=open`, L('Past day archive', 'Archivo de días anteriores', 'Arquivo de dias anteriores'));
    el.innerHTML = h;
    if (h) track('archive_endcard', { game: g, state: member ? 'member' : taste ? 'unlock' : 'free' });
    el.addEventListener('click', e => {
      const a = e.target.closest('a[data-arch]'); if (!a) return;
      if (a.dataset.arch === 'free') { try { if (!localStorage.getItem('uc-taste-' + g)) localStorage.setItem('uc-taste-' + g, a.dataset.d) } catch {} }
      track('archive_endcard_click', { game: g, state: a.dataset.arch });
    });
  }
  const scan = () => document.querySelectorAll('.uc-arch:not([data-done])').forEach(fill);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  scan(); new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
})();
