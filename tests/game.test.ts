import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { Game } from '../src/game'
import { neutral } from '../src/auto'
import { center, clearance, fromOSM, width } from '../src/street'
before(async () => {
  await RAPIER.init()
})

test('Overpass nodes and geometry are reoriented onto a continuous lane', () => {
  const geometry = [
    { lat: 23.2588, lon: 77.4017 },
    { lat: 23.2594, lon: 77.40172 },
    { lat: 23.2601, lon: 77.4017 },
  ]
  const way = { type: 'way', id: 4, tags: { highway: 'residential' }, ...geometry[0] }
  const built = fromOSM({ elements: [{ ...way, geometry }] })!
  const nodes = fromOSM({
    elements: [...geometry.map((p, id) => ({ ...p, id, type: 'node' })), { ...way, nodes: [0, 1, 2] }],
  })!
  assert.ok(built(60) > 1)
  assert.equal(built(60), nodes(60))
  assert.equal(fromOSM({ elements: [] }), undefined)
})

test('steering, capped speed, brake, reverse and solid curbs', () => {
  const g = new Game(),
    a = g.auto
  assert.equal(a.vehicle.numWheels(), 3)
  for (let i = 0; i < 270; i++) g.tick({ drive: 1, steer: 0, brake: false })
  assert.ok(a.speed > 7.9 && a.speed < 8.25)
  assert.ok(a.wheels.every((y) => Math.abs(y - 0.223) < 0.005))
  for (let i = 0; i < 90; i++) g.tick({ ...neutral, brake: true })
  assert.ok(Math.abs(a.speed) < 0.05)
  for (let i = 0; i < 120; i++) g.tick({ ...neutral, drive: -1 })
  assert.ok(a.speed < -3)
  g.recover()
  for (let i = 0; i < 400; i++) {
    g.tick({ ...neutral, drive: 1, steer: 1 })
    assert.ok(Math.abs(a.x - center(a.s)) < width(a.s) - 0.5)
  }
  assert.ok(a.yaw > 0.3)
  a.world.free()
})

test('drive two consecutive fares through Rapier on controls alone', () => {
  const g = new Game()
  const stages: string[] = []
  let minWall = Infinity,
    minProp = Infinity
  for (let i = 0; i < 60 * 85 && g.trips < 2; i++) {
    if (stages.at(-1) !== g.stage) stages.push(g.stage)
    const d = (g.target.s - g.auto.s) * g.trip.dir
    const brake = d < g.auto.speed ** 2 / 18 + 0.35
    g.tick({ drive: 1, steer: 0, brake })
    for (const p of [...g.people, g.rider]) {
      const { wall, props } = clearance(p, 0.3)
      minWall = Math.min(minWall, wall)
      minProp = Math.min(minProp, props)
    }
    if (g.stage === 'driving') assert.equal(g.rider.seated, 1)
  }
  console.log({ stages, cash: g.cash, elapsed: g.elapsed, minWall, minProp, stop: g.auto.s, x: g.auto.x })
  assert.ok(minWall > 0 && minProp > 0)
  assert.equal(g.trips, 2)
  assert.deepEqual(
    stages,
    [...Array(2)].flatMap(() => ['pickup', 'boarding', 'driving', 'exiting', 'turning']),
  )
  assert.equal(g.stage, 'pickup')
  assert.ok(g.cash > 80 && g.fuel < 1)
  g.auto.world.free()
})

test('no boarding on a drive-through, no wall or prop hits for 20 seconds', () => {
  const g = new Game()
  let minWall = Infinity,
    minProp = Infinity
  for (let i = 0; i < 1200; i++) {
    g.tick({ drive: 1, steer: 0, brake: i >= 600 })
    for (const p of [...g.people, g.rider]) {
      const { wall, props } = clearance(p, 0.3)
      minWall = Math.min(minWall, wall)
      minProp = Math.min(minProp, props)
    }
  }
  console.log({ samples: 1200 * 7, minWall, minProp })
  assert.ok(minWall > 0 && minProp > 0)
  assert.equal(g.stage, 'pickup')
  assert.ok(g.auto.s > 60)
  g.auto.world.free()
})

test('an overshot pickup is recoverable in reverse without restarting', () => {
  const g = new Game()
  for (let i = 0; i < 360 && g.auto.s < 25; i++) g.tick({ ...neutral, drive: 1 })
  assert.ok(g.past)
  assert.equal(g.stage, 'pickup')
  assert.equal(g.fare, 0)
  for (let i = 0; i < 540 && g.stage === 'pickup'; i++) {
    const brake = g.auto.s < g.target.s + 1
    g.tick({ ...neutral, drive: -1, brake })
  }
  assert.equal(g.stage, 'boarding')
  assert.ok(g.inside)
  for (let i = 0; i < 360 && g.stage === 'boarding'; i++) g.tick(neutral)
  assert.equal(g.stage, 'driving')
  assert.equal(g.fare, 20)
  assert.equal(g.cash, 0)
  g.auto.world.free()
})

test('recovery realigns a stranded driver, refuels only on empty and preserves earnings', () => {
  const g = new Game()
  g.cash = 45
  g.fuel = 0.1
  g.auto.reset(19, center(19) - 0.7, Math.PI)
  for (let i = 0; i < 60; i++) g.tick(neutral)
  assert.ok(g.inside && !g.aligned)
  assert.equal(g.stage, 'pickup')
  const reserve = g.fuel
  g.recover()
  assert.ok(g.aligned)
  assert.equal(g.fuel, reserve)
  g.auto.reset(40, center(40), 0)
  g.fuel = 0
  for (let i = 0; i < 120; i++) g.tick({ ...neutral, drive: 1 })
  assert.ok(Math.abs(g.auto.s - 40) < 0.01)
  g.recover()
  assert.equal(g.fuel, 1)
  assert.equal(g.cash, 45)
  for (let i = 0; i < 120; i++) g.tick({ ...neutral, drive: 1 })
  assert.ok(g.auto.speed > 1 && g.fuel < 1)
  g.auto.world.free()
})
