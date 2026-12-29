import * as THREE from 'three'
import type { Auto } from './auto'
import { angleDiff, center, clamp, length, smooth, width } from './street'

export class CameraRig {
  camera = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, 0.035, 216)
  cockpit = false
  private yaw?: number
  update(a: Auto, dt: number, snap = false) {
    const c = this.camera
    const aspect = (c.aspect = innerWidth / innerHeight)
    const narrow = clamp((1.5 - aspect) / 0.98, 0, 1)
    c.rotation.order = 'YXZ'
    if (this.cockpit) {
      const portrait = clamp((0.91 - aspect) / 0.428, 0, 1)
      const offset = -0.048 - portrait * 0.244
      c.fov = 84 + narrow * 17
      c.position.set(
        a.x + Math.sin(a.yaw) * offset,
        1.213 + a.heave + 0.066 * portrait,
        -a.s - Math.cos(a.yaw) * offset,
      )
      c.rotation.set(-0.217 - 0.045 * portrait + a.pitch * 0.7, -a.yaw, a.roll * 0.7)
      this.yaw = a.yaw
    } else {
      c.fov = 56 + narrow * 9 + Math.abs(a.speed) * 0.4
      if (this.yaw === undefined || snap) this.yaw = a.yaw
      this.yaw += angleDiff(this.yaw, a.yaw) * (1 - Math.exp(-5.8 * dt))
      const yaw = this.yaw
      const off = -2.03 + narrow * 1.59
      const back = 4.57 + narrow * 1.2 + Math.abs(a.speed) * 0.095
      const s = clamp(a.s - Math.cos(yaw) * back - Math.sin(yaw) * off, 0.41, length - 0.41)
      const x = a.x - Math.sin(yaw) * back + Math.cos(yaw) * off
      const half = width(s) - 0.5
      // On tight turns a wall may take away most of the follow distance.
      // Lift into a brief overhead shot to keep the entire auto in frame.
      const eyeX = clamp(x, center(s) - half, center(s) + half)
      const distance = Math.hypot(eyeX - a.x, s - a.s)
      const lift = smooth((back + 0.18 - distance) / 2.463)
      const look = 2.01 * (1 - lift)
      c.position.set(eyeX, 1.23 + narrow * 0.69 + 0.136 * Math.abs(a.speed) + lift * back * 0.864, -s)
      c.lookAt(
        a.x + Math.sin(yaw) * look,
        1.01 + Math.abs(a.speed) * 0.018 - 0.175 * lift,
        -a.s - Math.cos(yaw) * look,
      )
    }
    c.updateProjectionMatrix()
  }
}
