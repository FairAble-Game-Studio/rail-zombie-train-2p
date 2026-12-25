import asyncio
from playwright.async_api import async_playwright
async def main():
    errs=[]
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
        ps=[]
        for i in range(2):
            c = await b.new_context(viewport={'width':844,'height':390}, has_touch=True, is_mobile=True)
            p = await c.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
            p.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type in ('error','warning') else None)
            await p.goto('file:///workspace/rail-zombie-train-2p/index.html'); await p.wait_for_function('window.__rail'); ps.append(p)
        a,bp = ps
        await a.click('#bMake'); await asyncio.sleep(4)
        code = await a.evaluate('__rail.NET.code'); print('code', code, await a.evaluate('__rail.NET.joined'))
        await bp.click('#bJoin'); await bp.fill('#codeIn', code); await bp.click('#joinGo'); await asyncio.sleep(5)
        print('host ros', await a.evaluate('JSON.stringify(__rail.NET.ros)'))
        print('guest ros', await bp.evaluate('JSON.stringify(__rail.NET.ros)'), await bp.evaluate('__rail.NET.slot'))
        await a.evaluate('__rail.S.mode=1')
        await a.click('#lbGo'); await asyncio.sleep(3)
        print('guest state', await bp.evaluate('JSON.stringify(__rail.st())'))
        await a.evaluate("__rail.input(0,'thr',true)"); await asyncio.sleep(4)
        print('host', await a.evaluate('JSON.stringify(__rail.st())'))
        print('guest', await bp.evaluate('JSON.stringify(__rail.st())'))
        print('guest sees host s', await bp.evaluate('JSON.stringify(__rail.G.trains.map(t=>[t.kind,t.s,t.netS]))'))
        await bp.screenshot(path='test/p_online.png')
        await b.close()
    print('ERRS', errs)
asyncio.run(main())
