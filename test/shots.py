import asyncio
from playwright.async_api import async_playwright
CAM = """window.shotCam=(p,back,side,up,lookBack)=>{updateCamera=(pp)=>{const t=G.locals[pp];if(!t)return;const cam=cams[pp];const f=trackAt(t.s,{});const loco=t.cars[0].mesh.position;const bk=new THREE.Vector3(-f.tx,0,-f.tz),sd=new THREE.Vector3(f.nx,0,f.nz);cam.position.copy(loco).addScaledVector(bk,back).addScaledVector(sd,side);cam.position.y+=up;const fb=trackAt(t.s-lookBack,{});cam.up.set(0,1,0);cam.lookAt(fb.x,fb.y+3,fb.z);};}"""
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
        c = await b.new_context(viewport={'width':844,'height':390}, has_touch=True, is_mobile=True)
        p = await c.new_page(); await p.goto('file:///workspace/rail-zombie-train-2p/index.html'); await p.wait_for_function('window.__rail'); await asyncio.sleep(1)
        # zombie
        await p.evaluate("__rail.S.len=12; __rail.S.train=[2,0]; __rail.start('1p',{mode:3,world:4,track:0}); __rail.G.started=true; __rail.G.bannerT=5; document.querySelectorAll('.pane .cnt').forEach(e=>e.style.display='none');")
        for k in range(6):
            sv = await p.evaluate('__rail.nextSurv()'); await p.evaluate(f"__rail.tp(0,{sv},0)"); await asyncio.sleep(0.3); await p.evaluate("__rail.act(0,'action')"); await asyncio.sleep(0.3)
        await p.evaluate(CAM)
        await p.evaluate("shotCam(0, -55, 34, 26, 60); __rail.spawnNear(22); __rail.G.locals[0].v = 12"); await asyncio.sleep(2)
        await p.evaluate("__rail.spawnNear(10); document.querySelectorAll('.pane .msg').forEach(e=>e.classList.remove('show'))"); await asyncio.sleep(0.8)
        await p.screenshot(path='test/live_rail_zombie.png')
        # scenic bridge passenger, snow
        await p.evaluate("__rail.S.train=[0,0]; __rail.start('1p',{mode:0,world:0,track:3})")
        # find bridge: elevated track
        s = await p.evaluate("(()=>{for(let s=0;s<__rail.TRACK.len;s+=5){const f=trackAt(s,{}); if(f.y>14) return s;} return 100})()")
        await p.evaluate(f"__rail.tp(0,{s}+40,30); shotCam(0, -70, 55, 32, 80)"); await asyncio.sleep(2)
        await p.screenshot(path='test/live_rail_worlds.png')
        # 2p
        await p.evaluate("__rail.S.train=[6,3]; __rail.start('2p',{mode:2,world:1,track:2}); __rail.input(0,'thr',true); __rail.input(1,'thr',true)")
        await p.evaluate("shotCam(0, -60, 40, 28, 70)"); await asyncio.sleep(3)
        await p.screenshot(path='test/live_rail_2p.png')
        await b.close()
asyncio.run(main())
