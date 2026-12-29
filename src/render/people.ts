import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import type { Game } from '../game'
import { FootPlant, soleRims } from './plant'
import { Walker, stride, type Person, type Activity } from '../pedestrians'
import { approach, smooth } from '../street'
import poses from '../poses.json'
import { Driver } from './driver'
import type { Assets } from './assets'

const palettes = [
  // Kurta, trousers, shawl, complexion tint, hair.
  [0x108b91, 0xffedc9, 0xff8524, 0xffecd9, 0xffeed9],
  [0xd85d33, 0x363b49, 0xffca4e, 0xe8d9d1, 0xefe7e2],
  [0xf4e4c0, 0x875f45, 0x218274, 0xd7c4bb, 0xeee6e2],
  [0x6f356b, 0xe7d3bc, 0xf89555, 0xf9ddd6, 0xe5dbd4],
  [0x348691, 0xf2c476, 0x932722, 0xf6e4db, 0xf6e5df],
  [0xe8ab2c, 0x3e5453, 0xad3c23, 0xd5c6b8, 0xffe8ca],
  [0xb83a31, 0xf7e5cb, 0xf68627, 0xffeadd, 0xe7dbd4],
  [0x996338, 0x553c2f, 0xb74c19, 0xf5d9c3, 0xfceadb],
]
type Pose = keyof typeof poses
const targetRotation = new T.Quaternion()

function wardrobe(layers: T.SkinnedMesh[]) {
  const ranges: { key: string; start: number; end: number }[] = []
  let start = 0
  for (const layer of layers) {
    const end = start + layer.geometry.attributes.position.count
    ranges.push({ key: layer.name, start, end })
    start = end
  }
  const geometry = mergeGeometries(layers.map((m) => m.geometry))
  // Reserve a near-neutral texel for non-fabric layers. This retains
  // woven highlights on the clothes without printing them on skin.
  const uv = geometry.attributes.uv
  for (const { key, start, end } of ranges) {
    const cloth = ['Kurta', 'Scarf', 'Trousers', 'Topi'].includes(key)
    for (let j = start; j < end; j++) {
      if (!cloth) uv.setXY(j, 0.483, 0.335)
      else uv.setXY(j, uv.getX(j) * 0.667, uv.getY(j) * 0.667)
    }
  }
  const base = geometry.getAttribute('color').clone() as T.BufferAttribute
  const bottom = soleRims(layers.find((m) => m.name === 'Shoes')!)
  return { ranges, geometry, base, bottom }
}

/** Keep the GLB's clothing layers separate for authoring, then tint and
 * batch compatible skin streams on each independent cloned armature. */
export class Actor {
  root: T.Object3D
  mesh: T.SkinnedMesh
  mixer: T.AnimationMixer
  actions: Record<Activity, T.AnimationAction>
  private active?: Activity
  private wardrobe = -1
  private feet?: FootPlant[]
  private outfits: ReturnType<typeof wardrobe>[] = []
  private poseBones: { bone: T.Bone; name: keyof typeof poses.Bench }[]
  constructor(model: GLTF, material: T.MeshStandardMaterial, phase: number, palette: number, lod?: T.Group) {
    this.root = clone(model.scene)
    this.mixer = new T.AnimationMixer(this.root)
    this.actions = Object.fromEntries(
      model.animations.map((clip) => {
        const action = this.mixer.clipAction(clip)
        action.time = phase * clip.duration
        action.play()
        action.weight = 0
        return [clip.name, action]
      }),
    ) as Record<Activity, T.AnimationAction>
    const layers: T.SkinnedMesh[] = []
    this.root.traverse((m) => {
      if (m instanceof T.SkinnedMesh) layers.push(m)
    })
    const outfit = layers.filter((layer) => {
      switch (layer.name) {
        case 'Spectacles':
          return [2, 3, 6].includes(palette)
        case 'Topi':
          return [2, 5].includes(palette)
        case 'Moustache':
          return ![1, 4, 6].includes(palette)
        case 'Edging':
        case 'Scarf':
          return ![1, 4, 7].includes(palette)
        default:
          return true
      }
    })
    const mesh = (this.mesh = outfit[0])
    this.outfits.push(wardrobe(outfit))
    if (lod)
      this.outfits.push(wardrobe(outfit.map((layer) => lod.getObjectByName(layer.name) as T.SkinnedMesh)))
    mesh.geometry = this.outfits[0].geometry
    mesh.material = material.clone()
    mesh.name = 'Wardrobe'
    mesh.renderOrder = -3
    mesh.receiveShadow = true
    mesh.castShadow = true
    // A fixed conservative sphere avoids a CPU skin pass for culling.
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.26)
    for (const layer of layers) if (layer !== mesh) layer.removeFromParent()
    this.poseBones = mesh.skeleton.bones.map((bone) => ({
      bone,
      name: bone.name as keyof typeof poses.Bench,
    }))
    this.dress(palette)
  }
  get simplified() {
    return this.outfits[1]?.geometry
  }
  dress(palette: number) {
    if (palette === this.wardrobe) return
    this.wardrobe = palette
    const colors = palettes[palette]
    const tint: Record<string, number> = {
      Kurta: colors[0],
      Trousers: colors[1],
      Scarf: colors[2],
      Face: colors[3],
      Hair: colors[4],
    }
    for (const { geometry, base, ranges } of this.outfits) {
      const c = geometry.getAttribute('color')
      for (const { key, start, end } of ranges) {
        const shade = new T.Color(tint[key] ?? 0xffffff)
        if ((key === 'Hair' || key === 'Moustache') && (palette === 2 || palette === 5))
          shade.setRGB(6.1, 9.41, 11.24)
        for (let i = start; i < end; i++)
          c.setXYZ(i, base.getX(i) * shade.r, base.getY(i) * shade.g, base.getZ(i) * shade.b)
      }
      c.needsUpdate = true
    }
  }
  seat(blend: number, pose: Pose, height = 0.73) {
    for (const { bone, name } of this.poseBones) {
      targetRotation.fromArray(poses[pose][name]).normalize()
      bone.quaternion.slerp(targetRotation, blend)
      if (name === 'Hips') bone.position.y = T.MathUtils.lerp(bone.position.y, height, blend)
    }
  }
  update(p: Person, dt: number, fast: boolean, distance: number) {
    this.root.visible = distance < (fast ? 31 : 54)
    this.root.position.set(p.x, p.y, -p.s)
    this.root.rotation.y = Math.PI - p.yaw
    this.root.scale.setScalar(p.height)
    this.mesh.castShadow = distance < 24 && p.seated < 0.8
    const outfit =
      this.outfits[(distance > (fast ? 4.75 : 19) || (fast && p.seated === 1)) && this.outfits[1] ? 1 : 0]
    this.mesh.geometry = outfit.geometry
    this.dress(p.palette)
    if (!this.root.visible) {
      this.feet?.forEach((f) => f.reset())
      return
    }
    const kind = p.activity
    // Leave Idle with the planted foot below the hips. Resuming with it
    // already behind the body would force an overlong first stride.
    if (p instanceof Walker && kind === 'Walk' && this.active === 'Idle' && this.actions.Walk.weight < 0.1) {
      this.actions.Walk.time = this.actions.Walk.time < 0.5 ? 0.25 : 0.75
    }
    this.actions.Walk.timeScale = p.speed / (stride * p.height)
    for (const act of ['Idle', 'Walk', 'Wave'] as const) {
      const action = this.actions[act],
        weight = kind === act ? 1 : 0
      action.weight = this.active && dt > 0 ? approach(action.weight, weight, 17, dt) : weight
      // A zero-weight active clip still advances. Freeze feet through a pause.
      if (action.weight < 0.001) action.weight = 0
    }
    this.active = kind
    if (p instanceof Walker) this.feet ??= [new FootPlant(this.mesh, 'L'), new FootPlant(this.mesh, 'R')]
    this.feet?.forEach((f) => f.restore())
    this.mixer.update(dt)
    const walk = this.actions.Walk
    if (this.feet) {
      const stance = walk.time < 0.5 ? 0 : 1
      const drop = this.feet[stance].apply(walk.time, walk.weight, dt)
      this.feet[1 - stance].apply(walk.time, walk.weight, dt, drop)
    }
    const u = p.seated
    if (!u) {
      this.root.position.y += p.y + 0.0003 - outfit.bottom(this.mesh)
    }
    if (u >= 1) this.seat(1, 'Bench')
    else if (u > 0) {
      this.seat(smooth(u / 0.172), 'Duck', 0.578)
      this.seat(smooth((u - 0.172) / 0.139), 'Climb', 0.589)
      this.seat(smooth((u - 0.283) / 0.128), 'Pivot', 0.594)
      const slide = smooth((u - 0.71) / 0.29)
      this.seat(slide, 'Bench', 0.73 + 0.026 * Math.sin(Math.PI * slide))
    }
  }
}

export class Crowd {
  actors: Actor[]
  driver: Actor
  private grips: Driver
  root = new T.Group()
  constructor(assets: Assets, game: Game, car: T.Group) {
    const model = assets.person
    const material = assets.material('weave', 0.88, 0, 0.171)
    material.side = T.DoubleSide
    material.map = assets.tex('cotton')
    material.color.setScalar(1.105)
    this.actors = [...game.people, game.rider].map((p) => {
      const actor = new Actor(model, material, p.phase, p.palette, assets.lod.scene)
      this.root.add(actor.root)
      return actor
    })
    this.driver = new Actor(model, material, 0.41, 7, assets.lod.scene)
    this.driver.seat(1, 'Drive')
    this.driver.root.rotation.y = Math.PI
    this.driver.root.position.set(0, 0, -0.107)
    this.driver.mesh.castShadow = false
    car.add(this.driver.root)
    this.grips = new Driver(this.driver.mesh)
  }
  update(game: Game, dt: number, cockpit: boolean, fast: boolean) {
    this.grips.update(game.auto.steer, cockpit, fast ? this.driver.simplified : undefined)
    for (const [i, p] of [...game.people, game.rider].entries()) {
      this.actors[i].update(p, dt, fast, Math.abs(game.auto.s - p.s))
    }
  }
}
