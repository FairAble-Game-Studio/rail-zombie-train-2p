
// ---------------- ONLINE (Supabase Realtime Broadcast) ----------------
const SB_HOST = 'gnekmucmrbhgroogcask.supabase.co', SB_KEY = 'sb_publishable_rz5UJIdh7vr_IALCYRppHQ_Bpcrj27j';
const NET = { ws: null, code: null, id: 'c' + Math.random().toString(36).slice(2, 10), isHost: false, joined: false, ref: 0, joinRef: null, hb: null, ros: [], want: false, retry: 0, slot: -1, cb: null, inbox: [], started: false, cfg: null, lastRx: 0, helloT: null, wd: null, seen: {}, hostId: '' };
const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function genCode() { let s = ''; for (let i = 0; i < 4; i++) s += CHARS[Math.floor(Math.random() * CHARS.length)]; return s; }
const topic = () => 'realtime:rail2p-' + NET.code;
function dot(s) { $('netDot').className = 'dot ' + (s === 'ok' ? 'ok' : s === 'bad' ? 'bad' : ''); }
function netConnect(cb) {
  NET.want = true; try { if (NET.ws) { NET.ws.onclose = null; NET.ws.close(); } } catch (e) {} clearInterval(NET.hb); NET.joined = false; dot('wait'); let ws;
  try { ws = new WebSocket('wss://' + SB_HOST + '/realtime/v1/websocket?apikey=' + SB_KEY + '&vsn=1.0.0'); } catch (e) { dot('bad'); return; } NET.ws = ws;
  if (cb) NET.cb = cb;
  ws.onopen = () => { NET.retry = 0; NET.lastRx = Date.now(); NET.hb = setInterval(() => { if (ws.readyState === 1) ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++NET.ref) })); }, 8000); netJoin(); };
  ws.onmessage = (ev) => {
    NET.lastRx = Date.now(); let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.event === 'phx_reply' && m.ref === NET.joinRef) { if (m.payload && m.payload.status === 'ok') { NET.joined = true; dot('ok'); const c = NET.cb; NET.cb = null; if (c) c(); else rejoined(); } else { dot('bad'); setTimeout(() => { if (NET.want && !NET.joined) netJoin(); }, 1500); } return; }
    if (m.event === 'broadcast' && m.payload && m.payload.payload) { const d = m.payload.payload; if (d.from !== NET.id) handleNet(d); }
  };
  ws.onclose = () => { if (NET.ws !== ws) return; clearInterval(NET.hb); NET.joined = false; if (!NET.want) return; dot('bad'); NET.retry++; setTimeout(() => { if (NET.want && NET.ws === ws) netConnect(null); }, Math.min(4000, 600 * NET.retry)); };
  ws.onerror = () => {};
  if (!NET.wd) NET.wd = setInterval(() => { if (!NET.want) return; const w = NET.ws; if (!w || w.readyState === 3) { netConnect(null); return; } if (w.readyState === 1 && Date.now() - NET.lastRx > 25000) { try { w.close(); } catch (e) {} } if (w.readyState === 1 && !NET.joined && Date.now() - (NET.joinAt || 0) > 8000) netJoin(); }, 3000);
}
function netJoin() { const ws = NET.ws; if (!ws || ws.readyState !== 1) return; NET.joinRef = String(++NET.ref); NET.joinAt = Date.now(); ws.send(JSON.stringify({ topic: topic(), event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: NET.id } } }, ref: NET.joinRef, join_ref: NET.joinRef })); }
function netSend(m) { const ws = NET.ws; if (!ws || ws.readyState !== 1 || !NET.joined) return false; m.from = NET.id; ws.send(JSON.stringify({ topic: topic(), event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload: m }, ref: String(++NET.ref) })); return true; }
function rejoined() { if (!NET.code) return; if (NET.isHost) sendLobby(); else netSend({ t: 'hello', train: S.train[0], rj: 1 }); hide('rjOv'); }
const wake = () => { if (!NET.want || !NET.code) return; const w = NET.ws; if (!w || w.readyState > 1) netConnect(null); else if (NET.joined) rejoined(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) saveRJ(); else wake(); });
window.addEventListener('online', wake); window.addEventListener('pageshow', (e) => { if (e.persisted) wake(); });
function netLeave() { saveRJ(false); NET.want = false; clearInterval(NET.hb); clearInterval(NET.helloT); try { if (NET.ws) { NET.ws.onclose = null; NET.ws.close(); } } catch (e) {} NET.ws = null; NET.joined = false; NET.code = null; NET.ros = []; NET.isHost = false; NET.started = false; NET.slot = -1; G.online = false; }
function saveRJ(keep) {
  try { if (keep === false || !NET.code) { if (keep === false) localStorage.removeItem('rail2p_rj'); return; } localStorage.setItem('rail2p_rj', JSON.stringify({ code: NET.code, id: NET.id, host: NET.isHost, at: Date.now(), started: NET.started, cfg: NET.cfg, slot: NET.slot })); } catch (e) {}
}
function loadRJ() { try { const o = JSON.parse(localStorage.getItem('rail2p_rj') || 'null'); if (o && Date.now() - o.at < 2 * 3600e3) return o; } catch (e) {} return null; }
function cfgNow() { return { mode: S.mode, world: S.world, track: S.track, len: S.len }; }
function sendLobby() { netSend({ t: 'lobby', ros: NET.ros, cfg: NET.started && NET.cfg ? NET.cfg : cfgNow(), st: NET.started }); }
function openLobby(msg) { G.online = true; $('lbCode').textContent = NET.code; $('lbMsg').textContent = msg || ''; renderLobby(); show('lobby'); }
function renderLobby() {
  $('lbRos').innerHTML = NET.ros.map((r) => '<div>' + ['🔵', '🔴', '🟢', '🟠'][r.slot % 4] + ' P' + (r.slot + 1) + ' · ' + TRAINS[r.train || 0].em + ' ' + TRAINS[r.train || 0].th + (r.id === NET.id ? ' (คุณ)' : '') + '</div>').join('') || '<div>กำลังเชื่อมต่อ...</div>';
  const c = NET.isHost ? cfgNow() : (NET.cfg || cfgNow());
  $('lbInfo').textContent = MODES[c.mode].em + ' ' + MODES[c.mode].th + ' · ' + WORLDS[c.world].em + ' ' + WORLDS[c.world].th + ' · ' + TRACKS[c.track].em + ' ' + TRACKS[c.track].th;
  $('lbGo').style.display = NET.isHost ? '' : 'none'; if (!NET.isHost && !$('lbMsg').textContent) $('lbMsg').textContent = 'รอหัวหน้าห้องกดเริ่ม...';
}
function makeRoom() { netLeave(); G.online = true; NET.isHost = true; NET.code = genCode(); NET.slot = 0; NET.started = false; NET.ros = [{ id: NET.id, slot: 0, train: S.train[0] }]; openLobby(''); netConnect(sendLobby); saveRJ(); }
function joinRoom(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); if (code.length !== 4) { $('joinErr').textContent = 'ใส่รหัสให้ครบ 4 ตัวนะ'; return; }
  const o = loadRJ(); netLeave(); G.online = true; NET.isHost = false; NET.code = code; NET.slot = -1; NET.ros = []; if (o && o.code === code) NET.id = o.id;
  hide('joinOv'); openLobby('กำลังเข้าห้อง...'); let n = 0; netConnect(() => netSend({ t: 'hello', train: S.train[0] }));
  clearInterval(NET.helloT); NET.helloT = setInterval(() => { if (NET.slot >= 0 || !NET.code) { clearInterval(NET.helloT); return; } n++; if (NET.joined) netSend({ t: 'hello', train: S.train[0] }); if (n === 6) $('lbMsg').textContent = 'ยังไม่เจอห้องนี้ ลองเช็กรหัสอีกครั้งนะ'; }, 1500);
  saveRJ();
}
function handleNet(m) {
  if (m.t === 'hello') {
    if (!NET.isHost) return;
    let r = NET.ros.find((x) => x.id === m.from);
    if (!r) { if (NET.ros.length >= 4) { netSend({ t: 'full', to: m.from }); return; } const used = NET.ros.map((x) => x.slot); let slot = 0; while (used.includes(slot)) slot++; r = { id: m.from, slot, train: m.train || 0 }; NET.ros.push(r); }
    r.train = m.train != null ? m.train : r.train;
    sendLobby(); if (NET.started && NET.cfg) netSend({ t: 'start', cfg: NET.cfg, ros: NET.ros }); renderLobby();
  } else if (m.t === 'lobby') {
    if (NET.isHost) return; NET.ros = m.ros || []; NET.cfg = m.cfg; const me = NET.ros.find((x) => x.id === NET.id); NET.slot = me ? me.slot : -1;
    if (NET.slot >= 0) { $('lbMsg').textContent = m.st ? '' : 'รอหัวหน้าห้องกดเริ่ม...'; saveRJ(); }
    renderLobby(); if (m.st && G.state !== 'play' && NET.cfg) beginOnline(NET.cfg);
  } else if (m.t === 'full') { if (m.to === NET.id) $('lbMsg').textContent = 'ห้องเต็มแล้ว (4 คน)'; }
  else if (m.t === 'start') { if (NET.isHost) return; NET.ros = m.ros || NET.ros; NET.cfg = m.cfg; beginOnline(m.cfg); }
  else if (m.t === 'st') { const t = G.trains.find((x) => x.id === m.from); if (t) { t.netS = m.s; t.netV = m.v; t.coins = m.c || 0; t.remoteShop = !!m.im; t.inMarket = !!m.im; } }
  else if (m.t === 'bye') { if (NET.isHost) { NET.ros = NET.ros.filter((x) => x.id !== m.from); sendLobby(); renderLobby(); } }
}
function beginOnline(cfg) {
  NET.started = true; NET.cfg = cfg; saveRJ();
  G.state = 'play'; startGame('online', { mode: cfg.mode, world: cfg.world, track: cfg.track, roster: NET.ros });
}
let netT = 0;
function netTick(dt) {
  if (G.play !== 'online' || G.state !== 'play') return; netT -= dt; if (netT > 0) return; netT = 0.1;
  const t = G.locals[0]; if (t) netSend({ t: 'st', s: r2(t.s), v: r2(t.v), c: t.coins, im: (t.inMarket || (t.shopGrace || 0) > 0) ? 1 : 0 });
}
function bootRejoin() {
  const url = new URLSearchParams(location.search).get('room');
  if (url) { setTimeout(() => joinRoom(url), 300); return; }
  const o = loadRJ(); if (!o) return;
  NET.id = o.id || NET.id; $('rjCode').textContent = o.code; show('rjOv');
  setTimeout(() => {
    if ($('rjOv').classList.contains('hidden')) return;
    G.online = true; NET.code = o.code; NET.isHost = !!o.host; NET.cfg = o.cfg; NET.started = !!o.started;
    if (NET.isHost) { NET.slot = 0; NET.ros = [{ id: NET.id, slot: 0, train: S.train[0] }]; netConnect(() => { sendLobby(); hide('rjOv'); openLobby('🔄 กลับเข้าห้องเดิมแล้ว'); if (NET.started && NET.cfg) { beginOnline(NET.cfg); } }); }
    else { NET.slot = -1; netConnect(() => netSend({ t: 'hello', train: S.train[0], rj: 1 })); openLobby('🔄 กำลังกลับเข้าห้อง...'); setTimeout(() => hide('rjOv'), 1500); }
  }, 1200);
}
// ---------------- TUTORIAL ----------------
const TUT = [
  ['กด <b>↑ เร่ง</b> ค้างไว้ ให้รถไฟวิ่ง!', (t) => t.v > 12],
  ['เก่งมาก! ทีนี้กด <b>↓ เบรก</b> ให้รถไฟช้าลง', (t) => t.v < 4],
  ['ลองกด <b>⚡ บูสต์</b> ให้พุ่งเร็วขึ้น', (t) => t.boost > 0],
  ['กด <b>📯 แตร</b> ปู๊น ปู๊น!', (t) => t.hornCd > 0],
  ['เยี่ยม! กด <b>🎥</b> เพื่อเปลี่ยนมุมกล้อง แล้วออกไปผจญภัยได้เลย!', (t) => CAMMODE[0] !== 0],
];
let tutStep = -1, tutEl = null;
function tutStart() { tutStep = 0; if (!tutEl) { tutEl = document.createElement('div'); tutEl.id = 'tutBox'; tutEl.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:30%;z-index:35;background:#2a1a55e6;border:3px solid #ffd54a;border-radius:14px;padding:8px 14px;font-weight:900;font-size:15px;max-width:90vw;text-align:center;pointer-events:none'; document.body.appendChild(tutEl); } tutEl.style.display = 'block'; tutShow(); }
function tutShow() { if (tutEl && tutStep >= 0) tutEl.innerHTML = '🎓 ' + (tutStep + 1) + '/' + TUT.length + ' · ' + TUT[tutStep][0]; }
function tutEnd() { tutStep = -1; if (tutEl) tutEl.style.display = 'none'; G.tut = false; }
function tutTick() { if (tutStep < 0 || !G.locals[0]) return; if (TUT[tutStep][1](G.locals[0])) { tutStep++; SFX.coin(); if (tutStep >= TUT.length) { tutEl.innerHTML = '🎉 เก่งมาก! พร้อมเป็นคนขับรถไฟแล้ว!'; setTimeout(tutEnd, 2500); tutStep = -2; } else tutShow(); } }
// ---------------- MENU ----------------
let tab = 'tr', who = 0;
function renderMenu() {
  $('modes').innerHTML = MODES.map((m, i) => '<button data-m="' + i + '" class="' + (S.mode === i ? 'on' : '') + '"><b>' + m.em + '</b>' + m.th + '</button>').join('');
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
  const g = $('grid');
  if (tab === 'tr') {
    g.innerHTML = '<div class="gh">🚆 เลือกรถไฟ · ' + (who ? '🔴 P2' : '🔵 P1') + ' <button id="whoBtn" style="background:#2b4a75;border-radius:8px;padding:2px 8px;font-weight:800;font-size:11px">สลับ P1/P2</button></div><div class="gr">' +
      TRAINS.map((t, i) => '<div class="card' + (S.train[who] === i ? ' on' : '') + '" data-tr="' + i + '"><span class="em">' + t.em + '</span>' + t.th + '<small>' + t.en + '</small></div>').join('') + '</div>' +
      '<div class="lrow">📏 ความยาวขบวน: ' + LENGTHS.map((l) => '<button data-len="' + l.cars + '" class="' + (S.len === l.cars ? 'on' : '') + '">' + l.th + '</button>').join('') + '<span>+ ตู้รีแอกเตอร์ ⚡</span></div>';
  } else if (tab === 'wd') {
    g.innerHTML = '<div class="gh">🌍 เลือกโลกก่อนขึ้นรถไฟ</div><div class="gr">' + WORLDS.map((w, i) => '<div class="card' + (S.world === i ? ' on' : '') + '" data-wd="' + i + '"><span class="em">' + w.em + '</span>' + w.th + '<small>' + w.en + '</small></div>').join('') + '</div>';
  } else if (tab === 'tk') {
    g.innerHTML = '<div class="gh">🛤️ เลือกรูปแบบราง</div><div class="gr">' + TRACKS.map((w, i) => '<div class="card' + (S.track === i ? ' on' : '') + '" data-tk="' + i + '"><span class="em">' + w.em + '</span>' + w.th + '<small>' + w.en + '</small></div>').join('') + '</div>';
  } else {
    g.innerHTML = '<div class="gh">🙋 ผู้รอดชีวิต 50 ความสามารถ (โหมดซอมบี้)</div><div class="abil">' + SURV.map((a, i) => '<div><b>' + (i + 1) + '. ' + a.icon + ' ' + a.th + '</b><br>' + a.en + ' · ' + a.desc + '</div>').join('') + '</div>';
  }
  $('selInfo').textContent = MODES[S.mode].em + ' ' + MODES[S.mode].th + ' · ' + WORLDS[S.world].em + ' ' + WORLDS[S.world].th + ' · ' + TRACKS[S.track].em + ' ' + TRACKS[S.track].th + ' · ' + TRAINS[S.train[0]].em + ' ' + S.len + ' ตู้';
  saveSel();
}
let menuDirty = true;
$('modes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.mode = +b.dataset.m; renderMenu(); menuDirty = true; });
$('tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; renderMenu(); $('mScroll').scrollTop = 0; });
$('grid').addEventListener('click', (e) => {
  const c = e.target.closest('[data-tr],[data-wd],[data-tk],[data-len],#whoBtn'); if (!c) return;
  if (c.id === 'whoBtn') who = 1 - who;
  else if (c.dataset.tr != null) { S.train[who] = +c.dataset.tr; }
  else if (c.dataset.wd != null) { S.world = +c.dataset.wd; menuDirty = true; }
  else if (c.dataset.tk != null) { S.track = +c.dataset.tk; menuDirty = true; }
  else if (c.dataset.len != null) S.len = +c.dataset.len;
  renderMenu();
});
$('b1p').onclick = () => { G.state = 'play'; startGame('1p'); };
$('b2p').onclick = () => { G.state = 'play'; startGame('2p'); };
$('bTut').onclick = () => show('tutOv');
$('tutClose').onclick = () => { hide('tutOv'); G.state = 'play'; startGame('1p', { tut: true }); };
$('bMake').onclick = () => makeRoom();
$('bJoin').onclick = () => { $('joinErr').textContent = ''; $('codeIn').value = ''; show('joinOv'); setTimeout(() => $('codeIn').focus(), 50); };
$('joinX').onclick = () => hide('joinOv');
$('joinGo').onclick = () => joinRoom($('codeIn').value);
$('codeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRoom($('codeIn').value); });
$('lbGo').onclick = () => { if (!NET.isHost) return; NET.cfg = cfgNow(); NET.started = true; netSend({ t: 'start', cfg: NET.cfg, ros: NET.ros }); beginOnline(NET.cfg); };
$('lbLeave').onclick = () => { netSend({ t: 'bye' }); netLeave(); hide('lobby'); };
$('lbCopy').onclick = () => { try { navigator.clipboard.writeText(NET.code); $('lbMsg').textContent = 'คัดลอกรหัสแล้ว!'; } catch (e) {} };
$('lbLink').onclick = () => { const u = location.origin + location.pathname + '?room=' + NET.code; try { navigator.clipboard.writeText(u); $('lbMsg').textContent = 'คัดลอกลิงก์แล้ว!'; } catch (e) {} };
$('pGo').onclick = () => togglePause();
$('pFlip').onclick = () => { G.flip = !G.flip; };
$('pMenu').onclick = () => { hide('pauseOv'); goMenu(); };
$('endAgain').onclick = () => { hide('endOv'); const pl = G.play; G.state = 'play'; if (pl === 'online') beginOnline(NET.cfg || cfgNow()); else startGame(pl); };
$('endMenu').onclick = () => goMenu();
$('rjCancel').onclick = () => { hide('rjOv'); netLeave(); };
