// Sweep the route marker through the instruments and controls in
// both cameras. Layout is independent of the graphics backend.
import assert from 'node:assert/strict'
import { launch, serve, watchPage, record } from './browser.mjs'
const service = await serve()
const browser = await launch(true)
const report = { errors: [], warnings: [], positions: 0, viewports: [] }
try {
  for (const touch of [true, false]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: touch,
      isMobile: touch,
    })
    watchPage(page, report)
    await page.goto(service.url + '?qa')
    await page.waitForFunction(() => window.mp)
    await page.evaluate(() => document.fonts.ready)
    for (const [width, height] of touch
      ? [
          [390, 844],
          [320, 568],
          [568, 320],
          [621, 330],
          [667, 375],
          [844, 390],
          [852, 393],
          [768, 1024],
          [1024, 768],
        ]
      : [
          [1280, 720],
          [768, 450],
          [950, 620],
          [1366, 768],
        ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      const result = await page.evaluate(async () => {
        const { hud, rig } = window.mp
        const { Game } = await import('/src/game.ts')
        const { center, heading } = await import('/src/street.ts')
        const issues = {}
        let positions = 0
        for (const cockpit of [false, true]) {
          const g = new Game()
          rig.cockpit = cockpit
          for (const s of [6, 14, 16, 17.2, 17.6, 18.6, 19.1, 19.9, 20.5, 21.8, 22.7, 24, 33, 88, 115]) {
            for (const lateral of [-1.9, -0.6, 0.2, 2.12]) {
              positions++
              g.auto.reset(s, center(s) + lateral, heading(s))
              rig.update(g.auto, 0, true)
              hud.update(g, rig.camera)
              const keys = [
                '#mission',
                '#stats',
                '#actions',
                '#meter',
                '#speed',
                '#keys',
                '#distance',
                '#markerIcon',
                '#prompt',
                '[data-key=Space]',
                '[data-key=KeyW]',
                '[data-key=KeyA]',
                '[data-key=KeyS]',
                '[data-key=KeyH]',
                '[data-key=KeyD]',
              ]
              const boxes = keys
                .map((selector) => {
                  const el = document.querySelector(selector)
                  if (!el || el.hidden || !el.getBoundingClientRect().width || el.className === 'dim')
                    return null
                  const rect = el.getBoundingClientRect()
                  return { selector, rect }
                })
                .filter(Boolean)
              for (let i = 0; i < boxes.length; i++) {
                const { selector, rect: r } = boxes[i]
                if (
                  r.left < -0.5 ||
                  r.right > innerWidth + 0.5 ||
                  r.top < -0.5 ||
                  r.bottom > innerHeight + 0.5
                )
                  issues[selector + ' offscreen'] = true
                for (let j = i + 1; j < boxes.length; j++) {
                  const b = boxes[j]
                  const w = Math.min(r.right, b.rect.right) - Math.max(r.left, b.rect.left),
                    h = Math.min(r.bottom, b.rect.bottom) - Math.max(r.top, b.rect.top)
                  if (w > 1 && h > 1) {
                    const k = selector + ' vs ' + b.selector
                    if (!issues[k]) issues[k] = [0, 0, 0, 0, 0]
                    const a = issues[k]
                    a[0]++
                    if (w * h > a[1]) {
                      a[1] = Math.round(w * h)
                      a[2] = s
                      a[3] = lateral
                      a[4] = cockpit
                    }
                  }
                }
              }
            }
          }
          g.auto.world.free()
        }
        return { positions, issues }
      })
      report.positions += result.positions
      report.viewports.push({ width, height, touch, ...result })
      assert.deepEqual(result.issues, {}, 'HUD overlap at ' + width + 'x' + height)
    }
    await page.close()
  }
  assert.deepEqual(report.errors, [])
  console.log(report.positions + ' projections across ' + report.viewports.length + ' viewports')
} finally {
  await record('hud', report)
  await browser.close()
  await service.close()
}
