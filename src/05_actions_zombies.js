
// ---------------- ACTIONS ----------------
function paneMsg(t, txt, dur) { const p = t.pIdx || 0; const el = document.querySelector('.pane[data-p="' + p + '"] .msg'); if (!el) return; el.textContent = txt; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), (dur || 1.5) * 1000); }
function abilityPop(t, txt) { const p = t.pIdx || 0; const el = document.querySelector('.pane[data-p="' + p + '"] .abil'); if (!el) return; el.textContent = txt; el.style.display = 'block'; clearTimeout(el._t); el._t = setTimeout(() => { el.style.display = 'none'; }, 3200); }
function actBoost(t) { if (!t || t.boostCd > 0 || !G.started) return; if (G.mode === 3 && t.reactor < 8) { paneMsg(t, '⚡ รีแอกเตอร์หมด! กด ⚡ รีแอกเตอร์ เพื่อชาร์จ', 1.5); return; } t.boost = 2.5 + buff(t, 'turbo') * 4; t.boostCd = 4; if (G.mode === 3) t.reactor = Math.max(0, t.reactor - 8); t.v += 8; SFX.boost(); }
function actHorn(t) {
  if (!t || t.hornCd > 0) return; t.hornCd = 1.2; SFX.horn();
  if (G.mode !== 3) { paneMsg(t, '📯 ปู๊นนน!', 0.8); return; }
  const R = 70 * (1 + buff(t, 'horn')); let n = 0;
  for (const z of G.zombies) { if (z.dead) continue; const d = wrapDelta(z.s - t.s); if (Math.abs(d) < R || Math.abs(d + trainLen(t)) < R) { z.s += (d >= 0 ? 1 : -1) * 18; z.frozen = Math.max(z.frozen, 1.2); z.hp -= 0.5; n++; if (z.hp <= 0) killZombie(z, t); } }
  paneMsg(t, '📯 คลื่นแตรผลักซอมบี้ ' + n + ' ตัว!', 1.2);
}
function actReactor(t) { if (!t) return; t.reactor = Math.min(t.reactorMax || 100, t.reactor + 35); SFX.coin(); paneMsg(t, '⚡ ชาร์จรีแอกเตอร์แล้ว! ' + Math.round(t.reactor) + '%', 1.2); }
function nearestSurvivor(t) { let best = null, bd = 1e9; for (const sv of FEATURES.survivors) { if (sv.taken[t.id]) continue; const d = Math.abs(wrapDelta(t.s - 20 - sv.s)); const d2 = Math.abs(wrapDelta(t.s - sv.s)); const dd = Math.min(d, d2); if (dd < bd) { bd = dd; best = sv; } } return [best, bd]; }
function actAction(t) {
  if (!t || !G.started) return;
  if (G.mode === 3) {
    const [sv, d] = nearestSurvivor(t);
    const rescued = !!(sv && d < 45);
    if (rescued) rescue(t, sv);
    if (t.nearDepot) { if (Math.abs(t.v) > 12) { t.food = 100; if (!rescued) paneMsg(t, '🍖 เติมเสบียงอาหารเต็มแล้ว! · ⛽ ชะลอรถอีกนิดเพื่อเติมน้ำมัน!', 1.6); } else { t.fuel = t.fuelMax || 100; t.food = 100; t.reactor = Math.min(t.reactorMax || 100, t.reactor + 30); SFX.coin(); paneMsg(t, (rescued ? '🙋 ช่วยผู้รอดชีวิตแล้ว! + ' : '') + '⛽ เติมน้ำมันเต็มถัง! 🍖 เติมเสบียงอาหารเต็มแล้ว!', 1.6); } return; }
    if (t.nearFoodStop) { t.food = 100; SFX.coin(); paneMsg(t, (rescued ? '🙋 ช่วยผู้รอดชีวิตแล้ว! + ' : '') + '🍖 เติมเสบียงอาหารเต็มแล้ว!', 1.6); return; }
    if (rescued) return;
    if (sv) paneMsg(t, '🙋 ผู้รอดชีวิตอยู่ข้างหน้าอีก ' + Math.round(d) + ' ม. ชะลอรถแล้วกดรับ', 1.8); else paneMsg(t, '⛽ ไปที่สถานีเติมน้ำมันเพื่อเติมน้ำมัน', 1.5);
    return;
  }
  if (t.nearStation >= 0) { if (Math.abs(t.v) > 2.5) paneMsg(t, '🚉 หยุดรถที่สถานีก่อนนะ!', 1.4); else paneMsg(t, '🧳 กำลังรับส่งผู้โดยสาร...', 1.2); }
  else paneMsg(t, '🚉 ไปสถานีถัดไปแล้วหยุดรับผู้โดยสาร', 1.5);
}
function rescue(t, sv) {
  sv.taken[t.id] = true; if (sv.mesh && Object.keys(sv.taken).length >= G.locals.length + G.trains.filter((x) => x.remote).length) sv.mesh.visible = false;
  const A = SURV[sv.ab]; applyAbility(t, sv.ab);
  t.coins += 15; t.score += 100; SFX.rescue();
  if (t.kind === 'local') { abilityPop(t, '✨ ได้ทีมใหม่: ' + A.icon + ' ' + A.th + ' (' + A.en + ') · ' + A.desc); paneMsg(t, '🙋 ช่วยผู้รอดชีวิตแล้ว! ทีมมี ' + t.surv.length + ' คน', 1.6); updateTeam(t); }
  if (G.play === 'online') netSend({ t: 'rs', s: Math.round(sv.s) });
}
function actFire(t) {
  if (!t || t.fireCd > 0 || G.mode !== 3) return; t.fireCd = 0.22;
  let best = null, bd = 1e9;
  for (const z of G.zombies) { if (z.dead) continue; const d = Math.abs(wrapDelta(z.s - t.s + trainLen(t) / 2)); if (d < bd && d < 220) { bd = d; best = z; } }
  SFX.shoot(); t.shotsFired = (t.shotsFired || 0) + 1;
  if (best) { t.shotsHit = (t.shotsHit || 0) + 1; shootAt(t, best, 1.5, 0xffeb3b); }
}
function shootAt(t, z, dmg, color) {
  const a = new THREE.Vector3(); const c = t.cars[Math.min(1, t.cars.length - 1)].mesh; a.copy(c.position); a.y += 5;
  const b = z.mesh.position.clone(); b.y += 1.5;
  const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: color || 0xffeb3b })); scene.add(line);
  G.shots.push({ mesh: line, life: 0.12 });
  z.hp -= dmg; burst(z.mesh.position, color || 0xffeb3b);
  if (z.hp <= 0) killZombie(z, t);
}
// ---------------- ZOMBIE UPDATE ----------------
let spawnT = 0;
function updateZombies(dt) {
  if (G.mode !== 3 || !G.started) { for (const z of G.zombies) placeZombie(z, dt); return; }
  spawnT -= dt;
  const targets = G.trains.filter((t) => !t.remote);
  if (spawnT <= 0 && G.zombies.length < 90) {
    spawnT = Math.max(0.35, 1.4 - G.time * 0.01);
    const t = targets[Math.floor(Math.random() * targets.length)] || G.trains[0];
    const ahead = Math.random() < 0.45;
    const s = ahead ? t.s + 120 + Math.random() * 200 : t.s - trainLen(t) - 30 - Math.random() * 80;
    spawnZombie(s, laneOffset(t.lane) + (Math.random() - 0.5) * (G.lanes * LANE_W + 26), Math.random() < 0.08 ? 'big' : 'n');
    // ambush near depots
    if (Math.random() < 0.3 && FEATURES.depots.length) { const d = FEATURES.depots[Math.floor(Math.random() * FEATURES.depots.length)]; spawnZombie(d.s + (Math.random() - 0.5) * 30, laneOffset(t.lane) + 8 + Math.random() * 10); }
  }
  for (let i = G.zombies.length - 1; i >= 0; i--) {
    const z = G.zombies[i];
    if (z.dead) { z.dead += dt; z.mesh.scale.multiplyScalar(1 - dt * 0.8); if (z.dead > 1.2) { removeZombie(z); G.zombies.splice(i, 1); } continue; }
    // choose nearest train (by distance along track to its body)
    let best = null, bd = 1e9, brel = 0;
    for (const t of G.trains) { if (typeof trainSafe === 'function' && trainSafe(t)) continue; const rel = wrapDelta(z.s - t.s); const body = rel > 0 ? rel : Math.max(0, -rel - trainLen(t)); if (body < bd) { bd = body; best = t; brel = rel; } }
    z.target = best;
    let slowF = 1;
    if (best) { slowF = 1 - clamp(buff(best, 'ice') + buff(best, 'light') * 0.5, 0, 0.6); }
    if (z.frozen > 0) { z.frozen -= dt; slowF = 0; }
    if (best && bd < 260) {
      const dir = brel > 2 ? -1 : (brel < -trainLen(best) - 2 ? 1 : 0);
      const chase = z.spd * (best.v < 6 ? 1.25 : 1);
      z.s += dir * chase * slowF * dt;
      const wantLat = laneOffset(best.lane) + Math.sin(z.phase) * 3;
      z.lat += clamp(wantLat - z.lat, -6 * dt, 6 * dt);
      // contact damage when alongside and train is slow
      const alongside = brel <= 3 && brel >= -trainLen(best) - 3 && Math.abs(z.lat - laneOffset(best.lane)) < 5;
      if (alongside && best.v < 14 && !best.remote && !(typeof trainSafe === 'function' && trainSafe(best))) {
        const shield = clamp(buff(best, 'shield') + buff(best, 'wall'), 0, 0.7);
        const dmg = dt * (best.v < 3 ? 2.2 : 1.0) * (1 - shield) * (G.time < 12 ? 0.3 : 1);
        best.hp -= dmg; best.dmgT = 0.3;
        if (best.kind === 'local' && Math.random() < dt * 0.8) { SFX.hurt(); paneMsg(best, '🧟 ซอมบี้กำลังปีนขึ้นรถไฟ! รีบเร่งหนี!', 1.2); }
        if (buff(best, 'saw') || buff(best, 'hero') || buff(best, 'magnet')) { z.hp -= dt * (buff(best, 'saw') * 2 + buff(best, 'hero') * 2); if (buff(best, 'magnet')) z.lat += 10 * dt; if (z.hp <= 0) killZombie(z, best); }
      }
      // train rams zombies at speed
      if (alongside && best.v >= 14) { z.hp -= dt * 6; if (z.hp <= 0) killZombie(z, best); }
    } else { z.s += Math.sin(G.time + z.phase) * dt * 2; }
    placeZombie(z, dt);
  }
  for (const t of G.trains) {
    if (t.remote) continue;
    if (typeof trainSafe === 'function' && trainSafe(t)) { if (t.inMarket && t.shopSnap && t.hp < t.shopSnap.hp) t.hp = t.shopSnap.hp; continue; }
    if (t.hp <= 0 && !t.dead) { t.dead = true; t.hp = 0; if (t.kind === 'local') endGame('🧟 รถไฟถูกซอมบี้ยึด! ลองใหม่อีกครั้งนะ', t); }
    survivorAbilities(t, dt);
  }
}
function placeZombie(z, dt) {
  const f = trackAt(z.s, {});
  z.phase += dt * 9;
  z.mesh.position.set(f.x + f.nx * z.lat, f.y + Math.abs(Math.sin(z.phase)) * 0.35, f.z + f.nz * z.lat);
  if (!z.dead && z.target) { const p = z.target.cars[0].mesh.position; z.mesh.rotation.y = Math.atan2(p.x - z.mesh.position.x, p.z - z.mesh.position.z); }
}
function survivorAbilities(t, dt) {
  if (G.mode !== 3 || !G.started) return;
  const sci = 1 + buff(t, 'science') + buff(t, 'leader');
  const guns = buff(t, 'turret') + buff(t, 'robot') + buff(t, 'archer') * 0.7 + (t.T.id === 'buster' ? 0.6 : 0);
  t.turretCd -= dt;
  const range = 150 * (1 + buff(t, 'lookout') + buff(t, 'radar'));
  const near = G.zombies.filter((z) => !z.dead && Math.abs(wrapDelta(z.s - t.s + trainLen(t) / 2)) < range).sort((a, b) => Math.abs(wrapDelta(a.s - t.s)) - Math.abs(wrapDelta(b.s - t.s)));
  if (guns > 0 && t.turretCd <= 0 && near.length) { t.turretCd = 0.7 / (guns * sci); shootAt(t, near[0], 1.2, 0xff5252); }
  const sn = buff(t, 'sniper'); if (sn) { t.snT = (t.snT || 0) - dt; if (t.snT <= 0) { const far = G.zombies.filter((z) => !z.dead && Math.abs(wrapDelta(z.s - t.s)) < 380); if (far.length) { t.snT = 1.6 / sci; shootAt(t, far[0], 3, 0x00e5ff); } } }
  const laser = buff(t, 'laser'); if (laser) { t.laT = (t.laT || 0) - dt; if (t.laT <= 0 && near.length) { t.laT = 0.9 / sci; shootAt(t, near[near.length - 1], 1.5, 0x76ff03); } }
  const rk = buff(t, 'rocket') + buff(t, 'lava'); if (rk) { t.rkT = (t.rkT || 0) - dt; if (t.rkT <= 0 && near.length) { t.rkT = 3 / sci; for (const z of near.slice(0, 5)) { z.hp -= 3; burst(z.mesh.position, 0xff6d00); if (z.hp <= 0) killZombie(z, t); } } }
  const li = buff(t, 'lightning') + buff(t, 'wizard'); if (li) { t.liT = (t.liT || 0) - dt; if (t.liT <= 0 && near.length) { t.liT = 2.2 / sci; for (const z of near.slice(0, 4)) shootAt(t, z, 1.5, 0xea80fc); } }
  const fl = buff(t, 'flame') + buff(t, 'dog') * 0.5 + buff(t, 'eagle') * 0.5; if (fl) { for (const z of near) { if (Math.abs(wrapDelta(z.s - t.s + trainLen(t) / 2)) < 30) { z.hp -= dt * 1.2 * fl * sci; if (Math.random() < dt * 3) burst(z.mesh.position, 0xff9100); if (z.hp <= 0) killZombie(z, t); } } }
  const ff = buff(t, 'firefight'); if (ff) { for (const z of near) { if (Math.abs(wrapDelta(z.s - t.s + trainLen(t) / 2)) < 25) { z.s += (wrapDelta(z.s - t.s) > 0 ? 1 : -1) * 12 * dt; } } }
  if (buff(t, 'mine')) { t.mineT -= dt; if (t.mineT <= 0) { t.mineT = 4; const behind = G.zombies.filter((z) => !z.dead && wrapDelta(z.s - t.s) < -trainLen(t) && wrapDelta(z.s - t.s) > -trainLen(t) - 40); for (const z of behind) { z.hp -= 4; burst(z.mesh.position, 0xff3d00); if (z.hp <= 0) killZombie(z, t); } } }
  if (buff(t, 'cryo')) { t.cryoT -= dt; if (t.cryoT <= 0) { t.cryoT = 7; for (const z of near) z.frozen = Math.max(z.frozen, 2.5); if (t.kind === 'local' && near.length) paneMsg(t, '🧊 แช่แข็งซอมบี้!', 1); } }
}
// ---------------- COUNTDOWN ----------------
function updateCountdown(dt) {
  if (G.mode !== 3 || G.started) return;
  G.countT += dt;
  const panes = document.querySelectorAll('.pane .cnt');
  if (G.countT < 3) { const n = 3 - Math.floor(G.countT); if (n !== G.countShown) { G.countShown = n; SFX.beep(false); } panes.forEach((e) => { e.style.display = 'block'; e.textContent = n; e.style.color = '#ffd54a'; }); }
  else if (G.countT < 5) { if (G.countShown !== 0) { G.countShown = 0; SFX.beep(true); SFX.growl(); } panes.forEach((e) => { e.style.display = 'block'; e.textContent = '🧟 ซอมบี้บุกโลก!!'; e.style.fontSize = ''; e.style.color = '#ff1744'; }); G.started = true; G.apoT = 0; }
}
