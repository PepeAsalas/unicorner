/* Where new visits land. When a visit arrives from another site (Google, Bing, a link), the first page records one
   'landing' event: the page, the referring site's name (never the full address) and the language. Game events carry the
   same visitor id, so supabase/seo_landing.sql can show, per landing page, how many of those visitors went on to play.
   add_gtag.py puts this script on every page. */
(() => {
  try {
    if (sessionStorage.getItem('uc-landed')) return;
    sessionStorage.setItem('uc-landed', '1');
    let ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : '' } catch {}
    if (!ref || /(^|\.)unicornergame\.lol$/.test(ref) || /^android-app:/.test(document.referrer)) return;   // only visits from outside
    let v = localStorage.getItem('uc-visitor');
    if (!v) { v = crypto.randomUUID ? crypto.randomUUID() : 'v_' + Date.now().toString(36) + Math.random().toString(36).slice(2); localStorage.setItem('uc-visitor', v) }
    const p = location.pathname, lang = p.startsWith('/es/') ? 'es' : p.startsWith('/pt/') ? 'pt' : 'en';
    const SB = 'https://yujhjepukzdahsppntua.supabase.co', K = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1amhqZXB1a3pkYWhzcHBudHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2NDMzNDcsImV4cCI6MjEwNTIxOTM0N30.YIOdtL7tJnNLPFPy19QuXe6w3Dcnz6Xedw0tFGdV_CE';
    fetch(SB + '/rest/v1/events', { method: 'POST', keepalive: true,
      headers: { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ name: 'landing', visitor: v, seconds: 0, event_version: 2,
        game_day: new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' }),
        data: { path: p, ref, language: lang, member: localStorage.getItem('uc-inf-sub') === '1' } }) }).catch(() => {});
  } catch {}
})();
