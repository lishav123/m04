// Offline consistency check. This does not launch a browser or score art.
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { PNG } from 'pngjs'
import { computePixelMetrics, checkRenderBudget } from './canvas.mjs'

const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const manifest = read('artifacts/evidence.json')
const folder = process.argv[2]
const run = read(join(folder ?? 'docs/qa/final', 'run.json'))
assert.deepEqual(run.errors, [])
if (!folder) {
  assert.equal(run.runId, manifest.runId)
  for (const path of manifest.artifacts) assert.ok(statSync(path).size > 0, path)
}
assert.deepEqual(Object.keys(run.captures).sort(), manifest.captures.map((c) => c.state).sort())
for (const { mode, state, report } of manifest.captures) {
  const capture = read(folder ? join(folder, state + '.json') : report)
  assert.equal(capture.mode, mode)
  assert.equal(capture.runId, run.runId)
  assert.equal(capture.requestedState, state)
  assert.equal(capture.appliedState, state)
  assert.equal(capture.state, state)
  assert.deepEqual(capture.consoleErrors, [])
  assert.deepEqual(capture.pageErrors, [])
  const { result, stats, screenshotPath } = capture
  const png = PNG.sync.read(readFileSync(screenshotPath))
  const size = mode === 'desktop' ? { width: 1280, height: 720 } : { width: 390, height: 844 }
  assert.deepEqual({ width: png.width, height: png.height }, size)
  assert.deepEqual(result.drawingBuffer, size)
  assert.equal(result.ok, true)
  assert.deepEqual(result.metrics, computePixelMetrics(png))
  assert.deepEqual(stats, run.captures[state])
  assert.equal(stats.glError, 0)
  assert.ok(stats.calls > 0 && stats.calls < 120)
  const renderer = result.diagnostics.renderer
  assert.equal(renderer.calls, stats.calls)
  assert.equal(renderer.triangles, stats.triangles)
  const budget = checkRenderBudget(renderer, mode)
  assert.deepEqual(result.renderBudget, budget)
  assert.ok(
    budget.rows.every((row) => row.ok === true),
    state,
  )
  console.log(
    run.runId,
    state,
    png.width + '×' + png.height,
    stats.calls,
    'calls',
    stats.triangles,
    'triangles',
  )
}
