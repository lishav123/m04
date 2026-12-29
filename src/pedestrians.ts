import {
  angleDiff,
  approach,
  clamp,
  curbHeight,
  distance,
  footway,
  mix,
  obstacles,
  random,
  smooth,
  type Point,
  type Side,
} from './street'

export type Activity = 'Idle' | 'Walk' | 'Wave'
export interface Person extends Point {
  yaw: number
  height: number
  phase: number
  speed: number
  y: number
  activity: Activity
  seated: number
  palette: number
}
export function person(p: Point, palette: number, height: number, phase: number): Person {
  return { ...p, yaw: 0, y: curbHeight, height, phase, speed: 0, activity: 'Idle', seated: 0, palette }
}
export const stride = 1.24

// Offset both rails toward the curb around a utility pole. Carts occupy a
// full bay. Split routes there instead of sending people into the street.
function rail(side: Side) {
  const points: Point[] = []
  for (let i = 0; i <= 240; i++) {
    const s = i / 2
    let margin = 0
    for (const o of obstacles)
      if (o.kind === 'pole' && o.side === side)
        margin = Math.max(margin, smooth(1 - Math.abs(s - o.s) / 2.35))
    points.push({ x: footway(s, side, 0.53 - 0.26 * margin), s })
  }
  return points
}
export const rails = [rail(-1), rail(1)]
function railX(side: Side, s: number) {
  const points = rails[side === 1 ? 1 : 0]
  const i = Math.floor(s * 2)
  return mix(points[i].x, points[i + 1].x, s * 2 - i)
}

export class Walker implements Person {
  x: number
  speed = 0
  y = curbHeight
  seated = 0
  activity: Activity = 'Walk'
  yaw: number
  private offset = 0
  private along = 0
  private pivotDelay = 0
  private wait = 0
  constructor(
    readonly side: Side,
    readonly start: number,
    readonly end: number,
    public s: number,
    private dir: Side,
    readonly pace: number,
    readonly palette: number,
    readonly height: number,
    readonly phase: number,
  ) {
    this.x = railX(side, s)
    this.yaw = dir === 1 ? 0 : Math.PI
  }
  move(dt: number, auto: Point, people: Person[]) {
    const before = { x: this.x, s: this.s }
    const gap = distance(this, auto)
    let shift = 0
    let slow = 1
    for (const other of people) {
      if (this === other) continue
      const d = distance(this, other)
      if (d > 1.8) continue
      shift += this.dir * 0.19 * smooth((1.8 - d) / 1.1)
      if ((other.s - this.s) * this.dir > 0) slow = Math.min(slow, clamp((d - 0.7) / 0.7, 0, 1))
    }
    if (this.wait > 0) this.wait -= dt
    const remaining = this.dir === 1 ? this.end - this.s : this.s - this.start
    if (remaining < 0.035) {
      this.dir = this.dir === 1 ? -1 : 1
      this.wait = 1.1
      this.along = 0
      this.pivotDelay = 0.23
    }
    // Give the driver time to pass. A lateral step must not feed speed
    // back into forward travel, especially when yielding on a bend.
    if (gap < 3.5) this.wait = Math.max(this.wait, 0.45)
    const pause = this.wait > 0
    const velocity = pause ? 0 : this.pace * slow * clamp(remaining * 2.3, 0.14, 1)
    this.along = approach(this.along, velocity, pause ? 20 : 10, dt)
    this.s += this.dir * this.along * dt
    this.s = clamp(this.s, this.start, this.end)
    const base = railX(this.side, this.s)
    const space = (base - footway(this.s, this.side, 0)) * this.side
    const aside = this.side * 0.112 * smooth((4.81 - gap) / 1.33)
    this.offset = approach(
      this.offset,
      clamp((shift + aside) * this.side, -0.17, 0.16) * this.side * smooth((space - 0.29) / 0.2),
      pause ? 13 : 7,
      dt,
    )
    this.x = base + this.offset
    const look = this.s + this.dir * 0.65
    const angle = Math.atan2(railX(this.side, look) - base, look - this.s)
    this.pivotDelay -= dt
    // Allow two or three short steps for a half turn at the end of a rail.
    if (this.pivotDelay <= 0)
      this.yaw += clamp(angleDiff(this.yaw, angle) * (1 - Math.exp(-6.1 * dt)), -4.6 * dt, 4.6 * dt)
    this.speed = distance(this, before) / dt
    this.activity = this.speed > 0.075 ? 'Walk' : 'Idle'
  }
}

export function pedestrians() {
  const rand = random(2404)
  const paths: [Side, number, number, number, Side, number][] = [
    [-1, 8.3, 14.2, 12.8, -1, 0.87],
    [1, 20.1, 30.6, 23.6, -1, 1.1],
    [-1, 27.1, 41.6, 32.5, 1, 0.99],
    [1, 37.7, 46.6, 44, -1, 0.83],
    [-1, 49.4, 70, 61, 1, 1.05],
    [1, 87.5, 104.1, 98.4, -1, 0.94],
  ]
  return paths.map((path, i) => new Walker(...path, i + 1, 0.94 + rand() * 0.12, rand()))
}
