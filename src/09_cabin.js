
// ======================= 🚶 WALKABLE 3D TRAIN INTERIOR (เดินในรถไฟ) =======================
// Each local player can leave the driver's seat and walk inside their own train. The interior of every
// car is built INSIDE that car's mesh (so it follows the curved track exactly, car by car). The outer
// shell of the cars is FrontSide, so from inside the cabin it is culled and the interior + windows show;
// from outside (the other split-screen player) the shell hides the interior. Nothing else in the game changes.
const CAB = [null, null];
const CAB_ANIMS = [];   // boarding / alighting figures in the world
const CAB_LABELS = [];  // floating world labels
const CABW = 3.1;       // outer car width
const CAB_SEAT_COLS = [-1.02, 1.02];
const SKINS = [0xffe0bd, 0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffd1a9];
const HAIRS = [0x1b1b1b, 0x3e2723, 0x6d4c41, 0xd9a441, 0xb0bec5, 0xc0392b, 0x212121, 0x8d6e63];
const OUTFITS = [0xef5350, 0x42a5f5, 0xffca28, 0xab47bc, 0x26a69a, 0xff7043, 0x5c6bc0, 0x66bb6a, 0xec407a, 0x8d6e63, 0x29b6f6, 0xffa726];
const PANTS = [0x263238, 0x37474f, 0x1a237e, 0x4e342e, 0x3e2723, 0x455a64];

// ---------------- CUTE PEOPLE WITH DISTINCT FACES ----------------
const FACE_CACHE = {};
function faceTexture(o) {
  const key = [o.skin, o.hair, o.style, o.glasses, o.mouth, o.lash].join('_');
  if (FACE_CACHE[key]) return FACE_CACHE[key];
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  const skin = hex(o.skin), hair = hex(o.hair);
  x.clearRect(0, 0, 128, 128);
  // head
  x.fillStyle = skin; x.beginPath(); x.arc(64, 66, 52, 0, Math.PI * 2); x.fill();
  // ears
  x.beginPath(); x.arc(12, 70, 9, 0, Math.PI * 2); x.arc(116, 70, 9, 0, Math.PI * 2); x.fill();
  // hair styles: 0 short, 1 bob, 2 spiky, 3 cap, 4 helmet, 5 beanie, 6 long, 7 bald-ish
  x.fillStyle = hair;
  if (o.style === 0) { x.beginPath(); x.arc(64, 62, 53, Math.PI * 1.02, Math.PI * 1.98); x.fill(); }
  else if (o.style === 1) { x.beginPath(); x.arc(64, 62, 55, Math.PI * 0.95, Math.PI * 2.05); x.fill(); x.fillRect(9, 60, 16, 50); x.fillRect(103, 60, 16, 50); x.fillStyle = skin; x.beginPath(); x.arc(64, 72, 44, Math.PI * 1.08, Math.PI * 1.92, true); x.fill(); }
  else if (o.style === 2) { x.beginPath(); x.moveTo(12, 58); for (let i = 0; i < 6; i++) { x.lineTo(16 + i * 18, 8 + (i % 2) * 10); x.lineTo(26 + i * 18, 40); } x.lineTo(116, 58); x.arc(64, 62, 53, 0, Math.PI, true); x.fill(); }
  else if (o.style === 6) { x.beginPath(); x.arc(64, 62, 56, Math.PI * 0.9, Math.PI * 2.1); x.fill(); x.fillRect(6, 58, 18, 66); x.fillRect(104, 58, 18, 66); }
  else if (o.style === 7) { x.fillStyle = hair; x.beginPath(); x.arc(64, 64, 53, Math.PI * 1.15, Math.PI * 1.85); x.fill(); }
  if (o.style === 1 || o.style === 6) { // bangs
    x.fillStyle = hair; x.beginPath(); x.arc(64, 60, 52, Math.PI * 1.05, Math.PI * 1.95); x.fill();
  }
  // eyes
  for (const ex of [44, 84]) {
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, 66, 11, 13, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = o.eye || '#3b2416'; x.beginPath(); x.arc(ex + 1, 68, 7, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#111'; x.beginPath(); x.arc(ex + 1, 68, 3.6, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(ex + 3.5, 65, 2.6, 0, Math.PI * 2); x.fill();
    if (o.lash) { x.strokeStyle = '#222'; x.lineWidth = 3; x.beginPath(); x.moveTo(ex - 11, 58); x.lineTo(ex - 15, 52); x.moveTo(ex + 10, 56); x.lineTo(ex + 14, 50); x.stroke(); }
  }
  // eyebrows
  x.strokeStyle = hair; x.lineWidth = 4; x.lineCap = 'round';
  x.beginPath(); x.moveTo(34, 48); x.quadraticCurveTo(44, 43, 54, 48); x.moveTo(74, 48); x.quadraticCurveTo(84, 43, 94, 48); x.stroke();
  // cheeks
  x.fillStyle = 'rgba(255,110,120,.38)'; x.beginPath(); x.ellipse(32, 84, 9, 5.5, 0, 0, Math.PI * 2); x.ellipse(96, 84, 9, 5.5, 0, 0, Math.PI * 2); x.fill();
  // mouth
  x.strokeStyle = '#7a2e2e'; x.lineWidth = 4;
  if (o.mouth === 0) { x.beginPath(); x.arc(64, 86, 14, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); }
  else if (o.mouth === 1) { x.fillStyle = '#b23a48'; x.beginPath(); x.arc(64, 88, 12, 0, Math.PI); x.fill(); x.fillStyle = '#fff'; x.fillRect(54, 88, 20, 4); }
  else { x.fillStyle = '#c9455a'; x.beginPath(); x.ellipse(64, 92, 7, 9, 0, 0, Math.PI * 2); x.fill(); }
  // glasses
  if (o.glasses) {
    x.strokeStyle = o.glasses === 2 ? '#ffb300' : '#263238'; x.lineWidth = 4;
    x.beginPath(); x.arc(44, 67, 16, 0, Math.PI * 2); x.arc(84, 67, 16, 0, Math.PI * 2); x.moveTo(60, 66); x.lineTo(68, 66); x.stroke();
  }
  // hats drawn on top
  if (o.style === 3) { x.fillStyle = hex(o.hat); x.beginPath(); x.arc(64, 58, 54, Math.PI, Math.PI * 2); x.fill(); x.fillRect(8, 52, 112, 10); x.fillStyle = '#fff'; x.fillRect(56, 22, 16, 16); }
  if (o.style === 4) { x.fillStyle = hex(o.hat); x.beginPath(); x.arc(64, 60, 55, Math.PI * 0.98, Math.PI * 2.02); x.fill(); x.fillRect(4, 56, 120, 9); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(60, 8, 8, 46); }
  if (o.style === 5) { x.fillStyle = hex(o.hat); x.beginPath(); x.arc(64, 60, 54, Math.PI, Math.PI * 2); x.fill(); x.fillRect(10, 50, 108, 14); x.beginPath(); x.arc(64, 8, 9, 0, Math.PI * 2); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
  FACE_CACHE[key] = t; return t;
}
function lookFor(seed, role) {
  const r = mulberry32((seed * 7919 + 17) >>> 0);
  const o = { skin: SKINS[Math.floor(r() * SKINS.length)], hair: HAIRS[Math.floor(r() * HAIRS.length)], style: Math.floor(r() * 8),
    glasses: r() < 0.3 ? (r() < 0.5 ? 1 : 2) : 0, mouth: Math.floor(r() * 3), lash: r() < 0.5, outfit: OUTFITS[Math.floor(r() * OUTFITS.length)], pants: PANTS[Math.floor(r() * PANTS.length)] };
  o.hat = OUTFITS[Math.floor(r() * OUTFITS.length)];
  if (role === 'conductor') { o.style = 3; o.hat = 0x1a237e; o.outfit = 0x1a237e; }
  if (role === 'driver') { o.style = 3; o.hat = 0x263238; o.outfit = 0x37474f; }
  if (role === 'survivor' && r() < 0.6) { o.style = r() < 0.5 ? 4 : 5; }
  if (role === 'player') { o.style = 3; o.hat = 0xe53935; o.outfit = 0x1e88e5; o.skin = 0xffe0bd; }
  return o;
}
// cute 3D person, ~2.6 units tall, faces +Z. seated=true bends the legs forward.
function cutePerson(seed, role, seated) {
  const o = lookFor(seed, role);
  const g = new THREE.Group();
  const skinM = mat(o.skin), outM = mat(o.outfit), pantM = mat(o.pants);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.62, 3, 8), outM); torso.position.y = 1.42; g.add(torso);
  const legs = [];
  for (const sx of [-0.2, 0.2]) {
    const hip = new THREE.Group(); hip.position.set(sx, 0.98, 0); g.add(hip);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.62, 2, 6), pantM); leg.position.y = -0.42; hip.add(leg);
    const shoe = box(0.3, 0.16, 0.42, 0x212121); shoe.position.set(0, -0.86, 0.08); hip.add(shoe);
    if (seated) hip.rotation.x = -Math.PI / 2, hip.position.y = 0.92, shoe.position.set(0, -0.8, 0.1);
    legs.push(hip);
  }
  const arms = [];
  for (const sx of [-0.56, 0.56]) {
    const sh = new THREE.Group(); sh.position.set(sx, 1.78, 0); g.add(sh);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.6, 2, 6), outM); arm.position.y = -0.4; sh.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 5), skinM); hand.position.y = -0.82; sh.add(hand);
    if (seated) sh.rotation.x = -0.9;
    arms.push(sh);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 12), skinM); head.position.y = 2.28; g.add(head);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.02), new THREE.MeshBasicMaterial({ map: faceTexture(o), transparent: true }));
  face.position.set(0, 2.3, 0.47); g.add(face);
  // 3D hair / hat volume so the head reads from behind too
  if (o.style === 3 || o.style === 4 || o.style === 5) {
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.54, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(o.hat)); hat.position.y = 2.3; g.add(hat);
    if (o.style === 3) { const brim = box(0.7, 0.06, 0.4, o.hat); brim.position.set(0, 2.36, 0.62); g.add(brim); }
    if (o.style === 5) { const pom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), mat(0xffffff)); pom.position.y = 2.86; g.add(pom); }
  } else if (o.style !== 7) {
    const hr = new THREE.Mesh(new THREE.SphereGeometry(0.53, 12, 8, 0, Math.PI * 2, 0, Math.PI * (o.style === 1 || o.style === 6 ? 0.72 : 0.55)), mat(o.hair)); hr.position.y = 2.31; g.add(hr);
    if (o.style === 1 || o.style === 6) { const back = box(0.9, o.style === 6 ? 0.9 : 0.6, 0.25, o.hair); back.position.set(0, 2.05, -0.42); g.add(back); }
  } else { const hr = new THREE.Mesh(new THREE.SphereGeometry(0.515, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.35), mat(o.hair)); hr.position.y = 2.33; g.add(hr); }
  if (role === 'survivor') { // colorful gear: backpack + ability badge
    const bp = box(0.6, 0.7, 0.3, OUTFITS[(seed * 5 + 3) % OUTFITS.length]); bp.position.set(0, 1.5, -0.5); g.add(bp);
  }
  if (role === 'conductor') { const tie = box(0.12, 0.4, 0.05, 0xffd54a); tie.position.set(0, 1.62, 0.42); g.add(tie); }
  g.userData = { legs, arms, look: o, head };
  return g;
}
function animateWalk(p, phase, moving) {
  const u = p.userData; if (!u.legs) return;
  const a = moving ? Math.sin(phase) * 0.7 : 0;
  u.legs[0].rotation.x = a; u.legs[1].rotation.x = -a;
  u.arms[0].rotation.x = -a * 0.8; u.arms[1].rotation.x = a * 0.8;
}

// ---------------- INTERIOR GEOMETRY ----------------
function cabDims(t, car) {
  const T = t.T;
  if (car.type === 'loco') {
    if (T.nose === 'steam') return { zf: -3.6, zb: -7.6, hw: 1.62, floor: 1.55, ceil: 5.6, kind: 'cab' };
    return { zf: 6.6, zb: -7.0, hw: 1.52, floor: 0.95, ceil: 4.3, kind: 'cab' };
  }
  if (car.type === 'reactor') return { zf: 6.6, zb: -6.6, hw: 1.48, floor: 2.12, ceil: 6.2, kind: 'reactor' };
  const dd = !!T.dd;
  return { zf: 6.6, zb: -6.6, hw: 1.48, floor: 1.0, ceil: dd ? 6.55 : 4.5, kind: 'pax', dd, deck2: 3.75 };
}
function cabInteriorMat(color) { return new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }); }
function buildInterior(t, ci) {
  const car = t.cars[ci]; const m = car.mesh; const d = cabDims(t, car);
  if (m.userData.interior) { m.remove(m.userData.interior); disposeGroup(m.userData.interior); }
  const g = new THREE.Group(); m.add(g); m.userData.interior = g; m.userData.seats = []; m.userData.riders = [];
  const T = t.T; const len = d.zf - d.zb, zc = (d.zf + d.zb) / 2;
  const wallC = T.id === 'royal' ? 0xfff3d0 : T.id === 'buster' ? 0x8d9a6a : 0xf3ead8;
  const floorC = d.kind === 'reactor' ? 0x37474f : 0x8d6e63;
  const addFloor = (y, z0, z1, x0, x1, col) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), cabInteriorMat(col)); f.rotation.x = -Math.PI / 2; f.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); g.add(f); return f; };
  // floor(s)
  if (d.dd && ci === firstPaxIndex(t)) {
    // stair opening on the right side at the rear: floor with a hole
    addFloor(d.floor, d.zb, d.zf, -d.hw, 0.42, floorC);
    addFloor(d.floor, -2.2, d.zf, 0.42, d.hw, floorC);
  } else addFloor(d.floor, d.zb, d.zf, -d.hw, d.hw, floorC);
  // carpet runner in the aisle
  if (d.kind === 'pax') { const r = new THREE.Mesh(new THREE.PlaneGeometry(0.8, len - 0.4), cabInteriorMat(T.stripe)); r.rotation.x = -Math.PI / 2; r.position.set(0, d.floor + 0.01, zc); g.add(r); }
  // ceiling
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(d.hw * 2, len), cabInteriorMat(0xfff8ec)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, d.ceil, zc); g.add(ceil);
  for (const zz of [zc - len * 0.28, zc + len * 0.28]) { const l = box(0.5, 0.06, 1.6, new THREE.MeshBasicMaterial({ color: 0xfffde7 })); l.position.set(0, d.ceil - 0.04, zz); g.add(l); }
  const lamp = new THREE.PointLight(0xfff1d0, 14, 16, 1.4); lamp.position.set(0, d.ceil - 0.5, zc); g.add(lamp);
  // side walls with big windows (wall strips below, between and above the windows)
  const winRows = d.dd ? [[d.floor + 1.55, 1.25], [d.deck2 + 1.45, 1.2]] : d.kind === 'reactor' ? [[d.floor + 1.7, 1.3]] : [[d.floor + 1.6, 1.3]];
  for (const sx of [-1, 1]) {
    const x = sx * d.hw;
    const strips = []; let y0 = d.floor;
    for (const [wy, wh] of winRows) { strips.push([y0, wy - wh / 2]); y0 = wy + wh / 2; }
    strips.push([y0, d.ceil]);
    for (const [a, b] of strips) { if (b - a < 0.02) continue; const w = new THREE.Mesh(new THREE.PlaneGeometry(len, b - a), cabInteriorMat(b > d.ceil - 0.5 ? wallC : (a < d.floor + 0.3 ? T.body : wallC))); w.rotation.y = Math.PI / 2; w.position.set(x, (a + b) / 2, zc); g.add(w); }
    for (const [wy, wh] of winRows) {
      const n = Math.max(2, Math.floor(len / 2.4)); const pw = len / n;
      for (let i = 0; i < n; i++) {
        const z0 = d.zb + i * pw;
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.32, wh), new THREE.MeshBasicMaterial({ color: WORLD.night || G.mode === 3 ? 0x9fd8ff : 0xd8f6ff, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }));
        glass.position.set(x - sx * 0.01, wy, z0 + pw / 2); glass.rotation.y = Math.PI / 2; g.add(glass);
        const post = box(0.08, wh + 0.1, 0.16, 0x5d4037); post.position.set(x - sx * 0.03, wy, z0); g.add(post);
        const fr1 = box(0.08, 0.1, pw, 0xd7ccc8); fr1.position.set(x - sx * 0.03, wy + wh / 2, z0 + pw / 2); g.add(fr1);
        const fr2 = box(0.08, 0.1, pw, 0xd7ccc8); fr2.position.set(x - sx * 0.03, wy - wh / 2, z0 + pw / 2); g.add(fr2);
      }
    }
  }
  // end walls with doorway (gangway) — front (+Z) and back (-Z)
  const endWall = (z, openTop2) => {
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(d.hw - 0.62, d.ceil - d.floor), cabInteriorMat(wallC)); w.position.set(sx * (0.62 + (d.hw - 0.62) / 2), (d.ceil + d.floor) / 2, z); g.add(w); }
    const top = new THREE.Mesh(new THREE.PlaneGeometry(1.24, Math.max(0.05, d.ceil - d.floor - 2.7)), cabInteriorMat(wallC)); top.position.set(0, d.ceil - Math.max(0.05, d.ceil - d.floor - 2.7) / 2, z); g.add(top);
    for (const sx of [-1, 1]) { const fr = box(0.1, 2.7, 0.12, 0xffc107); fr.position.set(sx * 0.64, d.floor + 1.35, z); g.add(fr); }
  };
  const isFirst = ci === 0, isLast = ci === t.cars.length - 1;
  if (!isFirst) endWall(d.zf); else {
    // front of the driver cab: windshield looking forward
    const fw = new THREE.Mesh(new THREE.PlaneGeometry(d.hw * 2, d.ceil - d.floor), cabInteriorMat(T.body)); fw.position.set(0, (d.ceil + d.floor) / 2, d.zf); g.add(fw);
  }
  if (!isLast) endWall(d.zb);
  else { const bw = new THREE.Mesh(new THREE.PlaneGeometry(d.hw * 2, d.ceil - d.floor), cabInteriorMat(0x263238)); bw.position.set(0, (d.ceil + d.floor) / 2, d.zb); g.add(bw); }
  // gangway bellows to the next car behind
  if (!isLast) {
    const nxt = t.cars[ci + 1]; const gap = (nxt.off - cabDims(t, nxt).zf) - (car.off + d.zb * -1) ;
    const bl = Math.max(0.6, nxt.off - cabDims(t, nxt).zf - (car.off - d.zb));
    const bel = new THREE.Group(); g.add(bel);
    const z0 = d.zb - bl / 2;
    const GW = 1.2; // gangway half width
    const mkGang = (fy, tag) => {
      const bf = new THREE.Mesh(new THREE.PlaneGeometry(GW * 2, bl + 0.3), cabInteriorMat(0x8d8a80)); bf.rotation.x = -Math.PI / 2; bf.position.set(0, fy - 0.01, z0); bel.add(bf);
      const run = new THREE.Mesh(new THREE.PlaneGeometry(0.7, bl + 0.3), new THREE.MeshBasicMaterial({ color: 0xffc107, side: THREE.DoubleSide })); run.rotation.x = -Math.PI / 2; run.position.set(0, fy + 0.005, z0); bel.add(run);
      for (const sx of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(bl + 0.3, 2.7), cabInteriorMat(0x6d6258)); w.rotation.y = Math.PI / 2; w.position.set(sx * GW, fy + 1.35, z0); bel.add(w);
        const hr = box(0.06, 0.06, bl + 0.3, 0xffd54a); hr.position.set(sx * (GW - 0.05), fy + 1.05, z0); bel.add(hr);
        // accordion ribs on the bellows sides
        for (let k = 0; k < 5; k++) { const rb = box(0.05, 2.6, 0.07, 0x3a332e); rb.position.set(sx * (GW - 0.03), fy + 1.3, d.zb - (k + 0.5) * bl / 5); bel.add(rb); }
      }
      const bc = new THREE.Mesh(new THREE.PlaneGeometry(GW * 2, bl + 0.3), cabInteriorMat(0x9e958a)); bc.rotation.x = Math.PI / 2; bc.position.set(0, fy + 2.7, z0); bel.add(bc);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, bl * 0.7), new THREE.MeshBasicMaterial({ color: 0xfffde7, side: THREE.DoubleSide })); gl.rotation.x = Math.PI / 2; gl.position.set(0, fy + 2.68, z0); bel.add(gl);
    };
    mkGang(d.floor);
    if (d.dd && cabDims(t, nxt).dd) mkGang(d.deck2);
    for (let k = 0; k < 4; k++) { const rib = box(1.42, 0.06, 0.08, 0x222222); rib.position.set(0, d.floor + 2.68, d.zb - (k + 0.5) * bl / 4); bel.add(rib); }
  }
  if (d.kind === 'pax') {
    const dz = 2.25; // between two seat rows on the left wall, so the aisle can reach it
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.35), new THREE.MeshBasicMaterial({ color: 0x2e7d32, side: THREE.DoubleSide }));
    door.rotation.y = Math.PI / 2; door.position.set(-d.hw + 0.05, d.floor + 1.18, dz); g.add(door);
    for (const sz of [-1, 1]) { const fr = box(0.08, 2.45, 0.1, 0xffeb3b); fr.position.set(-d.hw + 0.07, d.floor + 1.2, dz + sz * 0.66); g.add(fr); }
    const ft = box(0.08, 0.1, 1.42, 0xffeb3b); ft.position.set(-d.hw + 0.07, d.floor + 2.4, dz); g.add(ft);
    const dl = labelSprite('🚪 ทางออก', 'rgba(20,110,40,.92)', 1.5); dl.position.set(-d.hw + 0.12, d.floor + 2.75, dz); dl.rotation.y = Math.PI / 2; g.add(dl);
    const mat2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.3), new THREE.MeshBasicMaterial({ color: 0x66bb6a, side: THREE.DoubleSide })); mat2.rotation.x = -Math.PI / 2; mat2.position.set(-d.hw + 0.5, d.floor + 0.015, dz); g.add(mat2);
    const doorR = door.clone(); doorR.rotation.y = -Math.PI / 2; doorR.position.x = d.hw - 0.05; g.add(doorR);
    for (const sz of [-1, 1]) { const fr = box(0.08, 2.45, 0.1, 0xffeb3b); fr.position.set(d.hw - 0.07, d.floor + 1.2, dz + sz * 0.66); g.add(fr); }
    const ftR = ft.clone(); ftR.position.x = d.hw - 0.07; g.add(ftR);
    const dlR = labelSprite('🚪 ทางออก', 'rgba(20,110,40,.92)', 1.5); dlR.position.set(d.hw - 0.12, d.floor + 2.75, dz); dlR.rotation.y = -Math.PI / 2; g.add(dlR);
    const matR = mat2.clone(); matR.position.x = d.hw - 0.5; g.add(matR);
    g.userData.exitDoor = { x: -d.hw, z: dz };
  }
  if (d.kind === 'cab') buildCabFront(t, g, d);
  if (d.kind === 'pax') buildPaxSeats(t, ci, g, d);
  if (d.kind === 'reactor') buildReactorInterior(t, g, d);
  m.userData.dims = d;
  return g;
}
function firstPaxIndex(t) { return t.cars.findIndex((c) => c.type === 'car'); }
function buildCabFront(t, g, d) {
  const T = t.T; const steam = T.nose === 'steam';
  const zf = d.zf;
  // windshield
  const wsZ = steam ? zf - 0.02 : zf - 0.02;
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(d.hw * 1.7, 1.35), new THREE.MeshBasicMaterial({ color: 0xcff6ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  ws.position.set(0, d.floor + 2.05, wsZ); ws.rotation.y = Math.PI; g.add(ws);
  const frame = box(d.hw * 1.8, 0.12, 0.1, 0x263238); frame.position.set(0, d.floor + 2.75, wsZ - 0.02); g.add(frame);
  // control panel with glowing buttons
  const panel = box(d.hw * 1.8, 0.9, 0.9, 0x37474f); panel.position.set(0, d.floor + 0.75, zf - 0.5); g.add(panel);
  const top = box(d.hw * 1.85, 0.1, 1.0, 0x263238); top.position.set(0, d.floor + 1.22, zf - 0.5); top.rotation.x = -0.35; g.add(top);
  const cols = [0x00e676, 0xff1744, 0xffea00, 0x00b0ff, 0xff9100, 0x76ff03, 0xe040fb];
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 10), new THREE.MeshBasicMaterial({ color: cols[i] })); b.rotation.x = -0.35 - Math.PI / 2 + Math.PI / 2; b.position.set(-d.hw * 0.75 + i * d.hw * 0.25, d.floor + 1.3, zf - 0.5); g.add(b); }
  for (const sx of [-0.55, 0.55]) { const dial = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14), new THREE.MeshBasicMaterial({ color: 0xe0f7fa })); dial.position.set(sx, d.floor + 1.29, zf - 0.62); dial.rotation.x = -Math.PI / 2 - 0.35; g.add(dial); }
  // throttle lever
  const lever = new THREE.Group(); lever.position.set(d.hw * 0.62, d.floor + 1.25, zf - 0.75); g.add(lever);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6), mat(0xb0bec5)); rod.position.y = 0.4; rod.rotation.x = -0.4; lever.add(rod);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat(0xd32f2f)); knob.position.set(0, 0.78, -0.32); lever.add(knob);
  g.userData.lever = lever;
  // brake wheel on the other side
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 6, 14), mat(0xffc107)); wheel.position.set(-d.hw * 0.62, d.floor + 1.45, zf - 0.8); g.add(wheel);
  // driver's chair
  const seat = box(0.8, 0.18, 0.8, 0x5d4037); seat.position.set(-0.35, d.floor + 0.75, zf - 2.3); g.add(seat);
  const back = box(0.8, 0.9, 0.16, 0x5d4037); back.position.set(-0.35, d.floor + 1.25, zf - 2.7); g.add(back);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.7, 6), mat(0x777777)); post.position.set(-0.35, d.floor + 0.35, zf - 2.3); g.add(post);
  const glow = new THREE.PointLight(0x80ffea, 4, 6, 1.5); glow.position.set(0, d.floor + 1.8, zf - 1.2); g.add(glow);
  // sign over the rear door
  const sg = labelSprite('🚪 ตู้โดยสาร →', 'rgba(20,90,60,.85)', 3.2); sg.position.set(0, d.floor + 3.0, d.zb + 0.08); g.add(sg);
}
function seatMesh(color) {
  const s = new THREE.Group();
  const cush = box(0.78, 0.18, 0.72, color); cush.position.y = 0.62; s.add(cush);
  const back = box(0.78, 0.85, 0.16, color); back.position.set(0, 1.1, -0.3); s.add(back);
  const base = box(0.6, 0.5, 0.55, 0x455a64); base.position.y = 0.28; s.add(base);
  for (const sx of [-0.42, 0.42]) { const arm = box(0.08, 0.08, 0.6, 0x90a4ae); arm.position.set(sx, 0.86, -0.02); s.add(arm); }
  return s;
}
const SEAT_COLORS = [0x1e88e5, 0xe53935, 0x43a047, 0xfb8c00, 0x8e24aa, 0x00897b];
function buildPaxSeats(t, ci, g, d) {
  const m = t.cars[ci].mesh; const seats = m.userData.seats;
  const stairsHere = d.dd && ci === firstPaxIndex(t);
  const decks = d.dd ? [1, 2] : [1];
  for (const deck of decks) {
    const fy = deck === 2 ? d.deck2 : d.floor;
    if (deck === 2) {
      // upper floor with stair opening on the right rear
      if (stairsHere) {
        const f1 = new THREE.Mesh(new THREE.PlaneGeometry(d.hw + 0.42, d.zf - d.zb), cabInteriorMat(0x8d6e63)); f1.rotation.x = -Math.PI / 2; f1.position.set((-d.hw + 0.42) / 2, fy, (d.zf + d.zb) / 2); g.add(f1);
        const f2 = new THREE.Mesh(new THREE.PlaneGeometry(d.hw - 0.42, d.zf + 2.2), cabInteriorMat(0x8d6e63)); f2.rotation.x = -Math.PI / 2; f2.position.set((0.42 + d.hw) / 2, fy, (-2.2 + d.zf) / 2); g.add(f2);
      } else { const f = new THREE.Mesh(new THREE.PlaneGeometry(d.hw * 2, d.zf - d.zb), cabInteriorMat(0x8d6e63)); f.rotation.x = -Math.PI / 2; f.position.set(0, fy, (d.zf + d.zb) / 2); g.add(f); }
      const r = new THREE.Mesh(new THREE.PlaneGeometry(0.8, d.zf - d.zb - 0.4), cabInteriorMat(t.T.stripe)); r.rotation.x = -Math.PI / 2; r.position.set(0, fy + 0.01, 0); g.add(r);
    }
    // overhead luggage racks
    for (const sx of [-1, 1]) { const rk = box(0.62, 0.06, d.zf - d.zb - 1.2, 0xbcaaa4); rk.position.set(sx * (d.hw - 0.34), fy + 2.35, 0); rk.rotation.z = sx * 0.12; g.add(rk); }
    let row = 0;
    for (let z = d.zf - 1.5; z > d.zb + 1.0; z -= 1.9, row++) {
      for (const sx of [-1, 1]) {
        // stairs occupy the right side at the rear of the first double-decker car: skip those seats on BOTH decks
        if (stairsHere && sx > 0 && z < -1.6) continue;
        const col = SEAT_COLORS[(row + (sx > 0 ? 1 : 0) + ci + deck) % SEAT_COLORS.length];
        const s = seatMesh(col); s.position.set(sx * CAB_SEAT_COLS[1], fy, z); g.add(s);
        seats.push({ x: sx * CAB_SEAT_COLS[1], y: fy, z, deck, sx, rider: null, car: ci });
      }
    }
    // luggage on racks
    for (let k = 0; k < 3; k++) { const lg = box(0.45, 0.3, 0.6, OUTFITS[(ci * 3 + k + deck) % OUTFITS.length]); lg.position.set((k % 2 ? 1 : -1) * (d.hw - 0.34), fy + 2.55, d.zf - 2.5 - k * 3.4); g.add(lg); }
  }
  if (stairsHere) buildStairs(g, d);
}
function buildStairs(g, d) {
  const N = 10, zTop = -2.2, zBot = -6.3; const x0 = 0.46, x1 = d.hw - 0.02;
  const rise = (d.deck2 - d.floor) / N;
  for (let i = 0; i < N; i++) {
    const y = d.floor + rise * (i + 1); const z = zBot + (zTop - zBot) * (i + 0.5) / N;
    const st = box(x1 - x0, 0.1, (zTop - zBot) / N + 0.02, i % 2 ? 0xd7ccc8 : 0xbcaaa4); st.position.set((x0 + x1) / 2, y - 0.05, z); g.add(st);
    const edge = box(x1 - x0, 0.03, 0.06, 0xffc107); edge.position.set((x0 + x1) / 2, y + 0.01, z - (zTop - zBot) / N / 2); g.add(edge);
  }
  // golden handrails on both sides of the stairs
  const len = Math.hypot(zTop - zBot, d.deck2 - d.floor), ang = Math.atan2(d.deck2 - d.floor, zTop - zBot);
  for (const x of [x0 + 0.04, x1 - 0.02]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 6), mat(0xffd54a)); rail.rotation.x = Math.PI / 2 - ang; rail.position.set(x, (d.floor + d.deck2) / 2 + 0.95, (zTop + zBot) / 2); g.add(rail);
    for (const [zz, yy] of [[zBot, d.floor], [zTop, d.deck2]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 6), mat(0xffd54a)); p.position.set(x, yy + 0.47, zz); g.add(p); }
  }
  // railing around the stair opening on deck 2 (left side of the opening)
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, zTop - d.zb, 6), mat(0xffd54a)); guard.rotation.x = Math.PI / 2; guard.position.set(x0, d.deck2 + 0.95, (zTop + d.zb) / 2); g.add(guard);
  for (const zz of [d.zb + 0.1, (zTop + d.zb) / 2, zTop]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 6), mat(0xffd54a)); p.position.set(x0, d.deck2 + 0.47, zz); g.add(p); }
  const lb = labelSprite('🪜 บันไดขึ้นชั้น 2', 'rgba(180,120,0,.88)', 2.6); lb.position.set((x0 + x1) / 2, d.floor + 3.2, zBot + 0.3); g.add(lb);
  g.userData.stairs = { zTop, zBot, x0, x1 };
}
function buildReactorInterior(t, g, d) {
  const fy = d.floor;
  // raised walkway floor already at fy; reactor core in the middle-rear, walkway around it
  const core = new THREE.Mesh(new THREE.SphereGeometry(1.05, 18, 14), new THREE.MeshBasicMaterial({ color: 0x40e0ff })); core.position.set(0, fy + 1.7, -2.6); g.add(core);
  const rings = [];
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.45 + i * 0.12, 0.07, 6, 24), new THREE.MeshBasicMaterial({ color: i === 1 ? 0x80f0ff : 0x00b0ff })); r.position.copy(core.position); r.rotation.set(i * 1.1, i * 0.7, 0); g.add(r); rings.push(r); }
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1.9, 16, 12), new THREE.MeshBasicMaterial({ color: 0x80f0ff, transparent: true, opacity: 0.16, depthWrite: false })); glass.position.copy(core.position); g.add(glass);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 0.6, 14), mat(0x455a64)); base.position.set(0, fy + 0.3, -2.6); g.add(base);
  const light = new THREE.PointLight(0x40e0ff, 30, 14, 1.4); light.position.set(0, fy + 2.4, -2.6); g.add(light);
  // control console near the front door
  const con = box(0.7, 1.0, 1.8, 0x263238); con.position.set(-1.08, fy + 0.5, 5.0); g.add(con);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.6), new THREE.MeshBasicMaterial({ color: 0x00e5ff })); scr.position.set(-1.0, fy + 1.25, 5.0); scr.rotation.z = 0.5; scr.rotation.y = Math.PI / 2; g.add(scr);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), new THREE.MeshBasicMaterial({ color: [0x76ff03, 0xffea00, 0xff1744, 0x00b0ff][i] })); b.position.set(-1.2, fy + 1.03, 4.4 + i * 0.4); g.add(b); }
  const lb = labelSprite('⚡ ตู้รีแอกเตอร์ไฟฟ้า', 'rgba(0,110,160,.88)', 3.4); lb.position.set(0, fy + 3.4, -2.6); g.add(lb);
  g.userData.reactor = { core, rings, light };
}
// ---------------- RIDERS (seated passengers / survivors / conductor) ----------------
function cabinRiderList(t) {
  const list = [];
  if (G.mode === 3) t.surv.forEach((sv, i) => list.push({ seed: sv.ab * 3 + 11 + i * 101, role: 'survivor', ab: sv.ab }));
  else { const n = Math.min(40, Math.max(4, t.pax || 0)); for (let i = 0; i < n; i++) list.push({ seed: 200 + i * 7, role: 'pax' }); }
  return list;
}
function refreshCabinRiders(t) {
  const pax = t.cars.filter((c) => c.type === 'car' && c.mesh.userData.interior);
  if (!pax.length) return;
  const list = cabinRiderList(t);
  const key = G.mode + ':' + list.length + ':' + t.nCars;
  if (t._riderKey === key) return; t._riderKey = key;
  for (const c of pax) { const m = c.mesh; for (const r of m.userData.riders || []) m.userData.interior.remove(r); m.userData.riders = []; for (const s of m.userData.seats) s.rider = null; }
  // conductor stands near the front door of the first carriage
  const first = pax[0].mesh; const fd = first.userData.dims;
  const cond = cutePerson(5, 'conductor', false); cond.scale.setScalar(0.86); cond.position.set(0, fd.floor, fd.zf - 1.0); cond.rotation.y = Math.PI; first.userData.interior.add(cond); first.userData.riders.push(cond);
  cond.userData.rider = { role: 'conductor', name: 'พนักงานควบคุมรถไฟ' };
  // seats in order: fill deck 1 first then deck 2, car by car
  const seats = [];
  for (const c of pax) for (const s of c.mesh.userData.seats) if (s.deck === 1) seats.push([c.mesh, s]);
  for (const c of pax) for (const s of c.mesh.userData.seats) if (s.deck === 2) seats.push([c.mesh, s]);
  // keep the conductor's spot free: skip seats right next to the front door
  const usable = seats.filter(([m, s]) => !(m === first && s.z > fd.zf - 2.2));
  list.forEach((r, i) => {
    if (i >= usable.length) return;
    const [m, s] = usable[i];
    const p = cutePerson(r.seed, r.role, true); p.scale.setScalar(0.8);
    p.position.set(s.x, s.y + 0.02, s.z - 0.02); p.rotation.y = 0; // face +Z? seated facing forward (+Z)
    m.userData.interior.add(p); m.userData.riders.push(p); s.rider = p;
    p.userData.rider = { role: r.role, ab: r.ab, name: r.role === 'survivor' ? SURV[r.ab].icon + ' ' + SURV[r.ab].th : 'ผู้โดยสาร' };
    if (r.role === 'survivor') { const ic = labelSprite(SURV[r.ab].icon + ' ' + SURV[r.ab].th, 'rgba(60,20,90,.85)', 1.9); ic.position.set(0, 3.5, 0); p.add(ic); }
  });
  t._riderCount = Math.min(list.length, usable.length);
}
function ensureInteriors(t) {
  t.cars.forEach((c, i) => { if (!c.mesh.userData.interior) buildInterior(t, i); });
  refreshCabinRiders(t);
}
function dropInteriors(t) {
  t.cars.forEach((c) => { const m = c.mesh; if (m.userData.interior) { m.remove(m.userData.interior); disposeGroup(m.userData.interior); m.userData.interior = null; } });
  t._riderKey = null;
}

// ---------------- CABIN STATE / ENTER / EXIT ----------------
const CABIN_CSS = [
'.bt.wlk{left:50%;transform:translateX(-50%);bottom:calc(146px + env(safe-area-inset-bottom));width:118px;height:58px;background:rgba(255,160,0,.92);font-size:14px;border-color:#fff3c4;z-index:3}',
'body.split .bt.wlk{width:96px;height:46px;font-size:12px;bottom:calc(118px + env(safe-area-inset-bottom))}',
'.pane.cab .btns .bt:not(.pau):not(.flp):not(.cam){display:none!important}',
'.pane .cabui{position:absolute;inset:0;pointer-events:none;display:none}',
'.pane.cab .cabui{display:block}',
'.cabui .joy{position:absolute;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));width:118px;height:118px;border-radius:50%;background:rgba(255,255,255,.16);border:3px solid #ffffff88;pointer-events:auto;touch-action:none}',
'.cabui .knob{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:rgba(255,200,60,.9);border:3px solid #fff}',
'.cabui .cb{position:absolute;pointer-events:auto;z-index:6;border-radius:14px;background:rgba(20,40,70,.84);border:2.5px solid #ffffff77;font-weight:900;font-size:13px;color:#fff;padding:2px;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.1;touch-action:none}',
'.cabui .cb.on{filter:brightness(1.4);border-color:#ffd54a}',
'.cabui .jmp{right:10px;bottom:calc(12px + env(safe-area-inset-bottom));width:70px;height:62px;background:rgba(31,138,76,.9)}',
'.cabui .sit{right:88px;bottom:calc(12px + env(safe-area-inset-bottom));width:84px;height:62px;background:rgba(106,63,181,.9)}',
'.cabui .greet{right:10px;bottom:calc(82px + env(safe-area-inset-bottom));width:162px;height:50px;background:rgba(224,80,120,.9)}',
'.cabui .deck{right:10px;bottom:calc(140px + env(safe-area-inset-bottom));width:162px;height:48px;background:rgba(255,179,0,.92);color:#3a2500;display:none}',
'.cabui .chg{right:10px;bottom:calc(140px + env(safe-area-inset-bottom));width:162px;height:48px;background:rgba(0,151,167,.92);display:none}',
'.cabui .back{left:calc(6px + env(safe-area-inset-left));top:calc(78px + env(safe-area-inset-top));width:auto;padding:0 12px;height:42px;background:rgba(198,40,40,.95);font-size:14px;border-color:#fff}',
'.cabui .exit{left:calc(6px + env(safe-area-inset-left));top:calc(126px + env(safe-area-inset-top));width:auto;padding:0 12px;height:42px;background:rgba(46,125,50,.95);font-size:14px;border-color:#fff}',
'.cabui .prev{left:50%;margin-left:-128px;bottom:calc(12px + env(safe-area-inset-bottom));width:78px;height:46px;background:rgba(25,118,210,.92);font-size:13px}',
'.cabui .next{left:50%;margin-left:50px;bottom:calc(12px + env(safe-area-inset-bottom));width:78px;height:46px;background:rgba(25,118,210,.92);font-size:13px}',
'.cabui .hint{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(62px + env(safe-area-inset-bottom));font-weight:900;font-size:11.5px;color:#fff;text-shadow:0 1px 4px #000;white-space:nowrap;background:rgba(6,14,30,.55);border-radius:8px;padding:1px 8px;display:none}',
'.cabui .badge{position:absolute;left:50%;transform:translateX(-50%);top:calc(52px + env(safe-area-inset-top));background:rgba(6,14,30,.72);border:2px solid #ffd54a;border-radius:12px;padding:3px 10px;font-weight:900;font-size:12.5px;white-space:nowrap}',
'.cabui .where{position:absolute;left:50%;transform:translateX(-50%);top:calc(82px + env(safe-area-inset-top));font-weight:900;font-size:12px;text-shadow:0 1px 4px #000;white-space:nowrap;background:rgba(6,14,30,.5);border-radius:8px;padding:1px 8px}',
'body.split .cabui .joy{width:92px;height:92px;left:8px;bottom:calc(8px + env(safe-area-inset-bottom))}',
'body.split .cabui .knob{width:42px;height:42px;margin:-21px 0 0 -21px}',
'body.split .cabui .cb{font-size:11px}',
'body.split .cabui .jmp{width:56px;height:48px}body.split .cabui .sit{right:70px;width:66px;height:48px}',
'body.split .cabui .greet{width:124px;height:40px;bottom:calc(64px + env(safe-area-inset-bottom))}',
'body.split .cabui .deck,body.split .cabui .chg{width:124px;height:38px;bottom:calc(108px + env(safe-area-inset-bottom))}',
'body.split .cabui .back,body.split .cabui .exit{height:32px;font-size:11.5px;padding:0 8px}',
'body.split .cabui .back{top:calc(64px + env(safe-area-inset-top))}body.split .cabui .exit{top:calc(100px + env(safe-area-inset-top))}',
'body.split .cabui .prev,body.split .cabui .next{width:62px;height:36px;font-size:11px}body.split .cabui .prev{margin-left:-104px}body.split .cabui .next{margin-left:42px}',
'body.split .cabui .badge{top:calc(42px + env(safe-area-inset-top));font-size:11px}',
'body.split .cabui .where{top:calc(68px + env(safe-area-inset-top));font-size:10.5px}'
].join('\n');
(function () { const s = document.createElement('style'); s.textContent = CABIN_CSS; document.head.appendChild(s); })();
function cabinPane(p) { return document.querySelector('.pane[data-p="' + p + '"]'); }
function cabinHudSetup() {
  document.querySelectorAll('.pane').forEach((pane) => {
    const p = +pane.dataset.p;
    if (pane.querySelector('.bt.wlk')) return;
    const b = document.createElement('button'); b.className = 'bt wlk'; b.dataset.b = 'wlk'; b.innerHTML = '🚶 เดิน<br>ในรถไฟ';
    pane.querySelector('.btns').appendChild(b);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); audioInit(); enterCabin(p); });
    const ui = document.createElement('div'); ui.className = 'cabui';
    ui.innerHTML = '<div class="joy"><div class="knob"></div></div>' +
      '<button class="cb jmp">⤒<br>กระโดด</button><button class="cb sit">💺 นั่งดูวิว</button>' +
      '<button class="cb greet">👋 ทักทายคนบนรถ</button><button class="cb deck">🪜 ขึ้นชั้น 2</button>' +
      '<button class="cb chg">⚡ ชาร์จรีแอกเตอร์</button><button class="cb back">🚂 กลับห้องคนขับ</button>' +
      '<button class="cb exit">🚪 ออกประตูตู้</button><button class="cb prev">⬅️ ตู้ก่อน</button><button class="cb next">➡️ ตู้ถัดไป</button>' +
      '<div class="hint">🚪 เดินออกทางประตูสีเขียวข้างตู้ เพื่อออกจากรถไฟ</div>' +
      '<div class="badge">🤖 ออโต้ขับรถไฟ</div><div class="where"></div>';
    pane.appendChild(ui);
    const joy = ui.querySelector('.joy'), knob = ui.querySelector('.knob'); let jid = null;
    const jmove = (e) => { const r = joy.getBoundingClientRect(); let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } knob.style.transform = 'translate(' + (dx * r.width * 0.32) + 'px,' + (dy * r.height * 0.32) + 'px)'; const C = CAB[p]; if (C) { C.jx = dx; C.jy = -dy; } };
    joy.addEventListener('pointerdown', (e) => { e.preventDefault(); jid = e.pointerId; try { joy.setPointerCapture(jid); } catch (x) {} jmove(e); });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === jid) jmove(e); });
    const jup = (e) => { if (e.pointerId !== jid) return; jid = null; knob.style.transform = ''; const C = CAB[p]; if (C) { C.jx = 0; C.jy = 0; } };
    joy.addEventListener('pointerup', jup); joy.addEventListener('pointercancel', jup); joy.addEventListener('lostpointercapture', jup);
    ui.querySelectorAll('.cb').forEach((cb) => {
      let lastFire = -1e9;
      const fire = (e) => {
        if (e.cancelable) e.preventDefault();
        const now = performance.now(); if (now - lastFire < 350) return; lastFire = now; // pointerdown + click fire once
        audioInit(); cb.classList.add('on'); setTimeout(() => cb.classList.remove('on'), 150);
        if (cb.classList.contains('jmp')) cabinJump(p);
        else if (cb.classList.contains('sit')) cabinSit(p);
        else if (cb.classList.contains('greet')) cabinGreet(p);
        else if (cb.classList.contains('deck')) cabinDeck(p);
        else if (cb.classList.contains('chg')) { const t = G.locals[p]; if (t) { actReactor(t); cabinBurstLocal(p); } }
        else if (cb.classList.contains('back')) exitCabin(p);
        else if (cb.classList.contains('exit')) exitCabin(p, 'door');
        else if (cb.classList.contains('prev')) cabinGoCar(p, -1);
        else if (cb.classList.contains('next')) cabinGoCar(p, 1);
      };
      // works on touch (pointerdown / touchend) and desktop mouse (click) — whichever arrives first wins
      cb.addEventListener('pointerdown', fire);
      cb.addEventListener('touchend', fire, { passive: false });
      cb.addEventListener('click', fire);
    });
  });
}
function enterCabin(p) {
  const t = G.locals[p]; if (!t || G.state !== 'play' || (CAB[p] && CAB[p].on)) return;
  ensureInteriors(t);
  const d = cabDims(t, t.cars[0]);
  const C = CAB[p] = { on: true, t, car: 0, x: 0.0, z: d.zb + 2.2, y: d.floor, vy: 0, deck: 1, jx: 0, jy: 0, yaw: Math.PI, sit: null, phase: 0, moving: false, hop: 0, emotes: [], stair: false, camYaw: 0 };
  if (t.T.nose === 'steam') C.z = d.zb + 1.4;
  C.avatar = cutePerson(1 + p, 'player', false); C.avatar.scale.setScalar(0.86);
  t.cars[0].mesh.add(C.avatar);
  t.autoCruise = true; t.cruiseV = Math.abs(t.v) > 2 ? t.v : Math.max(14, t.T.vmax * 0.45);
  INPUT[p].thr = false; INPUT[p].brk = false;
  const pane = cabinPane(p); if (pane) pane.classList.add('cab');
  cams[p].near = 0.08; cams[p].updateProjectionMatrix();
  C.camOk = false;
  paneMsg(t, '🚶 เดินในรถไฟ! รถไฟขับอัตโนมัติ 🤖', 1.8);
  SFX.coin();
}
function exitCabin(p, how) {
  const C = CAB[p]; if (!C || !C.on) return;
  C.on = false; const t = C.t;
  if (C.avatar && C.avatar.parent) C.avatar.parent.remove(C.avatar);
  for (const e of C.emotes) if (e.s.parent) e.s.parent.remove(e.s);
  t.autoCruise = false;
  const pane = cabinPane(p); if (pane) pane.classList.remove('cab');
  cams[p].near = 0.5; cams[p].updateProjectionMatrix(); camState[p].ok = false;
  CAB[p] = null;
  paneMsg(t, how === 'door' ? '🚪 ออกประตูตู้แล้ว! กลับมาขับรถไฟ 🚂' : '🚂 กลับห้องคนขับแล้ว!', 1.2);
}
// ⬅️ / ➡️ shortcut: hop to the previous / next carriage through the gangway
function cabinGoCar(p, dir) {
  const C = CAB[p]; if (!C || !C.on) return;
  const t = C.t; const nc = C.car + dir;
  if (nc < 0 || nc >= t.cars.length) { paneMsg(t, dir < 0 ? '🧑‍✈️ อยู่ห้องคนขับ (ตู้แรก) แล้ว' : '⚡ อยู่ตู้สุดท้าย (ตู้รีแอกเตอร์) แล้ว', 1.2); return; }
  ensureInteriors(t);
  const car = t.cars[nc]; const d = cabDims(t, car);
  C.sit = null; C.car = nc; C.x = 0; C.stair = false;
  if (C.deck === 2 && !d.dd) C.deck = 1;
  // arrive just inside the doorway we came through
  C.z = dir > 0 ? d.zf - 1.2 : d.zb + 1.2;
  if (car.type === 'loco' && t.T.nose !== 'steam') C.z = Math.min(C.z, d.zf - 1.3);
  if (car.type === 'reactor' && dir > 0) C.x = 1.1; // beside the control console
  if (nc === t.cars.length - 1 && dir < 0) C.z = d.zb + 1.2;
  C.y = C.deck === 2 && d.dd ? d.deck2 : d.floor;
  car.mesh.add(C.avatar); C.camOk = false;
  paneMsg(t, cabinWhere(t, C), 1.0); SFX.coin();
}
function cabinResetAll() {
  for (let p = 0; p < 2; p++) CAB[p] = null;
  document.querySelectorAll('.pane.cab').forEach((e) => e.classList.remove('cab'));
  for (const c of cams) { c.near = 0.5; c.updateProjectionMatrix(); }
}
// ---------------- WALKING ----------------
function cabinKeys(p) {
  let x = 0, y = 0;
  if (p === 0) { if (KEYS.ArrowUp) y += 1; if (KEYS.ArrowDown) y -= 1; if (KEYS.ArrowLeft) x -= 1; if (KEYS.ArrowRight) x += 1; }
  if (p === 1 || G.play !== '2p') { if (KEYS.KeyW) y += 1; if (KEYS.KeyS) y -= 1; if (KEYS.KeyA) x -= 1; if (KEYS.KeyD) x += 1; }
  return [x, y];
}
function stairsInfo(t, ci) { const m = t.cars[ci].mesh; return m.userData.interior && m.userData.interior.userData.stairs; }
function cabinBlocked(t, ci, x, z, deck, C) {
  const car = t.cars[ci]; const d = cabDims(t, car);
  const r = 0.26;
  if (Math.abs(x) > d.hw - r) return true;
  if (car.type === 'car') {
    for (const s of car.mesh.userData.seats || []) {
      if (s.deck !== deck) continue;
      if (Math.abs(x - s.x) < 0.52 && Math.abs(z - s.z) < 0.46) return true;
    }
  }
  if (car.type === 'loco' && z > d.zf - 1.05) return true;
  if (car.type === 'reactor') {
    if (Math.hypot(x, z + 2.6) < 1.75) return true;
    if (x < -0.35 && z > 4.0) return true; // control console now sits on the left wall, doorway stays open
  }
  // gangway doorways: only the narrow centre passage leads into the next car; the side parts of the end wall are solid
  const gwHalf = 0.95;
  if (Math.abs(x) > gwHalf) {
    if (ci < t.cars.length - 1 && z < d.zb + 0.22) return true;
    if (ci > 0 && car.type !== 'loco' && z > d.zf - 0.22) return true;
  }
  const st = stairsInfo(t, ci);
  if (st) {
    if (deck === 2 && x > st.x0 && z < st.zTop && !(C && C.stair)) return true;
    if (x > st.x0 && z < d.zb + 0.3) return true;
  }
  return false;
}
function updateCabin(p, dt) {
  const C = CAB[p]; if (!C || !C.on) return;
  const t = C.t;
  if (G.locals[p] !== t || G.state !== 'play') { exitCabin(p); return; }
  if (C.car >= t.cars.length || !t.cars[C.car].mesh.userData.interior || !C.avatar.parent) {
    ensureInteriors(t); C.car = Math.min(C.car, t.cars.length - 1); t.cars[C.car].mesh.add(C.avatar);
  }
  refreshCabinRiders(t);
  const kk = cabinKeys(p);
  let ix = C.jx + kk[0], iy = C.jy + kk[1]; const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
  if (C.sit) { ix = 0; iy = 0; }
  // camera-relative: joystick up walks away from the camera
  const fyaw = Math.PI; // joystick up = toward the rear of the train, down = toward the driver cab
  const fx = Math.sin(fyaw), fz = Math.cos(fyaw);
  const rx = Math.cos(fyaw), rz = -Math.sin(fyaw);
  const dx = fx * iy + rx * ix, dz = fz * iy + rz * ix;
  const spd = 4.2;
  let car = t.cars[C.car]; let d = cabDims(t, car);
  if (Math.hypot(dx, dz) > 0.05) {
    C.yaw = Math.atan2(dx, dz); C.moving = true; C.phase += dt * 11;
    const nx = C.x + dx * spd * dt, nz = C.z + dz * spd * dt;
    if (!cabinBlocked(t, C.car, nx, C.z, C.deck, C)) C.x = nx;
    if (!cabinBlocked(t, C.car, C.x, nz, C.deck, C)) C.z = nz;
    else if (Math.abs(C.x) > 0.3 && ((nz < C.z && C.z < d.zb + 2.2 && C.car < t.cars.length - 1) || (nz > C.z && C.z > d.zf - 2.2 && C.car > 0))) {
      // walking into the end wall beside the gangway door: gently slide toward the doorway in the middle
      const sx2 = C.x - Math.sign(C.x) * Math.min(Math.abs(C.x), spd * dt * 1.2);
      if (!cabinBlocked(t, C.car, sx2, C.z, C.deck, C)) C.x = sx2;
      if (!cabinBlocked(t, C.car, C.x, nz, C.deck, C)) C.z = nz;
    }
  } else C.moving = false;
  // stairs height
  const st = stairsInfo(t, C.car);
  C.stair = false;
  if (st && C.x > st.x0 - 0.1 && C.z <= st.zTop + 0.05 && C.z >= st.zBot - 0.4) {
    const u = clamp((C.z - st.zBot) / (st.zTop - st.zBot), 0, 1);
    C.stair = true; C.baseY = lerp(d.floor, d.deck2, u);
    C.deck = u >= 0.98 ? 2 : u <= 0.02 ? 1 : C.deck;
    if (!C.stairDeck) C.stairDeck = true;
  } else {
    C.baseY = C.deck === 2 && d.dd ? d.deck2 : d.floor;
  }
  if (C.hop > 0 || C.vy !== 0) { C.vy -= 22 * dt; C.hop += C.vy * dt; if (C.hop <= 0) { C.hop = 0; C.vy = 0; } }
  C.y = C.baseY + C.hop;
  // car transitions through gangways
  const gz = 0.9;
  if (C.z < d.zb - 0.05) {
    if (C.car < t.cars.length - 1 && Math.abs(C.x) < gz) {
      const nc = t.cars[C.car + 1]; const nd = cabDims(t, nc);
      C.car++; C.z = nd.zf - 0.15; if (C.deck === 2 && !nd.dd) C.deck = 1;
      nc.mesh.add(C.avatar); C.camOk = false;
    } else C.z = d.zb + 0.05;
  }
  if (C.z > d.zf + 0.05 && car.type !== 'loco') {
    if (C.car > 0 && Math.abs(C.x) < gz) {
      const pc = t.cars[C.car - 1]; const pd = cabDims(t, pc);
      C.car--; C.z = pd.zb + 0.15;
      pc.mesh.add(C.avatar); C.camOk = false;
    } else C.z = d.zf - 0.25;
  }
  car = t.cars[C.car]; d = cabDims(t, car);
  const ed = car.mesh.userData.interior && car.mesh.userData.interior.userData.exitDoor;
  if (ed && C.deck === 1 && !C.sit && Math.abs(C.x) > d.hw - 0.42 && Math.abs(C.z - ed.z) < 0.62) { exitCabin(p, 'door'); return; }
  if (car.type === 'loco') {
    if (C.z > d.zf - 1.0) C.z = d.zf - 1.0;
    if (C.z < d.zb + 0.3 && t.cars.length < 2) C.z = d.zb + 0.3;
  }
  if (C.car === t.cars.length - 1 && C.z < d.zb + 0.3) C.z = d.zb + 0.3;
  const av = C.avatar;
  av.position.set(C.sit ? C.sit.x : C.x, (C.sit ? C.sit.y + 0.02 : C.y), C.sit ? C.sit.z - 0.02 : C.z);
  av.rotation.y = C.sit ? (C.sit.sx > 0 ? -Math.PI / 2 : Math.PI / 2) : C.yaw;
  if (!C.sit) animateWalk(av, C.phase, C.moving);
  for (let i = C.emotes.length - 1; i >= 0; i--) { const e = C.emotes[i]; e.life -= dt; e.s.position.y += dt * 0.9; e.s.material.opacity = Math.max(0, e.life / 1.6); if (e.life <= 0) { if (e.s.parent) e.s.parent.remove(e.s); C.emotes.splice(i, 1); } }
  const rc = t.cars[t.cars.length - 1].mesh.userData.interior; if (rc && rc.userData.reactor) { const R = rc.userData.reactor; R.core.rotation.y += dt * 1.5; R.rings.forEach((r, i) => { r.rotation.x += dt * (0.8 + i * 0.5); r.rotation.y += dt * (1.2 - i * 0.3); }); }
  updateCabinUi(p);
}
function cabinJump(p) { const C = CAB[p]; if (!C || !C.on || C.sit) return; if (C.hop <= 0.01) { C.vy = 7.2; C.hop = 0.01; tone(520, 0.12, 'triangle', 0.12, 780); } }
function setSeatedPose(av, on) {
  av.userData.legs.forEach((l) => { l.rotation.x = on ? -Math.PI / 2 : 0; l.position.y = on ? 0.92 : 0.98; });
  av.userData.arms.forEach((a) => a.rotation.x = on ? -0.9 : 0);
}
function cabinSit(p) {
  const C = CAB[p]; if (!C || !C.on) return;
  const pane = cabinPane(p); const b = pane && pane.querySelector('.sit');
  if (C.sit) {
    const s = C.sit; C.sit = null; C.x = 0; C.z = s.z; C.deck = s.deck; setSeatedPose(C.avatar, false);
    if (b) b.innerHTML = '💺 นั่งดูวิว';
    C.camOk = false;
    return;
  }
  const car = C.t.cars[C.car]; if (car.type !== 'car') { paneMsg(C.t, '💺 ไปที่ตู้โดยสารเพื่อนั่งดูวิว', 1.3); return; }
  let best = null, bd = 1e9;
  for (const s of car.mesh.userData.seats || []) { if (s.deck !== C.deck || s.rider) continue; const dd = Math.hypot(s.x - C.x, s.z - C.z); if (dd < bd) { bd = dd; best = s; } }
  if (!best || bd > 4.5) { paneMsg(C.t, '💺 ที่นั่งใกล้ ๆ มีคนนั่งแล้ว ลองเดินไปที่อื่น', 1.3); return; }
  C.sit = best; C.hop = 0; C.vy = 0; setSeatedPose(C.avatar, true); C.camOk = false;
  if (b) b.innerHTML = '🧍 ลุกขึ้น';
  paneMsg(C.t, '💺 นั่งดูวิวนอกหน้าต่างรถไฟ~', 1.4);
}
function emojiSprite(txt) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  x.font = '96px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(1.1, 1.1, 1); s.renderOrder = 6; return s;
}
function cabinGreet(p) {
  const C = CAB[p]; if (!C || !C.on) return;
  const car = C.t.cars[C.car]; const riders = (car.mesh.userData.riders || []).slice();
  let best = null, bd = 1e9;
  for (const r of riders) { const dd = Math.hypot(r.position.x - C.x, r.position.z - C.z) + (Math.abs(r.position.y - C.y) > 1.6 ? 10 : 0); if (dd < bd) { bd = dd; best = r; } }
  const em = ['❤️', '😊', '👋', '💖', '🥰', '⭐'];
  const near = best && bd < 6;
  const s = emojiSprite(near ? em[Math.floor(Math.random() * em.length)] : '👋');
  s.position.set(near ? best.position.x : C.x, (near ? best.position.y : C.y) + 3.1, near ? best.position.z : C.z); car.mesh.add(s); C.emotes.push({ s, life: 1.6 });
  const me = emojiSprite('👋'); me.position.set(C.x, C.y + 3.0, C.z); car.mesh.add(me); C.emotes.push({ s: me, life: 1.3 });
  if (near) best.userData.wave = 1.4;
  C.avatar.userData.wave = 1.2;
  tone(700, 0.12, 'triangle', 0.14, 980);
  const nm = near && best.userData.rider ? best.userData.rider.name : '';
  paneMsg(C.t, '👋 สวัสดี! ' + (nm ? nm + ' ทักกลับ ❤️' : ''), 1.4);
  C.greets = (C.greets || 0) + 1;
}
function cabinDeck(p) {
  const C = CAB[p]; if (!C || !C.on) return;
  const t = C.t; const fi = firstPaxIndex(t); const st = stairsInfo(t, fi); if (!st) return;
  if (C.sit) cabinSit(p);
  const d = cabDims(t, t.cars[fi]);
  const sx = (st.x0 + st.x1) / 2;
  const up = !(C.deck === 2 && C.car === fi) && C.deck !== 2;
  C.car = fi; t.cars[fi].mesh.add(C.avatar);
  if (!up) { C.deck = 1; C.x = sx; C.z = st.zBot - 0.3; paneMsg(t, '🪜 ลงชั้น 1 แล้ว', 1.2); }
  else { C.deck = 2; C.x = sx; C.z = st.zTop + 0.6; paneMsg(t, '🪜 ขึ้นชั้น 2 แล้ว!', 1.2); }
  C.stair = false; C.y = C.deck === 2 ? d.deck2 : d.floor; C.hop = 0; C.vy = 0; C.camOk = false;
  tone(600, 0.15, 'triangle', 0.12, 900);
}
function cabinBurstLocal(p) { const C = CAB[p]; if (!C) return; const car = C.t.cars[C.car]; const s = emojiSprite('⚡'); s.position.set(C.x, C.y + 3, C.z); car.mesh.add(s); C.emotes.push({ s, life: 1.2 }); }
function cabinWhere(t, C) {
  const car = t.cars[C.car];
  if (car.type === 'loco') return '🧑‍✈️ ห้องคนขับ';
  if (car.type === 'reactor') return '⚡ ตู้รีแอกเตอร์ไฟฟ้า';
  const n = t.cars.slice(0, C.car + 1).filter((c) => c.type === 'car').length;
  return '🚃 ตู้โดยสาร ' + n + (t.T.dd ? ' · ชั้น ' + C.deck : '');
}
function ed2(C) { const car = C.t.cars[C.car]; const ed = car.mesh.userData.interior && car.mesh.userData.interior.userData.exitDoor; return !!(ed && C.deck === 1 && Math.abs(C.x) > 0.5 && Math.abs(C.z - ed.z) < 1.6); }
function updateCabinUi(p) {
  const C = CAB[p]; const pane = cabinPane(p); if (!C || !pane) return;
  const t = C.t;
  const deck = pane.querySelector('.deck');
  if (deck) { deck.style.display = t.T.dd ? 'flex' : 'none'; const txt = C.deck === 2 ? '🪜 ลงชั้น 1' : '🪜 ขึ้นชั้น 2'; if (deck.textContent !== txt) deck.textContent = txt; }
  const chg = pane.querySelector('.chg');
  if (chg) { const inR = t.cars[C.car].type === 'reactor'; chg.style.display = inR ? 'flex' : 'none'; chg.style.transform = inR && t.T.dd ? 'translateY(-52px)' : ''; }
  const w = pane.querySelector('.where'); if (w) { const txt = cabinWhere(t, C) + ' · 👥 ' + (t._riderCount || 0) + ' คน'; if (w.textContent !== txt) w.textContent = txt; }
  const hi = pane.querySelector('.hint'); if (hi) hi.style.display = ed2(C) ? 'block' : 'none';
  const bd = pane.querySelector('.badge'); if (bd) { const txt = '🤖 ออโต้ขับรถไฟ · ' + Math.round(Math.abs(t.v) * 3.6) + ' กม./ชม.'; if (bd.textContent !== txt) bd.textContent = txt; }
}
// ---------------- CABIN CAMERA ----------------
function cabinCamera(p, dt) {
  const C = CAB[p]; const t = C.t; const cam = cams[p];
  const car = t.cars[C.car]; const d = cabDims(t, car);
  const px = C.sit ? C.sit.x : C.x, pz = C.sit ? C.sit.z : C.z, py = C.sit ? C.sit.y : C.y;
  const pos = new THREE.Vector3(), look = new THREE.Vector3();
  if (C.sit) {
    const sx = C.sit.sx;
    pos.set(px - sx * 0.5, py + 1.8, pz - 0.9); look.set(px + sx * 6, py + 1.3, pz + 0.8);
    C.camYaw = Math.atan2(pos.x - px, pos.z - pz);
  } else {
    // camera behind the player (opposite of facing). When idle, keep last camera yaw so the view doesn't spin.
    if (C.moving || C.camYaw == null) C.camYaw = C.yaw + Math.PI;
    let cy = C.camYaw;
    // smooth camera yaw toward behind player
    let diff = (C.yaw + Math.PI) - cy; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    cy += diff * Math.min(1, dt * 5); C.camYaw = cy;
    const bx = Math.sin(cy), bz = Math.cos(cy);
    const onDeck2 = d.dd && py > d.deck2 - 0.6;
    const dist = onDeck2 ? 2.6 : 3.6;
    pos.set(px + bx * dist, py + (onDeck2 ? 2.35 : 3.0), pz + bz * dist);
    look.set(px - bx * 3.5, py + (onDeck2 ? 1.1 : 1.4), pz - bz * 3.5);
    const hw = d.hw - 0.18;
    pos.x = clamp(pos.x, -hw, hw);
    pos.z = clamp(pos.z, d.zb + 0.2, d.zf - 0.2);
    if (onDeck2) {
      // keep the camera behind the player but never inside the head: if a wall pushed it too close, lift it up and over the shoulder
      const horiz = Math.hypot(pos.x - px, pos.z - pz);
      if (horiz < 1.6) { pos.y = Math.min(d.ceil - 0.2, py + 2.75); }
      pos.x = clamp(pos.x, -hw + 0.05, hw - 0.05);
    }
    const top = d.dd ? (py > d.deck2 - 0.6 ? d.ceil : d.deck2 - 0.2) : d.ceil;
    pos.y = Math.min(pos.y, top - 0.15);
  }
  car.mesh.updateMatrixWorld();
  car.mesh.localToWorld(pos); car.mesh.localToWorld(look);
  if (!C.camOk) { cam.position.copy(pos); C.camOk = true; } else cam.position.lerp(pos, 1 - Math.exp(-dt * 9));
  cam.up.set(0, 1, 0); cam.lookAt(look);
}

// ---------------- BOARDING / ALIGHTING ANIMATIONS ----------------
function cabinDoorWorld(t) {
  const ci = Math.max(0, firstPaxIndex(t)); const car = t.cars[ci];
  const lat = laneOffset(t.lane);
  const f = trackAt(t.s - car.off, {});
  const side = 1; // stations are built on the +normal side
  return {
    door: new THREE.Vector3(f.x + f.nx * (lat + side * 1.7), f.y + 0.9, f.z + f.nz * (lat + side * 1.7)),
    plat: new THREE.Vector3(f.x + f.nx * (lat + side * 7.2), f.y + 1.25, f.z + f.nz * (lat + side * 7.2)),
    tx: f.tx, tz: f.tz, s: t.s,
  };
}
function cabinWorldLabel(pos, text, color) {
  const s = labelSprite(text, color, 18); s.position.copy(pos); s.position.y += 6.2; scene.add(s);
  CAB_LABELS.push({ s, life: 2.8 });
}
function cabinSparkle(pos, color) {
  const N = 22, arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { arr[i * 3] = pos.x; arr[i * 3 + 1] = pos.y + 1.6; arr[i * 3 + 2] = pos.z; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size: 1.8 })); scene.add(pts);
  const vel = []; for (let i = 0; i < N; i++) vel.push([(Math.random() - 0.5) * 10, 3 + Math.random() * 9, (Math.random() - 0.5) * 10]);
  G.fx.push({ pts, vel, life: 1.1 });
}
function cabinBoardAnim(t, n, kind, fromPos) {
  if (!t || !t.cars.length) return;
  const w = cabinDoorWorld(t);
  const cnt = kind === 'surv' ? 1 : 4;
  for (let i = 0; i < cnt; i++) {
    const p = cutePerson(kind === 'surv' ? 300 + t.surv.length * 7 : 50 + i * 9 + t.stops * 5, kind === 'surv' ? 'survivor' : 'pax', false);
    p.scale.setScalar(1.2);
    const start = fromPos ? fromPos.clone() : w.plat.clone();
    if (!fromPos) { start.x += w.tx * (i - 1.5) * 1.8; start.z += w.tz * (i - 1.5) * 1.8; }
    p.position.copy(start); p.visible = false; scene.add(p);
    const to = w.door.clone(); to.x += w.tx * (i - 1.5) * 0.5; to.z += w.tz * (i - 1.5) * 0.5;
    CAB_ANIMS.push({ p, t, from: start, to, delay: i * 0.3, u: 0, dur: 1.6, mode: 'in', phase: 0, s0: t.s });
  }
  cabinWorldLabel(w.door, '🙋 ขึ้นรถไฟแล้ว! (+' + n + ')', 'rgba(20,140,60,.9)');
  CAB_ANIMS.push({ spark: true, t, delay: 1.5, color: 0x69f0ae, u: 0 });
}
function cabinAlightAnim(t, n) {
  if (!t || !t.cars.length) return;
  const w = cabinDoorWorld(t);
  for (let i = 0; i < 3; i++) {
    const p = cutePerson(90 + i * 11 + t.stops * 3, 'pax', false); p.scale.setScalar(1.2);
    const to = w.plat.clone(); to.x += w.tx * (i - 1) * 2.2; to.z += w.tz * (i - 1) * 2.2;
    const from = w.door.clone();
    p.position.copy(from); p.visible = false; scene.add(p);
    CAB_ANIMS.push({ p, t, from, to, delay: 0.05 + i * 0.28, u: 0, dur: 1.6, mode: 'out', phase: 0, s0: t.s });
  }
  cabinWorldLabel(w.door, '👋 ลงสถานีแล้ว! (-' + n + ')', 'rgba(200,140,0,.92)');
  cabinSparkle(w.door, 0xffd54a);
}
function updateCabinAnims(dt) {
  for (let i = CAB_ANIMS.length - 1; i >= 0; i--) {
    const a = CAB_ANIMS[i];
    if (a.delay > 0) { a.delay -= dt; continue; }
    if (a.spark) { cabinSparkle(cabinDoorWorld(a.t).door, a.color); CAB_ANIMS.splice(i, 1); continue; }
    a.p.visible = true; a.u += dt / a.dur;
    const u = Math.min(1, a.u);
    // follow the train if it moves away
    const ds = a.t.s - a.s0; const f0 = trackAt(a.t.s, {});
    const ox = f0.tx * ds, oz = f0.tz * ds;
    a.p.position.lerpVectors(a.from, a.to, u); a.p.position.x += ox; a.p.position.z += oz;
    a.p.position.y += Math.abs(Math.sin(u * Math.PI * 6)) * 0.22;
    const dir = a.to.clone().sub(a.from); a.p.rotation.y = Math.atan2(dir.x, dir.z);
    a.phase += dt * 12; animateWalk(a.p, a.phase, true);
    if (a.mode === 'in' && u > 0.85) a.p.scale.setScalar(1.2 * Math.max(0.05, (1 - u) / 0.15));
    if (a.mode === 'out' && u > 0.9) a.p.scale.setScalar(1.2 * Math.max(0.05, (1 - u) / 0.1));
    if (u >= 1) { scene.remove(a.p); disposeGroup(a.p); CAB_ANIMS.splice(i, 1); }
  }
  for (let i = CAB_LABELS.length - 1; i >= 0; i--) { const l = CAB_LABELS[i]; l.life -= dt; l.s.position.y += dt * 1.1; l.s.material.transparent = true; l.s.material.opacity = Math.min(1, l.life); if (l.life <= 0) { scene.remove(l.s); CAB_LABELS.splice(i, 1); } }
  for (const t of G.trains) for (const c of t.cars) { const rs = c.mesh.userData.riders; if (!rs) continue; for (const r of rs) { if (r.userData.wave > 0) { r.userData.wave -= dt; r.userData.arms[1].rotation.z = -2.4 + Math.sin(G.time * 14) * 0.4; } else if (r.userData.arms) r.userData.arms[1].rotation.z = 0; } }
  for (let p = 0; p < 2; p++) { const C = CAB[p]; if (C && C.on && C.avatar) { if (C.avatar.userData.wave > 0) { C.avatar.userData.wave -= dt; C.avatar.userData.arms[1].rotation.z = -2.4 + Math.sin(G.time * 14) * 0.4; } else C.avatar.userData.arms[1].rotation.z = 0; } }
}
// ---------------- HOOKS INTO EXISTING GAME ----------------
const _setupHud = setupHud;
setupHud = function () { _setupHud(); cabinHudSetup(); };
const _clearGame = clearGame;
clearGame = function () { cabinResetAll(); for (const a of CAB_ANIMS) if (a.p) scene.remove(a.p); CAB_ANIMS.length = 0; for (const l of CAB_LABELS) scene.remove(l.s); CAB_LABELS.length = 0; _clearGame(); };
const _updateTrain = updateTrain;
updateTrain = function (t, dt) {
  if (t.kind === 'local' && t.autoCruise && G.started && !t.finished && !G.over) {
    const p = t.pIdx || 0; const I = INPUT[p]; const save = { thr: I.thr, brk: I.brk };
    const savedK = { ArrowUp: KEYS.ArrowUp, ArrowDown: KEYS.ArrowDown, KeyW: KEYS.KeyW, KeyS: KEYS.KeyS };
    if (p === 0) { KEYS.ArrowUp = false; KEYS.ArrowDown = false; }
    if (p === 1 || G.play !== '2p') { KEYS.KeyW = false; KEYS.KeyS = false; }
    const target = t.cruiseV || 16;
    I.thr = t.v < target - 0.3; I.brk = false;
    _updateTrain(t, dt);
    if (t.v > target + 0.3) t.v = Math.max(target, t.v - 6 * dt);
    I.thr = save.thr; I.brk = save.brk; Object.assign(KEYS, savedK);
    return;
  }
  _updateTrain(t, dt);
};
const _rebuildTrainMesh = rebuildTrainMesh;
rebuildTrainMesh = function (t) {
  const had = t.cars && t.cars.some((c) => c.mesh.userData.interior);
  _rebuildTrainMesh(t);
  if (had) { ensureInteriors(t); for (let p = 0; p < 2; p++) { const C = CAB[p]; if (C && C.on && C.t === t) { C.car = Math.min(C.car, t.cars.length - 1); t.cars[C.car].mesh.add(C.avatar); } } }
};
const _updateCamera = updateCamera;
updateCamera = function (p, dt) { const C = CAB[p]; if (C && C.on && G.locals[p] === C.t) { cabinCamera(p, dt); return; } _updateCamera(p, dt); };
const _stationCheck = stationCheck;
stationCheck = function (t, dt) {
  const before = t.stops, paxBefore = t.pax;
  _stationCheck(t, dt);
  if (t.stops > before && t.kind !== 'remote' && G.mode !== 3) {
    const boarded = Math.max(1, t.pax - paxBefore);
    if (t.stops > 1 && paxBefore > 0) {
      const off = Math.min(paxBefore, 2 + Math.floor(Math.random() * 5));
      t.pax = Math.max(1, t.pax - off);
      cabinAlightAnim(t, off);
      const tt = t; setTimeout(() => { if (G.state === 'play' && tt.cars.length) cabinBoardAnim(tt, boarded + off, 'pax'); }, 1000);
      if (t.kind === 'local') setTimeout(() => { if (G.state === 'play') paneMsg(t, '👋 ลงสถานีแล้ว! (-' + off + ')   🙋 ขึ้นรถไฟแล้ว! (+' + (boarded + off) + ')', 2.4); }, 300);
    } else cabinBoardAnim(t, boarded, 'pax');
  }
};
const _rescue = rescue;
rescue = function (t, sv) {
  const from = sv.mesh ? sv.mesh.position.clone() : null;
  _rescue(t, sv);
  if (t.kind !== 'remote') cabinBoardAnim(t, 1, 'surv', from);
};
// per-frame cabin updates (tutTick runs every unpaused play frame)
let CAB_DT = 1 / 60, CAB_LAST = performance.now();
const _tutTick = tutTick;
tutTick = function () {
  _tutTick();
  const n = performance.now(); CAB_DT = Math.min(0.05, (n - CAB_LAST) / 1000) || 1 / 60; CAB_LAST = n;
  for (let p = 0; p < 2; p++) updateCabin(p, CAB_DT);
  updateCabinAnims(CAB_DT);
};
addEventListener('keydown', (e) => {
  if (G.state !== 'play' || e.repeat) return;
  for (let p = 0; p < 2; p++) {
    const C = CAB[p]; if (!C || !C.on) continue;
    if (p === 0 || G.play !== '2p') { if (e.code === 'Space') cabinJump(p); if (e.code === 'KeyE') cabinSit(p); if (e.code === 'KeyQ') cabinGreet(p); if (e.code === 'KeyC') exitCabin(p); }
  }
});
setTimeout(() => { Object.assign(window.__rail, {
  cabin: (p) => { const C = CAB[p || 0]; if (!C || !C.on) return { on: false }; const t = C.t; return { on: true, car: C.car, type: t.cars[C.car].type, x: r2(C.x), z: r2(C.z), y: r2(C.y), deck: C.deck, stair: C.stair, sit: !!C.sit, auto: !!t.autoCruise, v: r2(t.v), where: cabinWhere(t, C), riders: t._riderCount || 0, interiors: t.cars.filter((c) => c.mesh.userData.interior).length, seats: t.cars.reduce((a, c) => a + ((c.mesh.userData.seats || []).length), 0), anims: CAB_ANIMS.filter((a) => !a.spark).length, labels: CAB_LABELS.map((l) => l.s), dd: !!t.T.dd, greets: C.greets || 0, nCars: t.cars.length }; },
  cabinEnter: (p) => enterCabin(p || 0), cabinExit: (p) => exitCabin(p || 0),
  cabinStick: (p, x, y) => { const C = CAB[p || 0]; if (C) { C.jx = x; C.jy = y; } },
  cabinSit: (p) => cabinSit(p || 0), cabinGreet: (p) => cabinGreet(p || 0), cabinDeck: (p) => cabinDeck(p || 0), cabinJump: (p) => cabinJump(p || 0),
  cabinPlace: (p, car, x, z, deck) => { const C = CAB[p || 0]; if (!C) return; C.car = car; C.x = x; C.z = z; C.deck = deck || 1; C.sit = null; C.t.cars[car].mesh.add(C.avatar); C.camOk = false; },
  anims: () => CAB_ANIMS.filter((a) => !a.spark).length,
}); }, 0);
