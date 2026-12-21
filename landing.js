/* Where new visits land. When a visit arrives from another site (Google, Bing, a link), the page it lands on records one
   'landing' event: the page, the referring site's name (never the full address) and the language. Game events carry the
   same visitor id, so supabase/seo_landing.sql can show, per landing page, how many of those visitors went on to play.
   add_gtag.py puts this script on every page.
   Consent: nothing is stored or sent until the consent message (Google's, the one the ads use) says so. Where it applies
   (Europe), it needs consent to store on the device (purpose 1) and to measure content (purpose 8); where it doesn't, the
   event goes. Without any answer from the consent message, it only goes outside Europe (by the device's time zone).
   Once per visit: a reload or a second page doesn't send it again. Members are left out (the report skips them anyway). */
(() => {
  try {
    if (sessionStorage.getItem('uc-landed') || localStorage.getItem('uc-inf-sub') === '1') return;
    let ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : '' } catch {}
    if (!ref || /(^|\.)unicornergame\.lol$/.test(ref)) return;   // only visits from outside the site
    let done = false;
    const send = () => {
      if (done) return; done = true;
      try {
        if (sessionStorage.getItem('uc-landed')) return;
        sessionStorage.setItem('uc-landed', '1');
        let v = localStorage.getItem('uc-visitor');
        if (!v) { v = crypto.randomUUID ? crypto.randomUUID() : 'v_' + Date.now().toString(36) + Math.random().toString(36).slice(2); localStorage.setItem('uc-visitor', v) }
        const p = location.pathname, lang = p.startsWith('/es/') ? 'es' : p.startsWith('/pt/') ? 'pt' : 'en';
        const SB = 'https://yujhjepukzdahsppntua.supabase.co', K = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1amhqZXB1a3pkYWhzcHBudHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2NDMzNDcsImV4cCI6MjEwNTIxOTM0N30.YIOdtL7tJnNLPFPy19QuXe6w3Dcnz6Xedw0tFGdV_CE';
        fetch(SB + '/rest/v1/events', { method: 'POST', keepalive: true,
          headers: { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
          body: JSON.stringify({ name: 'landing', visitor: v, seconds: 0, event_version: 2,
            game_day: new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' }),
            data: { path: p, ref, language: lang } }) }).catch(() => {});
      } catch {}
    };
    const stop = () => { done = true };
    const allowed = d => {
      if (!d.gdprApplies) return true;
      const c = (o, k) => !!(o && o.consents && o.consents[k]), li = (o, k) => !!(o && o.legitimateInterests && o.legitimateInterests[k]);
      const pu = d.purpose, pb = d.publisher;
      return (c(pu, 1) || c(pb, 1)) && (c(pu, 8) || c(pb, 8) || li(pu, 8) || li(pb, 8));
    };
    const listen = () => window.__tcfapi('addEventListener', 2, (d, ok) => {
      if (!ok || !d || done) return;
      if (d.eventStatus === 'tcloaded' || d.eventStatus === 'useractioncomplete') {   // 'cmpuishown': wait for the answer
        allowed(d) ? send() : stop();
        try { window.__tcfapi('removeEventListener', 2, () => {}, d.listenerId) } catch {}
      }
    });
    // the consent message comes with the ads script, so it can take a few seconds to appear
    let tries = 0;
    const wait = () => {
      if (done) return;
      if (typeof window.__tcfapi === 'function') return listen();
      if (++tries < 40) return setTimeout(wait, 250);
      // no consent message on this page (no ads here, or an ad blocker): only outside Europe
      const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
      (/^Europe\//.test(tz) || /^(Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe)|Africa\/Ceuta|Asia\/(Nicosia|Famagusta)|Arctic\/Longyearbyen)$/.test(tz)) || !tz ? stop() : send();
    };
    wait();
  } catch {}
})();
