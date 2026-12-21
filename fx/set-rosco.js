/* Rosco: the TV studio comes alive (fx/set.js). Positions are in the paintings' own pixels: bg/rosco-wide.webp
   (1920x1080) and bg/rosco-tall.webp (1080x1920). The monitors show the letter in play; the side spots sweep the
   stage; the ring round the stage chases; the wall clock ticks. ?set=0 in the address turns it off in this browser. */
(() => {
  try { const q = new URLSearchParams(location.search).get('set'); if (q === '0') localStorage.setItem('uc-set', '0'); if (q === '1') localStorage.removeItem('uc-set'); if (localStorage.getItem('uc-set') === '0') return } catch { }   // on for everyone; ?set=0 turns it off in this browser (?set=1 back on)
  if (!window.UCSet) return;
  const WARM = '#ffe2a0', CYAN = '#8fd8ff';
  const wide = [
    { type: 'bulbs', pts: [[50, 46], [683, 51], [960, 51], [1242, 51], [1869, 46], [191, 76], [1729, 77], [359, 119], [516, 124], [1404, 125], [1559, 119]], col: WARM, r: 34, i: .45, mode: 'twinkle' },
    { type: 'bulbs', pts: [[186, 168], [446, 198], [708, 210], [1212, 210], [1473, 198], [1730, 168]], col: WARM, r: 26, i: .55, mode: 'twinkle' },
    ...[[228, 205, 402, 330], [492, 210, 672, 330], [768, 216, 1152, 336], [1242, 210, 1428, 330], [1518, 205, 1698, 330]].map(r => ({ id: 'screens', type: 'screen', rect: [r[0] + 14, r[1] + 14, r[2] - 14, r[3] - 14], col: CYAN })),
    { id: 'beam', type: 'cone', x: 226, y: 400, ang: .5, len: 820, half: .085, col: WARM, i: .16, sweep: .13, period: 8000, seed: 0 },
    { id: 'beam', type: 'cone', x: 379, y: 404, ang: .62, len: 700, half: .08, col: WARM, i: .13, sweep: .1, period: 6500, seed: 2 },
    { id: 'beam', type: 'cone', x: 1692, y: 400, ang: Math.PI - .5, len: 820, half: .085, col: WARM, i: .16, sweep: .13, period: 8000, seed: 3.1 },
    { id: 'beam', type: 'cone', x: 1540, y: 404, ang: Math.PI - .62, len: 700, half: .08, col: WARM, i: .13, sweep: .1, period: 6500, seed: 5 },
    { type: 'glow', x: 226, y: 395, r: 40, col: WARM, i: .6 }, { type: 'glow', x: 379, y: 400, r: 40, col: WARM, i: .6 },
    { type: 'glow', x: 1692, y: 395, r: 40, col: WARM, i: .6 }, { type: 'glow', x: 1540, y: 400, r: 40, col: WARM, i: .6 },
    { id: 'ring', type: 'ring', cx: 960, cy: 783, rx: 468, ry: 75, n: 30, col: '#f2c230', r: 30, i: .45, period: 3200 },
    { type: 'bulbs', pts: [[54, 726], [168, 714], [396, 708], [1524, 708], [1746, 714], [1860, 726]], col: WARM, r: 34, i: .45, mode: 'twinkle' },
    { type: 'hand', x: 1248, y: 404, r: 40 },
    { type: 'blink', x: 1596, y: 492, col: '#ff3b30', r: 22, period: 900 },
    { type: 'glow', x: 156, y: 474, r: 60, col: '#ffd76a', i: .22, flick: .4, rate: .5 },
    { type: 'motes', rect: [200, 380, 1720, 860], n: 30 },
  ];
  const tall = [
    { type: 'bulbs', pts: [[63, 70], [540, 62], [1017, 70], [203, 114], [877, 114], [359, 166], [721, 166]], col: WARM, r: 34, i: .45, mode: 'twinkle' },
    { type: 'bulbs', pts: [[156, 269], [388, 310], [688, 310], [922, 269]], col: WARM, r: 26, i: .55, mode: 'twinkle' },
    ...[[200, 319, 362, 475], [431, 337, 650, 481], [719, 319, 887, 475]].map(r => ({ id: 'screens', type: 'screen', rect: [r[0] + 16, r[1] + 16, r[2] - 16, r[3] - 16], col: CYAN })),
    { id: 'beam', type: 'cone', x: 227, y: 560, ang: 1.13, len: 760, half: .09, col: WARM, i: .17, sweep: .12, period: 8000, seed: 0 },
    { id: 'beam', type: 'cone', x: 910, y: 580, ang: 2.09, len: 740, half: .09, col: WARM, i: .17, sweep: .12, period: 8000, seed: 3.1 },
    { type: 'glow', x: 227, y: 556, r: 44, col: WARM, i: .6 }, { type: 'glow', x: 910, y: 577, r: 44, col: WARM, i: .6 },
    { id: 'ring', type: 'ring', cx: 540, cy: 1221, rx: 503, ry: 116, n: 30, col: '#f2c230', r: 32, i: .45, period: 3200 },
    { type: 'bulbs', pts: [[48, 1006], [160, 1000], [919, 1000], [1031, 1006]], col: WARM, r: 34, i: .45, mode: 'twinkle' },
    { type: 'hand', x: 790, y: 587, r: 42 },
    { type: 'blink', x: 819, y: 719, col: '#ff3b30', r: 22, period: 900 },
    { type: 'glow', x: 125, y: 669, r: 60, col: '#ffd76a', i: .22, flick: .4, rate: .5 },
    { type: 'motes', rect: [100, 560, 980, 1300], n: 26 },
  ];
  UCSet.mount({
    color: '#1d1a2b', shade: 'linear-gradient(rgba(29,26,43,.25),rgba(29,26,43,.55))',
    wide: { src: '/bg/rosco-wide.webp', w: 1920, h: 1080, art: 4 }, tall: { src: '/bg/rosco-tall.webp', w: 1080, h: 1920, art: 4 },
    isTall: (w, h) => h > w, feats: { wide, tall }
  });
  const tile = ch => [...document.querySelectorAll('#ring .l')].find(e => e.textContent.trim() === ch) || null;
  // what the game calls (rosco.html); every call is optional
  window.RSet = {
    letter(ch) { UCSet.letter(ch) },
    ok(ch, run) {
      const e = tile(ch); UCSet.fx('ring', e, { col: '#2fbf71', R: 10 }); UCSet.fx('sparkle', e, { n: 3, spread: 8 });
      UCSet.set('ring', { boost: 2.2 }); setTimeout(() => UCSet.set('ring', { boost: 1 }), 700);
      if (run >= 3) { UCSet.set('beam', { boost: 1.9, tint: 1 }); setTimeout(() => UCSet.set('beam', { boost: 1, tint: 0 }), 1200) }
    },
    no(ch) { UCSet.fx('shards', tile(ch), { n: 8 }); UCSet.fx('flash', null, { col: '#c8473b', i: .14, ms: 240 }); UCSet.set('screens', { on: 0, now: true }); setTimeout(() => UCSet.set('screens', { on: 1 }), 260) },
    pass(ch) { const e = tile(ch); if (e) UCSet.fx('streak', e) },
    low(on) { UCSet.mood(on ? 'tension' : 'normal') },
    end(ok, total) { UCSet.mood(ok >= total * .6 ? 'win' : 'normal'); if (ok >= total * .6) { UCSet.fx('confetti', null, { n: ok >= total * .85 ? 110 : 60 }); UCSet.set('ring', { boost: 2 }) } }
  };
})();
