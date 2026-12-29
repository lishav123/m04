// Load the exact HTML in an offline browser with an opaque origin.
// A browser administrator can disable file navigation independently.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { launch, record, watchPage } from './browser.mjs'

const html = await readFile('test-results/m04.html', 'utf8')
const report = { bytes: Buffer.byteLength(html), errors: [], warnings: [], paths: [] }
assert.ok(report.bytes < 25_000_000)
assert.ok(html.includes('id="licenses"') && html.includes('Apache License'))
for (const cpu of [true, false]) {
  const browser = await launch(cpu)
  try {
    const page = await browser.newPage({ viewport: { width: 568, height: 320 }, offline: true })
    watchPage(page, report)
    page.on('request', (req) => {
      if (!/^(blob|data):/.test(req.url()))
        report.errors.push('Unexpected request ' + req.url().slice(0, 160))
    })
    await page.setContent(html)
    await page.waitForSelector('body.ready')
    const renderer = await page.locator('body').getAttribute('data-renderer')
    assert.equal(renderer, cpu ? 'cpu' : 'webgl2')
    assert.equal(await page.locator('#task').textContent(), 'Pick up passenger')
    await page.keyboard.down('w')
    await page.waitForFunction(() => Number(document.querySelector('#velocity').textContent) >= 5)
    const kmh = Number(await page.locator('#velocity').textContent())
    await page.keyboard.up('w')
    await page.keyboard.down('Space')
    await page.waitForFunction(() => Number(document.querySelector('#velocity').textContent) === 0)
    await page.keyboard.up('Space')
    await page.keyboard.press('c')
    await page.waitForFunction(
      () => document.querySelector('[data-action="KeyC"]').getAttribute('aria-pressed') === 'true',
    )
    if (!cpu)
      assert.equal(
        await page.evaluate(() => document.querySelector('#street').getContext('webgl2').getError()),
        0,
      )
    assert.ok(report.errors.length === 0, report.errors.join(' ').slice(0, 1000))
    report.paths.push({ renderer, kmh, braked: true, cockpit: true })
    console.log(report.paths.at(-1))
  } finally {
    await browser.close()
  }
}
await record('offline', report)
