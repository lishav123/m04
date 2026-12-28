// npm run dev in a separate shell. npm run shots -- 1
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const pass=process.argv[2]||'test'
const folder='test-results/pass-'+pass
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
  headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],
})
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
const errors=[], warnings=[], captures={}
page.on('pageerror',e=>errors.push(String(e)))
page.on('console',m=>{
  if(m.type()==='error')errors.push(m.text())
  if(m.type()==='warning')warnings.push(m.text())
})
page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
try{
  await page.goto((process.env.GAME_URL||'http://localhost:5173/')+'?qa&quality=high')
  await page.waitForFunction(()=>window.mp?.renderer,{},{timeout:60000})
  await page.evaluate(()=>document.fonts.ready)
  for(const name of ['hero','wave','cockpit','turn','vista']){
    const result=await page.evaluate(name=>{
      const {renderer,game:g,crowd,rig,draw}=window.mp
      const a=g.auto, camera=rig.camera
      const gl=renderer.getContext()
      const pixel=new Uint8Array(4)
      function sync(){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)}
      sync()
      const tick=(drive,steer,brake)=>{
        g.tick({drive,steer,brake})
        crowd.update(g,1/60,rig.cockpit,false)
        rig.update(a,1/60)
      }
      function driveTo(s){
        for(let i=0;i<1500 && (g.stage!=='driving'||a.s<s);i++){
          tick(1,0,g.stage==='pickup' && g.target.s-a.s<a.speed*a.speed/18+.35)
        }
        if(g.stage!=='driving'||a.s<s)throw new Error('Did not reach shot '+name)
      }
      let external=false
      if(name==='hero')for(let i=0;i<16;i++)tick(0,0,false)
      if(name==='wave') {
        external=true
        const p=g.rider
        camera.position.set(p.x+2.81,1.19,-p.s+2.62)
        camera.fov=37
        camera.lookAt(p.x-.02,1.02,-p.s-1.17)
      }
      if(name==='cockpit'){
        driveTo(25)
        rig.cockpit=true
        for(let i=0;i<6;i++)tick(1,-.47,false)
      }
      if(name==='turn'){
        rig.cockpit=false
        driveTo(42)
        for(let i=0;i<16;i++)tick(1,.78,false)
      }
      if(name==='vista'){
        driveTo(65)
        external=true
        camera.position.set(a.x-.39,2.918,-a.s+8.44)
        camera.lookAt(a.x+.68,3.69,-a.s-22)
        camera.fov=61
      }
      document.getElementById('hud').hidden=external
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
      const start=performance.now()
      draw(0,false,external)
      sync()
      return {
        ...renderer.info.render,ms:Math.round(performance.now()-start),glError:gl.getError(),
        s:+a.s.toFixed(3),speed:+a.speed.toFixed(3),steering:+a.steer.toFixed(3),
        stage:g.stage,fare:g.fare,elapsed:+g.elapsed.toFixed(3),
      }
    },name)
    console.log(name,result)
    captures[name]=result
    assert.equal(result.glError,0)
    await page.screenshot({path:folder+'/'+name+'.png',timeout:45000})
  }
  assert.ok(captures.turn.speed>4 && Math.abs(captures.turn.steering)>.05)
  assert.deepEqual(errors,[])
} finally {
  await writeFile(folder+'/run.json',JSON.stringify({version:browser.version(),captures,errors,warnings},null,2)+'\n')
  if(errors.length)console.log(errors)
  await browser.close()
}
