/* In or Out: the club door at night, drawn and lit in code (mock-up).
   Method (from the pixelcore notes): one art pixel = one canvas pixel at a whole-number scale; albedo is unlit
   mid-tone material, LIGHT is computed from real sources (moon, two lanterns, the neon sign, the open door, passing
   headlights); every lit pixel snaps to a material ramp chosen by which light dominates (cool, warm or red), with
   a 4×4 ordered dither only on the seams between steps. Motion in whole pixels on a 30 fps tick.
   API: window.UCDoor = { mount(el), layout(), arrive(name, seed), admit(), refuse(), say(), busy } */
(function () {
  'use strict';
  const NS = 9;                                   // steps per ramp
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const hsh = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n) };
  const lin = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map(c => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4) });
  const srgb = c => { c = Math.max(0, Math.min(1, c)); return Math.round(255 * (c <= .0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - .055)) };

  // ── light colours and materials ──
  const INK = lin(0x0b0a16);
  const LC = { cool: lin(0x8fa6e8), warm: lin(0xffc27a), red: lin(0xff5a5a) };
  const VMAX = 1.25;
  // material albedos (mid-tone, unlit). id → base colour
  const MAT = ['brick', 'brick2', 'mortar', 'stone', 'stone2', 'wood', 'wood2', 'brass', 'iron', 'velvet', 'carpet', 'carpet2', 'pave', 'pave2', 'curb', 'road', 'sky', 'plate', 'pipe', 'sill', 'glassd'];
  const BASE = { brick: 0x6e3b3a, brick2: 0x5e3236, mortar: 0x3a2e38, stone: 0x6f6878, stone2: 0x5d5766, wood: 0x3a2a2a, wood2: 0x302326, brass: 0xc8952e, iron: 0x2c2b36,
    velvet: 0x8e1f2c, carpet: 0x8a2630, carpet2: 0x7a1f2a, pave: 0x4a4c5c, pave2: 0x40424f, curb: 0x66687a, road: 0x262836, sky: 0x1a2048, plate: 0x1e1c2a, pipe: 0x34333f, sill: 0x75707e, glassd: 0x1a2236 };
  const MID = {}; MAT.forEach((m, i) => MID[m] = i + 1);
  // a ramp per material per light family: whole steps, darks drift to the shared ink, lights to the lamp's hue
  const RAMP = {};
  for (const fam of ['cool', 'warm', 'red']) {
    RAMP[fam] = MAT.map(m => { const b = lin(BASE[m]), L = LC[fam], out = [];
      for (let k = 0; k < NS; k++) { const v = (k + .6) / NS * VMAX, d = Math.pow(1 - k / (NS - 1), 2) * .55;
        let c = b.map((x, i) => x * L[i] * v * 1.7); const mx = Math.max(...c); if (mx > .82) c = c.map(x => x * .82 / mx + (mx - .82) * .18);
        c = c.map((x, i) => x * (1 - d) + INK[i] * d); out.push([srgb(c[0]), srgb(c[1]), srgb(c[2])]) }
      return out })
  }

  // ── state ──
  let cv, g, img, W = 0, H = 0, S = 1, DX = 0, GY = 0, tall = false, t0 = performance.now(), raf = 0, last = 0;
  let mat, nx, ny, emi, er, eg, eb, sprA, unit;          // static buffers (rebuilt on resize)
  let dyn;                                        // per-frame material overlay (sprites, rope, door leaf)
  const rain = [], splash = [], moths = [];
  let doorOpen = 0, doorTarget = 0, ropeOpen = 0, ropeTarget = 0, ropeV = 0, doorV = 0, motes = [], neonOn = 1, neonNext = 3000, car = null, carNext = 9000;
  const guests = [];                              // {name, seed, x, y, tx, ty, face, walk, state, alpha}
  let onStep = null;

  // ── geometry helpers ──
  const lantern = s => ({ x: DX + s * 25, y: GY - 40 });
  const neonY = () => GY - (NL ? tall ? 87 : 76 : 74);

  function build() {
    const N = W * H; unit = new Float32Array(N).fill(-1); mat = new Uint8Array(N); nx = new Float32Array(N); ny = new Float32Array(N); emi = new Float32Array(N); er = new Float32Array(N); eg = new Float32Array(N); eb = new Float32Array(N);
    const put = (x, y, m, a = 0, b = 0, u = -1) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; mat[i] = MID[m]; nx[i] = a; ny[i] = b; unit[i] = u };
    const glow = (x, y, hex, k = 1) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x, c = lin(hex); er[i] = c[0] * k; eg[i] = c[1] * k; eb[i] = c[2] * k; emi[i] = 1; mat[i] = 0 };
    const roofY = tall ? Math.max(8, GY - 190) : -10;
    // sky with a few stars and a far roofline (tall screens only)
    for (let y = 0; y < Math.max(0, roofY); y++) for (let x = 0; x < W; x++) put(x, y, 'sky', 0, -.2);
    if (roofY > 0) { for (let i = 0; i < W * roofY / 260; i++) { const x = Math.floor(hsh(i) * W), y = Math.floor(hsh(i + 7) * roofY * .8); glow(x, y, 0xdfe6ff, .35 + hsh(i + 3) * .4) }
      for (let x = 0; x < W; x++) { const h = 6 + Math.floor(hsh(Math.floor(x / 9)) * 14); for (let y = roofY - h; y < roofY; y++) put(x, y, 'iron', 0, 0) }
      for (let x = 0; x < W; x++) put(x, roofY, 'stone2', 0, -.7), put(x, roofY + 1, 'stone', 0, -.4), put(x, roofY + 2, 'mortar', 0, .6) }
    // the brick facade: courses of 4 px, bricks 9 px, each brick a little out of plane, joints deeper
    for (let y = Math.max(0, roofY + 3); y < GY; y++) for (let x = 0; x < W; x++) {
      const row = Math.floor((GY - y) / 4), ly = (GY - y) % 4, off = row % 2 ? 4 : 0, col = Math.floor((x + off) / 9), lx = (x + off) % 9;
      if (ly === 0 || lx === 0) { put(x, y, 'mortar', 0, ly === 0 ? .35 : 0); continue }
      const s = hsh(col * 13.1 + row * 7.7), tx = (s - .5) * .5, tyy = (hsh(s * 9) - .5) * .4;
      put(x, y, s > .78 ? 'brick2' : 'brick', tx, ly === 3 ? -.55 : tyy, hsh(s * 31.7)) }
    // a drainpipe and, on tall screens, an upper window with warm curtains
    { const px = tall ? DX + 62 : DX + 70; for (let y = Math.max(0, roofY + 3); y < GY; y++) { put(px, y, 'pipe', -.6, 0); put(px + 1, y, 'pipe', 0, 0); put(px + 2, y, 'pipe', .6, 0); if ((GY - y) % 23 === 0) for (let k = -1; k < 4; k++) put(px + k, y, 'iron', 0, -.5) } }
    const windows = tall ? [[DX - 30, GY - 140], [DX + 14, GY - 140]] : NL ? [[DX - 92, GY - 104]] : [[DX - 92, GY - 104], [DX + 48, GY - 104]];   // new look: the sign needs that bit of wall
    for (const [wx, wy] of windows) { if (wy < roofY + 6) continue;
      for (let y = wy - 2; y < wy + 26; y++) for (let x = wx - 2; x < wx + 18; x++) put(x, y, 'stone', 0, y === wy - 2 ? -.6 : 0);
      for (let y = wy; y < wy + 24; y++) for (let x = wx; x < wx + 16; x++) { const cur = (x - wx < 4 || x - wx > 11) ? 1 : 0, bar = x === wx + 8 || y === wy + 12;
        if (bar) put(x, y, 'iron', 0, 0); else glow(x, y, cur ? 0x9a4a2a : 0xd8954a, cur ? .5 : .62) }
      for (let x = wx - 3; x < wx + 19; x++) put(x, wy + 25, 'sill', 0, -.8), put(x, wy + 26, 'stone2', 0, .5) }
    // the stone arch round the door
    const dw = 15, dh = 52, top = GY - dh;
    const inArch = (x, y, r) => { const dx = x - DX + .5; if (y >= top + r) return Math.abs(dx) <= r; const yy = (top + r) - y; return dx * dx + yy * yy <= r * r };
    for (let y = top - 9; y < GY; y++) for (let x = DX - 26; x <= DX + 26; x++) {
      if (!inArch(x, y, dw + 6)) continue; if (inArch(x, y, dw)) continue;
      const ang = Math.atan2(y - (top + dw), x - DX + .5), blk = y >= top + dw ? Math.floor((GY - y) / 7) * 2 + (x > DX ? 1 : 0) : Math.floor((ang + Math.PI) / .3), j = y >= top + dw ? (GY - y) % 7 === 0 : Math.abs(((ang + Math.PI) / .3) % 1) < .12;
      put(x, y, j ? 'mortar' : hsh(blk) > .6 ? 'stone2' : 'stone', (x - DX) / 40, inArch(x, y, dw + 5) ? 0 : -.5, hsh(blk * 3.3 + 1)) }
    // keystone
    for (let y = top - 9; y < top - 1; y++) for (let x = DX - 3; x <= DX + 3; x++) put(x, y, 'stone', 0, -.3);
    // the door itself (closed leaf is drawn per frame; here the dark opening and threshold step)
    for (let y = top; y < GY; y++) for (let x = DX - dw; x <= DX + dw; x++) if (inArch(x, y, dw)) put(x, y, 'iron', 0, 0);
    for (let x = DX - 22; x <= DX + 22; x++) { put(x, GY, 'stone', 0, -1); put(x, GY + 1, 'stone2', 0, -.2) }
    // lanterns: iron bracket and cage; the glass is an emitter drawn per frame
    for (const s of [-1, 1]) { const L = lantern(s);
      for (let k = 0; k < 6; k++) put(L.x - s * k, L.y - 8, 'iron', 0, -.5);
      for (let y = L.y - 7; y <= L.y + 7; y++) for (let x = L.x - 4; x <= L.x + 4; x++) { const edge = Math.abs(x - L.x) === 4 || y === L.y - 7 || y === L.y + 7 || y === L.y - 4;
        if (edge) put(x, y, 'iron', (x - L.x) / 5, y < L.y - 4 ? -.6 : 0) }
      for (let x = L.x - 2; x <= L.x + 2; x++) put(x, L.y - 9, 'iron', 0, -.8); put(L.x, L.y - 10, 'brass', 0, -.8) }
    // the neon sign's backing plate
    if (!NL) { const y0 = neonY() - 9, x0 = DX - 39; for (let y = y0; y < y0 + 17; y++) for (let x = x0; x < x0 + 78; x++) put(x, y, 'plate', 0, y === y0 ? -.7 : 0);
      for (const k of [10, 67]) for (let y = y0 - 6; y < y0; y++) put(x0 + k, y, 'iron', 0, 0) }
    // pavement in perspective: rows taller toward the viewer, wet flagstones; the kerb; the road
    const kerb = GY + Math.min(46, Math.round((H - GY) * .7));
    let y = GY + 2, r = 0; while (y < kerb) { const h = 3 + Math.floor(r * 1.3), w = 14 + r * 5, off = r % 2 ? w / 2 : 0;
      for (let yy = y; yy < Math.min(kerb, y + h); yy++) for (let x = 0; x < W; x++) { const j = yy === y || ((x + off) % w) < 1;
        put(x, yy, j ? 'mortar' : hsh(Math.floor((x + off) / w) + r * 31) > .7 ? 'pave2' : 'pave', 0, -1, hsh(Math.floor((x + off) / w) * 5.1 + r * 13)) }
      y += h; r++ }
    for (let yy = kerb; yy < kerb + 3; yy++) for (let x = 0; x < W; x++) put(x, yy, 'curb', 0, yy === kerb ? -1 : .3);
    for (let yy = kerb + 3; yy < H; yy++) for (let x = 0; x < W; x++) put(x, yy, 'road', 0, -1);
    // red carpet: from the step to the kerb, widening toward us
    for (let yy = GY + 2; yy < kerb; yy++) { const k = (yy - GY) / (kerb - GY), hw = Math.round(13 + k * 16);
      for (let x = DX - hw; x <= DX + hw; x++) put(x, yy, Math.abs(x - DX) >= hw - 1 ? 'brass' : 'carpet', 0, -1) }
    // reflection mask and rain columns depend on the pavement
    KERB = kerb;
  }
  let KERB = 0, EM = null;

  // ── lights ──
  const NL = document.documentElement.classList.contains('nlg');
  function lights(t) {
    const fl = s => .9 + .06 * Math.sin(t / 420 + s * 3) + .03 * Math.sin(t / 170 + s * 7) + (hsh(Math.floor(t / 90) + s) > .992 ? -.12 : 0);
    const out = [{ x: 0, y: -400, z: 300, I: .3, fam: 'cool', r: 1e9, dir: true },             // moonlight from the upper left
      { ...lantern(-1), z: 9, I: 1.35 * fl(1), fam: 'warm', r: 46 }, { ...lantern(1), z: 9, I: 1.35 * fl(2), fam: 'warm', r: 46 }];
    if (NL) out.push({ x: DX + 46, y: GY - 40, z: 26, I: 1.75, fam: 'warm', r: 52 });   // new look: a lamp over Horacio, so the dark jacket reads against the wall
    if (NL) out.push({ x: DX, y: neonY() + 15, z: 9, I: 1.05, fam: 'warm', r: 46 }); else if (neonOn > .05) out.push({ x: DX, y: neonY(), z: 7, I: .7 * neonOn, fam: 'red', r: 34 });
    if (doorOpen > .02) out.push({ x: DX, y: GY - 16, z: 2, I: 2.6 * doorOpen, fam: 'warm', r: 70, door: true });
    if (car) out.push({ x: car.x, y: GY - 6, z: 70, I: 1.6 * car.a, fam: 'cool', r: 160 });
    return out }
  // light reaching a point (x,y) with 3-D height z and normal; returns [cool, warm, red]
  function lightAt(L, x, y, z, nX, nY, nZ, ground, omni) {
    let c = .14, w = 0, r = 0;
    for (const l of L) { const dx = l.x - x, dy = l.y - y, dz = l.z - z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, nl = omni ? .75 : (dx * nX + dy * nY + dz * nZ) / d; if (nl <= 0) continue;
      const att = l.dir ? 1 : 1 / (1 + (d / l.r) * (d / l.r) * 2.2), v = l.I * att * (.35 + .65 * nl);
      if (l.door && ground && Math.abs(x - DX) > 9 + z * .42) continue;     // the doorway throws a wedge, not a ball
      if (l.fam === 'cool') c += v; else if (l.fam === 'warm') w += v; else r += v }
    return [c, w, r] }

  // ── the guests: footballers dressed for a night out, side-on, drawn in code (14 × 32, two walking frames) ──
  const SKIN = [0xf1c9a5, 0xe3b28c, 0xc68863, 0x9a6444, 0x6b4430], HAIR = [0x1d1a2b, 0x3b2a20, 0x6b4a2a, 0xb48a4a, 0x8a8a90, 0x2a2030],
    JACK = [0x1d2436, 0x232328, 0x44444e, 0x7a5a3a, 0x324a3e, 0x55262e, 0x2a3550], SHIRT = [0xe9e4d8, 0x1d1a2b, 0xc9d1e0, 0xe9e4d8],
    TROU = [0x1e1e26, 0x2a2f40, 0x3a3a42, 0x2f4a7a, 0x1e1e26], SHOE = [0x111116, 0xe9e4d8, 0x4a2a1a, 0x111116];
  const SPR = {};
  // poses: walk (4 frames: contact, passing, contact, passing), stand, phone (screen lights the face), look (up at the
  // neon), cheer (fist up: let in), slump (head down: turned away); blink closes the eye for a moment
  function sprite(seed, pose = 'stand', f = 0, blink = false) { const key = seed + '|' + pose + f + (blink ? 'b' : ''); if (SPR[key]) return SPR[key];
    const r = k => hsh(seed * 0.0137 + k * 7.31), pick = (a, k) => a[Math.floor(r(k) * a.length) % a.length];
    const w = 16, h = 33, px = new Float32Array(w * h * 4), set = (x, y, hex, e) => { x += 1; if (x < 0 || y < 0 || x >= w || y >= h) return; const c = lin(hex), q = (y * w + x) * 4; px[q] = c[0]; px[q + 1] = c[1]; px[q + 2] = c[2]; px[q + 3] = e ? 2 : 1 };
    const rect = (x0, y0, x1, y1, hex) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, hex) };
    const skin = pick(SKIN, 1), hair = pick(HAIR, 2), jack = pick(JACK, 3), shirt = pick(SHIRT, 4), trou = pick(TROU, 5), shoe = pick(SHOE, 6);
    const style = Math.floor(r(7) * 6), coat = r(8) > .72, puffer = !coat && r(9) > .8, beard = r(10) > .7, tie = !puffer && shirt !== 0x1d1a2b && r(11) > .55, scarf = r(12) > .82;
    const dk = (hex, a = .72) => { const c = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map(v => Math.min(255, Math.round(v * a))); return (c[0] << 16) | (c[1] << 8) | c[2] };
    const walk = pose === 'walk', up = walk && f % 2 ? 1 : 0, Y = y => y + 1 - up, hd = pose === 'slump' ? 1 : 0;   // the body rises on the passing frames
    // legs: the stride opens on contact frames; the back leg is the darker one
    let fx = 0, bx = 0; if (walk && f === 0) { fx = 2; bx = -2 } if (walk && f === 2) { fx = -1; bx = 1 }
    if (walk && f % 2) { fx = 1; bx = 0 }
    rect(5 + bx, Y(20), 6 + bx, 30, dk(trou, .66)); rect(5 + bx, 31, 7 + bx, 31, dk(shoe, .8));
    rect(7 + fx, Y(20), 8 + fx, 30, trou); rect(7 + fx, 31, 10 + fx, 31, shoe); if (walk && f === 0) set(9 + fx, 30, shoe);
    // body: suit jacket, long coat or puffer; a scarf on some
    const bodyBot = coat ? 25 : 20; rect(4, Y(11), 10, Y(bodyBot), jack); rect(4, Y(11), 4, Y(bodyBot), dk(jack, .8));
    if (puffer) for (let y = 12; y <= bodyBot; y += 3) rect(4, Y(y), 10, Y(y), dk(jack, .78));
    if (!puffer) { rect(9, Y(11), 10, Y(14), shirt); if (tie) rect(10, Y(12), 10, Y(17), dk(jack, .55)); rect(8, Y(11), 8, Y(15), dk(jack, .78)) }
    if (scarf) rect(6, Y(10 + hd), 10, Y(11 + hd), 0x7a2a2a), rect(9, Y(12), 10, Y(15), 0x7a2a2a);
    // the near arm
    const armc = dk(jack, .82);
    if (pose === 'phone') { rect(6, Y(12), 7, Y(16), armc); rect(8, Y(15), 9, Y(16), armc); rect(9, Y(9), 10, Y(14), armc); set(10, Y(8), skin); rect(11, Y(5), 11, Y(9), 0x14141c); set(11, Y(6), 0xbfe6ff, true); set(11, Y(7), 0x9fd0ff, true) }
    else if (pose === 'cheer') { rect(7, Y(3), 8, Y(13), armc); rect(7, Y(1), 8, Y(2), skin) }
    else { const ax = walk ? [-2, 0, 2, 0][f] : 0; rect(6 + (ax > 0 ? 1 : 0), Y(12), 7 + (ax > 0 ? 1 : 0), Y(17), armc); rect(6 + ax, Y(18), 7 + ax, Y(20), armc); rect(6 + ax, Y(21), 7 + ax, Y(22), skin) }
    // neck and head (head down when turned away, up at the neon when looking)
    const hy = hd, hx = pose === 'slump' ? 1 : 0;
    rect(6, Y(9), 8, Y(10), dk(skin, .85)); rect(4 + hx, Y(2 + hy), 9 + hx, Y(8 + hy), skin);
    set(10 + hx, Y(5 + hy), skin); set(10 + hx, Y(6 + hy), dk(skin, .85)); set(5 + hx, Y(5 + hy), dk(skin, .8));
    if (!blink) set(8 + hx, Y((pose === 'look' ? 3 : 4) + hy), 0x1d1a2b); else set(8 + hx, Y(4 + hy), dk(skin, .8));
    if (pose === 'phone') { set(9, Y(4), 0xd8eaff); set(9, Y(5), 0xd8eaff) }    // the screen's glow on the cheek
    const H2 = (x0, y0, x1, y1, c) => rect(x0 + hx, Y(y0 + hy), x1 + hx, Y(y1 + hy), c);
    if (style === 0) H2(4, 1, 9, 2, hair), H2(4, 3, 4, 4, hair);
    else if (style === 1) H2(4, 1, 9, 2, hair), H2(3, 2, 4, 6, hair), H2(9, 3, 9, 3, hair);
    else if (style === 2) H2(4, 0, 10, 2, hair), H2(3, 1, 4, 5, hair), H2(10, 1, 10, 1, hair);
    else if (style === 3) { H2(3, 0, 10, 2, hair); H2(2, 2, 4, 7, hair); for (const [x, y] of [[3, 0], [6, 0], [9, 0], [10, 2], [2, 4]]) H2(x, y, x, y, dk(hair, 1.3)) }
    else if (style === 4) H2(4, 1, 9, 2, hair), H2(2, 2, 4, 11, hair);
    if (beard || style === 5) H2(6, 7, 9, 8, style === 5 ? HAIR[0] : hair), H2(10, 7, 10, 7, style === 5 ? HAIR[0] : hair);
    return SPR[key] = { w, h, px } }
  const QX = k => DX - (tall ? 36 : 56) - k * (tall ? 16 : 19), QY = () => GY + 9;                  // the queue along the wall
  const ROPE = () => ({ x: DX, y: GY + 15 });   // the spot in front of the rope

  // ── a frame ──
  function frame(now) {
    raf = requestAnimationFrame(frame); if (now - last < 32) return; const dt = Math.min(100, now - last); last = now; const t = now - t0;
    step(dt, t); render(t) }
  function step(dt, t) {
    { const k = dt / 16; ropeV += ((ropeTarget - ropeOpen) * .045 - ropeV * .12) * k; ropeOpen = Math.max(-.15, Math.min(1.18, ropeOpen + ropeV * k));
      doorV += ((doorTarget - doorOpen) * .03 - doorV * .2) * k; doorOpen = Math.max(0, Math.min(1.06, doorOpen + doorV * k)) }
    // dust in the doorway's light
    if (doorOpen > .3 && motes.length < 18 && hsh(t) > .82) motes.push({ x: DX + (hsh(t + 1) - .5) * 26, y: GY - 2 - hsh(t + 2) * 40, vx: (hsh(t + 3) - .5) * .01, vy: -.004 - hsh(t + 4) * .006, t: 0, life: 1800 });
    for (const m of motes) { m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt } while (motes.length && motes[0].t > motes[0].life) motes.shift();
    neonNext -= dt; if (neonNext < 0) { neonOn = neonOn > .5 ? (hsh(t) > .5 ? .15 : 0) : 1; neonNext = neonOn > .5 ? 12000 + hsh(t + 1) * 18000 : 70 + hsh(t + 2) * 120 }
    carNext -= dt; if (!car && carNext < 0) { car = { x: W + 120, a: 0 }; carNext = 38000 + hsh(t) * 30000 }
    if (car) { car.x -= dt * .11; car.a = Math.min(1, Math.max(0, 1 - Math.abs(car.x - W / 2) / (W * .9))); if (car.x < -140) car = null }
    // rain
    const want = Math.round(W * H / 950); while (rain.length < want) rain.push({ x: hsh(rain.length * 3.3 + t) * W, y: hsh(rain.length + t) * H, s: 1.8 + hsh(rain.length) * 1.2, z: hsh(rain.length * 9) });
    for (const d of rain) { d.y += d.s * dt / 33; d.x -= .25 * dt / 33; const floor = GY + 2 + d.z * (H - GY - 2);
      if (d.y > floor) { if (d.y < H) splash.push({ x: Math.round(d.x), y: Math.round(floor), t: 0, ring: d.z > .6 && d.z < .67 }); d.y = -4 - hsh(d.x + t) * 30; d.x = hsh(d.x * 7 + t) * (W + 40) } }
    for (const s of splash) s.t += dt; for (let i = splash.length - 1; i >= 0; i--) if (splash[i].t > (splash[i].ring ? 520 : 180)) splash.splice(i, 1);
    // moths round each lantern
    while (moths.length < 2) moths.push({ s: moths.length < 2 ? -1 : 1, a: hsh(moths.length) * 6, r: 6 + hsh(moths.length + 4) * 5 });
    for (const m of moths) m.a += dt * (.0016 + m.r * .00008);
    // guests walk in whole pixels
    for (const gu of guests) { const dx = gu.tx - gu.x, dy = gu.ty - gu.y, d = Math.hypot(dx, dy);
      if (d > .6) { const sp = Math.min(d, dt * .025 * (gu.fast || 1)); gu.x += dx / d * sp; gu.y += dy / d * sp; gu.face = Math.abs(dx) > .3 ? Math.sign(dx) : gu.face; gu.walk += dt; gu.dist = (gu.dist || 0) + sp } else { gu.walk = 0; if (gu.arrive) { const f = gu.arrive; gu.arrive = null; f() } }
      gu.actT = (gu.actT || 0) - dt; if (gu.actT <= 0) { const k = hsh(gu.seed + t * .001); gu.act = gu.walk ? null : k < .14 ? 'phone' : k < .22 ? 'look' : null; gu.actT = gu.act === 'phone' ? 3500 + k * 3000 : 3500 + k * 6000 }
      gu.blinkT = (gu.blinkT || 2000 + hsh(gu.seed) * 3000) - dt; if (gu.blinkT < -130) gu.blinkT = 3500 + hsh(gu.seed + t) * 5000;
      if (gu.fade) gu.alpha = Math.max(0, gu.alpha - dt * .004) }
    for (let i = guests.length - 1; i >= 0; i--) if (guests[i].alpha <= 0 || guests[i].x < -60 || guests[i].x > W + 60) guests.splice(i, 1) }

  function render(t) {
    const L = lights(t), d = img.data, N = W * H, lum = new Float32Array(N); if (!EM || EM.length !== N) EM = new Uint8Array(N); else EM.fill(0);
    // overlay: the door leaf (opens inward, from the right hinge), the rope, the guests
    const ov = new Int16Array(N).fill(-1), ovn = [], ovc = [];
    const leaf = Math.round(30 * (1 - Math.min(1, doorOpen) * .82)), dw = 15, top = GY - 52;
    const inside = (x, y) => { const dx = x - DX + .5; if (y >= top + dw) return Math.abs(dx) <= dw; const yy = top + dw - y; return dx * dx + yy * yy <= dw * dw };
    for (let i = 0; i < N; i++) { const m = mat[i]; let r = 0, gg = 0, b = 0; const x = i % W, y = (i / W) | 0;
      if (emi[i]) { if (y > GY - 150) EM[i] = 1; const tw = y < GY - 150 ? (hsh(i + Math.floor(t / 600)) > .97 ? .4 : 1) : 1; r = er[i] * tw; gg = eg[i] * tw; b = eb[i] * tw; d[i * 4] = srgb(r); d[i * 4 + 1] = srgb(gg); d[i * 4 + 2] = srgb(b); d[i * 4 + 3] = 255; lum[i] = (r + gg + b) / 3; continue }
      // the doorway: the leaf, and behind it the party when it opens
      if (inside(x, y) && y < GY) { const lx = x - (DX - dw);
        if (lx >= 31 - leaf && doorOpen < .98) { // wooden leaf in perspective, planks, studs, brass ring, gold inlay
          const u = (lx - (31 - leaf)) / Math.max(1, leaf), plank = Math.floor(u * 6), stud = (Math.round(u * 30) % 6 === 2) && (GY - y) % 9 === 4, inlay = (Math.abs(u - .1) < .03 || Math.abs(u - .9) < .03) && y > top + 8 && y < GY - 4;
          const mm = stud || inlay ? 'brass' : plank % 2 ? 'wood2' : 'wood'; const lt = lightAt(L, x, y, 0, -doorOpen * .8, 0, 1);
          const k = shade(lt, MID[mm], x, y); d.set(k, i * 4); d[i * 4 + 3] = 255; lum[i] = (k[0] + k[1] + k[2]) / 765; continue }
        // the party inside: warm light, dancers on the beat
        const beat = Math.floor(t / 250) % 2, depth = (y - top) / 52, glowv = .5 + .25 * doorOpen;
        let c = [glowv * (.95 - depth * .35), glowv * (.42 - depth * .2), glowv * (.14 - depth * .06)];
        const spot = Math.abs(((x - DX) + 30 * Math.sin(t / 900)) % 14) < 3 && y < top + 22; if (spot) c = c.map(v => v * 1.35);
        const dancer = [-9, -3, 3, 9].some((o, k) => { const cx = DX + o + Math.round(Math.sin(t / 800 + k * 2) * 1.5), up = (k + beat) % 2 ? 2 : 0, head = GY - 21 - up;
          return (Math.abs(x - cx) <= 1 && y >= head && y <= head + 2) || (Math.abs(x - cx) <= 2 && y > head + 2 && y < GY - 2) || (k % 2 === beat && Math.abs(x - cx - 3) < 1 && y > head - 2 && y < head + 3) });
        if (dancer) c = [.05, .02, .04];
        d[i * 4] = srgb(c[0]); d[i * 4 + 1] = srgb(c[1]); d[i * 4 + 2] = srgb(c[2]); d[i * 4 + 3] = 255; lum[i] = (c[0] + c[1] + c[2]) / 3; if (!dancer) EM[i] = 1; continue }
      if (!m) { d[i * 4 + 3] = 255; continue }
      const ground = y > GY + 1, z = ground ? (y - GY) * 2.2 : 0, lt = ground ? lightAt(L, x, GY, z, 0, -1, .15, true) : lightAt(L, x, y, 0, nx[i], ny[i], 1);
      const k = shade(lt, m, x, y, unit[i]); d[i * 4] = k[0]; d[i * 4 + 1] = k[1]; d[i * 4 + 2] = k[2]; d[i * 4 + 3] = 255; lum[i] = (k[0] + k[1] + k[2]) / 765 }
    // lantern glass and neon: emitters with their own ramps
    for (const s of [-1, 1]) { const Lp = lantern(s), f = L[s < 0 ? 1 : 2].I / 1.35;
      for (let y = Lp.y - 3; y <= Lp.y + 6; y++) for (let x = Lp.x - 3; x <= Lp.x + 3; x++) { if (y >= 0) EM[y * W + x] = 1; const core = Math.abs(x - Lp.x) <= 1 && y > Lp.y - 1 && y < Lp.y + 5, c = core ? [1, .92 * f, .6 * f] : [.95 * f, .55 * f, .2 * f]; put4(d, x, y, c, lum) } }
    neon(d, lum, t);
    // the rope: brass posts and a velvet rope that sags, unhooked on the left when someone goes in
    rope(d, lum, L);
    // the guests, lit where they stand, in depth order
    const gs = guests.slice().sort((a, b) => a.y - b.y);
    for (const gu of gs) drawGuest(d, lum, gu, L, t, inside);
    // wet pavement: bright things above the ground line reflect as broken vertical streaks
    for (let y = GY + 2; y < H; y++) { const dist = y - GY, my = GY - 1 - Math.round(dist * .7); if (my < 0) continue;
      for (let x = 0; x < W; x++) { const rx = x + Math.round(Math.sin(y * .9 + t / 300) * (dist > 20 ? 1 : 0)); if (rx < 0 || rx >= W) continue; const s = my * W + rx, i = y * W + x;
        if (!EM[s]) continue; if ((dist + (x >> 2)) % 3 === 0) continue;   // broken by ripples, never a checker
        const a = (y < KERB ? .55 : .32) * Math.max(.25, 1 - dist / 60);
        d[i * 4] += (d[s * 4] - d[i * 4]) * a; d[i * 4 + 1] += (d[s * 4 + 1] - d[i * 4 + 1]) * a; d[i * 4 + 2] += (d[s * 4 + 2] - d[i * 4 + 2]) * a } }
    // rain: lit by whatever is near it; splashes on the stones
    for (const r of rain) { const x = Math.round(r.x), y = Math.round(r.y); if (x < 0 || x >= W) continue; const lt = lightAt(L, x, y, 10, 0, 0, 1), v = Math.min(1, .22 + lt[1] * .8 + lt[0] * .3 + lt[2] * .4);
      const c = [Math.round(150 * v + 40 * lt[1]), Math.round(165 * v + 20 * lt[1]), Math.round(200 * v)]; for (let k = 0; k < 3; k++) px(d, x, y + k, c, .6 + (r.z > .5 ? .3 : 0)) }
    for (const m of motes) { const a = Math.min(1, m.t / 300, (m.life - m.t) / 400) * doorOpen; if (a > .2) px(d, Math.round(m.x), Math.round(m.y), [255, 214, 150], a * .8) }
    for (const s of splash) { if (s.ring) { const rr = 1 + s.t / 70; for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2; px(d, Math.round(s.x + Math.cos(an) * rr * 2), Math.round(s.y + Math.sin(an) * rr * .6), [120, 132, 168], .5 * (1 - s.t / 520)) } continue } const c = [150, 160, 190]; px(d, s.x - 1, s.y, c, .7); px(d, s.x + 1, s.y, c, .7); if (s.t < 80) px(d, s.x, s.y - 1, c, .7) }
    for (const m of moths) { const Lp = lantern(m.s), x = Math.round(Lp.x + Math.cos(m.a) * m.r), y = Math.round(Lp.y + Math.sin(m.a * 1.3) * m.r * .6); px(d, x, y, [235, 220, 190], 1) }
    if (NL) sign(d, t);   // again, so no rain runs over the letters
    // a faint bloom round the strongest emitters: ordered-dither rings, not a smooth glow
    g.putImageData(img, 0, 0) }

  function shade(lt, m, x, y, u = -1) {
    const tot = lt[0] + lt[1] + lt[2], b = u >= 0 ? u : BAY[(y & 3) * 4 + (x & 3)], k = Math.max(0, Math.min(NS - 1, Math.floor(tot / VMAX * NS + (b - .5) * (u >= 0 ? .95 : .38))));
    const fam = lt[2] / tot > .4 + (b - .5) * .2 ? 'red' : lt[1] / tot > .45 + (b - .5) * .3 ? 'warm' : 'cool';
    return RAMP[fam][m - 1][k] }
  function put4(d, x, y, c, lum) { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; d[i * 4] = srgb(c[0]); d[i * 4 + 1] = srgb(c[1]); d[i * 4 + 2] = srgb(c[2]); lum[i] = (c[0] + c[1] + c[2]) / 3 }
  function px(d, x, y, c, a) { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = d[i] + (c[0] - d[i]) * a; d[i + 1] = d[i + 1] + (c[1] - d[i + 1]) * a; d[i + 2] = d[i + 2] + (c[2] - d[i + 2]) * a }
  function bloom(d, cx, cy, r, c, a) { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { const q = Math.hypot(x - cx, (y - cy) * 1.1) / r; if (q > 1 || q < .35) continue; if (BAY[(y & 3) * 4 + (x & 3)] > (1 - q) * a * 2.4) continue; px(d, x, y, c, .35) } }
  // the neon: "IN OR OUT" in 3×5 tube letters on the plate; a letter stutters now and then
  const FONT = { I: '111010010010111', N: '10011101101110011001', O: '111101101101111', R: '110101110101101', U: '101101101101111', T: '111010010010010', ' ': '000000000000000' };
  // new look: a proper lit sign. Solid two-pixel letters on a dark board in a brass frame with bulbs; IN green, OUT red. Nothing flickers over the words
  const BIG = { I: ['111', '010', '010', '010', '010', '010', '111'], N: ['10001', '11001', '11101', '10111', '10011', '10001', '10001'], O: ['01110', '11011', '10001', '10001', '10001', '11011', '01110'], R: ['11110', '10011', '10011', '11110', '11100', '10110', '10011'], U: ['10001', '10001', '10001', '10001', '10001', '11011', '01110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'] };
  const WORDS = [['IN', [118, 236, 150], [36, 128, 78]], ['OR', [253, 243, 220], [150, 132, 100]], ['OUT', [255, 128, 108], [160, 38, 44]]];
  function sign(d, t) { const cy = neonY(), hw = 54, hh = 13, box = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) px(d, x, y, c, 1) };
    for (const k of [-34, 34]) box(DX + k, cy - hh - 6, DX + k + 1, cy - hh, [16, 18, 30]);
    box(DX - hw - 1, cy - hh - 1, DX + hw + 1, cy + hh + 2, [10, 14, 24]); box(DX - hw, cy - hh, DX + hw, cy + hh, [201, 143, 30]); box(DX - hw, cy - hh, DX + hw, cy - hh, [255, 228, 138]);
    box(DX - hw + 3, cy - hh + 3, DX + hw - 3, cy + hh - 3, [10, 14, 24]); box(DX - hw + 4, cy - hh + 4, DX + hw - 4, cy + hh - 4, [22, 28, 48]);
    // bulbs in the frame: every other one lit, changing over slowly
    const ph = Math.floor(t / 900) % 2, bulb = (x, y, k) => { const on = (k + ph) % 2; px(d, x, y, on ? [255, 251, 230] : [138, 90, 30], 1); px(d, x + 1, y, on ? [255, 228, 138] : [120, 76, 26], 1) };
    let k = 0; for (let x = DX - hw + 3; x <= DX + hw - 4; x += 6, k++) { bulb(x, cy - hh + 1, k); bulb(x, cy + hh - 1, k + 1) }
    let w = 0; for (const [s] of WORDS) for (const c of s) w += BIG[c][0].length * 2 + 2; w += 2 * 6 - 2; let x = DX - Math.floor(w / 2) + 1;
    for (const [s, hi, lo] of WORDS) { for (const c of s) { const b = BIG[c]; for (const pass of [1, 0]) b.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') { const X = x + i * 2, Y = cy - 7 + j * 2; box(X + pass, Y + pass, X + 1 + pass, Y + 1 + pass, pass ? lo : hi); if (!pass && EM && Y >= 0) EM[Y * W + X] = 1 } }); x += b[0].length * 2 + 2 } x += 6 } }
  function neon(d, lum, t) { if (NL) return sign(d, t); const s = 'IN OR OUT', y0 = neonY() - 5; let x = DX - 35;
    for (let k = 0; k < s.length; k++) { const b = FONT[s[k]]; if (s[k] === ' ') { x += 4; continue } const dead = k === 7 && hsh(Math.floor(t / 240)) > .975, on = neonOn * (dead ? .2 : 1);
      const cw = b.length / 5; for (let i = 0; i < b.length; i++) if (b[i] === '1') { const xx = x + (i % cw) * 2, yy = y0 + ((i / cw) | 0) * 2;
        const hot = on > .5, c = hot ? [1, .3, .32] : [.22, .05, .07], core = hot ? [1, .78, .72] : c;
        put4(d, xx, yy, c, lum); put4(d, xx + 1, yy, c, lum); put4(d, xx, yy + 1, core, lum); put4(d, xx + 1, yy + 1, c, lum); if (hot && yy >= 0) EM[yy * W + xx] = 1 }
      x += cw * 2 + 2 } }
  function rope(d, lum, L) { const p = ROPE(), ax = DX - 22, bx = DX + 22, py = p.y - 3;
    const post = x => { for (let y = py - 15; y <= py; y++) for (let k = 0; k < 3; k++) shadePut(d, lum, x + k, y, MID.brass, L, k - 1, 0);
      for (let yy = py - 19; yy <= py - 16; yy++) for (let k = -1; k <= 3; k++) if (Math.hypot(k - 1, yy - (py - 17.5)) < 2.4) shadePut(d, lum, x + k, yy, MID.brass, L, (k - 1) / 2, (yy - (py - 17.5)) / 2);
      for (let k = -2; k <= 4; k++) shadePut(d, lum, x + k, py + 1, MID.brass, L, 0, -1), shadePut(d, lum, x + k, py + 2, MID.iron, L, 0, 0) };
    post(ax); post(bx);
    // the rope: a sag between the posts; opened, it hangs down from the right post
    for (let s = 0; s <= 1; s += 1 / 70) { let x, y; const sag = 5;
      const xc = ax + 3 + (bx - ax - 3) * s, yc = py - 13 + Math.sin(s * Math.PI) * sag;
      const xh = bx + 1 + Math.sin((1 - s) * 2) * 1.5, yh = py - 13 + (1 - s) * 13;
      x = Math.round(xc + (xh - xc) * ropeOpen); y = Math.round(yc + (yh - yc) * ropeOpen);
      shadePut(d, lum, x, y, MID.velvet, L, 0, -.7); shadePut(d, lum, x, y + 1, MID.velvet, L, 0, .2); shadePut(d, lum, x, y + 2, MID.velvet, L, 0, .8) } }
  function shadePut(d, lum, x, y, m, L, a, b) { if (x < 0 || y < 0 || x >= W || y >= H) return; const z = Math.max(0, (y - GY) * 2.2), k = shade(lightAt(L, x, y, z, a, b, 1), m, x, y), i = y * W + x; d[i * 4] = k[0]; d[i * 4 + 1] = k[1]; d[i * 4 + 2] = k[2]; lum[i] = (k[0] + k[1] + k[2]) / 765 }
  function drawGuest(d, lum, gu, L, t, inside) { const pose = gu.walk ? 'walk' : gu.mood || gu.act || 'stand', f = gu.walk ? Math.floor((gu.dist || 0) / 3) % 4 : 0, s = sprite(gu.seed, pose, f, gu.blinkT < 0 && !gu.walk); if (!s.px) return;
    const x0 = Math.round(gu.x - s.w / 2), y0 = Math.round(gu.y - s.h), z = Math.max(0, (gu.y - GY) * 2.2), bob = 0;
    const lt = lightAt(L, gu.x, gu.y - 16, z, 0, 0, 1, false, true), rim = lightAt(L, gu.x, gu.y - 12, z, gu.x < DX ? 1 : -1, 0, .3);
    // shadow on the ground
    for (let k = -10; k <= 10; k++) { const xx = Math.round(gu.x) + k, yy = Math.round(gu.y); if (xx >= 0 && xx < W && yy < H && yy > 0) px(d, xx, yy, [8, 8, 16], .45 * gu.alpha * (1 - Math.abs(k) / 11)) }
    for (let yy = 0; yy < s.h; yy++) for (let xx = 0; xx < s.w; xx++) { const q = (yy * s.w + (gu.face < 0 ? s.w - 1 - xx : xx)) * 4; if (!s.px[q + 3]) continue;
      const X = x0 + xx, Y = y0 + yy + bob; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      if (gu.inDoor && !(inside(X, Y) && Y < GY + 1)) continue;   // walking into the doorway: only the part inside the arch shows
      if (s.px[q + 3] === 2) { const i = (Y * W + X) * 4; d[i] = srgb(s.px[q]); d[i + 1] = srgb(s.px[q + 1]); d[i + 2] = srgb(s.px[q + 2]); continue }   // a phone screen: its own light
      const edge = !s.px[q + 3 + (gu.face < 0 ? -4 : 4)] || xx === s.w - 1, li = [lt[0] + (edge ? rim[0] * .6 : 0), lt[1] + (edge ? rim[1] * .8 : 0), lt[2]];
      const tl = li[0] + li[1] + li[2] + 1e-6, v = Math.round(Math.min(1.1, .32 + tl * .7) * 8) / 8; let c = [0, 1, 2].map(i => s.px[q + i] * v * (.84 + .16 * (li[0] * LC.cool[i] + li[1] * LC.warm[i] * 1.3 + li[2] * LC.red[i]) / tl));
      const b = BAY[(Y & 3) * 4 + (X & 3)]; c = c.map(v => Math.min(1, v));
      const i = (Y * W + X) * 4, a = gu.alpha; d[i] = d[i] + (srgb(c[0]) - d[i]) * a; d[i + 1] = d[i + 1] + (srgb(c[1]) - d[i + 1]) * a; d[i + 2] = d[i + 2] + (srgb(c[2]) - d[i + 2]) * a; lum[Y * W + X] = (c[0] + c[1] + c[2]) / 3 * .6 } }

  // ── size: whole-number scale, short side about 180 art px ──
  // the site zooms pages to 90%: measure the window in the page's own px so the scene fills it
  function size() { const Zm = parseFloat(getComputedStyle(document.documentElement).zoom) || 1, vw = innerWidth / Zm, vh = innerHeight / Zm; tall = vh > vw; S = Math.max(1, Math.round(tall ? vw / 132 : vh / (window.UC_DOOR_BASE || 150)));   // a small window (a landing-page tile) can ask for a closer view
    const w = Math.ceil(vw / S), h = Math.ceil(vh / S); if (w === W && h === H) return; W = w; H = h;
    DX = tall ? Math.round(W * .4) : Math.min(W - 72, Math.round(W * .74)); GY = tall ? Math.round(H * .5) : H - Math.round(H * .25);
    cv.width = W; cv.height = H; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px'; g = cv.getContext('2d'); img = g.createImageData(W, H); build();
    guests.forEach((gu, k) => { if (gu.q != null) { gu.x = gu.tx = QX(gu.q); gu.y = gu.ty = QY() } });
    if (onStep) onStep() }

  // a queue of waiting guests (they shuffle forward)
  function fillQueue() { const q = guests.filter(g => g.q != null); for (let k = q.length; k < 7; k++) { const seed = Math.floor(hsh(k + q.length * 17 + performance.now()) * 9999); guests.push({ name: '', seed, x: QX(k) - 40, y: QY() + (k % 2), tx: QX(k), ty: QY(), face: 1, walk: 0, alpha: 1, q: k }) } }
  function shuffle() { guests.filter(g => g.q != null).forEach((g, k) => { g.q = k; g.tx = QX(k) }); fillQueue() }

  const API = {
    mount(el) { cv = document.createElement('canvas'); cv.className = 'uc-door'; el.appendChild(cv); addEventListener('resize', size); size(); fillQueue(); guests.forEach(g => { g.x = g.tx }); last = performance.now(); raf = requestAnimationFrame(frame) },
    // where things are, in CSS px (for the name card and Horacio)
    layout() { const p = ROPE(); return { S, W, H, DX: DX * S, GY: GY * S, rope: { x: p.x * S, y: p.y * S }, door: { x: DX * S, top: (GY - 52) * S }, tall } },
    onLayout(f) { onStep = f },
    // the front of the queue walks up to the rope; resolves when it's there
    arrive(name, seed) { return new Promise(res => { let gu = guests.find(g => g.q === 0); if (!gu) { fillQueue(); gu = guests.find(g => g.q === 0) }
      gu.q = null; gu.name = name; gu.fast = 1.7; if (seed != null) gu.seed = seed; const p = ROPE(); gu.tx = p.x - 2; gu.ty = p.y + 11; gu.arrive = () => { gu.face = 1; res(gu) }; API.cur = gu; API.last = gu; shuffle() }) },
    // in: the rope swings open, the door opens, the guest walks in, all closes behind them
    admit() { const gu = API.cur; if (!gu) return Promise.resolve(); API.cur = null; ropeTarget = 1; doorTarget = 1; dj(true); gu.mood = 'cheer';
      return new Promise(res => setTimeout(() => { gu.mood = null; gu.tx = DX; gu.ty = GY + 1; gu.fast = 1.2; gu.arrive = () => { gu.inDoor = true; gu.ty = GY - 4; gu.fade = true; setTimeout(() => { doorTarget = 0; ropeTarget = 0; dj(false); res() }, 650) } }, 380)) },
    // out: they turn and walk off into the rain
    refuse() { const gu = API.cur; if (!gu) return Promise.resolve(); API.cur = null; gu.mood = 'slump'; gu.fade = false; return new Promise(res => setTimeout(() => { gu.face = 1; gu.tx = W + 50; gu.ty = KERB - 4; gu.fast = .8; setTimeout(res, 500) }, 450)) },
    cur: null,
    // the guest at the rope (or walking up), in CSS px: the name card goes over their head
    guestPos() { const gu = API.cur || API.last; if (!gu) return null; return { x: gu.x * S, y: (gu.y - 35) * S, S, alpha: gu.alpha } },
    // where Horacio stands: just left of the left post
    hostPos() { return { x: (DX + 47) * S, y: (GY + 15) * S, h: (NL ? (H > W ? 46 : 52) : 40) * S, side: 1 } }
  };
  // the music behind the door: a muffled kick and bass while it's open
  let AC = null, beatT = 0;
  function dj(on) { try { if (!on) { clearInterval(beatT); return } AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); clearInterval(beatT); let n = 0;
    const hit = () => { const t = AC.currentTime, o = AC.createOscillator(), gg = AC.createGain(), lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600 * doorOpen + 120;
      o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + .15); gg.gain.setValueAtTime(.18 * Math.max(.2, doorOpen), t); gg.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(gg).connect(lp).connect(AC.destination); o.start(t); o.stop(t + .3);
      if (n % 2) { const b = AC.createOscillator(), bg = AC.createGain(); b.type = 'sawtooth'; b.frequency.value = [55, 55, 65, 49][(n >> 1) % 4]; bg.gain.setValueAtTime(.05 * doorOpen, t); bg.gain.exponentialRampToValueAtTime(.001, t + .22); b.connect(bg).connect(lp); b.start(t); b.stop(t + .25) } n++ };
    hit(); beatT = setInterval(hit, 250) } catch { } }
  window.UCDoor = API;
})();
