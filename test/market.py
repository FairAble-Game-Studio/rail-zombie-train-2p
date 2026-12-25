import sys, asyncio
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'file:///workspace/rail-zombie-train-2p/index.html'
SHOT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/rail-zombie-train-2p/test/market_local.png'
ARGS = ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']
ERR=[]; EXT=[]; res=[]
def ok(n,v,d=''):
    res.append(bool(v)); print('PASS' if v else 'FAIL', n, d, flush=True)
SNAP = """(()=>{const R=__rail,t=R.G.locals[0];return {time:+R.G.time.toFixed(3), fuel:+t.fuel.toFixed(3), food:+t.food.toFixed(3), reactor:+t.reactor.toFixed(3), hp:+t.hp.toFixed(3), s:+t.s.toFixed(3), v:+t.v.toFixed(3),
 z:R.G.zombies.map(z=>[+z.s.toFixed(3),+z.lat.toFixed(3),+z.mesh.position.x.toFixed(3),+z.mesh.position.z.toFixed(3)]), countT:+R.G.countT.toFixed(3), coins:t.coins, inMarket:!!t.inMarket}})()"""
async def tap(p, sel):
    bb = await p.locator(sel).bounding_box()
    cx, cy = bb['x']+bb['width']/2, bb['y']+bb['height']/2
    hit = await p.evaluate("([x,y])=>{const e=document.elementFromPoint(x,y); return e? (e.closest('button')||e).className : null}", [cx, cy])
    await p.touchscreen.tap(cx, cy); await asyncio.sleep(0.3)
    return hit
async def main():
  async with async_playwright() as pw:
    b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
    for vp, name in [({'width':390,'height':844}, 'portrait'), ({'width':844,'height':390}, 'landscape')]:
        c = await b.new_context(viewport=vp, has_touch=True, is_mobile=True, device_scale_factor=2)
        p = await c.new_page()
        p.on('pageerror', lambda e: ERR.append(name+': '+str(e)[:200]))
        p.on('console', lambda m: ERR.append(name+': '+m.text[:200]) if m.type=='error' else None)
        p.on('request', lambda r: EXT.append(r.url) if not (r.url.startswith('file:') or r.url.startswith('https://fairable-game-studio.github.io/') or r.url.startswith('data:') or r.url.startswith('blob:')) else None)
        await p.goto(URL); await p.wait_for_function('window.__rail'); await asyncio.sleep(1)
        # markets on all 4 track layouts
        for trk in range(4):
            await p.evaluate(f"__rail.menu(); __rail.S.track={trk}; __rail.start('1p',{{mode:3}})"); await asyncio.sleep(0.5)
            mk = await p.evaluate("__rail.markets()")
            ok(f'{name} track{trk}: supermarkets placed', len(mk) in (4,5), mk)
        await p.evaluate("__rail.menu(); __rail.S.len=12; __rail.S.track=0; __rail.start('1p',{mode:3})"); await asyncio.sleep(5.5)
        # fuel burn rate
        await p.evaluate("__rail.tp(0, 60, 20); __rail.input(0,'thr',true)")
        await asyncio.sleep(0.5)
        a = await p.evaluate(SNAP); await asyncio.sleep(4); bb_ = await p.evaluate(SNAP)
        await p.evaluate("__rail.input(0,'thr',false)")
        dt = bb_['time'] - a['time']; rate = (a['fuel'] - bb_['fuel']) / dt if dt > 0 else 0
        vavg = (a['v'] + bb_['v']) / 2
        old = 0.35 + abs(vavg) * 0.028; new = 0.11 + abs(vavg) * 0.009
        ok(f'{name}: fuel drains ~3x slower', rate > 0 and abs(rate - new) < 0.08 and rate < old / 2.5, {'rate_per_s': round(rate,3), 'expected_new': round(new,3), 'old_formula': round(old,3), 'ratio_old_new': round(old/rate,2) if rate else None, 'v': vavg})
        # go to supermarket: tail/middle near it (front 50m past), slow
        info = await p.evaluate("""()=>{const R=__rail,t=R.G.locals[0]; const m=R.FEATURES.markets[1].s; R.tp(0, m+50, 0); t.fuel=40; t.food=35; t.reactor=45; t.hp=t.maxHp*0.5; t.coins=100; return {m, len:R.TRACK.len}}""")
        await asyncio.sleep(0.6)
        st = await p.evaluate("__rail.market()")
        ok(f'{name}: stopped with middle/tail near supermarket -> button shown', st['btn'], (info, st))
        # fast -> hidden
        await p.evaluate("__rail.G.locals[0].v=20"); await asyncio.sleep(0.15)
        stf = await p.evaluate("__rail.market()")
        await p.evaluate("__rail.G.locals[0].v=0"); await asyncio.sleep(0.3)
        ok(f'{name}: button hidden when fast (|v|>=12)', not stf['btn'], stf)
        hit = await tap(p, '.pane[data-p="0"] .mktbtn')
        st = await p.evaluate("__rail.market()")
        ok(f'{name}: tap 🛒 เข้าซูเปอร์มาร์เก็ต enters (real touch)', st['inMarket'] and 'mktbtn' in str(hit), (hit, st))
        badge = await p.evaluate("(()=>{const e=document.querySelector('.pane[data-p=\"0\"] .mktui .freeze'); return e && getComputedStyle(e.parentElement).display!=='none' ? e.textContent : null})()")
        ok(f'{name}: freeze badge shown', badge == '⏸️ หยุดเวลาไว้ขณะช้อปปิ้ง', badge)
        await p.evaluate("__rail.spawnNear(6); __rail.G.locals[0].food=35")
        s0 = await p.evaluate(SNAP); await asyncio.sleep(3.2); s1 = await p.evaluate(SNAP)
        same = all(s0[k] == s1[k] for k in ('time','fuel','food','reactor','hp','s','countT')) and s0['z'] == s1['z']
        ok(f'{name}: time freeze 0 drift over 3s (time, fuel, food, reactor, hp, train, {len(s0["z"])} zombies)', same, {k: (s0[k], s1[k]) for k in ('time','fuel','food','reactor','hp','s')} | {'zombies_same': s0['z']==s1['z']})
        # walk with joystick (touch drag up)
        jb = await p.locator('.pane[data-p="0"] .mktui .joy').bounding_box()
        jx, jy = jb['x']+jb['width']/2, jb['y']+jb['height']/2
        cdp = await c.new_cdp_session(p)
        w0 = await p.evaluate("__rail.market()")
        await cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':jx,'y':jy}]})
        for k in range(1, 6):
            await cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[{'x':jx,'y':jy - 10*k}]}); await asyncio.sleep(0.05)
        await asyncio.sleep(1.2)
        await cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]}); await asyncio.sleep(0.2)
        w1 = await p.evaluate("__rail.market()")
        ok(f'{name}: joystick walks player inside supermarket', abs(w1['z']-w0['z']) + abs(w1['x']-w0['x']) > 1.0, (w0, w1))
        if name == 'portrait' or 'live' in SHOT: await p.screenshot(path=SHOT)
        # buy food & fuel
        h1 = await tap(p, '.pane[data-p="0"] .mktui .mb[data-i="0"]')
        h2 = await tap(p, '.pane[data-p="0"] .mktui .mb[data-i="1"]')
        sb = await p.evaluate(SNAP)
        ok(f'{name}: buy 🍖 food & ⛽ fuel -> 100%', sb['food'] >= 99.99 and sb['fuel'] >= 99.99 and sb['coins'] == 70, (h1, h2, sb['food'], sb['fuel'], sb['coins']))
        hr = await tap(p, '.pane[data-p="0"] .mktui .mb.ret')
        sr = await p.evaluate(SNAP); mr = await p.evaluate("__rail.market()")
        ok(f'{name}: 🚂 กลับขึ้นรถไฟ returns to train with 100% food/fuel', not sr['inMarket'] and sr["food"] >= 99.5 and sr["fuel"] >= 99.5, (hr, mr))
        await asyncio.sleep(2.0)
        sr2 = await p.evaluate(SNAP)
        ok(f'{name}: time resumes after return', sr2['time'] > sr['time'] + 0.3 and sr2['fuel'] < sr['fuel'], (sr['time'], sr2['time'], sr['fuel'], sr2['fuel']))
        # free emergency when 0 coins
        await p.evaluate("(()=>{const t=__rail.G.locals[0]; t.coins=0; t.food=20;})()"); await asyncio.sleep(0.3)
        await tap(p, '.pane[data-p="0"] .mktbtn'); await tap(p, '.pane[data-p="0"] .mktui .mb[data-i="0"]')
        sf = await p.evaluate(SNAP)
        ok(f'{name}: 0 coins -> free emergency food', sf['inMarket'] and sf['food'] >= 99.99, (sf['food'], sf['coins']))
        # exit by walking out green door
        await p.evaluate("__rail.marketStick(0, 0, -1)"); await asyncio.sleep(2.5); await p.evaluate("__rail.marketStick(0, 0, 0)")
        sd = await p.evaluate(SNAP)
        ok(f'{name}: walking out green exit door returns to train', not sd['inMarket'], sd['inMarket'])
        # regressions: cabin still works, 2p starts
        await p.evaluate("__rail.cabinEnter(0)"); await asyncio.sleep(0.5)
        cb = await p.evaluate("__rail.cabin()")
        await p.evaluate("__rail.cabinExit(0)")
        ok(f'{name}: walkable cabin still works', cb.get('on'), cb.get('where'))
        await p.evaluate("__rail.menu(); __rail.start('2p',{mode:3})"); await asyncio.sleep(1)
        n2 = await p.evaluate("__rail.G.locals.length")
        await p.evaluate("__rail.menu(); __rail.start('1p',{mode:0})"); await asyncio.sleep(0.5)
        mk0 = await p.evaluate("__rail.markets().length")
        ok(f'{name}: 2P starts; no markets in non-zombie mode', n2 == 2 and mk0 == 0, (n2, mk0))
        await c.close()
    await b.close()
  ok('0 console/page errors', not ERR, ERR[:5])
  ok('0 external requests', not EXT, EXT[:5])
  print('RESULT', sum(res), '/', len(res))
asyncio.run(main())
