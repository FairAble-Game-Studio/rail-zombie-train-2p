
// ---------------- MAIN LOOP ----------------
let flipRT = null, quadScene = null, quadCam = null, quadMat = null;
function ensureFlip() {
  if (flipRT) return;
  flipRT = new THREE.WebGLRenderTarget(2, 2);
  quadScene = new THREE.Scene(); quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quadMat = new THREE.MeshBasicMaterial({ map: flipRT.texture, depthTest: false, depthWrite: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat); q.rotation.z = Math.PI; quadScene.add(q);
}
function resize() {
  VW = innerWidth; VH = innerHeight; renderer.setSize(VW, VH, false);
  layoutPanes();
  document.body.classList.toggle('land', VH < VW); document.body.classList.toggle('port', VH >= VW);
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
// anti-zoom
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || !e.target.closest('#mScroll,.box')) e.preventDefault(); }, { passive: false });
function paneRect(i, n) {
  const port = VH >= VW;
  if (n === 1) return [0, 0, VW, VH];
  if (port) return i === 0 ? [0, 0, VW, VH / 2] : [0, VH / 2, VW, VH / 2]; // i=0 bottom half? GL y from bottom
  return i === 0 ? [0, 0, VW / 2, VH] : [VW / 2, 0, VW / 2, VH];
}
function renderView(cam, rect, flip) {
  const [x, y, w, h] = rect; cam.aspect = w / h; cam.updateProjectionMatrix();
  if (flip) {
    ensureFlip(); const pr = renderer.getPixelRatio(); flipRT.setSize(Math.floor(w * pr), Math.floor(h * pr));
    renderer.setScissorTest(false); renderer.setRenderTarget(flipRT); renderer.render(scene, cam); renderer.setRenderTarget(null);
    renderer.setScissorTest(true); renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.render(quadScene, quadCam);
  } else {
    renderer.setScissorTest(true); renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.render(scene, cam);
  }
}
let last = performance.now(), menuTime = 0, hudT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.state === 'menu') {
    menuTime += dt;
    if (menuDirty) { menuDirty = false; buildWorld(S.world, S.track, 1, S.mode); if (menuTrain) menuTrain.built = -1; }
    updateMenuTrain(menuTime); updateMenuCamera(menuTime);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, VW, VH); renderer.render(scene, cams[0]);
    return;
  }
  if (!G.paused && typeof marketFrozen === 'function' && marketFrozen()) {
    // ⏸️ complete time freeze while shopping in a supermarket (solo/local): no clock, trains, zombies, drains or timers advance
    marketFrame();
    hudT -= dt; if (hudT <= 0) { hudT = 0.1; updateHud(); }
  } else if (!G.paused) {
    G.time += dt;
    updateCountdown(dt);
    if (G.mode === 3 && G.started && G.countShown === 0 && G.time > 0) { G.bannerT = (G.bannerT || 0) + dt; if (G.bannerT > 2.2) document.querySelectorAll('.pane .cnt').forEach((e) => { e.style.display = 'none'; }); }
    for (const t of G.trains) updateTrain(t, dt);
    updateZombies(dt);
    for (let i = G.shots.length - 1; i >= 0; i--) { const s = G.shots[i]; s.life -= dt; if (s.life <= 0) { scene.remove(s.mesh); G.shots.splice(i, 1); } }
    for (let i = G.fx.length - 1; i >= 0; i--) { const f = G.fx[i]; f.life -= dt; const a = f.pts.geometry.attributes.position; for (let k = 0; k < f.vel.length; k++) { a.array[k * 3] += f.vel[k][0] * dt; a.array[k * 3 + 1] += f.vel[k][1] * dt; a.array[k * 3 + 2] += f.vel[k][2] * dt; f.vel[k][1] -= 18 * dt; } a.needsUpdate = true; if (f.life <= 0) { scene.remove(f.pts); G.fx.splice(i, 1); } }
    for (const sv of FEATURES.survivors) if (sv.mesh && sv.mesh.visible && sv.mesh.userData.arm) sv.mesh.userData.arm.rotation.z = -2.6 + Math.sin(G.time * 6) * 0.4;
    tutTick(); netTick(dt);
    hudT -= dt; if (hudT <= 0) { hudT = 0.1; updateHud(); }
  }
  const n = G.locals.length;
  for (let p = 0; p < n; p++) { updateCamera(p, dt); renderView(cams[p], paneRect(p, n), p === 1 && G.flip); }
  renderer.setScissorTest(false);
}
// ---------------- DEBUG / TEST API ----------------
window.__rail = {
  G, S, MODES, WORLDS, TRACKS, TRAINS, SURV, FEATURES, TRACK, NET,
  start: (play, o) => { G.state = 'play'; startGame(play || '1p', o || {}); },
  menu: () => goMenu(),
  input: (p, k, v) => { INPUT[p][k] = v; },
  act: (p, a) => { const t = G.locals[p || 0]; ({ boost: actBoost, horn: actHorn, reactor: actReactor, action: actAction, fire: actFire })[a](t); },
  flip: () => { G.flip = !G.flip; return G.flip; },
  cars: (p) => { const t = G.locals[p || 0]; return t ? t.cars.length : 0; },
  carriages: (p) => { const t = G.locals[p || 0]; return t ? t.nCars : 0; },
  st: () => { const t = G.locals[0] || {}; return { state: G.state, mode: G.mode, play: G.play, started: G.started, time: r2(G.time), s: r2(t.s || 0), v: r2(t.v || 0), dist: r2(t.dist || 0), fuel: r2(t.fuel || 0), reactor: r2(t.reactor || 0), hp: r2(t.hp || 0), coins: t.coins, stars: t.stars, pax: t.pax, stops: t.stops, surv: t.surv ? t.surv.length : 0, buffs: t.buffs, cars: t.cars ? t.cars.length : 0, nCars: t.nCars, zombies: G.zombies.filter((z) => !z.dead).length, trains: G.trains.length, ai: G.trains.filter((x) => x.ai).map((x) => r2(x.dist)), remote: G.trains.filter((x) => x.remote).length, rank: t.rank, flip: G.flip, over: G.over, trackLen: r2(TRACK.len), stations: FEATURES.stations.length, depots: FEATURES.depots.length, survSpots: FEATURES.survivors.length, kills: t.score, shotsFired: t.shotsFired || 0, shotsHit: t.shotsHit || 0 }; },
  tp: (p, s, v) => { const t = G.locals[p || 0]; t.s = wrapS(s); if (v != null) t.v = v; camState[p || 0].ok = false; updateTrainPose(t); },
  nextStation: (p) => { const t = G.locals[p || 0]; let best = null, bd = 1e9; for (const st of FEATURES.stations) { let d = wrapDelta(st.s - t.s); if (d < 0) d += TRACK.len; if (d < bd) { bd = d; best = st; } } return best ? best.s : 0; },
  nextDepot: (p) => { const t = G.locals[p || 0]; let best = null, bd = 1e9; for (const st of FEATURES.depots) { let d = wrapDelta(st.s - t.s); if (d < 0) d += TRACK.len; if (d < bd) { bd = d; best = st; } } return best ? best.s : 0; },
  nextSurv: (p) => { const t = G.locals[p || 0]; let best = null, bd = 1e9; for (const st of FEATURES.survivors) { if (st.taken[t.id]) continue; let d = wrapDelta(st.s - t.s); if (d < -5) d += TRACK.len; if (d < bd) { bd = d; best = st; } } return best ? best.s : 0; },
  setFuel: (v) => { G.locals[0].fuel = v; }, setReactor: (v) => { G.locals[0].reactor = v; },
  spawnNear: (n) => { const t = G.locals[0]; for (let i = 0; i < n; i++) spawnZombie(t.s + 30 + i * 6, laneOffset(t.lane) + (i % 2 ? 3 : -3)); },
};
// boot
renderMenu(); resize(); buildWorld(S.world, S.track, 1, S.mode); menuDirty = false;
requestAnimationFrame(frame);
bootRejoin();
if (location.protocol !== 'file:') { $('mf').href = 'manifest.json'; if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {}); } else $('mf').remove();
</script>
</body>
</html>
