
// ---------------- WORLD ----------------
const LANE_W = 5.2;
const mat = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
const box = (w, h, d, c, o) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'object' && c.isMaterial ? c : mat(c, o));
let WORLD = WORLDS[0], APOC = 0;
const FEATURES = { stations: [], depots: [], boosts: [], survivors: [], finish: 0 };
function disposeGroup(g) { g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
function ribbon(latC, halfW, yOff, material, step) {
  const n = Math.ceil(TRACK.len / (step || 4));
  const pos = [], idx = [], uv = [];
  const f = {};
  for (let i = 0; i <= n; i++) {
    const s = i / n * TRACK.len; trackAt(s, f);
    pos.push(f.x + f.nx * (latC - halfW), f.y + yOff, f.z + f.nz * (latC - halfW), f.x + f.nx * (latC + halfW), f.y + yOff, f.z + f.nz * (latC + halfW));
    uv.push(0, i / 10, 1, i / 10);
    if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  material.side = THREE.DoubleSide;
  return new THREE.Mesh(g, material);
}
function buildWorld(worldIdx, trackKind, lanes, mode) {
  disposeGroup(worldRoot); scene.remove(worldRoot); worldRoot = new THREE.Group(); scene.add(worldRoot);
  WORLD = WORLDS[worldIdx];
  buildTrackCurve(trackKind);
  const apoc = mode === 3 || worldIdx === 4;
  const sky = new THREE.Color(WORLD.sky), fog = new THREE.Color(WORLD.fog);
  if (mode === 3 && worldIdx !== 4) { sky.lerp(new THREE.Color(0x5a2a22), 0.45); fog.lerp(new THREE.Color(0x6a3a2a), 0.45); }
  scene.background = sky; scene.fog = new THREE.Fog(fog, 380, apoc ? 1500 : 2100);
  hemi.intensity = WORLD.amb; sun.color.set(WORLD.sun); sun.intensity = WORLD.night ? 0.5 : 1.35;
  if (mode === 3) { hemi.intensity *= 0.75; sun.color.set(0xff9a70); }
  // ground
  const gm = mat(mode === 3 && worldIdx !== 4 ? new THREE.Color(WORLD.ground).lerp(new THREE.Color(0x4a4030), 0.5) : WORLD.ground);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(7000, 7000), gm); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.6; worldRoot.add(ground);
  // sky dome gradient-ish
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3800, 20, 12), new THREE.MeshBasicMaterial({ color: sky, side: THREE.BackSide, fog: false })); worldRoot.add(dome);
  if (WORLD.night || mode === 3) { // stars / embers
    const N = 500, p = new Float32Array(N * 3), rnd = mulberry32(7);
    for (let i = 0; i < N; i++) { const a = rnd() * Math.PI * 2, e = rnd() * 1.2; p[i * 3] = Math.cos(a) * Math.cos(e) * 3400; p[i * 3 + 1] = Math.sin(e) * 3400 + 50; p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 3400; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    worldRoot.add(new THREE.Points(g, new THREE.PointsMaterial({ color: mode === 3 ? 0xff7043 : 0xffffff, size: 9, fog: false })));
  }
  const laneSpan = lanes * LANE_W;
  // ballast + rails + ties
  worldRoot.add(ribbon(0, laneSpan / 2 + 2.2, 0.05, mat(0x6d6258), 5));
  const railM = new THREE.MeshLambertMaterial({ color: 0xb0b8c0 });
  const tieM = mat(0x5b3f28);
  const tieGeo = new THREE.BoxGeometry(laneSpan + 1.6, 0.22, 0.55);
  const nTies = Math.floor(TRACK.len / 2.6);
  const ties = new THREE.InstancedMesh(tieGeo, tieM, nTies);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), f = {};
  for (let i = 0; i < nTies; i++) {
    trackAt(i * 2.6, f); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(f.tx, f.tz));
    m4.compose(new THREE.Vector3(f.x, f.y + 0.2, f.z), q, new THREE.Vector3(1, 1, 1)); ties.setMatrixAt(i, m4);
  }
  worldRoot.add(ties);
  for (let l = 0; l < lanes; l++) {
    const c = (l - (lanes - 1) / 2) * LANE_W;
    for (const o of [-0.75, 0.75]) worldRoot.add(ribbon(c + o, 0.09, 0.42, railM, 3));
  }
  // bridges: where track is elevated, add pillars & side girders; rivers underneath
  FEATURES.bridges = [];
  const pillarGeo = new THREE.BoxGeometry(laneSpan + 3, 1, 2.2);
  const bridgeM = mat(0x8d6e63);
  for (let s = 0; s < TRACK.len; s += 14) {
    trackAt(s, f);
    if (f.y > 2.5) {
      const p = new THREE.Mesh(pillarGeo, bridgeM); p.scale.y = f.y + 0.6; p.position.set(f.x, (f.y + 0.6) / 2 - 0.6, f.z); p.rotation.y = Math.atan2(f.tx, f.tz); worldRoot.add(p);
      FEATURES.bridges.push(s);
    }
  }
  if (FEATURES.bridges.length) {
    for (const side of [-1, 1]) worldRoot.add(ribbon(side * (laneSpan / 2 + 1.4), 0.25, 1.6, mat(trackKind === 3 ? 0xd84315 : 0x90a4ae), 4));
  }
  // rivers
  const waterM = new THREE.MeshLambertMaterial({ color: WORLD.water, transparent: true, opacity: 0.88 });
  if (trackKind === 3) {
    for (const z of [-250, 250]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(6000, 150), waterM); r.rotation.x = -Math.PI / 2; r.position.set(0, -0.35, z); worldRoot.add(r); }
    const rx = new THREE.Mesh(new THREE.PlaneGeometry(120, 6000), waterM); rx.rotation.x = -Math.PI / 2; rx.position.set(330, -0.34, 0); worldRoot.add(rx);
  } else {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(6000, 70), waterM); r.rotation.x = -Math.PI / 2; r.position.set(0, -0.35, trackKind === 1 ? 0 : 40); worldRoot.add(r);
  }
  // tunnels: rocky hills with a dark tube the train passes through
  const tunFr = trackKind === 3 ? [0.25, 0.75] : trackKind === 2 ? [0.12, 0.62] : trackKind === 0 ? [0.5] : [0.3];
  FEATURES.tunnels = [];
  for (const fr of tunFr) {
    const s0 = fr * TRACK.len, L = 70;
    FEATURES.tunnels.push([s0, s0 + L]);
    trackAt(s0 + L / 2, f);
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat(WORLD.hill));
    hill.scale.set(laneSpan / 2 + 26, 26, L / 2 + 18); hill.position.set(f.x, f.y - 2, f.z); hill.rotation.y = Math.atan2(f.tx, f.tz); worldRoot.add(hill);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(laneSpan / 2 + 3.2, laneSpan / 2 + 3.2, L + 2, 14, 1, true, 0, Math.PI), new THREE.MeshLambertMaterial({ color: 0x2b2622, side: THREE.BackSide }));
    tube.rotation.z = Math.PI / 2; const tg = new THREE.Group(); tg.add(tube); tube.rotation.set(0, 0, Math.PI / 2);
    tg.position.set(f.x, f.y + 0.2, f.z); tg.rotation.y = Math.atan2(f.tx, f.tz); worldRoot.add(tg);
    for (const e of [s0, s0 + L]) { trackAt(e, f); const portal = new THREE.Mesh(new THREE.TorusGeometry(laneSpan / 2 + 3.4, 1.1, 6, 14, Math.PI), mat(0x9e9e9e)); portal.position.set(f.x, f.y + 0.2, f.z); portal.rotation.y = Math.atan2(f.tx, f.tz); worldRoot.add(portal); }
  }
  // scenery props
  const rnd = mulberry32(100 + worldIdx * 10 + trackKind);
  const props = [];
  let tries = 0;
  while (props.length < 420 && tries++ < 4000) {
    const x = (rnd() - 0.5) * 3400, z = (rnd() - 0.5) * 3000;
    props.push([x, z, rnd()]);
  }
  const near = (x, z, d) => { for (let s = 0; s < TRACK.len; s += 12) { trackAt(s, f); if ((f.x - x) ** 2 + (f.z - z) ** 2 < d * d) return true; } return false; };
  const kind = WORLD.prop;
  for (const [x, z, r] of props) {
    if (near(x, z, laneSpan / 2 + 16)) continue;
    let g = null;
    if (kind === 'city' || (mode === 3 && r > 0.55)) {
      const h = 18 + r * 70, w = 12 + r * 14;
      g = new THREE.Group(); const b = box(w, h, w, kind === 'city' ? 0x2a3150 : 0x4a4038); b.position.y = h / 2; g.add(b);
      if (kind === 'city') { const neon = box(w + 0.4, 2.2, w + 0.4, new THREE.MeshBasicMaterial({ color: [0xff2bd6, 0x00e5ff, 0xffea00, 0x76ff03][Math.floor(r * 40) % 4] })); neon.position.y = h * (0.4 + r * 0.5); g.add(neon); }
      else { b.rotation.z = (r - 0.5) * 0.2; }
    } else if (kind === 'cactus') {
      if (r < 0.55) { g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 7 + r * 6, 7), mat(0x3f7d3a)); c.position.y = 4; g.add(c); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 3, 6), mat(0x3f7d3a)); arm.position.set(1.5, 5, 0); g.add(arm); }
      else { g = new THREE.Mesh(new THREE.DodecahedronGeometry(4 + r * 12), mat(WORLD.rock)); g.position.y = 2; }
    } else if (kind === 'ruin') {
      g = new THREE.Group(); const h = 6 + r * 18; const b = box(10 + r * 8, h, 10, 0x4a4038); b.position.y = h / 2; b.rotation.z = (r - 0.5) * 0.35; g.add(b);
    } else {
      g = new THREE.Group(); const th = 3 + r * 3; const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, th, 6), mat(WORLD.trunk)); tr.position.y = th / 2; g.add(tr);
      if (kind === 'palm') { for (let k = 0; k < 5; k++) { const lf = box(6, 0.3, 1.4, WORLD.tree); lf.position.set(Math.cos(k * 1.256) * 2.6, th + 0.5, Math.sin(k * 1.256) * 2.6); lf.rotation.y = -k * 1.256; g.add(lf); } }
      else { const c1 = new THREE.Mesh(new THREE.ConeGeometry(3.2 + r * 2, 8 + r * 6, 7), mat(WORLD.tree)); c1.position.y = th + 4; g.add(c1); if (kind === 'pine' && r > 0.4) { const sn = new THREE.Mesh(new THREE.ConeGeometry(2.2 + r, 3, 7), mat(0xffffff)); sn.position.y = th + 7 + r * 3; g.add(sn); } }
    }
    if (g) { g.position.x = x; g.position.z = z; worldRoot.add(g); }
  }
  // distant hills / mountains
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2, rr = 1500 + rnd() * 500;
    const m = new THREE.Mesh(new THREE.ConeGeometry(180 + rnd() * 220, 160 + rnd() * 260, 7), mat(WORLD.hill));
    m.position.set(Math.cos(a) * rr * 1.1, 40, Math.sin(a) * rr); worldRoot.add(m);
    if (worldIdx === 0) { const cap = new THREE.Mesh(new THREE.ConeGeometry(70, 70, 7), mat(0xffffff)); cap.position.copy(m.position); cap.position.y = m.position.y + (m.geometry.parameters.height / 2) - 30; worldRoot.add(cap); }
  }
  buildFeatures(lanes, mode);
}
function labelSprite(text, color, scale) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = color || 'rgba(10,20,40,.8)'; x.roundRect ? (x.beginPath(), x.roundRect(6, 6, 500, 116, 26), x.fill()) : x.fillRect(6, 6, 500, 116);
  x.font = 'bold 60px "Noto Sans Thai", Tahoma, sans-serif'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, fog: false })); s.scale.set(scale || 34, (scale || 34) / 4, 1); s.renderOrder = 5; return s;
}
function buildFeatures(lanes, mode) {
  FEATURES.stations = []; FEATURES.depots = []; FEATURES.boosts = []; FEATURES.survivors = []; FEATURES.markets = [];
  const L = TRACK.len, f = {}, laneSpan = lanes * LANE_W;
  const side = laneSpan / 2 + 2;
  const nSt = mode === 1 ? 2 : 6;
  for (let i = 0; i < nSt; i++) {
    const s = (i + 0.5) / nSt * L + (i === 0 ? 60 : 0);
    FEATURES.stations.push({ s, done: {} });
    trackAt(s, f);
    const g = new THREE.Group(); g.position.set(f.x + f.nx * (side + 5), f.y, f.z + f.nz * (side + 5)); g.rotation.y = Math.atan2(f.tx, f.tz);
    const plat = box(9, 1.2, 46, 0xcfd8dc); plat.position.y = 0.6; g.add(plat);
    const glow = box(9.4, 0.25, 46.4, new THREE.MeshBasicMaterial({ color: 0x40ffb0 })); glow.position.y = 1.25; g.add(glow);
    const roof = box(10, 0.6, 30, mode === 3 ? 0x5d4037 : 0x1565c0); roof.position.y = 7; g.add(roof);
    for (const zz of [-12, 12]) { const p = box(0.6, 6, 0.6, 0xeeeeee); p.position.set(0, 4, zz); g.add(p); }
    const bld = box(8, 7, 14, mode === 3 ? 0x6d5a48 : 0xffe0b2); bld.position.set(7, 3.5, 0); g.add(bld);
    const lb = labelSprite(mode === 3 ? '🚉 สถานีหลบภัย' : '🚉 สถานี', 'rgba(0,120,90,.85)', 22); lb.position.set(0, 13, 0); g.add(lb);
    // waiting passengers
    for (let k = 0; k < 4; k++) { const p = person(mode === 3 ? 0xffcc80 : [0xef5350, 0x42a5f5, 0xffca28, 0xab47bc][k]); p.position.set(-2, 1.3, -12 + k * 7); g.add(p); }
    worldRoot.add(g);
  }
  if (mode === 3 || mode === 2) {
    for (let i = 0; i < 5; i++) {
      const s = (i + 0.15) / 5 * L + L / 10;
      FEATURES.depots.push({ s });
      trackAt(s, f);
      const g = new THREE.Group(); g.position.set(f.x - f.nx * (side + 4), f.y, f.z - f.nz * (side + 4)); g.rotation.y = Math.atan2(f.tx, f.tz);
      const pad = box(8, 0.6, 26, 0x37474f); pad.position.y = 0.3; g.add(pad);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 9, 12), mat(0xff8f00)); tank.rotation.z = Math.PI / 2; tank.position.set(-1, 3.6, 0); g.add(tank);
      const pump = box(1.6, 4, 1.4, 0xd32f2f); pump.position.set(2.5, 2.3, 6); g.add(pump);
      const gl = box(8.4, 0.2, 26.4, new THREE.MeshBasicMaterial({ color: 0xffc107 })); gl.position.y = 0.65; g.add(gl);
      const lb = labelSprite('⛽ เติมน้ำมัน', 'rgba(200,90,0,.88)', 22); lb.position.set(0, 12, 0); g.add(lb);
      worldRoot.add(g);
    }
  }
  if (mode === 1 || mode === 2) {
    for (let i = 0; i < 8; i++) {
      const s = (i + 0.3) / 8 * L; FEATURES.boosts.push({ s });
      for (let l = 0; l < lanes; l++) {
        const c = (l - (lanes - 1) / 2) * LANE_W;
        const b = ribbon(c, 1.6, 0.5, new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.85 }), 2);
        // clip ribbon to a short segment: simpler to use boxes
        worldRoot.remove(b);
        for (let k = 0; k < 3; k++) { const m = box(3.2, 0.12, 3, new THREE.MeshBasicMaterial({ color: k % 2 ? 0x18ffff : 0x00b0ff })); placeOnTrack(m, s + k * 4, c, 0.5); worldRoot.add(m); }
      }
    }
    FEATURES.finish = 0.0;
    for (let l = 0; l < lanes; l++) { const c = (l - (lanes - 1) / 2) * LANE_W; for (let k = 0; k < 6; k++) { const m = box(LANE_W / 6, 0.14, 2.2, new THREE.MeshBasicMaterial({ color: (k + l) % 2 ? 0x111111 : 0xffffff })); placeOnTrack(m, 1, c - LANE_W / 2 + (k + 0.5) * LANE_W / 6, 0.5); worldRoot.add(m); } }
    trackAt(0, f); const gate = new THREE.Group(); gate.position.set(f.x, f.y, f.z); gate.rotation.y = Math.atan2(f.tx, f.tz);
    for (const sd of [-1, 1]) { const p = box(1, 14, 1, 0xffffff); p.position.set(sd * (laneSpan / 2 + 2), 7, 0); gate.add(p); }
    const top = box(laneSpan + 5, 2.4, 1, 0x111111); top.position.y = 14; gate.add(top);
    const lb = labelSprite('🏁 เส้นชัย FINISH', 'rgba(20,20,20,.85)', 22); lb.position.y = 19; gate.add(lb); worldRoot.add(gate);
  }
  if (mode === 3) {
    // 🛒 supermarkets: 5 bright green/teal storefronts on the depot side, between depots
    for (let i = 0; i < 5; i++) {
      const s = (i + 0.62) / 5 * L + L / 10;
      FEATURES.markets.push({ s });
      trackAt(s, f);
      const g = new THREE.Group(); g.position.set(f.x - f.nx * (side + 13), f.y, f.z - f.nz * (side + 13)); g.rotation.y = Math.atan2(f.tx, f.tz) - Math.PI / 2;
      const pad = box(30, 0.4, 22, 0xb0bec5); pad.position.y = 0.2; g.add(pad);
      const bld = box(22, 8, 14, 0x00897b); bld.position.set(0, 4.2, -2); g.add(bld);
      const roof = box(23.5, 0.8, 15.5, 0x004d40); roof.position.set(0, 8.6, -2); g.add(roof);
      const band = box(22.4, 1.2, 14.4, new THREE.MeshBasicMaterial({ color: 0xfff176 })); band.position.set(0, 7.4, -2); g.add(band);
      // glass storefront facing the track (+z local)
      const glass = box(16, 4.6, 0.3, new THREE.MeshBasicMaterial({ color: 0xb2fff2 })); glass.position.set(-1.5, 2.6, 5.1); g.add(glass);
      const door = box(3.2, 4.4, 0.4, new THREE.MeshBasicMaterial({ color: 0x69f0ae })); door.position.set(8, 2.4, 5.15); g.add(door);
      for (let k = 0; k < 8; k++) { const aw = box(2.75, 0.35, 3.2, k % 2 ? 0xffffff : 0x00bfa5); aw.position.set(-9.6 + k * 2.75, 5.3, 6.4); aw.rotation.x = 0.25; g.add(aw); }
      const sign = labelSprite('🛒 SUPERMARKET', 'rgba(0,105,92,.95)', 26); sign.position.set(0, 11.2, 4); g.add(sign);
      const sign2 = labelSprite('🛒 ซูเปอร์มาร์เก็ต', 'rgba(255,143,0,.95)', 22); sign2.position.set(0, 15.6, 4); g.add(sign2);
      // shopping cart icon beside the door
      const cart = new THREE.Group(); const cb = box(2.2, 1.3, 1.5, 0xeceff1); cb.position.y = 1.4; cart.add(cb);
      for (const [wx, wz] of [[-0.8, 0.6], [0.8, 0.6], [-0.8, -0.6], [0.8, -0.6]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 8), mat(0x212121)); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.3, wz); cart.add(w); }
      const hnd = box(0.15, 1.4, 0.15, 0x455a64); hnd.position.set(-1.3, 2.2, 0); hnd.rotation.z = -0.4; cart.add(hnd);
      cart.position.set(-9, 0.4, 8); g.add(cart);
      const lamp = new THREE.PointLight(0xfff3c4, 900, 60, 1.4); lamp.position.set(0, 9, 8); g.add(lamp);
      worldRoot.add(g);
    }
  }
  if (mode === 3) {
    for (let i = 0; i < 22; i++) {
      const s = (i + 0.35) / 22 * L + 40;
      const sd = i % 2 ? 1 : -1;
      const sv = { s, side: sd, ab: (i * 7 + 3) % 50, taken: {}, mesh: null };
      trackAt(s, f);
      const g = person(0xffeb3b, true); g.position.set(f.x + f.nx * sd * (side + 3.5), f.y, f.z + f.nz * sd * (side + 3.5));
      const lb = labelSprite('🙋 ช่วยด้วย!', 'rgba(230,120,0,.9)', 14); lb.position.y = 6.2; g.add(lb);
      const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.0, 20), new THREE.MeshBasicMaterial({ color: 0xffeb3b, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; g.add(ring);
      sv.mesh = g; worldRoot.add(g); FEATURES.survivors.push(sv);
    }
  }
}
function person(color, wave) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.1, 3, 7), mat(color)); body.position.y = 1.25; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 7), mat(0xffcc9a)); head.position.y = 2.35; g.add(head);
  const arm = box(0.28, 1.1, 0.28, color); arm.position.set(0.6, 1.9, 0); arm.rotation.z = wave ? -2.6 : -0.2; g.add(arm); g.userData.arm = arm;
  const arm2 = box(0.28, 1.1, 0.28, color); arm2.position.set(-0.6, 1.5, 0); arm2.rotation.z = 0.2; g.add(arm2);
  return g;
}
