// Slower geometric audit, run separately from the unit suite. Animate
// even people outside the current camera to test the entire 120 m block.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import RAPIER from '@dimforge/rapier3d-compat'
import { MeshStandardMaterial, Vector3 } from 'three'
import { Game } from '../src/game'
import { center, width, sidewalk, curbHeight, obstacles } from '../src/street'
import { Actor } from '../src/render/people'
import { load } from './load-glb'

await RAPIER.init()
const game = new Game()
const model = await load('npc_rigged')
const all = [...game.people, game.rider]
const actors = all.map((p) => new Actor(model, new MeshStandardMaterial(), p.phase, p.palette))
const v = new Vector3()
const frames = 1200
const results = all.map((_, id) => ({
  id,
  vertices: 0,
  wallHits: 0,
  propHits: 0,
  minWall: 100,
  minProp: Infinity,
  lowest: 10,
  highest: -10,
  highestFrame: 0,
}))
for (let frame = 0; frame < frames; frame++) {
  // Drive past to exercise yielding. Keep the waiting rider on the
  // curb throughout. The separate boarding test covers the cabin.
  game.tick({ drive: 1, steer: 0, brake: frame >= 600 })
  for (const [i, p] of all.entries()) {
    const actor = actors[i],
      r = results[i]
    actor.update(p, 1 / 60, false, 0)
    actor.root.updateMatrixWorld(true)
    const mesh = actor.mesh
    const nearby = obstacles.filter((o) => Math.abs(o.s - p.s) < 3 && Math.abs(o.x - p.x) < 2)
    let bottom = 10
    const count = mesh.geometry.attributes.position.count
    r.vertices += count
    for (let j = 0; j < count; j++) {
      mesh.getVertexPosition(j, v)
      v.applyMatrix4(mesh.matrixWorld)
      const s = -v.z
      const wall = width(s) + sidewalk - Math.abs(v.x - center(s))
      r.minWall = Math.min(r.minWall, wall)
      if (wall < 0) r.wallHits++
      bottom = Math.min(bottom, v.y - curbHeight)
      for (const o of nearby) {
        const dx = Math.abs(o.x - v.x) - o.halfX,
          ds = Math.abs(o.s - s) - o.halfS
        const clearance = Math.max(dx, ds)
        r.minProp = Math.min(r.minProp, clearance)
        if (clearance < 0) r.propHits++
      }
    }
    r.lowest = Math.min(r.lowest, bottom)
    if (bottom > r.highest) {
      r.highest = bottom
      r.highestFrame = frame
    }
  }
}
const totals = {
  frames,
  seconds: frames / 60,
  actorFrames: frames * all.length,
  vertices: results.reduce((n, r) => n + r.vertices, 0),
  wallHits: results.reduce((n, r) => n + r.wallHits, 0),
  propHits: results.reduce((n, r) => n + r.propHits, 0),
  minWall: Math.min(...results.map((r) => r.minWall)),
  minProp: Math.min(...results.map((r) => r.minProp)),
  lowest: Math.min(...results.map((r) => r.lowest)),
  highest: Math.max(...results.map((r) => r.highest)),
}
await mkdir('test-results', { recursive: true })
await writeFile('test-results/street.json', JSON.stringify({ ...totals, actors: results }, null, 2) + '\n')
console.log(totals)
game.auto.world.free()
assert.equal(game.stage, 'pickup')
assert.equal(totals.wallHits, 0)
assert.equal(totals.propHits, 0)
assert.ok(totals.lowest > -0.002 && totals.highest < 0.002)
