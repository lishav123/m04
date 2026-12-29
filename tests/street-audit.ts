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
// Track both ankles throughout a planted part of a walk, including slow
// steps, bends and yielding. Report crossfades separately from steady steps.
const contacts = actors.slice(0, game.people.length).map((actor) =>
  ['L', 'R'].map((side) => ({
    bone: actor.mesh.skeleton.getBoneByName('Foot' + side)!,
    index: actor.mesh.skeleton.bones.findIndex((b) => b.name === 'Foot' + side),
    nearGround: new Vector3(),
    grounded: false,
    previous: new Vector3(),
    first: new Vector3(),
    frame: -1,
    previousWeight: 0,
  })),
)
const groundedMotion: number[] = []
const slips = [[], []] as [number[], number[]]
let maxStanceDrift = 0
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
    for (const [side, foot] of (contacts[i] ?? []).entries()) {
      const walk = actor.actions.Walk
      const phase = (walk.time + side * 0.5) % 1
      if (phase < 0.02 || phase > 0.48 || walk.weight <= 0.1) continue
      v.setFromMatrixPosition(foot.bone.matrixWorld)
      v.y = 0
      const steady = walk.weight >= 0.99
      if (frame > 0 && foot.frame === frame - 1) {
        const planted = steady && foot.previousWeight >= 0.99
        slips[planted ? 0 : 1].push(v.distanceTo(foot.previous))
        if (planted) maxStanceDrift = Math.max(maxStanceDrift, v.distanceTo(foot.first))
        else foot.first.copy(v)
      } else foot.first.copy(v)
      foot.previous.copy(v)
      foot.frame = frame
      foot.previousWeight = walk.weight
    }
    const mesh = actor.mesh
    const nearby = obstacles.filter((o) => Math.abs(o.s - p.s) < 3 && Math.abs(o.x - p.x) < 2)
    let bottom = 10
    const feet = contacts[i]
    const soles = [Infinity, Infinity]
    const weights = mesh.geometry.attributes.skinIndex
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
      // Shoes bind rigidly to the two ankle bones. Track each foot
      // independently, even during toe-off, lifting and idle turns.
      if (feet && v.y < curbHeight + 0.003) {
        const bone = weights.getX(j)
        for (let side = 0; side < 2; side++) {
          if (feet[side].index === bone) soles[side] = Math.min(soles[side], v.y - curbHeight)
        }
      }
      for (const o of nearby) {
        const dx = Math.abs(o.x - v.x) - o.halfX,
          ds = Math.abs(o.s - s) - o.halfS
        const clearance = Math.max(dx, ds)
        r.minProp = Math.min(r.minProp, clearance)
        if (clearance < 0) r.propHits++
      }
    }
    for (const [side, foot] of (feet ?? []).entries()) {
      const grounded = soles[side] < 0.002
      v.setFromMatrixPosition(foot.bone.matrixWorld)
      v.y = 0
      if (grounded && foot.grounded) groundedMotion.push(v.distanceTo(foot.nearGround))
      foot.nearGround.copy(v)
      foot.grounded = grounded
    }
    r.lowest = Math.min(r.lowest, bottom)
    if (bottom > r.highest) {
      r.highest = bottom
      r.highestFrame = frame
    }
  }
}
function statistics(metres: number[]) {
  assert.ok(metres.length > 0)
  metres.sort((a, b) => a - b)
  return {
    intervals: metres.length,
    median: metres[Math.floor(metres.length / 2)],
    p95: metres[Math.ceil(metres.length * 0.95) - 1],
    max: metres[metres.length - 1],
  }
}
const totals = {
  horizontalAnkleMotionMetres: {
    steady: statistics(slips[0]),
    crossfade: statistics(slips[1]),
    maxStanceDrift,
    soleWithin2mm: statistics(groundedMotion),
  },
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
assert.ok(totals.horizontalAnkleMotionMetres.steady.max < 0.001)
assert.ok(totals.horizontalAnkleMotionMetres.crossfade.max < 0.001)
assert.ok(maxStanceDrift < 0.002)
assert.ok(totals.horizontalAnkleMotionMetres.soleWithin2mm.max < 0.01)
