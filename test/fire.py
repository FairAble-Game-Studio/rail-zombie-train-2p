import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
        p = await b.new_page(viewport={'width':844,'height':390}); await p.goto('file:///workspace/rail-zombie-train-2p/index.html'); await p.wait_for_function('window.__rail')
        await p.evaluate("__rail.start('1p',{mode:3,world:4,track:3}); __rail.G.started=true")
        await asyncio.sleep(1)
        await p.evaluate("__rail.spawnNear(8)")
        print(await p.evaluate("JSON.stringify(__rail.G.zombies.map(z=>[Math.round(z.s),z.hp,z.dead]))"), await p.evaluate('__rail.G.locals[0].s'))
        for i in range(6):
            await p.evaluate("__rail.act(0,'fire')"); await asyncio.sleep(0.3)
            print(await p.evaluate("JSON.stringify([__rail.G.locals[0].fireCd, __rail.G.zombies.reduce((a,z)=>a+(z.dead?0:z.hp),0), __rail.G.shots.length])"))
        await b.close()
asyncio.run(main())
