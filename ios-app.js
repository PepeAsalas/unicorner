// Only inside the iPhone app (the app sets window.UC_IOS_APP before any page script runs). App Store review asks for:
// 1. no third-party trademarks in the app: "FIFA" is left out of the text shown (the facts stay the same)
// 2. users agree to the terms (no tolerance for objectionable content or abusive users) before they sign in
(function () {
  if (!(window.UC_IOS_APP || /UnicornerIOS/.test(navigator.userAgent))) return;
  const R = [
    [/FIFA men's Player of the Year/g, "men's World Player of the Year"], [/FIFA World Player/g, 'World Player'],
    [/premio FIFA al mejor jugador del año/g, 'premio al mejor jugador del mundo'], [/premio FIFA/g, 'premio'],
    [/Melhor Jogador da FIFA/g, 'Melhor Jogador do Mundo'], [/Bola de Ouro FIFA/g, 'Bola de Ouro'],
    [/\b(da|de la|del|de) FIFA\b/g, '$1 mundo'], [/\bFIFA\s+/g, ''], [/\s+FIFA\b/g, ''], [/\bFIFA\b/g, '']];
  const fix = t => { if (!t || t.indexOf('FIFA') < 0) return t; for (const [a, b] of R) t = t.replace(a, b); return t };
  const walk = root => {
    if (root.nodeType === 3) { const v = fix(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; return }
    if (root.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA)$/.test(root.nodeName)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { if (n.parentNode && /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) continue; const v = fix(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v }
    root.querySelectorAll && root.querySelectorAll('[placeholder*="FIFA"],[title*="FIFA"],[aria-label*="FIFA"]').forEach(el => ['placeholder', 'title', 'aria-label'].forEach(k => { if (el.hasAttribute(k)) el.setAttribute(k, fix(el.getAttribute(k))) }));
    if (root.nodeType === 1) eula(root);
  };
  // the terms box on every sign-in form (any form that asks for an email)
  const lang = (document.documentElement.lang || 'en').slice(0, 2);
  const T = { en: ['I agree to the', 'Terms of Use', 'No tolerance for objectionable content or abusive users.', 'Please agree to the Terms of Use first.'],
    es: ['Acepto las', 'Condiciones de uso', 'Tolerancia cero con el contenido ofensivo y los usuarios abusivos.', 'Acepta primero las Condiciones de uso.'],
    pt: ['Aceito os', 'Termos de uso', 'Tolerância zero com conteúdo ofensivo e usuários abusivos.', 'Aceite os Termos de uso primeiro.'] }[lang] || null;
  const t = T || ['I agree to the', 'Terms of Use', 'No tolerance for objectionable content or abusive users.', 'Please agree to the Terms of Use first.'];
  function eula(root) {
    const forms = root.matches && root.matches('form') ? [root] : root.querySelectorAll ? [...root.querySelectorAll('form')] : [];
    for (const f of forms) {
      if (f.dataset.eula || !f.querySelector('input[type=email]')) continue; f.dataset.eula = '1';
      const l = document.createElement('label'); l.className = 'uc-eula';
      l.innerHTML = `<input type="checkbox" name="uc-eula"> <span>${t[0]} <a href="/terms.html#community" target="_blank">${t[1]}</a>. ${t[2]}</span>`;
      const btn = f.querySelector('button[type=submit],button:not([type])'); (btn && btn.parentNode === f ? f.insertBefore(l, btn) : f.appendChild(l));
      try { if (localStorage.getItem('uc-eula') === '1') l.querySelector('input').checked = true } catch {}
      l.querySelector('input').addEventListener('change', e => { try { localStorage.setItem('uc-eula', e.target.checked ? '1' : '0') } catch {} });
    }
  }
  // a form with the box unticked doesn't send (checked before the form's own handler runs)
  document.addEventListener('submit', e => {
    const f = e.target, c = f && f.querySelector && f.querySelector('input[name=uc-eula]');
    if (c && !c.checked) { e.preventDefault(); e.stopImmediatePropagation(); const l = c.closest('.uc-eula'); l.classList.add('uc-eula-no'); l.title = t[3]; c.focus(); setTimeout(() => l.classList.remove('uc-eula-no'), 1600) }
  }, true);
  const css = document.createElement('style');
  css.textContent = '.uc-eula{display:flex;gap:8px;align-items:flex-start;margin:10px 0;font:500 13px/1.35 system-ui,sans-serif;color:inherit;text-align:left;cursor:pointer}.uc-eula input{width:20px;height:20px;flex:none;margin:0;accent-color:#f2c230}.uc-eula a{color:inherit!important;text-decoration:underline}.uc-eula-no{outline:3px solid #ff5a4e;outline-offset:3px}';
  const start = () => { document.head.appendChild(css); walk(document.body); new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') walk(m.target); else m.addedNodes.forEach(walk) } }).observe(document.body, { childList: true, subtree: true, characterData: true }) };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  document.title = fix(document.title);
})();
