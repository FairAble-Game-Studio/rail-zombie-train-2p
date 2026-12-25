import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
        p = await b.new_page(viewport={'width':844,'height':390})
        p.on('console', lambda m: print('CONSOLE', m.type, m.text[:500]))
        p.on('pageerror', lambda e: print('PAGEERR', str(e)[:800]))
        await p.goto(sys.argv[1] if len(sys.argv)>1 else 'file:///workspace/rail-zombie-train-2p/index.html'); await asyncio.sleep(3)
        print(await p.evaluate('typeof window.__rail'))
        print(await p.evaluate('document.getElementById("grid").innerHTML.slice(0,300)'))
        await b.close()
asyncio.run(main())
