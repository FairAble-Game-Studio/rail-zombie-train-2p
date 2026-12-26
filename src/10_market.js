
// ======================= 🛒 WALKABLE 3D SUPERMARKETS (ซูเปอร์มาร์เก็ต) + TIME FREEZE =======================
const MKT = [null, null];
let MKT_GROUP = null, MKT_SHELVES = [];
const MKT_ITEMS = [
  { k: 'food', ic: '🍖', th: 'เสบียงอาหารเต็ม 100%', en: '+100% Food', cost: 15 },
  { k: 'fuel', ic: '⛽', th: 'แกลลอนน้ำมันเต็ม 100%', en: '+100% Fuel', cost: 15 },
  { k: 'hp', ic: '🧰', th: 'ชุดซ่อมรถไฟเต็ม 100%', en: '+100% HP', cost: 20 },
  { k: 'reactor', ic: '⚡', th: 'แบตเตอรีรีแอกเตอร์เต็ม 100%', en: '+100% Reactor', cost: 15 },
  { k: 'all', ic: '🎁', th: 'แพ็กเหมาเต็มทุกอย่าง', en: 'Full Restock All', cost: 40 },
];
const MKT_HW = 13, MKT_ZF = 11, MKT_ZB = -13; // interior bounds
// solo/local: time fully frozen while ANY local player is shopping
// other human players present in an online room? (remote trains, or roster entries other than me)
function marketOnlineOthers() {
  if (G.play !== 'online') return false;
  if (G.trains.some((t) => t.remote)) return true;
  try { if (typeof NET !== 'undefined' && NET.ros && NET.ros.length > 1) return true; } catch (e) {}
  return false;
}
// ⏸️ complete time freeze while ANY local player is shopping: 1P, 2P split-screen, AND a solo online room
function marketFrozen() { return G.state === 'play' && G.locals.some((t) => t.inMarket) && !marketOnlineOthers(); }
// a train that zombies must never touch: shopping, or inside the 3 s post-shopping grace shield
function trainSafe(t) { return !!t && (!!t.inMarket || (t.shopGrace || 0) > 0 || !!t.remoteShop); }
function marketAny() { return G.locals.some((t) => t.inMarket); }

// ---------------- INTERIOR ----------------
function mktShelf(g, x, z, len, kind) {
  // shelf running along X (len), stocked faces toward +/- z so the camera sees the goods
  const s = new THREE.Group(); s.position.set(x, 0, z);
  const frame = box(len, 3.2, 0.3, 0x8d6e63); frame.position.y = 1.6; s.add(frame);
  const topB = box(len, 0.25, 1.9, 0x6d4c41); topB.position.y = 3.3; s.add(topB);
  const cols = { food: [0xff7043, 0xffca28, 0x66bb6a, 0xef5350, 0x42a5f5, 0xab47bc], cans: [0xb0bec5, 0xff8a65, 0x4db6ac, 0xffd54a], fuel: [0xd32f2f, 0xc62828, 0xb71c1c], med: [0xffffff, 0xef5350], batt: [0x00e5ff, 0x2979ff] };
  const pal = cols[kind] || cols.food;
  for (let lv = 0; lv < 3; lv++) {
    const y = 0.6 + lv * 0.95;
    const board = box(len, 0.08, 1.9, 0xd7ccc8); board.position.y = y; s.add(board);
    const n = Math.floor(len / 0.75);
    for (let i = 0; i < n; i++) for (const sz of [-0.5, 0.5]) {
      const c = pal[(i + lv * 2 + (sz > 0 ? 1 : 0)) % pal.length];
      let it;
      if (kind === 'cans' || kind === 'fuel' || kind === 'batt') { it = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.55, 8), kind === 'batt' ? new THREE.MeshBasicMaterial({ color: c }) : mat(c)); }
      else { it = box(0.5, 0.6, 0.55, c); }
      it.position.set(-len / 2 + 0.4 + i * 0.75, y + 0.33, sz * 1.25); s.add(it);
    }
  }
  g.add(s); return s;
}
function mktCrate(g, x, z, color, fruit) {
  const c = box(2.2, 0.9, 2.2, color); c.position.set(x, 0.45, z); g.add(c);
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.3, 7, 5), mat(fruit)); f.position.set(x - 0.65 + (i % 3) * 0.65, 1.05, z - 0.65 + Math.floor(i / 3) * 0.65); g.add(f); }
}
function buildMarketInterior() {
  if (MKT_GROUP) return;
  const g = new THREE.Group(); g.position.set(0, -600, 0); MKT_GROUP = g; MKT_SHELVES = [];
  // bright tiled floor (checker)
  const fl = box(MKT_HW * 2 + 1, 0.3, MKT_ZF - MKT_ZB + 1, 0xf5f5f5); fl.position.y = -0.15; g.add(fl);
  for (let x = -MKT_HW; x < MKT_HW; x += 2) for (let z = MKT_ZB; z < MKT_ZF; z += 2) {
    if (((x + MKT_HW) / 2 + (z - MKT_ZB) / 2) % 2 < 1) continue;
    const t = box(2, 0.04, 2, 0x80cbc4); t.position.set(x + 1, 0.02, z + 1); g.add(t);
  }
  const wallM = 0xfff8e1;
  const back = box(MKT_HW * 2 + 1, 7, 0.5, wallM); back.position.set(0, 3.5, MKT_ZB - 0.25); g.add(back);
  for (const sx of [-1, 1]) { const w = box(0.5, 7, MKT_ZF - MKT_ZB + 1, wallM); w.position.set(sx * (MKT_HW + 0.25), 3.5, (MKT_ZF + MKT_ZB) / 2); g.add(w); }
  // front wall with a gap for the green exit door
  for (const [x0, x1] of [[-MKT_HW - 0.5, -2], [2, MKT_HW + 0.5]]) { const w = box(x1 - x0, 7, 0.5, wallM); w.position.set((x0 + x1) / 2, 3.5, MKT_ZF + 0.25); g.add(w); }
  const lint = box(4, 2.4, 0.5, wallM); lint.position.set(0, 5.8, MKT_ZF + 0.25); g.add(lint);
  const exit = box(3.8, 4.6, 0.3, new THREE.MeshBasicMaterial({ color: 0x00e676 })); exit.position.set(0, 2.3, MKT_ZF + 0.2); g.add(exit);
  const exLb = labelSprite('🚪 ทางออก → 🚂 รถไฟ', 'rgba(27,94,32,.95)', 7); exLb.position.set(0, 5.9, MKT_ZF - 0.3); g.add(exLb);
  const ceil = box(MKT_HW * 2 + 1, 0.3, MKT_ZF - MKT_ZB + 1, 0xffffff); ceil.position.y = 7; g.add(ceil);
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 5], [6, 5], [0, 0]]) { const l = box(3, 0.1, 1.2, new THREE.MeshBasicMaterial({ color: 0xffffff })); l.position.set(x, 6.8, z); g.add(l); }
  g.add(new THREE.HemisphereLight(0xffffff, 0xb0bec5, 0.55));
  const pl = new THREE.PointLight(0xfff8e1, 60, 60, 1.2); pl.position.set(0, 6, 0); g.add(pl);
  // 4 stocked shelf rows (gaps at the sides to walk around)
  const aisles = [[5.2, 'food', '🍖 อาหาร'], [1.2, 'cans', '🥫 อาหารกระป๋อง'], [-2.8, 'fuel', '⛽ น้ำมัน'], [-6.8, 'batt', '⚡ แบตเตอรีรีแอกเตอร์']];
  for (const [z, kind, nm] of aisles) {
    mktShelf(g, -2.2, z, 15, kind);
    const lb = labelSprite(nm, 'rgba(0,105,92,.92)', 3.2); lb.position.set(-2.2, 4.3, z); g.add(lb);
  }
  // fruit crates
  mktCrate(g, -11, 6.5, 0xa1887f, 0xff7043); mktCrate(g, -8.3, 6.5, 0xa1887f, 0xffeb3b); mktCrate(g, 11, 6.5, 0xa1887f, 0x8bc34a);
  // medkit shelf at back wall
  mktShelf(g, 0, MKT_ZB + 1.2, 6, 'med');
  const ml = labelSprite('🧰 ชุดซ่อม', 'rgba(198,40,40,.92)', 5); ml.position.set(0, 4.6, MKT_ZB + 1.2); g.add(ml);
  // checkout counter + shopkeeper
  const ctr = box(6, 1.3, 1.8, 0x00897b); ctr.position.set(7.5, 0.65, 7.8); g.add(ctr);
  const top = box(6.3, 0.12, 2.1, 0xfff176); top.position.set(7.5, 1.36, 7.8); g.add(top);
  const reg = box(0.9, 0.7, 0.7, 0x263238); reg.position.set(6, 1.75, 7.8); g.add(reg);
  const keeper = cutePerson(9, 'conductor', false); keeper.position.set(7.8, 0, 9.3); keeper.rotation.y = Math.PI; g.add(keeper);
  const kl = labelSprite('💳 แคชเชียร์', 'rgba(255,143,0,.95)', 6); kl.position.set(7.5, 4.2, 8.2); g.add(kl);
  const banner = labelSprite('🛒 ซูเปอร์มาร์เก็ต SUPERMARKET', 'rgba(0,137,123,.95)', 7); banner.position.set(0, 6.2, MKT_ZB + 0.3); g.add(banner);
  g.traverse((o) => { if (o.isSprite) { o.material.depthTest = true; o.renderOrder = 0; } });
  scene.add(g);
}
// shelf obstacles for walking
function mktBlocked(x, z) {
  if (Math.abs(x) > MKT_HW - 0.5) return true;
  if (z < MKT_ZB + 0.6) return true;
  if (z > MKT_ZF - 0.3 && Math.abs(x) > 1.7) return true; // front wall except exit door
  for (const sz of [5.2, 1.2, -2.8, -6.8]) if (Math.abs(z - sz) < 1.25 && Math.abs(x + 2.2) < 7.9) return true;
  if (Math.abs(x) < 1.25 && Math.abs(z - (MKT_ZB + 1.2)) < 3.4) return true;
  for (const [cx, cz] of [[-11, 6.5], [-8.3, 6.5], [11, 6.5]]) if (Math.abs(x - cx) < 1.5 && Math.abs(z - cz) < 1.5) return true;
  if (Math.abs(x - 7.5) < 3.4 && Math.abs(z - 7.8) < 1.3) return true;
  if (Math.abs(x - 7.8) < 0.8 && Math.abs(z - 9.3) < 0.8) return true;
  return false;
}

// ---------------- HUD ----------------
const MKT_CSS = [
'.mktbtn{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(214px + env(safe-area-inset-bottom));min-width:190px;height:56px;border-radius:16px;background:linear-gradient(180deg,#00e676,#00a152);border:3px solid #fff;color:#fff;font-weight:900;font-size:17px;z-index:7;display:none;align-items:center;justify-content:center;box-shadow:0 0 18px #69f0ae;animation:mktpulse 1s infinite alternate;touch-action:none;pointer-events:auto}',
'@keyframes mktpulse{from{filter:brightness(1)}to{filter:brightness(1.3)}}',
'body.split .mktbtn{min-width:140px;height:42px;font-size:13px;bottom:calc(170px + env(safe-area-inset-bottom))}',
'body.land .mktbtn{bottom:auto;top:calc(58px + env(safe-area-inset-top));left:auto;right:calc(120px + env(safe-area-inset-right));transform:none}',
'.pane.mkt .btns .bt{display:none!important}',
'.pane .mktui{position:absolute;inset:0;pointer-events:none;display:none;z-index:8}',
'.pane.mkt .mktui{display:block}',
'.pane.mkt #mini{display:none}',
'.pane.mkt .cnt,.pane.mkt .msg,.pane.mkt .abil{display:none!important}',
'.pane.mkt .mktui .freeze{top:calc(118px + env(safe-area-inset-top))}',
'.pane.mkt .mktui .coins{top:calc(156px + env(safe-area-inset-top))}',
'.pane.mkt .mktui .shop{top:calc(196px + env(safe-area-inset-top))}',
'body.land .pane.mkt .mktui .freeze{top:calc(112px + env(safe-area-inset-top))}body.land .pane.mkt .mktui .coins{top:calc(146px + env(safe-area-inset-top))}',
'.mktui .joy{position:absolute;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));width:118px;height:118px;border-radius:50%;background:rgba(255,255,255,.18);border:3px solid #ffffff88;pointer-events:auto;touch-action:none}',
'.mktui .knob{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:rgba(0,230,118,.9);border:3px solid #fff}',
'.mktui .freeze{position:absolute;left:50%;transform:translateX(-50%);top:calc(8px + env(safe-area-inset-top));background:rgba(13,27,62,.85);border:3px solid #80d8ff;border-radius:14px;padding:4px 12px;font-weight:900;font-size:15px;color:#e1f5fe;white-space:nowrap}',
'.mktui .coins{position:absolute;left:50%;transform:translateX(-50%);top:calc(46px + env(safe-area-inset-top));background:rgba(6,14,30,.7);border-radius:10px;padding:2px 10px;font-weight:900;font-size:13px;white-space:nowrap}',
'.mktui .shop{position:absolute;right:8px;top:calc(80px + env(safe-area-inset-top));width:176px;display:flex;flex-direction:column;gap:5px;pointer-events:auto}',
'.mktui .mb{pointer-events:auto;border-radius:12px;border:2.5px solid #ffffffaa;background:rgba(0,121,107,.92);color:#fff;font-weight:900;font-size:12px;line-height:1.15;padding:4px 4px;min-height:40px;touch-action:none;text-align:center}',
'.mktui .mb small{display:block;font-size:10.5px;color:#fff59d}',
'.mktui .mb.all{background:rgba(230,120,0,.94)}',
'.mktui .mb.ret{position:absolute;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));width:170px;height:58px;background:rgba(198,40,40,.95);font-size:16px;border-color:#fff;z-index:9}',
'.mktui .msg2{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(80px + env(safe-area-inset-bottom));font-weight:900;font-size:13px;color:#fff;text-shadow:0 1px 4px #000;background:rgba(6,14,30,.6);border-radius:8px;padding:2px 10px;white-space:nowrap;display:none}',
'body.land .mktui .shop{top:calc(50px + env(safe-area-inset-top));width:200px;flex-direction:row;flex-wrap:wrap;justify-content:flex-end}',
'body.land .mktui .mb{width:96px;min-height:44px;font-size:11px}',
'body.land .mktui .freeze{left:calc(10px + env(safe-area-inset-left));transform:none;font-size:13px}',
'body.land .mktui .coins{left:calc(10px + env(safe-area-inset-left));transform:none}',
'body.split .mktui .shop{width:130px}body.split .mktui .mb{font-size:10px;min-height:32px}',
'body.split .mktui .freeze{font-size:11px}body.split .mktui .mb.ret{width:130px;height:44px;font-size:13px}',
].join('\n');
(function () { const s = document.createElement('style'); s.textContent = MKT_CSS; document.head.appendChild(s); })();
function mktPane(p) { return document.querySelector('.pane[data-p="' + p + '"]'); }
function mktTap(el, fn) {
  let last = -1e9;
  const fire = (e) => { if (e.cancelable) e.preventDefault(); const now = performance.now(); if (now - last < 350) return; last = now; audioInit(); fn(); };
  el.addEventListener('pointerdown', fire); el.addEventListener('touchend', fire, { passive: false }); el.addEventListener('click', fire);
}
const _mktSetupHud = setupHud;
setupHud = function () {
  _mktSetupHud();
  document.querySelectorAll('.pane').forEach((pane) => {
    const p = +pane.dataset.p;
    if (pane.querySelector('.mktbtn')) return;
    const b = document.createElement('button'); b.className = 'mktbtn'; b.innerHTML = '🛒 เข้าซูเปอร์มาร์เก็ต';
    pane.appendChild(b); mktTap(b, () => enterMarket(p));
    const ui = document.createElement('div'); ui.className = 'mktui';
    ui.innerHTML = '<div class="joy"><div class="knob"></div></div><div class="freeze">⏸️ หยุดเวลาไว้ขณะช้อปปิ้ง</div><div class="coins"></div>' +
      '<div class="shop">' + MKT_ITEMS.map((it, i) => '<button class="mb' + (it.k === 'all' ? ' all' : '') + '" data-i="' + i + '">' + it.ic + ' ' + it.th + '<small>' + it.en + ' · ' + it.cost + ' 🪙</small></button>').join('') + '</div>' +
      '<button class="mb ret">🚂 กลับขึ้นรถไฟ</button><div class="msg2"></div>';
    pane.appendChild(ui);
    const joy = ui.querySelector('.joy'), knob = ui.querySelector('.knob'); let jid = null;
    const jmove = (e) => { const r = joy.getBoundingClientRect(); let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } knob.style.transform = 'translate(' + (dx * r.width * 0.32) + 'px,' + (dy * r.height * 0.32) + 'px)'; const M = MKT[p]; if (M) { M.jx = dx; M.jy = -dy; } };
    joy.addEventListener('pointerdown', (e) => { e.preventDefault(); jid = e.pointerId; try { joy.setPointerCapture(jid); } catch (x) {} jmove(e); });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === jid) jmove(e); });
    const jup = (e) => { if (e.pointerId !== jid) return; jid = null; knob.style.transform = ''; const M = MKT[p]; if (M) { M.jx = 0; M.jy = 0; } };
    joy.addEventListener('pointerup', jup); joy.addEventListener('pointercancel', jup); joy.addEventListener('lostpointercapture', jup);
    ui.querySelectorAll('.mb[data-i]').forEach((mb) => mktTap(mb, () => marketBuy(p, MKT_ITEMS[+mb.dataset.i].k)));
    mktTap(ui.querySelector('.ret'), () => exitMarket(p));
  });
};
function mktMsg(p, txt) { const pane = mktPane(p); if (!pane) return; const el = pane.querySelector('.mktui .msg2'); if (!el) return; el.textContent = txt; el.style.display = 'block'; const M = MKT[p]; if (M) M.msgT = 2.2; }

// ---------------- ENTER / EXIT ----------------
function marketNear(t) {
  if (G.mode !== 3 || !FEATURES.markets) return false;
  for (const m of FEATURES.markets) if (trainNearS(t, m.s, 35)) return true;
  return false;
}
function enterMarket(p) {
  const t = G.locals[p]; if (!t || G.state !== 'play' || t.inMarket || G.over) return;
  if (typeof CAB !== 'undefined' && CAB[p] && CAB[p].on) exitCabin(p);
  buildMarketInterior();
  t.inMarket = true; t.v = 0; t.shopGrace = 0;
  t.shopSnap = { hp: t.hp, fuel: t.fuel, food: t.food, reactor: t.reactor };
  marketSyncNow();
  INPUT[p].thr = false; INPUT[p].brk = false;
  const M = MKT[p] = { t, x: 0, z: MKT_ZF - 2.2, yaw: Math.PI, jx: 0, jy: 0, phase: 0, moving: false, camOk: false, msgT: 0, bought: [] };
  M.avatar = cutePerson(1 + p, 'player', false); M.avatar.scale.setScalar(0.9); MKT_GROUP.add(M.avatar);
  const pane = mktPane(p); if (pane) pane.classList.add('mkt');
  cams[p].near = 0.1; cams[p].updateProjectionMatrix();
  SFX.coin(); mktMsg(p, '🛒 ยินดีต้อนรับ! เลือกซื้อของได้เลย');
}
function exitMarket(p) {
  const M = MKT[p]; if (!M) return;
  const t = M.t; t.inMarket = false; t.shopSnap = null;
  // 🛡️ 3-second post-shopping safe grace shield + push nearby zombies slightly back
  t.shopGrace = 3.0;
  marketPushZombies(t);
  marketSyncNow();
  if (M.avatar && M.avatar.parent) M.avatar.parent.remove(M.avatar);
  const pane = mktPane(p); if (pane) pane.classList.remove('mkt');
  cams[p].near = 0.5; cams[p].updateProjectionMatrix(); if (typeof camState !== 'undefined') camState[p].ok = false;
  MKT[p] = null;
  paneMsg(t, '🚂 กลับขึ้นรถไฟแล้ว! ▶️ เวลาเดินต่อ', 1.6); SFX.coin();
}
function marketBuy(p, k) {
  const M = MKT[p]; if (!M) return; const t = M.t;
  const it = MKT_ITEMS.find((x) => x.k === k); if (!it) return;
  const free = (t.coins || 0) <= 0;
  if (!free && t.coins < it.cost) { mktMsg(p, '🪙 เหรียญไม่พอ (มี ' + t.coins + ' / ต้องใช้ ' + it.cost + ')'); return; }
  if (!free) t.coins -= it.cost;
  if (k === 'food' || k === 'all') t.food = 100;
  if (k === 'fuel' || k === 'all') t.fuel = t.fuelMax || 100;
  if (k === 'hp' || k === 'all') t.hp = t.maxHp;
  if (k === 'reactor' || k === 'all') t.reactor = t.reactorMax || 100;
  M.bought.push(k);
  SFX.coin(); mktMsg(p, (free ? '🎁 แจกฟรีฉุกเฉิน! ' : '✅ ซื้อแล้ว! ') + it.ic + ' ' + it.th);
  updateHud();
}

// ---------------- WALKING ----------------
let MKT_LAST = performance.now();
function marketFrame() {
  const n = performance.now(); const dt = Math.min(0.05, (n - MKT_LAST) / 1000) || 1 / 60; MKT_LAST = n;
  for (let p = 0; p < 2; p++) updateMarket(p, dt);
  // enter buttons
  document.querySelectorAll('.pane').forEach((pane) => {
    const p = +pane.dataset.p; const b = pane.querySelector('.mktbtn'); if (!b) return;
    const t = G.locals[p];
    const cab = pane.classList.contains('cab');
    const show = !!(t && G.state === 'play' && !G.over && !t.inMarket && !cab && marketNear(t) && Math.abs(t.v) < 12);
    b.style.display = show ? 'flex' : 'none';
  });
}
function updateMarket(p, dt) {
  const M = MKT[p]; if (!M) return;
  const t = M.t;
  if (G.locals[p] !== t || G.state !== 'play') { exitMarket(p); return; }
  let kx = 0, ky = 0;
  if (p === 0) { if (KEYS.ArrowUp) ky += 1; if (KEYS.ArrowDown) ky -= 1; if (KEYS.ArrowLeft) kx -= 1; if (KEYS.ArrowRight) kx += 1; }
  if (p === 1 || G.play !== '2p') { if (KEYS.KeyW) ky += 1; if (KEYS.KeyS) ky -= 1; if (KEYS.KeyA) kx -= 1; if (KEYS.KeyD) kx += 1; }
  let ix = M.jx + kx, iy = M.jy + ky; const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
  // joystick up = away from camera (camera looks toward -z, into the store)
  const dx = ix, dz = -iy;
  if (Math.hypot(dx, dz) > 0.05) {
    M.moving = true; M.phase += dt * 11; M.yaw = Math.atan2(dx, dz);
    const nx = M.x + dx * 5 * dt, nz = M.z + dz * 5 * dt;
    if (!mktBlocked(nx, M.z)) M.x = nx;
    if (!mktBlocked(M.x, nz)) M.z = nz;
  } else M.moving = false;
  if (M.z > MKT_ZF + 0.4) { exitMarket(p); return; } // walked out the green exit door
  M.avatar.position.set(M.x, 0, M.z); M.avatar.rotation.y = M.yaw;
  animateWalk(M.avatar, M.phase, M.moving);
  const pane = mktPane(p); if (!pane) return;
  const ui = pane.querySelector('.mktui'); if (!ui) return;
  const fr = ui.querySelector('.freeze'); fr.textContent = G.play === 'online' ? '🛒 กำลังช้อปปิ้งในซูเปอร์มาร์เก็ต' : '⏸️ หยุดเวลาไว้ขณะช้อปปิ้ง';
  const coins = ui.querySelector('.coins'); const free = (t.coins || 0) <= 0;
  coins.textContent = '🪙 ' + (t.coins || 0) + (free ? ' · 🎁 ของฟรีฉุกเฉิน!' : '') + '  · 🍖 ' + Math.round(t.food == null ? 100 : t.food) + '% ⛽ ' + Math.round(t.fuel) + '% ❤️ ' + Math.round(t.hp / t.maxHp * 100) + '% ⚡ ' + Math.round(t.reactor) + '%';
  ui.querySelectorAll('.mb[data-i]').forEach((mb) => { const it = MKT_ITEMS[+mb.dataset.i]; mb.querySelector('small').textContent = it.en + ' · ' + (free ? 'ฟรี 🎁' : it.cost + ' 🪙'); });
  if (M.msgT > 0) { M.msgT -= dt; if (M.msgT <= 0) ui.querySelector('.msg2').style.display = 'none'; }
}
function marketCamera(p) {
  const M = MKT[p]; const cam = cams[p];
  const base = MKT_GROUP.position;
  const pos = new THREE.Vector3(M.x * 0.5, 5.4, M.z + 7.0).add(base);
  pos.z = Math.min(pos.z, base.z + MKT_ZF - 0.9);
  const look = new THREE.Vector3(M.x * 0.7 - 1, 1.4, M.z - 8).add(base);
  if (!M.camOk) { cam.position.copy(pos); M.camOk = true; } else cam.position.lerp(pos, 0.2);
  cam.up.set(0, 1, 0); cam.lookAt(look);
}
const _mktUpdateCamera = updateCamera;
updateCamera = function (p, dt) { const M = MKT[p]; if (M && G.locals[p] === M.t) { marketCamera(p); return; } _mktUpdateCamera(p, dt); };
const _mktTutTick = tutTick;
tutTick = function () { _mktTutTick(); marketFrame(); };
const _mktClearGame = clearGame;
clearGame = function () {
  for (let p = 0; p < 2; p++) { const M = MKT[p]; if (M && M.avatar && M.avatar.parent) M.avatar.parent.remove(M.avatar); MKT[p] = null; }
  for (const t of G.trains) { t.inMarket = false; t.shopGrace = 0; t.shopSnap = null; t.remoteShop = false; }
  document.querySelectorAll('.pane.mkt').forEach((e) => e.classList.remove('mkt'));
  _mktClearGame();
};
// online: only the shopping player's own train is held still (the shared world keeps running for others)
const _mktUpdateTrain = updateTrain;
updateTrain = function (t, dt) {
  if (t.inMarket) {
    t.v = 0;
    // belt & braces: while shopping nothing may reduce this train's HP / fuel / food / reactor
    const s = t.shopSnap; if (s) { if (t.hp < s.hp) t.hp = s.hp; if (t.fuel < s.fuel) t.fuel = s.fuel; if (t.food != null && s.food != null && t.food < s.food) t.food = s.food; if (t.reactor < s.reactor) t.reactor = s.reactor; }
    updateTrainPose(t); return;
  }
  _mktUpdateTrain(t, dt);
  if ((t.shopGrace || 0) > 0) t.shopGrace = Math.max(0, t.shopGrace - dt);
};
function marketPushZombies(t) {
  if (!t || !G.zombies) return;
  const L = trainLen(t);
  for (const z of G.zombies) {
    if (z.dead) continue;
    const rel = wrapDelta(z.s - t.s);
    if (rel < 30 && rel > -L - 30) { z.s = wrapS(rel >= -L / 2 ? t.s + 32 : t.s - L - 32); z.frozen = Math.max(z.frozen || 0, 3.0); }
  }
}
function marketSyncNow() { try { if (G.play === 'online' && G.state === 'play') { netT = 0; netTick(0.2); } } catch (e) {} }
// while shopping, keep the safety snapshot current if the player BOUGHT something (values went up)
function marketSnapRefresh() { for (const t of G.locals) { if (t.inMarket && t.shopSnap) { const s = t.shopSnap; s.hp = Math.max(s.hp, t.hp); s.fuel = Math.max(s.fuel, t.fuel); if (t.food != null) s.food = Math.max(s.food == null ? 0 : s.food, t.food); s.reactor = Math.max(s.reactor, t.reactor); } } }
const _mktMarketFrame = marketFrame;
marketFrame = function () { marketSnapRefresh(); _mktMarketFrame(); };
setTimeout(() => { Object.assign(window.__rail, {
  markets: () => (FEATURES.markets || []).map((m) => r2(m.s)),
  market: (p) => { const M = MKT[p || 0]; const t = G.locals[p || 0] || {}; return { inMarket: !!t.inMarket, frozen: marketFrozen(), x: M ? r2(M.x) : null, z: M ? r2(M.z) : null, bought: M ? M.bought.slice() : [], btn: (() => { const b = document.querySelector('.pane[data-p="' + (p || 0) + '"] .mktbtn'); return !!b && b.style.display === 'flex'; })() }; },
  marketEnter: (p) => enterMarket(p || 0), marketExit: (p) => exitMarket(p || 0), marketBuy: (p, k) => marketBuy(p || 0, k),
  marketStick: (p, x, y) => { const M = MKT[p || 0]; if (M) { M.jx = x; M.jy = y; } },
}); }, 0);

// while a pane shows the supermarket, hide the outside world (incl. depth-test-free label sprites) for that view only
const _mktRenderView = renderView;
renderView = function (cam, rect, flip) {
  const p = cams.indexOf(cam); const M = p >= 0 ? MKT[p] : null;
  if (!M || !MKT_GROUP) return _mktRenderView(cam, rect, flip);
  const hid = [];
  for (const ch of scene.children) if (ch !== MKT_GROUP && ch.visible && !ch.isLight) { ch.visible = false; hid.push(ch); }
  const bg = scene.background, fog = scene.fog; scene.background = new THREE.Color(0xb2dfdb); scene.fog = null;
  try { _mktRenderView(cam, rect, flip); } finally { for (const ch of hid) ch.visible = true; scene.background = bg; scene.fog = fog; }
};
