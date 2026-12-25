
// ---------------- HUD & CONTROLS ----------------
function setupHud() {
  const hud = $('hud'); hud.innerHTML = '';
  const n = G.play === '2p' ? 2 : 1;
  for (let p = 0; p < n; p++) {
    const d = document.createElement('div'); d.className = 'pane' + (p === 1 ? ' p2' : ''); d.dataset.p = p;
    const zom = G.mode === 3;
    d.innerHTML = '<div class="top"></div><div class="abil"></div><div class="team"></div><div class="msg"></div><div class="cnt"></div>' +
      '<div class="btns">' +
      '<button class="bt thr" data-b="thr">↑<br>เร่ง</button><button class="bt brk" data-b="brk">↓<br>เบรก</button><button class="bt bst" data-b="bst">⚡<br>บูสต์</button>' +
      '<button class="bt hrn" data-b="hrn">📯<br>แตร</button>' +
      '<button class="bt act" data-b="act">' + (zom ? '🙋 รับคน<br>⛽ น้ำมัน 🍖 อาหาร' : G.mode === 1 ? '🏁<br>เชียร์' : '🧳 รับส่ง<br>ผู้โดยสาร') + '</button>' +
      (zom ? '<button class="bt rea" data-b="rea">⚡ รีแอกเตอร์<br>ชาร์จ</button><button class="bt fir" data-b="fir">🔫<br>ยิงซอมบี้</button>' : '') +
      '<button class="bt cam" data-b="cam">🎥</button>' + (p === 0 ? '<button class="bt pau" data-b="pau">⏸</button>' : '') +
      '<button class="bt flp" data-b="flp">🔄 หมุนจอ P2</button></div>' + (p === 0 && n === 1 ? '<canvas id="mini" width="92" height="92"></canvas>' : '') +
      (n === 2 ? '<div class="pl" style="color:' + (p ? '#ff8a80' : '#82b1ff') + '">' + (p ? '🔴 P2' : '🔵 P1') + '</div>' : '');
    hud.appendChild(d);
  }
  layoutPanes();
  bindButtons();
}
function layoutPanes() {
  const panes = [...document.querySelectorAll('.pane')];
  const split = panes.length === 2, port = VH >= VW;
  document.body.classList.toggle('port', port); document.body.classList.toggle('land', !port);
  panes.forEach((d, i) => {
    if (!split) { d.style.cssText = 'left:0;top:0;width:100%;height:100%'; return; }
    if (port) d.style.cssText = i === 0 ? 'left:0;bottom:0;width:100%;height:50%' : 'left:0;top:0;width:100%;height:50%';
    else d.style.cssText = i === 0 ? 'left:0;top:0;width:50%;height:100%' : 'right:0;top:0;width:50%;height:100%';
  });
}
const activePtr = {};
function bindButtons() {
  document.querySelectorAll('.pane').forEach((pane) => {
    const p = +pane.dataset.p;
    pane.querySelectorAll('.bt').forEach((b) => {
      const k = b.dataset.b;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); audioInit();
        try { b.setPointerCapture(e.pointerId); } catch (x) {}
        activePtr[e.pointerId] = { b, k, p };
        b.classList.add('on');
        const t = G.locals[p];
        if (k === 'thr') INPUT[p].thr = true; else if (k === 'brk') INPUT[p].brk = true;
        else if (k === 'bst') actBoost(t); else if (k === 'hrn') actHorn(t); else if (k === 'act') actAction(t);
        else if (k === 'rea') actReactor(t); else if (k === 'fir') { actFire(t); b._hold = setInterval(() => actFire(G.locals[p]), 230); }
        else if (k === 'cam') { CAMMODE[p] = (CAMMODE[p] + 1) % 3; }
        else if (k === 'pau') togglePause();
        else if (k === 'flp') { G.flip = !G.flip; }
      });
      const up = (e) => {
        const a = activePtr[e.pointerId]; if (!a) return; delete activePtr[e.pointerId];
        a.b.classList.remove('on');
        if (a.k === 'thr') INPUT[p].thr = false; if (a.k === 'brk') INPUT[p].brk = false;
        if (a.b._hold) { clearInterval(a.b._hold); a.b._hold = null; }
      };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    });
  });
}
const CAMMODE = [0, 0];
addEventListener('keydown', (e) => {
  KEYS[e.code] = true; if (G.state !== 'play') return; audioInit();
  const t0 = G.locals[0], t1 = G.locals[1] || (G.play === '1p' ? G.locals[0] : null);
  if (e.repeat) return;
  if (e.code === 'Space') actBoost(t0); if (e.code === 'KeyH') actHorn(t0); if (e.code === 'KeyE') actAction(t0); if (e.code === 'KeyR') actReactor(t0); if (e.code === 'KeyF') actFire(t0);
  if (e.code === 'ShiftRight') actBoost(t1); if (e.code === 'Enter') actAction(t1);
  if (e.code === 'Escape') togglePause();
});
addEventListener('keyup', (e) => { KEYS[e.code] = false; });
function togglePause() { if (G.state !== 'play' || G.over) return; G.paused = !G.paused; if (G.paused) { $('pInfo').textContent = MODES[G.mode].em + ' ' + MODES[G.mode].th + ' · ' + WORLDS[S.world].th; show('pauseOv'); } else hide('pauseOv'); }
function updateTeam(t) { const el = document.querySelector('.pane[data-p="' + (t.pIdx || 0) + '"] .team'); if (el) el.textContent = t.surv.slice(-14).map((s) => SURV[s.ab].icon).join(''); }
function rankOf(t) { const order = G.trains.slice().sort((a, b) => (b.finished ? 1e9 - b.finishT : b.dist) - (a.finished ? 1e9 - a.finishT : a.dist)); return order.indexOf(t) + 1; }
function updateHud() {
  G.locals.forEach((t, p) => {
    const top = document.querySelector('.pane[data-p="' + p + '"] .top'); if (!top) return;
    const kmh = Math.round(Math.abs(t.v) * 3.6);
    let h = '<div class="ln"><span>' + (G.play === 'online' ? '🌐 ' : '') + t.name + ' ' + t.T.em + '</span><span>🚄 ' + kmh + ' กม./ชม.</span></div>';
    h += '<div class="ln"><span>🪙 ' + t.coins + '</span><span>⭐ ' + t.stars + '</span>' + (G.mode !== 1 && G.mode !== 3 ? '<span>🧳 ' + t.pax + '</span>' : '') + (G.mode === 3 ? '<span>🙋 ' + t.surv.length + '/50</span>' : '') + '</div>';
    if (G.mode === 1 || G.mode === 2) h += '<div class="ln"><span>🏁 อันดับ ' + rankOf(t) + '/' + G.trains.length + '</span><span>' + Math.min(100, Math.round(t.dist / (TRACK.len - 30) * 100)) + '%</span></div>';
    if (G.mode === 3) {
      h += '<div class="bar fuel"><span>⛽</span><i><u style="width:' + clamp(t.fuel / (t.fuelMax || 100) * 100, 0, 100) + '%"></u></i></div>';
      h += '<div class="bar rea"><span>⚡</span><i><u style="width:' + clamp(t.reactor / (t.reactorMax || 100) * 100, 0, 100) + '%"></u></i></div>';
      h += '<div class="bar hp"><span>❤️</span><i><u style="width:' + clamp(t.hp / t.maxHp * 100, 0, 100) + '%"></u></i></div>';
      h += '<div class="bar food' + ((t.food || 0) <= 0 ? ' empty' : '') + '"><span>🍖</span><i><u style="width:' + clamp((t.food == null ? 100 : t.food), 0, 100) + '%"></u></i></div>';
    } else if (G.mode === 0 || G.mode === 2) {
      let nd = 1e9; for (const st of FEATURES.stations) { const d = wrapDelta(st.s - t.s); if (d > -25 && d < nd) nd = d; }
      h += '<div class="ln"><span>🚉 สถานีถัดไป ' + (nd < 1e8 ? Math.max(0, Math.round(nd)) + ' ม.' : '') + '</span></div>';
    }
    if (top._h !== h) { top.innerHTML = h; top._h = h; }
    // action button hint
    const act = document.querySelector('.pane[data-p="' + p + '"] .bt.act');
    if (act && G.mode === 3) { const [sv, d] = nearestSurvivor(t); act.style.borderColor = (sv && d < 45) || t.nearDepot || t.nearFoodStop ? '#ffd54a' : ''; act.classList.toggle('pulse', !!(t.nearDepot || t.nearFoodStop)); }
  });
  drawMini();
}
function drawMini() {
  const c = $('mini'); if (!c) return; const x = c.getContext('2d'); const W = c.width;
  x.clearRect(0, 0, W, W); x.strokeStyle = '#ffffff88'; x.lineWidth = 3; x.beginPath();
  let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9; for (const p of TRACK.pts) { minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x); minz = Math.min(minz, p.z); maxz = Math.max(maxz, p.z); }
  const sc = (W - 18) / Math.max(maxx - minx, maxz - minz), cx = (minx + maxx) / 2, cz = (minz + maxz) / 2;
  const X = (p) => W / 2 + (p.x - cx) * sc, Z = (p) => W / 2 + (p.z - cz) * sc;
  TRACK.pts.forEach((p, i) => { if (i % 12) return; if (i === 0) x.moveTo(X(p), Z(p)); else x.lineTo(X(p), Z(p)); }); x.closePath(); x.stroke();
  const dot = (s, col, r) => { const f = trackAt(s, {}); x.fillStyle = col; x.beginPath(); x.arc(X(f), Z(f), r, 0, 7); x.fill(); };
  FEATURES.stations.forEach((s) => dot(s.s, '#69f0ae', 3)); FEATURES.depots.forEach((s) => dot(s.s, '#ffb300', 3)); (FEATURES.markets || []).forEach((s) => { dot(s.s, '#00e5c0', 4.2); });
  G.trains.forEach((t) => dot(t.s, '#' + new THREE.Color(t.color).getHexString(), 4.5));
}
// ---------------- CAMERA ----------------
const camState = [{ ok: false }, { ok: false }];
function updateCamera(p, dt) {
  const t = G.locals[p]; if (!t) return; const cam = cams[p]; const cs = camState[p];
  const mode = CAMMODE[p];
  const f = trackAt(t.s, {});
  const loco = t.cars[0].mesh.position;
  let want = new THREE.Vector3(), look = new THREE.Vector3();
  const back = new THREE.Vector3(-f.tx, 0, -f.tz), side = new THREE.Vector3(f.nx, 0, f.nz);
  if (mode === 0) { // chase from behind & above, offset to side so the long train curving is visible
    want.copy(loco).addScaledVector(back, 34).addScaledVector(side, 20); want.y += 22;
    const fb = trackAt(t.s - trainLen(t) * 0.45, {}); look.set(fb.x, fb.y + 4, fb.z);
  } else if (mode === 1) { // side view of whole train
    const fb = trackAt(t.s - trainLen(t) * 0.5, {}); want.set(fb.x, fb.y, fb.z).addScaledVector(side, 70); want.y += 30; look.set(fb.x, fb.y + 3, fb.z);
  } else { // driver view
    want.copy(loco).addScaledVector(back, -6); want.y += 6; look.copy(loco).addScaledVector(back, -80); look.y += 2;
  }
  if (!cs.ok) { cam.position.copy(want); cs.ok = true; } else cam.position.lerp(want, 1 - Math.exp(-dt * 4));
  cam.up.set(0, 1, 0); cam.lookAt(look);
}
function updateMenuCamera(time) {
  const cam = cams[0]; const s = time * 25;
  const f = trackAt(s, {});
  cam.position.set(f.x + f.nx * 40 - f.tx * 30, f.y + 26, f.z + f.nz * 40 - f.tz * 30); cam.up.set(0, 1, 0); cam.lookAt(f.x, f.y + 3, f.z);
}
// menu showcase train
let menuTrain = null;
function updateMenuTrain(time) {
  if (G.state !== 'menu') { if (menuTrain) menuTrain.group.visible = false; return; }
  if (!menuTrain || menuTrain.ti !== S.train[0] || menuTrain.nCars !== S.len || menuTrain.built !== TRACK.len) {
    if (menuTrain) { scene.remove(menuTrain.group); disposeGroup(menuTrain.group); }
    menuTrain = makeTrain({ id: 'M', name: 'menu', kind: 'menu', lane: 0, train: S.train[0], nCars: S.len, s: 0, color: 0xffd54a });
    menuTrain.built = TRACK.len;
  }
  menuTrain.group.visible = true; menuTrain.s = wrapS(time * 25 + 60); updateTrainPose(menuTrain);
}
