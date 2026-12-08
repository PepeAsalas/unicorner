/* The 3D world for "The useless superpower": blocky toy people and rooms, built with three.js (r149, three.min.js).
   W3D.build(renderer) → { scene, rooms, people, ... }; everything is placed in world units (1 = a head). */
(function () {
  const T = THREE; T.ColorManagement.legacyMode = false;
  const tex = (w, h, draw, rep = [1, 1]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; };
  const mat = (color, o = {}) => new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.82, metalness: 0 }, o));
  function box(w, h, d, m, x = 0, y = 0, z = 0, parent) {
    const geo = new T.BoxGeometry(w, h, d); const me = new T.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; if (parent) parent.add(me); return me; }
  function rbox(w, h, d, r, m, x = 0, y = 0, z = 0, parent) {   // a softly rounded box (toy look)
    const s = new T.Shape(), hw = w / 2 - r, hh = h / 2 - r;
    s.moveTo(-hw, -h / 2); s.lineTo(hw, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -hh); s.lineTo(w / 2, hh); s.quadraticCurveTo(w / 2, h / 2, hw, h / 2);
    s.lineTo(-hw, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, hh); s.lineTo(-w / 2, -hh); s.quadraticCurveTo(-w / 2, -h / 2, -hw, -h / 2);
    const geo = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.9, bevelSegments: 3, curveSegments: 6 });
    geo.translate(0, 0, -(d - 2 * r) / 2); const me = new T.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; if (parent) parent.add(me); return me; }

  // ── faces: drawn on a canvas, swapped by mood ──
  const FACE = {};
  function face(skin, mood, blink) {
    const k = skin + mood + blink; if (FACE[k]) return FACE[k];
    FACE[k] = tex(128, 128, (g) => {
      g.fillStyle = skin; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#1a1426';
      const eye = (x) => { if (blink) { g.fillRect(x - 9, 58, 18, 5); return; }
        if (mood === 'shock') { g.beginPath(); g.ellipse(x, 56, 10, 13, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + 3, 51, 4, 4, 0, 0, 7); g.fill(); g.fillStyle = '#1a1426'; return; }
        g.beginPath(); g.ellipse(x, 56, 8, 11, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + 3, 51, 3.5, 3.5, 0, 0, 7); g.fill(); g.fillStyle = '#1a1426'; };
      eye(42); eye(86);
      g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = '#1a1426';
      if (mood === 'angry') { g.beginPath(); g.moveTo(26, 34); g.lineTo(52, 46); g.moveTo(102, 34); g.lineTo(76, 46); g.stroke(); g.beginPath(); g.arc(64, 104, 14, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
      else if (mood === 'sad') { g.beginPath(); g.moveTo(28, 44); g.lineTo(50, 34); g.moveTo(100, 44); g.lineTo(78, 34); g.stroke(); g.beginPath(); g.arc(64, 104, 16, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); g.fillStyle = '#7fc7ff'; g.beginPath(); g.ellipse(94, 76, 5, 8, 0, 0, 7); g.fill(); }
      else if (mood === 'shock') { g.fillStyle = '#5a1a2a'; g.beginPath(); g.ellipse(64, 96, 9, 12, 0, 0, 7); g.fill(); }
      else if (mood === 'talk') { g.fillStyle = '#5a1a2a'; g.beginPath(); g.ellipse(64, 92, 14, 9, 0, 0, Math.PI); g.fill(); g.fillStyle = '#e8606a'; g.beginPath(); g.ellipse(64, 96, 8, 4, 0, 0, Math.PI); g.fill(); }
      else if (mood === 'happy' || mood === 'grin') { g.beginPath(); g.arc(64, 80, mood === 'grin' ? 20 : 16, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
      else { g.beginPath(); g.moveTo(52, 92); g.lineTo(76, 92); g.stroke(); }
      g.fillStyle = 'rgba(232,96,106,.35)'; g.beginPath(); g.ellipse(24, 80, 10, 6, 0, 0, 7); g.ellipse(104, 80, 10, 6, 0, 0, 7); g.fill();
    });
    return FACE[k];
  }

  // ── a blocky person. Origin at the feet. Faces +z. ──
  const LOOKS = {
    hero: { skin: '#f1c27d', hair: '#3a2416', top: '#3a6ea5', pants: '#2b2f45', shoe: '#f2f2f2', style: 'messy' },
    mum: { skin: '#e0ac69', hair: '#7a3b1e', top: '#c8473b', pants: '#3a3a4a', shoe: '#2a2a2a', style: 'bun' },
    dad: { skin: '#dfa76a', hair: '#6a6a6a', top: '#4f7b4a', pants: '#2b2f45', shoe: '#2a2a2a', style: 'bald', beard: '#6a6a6a' },
    nan: { skin: '#f3d2b0', hair: '#e2e2e2', style: 'curly', top: '#8a5aa8', pants: '#3a3a4a', shoe: '#2a2a2a' },
    date: { skin: '#c68642', hair: '#1a1110', style: 'long', top: '#e8d24a', pants: '#2b2f45', shoe: '#c8473b' },
    m1: { skin: '#8d5524', hair: '#151515', style: 'short', top: '#f2c230', pants: '#3a3a4a', shoe: '#fff' },
    m2: { skin: '#f1c27d', hair: '#c9772b', style: 'curly', top: '#2f9a62', pants: '#2b2f45', shoe: '#fff' },
    m3: { skin: '#e0ac69', hair: '#222', style: 'cap', top: '#c8473b', pants: '#3a3a4a', shoe: '#fff', cap: '#1d1a2b' },
  };
  function person(key) {
    const L = LOOKS[key], root = new T.Group(), skin = mat(L.skin), top = mat(L.top), pants = mat(L.pants), hair = mat(L.hair, { roughness: 0.95 }), shoe = mat(L.shoe);
    const hips = new T.Group(); hips.position.y = 0.95; root.add(hips);
    const legL = new T.Group(), legR = new T.Group(); legL.position.set(-0.17, 0, 0); legR.position.set(0.17, 0, 0); hips.add(legL, legR);
    for (const lg of [legL, legR]) { rbox(0.3, 0.8, 0.34, 0.05, pants, 0, -0.42, 0, lg); rbox(0.32, 0.16, 0.44, 0.05, shoe, 0, -0.88, 0.05, lg); }
    const torso = new T.Group(); hips.add(torso);
    rbox(0.78, 0.86, 0.46, 0.08, top, 0, 0.43, 0, torso);
    box(0.3, 0.06, 0.47, mat('#ffffff', { roughness: .9 }), 0, 0.84, 0.0, torso).scale.set(1, 1, 1);
    const armL = new T.Group(), armR = new T.Group(); armL.position.set(-0.5, 0.78, 0); armR.position.set(0.5, 0.78, 0); torso.add(armL, armR);
    for (const a of [armL, armR]) { rbox(0.24, 0.66, 0.28, 0.06, top, 0, -0.3, 0, a); rbox(0.22, 0.18, 0.24, 0.06, skin, 0, -0.7, 0, a); }
    const head = new T.Group(); head.position.y = 1.42; torso.add(head);
    const faceMat = new T.MeshStandardMaterial({ map: face(L.skin, 'happy', false), roughness: 0.75 });
    const hm = [skin, skin, skin, skin, faceMat, skin];
    const hgeo = new T.BoxGeometry(0.92, 0.92, 0.86); const hd = new T.Mesh(hgeo, hm); hd.castShadow = true; hd.receiveShadow = true; hd.position.y = 0.0; head.add(hd);
    // hair
    const st = L.style;
    if (st === 'messy') { rbox(1.0, 0.3, 0.94, 0.08, hair, 0, 0.5, -0.02, head); for (let i = 0; i < 4; i++) rbox(0.22, 0.22, 0.3, 0.06, hair, -0.33 + i * 0.22, 0.68, -0.05 + (i % 2) * 0.1, head).rotation.z = (i - 1.5) * 0.25; rbox(1.0, 0.5, 0.2, 0.06, hair, 0, 0.22, -0.42, head); }
    if (st === 'bun') { rbox(1.0, 0.26, 0.94, 0.08, hair, 0, 0.5, -0.02, head); rbox(0.44, 0.4, 0.4, 0.15, hair, 0, 0.78, -0.25, head); rbox(1.0, 0.7, 0.2, 0.06, hair, 0, 0.12, -0.43, head); }
    if (st === 'bald') { rbox(0.2, 0.36, 0.7, 0.05, hair, -0.5, 0.05, -0.05, head); rbox(0.2, 0.36, 0.7, 0.05, hair, 0.5, 0.05, -0.05, head); }
    if (st === 'curly') { for (let i = 0; i < 9; i++) rbox(0.34, 0.34, 0.34, 0.15, hair, -0.36 + (i % 3) * 0.36, 0.52 + Math.floor(i / 3) * 0.02, -0.3 + Math.floor(i / 3) * 0.3, head); }
    if (st === 'long') { rbox(1.0, 0.26, 0.96, 0.08, hair, 0, 0.5, -0.02, head); rbox(1.04, 1.2, 0.26, 0.08, hair, 0, -0.08, -0.42, head); rbox(0.16, 1.0, 0.7, 0.06, hair, -0.52, -0.05, -0.1, head); rbox(0.16, 1.0, 0.7, 0.06, hair, 0.52, -0.05, -0.1, head); }
    if (st === 'short') { rbox(0.98, 0.22, 0.92, 0.08, hair, 0, 0.5, -0.02, head); }
    if (st === 'cap') { const c = mat(L.cap); rbox(1.0, 0.3, 0.96, 0.1, c, 0, 0.55, 0, head); rbox(0.9, 0.06, 0.5, 0.03, c, 0, 0.42, 0.6, head); }
    if (L.beard) rbox(0.8, 0.32, 0.1, 0.05, mat(L.beard), 0, -0.3, 0.44, head);
    root.userData = { key, hips, torso, head, armL, armR, legL, legR, faceMat, look: L };
    return root;
  }
  // pose a person at time t: mood, sitting, talking, walking, holding a phone, bob
  function pose(p, t, o = {}) {
    const u = p.userData, mood = o.mood || 'happy', talk = o.talk && Math.sin(t * 15) > 0;
    const blink = (t * 1.0 + (u.key.length * 0.37)) % 3.4 < 0.12;
    u.faceMat.map = face(u.look.skin, talk ? 'talk' : mood, blink && mood !== 'shock'); u.faceMat.needsUpdate = true;
    const sit = !!o.sit; u.hips.position.y = sit ? 0.95 : 0.95 + (o.walk ? Math.abs(Math.sin(t * 9)) * 0.05 : 0);
    u.legL.rotation.x = sit ? -1.5 : (o.walk ? Math.sin(t * 9) * 0.6 : 0); u.legR.rotation.x = sit ? -1.5 : (o.walk ? -Math.sin(t * 9) * 0.6 : 0);
    const breathe = Math.sin(t * 2.2 + u.key.length) * 0.015; u.torso.position.y = breathe; u.torso.rotation.x = o.lean || 0;
    u.head.rotation.y = o.look || 0; u.head.rotation.x = o.nod ? Math.sin(t * 7) * 0.08 : (mood === 'sad' ? 0.18 : 0);
    u.head.rotation.z = mood === 'sad' ? 0.05 : 0;
    // arms
    u.armL.rotation.set(0, 0, 0); u.armR.rotation.set(0, 0, 0);
    if (o.walk) { u.armL.rotation.x = -Math.sin(t * 9) * 0.5; u.armR.rotation.x = Math.sin(t * 9) * 0.5; }
    if (o.phone) { u.armR.rotation.x = -1.35; u.armR.rotation.z = 0.35; }
    if (o.talk) { u.armR.rotation.x = -0.6 - Math.max(0, Math.sin(t * 5)) * 0.5; u.armR.rotation.z = 0.2; }
    if (o.wave) { u.armL.rotation.z = -2.4 - Math.sin(t * 12) * 0.3; }
    if (o.shrug) { u.armL.rotation.z = -0.6; u.armR.rotation.z = 0.6; }
    if (o.cheer) { u.armL.rotation.z = -2.8; u.armR.rotation.z = 2.8; }
    if (sit && !o.phone && !o.talk) { u.armL.rotation.x = u.armR.rotation.x = -0.9; }
  }
  const W3D = { T, tex, mat, box, rbox, person, pose, LOOKS, face };
  window.W3D = W3D;
})();
