import test from 'node:test'
import assert from 'node:assert/strict'
import { RenderScale, dimensions } from '../src/render/resolution'
test('high resolution respects the display and never requests zero-sized targets', () => {
  const tier = new RenderScale()
  assert.deepEqual(dimensions(3840, 2160, 1, tier.budget(false)), [2560, 1440])
  assert.deepEqual(dimensions(1280, 720, 1, tier.budget(false)), [1280, 720])
  assert.deepEqual(dimensions(0, 0, 2, tier.budget(false)), [1, 1])
  assert.deepEqual(dimensions(1280, 720, 2, 218000), [623, 350])
  const [w, h] = dimensions(390, 844, 3, tier.budget(true))
  assert.ok(w * h < 1282000 && w > 750 && Math.abs(w / h - 390 / 844) < 0.001)
})
test('a hitch preserves detail, sustained load steps down, long headroom restores it', () => {
  const tier = new RenderScale()
  const initial = tier.budget(false)
  const sample = (n: number, dt: number) => {
    for (let i = 0; i < n; i++) tier.observe(dt)
  }
  sample(1, 0.2)
  sample(180, 1 / 60)
  assert.equal(tier.budget(false), initial)
  sample(240, 1 / 25)
  assert.equal(tier.budget(false), 810000)
  assert.equal(tier.budget(true), 368640)
  sample(140, 1 / 60)
  assert.equal(tier.budget(false), 810000)
  sample(2400, 1 / 60)
  assert.equal(tier.budget(false), initial)
  sample(180, 1 / 30)
  tier.reset()
  assert.equal(tier.budget(false), initial)
})
