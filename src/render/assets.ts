import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import dracoJs from 'three/addons/libs/draco/gltf/draco_wasm_wrapper.js?url'
import dracoWasm from 'three/addons/libs/draco/gltf/draco_decoder.wasm?url'
const base = import.meta.env.BASE_URL + 'assets/'

export class Assets {
  textures = new Map<string, T.Texture>()
  auto!: GLTF
  bazaar!: GLTF
  person!: GLTF
  lod!: GLTF

  async load() {
    const manager = new T.LoadingManager()
    manager.setURLModifier((url) => (url.endsWith('.wasm') ? dracoWasm : dracoJs))
    const draco = new DRACOLoader(manager).setWorkerLimit(2)
    const loader = new GLTFLoader().setDRACOLoader(draco)
    const texLoader = new T.TextureLoader()
    const names = [
      'asphalt',
      'asphalt-n',
      'asphalt-orm',
      'paint',
      'paint-n',
      'paint-orm',
      'concrete',
      'concrete-n',
      'plaster',
      'plaster-n',
      'brick',
      'brick-n',
      'cotton',
      'weave',
      'weave-n',
      'leaves',
      'lettering',
      'contact',
      'posters',
      'shelves',
      'market',
      'steam',
      'shops0',
      'shops1',
      'shops2',
      'shops0-r',
      'shops1-r',
      'shops2-r',
    ]
    const maps = names.map(async (name) => {
      const tex = await texLoader.loadAsync(base + name + '.webp')
      tex.name = name
      if (!/-(n|r|orm)$/.test(name)) tex.colorSpace = T.SRGBColorSpace
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      tex.anisotropy =
        name.startsWith('shops') || name === 'lettering' ? 8 : name.startsWith('asphalt') ? 4 : 2
      if (name === 'lettering') tex.flipY = false
      this.textures.set(name, tex)
    })
    const [auto, bazaar, person, lod] = await Promise.all([
      loader.loadAsync(base + 'auto.glb'),
      loader.loadAsync(base + 'bazaar.glb'),
      loader.loadAsync(base + 'npc_rigged.glb'),
      loader.loadAsync(base + 'lod.glb'),
      ...maps,
    ])
    this.auto = auto
    this.bazaar = bazaar
    this.person = person
    this.lod = lod
    draco.dispose()
    return this
  }
  tex(key: string) {
    return this.textures.get(key)!
  }
  material(
    tile: 'paint' | 'concrete' | 'plaster' | 'brick' | 'weave' | 'asphalt',
    roughness = 0.91,
    metalness = 0,
    normal = 0.56,
  ) {
    const orm = this.tex(tile + '-orm') || null
    return new T.MeshStandardMaterial({
      vertexColors: true,
      map: this.tex(tile),
      normalMap: this.tex(tile + '-n'),
      normalScale: new T.Vector2(normal, normal),
      roughness,
      roughnessMap: orm,
      metalness,
      metalnessMap: metalness ? orm : null,
    })
  }
}
