import * as T from 'three'
import { ring, type Game } from '../game'
import { center, heading, smooth } from '../street'
import { Surface, v } from './geometry'

const gold = 0xffae08
const jade = 0x31f492
const edge = 0x382715

/** A slim dark keyline keeps paint legible through the sun's reflection.
 * All bands of an arrow share a mesh and one transparent pass. */
export class Route {
  root = new T.Group()
  private target = new T.Group()
  private chevrons: T.InstancedMesh<T.BufferGeometry, T.MeshBasicMaterial>
  private placement = new T.Object3D()
  private color = new T.Color()
  private shade = new T.Color()
  private line = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    side: T.DoubleSide,
    vertexColors: true,
    forceSinglePass: true,
  })
  private fill = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.14 })
  constructor() {
    const band = new Surface()
    const circle = (i: number, r: number) =>
      v(Math.cos((i * Math.PI) / 48) * r, 0, Math.sin((i * Math.PI) / 48) * r)
    for (let i = 0; i < 96; i++) {
      for (const [l, r, c] of [
        [0.861, 0.89, edge],
        [0.89, 0.972, 0xffffff],
        [0.972, 1, edge],
      ]) {
        band.quad(circle(i, l), circle(i + 1, l), circle(i + 1, r), circle(i, r), c)
      }
      // Keep the boundary flush with the road. A raised overlay in
      // the same transparent pass creates teeth along the near rim.
      if (i % 24 < 2 || i % 24 >= 22)
        band.quad(circle(i, 0.798), circle(i + 1, 0.798), circle(i + 1, 0.861), circle(i, 0.861), 0xffffff)
    }
    const outline = band.build(this.target, 'Stop marker', this.line)
    const fill = new T.Mesh(new T.CircleGeometry(0.865, 72), this.fill)
    fill.rotation.x = -Math.PI / 2
    outline.renderOrder = 3
    fill.renderOrder = 2
    this.target.add(fill)
    this.target.scale.set(ring.x, 1, ring.s)
    this.root.add(this.target)
    const stripe = new Surface()
    for (const side of [-1, 1]) {
      const bandPoint = (x: number, z: number) => v(x * side, 0, z - 0.419 + x * 0.675)
      for (const [a, b, c] of [
        [0, 0.065, edge],
        [0.065, 0.421, 0xffffff],
        [0.421, 0.483, edge],
      ]) {
        stripe.quad(bandPoint(0, a), bandPoint(0.59, a), bandPoint(0.59, b), bandPoint(0, b), c)
      }
      stripe.quad(
        bandPoint(0.59, 0),
        bandPoint(0.619, 0),
        bandPoint(0.619, 0.483),
        bandPoint(0.59, 0.483),
        edge,
      )
    }
    const arrows = (this.chevrons = new T.InstancedMesh(stripe.geometry(), this.line.clone(), 6))
    arrows.renderOrder = 2
    arrows.frustumCulled = false
    arrows.material.opacity = 0.81
    arrows.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.root.add(arrows)
  }
  update(g: Game) {
    // Completing a stop draws the ring inward beneath the auto.
    const finish = g.locked ? smooth(g.stageTime / 0.44) : 0
    this.root.visible = g.stage !== 'turning' && finish < 1
    if (!this.root.visible) return
    const p = g.target,
      dir = g.trip.dir
    const color = this.color.set(g.stage === 'driving' || g.inside ? jade : gold).multiplyScalar(1.32)
    this.target.position.set(p.x, 0.027, -p.s)
    this.target.scale.set(ring.x * (1 - finish * 0.58), 1, ring.s * (1 - finish * 0.58))
    this.line.opacity = 0.94 * (1 - finish)
    this.line.color.copy(color)
    this.fill.color.copy(color)
    this.fill.opacity = (0.175 + 0.053 * Math.sin(g.elapsed * 3.37)) * (1 - finish)
    const forward = (p.s - g.auto.s) * dir
    const advance = (((g.auto.s * dir + 1) % 5) + 5) % 5
    const { chevrons, placement } = this
    chevrons.count = 0
    for (let i = 0; i < 6 && !g.locked; i++) {
      const offset = 5.5 + i * 5 - advance
      if (offset <= 2.5 || offset >= forward - 2.93) continue
      const s = g.auto.s + offset * dir
      placement.position.set(
        center(s) + g.trip.side * (0.49 + 0.61 * smooth(1 - Math.abs(s - p.s) / 18)),
        0.027,
        -s,
      )
      placement.rotation.y = -heading(s) + (dir === 1 ? 0 : Math.PI)
      const approach = smooth((offset - 2.5) / 2.25)
      const pulse = 0.9 + 0.16 * Math.cos(i * 1.13 - g.elapsed * 3)
      placement.scale.set(approach, 1, approach)
      placement.updateMatrix()
      chevrons.setMatrixAt(chevrons.count, placement.matrix)
      chevrons.setColorAt(chevrons.count++, this.shade.copy(color).multiplyScalar((1 - i * 0.047) * pulse))
    }
    chevrons.visible = chevrons.count > 0
    if (chevrons.visible) {
      chevrons.instanceMatrix.needsUpdate = true
      chevrons.instanceColor!.needsUpdate = true
    }
  }
}
