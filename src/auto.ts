import RAPIER from '@dimforge/rapier3d-compat'
import {
  angleDiff,
  approach,
  center,
  clamp,
  curb,
  heading,
  length,
  obstacles,
  sidewalk,
  width,
} from './street'

export const step = 1 / 60
export interface Controls {
  drive: number
  steer: number
  brake: boolean
}
export const neutral: Controls = { drive: 0, steer: 0, brake: false }
export const wheelPoints = [
  [0, -0.97],
  [-0.551, 0.73],
  [0.551, 0.73],
]
export const radius = 0.223

export class Auto {
  world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  body: RAPIER.RigidBody
  vehicle: RAPIER.DynamicRayCastVehicleController
  x = 0
  s = 6
  yaw = 0
  speed = 0
  steer = 0
  roll = 0
  pitch = 0
  heave = 0
  spin = 0
  braking = false
  wheels = [0, 0, 0]

  constructor() {
    const world = this.world
    world.timestep = step
    const fixed = (x: number, y: number, s: number, w: number, h: number, d: number, angle = 0) => {
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
          .setTranslation(x, y, -s)
          .setRotation({ x: 0, y: -Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) })
          .setFriction(0.16),
      )
    }
    fixed(0, -0.25, 60, 28, 0.5, 140)
    for (const s of [0, length]) fixed(center(s), 1, s, 16, 2, 1)
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < length; i += 3) {
        const a = curb(i, side),
          b = curb(i + 3, side)
        const angle = Math.atan2(b - a, 3)
        // The kerb is a high stop for the chassis, leaving a protected walking rail.
        fixed((a + b) / 2 + side * 0.09, 0.22, i + 1.5, 0.18, 0.44, Math.hypot(b - a, 3) + 0.04, angle)
        fixed((a + b) / 2 + side * (sidewalk + 0.14), 2, i + 1.5, 0.28, 4, 3.15, angle)
      }
    }
    for (const o of obstacles) fixed(o.x, 0.86, o.s, 2 * o.halfX, 1.72, 2 * o.halfS)
    // Constrain tipping in the narrow street. Three real suspension rays support
    // a dynamic chassis. Visual roll and dive respond to the measured acceleration.
    this.body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .enabledRotations(false, true, false)
        .setCanSleep(false)
        .setCcdEnabled(true)
        .setAngularDamping(2.1),
    )
    world.createCollider(
      RAPIER.ColliderDesc.roundCuboid(0.565, 0.3, 1.18, 0.075).setMass(380).setFriction(0.08),
      this.body,
    )
    this.vehicle = world.createVehicleController(this.body)
    const v = this.vehicle
    v.indexUpAxis = 1
    v.setIndexForwardAxis = 2
    for (const [i, [x, z]] of wheelPoints.entries()) {
      v.addWheel({ x, y: -0.1, z }, { x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }, 0.215, radius)
      v.setWheelSuspensionStiffness(i, i === 0 ? 84 : 56)
      v.setWheelSuspensionCompression(i, 5.1)
      v.setWheelSuspensionRelaxation(i, 5.6)
      v.setWheelMaxSuspensionTravel(i, 0.12)
      v.setWheelFrictionSlip(i, 2.9)
      v.setWheelSideFrictionStiffness(i, 1)
    }
    this.reset(6, center(6) - 0.6, heading(6))
    world.step()
    for (let i = 0; i < 45; i++) this.update(neutral)
  }
  reset(s: number, x: number, yaw: number) {
    this.x = x
    this.s = s
    this.yaw = yaw
    this.speed = this.steer = this.roll = this.pitch = 0
    this.body.setTranslation({ x, y: 0.493, z: -s }, true)
    this.body.setRotation({ x: 0, y: -Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, true)
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
  }
  update(input: Controls) {
    const v = this.vehicle,
      b = this.body
    const last = this.speed,
      speed = Math.abs(last)
    const opposing = input.drive * last < -0.35
    const brake = (this.braking = input.brake || opposing)
    const throttle = brake ? 0 : input.drive
    const maxSpeed = throttle < 0 ? 3.2 : 8.2
    const engine = throttle * 730 * clamp((maxSpeed - speed) * 0.6, 0, 1)
    const resistance = brake ? 20 : throttle ? 0 : 2.15 + speed * 0.25
    // Self-centre parallel to the lane on release, with a light kerb assist.
    const nearHeading = heading(this.s) + (Math.cos(this.yaw) < 0 ? Math.PI : 0)
    const edge = (this.x - center(this.s)) / width(this.s)
    const assist = clamp(
      angleDiff(this.yaw, nearHeading) * 0.9 - edge ** 3 * 0.24 * Math.sign(Math.cos(this.yaw)),
      -0.35,
      0.35,
    )
    const target = input.steer ? input.steer * (0.57 / (1 + 0.15 * speed)) : assist * Math.sign(last)
    this.steer = approach(this.steer, target, 8, step)
    v.setWheelSteering(0, -this.steer)
    for (let i = 0; i < 3; i++) {
      v.setWheelBrake(i, resistance)
      v.setWheelEngineForce(i, i === 0 ? 0 : engine)
    }
    v.updateVehicle(step)
    this.world.step()
    const { x, y, z } = b.translation()
    this.x = x
    this.s = -z
    const q = b.rotation()
    this.yaw += angleDiff(this.yaw, -2 * Math.atan2(q.y, q.w))
    const vel = b.linvel()
    this.speed = vel.x * Math.sin(this.yaw) - vel.z * Math.cos(this.yaw)
    this.spin += (this.speed * step) / radius
    this.heave = y - 0.493
    this.roll = approach(this.roll, clamp(-b.angvel().y * this.speed * 0.015, -0.085, 0.085), 7, step)
    this.pitch = approach(this.pitch, clamp(((this.speed - last) / step) * 0.006, -0.065, 0.045), 9, step)
    for (let i = 0; i < 3; i++) this.wheels[i] = y - 0.1 - (v.wheelSuspensionLength(i) ?? 0.165)
  }
}
