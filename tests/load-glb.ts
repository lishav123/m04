import assert from 'node:assert/strict'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions'
// @ts-expect-error draco3dgltf does not publish declarations
import draco from 'draco3dgltf'

export async function load(name: string) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'draco3d.decoder': await draco.createDecoderModule(),
  })
  const doc = await io.read('public/assets/' + name + '.glb')
  const ext = doc
    .getRoot()
    .listExtensionsRequired()
    .find((e) => e instanceof KHRDracoMeshCompression)
  assert.ok(ext, 'Expected Draco compression')
  ext.dispose()
  const bytes = await io.writeBinary(doc)
  return new GLTFLoader().parseAsync(bytes.slice().buffer, '')
}
