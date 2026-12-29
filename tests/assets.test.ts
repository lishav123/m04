import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { Mesh, SkinnedMesh, Vector3 } from 'three'
import { load } from './load-glb'

function dimensions(b: Buffer) {
  assert.equal(b.toString('ascii', 8, 12), 'WEBP')
  switch (b.toString('ascii', 12, 16)) {
    case 'VP8 ':
      return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]
    case 'VP8X':
      return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
    case 'VP8L': {
      const flags = b.readUInt32LE(21)
      return [(flags & 16383) + 1, ((flags >>> 14) & 16383) + 1]
    }
    default:
      throw new Error('Unknown WebP format')
  }
}

test('all shipped assets fit 25 MB, all textures fit 1K and every mesh uses Draco', async () => {
  let bytes = 0,
    textures = 0,
    triangles = 0
  const models: Record<string, number> = {}
  for (const file of await readdir('public/assets')) {
    const buffer = await readFile('public/assets/' + file)
    bytes += buffer.length
    if (file.endsWith('.webp')) {
      textures++
      assert.ok(
        dimensions(buffer).every((n) => n > 0 && n <= 1024),
        file,
      )
    }
    if (!file.endsWith('.glb')) continue
    const meta = JSON.parse(buffer.toString('utf8', 20, 20 + buffer.readUInt32LE(12)))
    assert.ok(!meta.images?.length, 'Textures must be separate 1K maps')
    let tris = 0
    for (const mesh of meta.meshes)
      for (const primitive of mesh.primitives) {
        assert.ok(primitive.extensions?.KHR_draco_mesh_compression, file + ' ' + mesh.name)
        tris += meta.accessors[primitive.indices].count / 3
      }
    models[file] = tris
    triangles += tris
  }
  console.log({ bytes, textures, triangles, models })
  assert.ok(textures > 0 && Object.keys(models).length >= 4)
  assert.ok(bytes < 25000000)
})

test('all six façades and the skyline remain above street level', async () => {
  const { scene } = await load('bazaar')
  for (const name of [
    'Chai',
    'Fruit',
    'Utility',
    'Dome',
    'Grille',
    'Minaret',
    'Crate',
    ...Array.from({ length: 6 }, (_, i) => 'Facade' + i),
  ]) {
    const obj = scene.getObjectByName(name)
    assert.ok(obj instanceof Mesh, name)
    obj.geometry.computeBoundingBox()
    const { min, max } = obj.geometry.boundingBox!
    if (name.startsWith('Facade')) {
      assert.ok(max.y > 7 && max.y < 12, name)
      assert.ok(min.y > -0.14 && min.y < 0.08, name)
      assert.ok(max.x - min.x >= 6, name)
    }
    if (name === 'Minaret') assert.ok(max.y > 20)
  }
})

test('near and distant wardrobe buffers share the same bone indices and inverse bind poses', async () => {
  const [full, low] = await Promise.all([load('npc_rigged'), load('lod')])
  let layers = 0,
    near = 0,
    far = 0,
    maximumBindError = 0
  full.scene.traverse((m) => {
    if (!(m instanceof SkinnedMesh)) return
    const simplified = low.scene.getObjectByName(m.name)
    assert.ok(simplified instanceof SkinnedMesh, m.name)
    const a = m.skeleton,
      b = simplified.skeleton
    for (const [i, bone] of a.bones.entries()) {
      assert.equal(b.bones[i].name, bone.name)
      // Test world position at the joint and a metre down each rest
      // axis. Allow a tenth of a millimetre for the Blender round trip.
      const hi = a.boneInverses[i].clone().invert()
      const lo = b.boneInverses[i].clone().invert()
      for (const p of [new Vector3(), new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)]) {
        const d = p.clone().applyMatrix4(hi).distanceTo(p.applyMatrix4(lo))
        maximumBindError = Math.max(maximumBindError, d)
        assert.ok(d < 1e-4, m.name + ' ' + bone.name)
      }
    }
    near += m.geometry.index!.count / 3
    far += simplified.geometry.index!.count / 3
    const { skinIndex, skinWeight } = simplified.geometry.attributes
    for (let i = 0; i < skinIndex.count; i++) {
      let sum = 0
      for (let j = 0; j < 4; j++) {
        assert.ok(skinIndex.getComponent(i, j) < a.bones.length)
        sum += skinWeight.getComponent(i, j)
      }
      assert.ok(Math.abs(1 - sum) < 0.001)
    }
    layers++
  })
  console.log({ layers, near, far, maximumBindError })
  assert.ok(layers >= 7 && far > 1000 && far < near * 0.45)
})
