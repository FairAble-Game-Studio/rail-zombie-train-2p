
// ======================= RAIL EXPLORER & ZOMBIE TRAIN 3D (2P) =======================
'use strict';
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const show = (id) => $(id).classList.remove('hidden'), hide = (id) => $(id).classList.add('hidden');

// ---------------- DATA ----------------
const MODES = [
  { id: 'pax', em: '🧳', th: 'ผู้โดยสาร', en: 'Passenger' },
  { id: 'race', em: '🏁', th: 'แข่งรถไฟ', en: 'Race' },
  { id: 'all', em: '🌍', th: 'ออลอินวัน', en: 'All-in-One' },
  { id: 'zom', em: '🧟', th: 'ซอมบี้บุก', en: 'Apocalypse' },
];
const WORLDS = [
  { id: 'snow', em: '❄️', th: 'โลกหิมะ', en: 'Snow Alps', sky: 0xbcd9f5, fog: 0xd6e8f7, ground: 0xf1f6fb, hill: 0xe3edf6, water: 0x6fb6e0, tree: 0x2f6b45, trunk: 0x5a3b22, rock: 0x9fb0c0, sun: 0xffffff, amb: 0.85, night: false, prop: 'pine' },
  { id: 'desert', em: '🏜️', th: 'ทะเลทรายแดง', en: 'Red Desert Canyon', sky: 0xf6b26b, fog: 0xf3c08a, ground: 0xd9824b, hill: 0xc25a34, water: 0x3fa7b8, tree: 0x4f8a3a, trunk: 0x6b4a2a, rock: 0xb5502e, sun: 0xfff1d6, amb: 0.9, night: false, prop: 'cactus' },
  { id: 'jungle', em: '🌿', th: 'ป่าฝนเขตร้อน', en: 'Rainforest Jungle', sky: 0x8fd3f4, fog: 0xb5e3c8, ground: 0x3f8f3a, hill: 0x2f7a33, water: 0x2f9fb0, tree: 0x1f6b2a, trunk: 0x6d4c2f, rock: 0x6d7a5a, sun: 0xffffff, amb: 0.85, night: false, prop: 'palm' },
  { id: 'neon', em: '🌃', th: 'เมืองกลางคืนนีออน', en: 'Night Neon City', sky: 0x0a0f2a, fog: 0x141a3a, ground: 0x23283a, hill: 0x1b2033, water: 0x153a66, tree: 0x1d4d3a, trunk: 0x333333, rock: 0x2c3145, sun: 0x8899ff, amb: 0.55, night: true, prop: 'city' },
  { id: 'waste', em: '🌋', th: 'โลกซอมบี้ล่มสลาย', en: 'Apocalypse Wasteland', sky: 0x6b4a3a, fog: 0x7a5a48, ground: 0x5d5142, hill: 0x4a4036, water: 0x3d4a3a, tree: 0x3a3328, trunk: 0x2a221c, rock: 0x4f463c, sun: 0xffb080, amb: 0.6, night: false, prop: 'ruin' },
];
const TRACKS = [
  { id: 'loop', em: '⭕', th: 'รางวงกลม', en: 'Loop Track' },
  { id: 'line', em: '➖', th: 'รางเส้นตรงยาว', en: 'Long Express Line' },
  { id: 'scurve', em: '〰️', th: 'รางโค้งสลับภูเขา', en: 'S-Curve Mountain' },
  { id: 'bridge', em: '🌉', th: 'สะพานข้ามแม่น้ำและอุโมงค์', en: 'River Bridges & Tunnels' },
];
const TRAINS = [
  { id: 'shinkansen', em: '🚄', th: 'ชินคันเซ็น', en: 'Shinkansen Bullet Train', body: 0xf4f7fb, stripe: 0x1565c0, roof: 0xdfe6ee, nose: 'bullet', vmax: 62, acc: 15, hp: 100 },
  { id: 'steam', em: '🚂', th: 'รถจักรไอน้ำ', en: 'Classic Steam Locomotive', body: 0x263238, stripe: 0xc62828, roof: 0x1b1b1b, nose: 'steam', vmax: 46, acc: 12, hp: 120 },
  { id: 'buster', em: '🛡️', th: 'รถไฟหุ้มเกราะปราบซอมบี้', en: 'Armored Zombie-Buster Train', body: 0x4e5b31, stripe: 0xffb300, roof: 0x3a4426, nose: 'armor', vmax: 52, acc: 14, hp: 170 },
  { id: 'maglev', em: '🚝', th: 'แม็กเลฟไซเบอร์', en: 'Cyber Maglev', body: 0x1a1f3a, stripe: 0x00e5ff, roof: 0x10142a, nose: 'bullet', vmax: 70, acc: 18, hp: 95 },
  { id: 'thai', em: '🚃', th: 'ด่วนพิเศษไทย', en: 'Thai Express Diesel', body: 0xf2c230, stripe: 0xb71c1c, roof: 0xe0e0e0, nose: 'flat', vmax: 54, acc: 14, hp: 115 },
  { id: 'freight', em: '🚛', th: 'รถไฟบรรทุกยักษ์', en: 'Heavy Freight Giant', body: 0xd84315, stripe: 0x212121, roof: 0x5d4037, nose: 'flat', vmax: 44, acc: 10, hp: 190 },
  { id: 'royal', em: '👑', th: 'รถไฟทองคำ VIP', en: 'Royal Gold Express', body: 0xf6c945, stripe: 0x6a1b9a, roof: 0xfff3c4, nose: 'flat', vmax: 56, acc: 14, hp: 120 },
  { id: 'double', em: '🚋', th: 'รถไฟสองชั้น', en: 'Double-Decker Commuter', body: 0x7e57c2, stripe: 0xffeb3b, roof: 0xede7f6, nose: 'flat', vmax: 52, acc: 13, hp: 125, dd: true },
];
const LENGTHS = [{ cars: 8, th: 'ยาว 8 ตู้' }, { cars: 10, th: 'ยาวมาก 10 ตู้' }, { cars: 12, th: 'ยาวสุด ๆ 12 ตู้' }];
// 50 unique survivor abilities (real gameplay effects)
const SURV = [
  ['🔫', 'พลป้อมอัตโนมัติ', 'Auto-Turret Gunner', 'turret', 1, 'ยิงซอมบี้อัตโนมัติ'],
  ['🎯', 'พลซุ่มยิง', 'Sniper', 'sniper', 1, 'ยิงไกลแม่นยำ'],
  ['🔥', 'ยามพ่นไฟ', 'Flamethrower Guard', 'flame', 1, 'เผาซอมบี้รอบขบวน'],
  ['🔧', 'ช่างซ่อมราง', 'Rail Mechanic', 'repair', 1.2, 'ซ่อมรถไฟอัตโนมัติ'],
  ['⚡', 'วิศวกรรีแอกเตอร์', 'Reactor Engineer', 'reactor', 1.5, 'รีแอกเตอร์ชาร์จเร็วขึ้น'],
  ['⛽', 'นักประหยัดน้ำมัน', 'Fuel Saver', 'fuel', 0.12, 'ใช้น้ำมันน้อยลง'],
  ['🚀', 'คนเติมถ่านเทอร์โบ', 'Turbo Stoker', 'turbo', 0.12, 'บูสต์แรงและนานขึ้น'],
  ['🛡️', 'ผู้สร้างโล่พลังงาน', 'Shield Generator', 'shield', 0.12, 'ลดความเสียหาย'],
  ['❄️', 'จอมเวทน้ำแข็ง', 'Ice Slow', 'ice', 0.12, 'ทำให้ซอมบี้ช้าลง'],
  ['🌩️', 'ขดลวดสายฟ้า', 'Lightning Coil', 'lightning', 1, 'ช็อตซอมบี้เป็นชุด'],
  ['🧨', 'ยามจรวด', 'Rocket Guard', 'rocket', 1, 'ยิงจรวดใส่ฝูงซอมบี้'],
  ['💉', 'หมอสนาม', 'Medic', 'medic', 0.8, 'รักษาตัวรถไฟ'],
  ['🧲', 'นักดูดเหรียญ', 'Coin Magnet', 'coin', 0.25, 'ได้เหรียญมากขึ้น'],
  ['📯', 'นักเป่าแตรพลังคลื่น', 'Horn Shockwave', 'horn', 0.35, 'แตรแรงขึ้น'],
  ['🛡️', 'ช่างเชื่อมเกราะ', 'Armor Welder', 'armor', 25, 'เพิ่มพลังชีวิตสูงสุด'],
  ['🤖', 'โดรนเลเซอร์', 'Laser Drone', 'laser', 1, 'โดรนยิงเลเซอร์'],
  ['🐕', 'คนเลี้ยงสุนัขเฝ้าขบวน', 'Guard Dog Handler', 'dog', 1, 'สุนัขไล่กัดซอมบี้'],
  ['☀️', 'วิศวกรโซลาร์', 'Solar Engineer', 'solar', 1.0, 'ชาร์จรีแอกเตอร์จากแสงแดด'],
  ['🔋', 'ช่างแบตเตอรี่', 'Battery Tech', 'battery', 15, 'ความจุรีแอกเตอร์เพิ่ม'],
  ['🛢️', 'คนขับรถบรรทุกน้ำมัน', 'Fuel Tanker Driver', 'tank', 20, 'ถังน้ำมันใหญ่ขึ้น'],
  ['🏎️', 'นักขับมือโปร', 'Pro Driver', 'speed', 0.06, 'ความเร็วสูงสุดเพิ่ม'],
  ['🧭', 'นักเดินเรือแผนที่', 'Navigator', 'nav', 0.2, 'โบนัสคะแนนสถานี'],
  ['🍳', 'พ่อครัวประจำขบวน', 'Train Chef', 'chef', 0.5, 'ฟื้นพลังชีวิตช้า ๆ'],
  ['📻', 'นักวิทยุสื่อสาร', 'Radio Operator', 'radio', 1, 'เตือนซอมบี้ล่วงหน้า'],
  ['💣', 'ผู้วางกับระเบิด', 'Mine Layer', 'mine', 1, 'ทิ้งระเบิดใส่ซอมบี้ด้านหลัง'],
  ['🪚', 'ช่างเลื่อยป้องกัน', 'Saw Guard', 'saw', 1, 'ใบเลื่อยข้างขบวน'],
  ['🧪', 'นักวิทยาศาสตร์', 'Scientist', 'science', 0.15, 'เพิ่มพลังทุกความสามารถ'],
  ['🏹', 'นักธนู', 'Archer', 'archer', 1, 'ยิงธนูใส่ซอมบี้'],
  ['🧯', 'นักดับเพลิง', 'Firefighter', 'firefight', 1, 'ฉีดน้ำผลักซอมบี้'],
  ['🏗️', 'วิศวกรสร้างทาง', 'Bridge Engineer', 'bridge', 0.1, 'วิ่งบนสะพานเร็วขึ้น'],
  ['🌟', 'ดาวเด่นผู้โชคดี', 'Lucky Star', 'luck', 0.3, 'โอกาสได้เหรียญสองเท่า'],
  ['🔭', 'ยามหอสังเกตการณ์', 'Lookout', 'lookout', 0.1, 'ป้อมยิงไกลขึ้น'],
  ['⚙️', 'ช่างเครื่องยนต์', 'Engine Mechanic', 'engine', 0.12, 'เร่งความเร็วไวขึ้น'],
  ['🧲', 'แม่เหล็กไฟฟ้า', 'Electromagnet', 'magnet', 1, 'ผลักซอมบี้ออกจากขบวน'],
  ['🎵', 'นักดนตรีให้กำลังใจ', 'Musician', 'music', 0.08, 'ทีมวิ่งเร็วขึ้น'],
  ['🧰', 'ช่างซ่อมฉุกเฉิน', 'Emergency Repairer', 'erepair', 1, 'ซ่อมทันทีเมื่อพลังต่ำ'],
  ['🦾', 'หุ่นยนต์ผู้ช่วย', 'Helper Robot', 'robot', 1, 'ช่วยยิงและซ่อม'],
  ['🧊', 'ผู้เชี่ยวชาญความเย็น', 'Cryo Expert', 'cryo', 1, 'แช่แข็งซอมบี้เป็นช่วง ๆ'],
  ['🌋', 'นักขว้างระเบิดลาวา', 'Lava Bomber', 'lava', 1, 'ระเบิดลาวาเป็นวงกว้าง'],
  ['🦅', 'ผู้ฝึกนกอินทรี', 'Eagle Trainer', 'eagle', 1, 'นกอินทรีโฉบซอมบี้'],
  ['💡', 'ช่างไฟส่องสว่าง', 'Light Technician', 'light', 0.15, 'ไฟหน้าแรง ซอมบี้กลัวแสง'],
  ['🧱', 'ช่างก่อกำแพง', 'Wall Builder', 'wall', 0.1, 'เกราะหนาขึ้น'],
  ['🚁', 'นักบินโดรนขนส่ง', 'Cargo Drone Pilot', 'cargo', 0.15, 'เติมน้ำมันระหว่างทาง'],
  ['🧑‍🌾', 'ชาวสวนผู้รอดชีวิต', 'Survivor Farmer', 'farmer', 0.1, 'ประหยัดน้ำมันและได้เหรียญ'],
  ['🧑‍🚀', 'นักบินอวกาศ', 'Astronaut', 'astro', 0.1, 'บูสต์แบบจรวด'],
  ['🦸', 'ฮีโร่พลังพิเศษ', 'Superhero', 'hero', 1, 'ต่อยซอมบี้กระเด็น'],
  ['🧙', 'พ่อมดผู้พิทักษ์', 'Wizard Guardian', 'wizard', 1, 'เวทมนตร์โจมตีซอมบี้'],
  ['👑', 'หัวหน้าผู้รอดชีวิต', 'Survivor Leader', 'leader', 0.1, 'เพิ่มพลังทีมทั้งหมด'],
  ['📡', 'วิศวกรเรดาร์', 'Radar Engineer', 'radar', 1, 'ป้อมเล็งอัตโนมัติแม่นขึ้น'],
  ['❤️', 'ผู้สร้างขวัญกำลังใจ', 'Cheer Captain', 'cheer', 0.5, 'ฟื้นพลังและเพิ่มความเร็ว'],
].map((a, i) => ({ i, icon: a[0], th: a[1], en: a[2], key: a[3], val: a[4], desc: a[5] }));

const S = { mode: 0, world: 0, track: 0, train: [0, 2], len: 10 };
try { const o = JSON.parse(localStorage.getItem('rail2p_sel') || 'null'); if (o) { S.mode = clamp(o.mode | 0, 0, 3); S.world = clamp(o.world | 0, 0, 4); S.track = clamp(o.track | 0, 0, 3); if (Array.isArray(o.train)) S.train = [clamp(o.train[0] | 0, 0, 7), clamp(o.train[1] | 0, 0, 7)]; if ([8, 10, 12].includes(o.len)) S.len = o.len; } } catch (e) {}
const saveSel = () => { try { localStorage.setItem('rail2p_sel', JSON.stringify(S)); } catch (e) {} };

// ---------------- RENDERER ----------------
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
let VW = innerWidth, VH = innerHeight;
const scene = new THREE.Scene();
const cams = [new THREE.PerspectiveCamera(62, 1, 0.5, 6000), new THREE.PerspectiveCamera(62, 1, 0.5, 6000)];
const hemi = new THREE.HemisphereLight(0xffffff, 0x445544, 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(300, 500, 200); scene.add(sun);
let worldRoot = new THREE.Group(); scene.add(worldRoot);

// ---------------- TRACK ----------------
// Closed spline through control points; arc-length table for constant-speed motion.
const TRACK = { pts: [], cum: [], len: 0, n: 0, kind: 0, rivers: [], tunnels: [], bridges: [] };
function trackControls(kind) {
  const P = [];
  if (kind === 0) { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; P.push([Math.cos(a) * 520, Math.sin(a) * 400]); } }
  else if (kind === 1) { // long stadium express line
    const L = 1500, R = 230;
    for (let i = 0; i <= 6; i++) P.push([-L / 2 + L * i / 6, -R]);
    for (let i = 1; i < 6; i++) { const a = -Math.PI / 2 + Math.PI * i / 6; P.push([L / 2 + Math.cos(a) * R, Math.sin(a) * R]); }
    for (let i = 0; i <= 6; i++) P.push([L / 2 - L * i / 6, R]);
    for (let i = 1; i < 6; i++) { const a = Math.PI / 2 + Math.PI * i / 6; P.push([-L / 2 + Math.cos(a) * R, Math.sin(a) * R]); }
  } else if (kind === 2) { for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; const r = 560 + Math.sin(a * 4) * 120; P.push([Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.8]); } }
  else { for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; P.push([Math.cos(a) * 640 + Math.sin(a * 2) * 60, Math.sin(a) * 440]); } }
  return P;
}
function buildTrackCurve(kind) {
  const P = trackControls(kind).map((p) => new THREE.Vector3(p[0], 0, p[1]));
  const curve = new THREE.CatmullRomCurve3(P, true, 'centripetal', 0.5);
  const N = 2400;
  const raw = curve.getSpacedPoints(N); raw.pop();
  TRACK.kind = kind; TRACK.pts = raw; TRACK.n = raw.length;
  // heights
  const per = raw.length;
  for (let i = 0; i < per; i++) {
    const u = i / per; let y = 0.0;
    if (kind === 2) y = 10 + Math.sin(u * Math.PI * 2 * 3) * 9 + Math.sin(u * Math.PI * 2 * 7) * 3;
    else if (kind === 3) { const b = Math.max(0, Math.sin(u * Math.PI * 2 * 2 - 0.6)); y = Math.pow(b, 1.5) * 22; }
    else if (kind === 1) y = 0;
    raw[i].y = y;
  }
  TRACK.cum = [0];
  for (let i = 1; i <= per; i++) TRACK.cum.push(TRACK.cum[i - 1] + raw[i % per].distanceTo(raw[i - 1]));
  TRACK.len = TRACK.cum[per];
}
const wrapS = (s) => { const L = TRACK.len; s = s % L; return s < 0 ? s + L : s; };
function trackAt(s, out) {
  s = wrapS(s);
  let lo = 0, hi = TRACK.n; while (lo < hi) { const m = (lo + hi) >> 1; if (TRACK.cum[m + 1] < s) lo = m + 1; else hi = m; }
  const i = lo, a = TRACK.pts[i], b = TRACK.pts[(i + 1) % TRACK.n];
  const seg = TRACK.cum[i + 1] - TRACK.cum[i] || 1, t = (s - TRACK.cum[i]) / seg;
  out = out || {};
  out.x = lerp(a.x, b.x, t); out.y = lerp(a.y, b.y, t); out.z = lerp(a.z, b.z, t);
  const p = TRACK.pts[(i - 1 + TRACK.n) % TRACK.n], q = TRACK.pts[(i + 2) % TRACK.n];
  let tx = q.x - p.x, tz = q.z - p.z, ty = q.y - p.y; const l = Math.hypot(tx, tz) || 1;
  out.tx = tx / l; out.tz = tz / l; out.ty = ty / l; out.nx = -out.tz; out.nz = out.tx;
  return out;
}
const _f = {};
function placeOnTrack(obj, s, lat, yOff) {
  const f = trackAt(s, _f);
  obj.position.set(f.x + f.nx * lat, f.y + (yOff || 0), f.z + f.nz * lat);
  obj.rotation.set(0, Math.atan2(f.tx, f.tz), 0);
  return f;
}
