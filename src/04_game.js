
// ---------------- GAME STATE ----------------
const G = { state: 'menu', mode: 0, play: '1p', trains: [], locals: [], zombies: [], shots: [], fx: [], time: 0, paused: false, lanes: 1, count: -1, countT: 0, started: true, over: false, tut: false, flip: false, online: false, embers: null, smoke: [] };
const COLORS = [0x2196f3, 0xf44336, 0x4caf50, 0xff9800];
function laneOffset(l) { return (l - (G.lanes - 1) / 2) * LANE_W; }
function makeTrain(opt) {
  const T = TRAINS[opt.train];
  const t = { id: opt.id, name: opt.name, kind: opt.kind, lane: opt.lane, T, ti: opt.train, s: opt.s || 0, v: 0, dist: 0, cars: [], nCars: opt.nCars, group: new THREE.Group(),
    fuel: 100, food: 100, foodWarn: 0, reactor: 100, hp: T.hp, maxHp: T.hp, coins: 0, stars: 0, pax: 0, stops: 0, surv: [], buffs: {}, score: 0, finished: false, finishT: 0,
    boost: 0, boostCd: 0, hornCd: 0, fireCd: 0, turretCd: 0, thr: false, brk: false, lap: 0, dwell: 0, lastStation: -1, refuel: 0, dmgT: 0, color: opt.color, ai: opt.kind === 'ai', remote: opt.kind === 'remote', abilityT: 0, shieldFlash: 0, dead: false, netS: 0, netV: 0, rank: 1, paxTarget: 0, growlT: 0, mineT: 0, cryoT: 0, lightT: 0, emgT: 0 };
  scene.add(t.group);
  rebuildTrainMesh(t);
  return t;
}
function rebuildTrainMesh(t) {
  while (t.group.children.length) { const c = t.group.children.pop(); disposeGroup(c); }
  t.cars = [];
  const loco = buildLoco(t.T); loco.userData.light.intensity = (WORLD.night || G.mode === 3) ? 900 : 0; t.group.add(loco); t.cars.push({ mesh: loco, off: 0, type: 'loco' });
  const marker = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.4, 4), new THREE.MeshBasicMaterial({ color: t.color })); marker.rotation.x = Math.PI; marker.position.y = (t.T.nose === 'steam' ? 8 : 7.2); loco.add(marker);
  let off = 9 + CAR_LEN / 2 + 0.6;
  for (let i = 0; i < t.nCars; i++) { const c = buildCar(t.T, i); t.group.add(c); t.cars.push({ mesh: c, off, type: 'car', riders: [] }); off += CAR_GAP; }
  const r = buildReactor(); t.group.add(r); t.cars.push({ mesh: r, off, type: 'reactor' });
  t.reactorMesh = r;
  placeSurvivorsOnTrain(t);
}
function placeSurvivorsOnTrain(t) {
  const cars = t.cars.filter((c) => c.type === 'car');
  t.surv.forEach((sv, i) => {
    const c = cars[i % cars.length];
    if (sv.mesh && sv.mesh.parent) sv.mesh.parent.remove(sv.mesh);
    const p = person(new THREE.Color().setHSL((sv.ab * 0.137) % 1, 0.7, 0.55).getHex(), true);
    p.scale.setScalar(0.95); p.position.set((i % 2 ? 0.7 : -0.7), c.mesh.userData.roofY, ((Math.floor(i / cars.length) % 3) - 1) * 3.6);
    c.mesh.add(p); sv.mesh = p;
  });
}
function trainLen(t) { return 9 + t.nCars * CAR_GAP + CAR_LEN; }
function updateTrainPose(t) {
  const lat = laneOffset(t.lane);
  for (const c of t.cars) placeOnTrack(c.mesh, t.s - c.off, lat, 0.45);
}
// survivor buffs pause while the food stock is empty (zombie mode)
function buff(t, key) { if (G.mode === 3 && t.food != null && t.food <= 0 && t.surv && t.surv.length) return 0; return t.buffs[key] || 0; }
function applyAbility(t, ab) {
  const A = SURV[ab]; const k = A.key, v = A.val;
  const add = (kk, vv) => { t.buffs[kk] = (t.buffs[kk] || 0) + vv; };
  switch (k) {
    case 'armor': t.maxHp += v; t.hp += v; break;
    case 'battery': t.reactorMax = (t.reactorMax || 100) + v; break;
    case 'tank': t.fuelMax = (t.fuelMax || 100) + v; t.fuel = Math.min(t.fuelMax, t.fuel + v); break;
    default: add(k, v);
  }
  t.surv.push({ ab });
  if (t.surv.length % 3 === 0 && t.nCars < 16) { t.nCars++; rebuildTrainMesh(t); } else placeSurvivorsOnTrain(t);
}
// ---------------- ZOMBIES ----------------
const zBodyM = [mat(0x8bc34a), mat(0x9ccc65), mat(0x7cb342), mat(0xaed581)];
function spawnZombie(s, lat, kind) {
  const g = new THREE.Group();
  const m = zBodyM[Math.floor(Math.random() * 4)];
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.2, 3, 7), m); body.position.y = 1.35; body.rotation.x = 0.35; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 7), m); head.position.set(0, 2.45, 0.35); g.add(head);
  for (const x of [-0.22, 0.22]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff1744 })); e.position.set(x, 2.5, 0.78); g.add(e); }
  for (const x of [-0.6, 0.6]) { const a = box(0.3, 1.2, 0.3, 0x6b8e4e); a.position.set(x, 1.7, 0.7); a.rotation.x = -1.3; g.add(a); }
  const sc = kind === 'big' ? 2.8 : 1.6 + Math.random() * 0.4; g.scale.setScalar(sc);
  scene.add(g);
  const z = { mesh: g, s, lat, hp: kind === 'big' ? 6 : 2, spd: kind === 'big' ? 9 : 11 + Math.random() * 6, slow: 0, frozen: 0, phase: Math.random() * 6, dead: 0, target: null };
  G.zombies.push(z); return z;
}
function killZombie(z, t) {
  if (z.dead) return; z.dead = 0.001; z.mesh.rotation.x = -Math.PI / 2; z.mesh.position.y += 0.4;
  if (t) { t.score += 10; t.coins += Math.random() < buff(t, 'luck') ? 2 : 1; }
  SFX.hit();
  burst(z.mesh.position, 0x76ff03);
}
function burst(p, color) {
  const N = 10, arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { arr[i * 3] = p.x; arr[i * 3 + 1] = p.y + 1.5; arr[i * 3 + 2] = p.z; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size: 1.4 })); scene.add(pts);
  const vel = []; for (let i = 0; i < N; i++) vel.push([(Math.random() - 0.5) * 14, Math.random() * 10, (Math.random() - 0.5) * 14]);
  G.fx.push({ pts, vel, life: 0.7 });
}
function removeZombie(z) { scene.remove(z.mesh); disposeGroup(z.mesh); }
// ---------------- SIMULATION ----------------
function startGame(play, opts) {
  opts = opts || {};
  audioInit();
  clearGame();
  G.play = play; G.mode = opts.mode != null ? opts.mode : S.mode; G.time = 0; G.paused = false; G.over = false; G.tut = !!opts.tut;
  const race = G.mode === 1 || G.mode === 2;
  const nLocal = play === '2p' ? 2 : 1;
  let nRemote = 0;
  G.lanes = race || play !== '1p' ? 4 : 1;
  if (play === 'online') { nRemote = Math.max(0, (opts.roster || NET.ros).length - 1); }
  buildWorld(opts.world != null ? opts.world : S.world, opts.track != null ? opts.track : S.track, G.lanes, G.mode);
  const startS = 30;
  const locals = [];
  for (let i = 0; i < nLocal; i++) {
    const lane = G.lanes === 1 ? 0 : i;
    const t = makeTrain({ id: 'L' + i, name: 'P' + (i + 1), kind: 'local', lane, train: S.train[i], nCars: S.len, s: startS, color: COLORS[i] });
    t.pIdx = i; G.trains.push(t); locals.push(t);
  }
  if (play === 'online') {
    const ros = opts.roster || NET.ros;
    let li = 0;
    ros.forEach((r) => { if (r.id === NET.id) { locals[0].lane = G.lanes === 1 ? 0 : r.slot; locals[0].slot = r.slot; locals[0].name = 'P' + (r.slot + 1); if (r.train != null) { locals[0].ti = r.train; locals[0].T = TRAINS[r.train]; rebuildTrainMesh(locals[0]); } } });
    ros.forEach((r) => { if (r.id !== NET.id) { const t = makeTrain({ id: r.id, name: 'P' + (r.slot + 1), kind: 'remote', lane: G.lanes === 1 ? 0 : r.slot, train: r.train || 0, nCars: S.len, s: startS, color: COLORS[r.slot % 4] }); t.slot = r.slot; t.netS = startS; G.trains.push(t); } });
  } else if (race) {
    let lane = nLocal;
    const aiN = 4 - nLocal;
    for (let i = 0; i < aiN; i++, lane++) { const t = makeTrain({ id: 'A' + i, name: 'AI ' + (i + 1), kind: 'ai', lane: lane % 4, train: (3 + i * 2) % 8, nCars: S.len, s: startS, color: COLORS[(nLocal + i) % 4] }); t.aiSkill = 0.78 + i * 0.06; G.trains.push(t); }
  }
  G.locals = locals;
  for (const t of G.trains) updateTrainPose(t);
  if (G.mode === 3) {
    G.count = 3; G.countT = 0; G.started = false;
    for (let i = 0; i < 26; i++) spawnZombie(startS - 60 - Math.random() * 160, (Math.random() - 0.5) * (G.lanes * LANE_W + 30));
  } else { G.count = -1; G.started = true; }
  setupHud();
  if (menuTrain) menuTrain.group.visible = false;
  hide('menu'); hide('lobby'); hide('pauseOv'); hide('endOv');
  document.body.classList.toggle('split', play === '2p');
  resize();
  if (G.tut) tutStart();
}
function clearGame() {
  for (const t of G.trains) { scene.remove(t.group); disposeGroup(t.group); }
  for (const z of G.zombies) removeZombie(z);
  for (const s of G.shots) scene.remove(s.mesh);
  for (const f of G.fx) scene.remove(f.pts);
  G.trains = []; G.zombies = []; G.shots = []; G.fx = []; G.locals = [];
  tutEnd();
}
function goMenu() {
  clearGame(); G.state = 'menu'; show('menu'); hide('pauseOv'); hide('endOv'); $('hud').innerHTML = '';
  document.body.classList.remove('split');
  buildWorld(S.world, S.track, 1, S.mode);
  if (G.online) { netLeave(); }
  resize();
}
function inputFor(t) {
  const p = t.pIdx || 0; const I = INPUT[p];
  return I;
}
const INPUT = [{ thr: false, brk: false }, { thr: false, brk: false }];
const KEYS = {};
function updateTrain(t, dt) {
  const T = t.T;
  let thr = false, brk = false;
  if (t.kind === 'local') {
    const I = INPUT[t.pIdx]; thr = I.thr; brk = I.brk;
    if (t.pIdx === 0) { thr = thr || KEYS.ArrowUp; brk = brk || KEYS.ArrowDown; } else { thr = thr || KEYS.KeyW; brk = brk || KEYS.KeyS; }
    if (G.play === '1p' || G.play === 'online') { thr = thr || KEYS.KeyW; brk = brk || KEYS.KeyS; }
  } else if (t.ai) {
    thr = true; brk = false;
    // AI stops a bit? no, race AI keeps going; in all-in-one they cruise
  } else if (t.remote) {
    // interpolate toward network state
    const target = t.netS; let d = target - t.s; const L = TRACK.len; if (d > L / 2) d -= L; if (d < -L / 2) d += L;
    t.s = wrapS(t.s + (t.netV || 0) * dt + d * Math.min(1, dt * 3));
    t.v = t.netV || 0; updateTrainPose(t); return;
  }
  if (!G.started || t.finished || G.over) { thr = false; if (t.finished) brk = true; }
  const sci = 1 + buff(t, 'science') + buff(t, 'leader');
  let vmax = T.vmax * (1 + buff(t, 'speed') * sci + buff(t, 'music') + buff(t, 'cheer') * 0.1);
  const f = trackAt(t.s, {});
  if (f.y > 3) vmax *= 1 + buff(t, 'bridge');
  if (t.boost > 0) vmax *= 1.35 + buff(t, 'turbo') + buff(t, 'astro');
  if (G.mode === 3) {
    if (t.fuel <= 0) vmax *= 0.25;
    if (t.reactor <= 0) vmax *= 0.6;
  }
  if (t.ai) vmax *= t.aiSkill;
  const acc = T.acc * (1 + buff(t, 'engine'));
  if (thr) t.v += acc * dt; else if (!brk) t.v -= 2.2 * dt;
  if (brk) t.v -= (brk && t.v > 0.5 ? 22 : 0) * dt;
  if (brk && t.v <= 0.5) t.v = Math.max(-8, t.v - 6 * dt);
  if (!brk && t.v < 0) t.v = Math.min(0, t.v + 8 * dt);
  t.v = clamp(t.v, -8, vmax);
  if (t.v > vmax) t.v = Math.max(vmax, t.v - 10 * dt);
  const ds = t.v * dt; t.s = wrapS(t.s + ds); if (ds > 0) t.dist += ds;
  if (t.boost > 0) t.boost -= dt;
  t.boostCd = Math.max(0, t.boostCd - dt); t.hornCd = Math.max(0, t.hornCd - dt); t.fireCd = Math.max(0, t.fireCd - dt);
  // boost pads
  if ((G.mode === 1 || G.mode === 2) && t.v > 1) for (const b of FEATURES.boosts) { const d = Math.abs(wrapDelta(t.s - b.s)); if (d < 8 && t.boost < 1.2) { t.boost = 2.2; if (t.kind === 'local') { SFX.boost(); paneMsg(t, '⚡ บูสต์แพด!', 1); } } }
  // resources
  if (G.mode === 3) {
    const save = clamp(buff(t, 'fuel') + buff(t, 'farmer'), 0, 0.6);
    t.fuel = Math.max(0, t.fuel - dt * (0.11 + Math.abs(t.v) * 0.009) * (1 - save));
    const regen = buff(t, 'reactor') + buff(t, 'solar') + buff(t, 'cargo') * 0;
    t.reactor = clamp(t.reactor - dt * (0.6 + (t.boost > 0 ? 3 : 0)) + dt * regen * 1.2, 0, t.reactorMax || 100);
    t.fuel = Math.min(t.fuel + dt * buff(t, 'cargo') * 0.6, t.fuelMax || 100);
    const rep = buff(t, 'repair') + buff(t, 'medic') + buff(t, 'robot') * 0.6 + buff(t, 'chef') + buff(t, 'cheer');
    if (t.hp < t.maxHp) t.hp = Math.min(t.maxHp, t.hp + rep * sci * dt);
    if (t.hp < t.maxHp * 0.3 && buff(t, 'erepair') && t.emgT <= 0) { t.hp = Math.min(t.maxHp, t.hp + 30); t.emgT = 25; if (t.kind === 'local') paneMsg(t, '🧰 ช่างซ่อมฉุกเฉิน ซ่อมทันที!', 1.6); }
    t.emgT -= dt;
  } else if (G.mode !== 3) { t.fuel = 100; t.reactor = Math.min(100, t.reactor + dt * 5); }
  // stations (passenger / all-in-one / zombie shelter)
  if (G.mode !== 1) stationCheck(t, dt);
  if (G.mode === 3) depotCheck(t, dt);
  // finish
  if ((G.mode === 1 || G.mode === 2) && !t.finished && t.dist >= TRACK.len - 30) { t.finished = true; t.finishT = G.time; t.score += 500; if (t.kind === 'local') finishCheck(t); }
  updateTrainPose(t);
  if (t.reactorMesh) { const c = t.reactorMesh.userData; const k = G.mode === 3 ? t.reactor / 100 : 1; c.core.material.color.setHSL(0.52, 1, 0.35 + 0.3 * k + 0.08 * Math.sin(G.time * 6)); c.glow.intensity = 30 + 60 * k; c.rings.forEach((r, i) => { r.rotation.y += dt * (1 + i); }); }
}
function wrapDelta(d) { const L = TRACK.len; d = ((d % L) + L) % L; if (d > L / 2) d -= L; return d; }
function stationCheck(t, dt) {
  if (t.kind === 'remote') return;
  let near = -1;
  FEATURES.stations.forEach((st, i) => { if (Math.abs(wrapDelta(t.s - st.s)) < 24) near = i; });
  t.nearStation = near;
  if (near >= 0 && Math.abs(t.v) < 2.5) {
    t.dwell += dt;
    if (t.dwell > 1.2 && t.lastStation !== near) {
      t.lastStation = near; t.stops++;
      const n = 8 + Math.floor(Math.random() * 18); t.pax += n;
      const c = Math.round((20 + n) * (1 + buff(t, 'coin') + buff(t, 'farmer')) * (1 + buff(t, 'nav')));
      t.coins += c; t.stars++; t.score += 50 + n;
      if (G.mode === 3) { t.hp = Math.min(t.maxHp, t.hp + 15); }
      if (t.kind === 'local') { SFX.coin(); paneMsg(t, G.mode === 3 ? '🚉 สถานีหลบภัย! ซ่อม +15 ❤️ +' + c + ' 🪙' : '🧳 รับผู้โดยสาร ' + n + ' คน · ส่งแล้ว! +' + c + ' 🪙 ⭐', 2.2); }
    }
  } else if (near < 0) { t.dwell = 0; if (t.lastStation >= 0 && FEATURES.stations.every((st, i) => Math.abs(wrapDelta(t.s - st.s)) >= 30)) t.lastStation = -1; }
  else t.dwell = 0;
}
// true if ANY point of the (long) train (front, middle, rear) is alongside position s: s within [rear - pad, front + pad]
function trainNearS(t, s, pad) { const rel = wrapDelta(s - t.s); return rel <= pad && rel >= -(trainLen(t) + pad); }
function depotCheck(t, dt) {
  let near = false; for (const d of FEATURES.depots) if (trainNearS(t, d.s, 35)) near = true;
  t.nearDepot = near;
  let nearSt = false; for (const st of FEATURES.stations) if (trainNearS(t, st.s, 35)) nearSt = true;
  t.nearFoodStop = near || nearSt;
  const slow = Math.abs(t.v) < 12;
  if (near && slow) { const before = t.fuel; t.fuel = Math.min(t.fuelMax || 100, t.fuel + dt * 28); t.reactor = Math.min(t.reactorMax || 100, t.reactor + dt * 15); if (t.kind === 'local' && before < 99 && Math.floor(G.time * 2) !== Math.floor((G.time - dt) * 2)) paneMsg(t, '⛽ กำลังเติมน้ำมัน...', 0.6); }
  // food stock: survivors eat gently over time
  if (t.food == null) t.food = 100;
  const eat = (0.25 + t.surv.length * 0.08) / (1 + (t.buffs.chef || 0) + (t.buffs.farmer || 0));
  t.food = Math.max(0, t.food - dt * eat);
  if (t.nearFoodStop && slow && t.food < 100) { const wasLow = t.food < 99.5; t.food = 100; if (t.kind === 'local' && wasLow && t.foodShown !== 1) { t.foodShown = 1; paneMsg(t, '🍖 เติมเสบียงอาหารเต็มแล้ว!', 1.4); } }
  if (!t.nearFoodStop || !slow) t.foodShown = 0;
  if (t.food <= 0) { t.foodWarn = (t.foodWarn || 0) - dt; if (t.foodWarn <= 0) { t.foodWarn = 6; if (t.kind === 'local') paneMsg(t, '🍖 เสบียงอาหารหมด! แวะสถานีเติมอาหาร!', 2.2); } } else t.foodWarn = 0;
}
function finishCheck(t) {
  const order = G.trains.slice().sort((a, b) => (a.finished ? a.finishT : 1e9) - (b.finished ? b.finishT : 1e9) || b.dist - a.dist);
  const rank = order.indexOf(t) + 1;
  if (G.play === 'online') netSend({ t: 'fin', d: Math.round(t.dist) });
  setTimeout(() => { if (G.state === 'play') endGame(rank === 1 ? '🏆 ชนะเลิศ! อันดับ 1' : '🏁 เข้าเส้นชัย! อันดับ ' + rank + '/' + G.trains.length, t); }, 600);
}
function endGame(title, t) {
  if (G.over) return;
  // never end the game while a local player is inside a supermarket (or in the 3 s grace shield right after)
  if (G.state === 'play' && G.locals && G.locals.some((x) => x.inMarket || (x.shopGrace || 0) > 0) && /ซอมบี้/.test(String(title))) return;
  G.over = true;
  $('endTitle').textContent = title;
  const x = t || G.locals[0];
  $('endInfo').textContent = '🪙 ' + x.coins + ' · ⭐ ' + x.stars + ' · คะแนน ' + Math.round(x.score) + (G.mode === 3 ? ' · 🙋 ผู้รอดชีวิต ' + x.surv.length + ' คน · 🧟 กำจัด ' + Math.round(x.score / 10) : ' · 🧳 ผู้โดยสาร ' + x.pax);
  show('endOv');
}
