/* Living sets for the Horacio games (Millions, Stable Hand, Rosco): the painted background comes alive.
   The page's background painting is drawn by this layer instead of the body (iPhones ignore background-attachment:fixed,
   so a fixed overlay would drift off the painting), with the page's own tint over it, then two canvases on the painting's
   pixel grid: COLOR (solid pixels: coins, confetti, sparks) and LIGHT (added with screen blending: lamps, beams, glows).
   Light is stepped and dithered (4x4 Bayer) so it keeps the hard pixel-art look; nothing is smooth.

   UCSet.mount({wide:{src,w,h,px,py,art}, tall:{...}, isTall(w,h), shade:'css gradient', feats:{wide:[...],tall:[...]}})
     feats in image px of that painting. Types: glow, cone, bulbs, ring, flashes, stars, motes, screen. Any feat may have
     an id; UCSet.set(id, {on, boost, tint}) eases it to a new state.
   UCSet.mood('normal'|'tension'|'win'|'lose')     the whole set's light (eased)
   UCSet.fx(kind, at, opts)                        a moment: coins, confetti, sparkle, ring, shards, flash, streak, cheer
     at: an element, {x,y} in page px, or null (centre of the screen)
   UCSet.letter(ch)                                what the screens show (Rosco)
   It runs at 30 fps, pauses when the tab is hidden, and with prefers-reduced-motion keeps the lights still. */
(() => {
  if (window.UCSet) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)];
  const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255) };
  const rnd = (() => { let s = 1234567; return () => (s = (s * 1103515245 + 12345) >>> 0) / 4294967296 })();
  const ease = (a, b, k) => a + (b - a) * k;

  let cfg, root, pools, top, tcv, tlv, tcx, tlx, tcimg, tlimg, tcol, tlig, bgEl, washEl, flashEl, curMood = 'normal', cv, lv, cx, lx, cimg, limg, W = 0, H = 0, P = 4, K = 1, OX = 0, OY = 0, W0 = 0, H0 = 0, tall = false, B;
  let col, lig, feats = [], parts = [], flashes = [], state = {}, letterCh = '', running = false, last = 0;
  const M = { bright: 1, red: 0, gold: 0, blue: 0, pulse: 0, wash: 0 }, MT = { ...M };
  const MOODS = { normal: { bright: 1, red: 0, gold: 0, blue: 0, pulse: 0, wash: 0 }, tension: { bright: .85, red: .7, gold: 0, blue: 0, pulse: 1, wash: 1 },
    win: { bright: 1.35, red: 0, gold: .6, blue: 0, pulse: 0, wash: 1 }, lose: { bright: .55, red: 0, gold: 0, blue: .6, pulse: 0, wash: 1 } };

  // ── buffers ──
  function addL(x, y, r, g, b) { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; lig[i] += r; lig[i + 1] += g; lig[i + 2] += b }
  function px(x, y, c, a = 1) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; if (a < 1 && a <= bay(x, y)) return; const i = (y * W + x) * 4; col[i] = c[0] * 255; col[i + 1] = c[1] * 255; col[i + 2] = c[2] * 255; col[i + 3] = 255 }
  // the mood tints every light: gold warms it, red takes the green and blue out, blue cools and dims
  const tint = c => [c[0] * (1 + M.gold * .2 + M.red * .3), c[1] * (1 - M.red * .55 + M.gold * .05), c[2] * (1 - M.gold * .55 - M.red * .55 + M.blue * .4)];
  function glow(x, y, R, c, I) {
    if (I <= 0 || R <= 0) return; const t = tint(c), r2 = R * R;
    for (let j = Math.floor(y - R); j <= y + R; j++) for (let i = Math.floor(x - R); i <= x + R; i++) {
      const d2 = (i + .5 - x) ** 2 + (j + .5 - y) ** 2; if (d2 >= r2) continue; const f = (1 - Math.sqrt(d2 / r2)) ** 2 * I; addL(i, j, t[0] * f, t[1] * f, t[2] * f) }
  }
  function cone(x, y, ang, len, half, c, I) {
    if (I <= 0) return; const t = tint(c), ca = Math.cos(ang), sa = Math.sin(ang), tn = Math.tan(half), R = len + 2;
    const x0 = Math.floor(Math.min(x, x + ca * len) - len * tn - 2), x1 = Math.ceil(Math.max(x, x + ca * len) + len * tn + 2);
    const y0 = Math.floor(Math.min(y, y + sa * len) - len * tn - 2), y1 = Math.ceil(Math.max(y, y + sa * len) + len * tn + 2);
    for (let j = Math.max(0, y0); j <= Math.min(H - 1, y1); j++) for (let i = Math.max(0, x0); i <= Math.min(W - 1, x1); i++) {
      const dx = i + .5 - x, dy = j + .5 - y, a = dx * ca + dy * sa; if (a <= 0 || a > len) continue;
      const p = Math.abs(-dx * sa + dy * ca), w = a * tn + .8; if (p > w) continue;
      const f = I * (1 - a / R) ** 1.3 * Math.min(1, (w - p) / Math.max(1.2, w * .35)); addL(i, j, t[0] * f, t[1] * f, t[2] * f) }
  }

  function shade(x, y, ang, len, half, a) {
    const ca = Math.cos(ang), sa = Math.sin(ang), tn = Math.tan(half), R = len * (1 + tn) + 2, D = [.07, .06, .11];
    for (let j = Math.max(0, Math.floor(y - 2)); j <= Math.min(H - 1, y + R); j++) for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(W - 1, x + R); i++) {
      const dx = i + .5 - x, dy = j + .5 - y, u = dx * ca + dy * sa; if (u < -1 || u > len) continue; if (Math.abs(-dx * sa + dy * ca) > Math.max(1.5, u * tn + 1.5)) continue; px(i, j, D, a) }
  }
  // ── a 5x7 pixel font for the screens (A-Z) ──
  const FONT = 'A:0111010001100011111110001100011000110001|B:1111010001100011111010001100011000111110|C:0111010001100001000010000100001000101110|D:1111010001100011000110001100011000111110|E:1111110000100001111010000100001000011111|F:1111110000100001111010000100001000010000|G:0111010001100001011110001100011000101111|H:1000110001100011111110001100011000110001|I:0111000100001000010000100001000010001110|J:0011100010000100001000010100101001001100|K:1000110010101001100010100100101000110001|L:1000010000100001000010000100001000011111|M:1000111011101011010110001100011000110001|N:1000111001101011001110001100011000110001|O:0111010001100011000110001100011000101110|P:1111010001100011111010000100001000010000|Q:0111010001100011000110101100100110101101|R:1111010001100011111010100100101000110001|S:0111110000100000111000001000011000111110|T:1111100100001000010000100001000010000100|U:1000110001100011000110001100011000101110|V:1000110001100011000110001010100101000100|W:1000110001100011010110101101011010101010|X:1000110001010100010001010100011000110001|Y:1000110001010100010000100001000010000100|Z:1111100001000100010001000100001000011111'
    .split('|').reduce((o, s) => { o[s[0]] = s.slice(2); return o }, {});

  // ── ambient features ──
  const map = (ix, iy) => [(ix * K + OX) / P, (iy * K + OY) / P], sc = v => v * K / P;
  function st(f) { const s = state[f.id] || (state[f.id] = { on: 1, boost: 1, tint: 0, ton: 1, tboost: 1, ttint: 0 }); return s }
  function featGain(f, t) {
    let g = 1; if (f.flick) g *= 1 - f.flick * (.5 + .5 * Math.sin(t / 900 * (f.rate || 1) + (f.seed || 0))) * (Math.sin(t / 137 + (f.seed || 0) * 3) > .93 ? 1.6 : .4);
    if (M.pulse) g *= .82 + .18 * Math.sin(t / 260);
    if (f.id) { const s = st(f); g *= s.on * s.boost }
    return g * M.bright
  }
  function drawFeat(f, t) {
    const g = featGain(f, t), c0 = hex(f.col || '#ffe9b0'), s = f.id ? st(f) : null, c = s && s.tint ? [ease(c0[0], 1, s.tint), ease(c0[1], .8, s.tint), ease(c0[2], .25, s.tint)] : c0;
    if (f.type === 'pool') {   // a big soft light: hard-stepped rings in a blended layer (dithering a light this big reads as noise)
      if (!f.el) { f.el = document.createElement('div'); const [r1, g1, b1] = c0.map(v => Math.round(v * 255)), k = a => `rgba(${r1},${g1},${b1},${a})`;
        f.el.style.cssText = `position:absolute;left:0;top:0;border-radius:50%;mix-blend-mode:screen;pointer-events:none;background:radial-gradient(closest-side,${k(.3)} 0 16%,${k(.25)} 16% 32%,${k(.2)} 32% 48%,${k(.15)} 48% 63%,${k(.1)} 63% 78%,${k(.05)} 78% 92%,transparent 92%)`; pools.appendChild(f.el) }
      const [x, y] = map(f.x + (f.sway && !RM ? f.sway * Math.sin(t / (f.period || 5000)) : 0), f.y), R = sc(f.r) * P;
      const Ry = R * (f.squash || 1); f.el.style.width = 2 * R + 'px'; f.el.style.height = 2 * Ry + 'px'; f.el.style.transform = `translate(${Math.round(x * P - R)}px,${Math.round(y * P - Ry)}px)`; f.el.style.opacity = Math.min(1, (f.i || .3) * g); return
    }
    if (f.type === 'glow') { const [x, y] = map(f.x + (f.sway && !RM ? f.sway * Math.sin(t / (f.period || 5000)) : 0), f.y); glow(x, y, Math.max(1.5, sc(f.r)), c, (f.i || .5) * g) }
    else if (f.type === 'cone') {
      const [x, y] = map(f.x, f.y), sw = f.sweep && !RM ? f.sweep * Math.sin(t / (f.period || 6000) * 6.283 + (f.seed || 0)) : 0;
      cone(x, y, f.ang + sw, sc(f.len), f.half, c, (f.i || .35) * g);
      if (f.dark && s && s.on < .98) shade(x, y, f.ang, sc(f.dark), f.half + .06, (1 - s.on) * .78)
    }
    else if (f.type === 'bulbs') {
      const n = f.pts.length, per = f.period || 1400, k = RM ? -1 : Math.floor(t / per * n) % n;
      f.pts.forEach(([ix, iy], i) => { const [x, y] = map(ix, iy), lit = f.mode === 'twinkle' ? .55 + .45 * Math.sin(t / 380 + i * 2.1) : (i === k || i === (k + Math.floor(n / 2)) % n ? 1 : .45);
        glow(x, y, Math.max(2, sc(f.r || 30)), c, (f.i || .6) * lit * g) })
    }
    else if (f.type === 'ring') {
      const [cx0, cy0] = map(f.cx, f.cy), rx = sc(f.rx), ry = sc(f.ry), n = f.n || 24, per = f.period || 2400, head = RM ? -9 : (t / per * n) % n;
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (f.a0 || 0), x = cx0 + Math.cos(a) * rx, y = cy0 + Math.sin(a) * ry; let d = (head - i + n) % n; const lit = d < 4 ? 1 - d * .2 : .3;
        if (f.front && Math.sin(a) < -.2) continue; glow(x, y, Math.max(1.5, sc(f.r || 26)), c, (f.i || .5) * lit * g) }
    }
    else if (f.type === 'flashes') {   // camera flashes in a crowd
      const rate = (f.rate || .4) * (state.__cheer > t ? 14 : 1);
      if (!RM && rnd() < rate / 30) { const x = ease(f.rect[0], f.rect[2], rnd()), y = ease(f.rect[1], f.rect[3], rnd()); flashes.push({ x, y, t0: t, life: 140 + rnd() * 120 }) }
    }
    else if (f.type === 'stars') {
      if (!f.pts) { f.pts = Array.from({ length: f.n || 20 }, () => [ease(f.rect[0], f.rect[2], rnd()), ease(f.rect[1], f.rect[3], rnd()), rnd() * 6]) }
      f.pts.forEach(([ix, iy, ph]) => { const [x, y] = map(ix, iy), a = RM ? .6 : .35 + .65 * Math.max(0, Math.sin(t / 1300 + ph * 5)); px(x, y, [.85, .87, 1], a * Math.min(1, M.bright)) })
    }
    else if (f.type === 'motes') {   // dust drifting in a light: only lit where the light is
      if (!f.m) f.m = Array.from({ length: f.n || 14 }, () => ({ u: rnd(), v: rnd(), s: .3 + rnd() * .7, ph: rnd() * 6 }));
      const [x0, y0] = map(f.rect[0], f.rect[1]), [x1, y1] = map(f.rect[2], f.rect[3]);
      f.m.forEach(m => { const tt = RM ? 0 : t / 1000; const x = x0 + ((m.u + tt * .012 * m.s + .02 * Math.sin(tt * .7 + m.ph)) % 1 + 1) % 1 * (x1 - x0), y = y0 + ((m.v + tt * .02 * m.s) % 1) * (y1 - y0);
        const i = ((y | 0) * W + (x | 0)) * 3; const L = lig[i] || 0; if (L > .08) px(x, y, [1, .95, .8], Math.min(1, L * 2.2) * .9) })
    }
    else if (f.type === 'hand') {   // a ticking second hand on a painted clock (real seconds)
      const [x, y] = map(f.x, f.y), r = sc(f.r), sec = RM ? 0 : Math.floor(Date.now() / 1000) % 60, a = sec / 60 * 6.283 - Math.PI / 2, c1 = hex(f.col || '#c8473b');
      for (let k = 0; k <= r; k += .5) px(x + Math.cos(a) * k, y + Math.sin(a) * k, c1); px(x, y, [.11, .1, .17])
    }
    else if (f.type === 'blink') { const [x, y] = map(f.x, f.y), on = RM || Math.floor(t / (f.period || 1000)) % 2 === 0; if (on) { px(x, y, c); glow(x, y, Math.max(2, sc(f.r || 24)), c, (f.i || .7) * g) } }
    else if (f.type === 'screen') {   // a monitor: faint scanlines, and the letter in play
      const [x0, y0] = map(f.rect[0], f.rect[1]), [x1, y1] = map(f.rect[2], f.rect[3]), w = x1 - x0, h = y1 - y0, sl = RM ? 0 : Math.floor(t / 90) % Math.max(2, Math.round(h));
      for (let j = Math.ceil(y0); j < y1; j++) for (let i = Math.ceil(x0); i < x1; i++) { const lv0 = ((j - Math.ceil(y0)) % 2 ? .05 : .09) + (j - Math.ceil(y0) === sl ? .05 : 0); addL(i, j, c[0] * lv0 * g, c[1] * lv0 * g, c[2] * lv0 * g) }
      const G = FONT[letterCh]; if (G) { const z = Math.max(1, Math.floor(Math.min(w / 7, h / 9))), gx = Math.round(x0 + (w - 5 * z) / 2), gy = Math.round(y0 + (h - 7 * z) / 2);
        for (let k = 0; k < 35; k++) if (G[k] === '1') for (let a = 0; a < z; a++) for (let b = 0; b < z; b++) { addL(gx + (k % 5) * z + a, gy + Math.floor(k / 5) * z + b, c[0] * .55 * g, c[1] * .55 * g, c[2] * .55 * g) } }
    }
  }

  // ── moments ──
  const GOLD = ['#fff6c2', '#f2c230', '#c98a1a', '#7a4a12'].map(hex), CONF = ['#f2c230', '#2fbf71', '#4fa3ff', '#ef6b5b', '#fbf6e8', '#c86bff'].map(hex);
  function at(a) {
    if (a && a.getBoundingClientRect) { const r = a.getBoundingClientRect(), rr = root.getBoundingClientRect(), f = rr.width / W0 || 1; return [((r.left + r.width / 2 - rr.left) / f) / P, ((r.top + r.height / 2 - rr.top) / f) / P] }
    if (a && a.x != null) return [a.x / P, a.y / P];
    return [W / 2, H / 2]
  }
  function fx(kind, where, o = {}) {
    if (!root) return; const [x, y] = at(where), t = performance.now(), n = o.n;
    if (kind === 'coins') { for (let i = 0; i < (n || 14); i++) { const a = -Math.PI / 2 + (rnd() - .5) * 2.2, v = 3.2 + rnd() * 3.4; parts.push({ k: 'coin', x, y, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v, g: .32, life: 1400 + rnd() * 600, t0: t + rnd() * 120, ph: rnd() * 4, floor: o.floor ? o.floor / P : H - 2 }) } }
    if (kind === 'confetti') { for (let i = 0; i < (n || 70); i++) parts.push({ k: 'conf', x: rnd() * W, y: -rnd() * H * .35, vx: (rnd() - .5) * .6, vy: 1 + rnd() * 1.1, g: 0, life: 4200 + rnd() * 1800, t0: t, ph: rnd() * 6, c: CONF[i % CONF.length] }) }
    if (kind === 'sparkle') { for (let i = 0; i < (n || 6); i++) parts.push({ k: 'star', x: x + (rnd() - .5) * (o.spread || 18), y: y + (rnd() - .5) * (o.spread || 12), life: 500 + rnd() * 400, t0: t + i * 70 }) }
    if (kind === 'ring') parts.push({ k: 'ring', x, y, life: 520, t0: t, c: hex(o.col || '#f2c230'), R: o.R || 14 });
    if (kind === 'shards') { for (let i = 0; i < (n || 12); i++) { const a = rnd() * 6.283, v = 1.5 + rnd() * 2.6; parts.push({ k: 'shard', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, g: .22, life: 800 + rnd() * 400, t0: t, c: hex(o.col || '#c8473b') }) } }
    if (kind === 'flash' && flashEl && !RM) { flashEl.style.background = o.col || '#fff'; flashEl.animate([{ opacity: Math.min(.6, (o.i || .35) * 2.2) }, { opacity: 0 }], { duration: o.ms || 260, easing: 'cubic-bezier(.23,1,.32,1)' }) }
    if (kind === 'streak') { const [x2, y2] = o.to ? at(o.to) : [x + 40, y]; for (let i = 0; i < 5; i++) parts.push({ k: 'streak', x, y: y + (i - 2) * 2, x2, y2: y2 + (i - 2) * 2, life: 320, t0: t + i * 30, c: hex(o.col || '#fbf6e8') }) }
    if (kind === 'cheer') state.__cheer = t + (o.ms || 2200);
    if (o.glow !== false && (kind === 'coins' || kind === 'ring' || kind === 'sparkle')) parts.push({ k: 'pool', x, y, life: 700, t0: t, c: hex(o.col || '#f2c230'), R: o.R ? o.R * 2 : 22 });
  }
  function drawParts(t) {
    parts = parts.filter(p => t - p.t0 < p.life);
    for (const p of parts) {
      const age = t - p.t0; if (age < 0) continue; const u = age / p.life, fade = u > .75 ? 1 - (u - .75) / .25 : 1;
      if (p.k === 'coin' || p.k === 'conf' || p.k === 'shard') { p.vy += p.g || 0; p.x += p.vx; p.y += p.vy;
        if (p.k === 'coin' && p.y > p.floor && p.vy > 0) { p.y = p.floor; p.vy *= -.35; p.vx *= .6 } }
      if (p.k === 'coin') { const w = [2, 1, 0, 1][Math.floor(age / 70 + p.ph) % 4], x = Math.round(p.x), y = Math.round(p.y);
        for (let j = -1; j <= 1; j++) for (let i = -w; i <= w; i++) px(x + i, y + j, i === -w || j === -1 ? GOLD[0] : i === w || j === 1 ? GOLD[2] : GOLD[1], fade);
        if (w === 0) px(x, y, GOLD[0], fade); addL(x, y, .25 * fade, .18 * fade, .02) }
      else if (p.k === 'conf') { p.x += Math.sin(age / 300 + p.ph) * .35; const fl = Math.floor(age / 120 + p.ph) % 3, x = Math.round(p.x), y = Math.round(p.y);
        const dk = p.c.map(v => v * .62); px(x, y, p.c, fade); px(x + 1, y, fl === 1 ? dk : p.c, fade); if (fl !== 2) { px(x, y + 1, dk, fade); px(x + 1, y + 1, fl ? p.c : dk, fade) } }
      else if (p.k === 'shard') { px(p.x, p.y, p.c, fade); px(p.x + 1, p.y, p.c.map(v => v * .6), fade) }
      else if (p.k === 'star') { const s = u < .4 ? Math.round(u / .4 * 3) : Math.round((1 - u) / .6 * 3), x = Math.round(p.x), y = Math.round(p.y);
        px(x, y, [1, 1, 1]); for (let k = 1; k <= s; k++) { const c = k === s ? GOLD[1] : GOLD[0]; px(x + k, y, c); px(x - k, y, c); px(x, y + k, c); px(x, y - k, c) } glow(x, y, 3 + s, [1, .85, .4], .35 * (1 - u)) }
      else if (p.k === 'ring') { const R = 2 + (1 - (1 - u) ** 3) * p.R, n = Math.max(16, Math.round(R * 7)); for (let i = 0; i < n; i++) { const a = i / n * 6.283; px(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R, p.c, 1.2 - u); px(p.x + Math.cos(a) * (R - 1), p.y + Math.sin(a) * (R - 1), p.c.map(v => v * .7), 1 - u * 1.4) } glow(p.x, p.y, R + 3, p.c, .5 * (1 - u)) }
      else if (p.k === 'pool') glow(p.x, p.y, p.R, p.c, .55 * (1 - u) ** 1.5);
      else if (p.k === 'flash') { const f = p.I * (1 - u) ** 2; for (let i = 0; i < lig.length; i += 3) { lig[i] += p.c[0] * f; lig[i + 1] += p.c[1] * f; lig[i + 2] += p.c[2] * f } }
      else if (p.k === 'streak') { const k0 = Math.min(1, u * 2.2), k1 = Math.max(0, u * 2.2 - .9); for (let k = k1; k <= k0; k += .02) px(ease(p.x, p.x2, k), ease(p.y, p.y2, k), p.c, 1 - u) }
    }
    flashes = flashes.filter(f => t - f.t0 < f.life);
    for (const f of flashes) { const [x, y] = map(f.x, f.y), u = (t - f.t0) / f.life; px(x, y, [1, 1, 1]); glow(x, y, 3.5, [1, 1, 1], .9 * (1 - u) ** 2) }
  }

  // ── frame ──
  const STEPS = 7;
  function frame(t) {
    for (const k in M) M[k] = ease(M[k], MT[k], .06);
    for (const id in state) { const s = state[id]; if (typeof s !== 'object') continue; s.on = ease(s.on, s.ton, .12); s.boost = ease(s.boost, s.tboost, .1); s.tint = ease(s.tint, s.ttint, .1) }
    col.fill(0); lig.fill(0);
    const fs = feats.filter(f => f.type !== 'motes'); fs.forEach(f => drawFeat(f, t)); feats.filter(f => f.type === 'motes').forEach(f => drawFeat(f, t));
    // moments go on the front layer, over the game's UI (it lets clicks through)
    const bc = col, bl = lig; col = tcol; lig = tlig; col.fill(0); lig.fill(0); drawParts(t); col = bc; lig = bl;
    // light: stepped and dithered so it reads as pixel light, not a smooth gradient
    const d = limg.data;
    for (let y = 0, i = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, i += 3, o += 4) {
      const b = bay(x, y); d[o] = Math.min(255, Math.floor(lig[i] * STEPS + b) / STEPS * 255); d[o + 1] = Math.min(255, Math.floor(lig[i + 1] * STEPS + b) / STEPS * 255); d[o + 2] = Math.min(255, Math.floor(lig[i + 2] * STEPS + b) / STEPS * 255); d[o + 3] = 255 }
    lx.putImageData(limg, 0, 0); cimg.data.set(col); cx.putImageData(cimg, 0, 0);
    const e = tlimg.data; let any = false;
    for (let y = 0, i = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, i += 3, o += 4) { const b = bay(x, y); const R = Math.min(255, Math.floor(tlig[i] * STEPS + b) / STEPS * 255), G = Math.min(255, Math.floor(tlig[i + 1] * STEPS + b) / STEPS * 255), Bl = Math.min(255, Math.floor(tlig[i + 2] * STEPS + b) / STEPS * 255), A = Math.max(R, G, Bl);
      // the front layer has nothing under it to blend with: light becomes colour with its brightness as alpha
      if (A) { e[o] = R * 255 / A; e[o + 1] = G * 255 / A; e[o + 2] = Bl * 255 / A; e[o + 3] = A; any = true } else e[o + 3] = 0 }
    tlx.putImageData(tlimg, 0, 0); tcimg.data.set(tcol); tcx.putImageData(tcimg, 0, 0); top.style.visibility = any || parts.length ? 'visible' : 'hidden';
  }
  function loop(now) {
    if (!running) return; requestAnimationFrame(loop);
    if (document.hidden || now - last < 33) return; last = now; frame(now)
  }

  // ── layout ──
  function size() {
    W0 = root.clientWidth; H0 = root.clientHeight; if (!W0 || !H0) return;
    tall = cfg.isTall ? cfg.isTall(W0, H0) : H0 > W0; B = tall ? cfg.tall : cfg.wide;
    K = Math.max(W0 / B.w, H0 / B.h); OX = (W0 - B.w * K) * (B.px ?? .5); OY = (H0 - B.h * K) * (B.py ?? .5);
    P = Math.max(2, Math.round((B.art || 4) * K));
    W = Math.ceil(W0 / P); H = Math.ceil(H0 / P);
    for (const c of [cv, lv, tcv, tlv]) { c.width = W; c.height = H; c.style.width = W * P + 'px'; c.style.height = H * P + 'px' }
    cimg = cx.createImageData(W, H); limg = lx.createImageData(W, H); col = new Uint8ClampedArray(W * H * 4); lig = new Float32Array(W * H * 3);
    tcimg = tcx.createImageData(W, H); tlimg = tlx.createImageData(W, H); tcol = new Uint8ClampedArray(W * H * 4); tlig = new Float32Array(W * H * 3);
    bgEl.style.backgroundImage = `${cfg.shade ? cfg.shade + ',' : ''}url(${B.src})`; bgEl.style.backgroundPosition = `${(B.px ?? .5) * 100}% ${(B.py ?? .5) * 100}%`;
    pools.textContent = ''; feats = (tall ? cfg.feats.tall : cfg.feats.wide).map(f => ({ ...f }));
  }
  function mount(c) {
    if (root) return; cfg = c;
    root = document.createElement('div'); root.id = 'ucset'; root.setAttribute('aria-hidden', 'true');
    root.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden';
    bgEl = document.createElement('div'); bgEl.style.cssText = 'position:absolute;inset:0;background-size:cover;background-repeat:no-repeat;image-rendering:pixelated;background-color:' + (c.color || '#1d1a2b');
    cv = document.createElement('canvas'); lv = document.createElement('canvas');
    for (const e of [lv, cv]) e.style.cssText = 'position:absolute;left:0;top:0;image-rendering:pixelated';
    lv.style.mixBlendMode = 'screen';
    washEl = document.createElement('div'); washEl.style.cssText = 'position:absolute;inset:0;mix-blend-mode:screen;opacity:0;transition:opacity .8s ease';
    flashEl = document.createElement('div'); flashEl.style.cssText = 'position:absolute;inset:0;mix-blend-mode:screen;opacity:0';
    const kf = document.createElement('style'); kf.textContent = '@keyframes ucsetpulse{50%{filter:brightness(.55)}}'; document.head.appendChild(kf);
    pools = document.createElement('div'); pools.style.cssText = 'position:absolute;inset:0';
    root.append(bgEl, pools, lv, washEl, cv, flashEl); document.body.prepend(root);
    top = document.createElement('div'); top.setAttribute('aria-hidden', 'true'); top.style.cssText = 'position:fixed;inset:0;z-index:70;pointer-events:none;overflow:hidden;visibility:hidden';
    tcv = document.createElement('canvas'); tlv = document.createElement('canvas'); for (const e of [tlv, tcv]) e.style.cssText = 'position:absolute;left:0;top:0;image-rendering:pixelated';
    top.append(tlv, tcv); document.body.appendChild(top); tcx = tcv.getContext('2d'); tlx = tlv.getContext('2d');
    // the body stops painting the picture (this layer does) and becomes a stacking context so z-index:-1 sits above its colour
    document.body.style.backgroundImage = 'none'; document.body.style.isolation = 'isolate';
    cx = cv.getContext('2d'); lx = lv.getContext('2d');
    size(); addEventListener('resize', () => requestAnimationFrame(size));
    running = true; requestAnimationFrame(loop);
  }
  window.UCSet = {
    mount, fx,
    mood: m => { Object.assign(MT, MOODS[m] || MOODS.normal); if (!washEl || m === curMood) return; curMood = m;
      // the mood's wash, a smooth layer (dithering a whole-screen tint reads as noise): red rising from the floor and pulsing
      // when time runs short, gold for a win, cold blue for a loss
      const g = { tension: 'linear-gradient(transparent 35%,rgba(200,40,30,.5))', win: 'linear-gradient(transparent 40%,rgba(242,194,48,.22))', lose: 'linear-gradient(rgba(20,40,110,.1),rgba(20,40,110,.28))' }[m];
      if (g) washEl.style.backgroundImage = g; washEl.style.opacity = g ? 1 : 0; washEl.style.animation = m === 'tension' && !RM ? 'ucsetpulse 1.6s ease-in-out infinite' : 'none' },
    set: (id, o) => { const s = state[id] || (state[id] = { on: 1, boost: 1, tint: 0, ton: 1, tboost: 1, ttint: 0 }); if (o.on != null) s.ton = o.on ? 1 : 0; if (o.boost != null) s.tboost = o.boost; if (o.tint != null) s.ttint = o.tint; if (o.now) { s.on = s.ton; s.boost = s.tboost; s.tint = s.ttint } },
    letter: ch => { letterCh = String(ch || '').toUpperCase().slice(0, 1) },
    get tall() { return tall }
  };
})();
