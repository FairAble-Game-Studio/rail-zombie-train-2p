import asyncio, json
from playwright.async_api import async_playwright
async def main():
    errs=[]
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
        c = await b.new_context(viewport={'width':844,'height':390}, has_touch=True, is_mobile=True)
        p = await c.new_page()
        p.on('pageerror', lambda e: errs.append(str(e)))
        p.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type in ('error','warning') else None)
        await p.goto('file:///workspace/rail-zombie-train-2p/index.html'); await p.wait_for_function('window.__rail'); await asyncio.sleep(1)
        st = lambda: p.evaluate('__rail.st()')
        # passenger
        await p.evaluate("__rail.start('1p',{mode:0,world:2,track:0})")
        await p.evaluate("__rail.input(0,'thr',true)"); await asyncio.sleep(3)
        print('pax drive', await st())
        ns = await p.evaluate('__rail.nextStation()'); print('next station', ns)
        await p.evaluate(f"__rail.tp(0,{ns}-5,0); __rail.input(0,'thr',false)"); await asyncio.sleep(2.5)
        print('pax stop', await st())
        await p.screenshot(path='test/p_pax.png')
        # race
        await p.evaluate("__rail.start('1p',{mode:1,world:3,track:1})")
        await p.evaluate("__rail.input(0,'thr',true)"); await asyncio.sleep(4)
        print('race', await st())
        await p.screenshot(path='test/p_race.png')
        # zombie
        await p.evaluate("__rail.start('1p',{mode:3,world:4,track:3})")
        await asyncio.sleep(1); print('zom t1', await st())
        await p.screenshot(path='test/p_count.png')
        await asyncio.sleep(3.5); print('zom t4.5', await st())
        await p.evaluate("__rail.input(0,'thr',true)"); await asyncio.sleep(4)
        print('zom drive', await st())
        sv = await p.evaluate('__rail.nextSurv()'); print('surv at', sv)
        await p.evaluate(f"__rail.tp(0,{sv},0); __rail.input(0,'thr',false)"); await asyncio.sleep(0.5)
        await p.evaluate("__rail.act(0,'action')"); await asyncio.sleep(0.5)
        print('rescued', await st())
        await p.evaluate("__rail.spawnNear(8)"); await asyncio.sleep(0.3)
        await p.evaluate("__rail.act(0,'fire')"); await asyncio.sleep(3)
        print('fire', await st())
        await p.screenshot(path='test/p_zom.png')
        # 2p
        await p.evaluate("__rail.start('2p',{mode:2,world:1,track:2})"); await asyncio.sleep(2)
        await p.screenshot(path='test/p_2p.png')
        print('2p', await st())
        await b.close()
    print('ERRS', errs)
asyncio.run(main())
