// Record the live animation loop at its delivered cadence. No manual ticks,
// game-state writes, time scaling, frame interpolation, or audio track.
import { launch, serve, watchPage } from './browser.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const folder = process.env.MOTION_DIR || 'test-results'
const temp = '.generated/frames'
const viewport = { width: 960, height: 540 }
await mkdir(folder, { recursive: true })
await mkdir(temp, { recursive: true })
const service = await serve(),
  browser = await launch(true)
const page = await browser.newPage({ viewport })
const report = { version: browser.version(), viewport, errors: [], warnings: [] }
watchPage(page, report)
const writes = [],
  frames = []
try {
  await page.goto(service.url + '?profile')
  await page.waitForFunction(() => window.mp?.cpu)
  await page.evaluate(() => document.fonts.ready)
  const cdp = await page.context().newCDPSession(page)
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const file = 'motion-' + String(frames.length).padStart(5, '0') + '.jpg'
    frames.push({ file, stamp: metadata.timestamp })
    writes.push(
      cdp.send('Page.screencastFrameAck', { sessionId }),
      writeFile(temp + '/' + file, Buffer.from(data, 'base64')),
    )
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 91, everyNthFrame: 1 })
  await page.keyboard.down('w')
  // The route assist steers. React to the rendered position with normal
  // brake and camera key events. A missed ring must fail this run.
  const ride = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const { game: g, rig, cpu } = window.mp
        const start = performance.now()
        const t0 = g.elapsed
        let brake = false,
          previous = '',
          stage = '',
          maxCalls = 0,
          maxTriangles = 0,
          initial = cpu.info.render.frame
        const events = []
        const key = (type, code) =>
          window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }))
        const frame = () => {
          const a = g.auto
          const elapsed = g.elapsed - t0,
            wall = (performance.now() - start) / 1000
          if (elapsed > 34 || wall > 85 || (g.past && !g.locked))
            return reject(new Error('Missed stop at ' + a.s + ' in ' + g.stage))
          const stop = !g.locked && (g.target.s - a.s) * g.trip.dir < (a.speed * a.speed) / 18 + 0.93
          if (stop !== brake) {
            brake = stop
            key(stop ? 'keydown' : 'keyup', 'Space')
          }
          const cockpit = g.stage === 'driving' && a.s > 31 && a.s < 63
          if (cockpit !== rig.cockpit) {
            key('keydown', 'KeyC')
            key('keyup', 'KeyC')
          }
          maxCalls = Math.max(maxCalls, cpu.info.render.calls)
          maxTriangles = Math.max(maxTriangles, cpu.info.render.triangles)
          const label = [g.stage, cockpit, brake, Math.floor(g.rider.seated * 4)].join('/')
          if (label !== previous)
            events.push({
              at: +wall.toFixed(3),
              simulation: +elapsed.toFixed(3),
              stage: g.stage,
              seated: +g.rider.seated.toFixed(3),
              motion: g.rider.activity,
              metres: +a.s.toFixed(2),
              kmh: +(a.speed * 3.6).toFixed(2),
              brake,
              cockpit,
              rupees: g.cash,
            })
          previous = label
          if (stage === 'turning' && g.stage === 'pickup') {
            key('keyup', 'Space')
            const count = cpu.info.render.frame - initial
            return resolve({
              renderer: document.body.dataset.renderer,
              simulationSeconds: elapsed,
              wallSeconds: wall,
              maxCalls,
              maxTriangles,
              renderedFrames: count,
              meanFps: +(count / wall).toFixed(2),
              events,
            })
          }
          stage = g.stage
          requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      }),
  )
  await page.keyboard.up('w')
  await cdp.send('Page.stopScreencast')
  await Promise.all(writes)
  await cdp.detach()
  report.ride = ride
  assert.equal(ride.renderer, 'cpu')
  assert.deepEqual(
    [...new Set(ride.events.map((e) => e.stage))],
    ['pickup', 'boarding', 'driving', 'exiting', 'turning'],
  )
  assert.equal(ride.events.at(-1).stage, 'pickup')
  assert.ok(ride.events.at(-1).rupees > 20 && ride.events.some((e) => e.cockpit))
  assert.ok(ride.maxCalls < 120 && frames.length > 40)
  assert.deepEqual(report.errors, [])
} finally {
  await browser.close()
  await service.close()
  if (report.errors.length) console.log(report.errors)
}
const retained = frames.filter((item, i) => !i || item.stamp > frames[i - 1].stamp)
const seconds = retained.at(-1).stamp - retained[0].stamp
assert.ok(seconds > 20 && seconds > report.ride.wallSeconds - 2)
report.recording = {
  source: 'Chromium Page.startScreencast',
  frames: retained.length,
  seconds: +seconds.toFixed(3),
  nominalFps: 24,
  audio: false,
  sourceTimestamps: retained.map((item) => +(item.stamp - retained[0].stamp).toFixed(4)),
}
const manifest = retained
  .map(({ file, stamp }, i) => {
    const duration = (retained[i + 1]?.stamp ?? stamp + 0.04) - stamp
    return "file '" + file + "'\noption framerate 1000\nduration " + duration.toFixed(6)
  })
  .join('\n')
await writeFile(temp + '/run.ffconcat', manifest + '\n')
await writeFile(folder + '/motion.json', JSON.stringify(report, null, 2) + '\n')
execFileSync(
  'ffmpeg',
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    temp + '/run.ffconcat',
    '-vf',
    'fps=24,format=yuv420p',
    '-c:v',
    'libx264',
    '-threads',
    '3',
    '-preset',
    'fast',
    '-crf',
    '24',
    '-maxrate',
    '1300k',
    '-bufsize',
    '2000k',
    '-movflags',
    '+faststart',
    resolve(folder, 'motion.mp4'),
  ],
  { stdio: 'inherit' },
)
console.log('Captured', retained.length, 'frames over', seconds.toFixed(2), 'seconds', report.ride)
