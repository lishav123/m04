import * as T from 'three'

export const up = new T.Vector3(0, 1, 0)
export const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
export const rotation = (theta: number) => new T.Quaternion().setFromAxisAngle(up, theta)
export const point = (x: number, y: number, s: number) => v(x, y, -s)
export const matrix = (p: T.Vector3, theta = 0, scale = v(1, 1, 1)) =>
  new T.Matrix4().compose(p, rotation(theta), scale)
const one = new T.Color(0xffffff)
type Tint = T.Color | string | number

/** Group small, immovable pieces by material. Keep a UV rectangle per quad. */
export class Surface {
  private pos: number[] = []
  private uv: number[] = []
  private col: number[] = []
  private idx: number[] = []
  quad(
    a: T.Vector3,
    b: T.Vector3,
    c: T.Vector3,
    d: T.Vector3,
    tint: Tint = one,
    uv = [0, 0, 1, 1],
    top?: T.Color,
  ) {
    const i = this.pos.length / 3,
      [l, f, r, t] = uv
    const color = tint instanceof T.Color ? tint : new T.Color(tint)
    const other = top || color
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
    this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z)
    this.uv.push(l, f, r, f, r, t, l, t)
    this.col.push(
      color.r,
      color.g,
      color.b,
      color.r,
      color.g,
      color.b,
      other.r,
      other.g,
      other.b,
      other.r,
      other.g,
      other.b,
    )
  }
  panel(
    p: T.Vector3,
    across: T.Vector3,
    vertical: T.Vector3,
    color: Tint = one,
    uv?: number[],
    top?: T.Color,
  ) {
    const a = p.clone().addScaledVector(across, -0.5).addScaledVector(vertical, -0.5)
    const b = a.clone().add(across)
    this.quad(a, b, b.clone().add(vertical), a.clone().add(vertical), color, uv, top)
  }
  box(p: T.Vector3, w: number, h: number, d: number, theta: number, tint: Tint, scale = 0.5) {
    const x = v(w, 0, 0).applyAxisAngle(up, theta),
      z = v(0, 0, d).applyAxisAngle(up, theta),
      y = v(0, h, 0)
    const c = tint instanceof T.Color ? tint : new T.Color(tint)
    const side = c.clone().multiplyScalar(0.78)
    this.panel(p.clone().addScaledVector(z, 0.5), x, y, c, [0, 0, w * scale, h * scale])
    this.panel(p.clone().addScaledVector(z, -0.5), x.clone().negate(), y, c, [0, 0, w * scale, h * scale])
    this.panel(p.clone().addScaledVector(x, -0.5), z, y, side, [0, 0, d * scale, h * scale])
    this.panel(p.clone().addScaledVector(x, 0.5), z.clone().negate(), y, side, [0, 0, d * scale, h * scale])
    this.panel(p.clone().addScaledVector(y, 0.5), x, z.clone().negate(), c, [0, 0, w * scale, d * scale])
    this.panel(p.clone().addScaledVector(y, -0.5), x, z, c.clone().multiplyScalar(0.48), [
      0,
      0,
      w * scale,
      d * scale,
    ])
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    return g
  }
  build(parent: T.Object3D, name: string, material: T.Material, cast = false, receive = true) {
    const mesh = new T.Mesh(this.geometry(), material)
    mesh.name = name
    mesh.castShadow = cast
    mesh.receiveShadow = receive
    parent.add(mesh)
    return mesh
  }
}

/** Compact instance matrices to the current view. Keep offscreen casters
 * near the car in the 45 m shadow window, even when behind the viewer. */
type Placement = { s: number; matrix: T.Matrix4; color: T.Color; bounds: T.Box3 }
export class Batches {
  private frustum = new T.Frustum()
  private projection = new T.Matrix4()
  private hidden: Placement[] = []
  private groups = new Map<
    string,
    {
      mesh: T.InstancedMesh
      items: Placement[]
      near: number
      far: number
      depth: number
      visible: number
    }
  >()
  constructor(private parent: T.Object3D) {}
  add(
    name: string,
    g: T.BufferGeometry,
    m: T.Material,
    mat: T.Matrix4,
    cast: boolean,
    tint: Tint = one,
    far = 200,
    near = 0,
  ) {
    let group = this.groups.get(name)
    if (!group) {
      const mesh = new T.InstancedMesh(g, m, 1)
      mesh.name = name
      mesh.castShadow = cast
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      this.parent.add(mesh)
      group = { mesh, items: [], near, far, depth: 0, visible: 0 }
      this.groups.set(name, group)
    }
    if (!g.boundingBox) g.computeBoundingBox()
    const bounds = g.boundingBox!.clone().applyMatrix4(mat).expandByScalar(0.02)
    group.items.push({ matrix: mat, s: -mat.elements[14], color: new T.Color(tint), bounds })
  }
  instances(name: string) {
    return this.groups.get(name)?.items ?? []
  }
  finish() {
    for (const group of this.groups.values()) {
      const { mesh, items } = group
      // One upload holds a visible prefix and any additional casters.
      // Only shadow rendering needs to visit the latter.
      mesh.onBeforeShadow = () => {
        mesh.count = group.depth
      }
      mesh.onAfterShadow = () => {
        mesh.count = group.visible
      }
      mesh.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(items.length * 16), 16).setUsage(
        T.DynamicDrawUsage,
      )
      mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(items.length * 3), 3).setUsage(
        T.DynamicDrawUsage,
      )
    }
  }
  update(s: number, dir: number, fast: boolean, camera?: T.Camera) {
    if (camera) {
      camera.updateMatrixWorld()
      this.frustum.setFromProjectionMatrix(
        this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )
    }
    for (const group of this.groups.values()) {
      const { mesh, items, near, far } = group
      this.hidden.length = 0
      let i = 0
      for (const item of items) {
        const dist = item.s - s
        if (
          Math.abs(dist) > (fast && far < 120 ? far * 0.64 : far) ||
          Math.abs(dist) < near ||
          dist * dir < (mesh.castShadow && !fast ? -23 : -9)
        )
          continue
        if (camera && !this.frustum.intersectsBox(item.bounds)) {
          if (mesh.castShadow) this.hidden.push(item)
          continue
        }
        mesh.setMatrixAt(i, item.matrix)
        mesh.setColorAt(i++, item.color)
      }
      mesh.count = group.visible = i
      for (const item of this.hidden) mesh.setMatrixAt(i++, item.matrix)
      group.depth = i
      mesh.visible = i > 0
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
    }
  }
}

/**
 * Sort a long street surface into metre bins. Each frame still uses a single
 * draw, now with an index interval that leaves the hidden road behind us out
 * of the vertex shader. The CPU backend reads the very same drawRange.
 */
export class StreetRange {
  private offsets: number[] = []
  constructor(
    private geometry: T.BufferGeometry,
    private reach: number,
    private behind = 13,
  ) {
    const bins = Array.from({ length: 130 }, () => [] as number[])
    const indices = geometry.index!
    const positions = geometry.attributes.position
    for (let i = 0; i < indices.count; i += 3) {
      const a = indices.getX(i),
        b = indices.getX(i + 1),
        c = indices.getX(i + 2)
      const s = -(positions.getZ(a) + positions.getZ(b) + positions.getZ(c)) / 3
      const bin = Math.max(0, Math.min(bins.length - 1, Math.floor(s) + 5))
      bins[bin].push(a, b, c)
    }
    const sorted: number[] = []
    for (const bin of bins) {
      this.offsets.push(sorted.length)
      sorted.push(...bin)
    }
    this.offsets.push(sorted.length)
    geometry.setIndex(sorted)
  }
  update(s: number, dir: number, fast: boolean) {
    const side = Math.abs(dir) < 0.82
    const ahead = fast ? this.reach : 135
    const back = side ? ahead : this.behind
    const start = Math.max(0, Math.floor(s + 5 - (dir > 0 ? back : ahead)))
    const end = Math.min(this.offsets.length - 1, Math.ceil(s + 5 + (dir > 0 ? ahead : back)))
    this.geometry.setDrawRange(this.offsets[start], this.offsets[end] - this.offsets[start])
  }
}
