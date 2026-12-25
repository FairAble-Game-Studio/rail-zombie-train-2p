import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
        c = await b.new_context(viewport={'width':int(sys.argv[1]),'height':int(sys.argv[2])}, has_touch=True, is_mobile=True)
        p = await c.new_page(); await p.goto('file:///workspace/rail-zombie-train-2p/index.html'); await p.wait_for_function('window.__rail'); await asyncio.sleep(1)
        await p.evaluate(sys.argv[3]); await asyncio.sleep(float(sys.argv[4]))
        await p.screenshot(path=sys.argv[5])
        print(await p.evaluate('JSON.stringify(__rail.st())'))
        await b.close()
asyncio.run(main())
