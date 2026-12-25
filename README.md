# 🚆 Rail Explorer & Zombie Train 3D (2P) — เกมรถไฟ 3D & ซอมบี้บุก

เกมรถไฟ 3 มิติในเบราว์เซอร์ ขับรถไฟยาว ๆ ผ่าน 5 โลกและราง 4 แบบ รับส่งผู้โดยสาร แข่งรถไฟ และหนีฝูงซอมบี้ เล่นคนเดียว, 2 คนจอเดียว หรือออนไลน์ 2–4 คน
A 3D browser train game: drive super-long articulated trains through 5 worlds on 4 track layouts, carry passengers, race rival trains and survive the zombie apocalypse. Solo, 2 players on one screen, or 2–4 players online.

**▶️ เล่นเลย / Play:** https://fairable-game-studio.github.io/rail-zombie-train-2p/

## 🎮 โหมด / Modes
| โหมด | Mode | |
|---|---|---|
| 🧳 ผู้โดยสาร | Passenger | หยุดที่สถานีเรืองแสงเพื่อรับส่งผู้โดยสาร รับเหรียญและดาว ไม่มีซอมบี้ / stop at glowing stations, no zombies |
| 🏁 แข่งรถไฟ | Train Race | แข่งกับรถไฟ AI (หรือเพื่อน) บนรางขนาน มีแผ่นบูสต์และอันดับสด / race AI or friends, boost pads, live rank |
| 🌍 ออลอินวัน | All-in-One | ผู้โดยสาร + แข่ง + สำรวจราง / stations + racing + exploration |
| 🧟 ซอมบี้แอปอคาลิปส์ | Zombie Apocalypse | นับถอยหลัง 3 2 1 แล้วซอมบี้บุก! หนีด้วยรถไฟ เติมน้ำมัน ชาร์จรีแอกเตอร์ ช่วยผู้รอดชีวิต 50 ความสามารถ / countdown, chasing hordes, fuel depots, electric reactor, 50 survivor abilities |

## 🌍 โลก / Worlds
❄️ โลกหิมะ Snow Alps · 🏜️ ทะเลทรายแดง Red Desert Canyon · 🌿 ป่าฝนเขตร้อน Rainforest Jungle · 🌃 เมืองกลางคืนนีออน Night Neon City · 🌋 โลกซอมบี้ล่มสลาย Apocalypse Wasteland

## 🛤️ ราง / Tracks
⭕ รางวงกลม Loop · ➖ รางเส้นตรงยาว Long Express Line · 〰️ รางโค้งสลับภูเขา S-Curve Mountain · 🌉 สะพานข้ามแม่น้ำและอุโมงค์ River Bridges & Tunnels

## 🚆 รถไฟ / Trains (8)
ชินคันเซ็น Shinkansen · รถจักรไอน้ำ Steam Locomotive · รถไฟหุ้มเกราะปราบซอมบี้ Armored Zombie-Buster · แม็กเลฟไซเบอร์ Cyber Maglev · ด่วนพิเศษไทย Thai Express Diesel · รถไฟบรรทุกยักษ์ Heavy Freight Giant · รถไฟทองคำ VIP Royal Gold Express · รถไฟสองชั้น Double-Decker Commuter

ทุกขบวนยาวมาก: หัวรถจักร + 8/10/12 ตู้ + ตู้รีแอกเตอร์ ⚡ และยาวขึ้นเมื่อช่วยผู้รอดชีวิต
Every train is super long: locomotive + 8/10/12 carriages + reactor car, and grows as you rescue survivors.

## 🕹️ วิธีเล่น / Controls
| ปุ่มบนจอ / Touch | คีย์บอร์ด / Keyboard | |
|---|---|---|
| ↑ เร่ง | ↑ หรือ W | เร่งความเร็ว / throttle |
| ↓ เบรก | ↓ หรือ S | ชะลอ หยุด / brake |
| ⚡ บูสต์ | Space | พุ่งเร็ว / turbo boost |
| 📯 แตร | H | บีบแตร (โหมดซอมบี้: ผลักซอมบี้) / horn (shockwave in zombie mode) |
| 🙋 รับคน / ⛽ เติมน้ำมัน | E | รับผู้รอดชีวิต เติมน้ำมัน รับผู้โดยสาร / rescue, refuel, passengers |
| ⚡ รีแอกเตอร์ | R | ชาร์จรีแอกเตอร์ / recharge reactor |
| 🔫 ยิงซอมบี้ | F | ยิงซอมบี้ / shoot zombies |
| 🎥 | | เปลี่ยนมุมกล้อง / camera |
| 🔄 หมุนจอ P2 | | หมุนจอผู้เล่น 2 / flip P2 view |

P2: W/S เร่ง/เบรก

## 📴 เล่นออฟไลน์ / Offline
เปิดลิงก์ครั้งแรกขณะมีเน็ต แล้วเพิ่มลงหน้าจอโฮมเพื่อเล่นออฟไลน์ได้ · Open once online, then add to home screen to play offline. Service worker is network-first with cache fallback.

## 🛠️ Build
`python3 src/build.py` bundles `src/` (including local Three.js r160) into a single `index.html` with no CDN requests.
Test: `python3 test/rail.py [url]`
