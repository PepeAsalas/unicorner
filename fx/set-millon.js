/* Millions: the studio stadium comes alive (fx/set.js). Positions are in the paintings' own pixels:
   millon/art/studio-landscape.png (1920x1080) and studio-portrait.png (1080x1920).
   The four podium spotlights are the four answers (ids p0..p3): the game turns them off as doors open and gold on the
   right answer. ?set=0 in the address turns it off in this browser. */
(() => {
  try { const q = new URLSearchParams(location.search).get('set'); if (q === '0') localStorage.setItem('uc-set', '0'); if (q === '1') localStorage.removeItem('uc-set'); if (localStorage.getItem('uc-set') === '0') return } catch { }   // on for everyone; ?set=0 turns it off in this browser (?set=1 back on)
  if (!window.UCSet) return;
  const W = '#fff1c4', COOL = '#dfe9ff';
  const lampsL = [[297, 65], [305, 33], [325, 71], [333, 39], [361, 46], [387, 51], [415, 58], [290, 97], [319, 102], [346, 108], [353, 76], [373, 113], [381, 82], [400, 119], [407, 88]];
  const lampsLT = [[145, 175], [170, 181], [194, 187], [135, 227], [140, 201], [159, 232], [164, 206], [183, 237], [189, 212], [208, 242], [213, 191], [232, 247], [237, 222], [243, 197]];
  const podW = [467, 794, 1125, 1453], podT = [179, 420, 660, 900];
  const wide = [
    { type: 'stars', rect: [520, 30, 1400, 300], n: 26 },
    { type: 'glow', x: 352, y: 76, r: 150, col: COOL, i: .32, flick: .08, seed: 1 },
    { type: 'glow', x: 1568, y: 76, r: 150, col: COOL, i: .32, flick: .08, seed: 2 },
    { type: 'bulbs', pts: lampsL, col: COOL, r: 16, i: .5, mode: 'twinkle' },
    { type: 'bulbs', pts: lampsL.map(([x, y]) => [1920 - x, y]), col: COOL, r: 16, i: .5, mode: 'twinkle' },
    { type: 'cone', x: 352, y: 110, ang: .78, len: 760, half: .1, col: COOL, i: .14, sweep: .07, period: 9000, seed: 0 },
    { type: 'cone', x: 1568, y: 110, ang: Math.PI - .78, len: 760, half: .1, col: COOL, i: .14, sweep: .07, period: 9000, seed: 3 },
    { type: 'bulbs', pts: [[175, 308], [144, 386], [125, 471], [118, 562], [119, 655]], col: W, r: 26, i: .55, period: 1500 },
    { type: 'bulbs', pts: [[1745, 309], [1776, 387], [1794, 472], [1802, 562], [1801, 655]], col: W, r: 26, i: .55, period: 1500 },
    { type: 'flashes', rect: [10, 160, 230, 300], rate: .35 },
    { type: 'flashes', rect: [1690, 160, 1910, 300], rate: .35 },
    ...podW.flatMap((x, k) => [
      { id: 'p' + k, type: 'glow', x, y: 751, r: 46, col: W, i: .7 },
      { id: 'p' + k, type: 'cone', x, y: 760, ang: Math.PI / 2, len: 175, half: .62, col: W, i: .3, dark: 165 },
      { id: 'p' + k, type: 'glow', x, y: 966, r: 150, col: W, i: .22 }]),
    { type: 'motes', rect: [300, 120, 1620, 720], n: 34 },
  ];
  const tall = [
    { type: 'stars', rect: [260, 70, 820, 150], n: 10 },
    { type: 'glow', x: 190, y: 212, r: 110, col: COOL, i: .3, flick: .08, seed: 1 },
    { type: 'glow', x: 890, y: 212, r: 110, col: COOL, i: .3, flick: .08, seed: 2 },
    { type: 'bulbs', pts: lampsLT, col: COOL, r: 14, i: .5, mode: 'twinkle' },
    { type: 'bulbs', pts: lampsLT.map(([x, y]) => [1080 - x, y]), col: COOL, r: 14, i: .5, mode: 'twinkle' },
    { type: 'bulbs', pts: [[255, 64], [540, 48], [821, 67]], col: W, r: 60, i: .35, mode: 'twinkle' },
    { type: 'cone', x: 200, y: 250, ang: .9, len: 420, half: .11, col: COOL, i: .14, sweep: .08, period: 9000, seed: 0 },
    { type: 'cone', x: 880, y: 250, ang: Math.PI - .9, len: 420, half: .11, col: COOL, i: .14, sweep: .08, period: 9000, seed: 3 },
    { type: 'flashes', rect: [40, 300, 1040, 370], rate: .5 },
    ...podT.flatMap((x, k) => [
      { id: 'p' + k, type: 'glow', x, y: 1326, r: 40, col: W, i: .7 },
      { id: 'p' + k, type: 'cone', x, y: 1336, ang: Math.PI / 2, len: 190, half: .42, col: W, i: .3, dark: 175 },
      { id: 'p' + k, type: 'glow', x, y: 1592, r: 120, col: W, i: .22 }]),
    { type: 'motes', rect: [60, 170, 1020, 620], n: 26 },
  ];
  UCSet.mount({
    color: '#1d1a2b', shade: 'linear-gradient(rgba(29,26,43,.55),rgba(29,26,43,.8))',
    wide: { src: '/millon/art/studio-landscape.png', w: 1920, h: 1080, art: 4 }, tall: { src: '/millon/art/studio-portrait.png', w: 1080, h: 1920, art: 4 },
    isTall: (w, h) => h > w, feats: { wide, tall }
  });
  // what the game calls (millon.html): every call is optional, so the game runs the same without the set
  window.MSet = {
    ask() { UCSet.mood('normal'); for (let k = 0; k < 4; k++) UCSet.set('p' + k, { on: 1, boost: 1, tint: 0 }) },
    low(on) { UCSet.mood(on ? 'tension' : 'normal') },
    empty(k) { UCSet.set('p' + k, { on: 0 }) },
    door(k, el) { UCSet.set('p' + k, { on: 0 }); UCSet.fx('shards', el, { n: 10 }); UCSet.fx('flash', null, { col: '#c8473b', i: .12, ms: 220 }) },
    right(k, el, all, kept) {
      UCSet.mood(kept ? 'normal' : 'lose'); if (!kept) return;
      UCSet.set('p' + k, { boost: 1.8, tint: 1 }); UCSet.fx('coins', el, { n: all ? 22 : 12 }); UCSet.fx('sparkle', el, { n: 5 });
      if (all) { UCSet.fx('cheer'); UCSet.mood('win'); setTimeout(() => UCSet.mood('normal'), 2600) }
    },
    end(bank) { UCSet.mood(bank >= 500000 ? 'win' : bank ? 'normal' : 'lose'); if (bank >= 500000) { UCSet.fx('confetti', null, { n: 90 }); UCSet.fx('cheer', null, { ms: 3500 }) } }
  };
})();
