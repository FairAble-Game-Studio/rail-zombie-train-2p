import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
        for w,h in [(375,667),(390,844),(667,375),(844,390)]:
            c = await b.new_context(viewport={'width':w,'height':h}, has_touch=True, is_mobile=True)
            p = await c.new_page(); await p.goto('file:///workspace/rail-zombie-train-2p/index.html'); await asyncio.sleep(2.5)
            o = await p.evaluate("(()=>{const o={};for(const id of ['bMake','bJoin','b1p','b2p','bTut']){const r=document.getElementById(id).getBoundingClientRect();const e=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);o[id]=[+r.top.toFixed(1),+r.bottom.toFixed(1),+r.left.toFixed(1),+r.right.toFixed(1),!!(e&&(e===document.getElementById(id)||document.getElementById(id).contains(e)))]}o.ih=innerHeight;o.iw=innerWidth;o.ms=document.getElementById('mScroll').clientHeight;return o})()")
            print(w,h,o)
            await p.screenshot(path=f'/workspace/rail-zombie-train-2p/test/menu_{w}x{h}.png')
            await c.close()
        await b.close()
asyncio.run(main())
