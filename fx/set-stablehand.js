/* Stable Hand: the card table comes alive (fx/set.js). Positions are in the paintings' own pixels:
   blackjack/art/table-wide.webp (1920x1080) and table-tall.webp (1080x1920), drawn from the top (center top / cover).
   A warm lamp over the felt sways a little, casino bulbs chase round the gold rim, the chip stacks glint.
   ?set=0 in the address turns it off in this browser. */
(() => {
  try { const q = new URLSearchParams(location.search).get('set'); if (q === '0') localStorage.setItem('uc-set', '0'); if (q === '1') localStorage.removeItem('uc-set'); if (localStorage.getItem('uc-set') === '0') return } catch { }   // on for everyone; ?set=0 turns it off in this browser (?set=1 back on)
  if (!window.UCSet) return;
  const LAMP = '#ffd89a', BULB = '#fff0b8';
  const rim = (x0, y0, x1, y1, nx, ny) => { const p = []; for (let i = 0; i < nx; i++) p.push([x0 + (x1 - x0) * (i + .5) / nx, y0]); for (let i = 0; i < ny; i++) p.push([x1, y0 + (y1 - y0) * (i + .5) / ny]);
    for (let i = nx - 1; i >= 0; i--) p.push([x0 + (x1 - x0) * (i + .5) / nx, y1]); for (let i = ny - 1; i >= 0; i--) p.push([x0, y0 + (y1 - y0) * (i + .5) / ny]); return p };
  const wide = [
    { id: 'lamp', type: 'pool', x: 960, y: 380, r: 900, squash: .62, col: LAMP, i: .45, sway: 26, period: 6200 },
    { id: 'rim', type: 'bulbs', pts: rim(28, 40, 1891, 1037, 12, 7), col: BULB, r: 26, i: .8, period: 5200 },
    { type: 'glow', x: 162, y: 58, r: 50, col: '#ffe38a', i: .35, flick: .5, rate: .4, seed: 1 },
    { type: 'glow', x: 1760, y: 60, r: 50, col: '#ffe38a', i: .35, flick: .5, rate: .4, seed: 4 },
    { type: 'motes', rect: [420, 80, 1500, 760], n: 28 },
  ];
  const tall = [
    { id: 'lamp', type: 'pool', x: 540, y: 640, r: 620, squash: .8, col: LAMP, i: .45, sway: 18, period: 6200 },
    { id: 'rim', type: 'bulbs', pts: rim(26, 44, 1054, 1880, 5, 12), col: BULB, r: 24, i: .8, period: 5200 },
    { type: 'glow', x: 63, y: 38, r: 46, col: '#ffe38a', i: .35, flick: .5, rate: .4, seed: 1 },
    { type: 'glow', x: 1017, y: 38, r: 46, col: '#ffe38a', i: .35, flick: .5, rate: .4, seed: 4 },
    { type: 'motes', rect: [150, 200, 930, 1200], n: 24 },
  ];
  UCSet.mount({
    color: '#14301f', wide: { src: '/blackjack/art/table-wide.webp', w: 1920, h: 1080, py: 0, art: 4 }, tall: { src: '/blackjack/art/table-tall.webp', w: 1080, h: 1920, py: 0, art: 4 },
    isTall: () => matchMedia('(max-width:760px)').matches, feats: { wide, tall }
  });
  // what the game calls (stablehand.html); every call is optional
  window.SSet = {
    reveal() { UCSet.set('lamp', { boost: .75 }); UCSet.set('rim', { boost: .6 }) },
    bust() { UCSet.mood('lose') },
    result(res, el) {
      UCSet.set('lamp', { boost: 1 }); UCSet.set('rim', { boost: res === 'full' ? 2 : 1, tint: res === 'full' || res === 'win' ? 1 : 0 });
      UCSet.mood(res === 'full' || res === 'win' ? 'win' : res === 'lose' ? 'lose' : 'normal');
      if (res === 'full') { UCSet.fx('coins', el, { n: 26 }); UCSet.fx('sparkle', el, { n: 6, spread: 40 }) }
      else if (res === 'win') UCSet.fx('coins', el, { n: 12 });
    }
  };
})();
