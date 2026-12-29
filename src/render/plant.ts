import { Matrix4, Quaternion, Vector3, type Bone, type SkinnedMesh } from 'three'
import { smooth } from '../street'

// The walk clip plants precisely on a straight line. When steering around
// a pole or stepping aside, keep the support foot in world space. Solve
// thigh and shin rotations without scaling the mesh or stretching bones.
export class FootPlant {
  private thigh: Bone
  private shin: Bone
  private ankle: Bone
  private held = false
  private modified = false
  private rest = -1
  private firstStep = false
  private previous = new Vector3()
  private hasPosition = false
  private up = new Vector3()
  private contact = new Vector3()
  private shift = new Vector3()
  private old = [new Quaternion(), new Quaternion(), new Quaternion()]
  private hipsInverse = new Matrix4()
  private upper = new Vector3()
  private lower = new Vector3()
  private joint = new Vector3()
  private desired = new Vector3()
  private world = new Vector3()
  private a = new Quaternion()
  private b = new Quaternion()
  private c = new Quaternion()
  private adjust = new Quaternion()

  constructor(
    mesh: SkinnedMesh,
    private side: 'L' | 'R',
  ) {
    this.thigh = mesh.skeleton.getBoneByName('Thigh' + side)!
    this.shin = mesh.skeleton.getBoneByName('Shin' + side)!
    this.ankle = mesh.skeleton.getBoneByName('Foot' + side)!
  }
  // Three's property mixer can skip a write when the source key didn't
  // change. Always restore the last uncorrected pose before advancing it.
  restore() {
    if (!this.modified) return
    this.thigh.quaternion.copy(this.old[0])
    this.shin.quaternion.copy(this.old[1])
    this.ankle.quaternion.copy(this.old[2])
    this.modified = false
  }
  reset() {
    this.rest = -1
    this.held = this.hasPosition = false
    this.shift.setScalar(0)
  }
  apply(time: number, weight: number, dt: number, pelvisDrop = 0) {
    const phase = (time + (this.side === 'R' ? 0.5 : 0)) % 1
    const { thigh, shin, ankle, upper, lower, world, desired, joint, a, b, c } = this
    const hips = thigh.parent!
    hips.updateWorldMatrix(true, false)
    this.old[0].copy(thigh.quaternion)
    this.old[1].copy(shin.quaternion)
    this.old[2].copy(ankle.quaternion)
    a.copy(thigh.quaternion)
    b.multiplyQuaternions(a, shin.quaternion)
    c.multiplyQuaternions(b, ankle.quaternion)
    upper.copy(shin.position).applyQuaternion(a)
    lower.copy(ankle.position).applyQuaternion(b)
    world.copy(thigh.position).add(upper).add(lower).applyMatrix4(hips.matrixWorld)
    // A clip crossfade moves both ankles, even if the walker has stopped.
    // Keep the support foot in contact and let the free foot take a step.
    let lift = 0
    if (weight <= 0.1) {
      // Short alternating steps turn a stationary walker around the planted
      // foot. Each rest interval begins with the last support foot lifting.
      if (this.rest < 0) {
        this.firstStep = phase < 0.5
        this.rest = 0
        this.contact.copy(this.hasPosition ? this.previous : world)
        this.shift.setScalar(0)
      }
      const interval = 0.158
      const side = this.firstStep ? 0 : 1
      const previousStep = Math.floor(this.rest / interval)
      this.rest += dt
      const step = Math.floor(this.rest / interval)
      if (this.hasPosition && previousStep !== step) this.contact.copy(this.previous)
      desired.copy(this.contact)
      if (step % 2 === side) {
        const t = this.rest / interval - step
        const gap = Math.hypot(world.x - this.contact.x, world.z - this.contact.z)
        desired.lerp(world, smooth(t))
        lift = Math.min(0.041, gap * 0.38) * Math.sin(Math.PI * t)
      }
      this.held = false
    } else if (phase < 0.5) {
      if (!this.held) this.contact.copy(this.hasPosition && weight < 0.95 ? this.previous : world)
      this.rest = -1
      this.held = true
      this.shift.subVectors(this.contact, world)
      this.shift.y = 0
      this.shift.clampLength(0, 0.4)
      desired.copy(world).add(this.shift)
    } else {
      this.rest = -1
      this.held = false
      const correction = 1 - smooth((phase - 0.5) / 0.22)
      desired.copy(world).addScaledVector(this.shift, correction)
      lift = pelvisDrop
      if (this.hasPosition && dt > 0) {
        const gap = Math.hypot(this.previous.x - desired.x, this.previous.z - desired.z)
        if (gap > 3.48 * dt) desired.lerp(this.previous, 1 - (3.48 * dt) / gap)
        if (weight < 0.995) lift += Math.min(0.03, gap * 0.7)
      }
    }
    desired.y = world.y + lift
    this.previous.copy(desired)
    this.hasPosition = true
    if (desired.distanceToSquared(world) < 1e-12) return 0
    desired.applyMatrix4(this.hipsInverse.copy(hips.matrixWorld).invert()).sub(thigh.position)
    const u = upper.length(),
      l = lower.length()
    const reach = u + l - 0.0001
    // Preserve the horizontal anchor if the leg would fully extend.
    // Lifting both targets lets sole alignment lower the pelvis to reach.
    let drop = 0
    if (desired.lengthSq() > reach * reach) {
      const up = this.up.set(0, 1, 0).transformDirection(this.hipsInverse)
      const h = desired.dot(up)
      const maxDrop = Math.sqrt(Math.max(0, reach * reach - desired.lengthSq() + h * h))
      drop = -maxDrop - h
      desired.addScaledVector(up, drop)
      drop *= hips.matrixWorld.getMaxScaleOnAxis()
    }
    const d = Math.min(desired.length(), reach)
    const along = (u * u - l * l + d * d) / (2 * d)
    desired.normalize()
    joint
      .set(0, 0, 1)
      .addScaledVector(desired, -desired.z)
      .normalize()
      .multiplyScalar(Math.sqrt(Math.max(0, u * u - along * along)))
      .addScaledVector(desired, along)
    const shinAxis = desired.multiplyScalar(d).sub(joint).normalize()
    a.premultiply(this.adjust.setFromUnitVectors(upper.normalize(), joint.normalize()))
    b.premultiply(this.adjust.setFromUnitVectors(lower.normalize(), shinAxis))
    thigh.quaternion.copy(a)
    shin.quaternion.multiplyQuaternions(a.invert(), b)
    ankle.quaternion.multiplyQuaternions(b.invert(), c)
    this.modified = true
    return drop
  }
}

// Each shoe is rigidly bound to a single foot. Capture its contact rim
// before batching, then project just those few vertices each frame. During
// an Idle/Walk blend a bent upper leg can move the sole below the pavement
// even when both source animations are grounded.
export function soleRims(shoes: SkinnedMesh) {
  const { position, skinIndex } = shoes.geometry.attributes
  const points = new Map<number, Vector3[]>()
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) > 0.02) continue
    const j = skinIndex.getX(i)
    if (!points.has(j)) points.set(j, [])
    points.get(j)!.push(new Vector3().fromBufferAttribute(position, i))
  }
  if (points.size !== 2) throw new Error('Sole contact rims must reference both foot bones')
  const mat = new Matrix4()
  return (mesh: SkinnedMesh) => {
    let bottom = Infinity
    for (const [i, vertices] of points) {
      const bone = mesh.skeleton.bones[i]
      bone.updateWorldMatrix(true, false)
      mat.multiplyMatrices(bone.matrixWorld, mesh.skeleton.boneInverses[i]).multiply(mesh.bindMatrix)
      const m = mat.elements
      for (const v of vertices) bottom = Math.min(bottom, m[1] * v.x + m[5] * v.y + m[9] * v.z + m[13])
    }
    return bottom
  }
}
