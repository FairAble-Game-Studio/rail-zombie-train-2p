import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    errs=[]
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
        c = await b.new_context(viewport={'width':844,'height':390}, has_touch=True, is_mobile=True)
        p = await c.new_page()
        p.on('pageerror', lambda e: errs.append(str(e)))
        p.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type in ('error','warning') else None)
        await p.goto('file:///workspace/rail-zombie-train-2p/index.html'); await asyncio.sleep(4)
        await p.screenshot(path='/workspace/rail-zombie-train-2p/test/menu_land.png')
        for a in sys.argv[1:]:
            await p.evaluate(a); await asyncio.sleep(2)
        await p.screenshot(path='/workspace/rail-zombie-train-2p/test/shot.png')
        print(await p.evaluate('window.__rail ? JSON.stringify(__rail.st()) : "no api"'))
        await b.close()
    print('ERRS', errs)
asyncio.run(main())
