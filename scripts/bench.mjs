// Synchronous readback makes each submitted GPU frame finish before
// starting the next. This is a throughput test, independent of display Hz.
import assert from 'node:assert/strict'
import { launch, serve, watchPage, record } from './browser.mjs'

const service = await serve()
const report = { errors: [], warnings: [], scenes: {} }
try {
  for (const [name, width, height, high, cpu, frames] of [
    ['high', 1280, 720, true, false, 8],
    ['performance', 623, 350, false, false, 32],
    ['cpu', 623, 350, false, true, 32],
  ]) {
    const browser = await launch(cpu)
    report.version = browser.version()
    const page = await browser.newPage({ viewport: { width, height } })
    watchPage(page, report)
    try {
      await page.goto(service.url + '?qa&quality=' + (high ? 'high' : 'performance'))
      await page.waitForFunction(() => window.mp, undefined, { timeout: 120000 })
      const stats = await page.evaluate(
        ({ high, cpu, frames }) => {
          const { renderer, cpu: fallback, draw, game: g, crowd, rig } = mp
          const canvas = document.querySelector('canvas')
          const gl = renderer?.getContext()
          if (cpu !== !!fallback) throw Error('Unexpected renderer')
          const info = renderer?.info ?? fallback.info
          const rgba = new Uint8Array(4)
          const sync = () => gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
          const drive = { drive: 1, steer: 0, brake: false }
          // A repeatable moving chase camera, engine running and passenger aboard.
          for (let i = 0; i < 1000 && !(g.stage === 'driving' && g.auto.s >= 28); i++) {
            drive.brake = g.stage === 'pickup' && g.target.s - g.auto.s < g.auto.speed ** 2 / 18 + 0.35
            g.tick(drive)
            crowd.update(g, 1 / 60, false, !high)
            rig.update(g.auto, 1 / 60)
          }
          if (g.stage !== 'driving') throw Error('Pickup failed')
          const samples = []
          let errors = 0
          sync()
          for (let i = -2; i < frames; i++) {
            const start = performance.now()
            g.tick(drive)
            draw(1 / 60, !high)
            sync()
            const ms = performance.now() - start
            if (gl && gl.getError() !== 0) errors++
            if (i >= 0)
              samples.push({ ms: +ms.toFixed(2), calls: info.render.calls, triangles: info.render.triangles })
          }
          const average = (key) => samples.reduce((v, s) => s[key] + v, 0) / samples.length
          const max = (key) => Math.max(...samples.map((s) => s[key]))
          const sorted = samples.map((s) => s.ms).sort((a, b) => a - b)
          const debug = gl?.getExtension('WEBGL_debug_renderer_info')
          return {
            internalTarget: high ? mp.lighting.resolution.toArray() : [canvas.width, canvas.height],
            renderTarget: [canvas.width, canvas.height],
            stage: g.stage,
            speed: +g.auto.speed.toFixed(2),
            frames,
            renderer: gl
              ? gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
              : 'WebAssembly / Canvas2D',
            errors,
            meanMs: +average('ms').toFixed(2),
            medianMs: +((sorted[(frames >> 1) - 1] + sorted[frames >> 1]) / 2).toFixed(2),
            p95Ms: sorted[Math.ceil(0.95 * frames) - 1],
            fps: +(1000 / average('ms')).toFixed(2),
            meanCalls: +average('calls').toFixed(1),
            meanTriangles: Math.round(average('triangles')),
            maxCalls: max('calls'),
            maxTriangles: max('triangles'),
            samples,
          }
        },
        { high, cpu, frames },
      )
      report.scenes[name] = stats
      console.log(
        name,
        stats.renderer,
        stats.fps + ' fps',
        stats.meanMs + ' ms',
        stats.meanCalls + ' calls',
        stats.meanTriangles + ' triangles',
      )
      assert.equal(stats.errors, 0)
      assert.ok(stats.maxCalls < 120)
      assert.ok(stats.speed > 5)
    } finally {
      await browser.close()
    }
  }
  assert.deepEqual(report.errors, [])
} finally {
  await record('timings', report)
  if (report.errors.length) console.log(report.errors)
  await service.close()
}
