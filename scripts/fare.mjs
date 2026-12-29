// Black-box ride on the built site. Read the instruments, use the real
// input listeners and leave physics, clocks, cameras and rAF alone.
import assert from 'node:assert/strict'
import { launch, record, serve, watchPage } from './browser.mjs'

const service = await serve(true)
const report = { base: new URL(service.url).pathname, errors: [], warnings: [], rides: [] }

async function ride(touch) {
  const browser = await launch(touch)
  try {
    const viewport = touch ? { width: 390, height: 844 } : { width: 1280, height: 720 }
    const page = await browser.newPage({ viewport, isMobile: touch, hasTouch: touch })
    watchPage(page, report)
    await page.goto(service.url)
    await page.waitForSelector('body.ready')
    assert.equal(await page.evaluate(() => typeof window.mp), 'undefined')
    const renderer = await page.locator('body').getAttribute('data-renderer')
    assert.equal(renderer, touch ? 'cpu' : 'webgl2')
    const run = { renderer, viewport, controls: touch ? 'touch' : 'keyboard', events: [] }
    report.rides.push(run)
    const session = touch && (await page.context().newCDPSession(page))
    const pads = {}
    if (touch) {
      for (const [id, key] of ['KeyW', 'Space'].entries()) {
        const b = await page.locator('[data-key="' + key + '"]').boundingBox()
        assert.ok(b)
        pads[key] = { x: b.x + b.width / 2, y: b.y + b.height / 2, id: id + 1 }
      }
    }
    const start = Date.now()
    async function stage(expected) {
      await page.waitForFunction((task) => document.getElementById('task').textContent === task, expected)
      const info = await page.evaluate(() => {
        const text = (id) => document.getElementById(id).textContent
        return {
          task: text('task'),
          location: text('location'),
          fare: text('fare'),
          cash: text('cash'),
          speed: +text('velocity'),
          clock: text('clock'),
          fuel: text('fuel'),
        }
      })
      const at = (Date.now() - start) / 1000
      console.log(run.controls, at, info.task, info.location, info.fare, info.cash)
      run.events.push({ at, ...info })
      return info
    }
    async function stop(transfer) {
      const send = (type, ...keys) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: keys.map((k) => pads[k]),
        })
      if (touch) await send('touchStart', 'KeyW')
      else await page.keyboard.down('w')
      // Approach the ring using the displayed distance. Press the brake
      // with the accelerator still down, just like a two-thumb stop.
      await page.waitForFunction(
        () =>
          document.getElementById('marker').hidden ||
          parseInt(document.getElementById('distance').textContent) <= 5,
      )
      if (touch) await send('touchStart', 'KeyW', 'Space')
      else await page.keyboard.down('Space')
      const state = await stage(transfer)
      assert.equal(state.speed, 0)
      if (touch) await send('touchEnd')
      else {
        await page.keyboard.up('w')
        await page.keyboard.up('Space')
      }
      return state
    }
    const initial = await stage('Pick up passenger')
    assert.equal(initial.cash, '₹0')
    let cash = 0
    for (const name of ['Moti Chowk', 'Chai Bazaar']) {
      await stop('Boarding…')
      const hired = await stage('Drop off passenger')
      assert.equal(hired.location, name)
      assert.equal(hired.fare, '₹20')
      const exit = await stop('Dropping off…')
      assert.equal(exit.cash, '₹' + cash)
      const paid = await stage('Fare collected')
      assert.equal(paid.fare, exit.fare)
      const fare = Number(paid.fare.slice(1))
      assert.ok(fare > 20)
      cash += fare
      assert.equal(paid.cash, '₹' + cash)
      const next = await stage('Pick up passenger')
      assert.equal(next.cash, paid.cash)
      assert.equal(next.fare, '₹0')
      assert.notEqual(next.clock, initial.clock)
      assert.ok(parseInt(next.fuel) < 100)
    }
    if (!touch) {
      run.glError = await page.evaluate(() =>
        document.querySelector('canvas').getContext('webgl2').getError(),
      )
      assert.equal(run.glError, 0)
    }
    assert.deepEqual(report.errors, [])
  } finally {
    await browser.close()
  }
}

try {
  assert.equal(report.base, '/m04/')
  await ride(true)
  await ride(false)
} finally {
  await record('fares', report)
  await service.close()
}
