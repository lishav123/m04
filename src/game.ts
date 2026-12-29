import { Auto, neutral, step, type Controls } from './auto'
import {
  angleDiff,
  center,
  clamp,
  curb,
  curbHeight,
  distance,
  footway,
  heading,
  mix,
  smooth,
  type Point,
  type Side,
} from './street'
import { pedestrians, person, type Person } from './pedestrians'

export type Stage = 'pickup' | 'boarding' | 'driving' | 'exiting' | 'turning'
const trips = [
  { pickup: 20, drop: 99, side: -1 as Side, dir: 1, name: 'Moti Chowk' },
  { pickup: 77, drop: 14.5, side: 1 as Side, dir: -1, name: 'Chai Bazaar' },
]
export const ring = { x: 1.98, s: 2.45 }
const boardingTime = 1.48
const parking = { ...neutral, brake: true }

export class Game {
  auto = new Auto()
  people = pedestrians()
  rider!: Person
  stage: Stage = 'pickup'
  cash = 0
  fare = 0
  fuel = 1
  trips = 0
  time = 17 * 60 + 26
  elapsed = 0
  stageTime = 0
  stopped = 0
  private transition = 0
  private turnFrom = { x: 0, s: 0, yaw: 0 }
  private turnAngle = 0
  private entrance!: Point
  private paidDistance = 0
  constructor() {
    this.newRider()
  }
  get trip() {
    return trips[this.trips % trips.length]
  }
  get locked() {
    return this.stage !== 'pickup' && this.stage !== 'driving'
  }
  get target() {
    const { pickup, drop, side } = this.trip
    const s = this.stage === 'pickup' || this.stage === 'boarding' ? pickup : drop
    return { s, x: center(s) + side * 1.1 }
  }
  get inside() {
    const t = this.target,
      a = this.auto
    return ((a.x - t.x) / ring.x) ** 2 + ((a.s - t.s) / ring.s) ** 2 <= 1
  }
  get aligned() {
    return Math.cos(this.auto.yaw - heading(this.target.s)) * this.trip.dir > 0.69
  }
  get past() {
    return (this.auto.s - this.target.s) * this.trip.dir > ring.s
  }
  get distance() {
    return distance(this.target, this.auto)
  }
  get clock() {
    const minutes = Math.floor(this.time)
    return (
      String(Math.floor(minutes / 60) % 12 || 12).padStart(2, '0') +
      ':' +
      String(minutes % 60).padStart(2, '0')
    )
  }
  private setStage(stage: Stage) {
    this.stage = stage
    this.stageTime = this.stopped = 0
  }
  private waitPoint(s: number) {
    return { x: footway(s, this.trip.side, 0.38), s }
  }
  private newRider() {
    this.rider = person(this.waitPoint(this.trip.pickup), (this.trips * 3) % 7, 1, 0.12)
    this.rider.activity = 'Wave'
    this.rider.yaw = this.trip.dir === 1 ? Math.PI - 0.71 : -0.71
    this.fare = this.paidDistance = 0
    this.setStage('pickup')
  }
  recover() {
    if (this.locked) return
    const s = clamp(this.auto.s, 5, 115)
    this.auto.reset(s, center(s) + 0.48 * this.trip.side, heading(s) + (this.trip.dir < 0 ? Math.PI : 0))
    if (!this.fuel) this.fuel = 1
  }
  // Local x runs across the bench, local back points to the engine.
  private cabin(x: number, back: number) {
    const a = this.auto
    return {
      x: a.x + Math.cos(a.yaw) * x - Math.sin(a.yaw) * back,
      s: a.s - Math.sin(a.yaw) * x - Math.cos(a.yaw) * back,
    }
  }
  private beginTransfer() {
    const pickup = this.stage === 'pickup'
    this.setStage(pickup ? 'boarding' : 'exiting')
    this.entrance = this.cabin(-1.084, 0.307)
    this.transition =
      boardingTime + Math.max(0.425, distance(this.entrance, this.waitPoint(this.target.s)) / 1.32)
  }
  private transfer() {
    const boarding = this.stage === 'boarding'
    const a = this.auto,
      p = this.rider
    const remaining = boarding ? this.stageTime : this.transition - this.stageTime
    const walkingTime = this.transition - boardingTime
    const walk = clamp(remaining / walkingTime, 0, 1)
    const enter = clamp((remaining - walkingTime) / boardingTime, 0, 1)
    const from = this.waitPoint(this.target.s),
      door = this.entrance
    const previous = { x: p.x, s: p.s }
    // Duck at the door, set one foot on the running board, then swing
    // the knees towards the front before sliding back onto the bench.
    const across = smooth((enter - 0.298) / 0.484)
    const back = smooth((enter - 0.533) / 0.25)
    const inside = this.cabin(mix(-1.084, -0.13, across), mix(0.307, 0.68, back))
    p.x = mix(from.x, enter > 0 ? inside.x : door.x, walk)
    p.s = mix(from.s, enter > 0 ? inside.s : door.s, walk)
    const edge = (p.x - curb(p.s, this.trip.side)) * this.trip.side
    p.y = curbHeight * smooth((edge + 0.12) / 0.24) * (1 - smooth(enter / 0.18))
    p.seated = enter
    p.speed = distance(p, previous) / step
    p.activity = p.speed > 0.05 && !enter ? 'Walk' : 'Idle'
    const toward = Math.atan2(door.x - from.x, door.s - from.s) + (boarding ? 0 : Math.PI)
    const faceDoor = a.yaw + Math.PI / 2
    const angle =
      toward +
      angleDiff(toward, faceDoor) * smooth((walk - 0.77) / 0.23) -
      (Math.PI / 2) * smooth((enter - 0.666) / 0.221)
    p.yaw += angleDiff(p.yaw, angle) * 0.315
    if (this.stageTime < this.transition) return
    p.speed = 0
    p.activity = 'Idle'
    if (boarding) {
      this.setStage('driving')
      this.fare = 20
      return
    }
    this.cash += this.fare
    this.turnFrom = { x: a.x, s: a.s, yaw: a.yaw }
    this.turnAngle = Math.PI + angleDiff(a.yaw, heading(a.s) + (this.trip.dir < 0 ? Math.PI : 0))
    this.setStage('turning')
  }
  private turn() {
    // Auto-assisted change of direction inside the clear drop bay.
    const t = smooth(this.stageTime / 2.7)
    const { x, s, yaw } = this.turnFrom
    this.auto.reset(s, mix(x, center(s) - this.trip.side * 0.38, smooth(t * 1.5)), yaw + t * this.turnAngle)
    this.rider.yaw += angleDiff(this.rider.yaw, yaw + Math.PI) * 0.09
    if (t >= 1) {
      this.trips++
      this.newRider()
    }
  }
  tick(input: Controls) {
    const a = this.auto
    this.elapsed += step
    this.time = (this.time + step / 9) % (24 * 60)
    this.stageTime += step
    if (this.stage === 'turning') this.turn()
    else {
      const before = { x: a.x, s: a.s }
      a.update(this.locked || !this.fuel ? parking : input)
      const travelled = distance(a, before)
      this.fuel = Math.max(0, this.fuel - travelled * 0.00054)
      if (this.stage === 'driving') {
        const pos = this.cabin(-0.13, 0.68)
        Object.assign(this.rider, pos, { yaw: a.yaw, y: a.heave, seated: 1 })
        this.paidDistance += travelled
        this.fare = 20 + Math.floor(Math.min(this.paidDistance, 120) * 0.32)
      } else if (this.stage === 'pickup') {
        const facing = Math.atan2(a.x - this.rider.x, a.s - this.rider.s)
        this.rider.yaw += angleDiff(this.rider.yaw, facing) * 0.055
      }
      if (this.locked) this.transfer()
      else {
        this.stopped = this.inside && this.aligned && Math.abs(a.speed) < 0.24 ? this.stopped + step : 0
        if (this.stopped > 0.32) this.beginTransfer()
      }
    }
    const all = [...this.people, this.rider]
    for (const walker of this.people) walker.move(step, a, all)
  }
}
