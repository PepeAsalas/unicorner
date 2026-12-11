/* End-of-game Archive card for the daily games (rosco, millon, stablehand, inout).
   Fills any <div class="uc-arch" data-g="rosco" data-first="2026-10-30"> when it shows up on the page:
   - not a member, free past day still unused: "Play a past Rosco free" -> claims yesterday as the free day and opens it
   - not a member, free day already used: "Unlock the Archive" -> the Archive hub on the home page
   - member: "Play the day before" -> the previous day of this game, plus a link to the whole Archive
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
  const CSS = `.uc-arch{margin:14px auto 0;max-width:460px;width:100%;box-sizing:border-box;background:#14102a;border:3px solid #000;box-shadow:0 0 0 3px #f2c230,5px 5px 0 3px #000;padding:14px 16px;text-align:center;color:#fbf6e8;font:500 16px/1.35 Barlow,system-ui,sans-serif}
.uc-arch:empty{display:none}.uc-arch b.t{display:block;font:400 26px/1 "Jersey 10",monospace!important;color:#f2c230;letter-spacing:.02em;margin-bottom:4px}
.uc-arch p{margin:0 0 10px;color:rgba(251,246,232,.85);font:500 16px/1.35 Barlow,system-ui,sans-serif}.uc-arch a.go{display:block;background:#f2c230;color:#1d1a2b;border:3px solid #000;box-shadow:0 4px 0 #000;padding:11px 12px 9px;font:400 24px/1 "Jersey 10",monospace!important;text-decoration:none;transition:transform .12s cubic-bezier(.23,1,.32,1)}
.uc-arch a.go:active{transform:translateY(2px)}.uc-arch a.sm{display:inline-block;margin-top:8px;color:#f2c230;font-size:14px}`;
  const track = (n, d) => { try { if (typeof window.track === 'function') window.track(n, d) } catch {} };

  function fill(el) {
    if (el.dataset.done) return; el.dataset.done = '1';
    const g = el.dataset.g, first = el.dataset.first || '2026-01-01', page = `${HOME}${g}.html`;
    if (!NAME[g]) return;
    const q = new URLSearchParams(location.search).get('day'), cur = /^\d{4}-\d{2}-\d{2}$/.test(q || '') && q < today ? q : today;
    const member = ls('uc-inf-sub') === '1', taste = ls('uc-taste-' + g), [name, aPast] = NAME[g];
    const yest = prev(today), before = prev(cur);
    let h;
    if (member) {
      if (before < first) h = `<b class="t">${L('The Archive', 'El Archivo', 'O Arquivo')}</b><p>${L(`That's the very first ${name}. Every other game is in the Archive.`, `Es el primer ${name}. El resto de juegos están en el Archivo.`, `Esse é o primeiro ${name}. Os outros jogos estão no Arquivo.`)}</p><a class="go" href="${HOME}?inf=open">${L('Open the Archive', 'Abrir el Archivo', 'Abrir o Arquivo')} ▶</a>`;
      else h = `<b class="t">${L('Keep going?', '¿Sigues?', 'Continuar?')}</b><p>${L(`Every past ${name} is in your Archive.`, `Todos los ${name} anteriores están en tu Archivo.`, `Todos os ${name} anteriores estão no seu Arquivo.`)}</p><a class="go" data-arch="member" href="${page}?day=${before}">${L('Play the day before', 'Jugar el día anterior', 'Jogar o dia anterior')} ▶</a><a class="sm" href="${HOME}?inf=open">${L('Open the whole Archive', 'Abrir todo el Archivo', 'Abrir o Arquivo inteiro')}</a>`;
    } else if (!taste && yest >= first) {
      h = `<b class="t">${L('Want to play other days?', '¿Quieres jugar otros días?', 'Quer jogar outros dias?')}</b><p>${L(`Every past day is in the Archive. Your first one is on us.`, `Todos los días anteriores están en el Archivo. El primero corre de nuestra cuenta.`, `Todos os dias anteriores estão no Arquivo. O primeiro é por nossa conta.`)}</p><a class="go" data-arch="free" data-d="${yest}" href="${page}?day=${yest}">${L(`Play ${aPast} free`, `Juega ${aPast} gratis`, `Jogue ${aPast} grátis`)} ▶</a>`;
    } else if (!taste) {
      h = '';
    } else {
      const justFree = cur === taste;
      h = `<b class="t">${justFree ? L("That was your free one", 'Ese era tu día gratis', 'Esse foi o seu grátis') : L('Want to play other days?', '¿Quieres jugar otros días?', 'Quer jogar outros dias?')}</b><p>${L(`Unlock the Archive and play every past ${name}, plus the other games.`, `Desbloquea el Archivo y juega todos los ${name} anteriores, y los demás juegos.`, `Desbloqueie o Arquivo e jogue todos os ${name} anteriores, e os outros jogos.`)}</p><a class="go" data-arch="unlock" href="${HOME}?inf=open">${L('Unlock the Archive', 'Desbloquear el Archivo', 'Desbloquear o Arquivo')} ▶</a>`;
    }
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
