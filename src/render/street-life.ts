import * as T from 'three'
import { curb, obstacles, random, type Side } from '../street'
import type { Shadows } from './bazaar'
import { type Batches, point, type Surface, up, v } from './geometry'

type Details = Record<'metal' | 'lamps' | 'glow' | 'leaves' | 'stone' | 'cloth', Surface>

export function dressStreet(batches: Batches, surfaces: Details, shadows: Shadows) {
  const { lamps, glow, leaves, stone, cloth, metal } = surfaces
  const rand = random(7601)
  const wire = new T.CylinderGeometry(1, 1, 1, 4, 1, true)
  const trunk = new T.CylinderGeometry(0.55, 1, 1, 6)
  const material = new T.MeshLambertMaterial()
  const bark = new T.MeshLambertMaterial()
  function line(a: T.Vector3, b: T.Vector3, r: number, color: number, wood = false) {
    const direction = b.clone().sub(a)
    const mat = new T.Matrix4().compose(
      a.clone().lerp(b, 0.5),
      new T.Quaternion().setFromUnitVectors(up, direction.clone().normalize()),
      v(r, direction.length() + r * 0.53, r),
    )
    batches.add(
      wood ? 'Branches' : 'Cables',
      wood ? trunk : wire,
      wood ? bark : material,
      mat,
      false,
      color,
      wood ? 108 : 62,
    )
  }
  function sag(a: T.Vector3, b: T.Vector3, t: number, drop: number) {
    const p = a.clone().lerp(b, t)
    p.y -= (drop * (1 - Math.cosh(t - 0.5) / Math.cosh(0.5))) / (1 - 1 / Math.cosh(0.5))
    return p
  }
  function cable(a: T.Vector3, b: T.Vector3, r: number, drop: number, flags = false, lights = false) {
    const count = Math.ceil(a.distanceTo(b) / (flags ? 0.383 : lights ? 0.63 : 1.25))
    const col = [0x251d19, 0x302a26, 0x292220][Math.floor(rand() * 3)]
    for (let i = 0; i < count; i++) {
      const p = sag(a, b, i / count, drop),
        q = sag(a, b, (i + 1) / count, drop)
      line(p, q, r, col)
      if (flags && rand() > 0.094) {
        const tip = p
          .clone()
          .lerp(q, 0.5)
          .add(v(rand() * 0.181, -0.261 - rand() * 0.21, -0.14 + rand() * 0.28))
        const c = [0xcc341c, 0xfbaa14, 0xce3822, 0xffcc46, 0x44806e, 0xcf531b][i % 6]
        cloth.quad(p, p.clone().lerp(q, 0.902), tip, tip.clone().lerp(p, 0.03), c)
      }
      if (lights) {
        line(p, p.clone().add(v(0, -0.141, 0)), 0.012, 0x382e28)
        const lamp = p.clone().add(v(0, -0.174, 0))
        lamps.box(lamp, 0.047, 0.082, 0.049, 0, 0xffebab)
        glow.box(lamp.clone().add(v(0, 0.064, 0)), 0.072, 0.084, 0.084, 0, 0x5b3722)
      }
    }
  }
  for (const side of [-1, 1] as const) {
    const poles = obstacles.filter((o) => o.kind === 'pole' && o.side === side)
    for (const [i, a] of poles.entries()) {
      const b = poles[i + 1]
      if (b)
        for (let j = 0; j < 8; j++) {
          const y = 4.943 + (j % 3) * 0.682
          const p = point(a.x - 0.22 * side * (j % 4), y, a.s)
          const q = point(b.x - 0.22 * side * (j % 4), y + rand() * 0.13, b.s)
          cable(p, q, j > 4 ? 0.013 : 0.021, 0.324 + rand() * 1.24)
        }
      for (let j = 0; j < 3; j++) {
        const s = a.s + rand() * 6.469 - 3.41
        cable(
          point(a.x, 4.3 + 1.38 * rand(), a.s),
          point(curb(s, side) + side * 1.417, 3.614 + rand() * 1.593, s),
          0.019,
          0.57 * rand(),
        )
      }
      const cap = point(a.x - side * 1.166, 3.943, a.s)
      lamps.box(cap, 0.364, 0.035, 0.138, 0, 0xffc078)
      if (side === -1) {
        const offset = a.s + 3.14 * rand()
        for (let j = 0; j < 3; j++) {
          // Keep the middle span open towards the landmark. These
          // service lines hook back to insulators on the left balcony.
          const side = a.s === 63 ? -1 : 1
          const end = point(curb(offset, side) + 1.39 * side, 5.11 + rand() * 2.9, offset)
          if (side < 0) {
            end.y = 4.46 + j * 0.29
            metal.box(end.clone().add(v(-0.064, 0, 0)), 0.312, 0.081, 0.072, 0, 0x472f20)
          }
          cable(point(a.x, 6.36 - 0.54 * j, a.s), end, 0.011 + rand() * 0.008, 0.24 + rand() * 0.86)
        }
      }
    }
  }
  for (const [i, s] of [13, 28, 42, 62, 79, 97, 112].entries()) {
    const drop = 0.67 + rand() * 0.98
    const delta = (i % 2 === 0 ? 1 : -1) * (2.7 + rand() * 2)
    const y = 5.47 + rand() * 1.23
    const a = point(curb(s, -1) - 1.3, y, s),
      b = point(curb(s + delta, 1) + 1.3, y + 0.71, s + delta)
    cable(a, b, 0.012, drop, true)
    if (i % 2 === 0)
      cable(
        a.clone().add(v(0, 0.31, -1.6)),
        b.clone().add(v(0, -0.348, -0.27)),
        0.013,
        drop * 0.83,
        false,
        true,
      )
  }
  // Planters on corbelled terraces. Each fork carries leaf sprays in
  // several planes, including a drooping outer layer and a shaded core.
  function greenery(s: number, side: Side, base: number, spread: number) {
    const x = curb(s, side) + side * 0.919
    const origin = point(x, base, s)
    stone.box(origin.clone().add(v(side * 0.452, -0.49, 0)), 1.94, 0.165, 1.599, 0, 0xdab382)
    stone.box(origin.clone().add(v(0, -0.237, 0)), 0.758, 0.467, 1.162, 0, 0x994e30)
    stone.box(origin, 0.829, 0.113, 1.26, 0, 0xd5874a)
    for (const dz of [-0.55, 0.55]) {
      metal.box(origin.clone().add(v(0.17 * side, -0.589, dz)), 1.3, 0.056, 0.041, 0, 0x382012)
      line(
        origin.clone().add(v(-0.416 * side, -0.58, dz)),
        origin.clone().add(v(0.74 * side, -0.996, dz)),
        0.033,
        0x492e21,
      )
    }
    const crotch = origin.clone().add(v(-0.423 * side, 1.06, 0.09))
    line(origin, crotch, 0.127, 0x443329, true)
    for (let j = 0; j < 9; j++) {
      const theta = j * 2.4
      const arm = crotch
        .clone()
        .add(
          v(-side * spread * (0.58 + 0.406 * Math.cos(theta)), 0.17 + rand() * 1.43, Math.sin(theta) * 1.242),
        )
      const b = crotch
        .clone()
        .lerp(arm, 0.48)
        .add(v(-side * 0.15, rand() * 0.39 - 0.12, 0.08))
      line(crotch, b, 0.068, 0x56432e, true)
      line(b, arm, 0.044, 0x66472c, true)
      for (let k = 0; k < 7; k++) {
        const angle = k * 2.4 + theta
        const dir = v(Math.sin(angle), 1.52 - 0.45 * k + rand() * 0.18, Math.cos(angle)).normalize()
        const axis = v(dir.z, 0, -dir.x)
          .normalize()
          .applyAxisAngle(dir, rand() - 0.5)
        const length = 0.762 + rand() * 0.862
        const tone = new T.Color([0xffeb93, 0xc5ef8d, 0xd2e689, 0xe9fe96][(j + k) % 4]).multiplyScalar(
          1.37 + rand() * 1.37,
        )
        leaves.panel(
          arm.clone().addScaledVector(dir, length * 0.374),
          axis.multiplyScalar(length * 1.34),
          dir.multiplyScalar(length),
          tone,
        )
      }
    }
    for (let i = 0; i < 7; i++) {
      const d = v(-0.35 * side, -0.55 - 0.43 * rand(), rand() - 0.5)
      leaves.panel(
        origin
          .clone()
          .add(v(-side * 0.36, 0, (i - 3) * 0.224))
          .addScaledVector(d, 0.3),
        v(0.28 * side, 0, 0.71),
        d,
        0xcddd88,
      )
    }
  }
  for (const [s, side, y, r] of [
    [8.5, -1, 4.39, 1.2],
    [17.5, 1, 4.383, 1.47],
    [36, -1, 4.36, 0.83],
    [48, 1, 7.34, 0.76],
    [73.5, -1, 4.518, 1.013],
    [89, 1, 4.38, 1.04],
    [107, -1, 5.4, 0.795],
    [116, 1, 5.3, 0.84],
  ] as const) {
    greenery(s, side, y, r)
  }
  for (const o of obstacles)
    if (o.kind === 'crate') {
      const p = point(o.x, 0.84, o.s)
      for (let i = 0; i < 8; i++) {
        const x = p.clone().add(v((rand() - 0.5) * 0.408, 0.103, (rand() - 0.5) * 0.512))
        leaves.panel(x, v(0.466, 0, 0).applyAxisAngle(up, rand() * Math.PI), v(0, 0.616, 0), 0xb5c67c)
      }
      shadows.add(point(o.x, 0.133, o.s), 0.941, 0.85)
    }
}
