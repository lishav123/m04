import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { stride } from '../src/pedestrians'
import { load } from './load-glb'

test('Draco auto has three axes of plausible size, the moving parts and a real windscreen', async () => {
  const { scene } = await load('auto')
  for (const name of ['Handlebar', 'Wheel', 'Fork', 'Glass', 'Lettering', 'BrakeLens'])
    assert.ok(scene.getObjectByName(name))
  const envelope = new THREE.Box3().setFromObject(scene.getObjectByName('Enamel')!)
  const size = envelope.getSize(new THREE.Vector3())
  assert.ok(Math.abs(size.x - 1.3) < 0.1 && Math.abs(size.z - 2.64) < 0.11)
  assert.ok(Math.abs(new THREE.Box3().setFromObject(scene).max.y - 1.71) < 0.02)
})

test('baked animation, weighted wardrobe and contact foot drift in decoded GLB', async () => {
  const { scene, animations } = await load('npc_rigged')
  assert.deepEqual(animations.map((a) => a.name).sort(), ['Idle', 'Walk', 'Wave'])
  const mixer = new THREE.AnimationMixer(scene)
  const shoes = scene.getObjectByName('Shoes') as THREE.SkinnedMesh
  const feet = ['FootL', 'FootR'].map((k) => scene.getObjectByName(k)!)
  const hand = scene.getObjectByName('HandR')!
  const bones = shoes.skeleton.bones
  assert.equal(bones.length, 15)
  let vertices = 0
  scene.traverse((m) => {
    if (!(m instanceof THREE.SkinnedMesh)) return
    const w = m.geometry.attributes.skinWeight
    for (let i = 0; i < w.count; i++) {
      const sum = w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i)
      assert.ok(Math.abs(sum - 1) < 0.001)
      vertices++
    }
  })
  assert.ok(vertices > 1000)
  let drift = 0,
    lowest = 1,
    highest = -1,
    raised = 0
  for (const clip of animations) {
    console.log(
      clip.name,
      clip.duration,
      clip.tracks.find((t) => t.name === 'ThighL.quaternion')?.times.length,
    )
    const action = mixer.clipAction(clip).reset().play()
    const last = [0, 0]
    const frames = 120
    for (let i = 0; i < frames; i++) {
      const t = i / frames
      action.time = t * clip.duration
      mixer.update(0)
      scene.updateMatrixWorld(true)
      if (clip.name === 'Wave') raised = Math.max(raised, hand.getWorldPosition(new THREE.Vector3()).y)
      if (clip.name !== 'Walk') continue
      for (const [index, foot] of feet.entries()) {
        const ankle = foot.getWorldPosition(new THREE.Vector3())
        const z = ankle.z + stride * t
        const phase = (t + index * 0.5) % 1
        if (phase > 0 && phase <= 0.5 && i > 0) drift = Math.max(drift, Math.abs(last[index] - z))
        last[index] = z
      }
      const out = new THREE.Vector3()
      let sole = Infinity
      for (let j = 0; j < shoes.geometry.attributes.position.count; j++) {
        shoes.getVertexPosition(j, out)
        sole = Math.min(sole, out.y)
      }
      lowest = Math.min(lowest, sole)
      highest = Math.max(highest, sole)
    }
    action.stop()
  }
  console.log({ vertices, drift, lowest, highest, raised })
  assert.ok(raised > 1.5)
  assert.ok(drift < 0.002)
  assert.ok(lowest > -0.004 && highest < 0.004)
})
