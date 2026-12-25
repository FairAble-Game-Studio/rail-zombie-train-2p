
// ---------------- TRAIN MODELS ----------------
const CAR_LEN = 13.5, CAR_GAP = 15.2;
function wheels(g, n, z0, z1, y) {
  const wm = mat(0x1c1c1c);
  for (let i = 0; i < n; i++) { const z = lerp(z0, z1, n === 1 ? 0.5 : i / (n - 1)); for (const x of [-1.35, 1.35]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 10), wm); w.rotation.z = Math.PI / 2; w.position.set(x, y || 0.62, z); g.add(w); } }
}
function windows(g, len, y, color, xs) {
  const wm = new THREE.MeshBasicMaterial({ color: color || 0x9fe8ff });
  const n = Math.floor(len / 2.2);
  for (let i = 0; i < n; i++) { const z = -len / 2 + 1.3 + i * 2.2; for (const x of (xs || [-1.56, 1.56])) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), wm); w.position.set(x * 1.005, y, z); w.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(w); } }
}
function buildLoco(T) {
  const g = new THREE.Group(); const L = 17;
  if (T.nose === 'steam') {
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 11, 14), mat(T.body)); boiler.rotation.x = Math.PI / 2; boiler.position.set(0, 3.0, 1.5); g.add(boiler);
    for (const z of [-2, 1, 4]) { const band = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.12, 6, 16), mat(0xd4af37)); band.position.set(0, 3.0, z); g.add(band); }
    const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.5, 2.4, 10), mat(0x111111)); chim.position.set(0, 5.6, 5.6); g.add(chim); g.userData.chimney = chim;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), mat(0xd4af37)); dome.position.set(0, 4.7, 2.5); g.add(dome);
    const cab = box(3.4, 4.2, 4.2, T.stripe); cab.position.set(0, 3.6, -5.6); g.add(cab);
    const roof = box(4.0, 0.4, 4.8, T.roof); roof.position.set(0, 5.9, -5.6); g.add(roof);
    const cow = box(3.2, 1.2, 1.2, 0xb71c1c); cow.position.set(0, 1.2, 8.2); g.add(cow);
    wheels(g, 4, -6, 6, 0.9);
  } else {
    const body = box(3.2, 3.6, L - 3, T.body); body.position.y = 2.6; g.add(body);
    const stripe = box(3.26, 0.7, L - 3, T.stripe); stripe.position.y = 1.9; g.add(stripe);
    const roof = box(3.0, 0.4, L - 3.2, T.roof); roof.position.y = 4.55; g.add(roof);
    if (T.nose === 'bullet') {
      const nose = new THREE.Mesh(new THREE.ConeGeometry(1.75, 6.5, 12), mat(T.body)); nose.rotation.x = Math.PI / 2; nose.scale.set(0.95, 1, 0.75); nose.position.set(0, 2.5, L / 2 + 1.2); g.add(nose);
    } else if (T.nose === 'armor') {
      const plow = box(4.2, 3.0, 2.2, 0x9e9e9e); plow.position.set(0, 1.9, L / 2 - 0.6); plow.rotation.x = -0.45; g.add(plow);
      for (const x of [-1.2, 0, 1.2]) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.2, 6), mat(0xcfd8dc)); sp.rotation.x = Math.PI / 2; sp.position.set(x, 1.6, L / 2 + 1.4); g.add(sp); }
      const tur = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.0, 10), mat(0x37474f)); tur.position.set(0, 5.1, -2); g.add(tur);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4, 6), mat(0x212121)); barrel.rotation.x = Math.PI / 2 - 0.2; barrel.position.set(0, 5.4, 0.2); g.add(barrel);
    } else {
      const nose = box(3.2, 3.4, 2.6, T.body); nose.position.set(0, 2.5, L / 2 - 0.6); g.add(nose);
      const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ color: 0x9fe8ff })); ws.position.set(0, 3.3, L / 2 + 0.72); g.add(ws);
    }
    windows(g, 6, 3.3, 0xb3f0ff);
    wheels(g, 3, -6, 6);
    if (T.id === 'maglev') { const glow = box(3.4, 0.25, L, new THREE.MeshBasicMaterial({ color: 0x00e5ff })); glow.position.y = 0.5; g.add(glow); }
  }
  for (const x of [-0.9, 0.9]) { const hl = new THREE.Mesh(new THREE.CircleGeometry(0.38, 10), new THREE.MeshBasicMaterial({ color: 0xfff7c0 })); hl.position.set(x, 2.2, T.nose === 'steam' ? 7.2 : L / 2 + (T.nose === 'bullet' ? 2.2 : 0.75)); g.add(hl); }
  const light = new THREE.SpotLight(0xfff4cc, 0, 260, 0.42, 0.5, 1); light.position.set(0, 3, 8); light.target.position.set(0, 0, 80); g.add(light); g.add(light.target); g.userData.light = light;
  return g;
}
function buildCar(T, idx) {
  const g = new THREE.Group();
  const h = T.dd ? 5.8 : 3.7;
  const body = box(3.1, h, CAR_LEN, idx % 2 && T.id === 'freight' ? 0x5d4037 : T.body); body.position.y = h / 2 + 0.9; g.add(body);
  const stripe = box(3.16, 0.55, CAR_LEN, T.stripe); stripe.position.y = 1.9; g.add(stripe);
  const roof = box(3.0, 0.35, CAR_LEN - 0.2, T.roof); roof.position.y = h + 1.05; g.add(roof);
  if (T.id === 'freight') { const load = box(2.6, 1.6, CAR_LEN - 2, [0x8d6e63, 0x607d8b, 0xffb300][idx % 3]); load.position.y = h + 1.9; g.add(load); }
  else { windows(g, CAR_LEN - 1, 3.2, 0xaeeaff); if (T.dd) windows(g, CAR_LEN - 1, 5.4, 0xaeeaff); }
  wheels(g, 2, -4.6, 4.6);
  const link = box(0.8, 0.4, 2.2, 0x333333); link.position.set(0, 1.1, CAR_LEN / 2 + 0.8); g.add(link);
  g.userData.roofY = h + 1.25;
  return g;
}
function buildReactor() {
  const g = new THREE.Group();
  const base = box(3.1, 1.2, CAR_LEN, 0x263238); base.position.y = 1.5; g.add(base);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 7, 14), new THREE.MeshBasicMaterial({ color: 0x40e0ff })); core.rotation.x = Math.PI / 2; core.position.y = 3.6; g.add(core);
  const rings = [];
  for (const z of [-4.2, 0, 4.2]) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.22, 6, 18), mat(0x90a4ae)); r.position.set(0, 3.6, z); g.add(r); rings.push(r); }
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 8.5, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0x80f0ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide })); shell.rotation.x = Math.PI / 2; shell.position.y = 3.6; g.add(shell);
  const glow = new THREE.PointLight(0x40e0ff, 60, 60, 1.6); glow.position.y = 5; g.add(glow);
  wheels(g, 2, -4.6, 4.6);
  const lb = labelSprite('⚡ รีแอกเตอร์', 'rgba(0,110,160,.85)', 16); lb.position.y = 8.5; g.add(lb);
  g.userData = { core, rings, glow, roofY: 6 };
  return g;
}
// ---------------- AUDIO ----------------
const AU = { ctx: null, master: null, eng: null };
function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  try { AU.ctx = new (window.AudioContext || window.webkitAudioContext)(); AU.master = AU.ctx.createGain(); AU.master.gain.value = 0.5; AU.master.connect(AU.ctx.destination); } catch (e) {}
}
function tone(freq, dur, type, vol, slide) {
  if (!AU.ctx) return; const c = AU.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, c.currentTime); if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.2, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur); o.connect(g); g.connect(AU.master); o.start(); o.stop(c.currentTime + dur + 0.02);
}
function noise(dur, vol, freq) {
  if (!AU.ctx) return; const c = AU.ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 800; const g = c.createGain(); g.gain.value = vol || 0.3; s.connect(f); f.connect(g); g.connect(AU.master); s.start();
}
const SFX = {
  horn() { tone(311, 0.9, 'sawtooth', 0.12); tone(370, 0.9, 'sawtooth', 0.1); tone(466, 0.9, 'square', 0.06); },
  shoot() { tone(900, 0.08, 'square', 0.08, 200); },
  hit() { noise(0.15, 0.25, 1200); },
  coin() { tone(880, 0.12, 'triangle', 0.18); setTimeout(() => tone(1320, 0.18, 'triangle', 0.18), 90); },
  rescue() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.18), i * 90)); },
  growl() { tone(90, 0.6, 'sawtooth', 0.12, 55); noise(0.5, 0.12, 400); },
  beep(hi) { tone(hi ? 880 : 520, hi ? 0.6 : 0.25, 'square', 0.16); },
  hurt() { tone(160, 0.3, 'sawtooth', 0.18, 70); },
  boost() { noise(0.5, 0.2, 2500); tone(300, 0.5, 'sawtooth', 0.08, 900); },
};
