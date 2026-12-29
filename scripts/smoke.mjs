// Run against npm run build. This exercises the shipped animation loop and
// browser input paths without the development-only game hooks.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { launch, record, serve, watchPage } from './browser.mjs'

const service = await serve(true)
const origin = new URL(service.url)
const report = { base: origin.pathname, errors: [], warnings: [], devices: [], layouts: [] }
const byAction = (code) => '#actions [data-action="' + code + '"]'
const byKey = (code) => '[data-key="' + code + '"]'
const frame = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
  )
const readSpeed = (page) => page.locator('#velocity').textContent().then(Number)
async function speed(page, moving) {
  await page.waitForFunction((motion) => {
    const velocity = Number(document.getElementById('velocity').textContent)
    return motion ? velocity >= 4 : velocity === 0
  }, moving)
  return readSpeed(page)
}

// Momentarily substitute long strings in the DOM, restore them synchronously
// before paint, and leave the actual trip, time and earnings untouched.
async function layout(page, width, height) {
  await page.setViewportSize({ width, height })
  await frame(page)
  const result = await page.evaluate(() => {
    const issues = new Set()
    const select = (selector) => document.querySelector(selector)
    const controls = [...document.querySelectorAll('#touch button,#actions button')]
    const sizes = controls.map((button) => button.getBoundingClientRect()).filter((r) => r.width)
    const minimum = Math.min(...sizes.map((r) => Math.min(r.width, r.height)))
    const boxes = ['#mission', '#stats', '#meter', '#speed', '#distance', '#markerIcon', '#keys', '#prompt']
      .map(select)
      .concat(controls)
    function inspect() {
      const showing = boxes
        .filter((node) => !node.classList.contains('dim') && node.getBoundingClientRect().width > 0)
        .map((node) => ({
          name: node.id || node.dataset.key || node.dataset.action,
          box: node.getBoundingClientRect(),
        }))
      for (const [i, { name, box: a }] of showing.entries()) {
        if (a.left < -0.5 || a.top < -0.5 || a.right > innerWidth + 0.5 || a.bottom > innerHeight + 0.5) {
          issues.add(name + ' outside viewport')
        }
        for (const { name: other, box: b } of showing.slice(i + 1)) {
          if (
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
          )
            issues.add(name + ' overlaps ' + other)
        }
      }
    }
    inspect()
    const strings = {
      location: 'Chai Bazaar',
      task: 'Drop off passenger',
      cash: '₹123,456',
      fare: '₹58',
      clock: '12:58',
      fuel: '100%',
      distance: '116 m',
      prompt: 'Face the route · Pause to realign',
    }
    const keys = select('#keys'),
      prompt = select('#prompt'),
      old = {}
    const wasDim = keys.classList.contains('dim'),
      hidden = prompt.hidden
    keys.classList.add('dim')
    prompt.hidden = false
    for (const [id, value] of Object.entries(strings)) {
      const node = document.getElementById(id)
      old[id] = node.textContent
      node.textContent = value
    }
    inspect()
    const task = select('#task')
    if (task.offsetHeight > 1.5 * parseFloat(getComputedStyle(task).lineHeight))
      issues.add('wrapped objective')
    for (const [id, value] of Object.entries(old)) document.getElementById(id).textContent = value
    keys.classList.toggle('dim', wasDim)
    prompt.hidden = hidden
    return { viewport: [innerWidth, innerHeight], buttons: sizes.length, minimum, issues: [...issues] }
  })
  report.layouts.push(result)
  assert.deepEqual(result.viewport, [width, height])
  assert.deepEqual(result.issues, [], width + '×' + height + ' ' + result.issues.join(', '))
  assert.ok(result.minimum >= 44, 'Small button at ' + width + '×' + height)
}

async function pauseCheck(page) {
  const dialog = page.locator('#pause')
  await dialog.waitFor({ state: 'visible' })
  assert.match(await dialog.textContent(), /OpenStreetMap contributors/)
  assert.ok(
    await dialog.evaluate((el) => el.clientHeight === el.scrollHeight && el.clientWidth === el.scrollWidth),
  )
  const before = await readSpeed(page)
  await frame(page)
  assert.equal(await readSpeed(page), before)
}

async function keyboard(page, device) {
  const keys = page.keyboard
  const toggle = async (key, value) => {
    await keys.press(key)
    assert.equal(
      await page.locator(byAction('Key' + key.toUpperCase())).getAttribute('aria-pressed'),
      String(value),
    )
  }
  await keys.down('w')
  await keys.press('h')
  device.forwardKmh = await speed(page, true)
  await keys.up('w')
  await keys.down('Space')
  device.brakedKmh = await speed(page, false)
  await keys.up('Space')
  await toggle('m', false)
  await toggle('m', true)
  await toggle('c', true)
  await frame(page)
  await toggle('c', false)
  await keys.down('ArrowDown')
  device.reverseKmh = await speed(page, true)
  assert.equal(await page.locator('#gear').textContent(), 'R')
  await keys.press('Escape')
  await keys.up('ArrowDown')
  await pauseCheck(page)
  await page.locator('#resume').focus()
  await keys.press('Space')
  await page.locator('#pause').waitFor({ state: 'hidden' })
  await keys.press('r')
  device.realignedKmh = await speed(page, false)
  assert.equal(await page.locator('#gear').textContent(), 'N')
}

async function touch(page, device) {
  const session = await page.context().newCDPSession(page)
  const dispatch = async (type, ...keys) => {
    const touchPoints = await Promise.all(
      keys.map(async (key, id) => {
        const box = await page.locator(byKey(key)).boundingBox()
        assert.ok(box, key + ' must be on screen')
        return { x: box.x + box.width / 2, y: box.y + box.height / 2, id: id + 1 }
      }),
    )
    await session.send('Input.dispatchTouchEvent', { type, touchPoints })
    if (type !== 'touchCancel') {
      await page.waitForFunction(
        (count) => document.querySelectorAll('#touch button.held').length === count,
        keys.length,
        { timeout: 5000 },
      )
    }
  }
  const tap = (code) => page.locator(byAction(code)).tap()
  const state = (code) => page.locator(byAction(code)).getAttribute('aria-pressed')
  await tap('KeyM')
  assert.equal(await state('KeyM'), 'false')
  await tap('KeyC')
  assert.equal(await state('KeyC'), 'true')
  await frame(page)
  await tap('KeyC')
  await tap('KeyM')
  assert.equal(await state('KeyC'), 'false')
  assert.equal(await state('KeyM'), 'true')
  await dispatch('touchStart', 'KeyW', 'KeyA')
  device.simultaneous = await page
    .locator('#touch button.held')
    .evaluateAll((buttons) => buttons.map((b) => b.dataset.key))
  assert.deepEqual(device.simultaneous, ['KeyA', 'KeyW'])
  device.forwardKmh = await speed(page, true)
  await dispatch('touchEnd')
  await dispatch('touchStart', 'Space')
  device.brakedKmh = await speed(page, false)
  await dispatch('touchEnd')
  await dispatch('touchStart', 'KeyH', 'KeyD')
  assert.equal(await page.locator('.held').count(), 2)
  // Chromium can acknowledge a cancellation before delivering it to the
  // renderer. Observe both events as they bubble past the button handlers
  // and verify that each button was released synchronously by its handler.
  const cancellations = await page.evaluateHandle(() => {
    const events = []
    document.getElementById('touch').addEventListener('pointercancel', (event) => {
      const button = event.target.closest('button')
      events.push({ key: button.dataset.key, held: button.classList.contains('held') })
    })
    return events
  })
  await dispatch('touchCancel')
  await page.waitForFunction((events) => events.length === 2, cancellations, { timeout: 5000 })
  device.cancellations = await cancellations.jsonValue()
  await cancellations.dispose()
  assert.deepEqual(device.cancellations.map((event) => event.key).sort(), ['KeyD', 'KeyH'])
  assert.ok(device.cancellations.every((event) => !event.held))
  assert.equal(await page.locator('.held').count(), 0)
  await tap('Escape')
  await pauseCheck(page)
  await page.locator('#reset').tap()
  await page.locator('#pause').waitFor({ state: 'hidden' })
  await session.detach()
}

async function switchGraphics(page, device) {
  // Keep the expensive High path small on the emulated GPU. The two
  // cycles exercise initial reflection setup and reuse in both cameras.
  if (!device.touchscreen) await page.setViewportSize({ width: 568, height: 320 })
  const activate = (button) => (device.touchscreen ? button.tap() : button.click())
  const camera = page.locator(byAction('KeyC'))
  device.detail = []
  for (const expected of ['High', 'Performance', 'High', 'Performance']) {
    await activate(page.locator(byAction('Escape')))
    await pauseCheck(page)
    await activate(page.locator('#detail'))
    const mode = await page.locator('#detail').textContent()
    device.detail.push(mode)
    assert.equal(mode, expected)
    await activate(page.locator('#resume'))
    if (mode === 'High') await activate(camera)
    await frame(page)
    assert.equal(await camera.getAttribute('aria-pressed'), String(device.detail.length <= 2))
    if (device.renderer === 'webgl2') {
      const healthy = await page.evaluate(() => {
        const gl = document.querySelector('#street').getContext('webgl2')
        gl.finish()
        return !gl.isContextLost() && gl.getError() === gl.NO_ERROR
      })
      assert.ok(healthy, 'Lost WebGL context or rendering error after switching to ' + mode)
    }
  }
}

async function deviceCheck(cpu, touchscreen) {
  const browser = await launch(cpu)
  report.version = browser.version()
  const viewport = touchscreen ? { width: 390, height: 844 } : { width: 1280, height: 720 }
  const page = await browser.newPage({ viewport, hasTouch: touchscreen, isMobile: touchscreen })
  const device = { touchscreen, renderer: cpu ? 'cpu' : 'webgl2' }
  report.devices.push(device)
  watchPage(page, report)
  const assets = new Set()
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (['blob:', 'data:'].includes(url.protocol)) return
    if (url.origin !== origin.origin || !url.pathname.startsWith(origin.pathname)) {
      report.errors.push('Off-base request ' + url.href)
    }
    assets.add(url.pathname.slice(origin.pathname.length))
  })
  try {
    await page.goto(service.url)
    await page.waitForSelector('body.ready')
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.locator('body').getAttribute('data-renderer'), device.renderer)
    assert.equal(await page.evaluate(() => typeof window.mp), 'undefined')
    assert.equal(await page.locator('#task').textContent(), 'Pick up passenger')
    device.controls = touchscreen ? 'touch' : 'keyboard'
    if (!touchscreen) {
      await layout(page, 1280, 720)
      await keyboard(page, device)
      await switchGraphics(page, device)
    } else if (!cpu) {
      await layout(page, 390, 844)
      await page.screenshot({ path: 'test-results/mobile.png' })
      await page.locator(byAction('Escape')).tap()
      await pauseCheck(page)
      await page.screenshot({ path: 'test-results/pause.png' })
      await page.locator('#resume').tap()
      await touch(page, device)
    } else {
      for (const [width, height] of [
        [320, 568],
        [360, 650],
        [390, 844],
        [768, 1024],
        [568, 320],
        [621, 330],
        [844, 390],
      ]) {
        await layout(page, width, height)
        assert.equal(report.layouts.at(-1).buttons, 9)
      }
      await switchGraphics(page, device)
      await touch(page, device)
    }
    if (!cpu) {
      device.glError = await page.evaluate(() =>
        document.querySelector('canvas').getContext('webgl2').getError(),
      )
      assert.equal(device.glError, 0)
    }
    for (const name of ['auto.glb', 'bazaar.glb', 'lod.glb', 'npc_rigged.glb']) {
      assert.ok(assets.has('assets/' + name), name)
    }
    assert.equal(assets.has('assets/raster.wasm'), cpu)
    device.requests = assets.size
    assert.deepEqual(report.errors, [])
    console.log(device)
  } finally {
    await browser.close()
  }
}

try {
  assert.equal(origin.pathname, '/m04/')
  await mkdir('test-results', { recursive: true })
  await deviceCheck(false, false)
  await deviceCheck(false, true)
  await deviceCheck(true, true)
  console.log(report.layouts.length + ' HUD checks passed')
} finally {
  if (report.errors.length) console.error(report.errors)
  await record('production', report)
  await service.close()
}
