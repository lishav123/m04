import assert from 'node:assert/strict'
import { launch, record, serve, watchPage } from './browser.mjs'

const browser = await launch()
const service = await serve()
const page = await browser.newPage({ viewport: { width: 800, height: 450 } })
const report = { version: browser.version(), errors: [], warnings: [], stages: [], draws: [] }
watchPage(page, report)
try {
  await page.goto(service.url + '?qa&quality=performance')
  await page.waitForFunction(() => window.mp?.renderer)
  report.rig = await page.evaluate(async () => {
    const { game: g, crowd, renderer, rig, input, draw, audio } = window.mp
    const { clearance, angleDiff, center, length } = await import('/src/street.ts')
    const gl = renderer.getContext()
    const people = crowd.actors
    const ra = g.auto
    const audit = {
      frames: 0,
      samples: 0,
      walls: 0,
      obstacles: 0,
      minWall: 10,
      minProp: 10,
      walkSamples: 0,
      maxRateError: 0,
      pausing: 0,
      plantedSamples: 0,
      slideSum: 0,
      maxStepSlip: 0,
      stages: ['pickup'],
      cash: 0,
    }
    const planted = new Map()
    const saved = document.getElementById('hud')
    const tick = () => {
      const previous = g.stage
      g.tick(input.read())
      if (g.stage !== previous) audit.stages.push(g.stage)
      rig.update(ra, 1 / 60)
      crowd.update(g, 1 / 60, rig.cockpit, true)
      if (audit.frames++ < 1200) {
        for (const [i, ped] of [...g.people, g.rider].entries()) {
          const { wall, props } = clearance(ped, 0.3)
          audit.minWall = Math.min(audit.minWall, wall)
          audit.minProp = Math.min(audit.minProp, props)
          if (wall < 0) audit.walls++
          if (props < 0) audit.obstacles++
          audit.samples++
          if (i === 6) continue
          if (Math.hypot(ped.x - ra.x, ped.s - ra.s) < 3.5 && ped.activity === 'Idle') audit.pausing++
          const actor = people[i],
            walk = actor.actions.Walk
          if (!actor.root.visible) continue
          audit.walkSamples++
          audit.maxRateError = Math.max(
            audit.maxRateError,
            Math.abs(walk.timeScale * 1.24 * ped.height - ped.speed),
          )
          // Measure horizontal motion of a planted ankle on a nearly
          // straight rail. Exclude crossfades, slow pivots and swing phase.
          actor.root.updateMatrixWorld(true)
          for (const side of ['L', 'R']) {
            const bone = actor.mesh.skeleton.getBoneByName('Foot' + side)
            const point = bone.getWorldPosition(bone.position.clone())
            const phase = (walk.time + (side === 'R' ? 0.5 : 0)) % 1
            const stance = ped.speed > 0.48 && walk.weight > 0.99 && phase > 0.02 && phase < 0.48
            const last = planted.get(bone)
            if (
              stance &&
              last?.frame === audit.frames - 1 &&
              Math.abs(angleDiff(last.yaw, ped.yaw)) < 0.003
            ) {
              const delta = Math.hypot(point.x - last.x, point.z - last.z)
              audit.plantedSamples++
              audit.slideSum += delta
              audit.maxStepSlip = Math.max(audit.maxStepSlip, delta)
            }
            if (stance) planted.set(bone, { x: point.x, z: point.z, yaw: ped.yaw, frame: audit.frames })
          }
        }
      }
    }
    const sample = () => {
      draw(0, true)
      const rgba = new Uint8Array(4)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
      audio.update(g, !!input.read().drive, input.down('KeyH'))
      return {
        stage: g.stage,
        fare: g.fare,
        cash: g.cash,
        at: ra.s,
        speed: ra.speed,
        rider: g.rider.activity,
        seated: g.rider.seated,
        glError: gl.getError(),
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        task: saved.querySelector('#task').textContent,
      }
    }
    window.check = {
      audit,
      sample,
      until: (condition, limit = 1600) => {
        for (let i = 0; i < limit; i++) {
          if (condition === 'brake' && (g.target.s - ra.s) * g.trip.dir < ra.speed ** 2 / 18 + 0.35)
            return sample()
          if (condition === g.stage) return sample()
          tick()
        }
        throw Error('Did not reach ' + condition + ' from ' + g.stage)
      },
      edges: () => {
        const frames = []
        for (const dir of [1, -1]) {
          const s = dir > 0 ? 1.85 : length - 1.85
          ra.reset(s, center(s), dir === 1 ? 0 : Math.PI)
          rig.update(ra, 0, true)
          frames.push({ ...sample(), cameraS: -rig.camera.position.z })
        }
        return frames
      },
    }
    const unique = (values) => new Set(values).size
    return {
      renderer: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      walkers: g.people.length,
      rider: g.rider.activity,
      actors: people.length,
      skeletons: unique(people.map((a) => a.mesh.skeleton)),
      hips: unique(people.map((a) => a.mesh.skeleton.bones[0])),
      materials: unique(people.map((a) => a.mesh.material)),
      mixers: unique(people.map((a) => a.mixer)),
      phases: g.people.map((p) => p.phase),
      heights: g.people.map((p) => p.height),
      glVersion: gl.getParameter(gl.VERSION),
    }
  })
  assert.match(report.rig.glVersion, /WebGL 2/)
  assert.equal(report.rig.rider, 'Wave')
  for (const key of ['actors', 'skeletons', 'hips', 'mixers', 'materials'])
    assert.equal(report.rig[key], 7, key)
  assert.equal(new Set(report.rig.phases).size, 6)
  assert.ok(report.rig.heights.every((h) => h >= 0.94 && h <= 1.06))
  const key = page.keyboard
  await key.down('w')
  await key.down('h')
  report.draws.push(await page.evaluate(() => check.sample()))
  await page.waitForFunction(() => mp.audio.context?.state === 'running' && mp.audio.horn.gain.value > 0.08)
  report.audio = await page.evaluate(() => ({
    context: mp.audio.context.state,
    horn: mp.audio.horn.gain.value,
    idleHz: mp.audio.motor.frequency.value,
  }))
  await key.up('h')
  const until = async (name) => {
    const state = await page.evaluate((name) => check.until(name), name)
    report.draws.push(state)
    return state
  }
  await until('brake')
  await page.waitForFunction(() => mp.audio.motor.frequency.value > 63)
  report.audio.drivingHz = await page.evaluate(() => mp.audio.motor.frequency.value)
  await key.down('Space')
  await until('boarding')
  await key.up('Space')
  const aboard = await until('driving')
  assert.equal(aboard.seated, 1)
  assert.equal(aboard.fare, 20)
  await key.press('c')
  assert.equal(await page.evaluate(() => mp.rig.cockpit), true)
  await until('brake')
  await key.press('c')
  await key.down('Space')
  await until('exiting')
  await key.up('w')
  await key.up('Space')
  const paid = await until('turning')
  const next = await until('pickup')
  assert.equal(paid.cash, paid.fare)
  assert.ok(paid.cash > 20)
  assert.equal(next.cash, paid.cash)
  assert.equal(next.rider, 'Wave')
  assert.equal(next.fare, 0)
  report.simulation = await page.evaluate(() => {
    const { stages, slideSum, ...audit } = check.audit
    return {
      ...audit,
      stages,
      cash: mp.game.cash,
      fuel: mp.game.fuel,
      elapsed: mp.game.elapsed,
      meanStepSlip: slideSum / audit.plantedSamples,
    }
  })
  const sim = report.simulation
  report.stages = sim.stages
  assert.deepEqual(sim.stages, ['pickup', 'boarding', 'driving', 'exiting', 'turning', 'pickup'])
  assert.equal(sim.walls + sim.obstacles, 0)
  assert.equal(sim.samples, 8400)
  assert.ok(sim.pausing > 0)
  assert.ok(sim.maxRateError < 1e-6 && sim.plantedSamples > 500)
  assert.ok(sim.meanStepSlip < 0.0005 && sim.maxStepSlip < 0.001)
  assert.ok(sim.fuel < 1)
  await key.press('m')
  assert.equal(await page.evaluate(() => mp.audio.muted), true)
  await key.press('m')
  await key.press('Escape')
  assert.ok(await page.locator('#pause').isVisible())
  await page.locator('#resume').click()
  assert.ok(await page.locator('#pause').isHidden())
  report.edges = await page.evaluate(() => check.edges())
  assert.ok(report.edges.every((p) => p.cameraS > 0 && p.cameraS < 120))
  for (const d of [...report.edges, ...report.draws]) {
    assert.equal(d.glError, 0)
    assert.ok(d.calls < 120)
  }
  await key.press('r')
  assert.ok(await page.evaluate(() => mp.game.auto.s <= 115))
  assert.deepEqual(report.errors, [])
  console.log(report.simulation)
} finally {
  await record('browser', report)
  if (report.errors.length) console.error(report.errors)
  await browser.close()
  await service.close()
}
