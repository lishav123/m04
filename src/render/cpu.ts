import * as T from 'three'
import type { Game } from '../game'

// AssemblyScript bridge. The CPU path is loaded only if the browser cannot
// create a WebGL2 context. It consumes the actual animated Three scene graph.
interface Raster {
  memory: WebAssembly.Memory
  configure(
    w: number,
    h: number,
    frame: number,
    z: number,
    shadow: number,
    scratch: number,
    matrices: number,
  ): void
  clear(s: number, x: number, y: number, z: number): void
  mainPass(): void
  sky(x: number, y: number, horizon: number, intensity: number): void
  mesh(...args: number[]): void
  count(): number
}
type TextureBuffer = { addr: number; width: number; height: number; levels: number; version: number }
type Buffer = {
  addr: number
  size: number
  index: number
  count: number
  tintVersion: number
  positionVersion: number
}
type Lit = T.MeshStandardMaterial | T.MeshBasicMaterial | T.MeshLambertMaterial
const noMap = { addr: 0, width: 0, height: 0, levels: 0, version: 0 }
const vec = new T.Vector3()
const sphere = new T.Sphere()
const white = new T.Color()
const mvp = new T.Matrix4()
const model = new T.Matrix4()
const tint = new T.Color()
const emission = new T.Color()
const matrixAddress = 65536
const frame = matrixAddress + 4096
const frameBytes = 2500000 * 4
const z = frame + frameBytes
const shadow = z + frameBytes
const scratch = shadow + 1024 * 1024 * 4
const capacity = 65536
const base = scratch + capacity * 64
const bytes = 128 * 1024 * 1024

export async function cpuRenderer(canvas: HTMLCanvasElement, scene: T.Scene, models: T.Group) {
  async function module(name: string) {
    const response = await fetch(import.meta.env.BASE_URL + 'assets/' + name + '.wasm')
    if (!response.ok) throw new Error('Failed to load ' + name)
    return WebAssembly.instantiate(await response.arrayBuffer())
  }
  // Try SIMD first. Old WebKit and some embedded browsers only support
  // the scalar operations from WebAssembly 1.0.
  const result = await module('raster').catch((error) => {
    if (!(error instanceof WebAssembly.CompileError)) throw error
    return module('raster-basic')
  })
  return new CPUView(result.instance.exports as unknown as Raster, canvas, scene, models)
}

function priority(o: T.Mesh) {
  if (o.name === 'Limestone' || o.name === 'Dome' || o.name === 'Minaret') return 4
  if (o.name === 'Provisions') return 3
  if (o.name.startsWith('Facade')) return 2
  if (o.name === 'Broken kerbs and slabs' || o.name === 'Asphalt') return 1
  return 0
}
class CPUView {
  private buffers = new WeakMap<T.BufferGeometry, Buffer>()
  private textures = new WeakMap<T.Texture, TextureBuffer>()
  private variants = new Map<string, T.BufferGeometry>()
  private ctx: CanvasRenderingContext2D
  private image!: ImageData
  private offscreen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  private next = base
  private transforms: Float32Array
  private view = new T.Frustum()
  private light = false
  private anchor = Infinity
  private facing = 0
  private staticDepth = new Uint8Array(1024 * 1024 * 4)
  private depth: Uint8Array
  private cheap = false
  info = { render: { calls: 0, triangles: 0, frame: 0 } }
  constructor(
    private wasm: Raster,
    canvas: HTMLCanvasElement,
    private scene: T.Scene,
    models: T.Group,
  ) {
    this.ctx = canvas.getContext('2d', { alpha: false })!
    wasm.memory.grow((bytes - wasm.memory.buffer.byteLength) / 65536)
    this.depth = new Uint8Array(wasm.memory.buffer, shadow, this.staticDepth.length)
    this.transforms = new Float32Array(wasm.memory.buffer, matrixAddress, 1024)
    models.traverse((o) => {
      if (o instanceof T.Mesh) this.variants.set(o.name, o.geometry)
    })
  }
  private allocate(n: number) {
    const ptr = this.next
    this.next += n
    if (this.next > bytes) throw new Error('CPU scene exhausted the geometry arena')
    return ptr
  }
  resize(w: number, h: number) {
    if (w * h * 4 > frameBytes) throw new Error('CPU render target too large')
    this.ctx.canvas.width = w
    this.ctx.canvas.height = h
    const data = new Uint8ClampedArray(this.wasm.memory.buffer as ArrayBuffer, frame, w * h * 4)
    this.image = new ImageData(data, w, h)
    this.wasm.configure(w, h, frame, z, shadow, scratch, matrixAddress)
  }
  private texture(map: T.Texture) {
    const prior = this.textures.get(map)
    if (prior && prior.version === map.version) return prior
    const ctx = this.offscreen
    const w = T.MathUtils.ceilPowerOfTwo(map.image.width),
      h = T.MathUtils.ceilPowerOfTwo(map.image.height)
    const levels = Math.min(Math.log2(Math.min(w, h)), 5)
    const addr = prior?.addr ?? this.allocate(Math.ceil((w * h * 4) / 3) * 4)
    let ptr = addr
    ctx.canvas.width = w
    ctx.canvas.height = h
    if (map.flipY) {
      ctx.translate(0, h)
      ctx.scale(1, -1)
    }
    ctx.drawImage(map.image, 0, 0, w, h)
    ctx.resetTransform()
    for (let lod = 0; lod <= levels; lod++) {
      const a = w >> lod,
        b = h >> lod
      if (lod > 0) {
        ctx.globalCompositeOperation = 'copy'
        ctx.drawImage(ctx.canvas, 0, 0, a * 2, b * 2, 0, 0, a, b)
      }
      const src = ctx.getImageData(0, 0, a, b)
      new Uint8Array(this.wasm.memory.buffer, ptr, a * b * 4).set(src.data)
      ptr += a * b * 4
    }
    const tex = { addr, width: w, height: h, levels, version: map.version }
    this.textures.set(map, tex)
    return tex
  }
  private geometry(g: T.BufferGeometry, road: boolean, facade: boolean) {
    const existing = this.buffers.get(g)
    const { position, normal, color, uv, skinIndex, skinWeight } = g.attributes as Record<
      string,
      T.BufferAttribute
    >
    if (existing) {
      // Animated steam and new passengers reuse the GPU attribute streams.
      if (existing.tintVersion !== color?.version || existing.positionVersion !== position.version) {
        const stride = skinWeight ? 19 : 11
        const target = new Float32Array(this.wasm.memory.buffer, existing.addr, existing.size * stride)
        for (let i = 0; i < existing.size; i++) {
          if (color && existing.tintVersion !== color.version)
            for (let j = 0; j < 3; j++) target[i * stride + 8 + j] = Math.sqrt(color.getComponent(i, j))
          if (existing.positionVersion !== position.version)
            for (let j = 0; j < 3; j++) target[i * stride + j] = position.getComponent(i, j)
        }
        existing.tintVersion = color?.version
        existing.positionVersion = position.version
      }
      return existing
    }
    const size = position.count,
      count = g.index?.count ?? size
    if (size + 6 > capacity) throw new Error('Oversized vertex stream')
    const stride = skinWeight ? 19 : 11
    const addr = this.allocate(size * stride * 4),
      index = this.allocate(count * 4)
    const target = new Float32Array(this.wasm.memory.buffer, addr, size * stride)
    const indices = new Uint32Array(this.wasm.memory.buffer, index, count)
    if (g.index) indices.set(g.index.array)
    else for (let i = 0; i < count; i++) indices[i] = i
    if (facade) {
      // The street side of the authored shop kits faces local +Z. Place
      // grilles, siding and mouldings in front of the rear wall in the
      // depth buffer before doing any of its texture or lighting work.
      const order = []
      for (let i = 0; i < count; i += 3) {
        const a = indices[i],
          b = indices[i + 1],
          c = indices[i + 2]
        order.push({ a, b, c, d: position.getZ(a) + position.getZ(b) + position.getZ(c) })
      }
      order.sort((a, b) => b.d - a.d)
      let i = 0
      for (const t of order) {
        indices[i++] = t.a
        indices[i++] = t.b
        indices[i++] = t.c
      }
    }
    for (let i = 0; i < size; i++) {
      const k = i * stride
      target[k] = position.getX(i)
      target[k + 1] = position.getY(i)
      target[k + 2] = position.getZ(i)
      target[k + 3] = normal.getX(i)
      target[k + 4] = normal.getY(i)
      target[k + 5] = normal.getZ(i)
      target[k + 6] = uv?.getX(i) ?? 0
      target[k + 7] = uv?.getY(i) ?? 0
      for (let j = 0; j < 3; j++) {
        const ch = color?.getComponent(i, j) ?? 1
        target[k + 8 + j] = road ? ch : Math.sqrt(ch)
      }
      if (skinWeight)
        for (let j = 0; j < 4; j++) {
          target[k + 11 + j] = skinIndex.getComponent(i, j)
          target[k + 15 + j] = skinWeight.getComponent(i, j)
        }
    }
    const buffer = {
      addr,
      size,
      index,
      count,
      tintVersion: color?.version,
      positionVersion: position.version,
    }
    this.buffers.set(g, buffer)
    return buffer
  }
  private submit(obj: T.Mesh) {
    const mat = obj.material as Lit
    if (!mat.visible) return
    const road = obj.name === 'Asphalt'
    const source = this.cheap ? (this.variants.get(obj.name) ?? obj.geometry) : obj.geometry
    const buf = this.geometry(source, road, obj.name.startsWith('Facade'))
    const first = source.drawRange.start
    const n = Math.min(buf.count - first, source.drawRange.count)
    if (n <= 0) return
    const tex = mat.map && !this.light ? this.texture(mat.map) : noMap
    let flags = mat.side === T.DoubleSide ? 1 : 0
    if (obj instanceof T.SkinnedMesh) {
      obj.skeleton.update()
      this.transforms.set(obj.skeleton.boneMatrices!, 32)
      flags |= 2
    }
    const material = mat instanceof T.MeshBasicMaterial ? 2 : road ? 1 : 0
    const count = obj instanceof T.InstancedMesh ? obj.count : 1
    if (obj instanceof T.InstancedMesh && !source.boundingSphere) source.computeBoundingSphere()
    let submitted = 0
    for (let i = 0; i < count; i++) {
      if (obj instanceof T.InstancedMesh) {
        obj.getMatrixAt(i, model)
        model.premultiply(obj.matrixWorld)
        if (
          !this.light &&
          !this.view.intersectsSphere(sphere.copy(source.boundingSphere!).applyMatrix4(model))
        )
          continue
        if (obj.instanceColor) obj.getColorAt(i, tint)
        else tint.copy(white)
      } else {
        tint.copy(white)
        model.copy(obj.matrixWorld)
      }
      submitted++
      tint.multiply(mat.color)
      if (mat instanceof T.MeshStandardMaterial)
        tint.add(emission.copy(mat.emissive).multiplyScalar(mat.emissiveIntensity))
      this.transforms.set(model.elements, 16)
      this.wasm.mesh(
        buf.addr,
        buf.size,
        buf.index + 4 * first,
        n,
        tex.addr,
        tex.width,
        tex.height,
        tex.levels,
        material,
        flags,
        Math.sqrt(tint.r),
        Math.sqrt(tint.g),
        Math.sqrt(tint.b),
        mat.opacity,
        mat.alphaTest * 255,
        mat instanceof T.MeshStandardMaterial ? mat.metalness : 0,
      )
    }
    this.info.render.calls++
    this.info.render.triangles += (submitted * n) / 3
  }
  render(game: Game, camera: T.PerspectiveCamera, fast: boolean) {
    const { wasm, scene } = this,
      w = this.image.width,
      h = this.image.height
    // Street props never move. Reproject their shadows when the 45 m
    // window shifts, and always draw the moving auto and people anew.
    const facing = Math.sign(Math.cos(game.auto.yaw))
    const invalidate =
      this.cheap !== fast || this.facing !== facing || Math.abs(game.auto.s - this.anchor) > 5.8
    if (invalidate) {
      this.anchor = game.auto.s
      this.facing = facing
    }
    this.cheap = fast
    this.info.render.frame++
    this.info.render.calls = this.info.render.triangles = 0
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    mvp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.view.setFromProjectionMatrix(mvp)
    this.transforms.set(mvp.elements)
    const p = camera.position
    wasm.clear(this.anchor, p.x, p.y, p.z)
    const foreground: T.Mesh[] = [],
      opaque: T.Mesh[] = [],
      transparent: T.Mesh[] = [],
      moving: T.Mesh[] = []
    this.light = true
    scene.traverseVisible((o) => {
      if (!(o instanceof T.Mesh) || !o.material.visible) return
      const prop = (o instanceof T.InstancedMesh && o.name !== 'Wheel') || o.name === 'Awnings'
      if (o.castShadow && o.name !== 'Foliage') {
        if (!prop) moving.push(o)
        else if (invalidate) this.submit(o)
      }
      if (o.frustumCulled && !this.view.intersectsObject(o)) return
      if (o.material.transparent) transparent.push(o)
      else if (!prop && o.parent?.name !== 'Bazaar') foreground.push(o)
      else opaque.push(o)
    })
    if (invalidate) this.staticDepth.set(this.depth)
    else this.depth.set(this.staticDepth)
    for (const o of moving) this.submit(o)
    wasm.mainPass()
    this.light = false
    // A nearby canopy and dashboard occlude most of the street in cockpit view.
    for (const o of foreground) this.submit(o)
    opaque.sort((a, b) => priority(a) - priority(b))
    for (const o of opaque) this.submit(o)
    transparent.sort((a, b) => a.renderOrder - b.renderOrder)
    for (const o of transparent) this.submit(o)
    const direction = camera.getWorldDirection(vec)
    const intensity = Math.max(0, -direction.z)
    const horizon =
      (1 -
        vec.set(0, 0, -1).applyQuaternion(camera.quaternion.clone().invert()).y *
          camera.projectionMatrix.elements[5]) *
      h *
      0.5
    const sun = vec.set(0.216, 0.334, -1).add(camera.position).project(camera)
    wasm.sky((sun.x + 1) * w * 0.5, (1 - sun.y) * h * 0.5, horizon, intensity)
    this.ctx.putImageData(this.image, 0, 0)
  }
}
