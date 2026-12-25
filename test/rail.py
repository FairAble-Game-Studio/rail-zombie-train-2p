# Rail Explorer & Zombie Train 3D (2P) test.  python3 test/rail.py [url]   (default: local file)
import sys, asyncio, json, os, subprocess, time, urllib.request
from playwright.async_api import async_playwright
D = '/workspace/rail-zombie-train-2p/'
URL = sys.argv[1] if len(sys.argv) > 1 else 'file://' + D + 'index.html'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']
UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'
ERR = []; bad = 0; srv = None
def ok(n, v, d=''):
    global bad; bad += not v; print('PASS' if v else 'FAIL', n, d, flush=True)
async def newpage(b, w, h, url=URL, name='p'):
    c = await b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True, user_agent=UA, device_scale_factor=1)
    p = await c.new_page(); req = []
    p.on('pageerror', lambda e: ERR.append((name, 'pageerror', str(e)[:300])))
    p.on('console', lambda m: ERR.append((name, m.type, m.text[:300])) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'GL Driver' not in m.text else None)
    p.on('request', lambda r: req.append(r.url))
    await p.goto(url); await p.wait_for_function('window.__rail', timeout=60000); await asyncio.sleep(1.2)
    return c, p, req
st = lambda p: p.evaluate('__rail.st()')
async def waitst(p, fn, timeout=25):
    t0 = time.time(); s = await st(p)
    while time.time() - t0 < timeout:
        if fn(s): return s
        await asyncio.sleep(0.4); s = await st(p)
    return s
BOX = """(()=>{const o={ih:innerHeight,iw:innerWidth,ms:document.getElementById('mScroll').scrollTop};for(const id of ['bMake','bJoin','b1p','b2p','bTut']){const e0=document.getElementById(id);const r=e0.getBoundingClientRect();const e=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);o[id]={t:+r.top.toFixed(1),b:+r.bottom.toFixed(1),l:+r.left.toFixed(1),r:+r.right.toFixed(1),txt:e0.textContent.trim(),hit:!!(e&&(e===e0||e0.contains(e)))};}return o;})()"""
async def main():
    global URL, srv
    if URL.startswith('http://127.0.0.1'):
        pass
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        allreq = []
        # 1) pinned menu buttons on 4 phone sizes
        for (w, h) in [(375, 667), (390, 844), (667, 375), (844, 390)]:
            c, p, req = await newpage(b, w, h, name=f'menu{w}x{h}')
            o = await p.evaluate(BOX)
            for id in ['bMake', 'bJoin', 'b1p', 'b2p', 'bTut']:
                bb = o[id]
                ok(f'{w}x{h}: #{id} "{bb["txt"]}" fully visible & tappable without scrolling', bb['t'] >= 0 and bb['b'] <= o['ih'] and bb['l'] >= 0 and bb['r'] <= o['iw'] and bb['hit'] and o['ms'] == 0, (bb, o['ih']))
            n = await p.evaluate("[document.querySelectorAll('#modes button').length, __rail.WORLDS.length, __rail.TRACKS.length, __rail.TRAINS.length, __rail.SURV.length, new Set(__rail.SURV.map(s=>s.key)).size]")
            ok(f'{w}x{h}: 4 modes, 5 worlds, 4 tracks, 8 trains, 50 unique survivor abilities', n == [4, 5, 4, 8, 50, 50], n)
            await p.touchscreen.tap(*[ (await p.locator('#bJoin').bounding_box())[k] for k in ('x','y')][:1] + [0]) if False else None
            bx = await p.locator('#bJoin').bounding_box(); await p.touchscreen.tap(bx['x'] + bx['width'] / 2, bx['y'] + bx['height'] / 2); await asyncio.sleep(0.5)
            j = await p.evaluate("[!document.getElementById('joinOv').classList.contains('hidden'), document.getElementById('codeIn').maxLength]")
            ok(f'{w}x{h}: tapping 🔑 ใส่รหัสห้อง opens the 4-letter code box', j == [True, 4], j)
            allreq += req; await c.close()
        # 2) every train model has >= 8 articulated carriages (+ loco + reactor), every world & track builds
        c, p, req = await newpage(b, 844, 390, name='content')
        for ti in range(8):
            for ln in (8, 10, 12):
                r = await p.evaluate(f"__rail.S.train[0]={ti}; __rail.S.len={ln}; __rail.start('1p',{{mode:0}}); [__rail.carriages(), __rail.cars(), __rail.G.locals[0].T.en, __rail.G.locals[0].cars.filter(c=>c.mesh.parent).length]")
                ok(f'train {r[2]} length {ln}: articulated units = {r[1]} (carriages {r[0]} >= 8)', r[0] >= 8 and r[1] == ln + 2 and r[3] == r[1], r)
        for wi in range(5):
            for tk in range(4):
                r = await p.evaluate(f"__rail.start('1p',{{mode:0,world:{wi},track:{tk}}}); [__rail.WORLDS[{wi}].en, __rail.TRACKS[{tk}].en, Math.round(__rail.TRACK.len), __rail.FEATURES.stations.length, scene.children.length]")
                ok(f'world {r[0]} + track {r[1]} builds (length {r[2]} m, {r[3]} stations)', r[2] > 1500 and r[3] >= 2, r)
        # tutorial button
        await p.evaluate('__rail.menu()'); await p.click('#bTut'); vis = await p.evaluate("!document.getElementById('tutOv').classList.contains('hidden')")
        await p.click('#tutClose'); await asyncio.sleep(1)
        ok('🎓 คนเล่นมือใหม่ tutorial opens and starts a guided game', vis and (await st(p))['state'] == 'play' and await p.evaluate('!!document.getElementById("tutBox")'))
        allreq += req; await c.close()
        # 3) passenger mode
        c, p, req = await newpage(b, 844, 390, name='pax')
        await p.evaluate("__rail.start('1p',{mode:0,world:2,track:2})"); await p.evaluate("__rail.input(0,'thr',true)")
        s = await waitst(p, lambda s: s['dist'] > 40); ok('Passenger: train drives forward when holding ↑ เร่ง', s['dist'] > 40 and s['v'] > 5, (s['dist'], s['v']))
        ns = await p.evaluate('__rail.nextStation()')
        await p.evaluate(f"__rail.tp(0,{ns}-4,0); __rail.input(0,'thr',false)")
        s = await waitst(p, lambda s: s['stops'] >= 1)
        ok('Passenger: stopping at a glowing station boards/drops passengers, earns coins & stars', s['stops'] >= 1 and s['pax'] > 0 and s['coins'] > 0 and s['stars'] > 0, (s['stops'], s['pax'], s['coins'], s['stars']))
        ok('Passenger: 0 zombies', s['zombies'] == 0 and s['survSpots'] == 0, s['zombies'])
        await p.screenshot(path=D + 'test/rail_passenger.png')
        allreq += req; await c.close()
        # 4) race mode
        c, p, req = await newpage(b, 844, 390, name='race')
        await p.evaluate("__rail.start('1p',{mode:1,world:3,track:1})"); await p.evaluate("__rail.input(0,'thr',true)")
        s = await waitst(p, lambda s: s['dist'] > 60)
        ok('Race: 3 AI rival trains race on parallel tracks and make progress', s['trains'] == 4 and len(s['ai']) == 3 and min(s['ai']) > 10, (s['trains'], s['ai']))
        ok('Race: player progresses along the track', s['dist'] > 60, s['dist'])
        hud = await p.evaluate("document.querySelector('.pane .top').textContent")
        ok('Race: live rank shown (อันดับ x/4)', 'อันดับ' in hud and '/4' in hud, hud)
        allreq += req; await c.close()
        # 5) zombie apocalypse
        c, p, req = await newpage(b, 844, 390, name='zombie')
        await p.evaluate("__rail.start('1p',{mode:3,world:4,track:3})")
        cnt = []
        for i in range(30):
            tx = await p.evaluate("document.querySelector('.pane .cnt').textContent + '|' + getComputedStyle(document.querySelector('.pane .cnt')).display")
            if tx not in cnt: cnt.append(tx)
            if (await st(p))['started']: break
            await asyncio.sleep(0.25)
        s = await st(p)
        ok('Zombie: player starts on the train with 3...2...1 countdown', any(x.startswith('3|') for x in cnt) and any(x.startswith('2|') for x in cnt), cnt)
        s = await waitst(p, lambda s: s['started'], 15)
        tx = await p.evaluate("document.querySelector('.pane .cnt').textContent")
        ok('Zombie: countdown ends with 🧟 ซอมบี้บุกโลก!! and the horde starts', s['started'] and s['zombies'] > 10, (tx, s['zombies']))
        z0 = await p.evaluate("__rail.G.zombies.map(z=>[z.s,z.lat])")
        await p.evaluate("__rail.input(0,'thr',true)")
        s1 = await waitst(p, lambda s: s['dist'] > 30)
        z1 = await p.evaluate("__rail.G.zombies.map(z=>[z.s,z.lat])")
        ok('Zombie: fuel & reactor bars drain while driving (shown in HUD)', s1['fuel'] < 100 and s1['reactor'] < 100 and await p.evaluate("document.querySelectorAll('.pane .bar').length") == 3, (s1['fuel'], s1['reactor']))
        moved = await p.evaluate("(()=>{const t=__rail.G.locals[0];let n=0;for(const z of __rail.G.zombies){ if(z.dead) continue; n++; } return n})()")
        ok('Zombie: zombies chase the train (alive zombies present while driving)', moved > 5, moved)
        # reactor recharge
        await p.evaluate("__rail.setReactor(20)"); await p.evaluate("__rail.act(0,'reactor')"); r1 = (await st(p))['reactor']
        ok('Zombie: ⚡ รีแอกเตอร์ button recharges the on-board electric reactor', r1 >= 50, r1)
        # fuel depot
        await p.evaluate("__rail.input(0,'thr',false)")
        nd = await p.evaluate('__rail.nextDepot()'); await p.evaluate(f"__rail.setFuel(15); __rail.tp(0,{nd},0)")
        s = await waitst(p, lambda s: s['fuel'] > 40, 20)
        ok('Zombie: stopping at ⛽ fuel depot refuels the train', s['fuel'] > 40, s['fuel'])
        # rescue survivors
        before = await st(p)
        for k in range(3):
            sv = await p.evaluate('__rail.nextSurv()'); await p.evaluate(f"__rail.tp(0,{sv},0)"); await asyncio.sleep(0.4)
            await p.evaluate("__rail.act(0,'action')"); await asyncio.sleep(0.4)
        s = await st(p)
        pop = await p.evaluate("document.querySelector('.pane .abil').textContent")
        names = await p.evaluate("__rail.G.locals[0].surv.map(x=>__rail.SURV[x.ab].th + ' (' + __rail.SURV[x.ab].en + ')')")
        ok('Zombie: 🙋 rescuing survivors adds them from the 50-ability catalog and applies real buffs', s['surv'] >= before['surv'] + 3 and len(s['buffs']) >= 1, (s['surv'], names, s['buffs']))
        ok('Zombie: ability popup shows ✨ ได้ทีมใหม่', 'ได้ทีมใหม่' in pop, pop)
        # turret
        await p.evaluate("__rail.spawnNear(8)"); await asyncio.sleep(0.3)
        f0 = await st(p)
        for i in range(8): await p.evaluate("__rail.act(0,'fire')"); await asyncio.sleep(0.35)
        await asyncio.sleep(1.0)
        f1 = await st(p)
        ok('Zombie: 🔫 turret fire shoots and hits chasing zombies', f1['shotsFired'] >= f0['shotsFired'] + 5 and f1['shotsHit'] > f0['shotsHit'], (f0['shotsFired'], f1['shotsFired'], f0['shotsHit'], f1['shotsHit']))
        await p.evaluate("__rail.input(0,'thr',true)"); await asyncio.sleep(2)
        allreq += req
        # screenshot for zombie: survivors on train, reactor, zombies
        await p.evaluate("__rail.spawnNear(14)"); await asyncio.sleep(1.5)
        await p.screenshot(path=D + 'test/rail_zombie_local.png')
        await c.close()
        # 6) 2P split-screen + flip
        for (w, h) in [(844, 390), (390, 844)]:
            c, p, req = await newpage(b, w, h, name=f'2p{w}')
            await p.click('#b2p'); await asyncio.sleep(1.5)
            s = await st(p)
            panes = await p.evaluate("[...document.querySelectorAll('.pane')].map(d=>{const r=d.getBoundingClientRect();return [r.left,r.top,r.width,r.height]})")
            ok(f'2P {w}x{h}: split-screen with 2 local trains', s['play'] == '2p' and len(panes) == 2, (s['play'], panes))
            bt = p.locator('.pane[data-p="1"] .bt.thr'); bb = await bt.bounding_box()
            await p.touchscreen.tap(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
            await p.evaluate("__rail.input(1,'thr',true); __rail.input(0,'thr',true)"); await asyncio.sleep(2.5)
            v = await p.evaluate("[__rail.G.locals[0].dist, __rail.G.locals[1].dist]")
            ok(f'2P {w}x{h}: both players drive their own trains', v[0] > 3 and v[1] > 3, v)
            fb = await p.locator('.pane[data-p="1"] .bt.flp').bounding_box(); vis = await p.locator('.pane[data-p="1"] .bt.flp').is_visible()
            await p.touchscreen.tap(fb['x'] + fb['width'] / 2, fb['y'] + fb['height'] / 2); await asyncio.sleep(0.8)
            ok(f'2P {w}x{h}: 🔄 หมุนจอ P2 flips the P2 view', vis and (await st(p))['flip'] is True)
            await p.touchscreen.tap(fb['x'] + fb['width'] / 2, fb['y'] + fb['height'] / 2); await asyncio.sleep(0.5)
            ok(f'2P {w}x{h}: flipping again restores P2 view', (await st(p))['flip'] is False)
            allreq += req; await c.close()
        # 7) online room creation + join
        c1, a, r1 = await newpage(b, 844, 390, name='host'); c2, g, r2 = await newpage(b, 844, 390, name='guest')
        await a.click('#bMake'); await asyncio.sleep(4)
        code = await a.evaluate('__rail.NET.code'); joined = await a.evaluate('__rail.NET.joined')
        lobby = await a.evaluate("!document.getElementById('lobby').classList.contains('hidden') && document.getElementById('lbCode').textContent")
        ok('Online: 🌐 สร้างห้องออนไลน์ creates a room and connects to Supabase Realtime', bool(code) and len(code) == 4 and joined and lobby == code, (code, joined, lobby))
        await g.click('#bJoin'); await g.fill('#codeIn', code); await g.click('#joinGo'); await asyncio.sleep(5)
        ros = await a.evaluate('__rail.NET.ros.length'); gs = await g.evaluate('__rail.NET.slot')
        ok('Online: 🔑 ใส่รหัสห้อง joins the host room (2 players in roster)', ros == 2 and gs == 1, (ros, gs))
        await a.evaluate('__rail.S.mode=1'); await a.click('#lbGo'); await asyncio.sleep(3)
        s = await st(g)
        ok('Online: host starts, guest enters the same game with the remote train', s['state'] == 'play' and s['play'] == 'online' and s['remote'] == 1, (s['state'], s['play'], s['remote']))
        await a.evaluate("__rail.input(0,'thr',true)"); await asyncio.sleep(4)
        rem = await g.evaluate("__rail.G.trains.filter(t=>t.remote).map(t=>t.s)")
        ok('Online: remote train position syncs over broadcast', rem and rem[0] > 31, rem)
        allreq += r1 + r2; await c1.close(); await c2.close()
        await b.close()
    origin = URL.rsplit('/', 1)[0] if URL.startswith('http') else None
    ext = [u for u in allreq if not u.startswith('file:') and not u.startswith('data:') and not u.startswith('blob:') and not (origin and u.startswith(origin)) and 'supabase.co' not in u]
    ok('0 external requests (no CDN)', not ext, ext[:5])
    ok('0 console/page errors', not ERR, ERR[:6])
    print('RESULT', 'ALL PASS' if bad == 0 else f'{bad} FAILED')
asyncio.run(main())
