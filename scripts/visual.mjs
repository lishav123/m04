// Reproduce the original ordered set from a single drive. Run a separate
// touch context for the phone. All test hooks stay out of the game build.
import { launch, serve, watchPage } from './browser.mjs'
import { captureCanvas, readGpuInfo } from './canvas.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const pass = process.argv[2] || 'test'
const folder = process.env.SHOT_DIR || 'test-results/pass-' + pass
const runId = 'mp04-pass-' + pass
const errors = [],
  warnings = [],
  captures = {}
await mkdir(folder, { recursive: true })
const service = await serve()
const browser = await launch()
const write = (name, value) => writeFile(folder + '/' + name + '.json', JSON.stringify(value, null, 2) + '\n')

function installHooks(mobile) {
  // ?qa leaves the simulation under fixed-step control. This hook is the
  // sole source of ticks. Reject out-of-order requests and frozen advances.
  const sequence = mobile ? ['mobile'] : ['hero', 'wave', 'cockpit', 'turn', 'vista']
  let frozen = false
  window.__THREE_GAME_TEST_HOOKS__ = {
    setPausedForScreenshot(paused) {
      frozen = paused
    },
    setState(name) {
      if (frozen || !name || sequence[0] !== name) throw new Error('Unexpected capture ' + name)
      const { renderer, game: g, crowd, rig, draw, scene, lighting } = window.mp
      const a = g.auto,
        camera = rig.camera
      const gl = renderer.getContext()
      const pixel = new Uint8Array(4)
      function sync() {
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      }
      sync()
      const tick = (drive, steer, brake) => {
        g.tick({ drive, steer, brake })
        crowd.update(g, 1 / 60, rig.cockpit, mobile)
        rig.update(a, 1 / 60)
      }
      function driveTo(s) {
        for (let i = 0; i < 1500 && (g.stage !== 'driving' || a.s < s); i++) {
          tick(1, 0, g.stage === 'pickup' && g.target.s - a.s < (a.speed * a.speed) / 18 + 0.35)
        }
        if (g.stage !== 'driving' || a.s < s) throw new Error('Did not reach shot ' + name)
      }
      let external = false
      if (name === 'hero') for (let i = 0; i < 16; i++) tick(0, 0, false)
      if (name === 'wave') {
        external = true
        const p = g.rider
        camera.position.set(p.x + 2.81, 1.19, -p.s + 2.62)
        camera.fov = 37
        camera.lookAt(p.x - 0.02, 1.02, -p.s - 1.17)
      }
      if (name === 'cockpit') {
        driveTo(25)
        rig.cockpit = true
        for (let i = 0; i < 6; i++) tick(1, -0.47, false)
      }
      if (name === 'turn') {
        rig.cockpit = false
        driveTo(42)
        for (let i = 0; i < 16; i++) tick(1, 0.78, false)
      }
      if (name === 'vista') {
        driveTo(65)
        external = true
        camera.position.set(a.x - 0.39, 2.918, -a.s + 8.44)
        camera.lookAt(a.x + 0.68, 3.69, -a.s - 22)
        camera.fov = 61
      }
      if (name === 'mobile') driveTo(29)
      document.getElementById('hud').hidden = external
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
      const start = performance.now()
      draw(0, mobile, external)
      sync()
      const expected = {
        hero: () => g.stage === 'pickup' && g.rider.activity === 'Wave' && !external && !rig.cockpit,
        wave: () => g.stage === 'pickup' && g.rider.activity === 'Wave' && external && camera.fov === 37,
        cockpit: () => g.stage === 'driving' && rig.cockpit && a.s >= 25 && a.s < 26 && a.speed > 0,
        turn: () => g.stage === 'driving' && !rig.cockpit && a.speed > 4 && Math.abs(a.steer) > 0.05,
        vista: () => g.stage === 'driving' && external && a.s >= 65 && camera.fov === 61,
        mobile: () => g.stage === 'driving' && a.s >= 29 && a.speed > 4 && navigator.maxTouchPoints > 0,
      }
      if (!expected[name]()) throw new Error('State did not match ' + name)
      const ms = Math.round(performance.now() - start)
      const stats = {
        ...renderer.info.render,
        ms,
        glError: gl.getError(),
        s: +a.s.toFixed(3),
        speed: +a.speed.toFixed(3),
        steering: +a.steer.toFixed(3),
        stage: g.stage,
        fare: g.fare,
        elapsed: +g.elapsed.toFixed(3),
      }
      const materials = new Set()
      scene.traverseVisible((o) => {
        if (o.material) for (const m of [].concat(o.material)) materials.add(m)
      })
      const world = a.world
      let sensors = 0,
        ccdBodies = 0
      world.forEachCollider((c) => {
        if (c.isSensor()) sensors++
      })
      world.forEachRigidBody((b) => {
        if (b.isCcdEnabled()) ccdBodies++
      })
      const canvas = renderer.domElement
      window.__THREE_GAME_DIAGNOSTICS__ = {
        renderer: {
          ...renderer.info.render,
          ...renderer.info.memory,
          materials: materials.size,
          shadowMap: lighting.sun.shadow.mapSize.x,
          shadowLights: 1,
          resolution: mobile ? [canvas.width, canvas.height] : lighting.resolution.toArray(),
          postPasses: mobile ? 1 : lighting.composer.passes.filter((p) => p.enabled).length - 1,
        },
        physics: {
          engine: 'Rapier',
          timestep: world.timestep,
          bodies: world.bodies.len(),
          colliders: world.colliders.len(),
          sensors,
          ccdBodies,
        },
        stage: g.stage,
        quality: mobile ? 'performance' : 'high',
        camera: external ? 'inspection' : rig.cockpit ? 'cockpit' : 'chase',
        position: camera.position.toArray(),
        fov: camera.fov,
        passenger: g.rider.activity,
        cockpitMirrors: scene.getObjectsByProperty('name', 'Side mirror').filter((o) => o.parent.visible)
          .length,
      }
      sequence.shift()
      return { state: name, stats }
    },
  }
}
async function inspect(mode, states) {
  const mobile = mode === 'mobile'
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 }
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile })
  watchPage(page, { errors, warnings })
  const consoleErrors = [],
    pageErrors = []
  page.on('pageerror', (e) => pageErrors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text())
  })
  try {
    await page.goto(service.url + '?qa&quality=' + (mobile ? 'performance' : 'high'))
    await page.waitForFunction(() => window.mp?.renderer, undefined, { timeout: 120000 })
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(installHooks, mobile)
    const gpu = await readGpuInfo(page)
    for (const name of states) {
      const { state, stats } = await page.evaluate(async (name) => {
        const hook = window.__THREE_GAME_TEST_HOOKS__
        const applied = await hook.setState(name)
        hook.setPausedForScreenshot(true)
        return applied
      }, name)
      assert.equal(state, name)
      console.log(name, stats)
      captures[name] = stats
      const screenshotPath = folder + '/' + name + '.png'
      const result = await captureCanvas(page, mode, screenshotPath)
      await write(name, {
        runId,
        mode,
        state,
        requestedState: name,
        appliedState: state,
        screenshotPath,
        consoleErrors,
        pageErrors,
        gpu,
        stats,
        result,
      })
      assert.equal(result.ok, true)
      assert.equal(stats.glError, 0)
      assert.deepEqual(result.drawingBuffer, viewport)
      assert.ok(stats.calls < 120, 'Draw limit in ' + name)
      assert.deepEqual(errors, [])
      await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(false))
    }
  } finally {
    await page.close()
  }
}
try {
  await inspect('desktop', ['hero', 'wave', 'cockpit', 'turn', 'vista'])
  await inspect('mobile', ['mobile'])
  assert.deepEqual(errors, [])
} finally {
  await write('run', { runId, version: browser.version(), captures, errors, warnings })
  if (errors.length) console.log(errors)
  await browser.close()
  await service.close()
}
