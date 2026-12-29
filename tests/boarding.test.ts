import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { Game } from '../src/game'
import { Actor } from '../src/render/people'
import { load } from './load-glb'

test('the skinned rider clears the canopy, doorway and front seat during transfer', async () => {
  await RAPIER.init()
  const g = new Game()
  const a = g.auto
  const model = await load('npc_rigged')
  const rider = new Actor(model, new T.MeshStandardMaterial(), 0.12, 0)
  const v = new T.Vector3()
  const local = new T.Matrix4()
  let frames = 0,
    samples = 0,
    minCanopy = 1
  const hits = { roof: 0, driverSeat: 0, post: 0, armrest: 0, floor: 0, curtain: 0 }
  for (let i = 0; i < 1600 && g.trips < 1; i++) {
    g.tick({ drive: 1, steer: 0, brake: g.target.s - a.s < (a.speed * a.speed) / 18 + 0.35 })
    const p = g.rider
    rider.update(p, 1 / 60, false, 0)
    if (!p.seated || g.stage === 'driving') continue
    rider.root.updateMatrixWorld(true)
    local.makeRotationY(-a.yaw).setPosition(a.x, 0, -a.s).invert().multiply(rider.mesh.matrixWorld)
    frames++
    // Test the decoded, posed vertices against the inner faces of the
    // obstructions. Limits in metres follow scripts/blender/build_auto.py.
    for (let j = 0; j < rider.mesh.geometry.attributes.position.count; j++) {
      samples++
      rider.mesh.getVertexPosition(j, v)
      const { x, y, z } = v.applyMatrix4(local)
      const ax = Math.abs(x)
      if (ax < 0.705 && y > 1.17) {
        const top = ax > 0.535 ? 1.39 : ax > 0.48 ? 1.535 : 1.61
        minCanopy = Math.min(minCanopy, top - y)
        if (y > top) hits.roof++
      }
      if (ax < 0.37 && y < 1.028 && y > 0.521 && z < -0.002) hits.driverSeat++
      if (ax > 0.55 && ax < 0.67 && z > 0.63 && y < 0.92 && y > 0.541) hits.armrest++
      if (ax > 0.59 && ax < 0.66 && z > -0.18 && z < -0.134 && y < 1.48 && y > 0.336) hits.post++
      if (ax > 0.604 && ax < 0.66 && z > 0.635 && y > 0.922 && y < 1.46) hits.curtain++
      if (ax < 0.62 && y < 0.37) hits.floor++
    }
  }
  console.log({ frames, samples, minCanopy, hits })
  assert.equal(g.trips, 1)
  assert.ok(frames >= 170)
  assert.equal(
    Object.values(hits).reduce((a, b) => a + b),
    0,
  )
  a.world.free()
})
