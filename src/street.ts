// s is distance along the market (+s = world -Z). +x is east, +y is up.
export const length = 120
export const sidewalk = 1.2
export const curbHeight = 0.115
export const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (t: number) => clamp(t, 0, 1) ** 2 * (3 - 2 * clamp(t, 0, 1))
export const approach = (a: number, b: number, rate: number, dt: number) =>
  mix(a, b, 1 - Math.exp(-rate * dt))
export const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export interface Point {
  x: number
  s: number
}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.s - b.s)
export type Side = -1 | 1
export const width = (s: number) => 3.11 + 0.14 * Math.cos((s - 8) / 11) + 0.06 * Math.sin(s / 6)
export const curb = (s: number, side: Side) => center(s) + side * width(s)
export const heading = (s: number) => Math.atan2(center(s + 0.5) - center(s - 0.5), 1)
export const footway = (s: number, side: Side, offset = 0.52) => curb(s, side) + side * offset

// Densify an Overpass way, rotate onto the street axis and soften sharp kinks.
// Keep the map's curvature within the driving envelope of this single block.
type Coordinate = { lat: number; lon: number }
type Osm = {
  elements: (Coordinate & {
    type: string
    id: number
    nodes?: number[]
    geometry?: Coordinate[]
    tags?: Record<string, string>
  })[]
}
export function fromOSM(osm: Osm) {
  if (!Array.isArray(osm.elements)) return
  const nodes = new Map(osm.elements.filter((n) => n.type === 'node').map((n) => [n.id, n]))
  const ways = osm.elements
    .filter((w) => w.type === 'way' && w.tags?.highway)
    .map((w) =>
      (w.geometry ?? w.nodes?.map((n) => nodes.get(n)) ?? [])
        .filter((n): n is Coordinate => !!n && isFinite(n.lat) && isFinite(n.lon))
        .map((n) => ({ x: (n.lon - 77.4017) * 102300, s: (n.lat - 23.2588) * 111200 })),
    )
    .sort(
      (a, b) =>
        Math.min(...a.map((n) => Math.hypot(n.x, n.s))) - Math.min(...b.map((n) => Math.hypot(n.x, n.s))),
    )
  for (const way of ways) {
    const pts: Point[] = []
    let d = 0
    for (let i = 1; i < way.length && pts.length <= length; i++) {
      const a = way[i - 1],
        b = way[i],
        size = distance(a, b)
      while (size && pts.length <= length && pts.length <= d + size) {
        const f = (pts.length - d) / size
        pts.push({ x: mix(a.x, b.x, f), s: mix(a.s, b.s, f) })
      }
      d += size
    }
    if (pts.length <= length) continue
    const p = pts[0],
      q = pts[length],
      span = distance(p, q)
    if (span < 112) continue
    const profile = pts.map((n) => ((n.x - p.x) * (q.s - p.s) - (n.s - p.s) * (q.x - p.x)) / span)
    const scale = Math.min(1, 2.4 / Math.max(...profile.map(Math.abs)))
    const smoothed = profile.map((_, i) => {
      let sum = 0
      for (let k = -10; k <= 10; k++) sum += profile[clamp(i + k, 0, length)] * (11 - Math.abs(k))
      return (sum * scale) / 121
    })
    return (s: number) => {
      const n = clamp(s, 0, length),
        i = Math.min(length - 1, Math.floor(n))
      return mix(smoothed[i], smoothed[i + 1], n - i)
    }
  }
}

const fallback = (s: number) => 1.35 * (1 - Math.cos((s - 6) / 13)) + 0.75 * Math.sin((s - 6) / 19)
const cache =
  import.meta.env?.DEV !== undefined
    ? import.meta.glob<Osm>('../.cloud-cache/osm/old_bhopal.json', { eager: true, import: 'default' })
    : {}
const data = Object.values(cache)[0]
export const center = (data && fromOSM(data)) || fallback

export type Obstacle = Point & {
  kind: 'chai' | 'fruit' | 'pole' | 'crate'
  side: Side
  halfX: number
  halfS: number
}
export const obstacles: Obstacle[] = []
function place(
  kind: Obstacle['kind'],
  side: Side,
  positions: number[],
  offset: number,
  halfX: number,
  halfS: number,
) {
  for (const s of positions) obstacles.push({ kind, side, s, x: footway(s, side, offset), halfX, halfS })
}
place('chai', -1, [5, 23.9, 75], 0.66, 0.72, 1.24)
place('chai', 1, [49, 107], 0.66, 0.72, 1.24)
place('fruit', 1, [10, 34, 84], 0.54, 0.68, 1.12)
place('fruit', -1, [45, 90], 0.54, 0.68, 1.12)
place('pole', -1, [2, 15.5, 31, 47, 63, 78, 92, 111], 0.93, 0.15, 0.15)
place('pole', 1, [6, 18.5, 36, 53, 68, 81, 95, 114], 0.94, 0.15, 0.15)
place('crate', -1, [6.7, 25.6, 43.35, 73.1, 88.2], 0.43, 0.45, 0.44)
place('crate', 1, [11.6, 32.4, 51, 85.6, 108.9], 0.42, 0.45, 0.44)

export function clearance(p: Point, radius: number) {
  const wall = width(p.s) + sidewalk - Math.abs(p.x - center(p.s)) - radius
  let props = Infinity
  for (const o of obstacles) {
    if (Math.abs(o.s - p.s) > 5) continue
    props = Math.min(
      props,
      Math.hypot(Math.max(0, Math.abs(o.x - p.x) - o.halfX), Math.max(0, Math.abs(o.s - p.s) - o.halfS)) -
        radius,
    )
  }
  return { wall, props }
}
