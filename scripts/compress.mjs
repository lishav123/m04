// Distribution Blender often omits its optional bundled Draco bridge.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { draco } from '@gltf-transform/functions'
import draco3d from 'draco3dgltf'
import { stat } from 'node:fs/promises'

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.encoder': await draco3d.createEncoderModule(),
  'draco3d.decoder': await draco3d.createDecoderModule(),
})
for (const name of process.argv.slice(2)) {
  const doc = await io.read('.generated/' + name + '.glb')
  await doc.transform(
    draco({ quantizePosition: 16, quantizeTexcoord: 14, quantizeNormal: 10, quantizeColor: 10 }),
  )
  const path = 'public/assets/' + name + '.glb'
  await io.write(path, doc)
  const decoded = (await io.read(path)).getRoot()
  console.log(
    name,
    (await stat(path)).size,
    'bytes',
    decoded.listMeshes().length,
    'meshes',
    decoded.listAnimations().map((a) => a.getName()),
  )
}
