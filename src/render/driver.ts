import { Bone, BufferGeometry, Quaternion, SkinnedMesh, Vector3 } from 'three'
import { up } from './geometry'

/** Analytic two-link solve in vehicle space. The targets rotate around
 * exactly the same steering pivot as the grips, even at full lock. */
export const steeringPivot = -0.54
class Chain {
  private arm: Bone
  private forearm: Bone
  private wrist: Bone
  private parent: Quaternion
  private original: Quaternion[]
  private shoulder: Vector3
  private upper: Vector3
  private lower: Vector3
  private lengths: number[]
  private axis = new Vector3()
  private pole = new Vector3()
  private joint = new Vector3()
  private a = new Quaternion()
  private b = new Quaternion()
  private c = new Quaternion()
  constructor(
    mesh: SkinnedMesh,
    private side: number,
  ) {
    const bones = mesh.skeleton
    const suffix = side > 0 ? 'R' : 'L'
    this.arm = bones.getBoneByName('Arm' + suffix)!
    this.forearm = bones.getBoneByName('Forearm' + suffix)!
    this.wrist = bones.getBoneByName('Hand' + suffix)!
    this.original = [this.arm, this.forearm, this.wrist].map((b) => b.getWorldQuaternion(new Quaternion()))
    this.parent = this.arm.parent!.getWorldQuaternion(new Quaternion()).invert()
    this.shoulder = this.arm.getWorldPosition(new Vector3())
    const elbow = this.forearm.getWorldPosition(new Vector3())
    this.upper = elbow.clone().sub(this.shoulder)
    this.lower = this.wrist.getWorldPosition(new Vector3()).sub(elbow)
    this.lengths = [this.upper.length(), this.lower.length()]
    this.upper.normalize()
    this.lower.normalize()
  }
  update(steer: number) {
    const [u, l] = this.lengths
    const { side, axis, pole, joint, a, b, c } = this
    axis.set(side * 0.31, 0.849, -0.352 - steeringPivot).applyAxisAngle(up, -steer)
    axis.z += steeringPivot
    axis.sub(this.shoulder)
    const d = Math.min(u + l - 0.0001, axis.length())
    axis.normalize()
    pole.set(side * 0.84, -0.82, 0.37)
    pole.addScaledVector(axis, -axis.dot(pole)).normalize()
    const along = (u * u - l * l + d * d) / (2 * d)
    joint
      .copy(axis)
      .multiplyScalar(along)
      .addScaledVector(pole, Math.sqrt(Math.max(0, u * u - along * along)))
    const fore = axis.multiplyScalar(d).sub(joint).normalize()
    a.setFromUnitVectors(this.upper, joint.normalize()).multiply(this.original[0])
    b.setFromUnitVectors(this.lower, fore).multiply(this.original[1])
    c.setFromAxisAngle(up, -steer - side * 0.282).multiply(this.original[2])
    this.arm.quaternion.multiplyQuaternions(this.parent, a)
    this.forearm.quaternion.multiplyQuaternions(a.invert(), b)
    this.wrist.quaternion.multiplyQuaternions(b.invert(), c)
  }
}

export class Driver {
  private arms: Chain[]
  private exterior: BufferGeometry
  private interior: BufferGeometry
  constructor(private mesh: SkinnedMesh) {
    this.arms = [-1, 1].map((side) => new Chain(mesh, side))
    this.exterior = mesh.geometry
    // Bend the driver's fingertips around the rubber cylinders once in
    // bind space. Retain the passenger's open palm for the other clones.
    const { position, normal, skinIndex, skinWeight } = this.exterior.attributes
    const n = new Vector3()
    const inView = new Uint8Array(position.count)
    for (let i = 0; i < position.count; i++) {
      let bone = 0
      for (let j = 1; j < 4; j++)
        if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, bone)) bone = j
      const name = mesh.skeleton.bones[skinIndex.getComponent(i, bone)].name
      if (/^(Hand|Forearm)/.test(name)) inView[i] = 1
      if (name.startsWith('Hand') && position.getY(i) < 0.765) {
        const phi = (0.765 - position.getY(i)) / 0.034
        const depth = 0.034 - 0.022 + position.getZ(i)
        const sn = Math.sin(phi),
          cs = Math.cos(phi)
        position.setY(i, 0.765 - depth * sn)
        position.setZ(i, -0.012 + depth * cs)
        // Transform the original smooth normal by the inverse transpose
        // of this bend. Rebuilding from indices leaves seams at UV splits.
        const ny = (normal.getY(i) * 0.034) / Math.max(depth, 0.005),
          nz = normal.getZ(i)
        n.set(normal.getX(i), ny * cs - nz * sn, ny * sn + nz * cs).normalize()
        normal.setXYZ(i, n.x, n.y, n.z)
      }
    }
    const visible: number[] = []
    const index = this.exterior.index!
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i),
        b = index.getX(i + 1),
        c = index.getX(i + 2)
      if (inView[a] && inView[b] && inView[c]) visible.push(a, b, c)
    }
    // Share the position and weight streams between views. Exclude the head
    // and torso when the camera occupies the driver's seat.
    this.interior = new BufferGeometry()
    for (const [name, attribute] of Object.entries(this.exterior.attributes))
      this.interior.setAttribute(name, attribute)
    this.interior.setIndex(visible)
  }
  update(steer: number, cockpit: boolean, low?: BufferGeometry) {
    this.mesh.geometry = cockpit ? this.interior : (low ?? this.exterior)
    for (const arm of this.arms) arm.update(steer)
  }
}
