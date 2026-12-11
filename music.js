/* Background music on the game pages (rosco, millon, stablehand, inout), so it keeps playing after the home page.
   - Volume: the music slider from the home page (localStorage 'uc-volume'; 10% the first time).
   - The page's speaker button ('unicorner-sound' off) silences it too.
   - Carries on where it left off on the previous page (sessionStorage 'uc-bgm-t').
   - iPhones ignore an audio element's volume, so the sound goes through a Web Audio gain node, which they respect.
   - Browsers only allow sound after a tap, so it starts on the first tap or key press. */
(() => {
  const SRC = '/audio/music.mp3', LEVEL = 0.6; // same mix as the home page: slider value x 0.6
  const ls = k => { try { return localStorage.getItem(k) } catch { return null } };
  const music = () => { try { const v = JSON.parse(ls('uc-volume') || 'null'); return v && typeof v === 'object' ? Math.min(1, Math.max(0, +v.music || 0)) : 0.1 } catch { return 0.1 } };
  const on = () => ls('unicorner-sound') !== 'off' && music() > 0;
  const a = new Audio(SRC); a.loop = true; a.preload = 'none';
  let ac = null, gain = null, wanted = false;
  const level = () => (on() ? music() * LEVEL : 0);
  const route = () => {
    if (gain) return;
    try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); const s = ac.createMediaElementSource(a); gain = ac.createGain(); s.connect(gain).connect(ac.destination) } catch { gain = null }
  };
  const apply = () => { const v = level(); if (gain) { gain.gain.value = v; a.volume = 1 } else a.volume = v; return v };
  const play = () => {
    if (!on()) { a.pause(); wanted = false; return }
    route(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    apply();
    if (a.paused) { try { const t = +sessionStorage.getItem('uc-bgm-t'); if (t > 0 && !a.currentTime) a.currentTime = t } catch {} }
    wanted = true; a.play().catch(() => {});
  };
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, function f() { play(); removeEventListener(ev, f, true) }, true));
  // the speaker button flips 'unicorner-sound': follow it right after the page's own handler
  document.addEventListener('click', e => { if (e.target.closest('#snd')) setTimeout(() => { if (on()) play(); else { a.pause(); wanted = false } }, 0) });
  document.addEventListener('visibilitychange', () => { if (document.hidden) a.pause(); else if (wanted) play() });
  addEventListener('pagehide', () => { try { sessionStorage.setItem('uc-bgm-t', String(a.currentTime || 0)) } catch {} });
  window.ucMusic = { play, stop: () => { a.pause(); wanted = false }, el: a, gain: () => gain && gain.gain.value };
})();
