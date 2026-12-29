// Sample both directions of the actual fare route with both cameras. A
// small 16:9 viewport saves fill work. It keeps camera aspect, geometry,
// shadows and the draw pipeline, but is unsuitable for timing gameplay.
import assert from 'node:assert/strict'
import { launch, record, serve, watchPage } from './browser.mjs'
const server = await serve()
const browser = await launch()
const viewport = { width: 384, height: 216 }
const report = { viewport, version: browser.version(), errors: [], warnings: [], samples: [] }
try {
  for (const quality of ['high', 'performance']) {
    const page = await browser.newPage({ viewport })
    watchPage(page, report)
    await page.goto(server.url + '?qa&quality=' + quality)
    await page.waitForFunction(() => window.mp?.renderer)
    for (const cockpit of [false, true]) {
      // Reset by reloading between drives, without teleporting to stops.
      if (cockpit) {
        await page.reload()
        await page.waitForFunction(() => window.mp?.renderer)
      }
      const run = await page.evaluate(
        ({ quality, cockpit }) => {
          const { renderer, game: g, crowd, draw, rig } = window.mp
          const gl = renderer.getContext()
          const pixel = new Uint8Array(4)
          const low = quality === 'performance'
          const samples = []
          rig.cockpit = cockpit
          let previous = ''
          for (let i = 0; i <= 3600; i++) {
            // Count a frame every second, plus all state transitions.
            if (i % 60 === 0 || g.stage !== previous) {
              draw(0, low)
              gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
              const { calls, triangles } = renderer.info.render
              const { textures, geometries } = renderer.info.memory
              samples.push([
                i,
                g.stage,
                +g.auto.s.toFixed(2),
                calls,
                triangles,
                textures,
                geometries,
                gl.getError(),
              ])
              previous = g.stage
            }
            if (g.trips === 2) break
            const distance = (g.target.s - g.auto.s) * g.trip.dir
            g.tick({ drive: 1, steer: 0, brake: distance < g.auto.speed ** 2 / 18 + 0.35 })
            rig.update(g.auto, 1 / 60)
            crowd.update(g, 1 / 60, cockpit, low)
          }
          const max = (i) => Math.max(...samples.map((s) => s[i]))
          return {
            quality,
            camera: cockpit ? 'cockpit' : 'chase',
            trips: g.trips,
            cash: g.cash,
            frames: samples.length,
            calls: max(3),
            triangles: max(4),
            textures: max(5),
            geometries: max(6),
            glError: max(7),
            fields: ['tick', 'stage', 'metres', 'draws', 'triangles', 'textures', 'geometries', 'glError'],
            samples,
          }
        },
        { quality, cockpit },
      )
      const { samples, ...summary } = run
      console.log(summary)
      report.samples.push(run)
      assert.equal(run.trips, 2)
      assert.equal(run.glError, 0)
      assert.deepEqual(report.errors, [])
    }
    await page.close()
  }
  assert.ok(report.samples.every((r) => r.calls < 120))
} finally {
  await browser.close()
  await server.close()
  await record('draws', report)
}
