// AssemblyScript. Small perspective-correct z-buffer for browsers without
// a WebGL2 context. The caller owns the mesh/texture arena and all offsets.
// Only the bundled Draco assets and application-created geometry enter it.
let width: i32, height: i32
let rgba: usize, zbuf: usize, depth: usize, scratch: usize, matrices: usize
let verts: usize, texels: usize, texW: i32, texH: i32, level: i32, mode: i32
let shadowPass: bool, twoSided: bool, centerS: f32
let opacity: f32, cutoff: f32, metal: f32
let tintR: f32, tintG: f32, tintB: f32
let tx: f32, ty: f32, tz: f32
let drawn: i32
const NEAR: f32 = 0.037
const SIZE: i32 = 1024
const STRIDE: usize = 64

@inline
function F(p: usize, i: usize): f32 {
  return load<f32>(p + (i << 2))
}
@inline
function W(p: usize, i: usize, v: f32): void {
  store<f32>(p + (i << 2), v)
}
@inline
function positive(n: f32): f32 {
  return n > 0 ? n : 0
}
@inline
function norm(n: f32): f32 {
  return n >= 1 ? 1 : positive(n)
}
// Wasm trunc_sat_f32_u already clamps negatives and NaN to zero.
@inline
function byte(v: f32): u32 {
  return min<u32>(u32(v), 255)
}
@inline
function packed(r: f32, g: f32, b: f32): u32 {
  return 0xff000000 | byte(r) | (byte(g) << 8) | (byte(b) << 16)
}
@inline
function dotRow(m: usize, i: usize, x: f32, y: f32, z: f32): f32 {
  return F(m, i) * x + F(m, i + 4) * y + F(m, i + 8) * z
}
@inline
function position(m: usize, i: usize, x: f32, y: f32, z: f32): f32 {
  return dotRow(m, i, x, y, z) + F(m, i + 12)
}

export function configure(
  w: i32,
  h: i32,
  color: usize,
  z: usize,
  shadow: usize,
  space: usize,
  transforms: usize,
): void {
  width = w
  height = h
  rgba = color
  zbuf = z
  depth = shadow
  scratch = space
  matrices = transforms
}
export function clear(s: f32, x: f32, y: f32, z: f32): void {
  centerS = s
  tx = x
  ty = y
  tz = z
  memory.fill(zbuf, 0, width * height * 4)
  memory.fill(depth, 0, SIZE * SIZE * 4)
  shadowPass = true
  drawn = 0
}
export function mainPass(): void {
  shadowPass = false
}
export function count(): i32 {
  return drawn
}

// Mesh data: XYZ, normal, UV, base tint, [four indices, four weights].
// Transforms: projection-view, model, then bone matrices in world space.
function transform(src: usize, dst: usize, skin: bool): bool {
  let px = F(src, 0),
    py = F(src, 1),
    pz = F(src, 2)
  let nx = F(src, 3),
    ny = F(src, 4),
    nz = F(src, 5)
  let x: f32 = 0,
    y: f32 = 0,
    z: f32 = 0,
    a: f32 = 0,
    b: f32 = 0,
    c: f32 = 0
  if (skin) {
    for (let i: usize = 0; i < 4; i++) {
      const weight = F(src, i + 15)
      if (weight <= 0) continue
      const bone = matrices + 128 + (usize(F(src, 11 + i)) << 6)
      x += position(bone, 0, px, py, pz) * weight
      y += position(bone, 1, px, py, pz) * weight
      z += position(bone, 2, px, py, pz) * weight
      if (!shadowPass) {
        a += dotRow(bone, 0, nx, ny, nz) * weight
        b += dotRow(bone, 1, nx, ny, nz) * weight
        c += dotRow(bone, 2, nx, ny, nz) * weight
      }
    }
  } else {
    const model = matrices + 64
    x = position(model, 0, px, py, pz)
    y = position(model, 1, px, py, pz)
    z = position(model, 2, px, py, pz)
    if (!shadowPass) {
      a = dotRow(model, 0, nx, ny, nz)
      b = dotRow(model, 1, nx, ny, nz)
      c = dotRow(model, 2, nx, ny, nz)
    }
  }
  // Parallel sun projection onto the ground plane. Height is the depth key.
  const su = (x - 0.647 * y) * 22.75 + 470
  const sv = (-z - 2.994 * y - centerS) * 22.75 + 512
  if (shadowPass) {
    W(dst, 0, su)
    W(dst, 1, sv)
    W(dst, 2, y)
    return false
  }
  const w = position(matrices, 3, x, y, z)
  // Fold the homogeneous divide into vertex setup. Offscreen vertices
  // behind the near plane must stay homogeneous until clipping.
  const behind = w < NEAR
  const k = behind ? f32(1) : f32(1) / w
  W(dst, 13, behind ? 0 : 1)
  W(dst, 0, (w + position(matrices, 0, x, y, z)) * 0.5 * f32(width) * k)
  W(dst, 1, (w - position(matrices, 1, x, y, z)) * 0.5 * f32(height) * k)
  W(dst, 2, behind ? w : k)
  W(dst, 3, F(src, 6) * k)
  W(dst, 4, F(src, 7) * k)
  W(dst, 5, su * k)
  W(dst, 6, sv * k)
  W(dst, 7, y * k)
  const sc = f32(1) / Mathf.sqrt(a * a + b * b + c * c + 0.000001)
  a *= sc
  b *= sc
  c *= sc
  let direct = positive(a * 0.201 + b * 0.31 - c * 0.929)
  let r = F(src, 8) * tintR,
    g = F(src, 9) * tintG,
    blue = F(src, 10) * tintB
  let spec: f32 = 0
  if (metal > 0.06 || mode == 1) {
    const dx = tx - x,
      dy = ty - y,
      dz = tz - z
    const len = f32(1) / Mathf.sqrt(dx * dx + dy * dy + dz * dz + 0.000001)
    const hx = dx * len + 0.201,
      hy = dy * len + 0.31,
      hz = dz * len - 0.929
    let m = positive((hx * a + hy * b + hz * c) / Mathf.sqrt(hx * hx + hy * hy + hz * hz + 0.000001))
    m *= m
    m *= m
    m *= m
    m *= m
    m *= m
    spec = m * (43 + metal * 311)
    if (mode == 1) {
      const dirt = F(src, 8),
        oil = F(src, 9),
        hole = F(src, 10)
      const tone = f32(1) - oil * 0.47 - hole * 0.23
      r = (f32(0.84) + dirt * 0.388) * tone
      g = (f32(0.831) + dirt * 0.25) * tone
      blue = (f32(0.843) + dirt * 0.11) * tone
      spec = m * (87 + oil * 82)
    }
  }
  const ambient = mode == 2 ? f32(1) : b * 0.115 + 0.732
  W(dst, 8, r * ambient * k)
  W(dst, 9, g * ambient * k)
  W(dst, 10, blue * ambient * k)
  W(dst, 11, mode == 2 ? 0 : direct * k)
  W(dst, 12, spec * k)
  return behind
}

function clip(a: usize, b: usize, out: usize): usize {
  const t = (NEAR - F(a, 2)) / (F(b, 2) - F(a, 2))
  for (let k: usize = 0; k <= 12; k++) W(out, k, F(a, k) + (F(b, k) - F(a, k)) * t)
  W(out, 2, NEAR)
  return out
}

// Pre-divide the varyings once, including clipped vertices.
function project(p: usize): void {
  const k = f32(1) / F(p, 2)
  W(p, 2, k)
  for (let j: usize = 0; j <= 12; j++) if (j != 2) W(p, j, F(p, j) * k)
}

// Four adjacent lanes hold RGB and a lighting coefficient. The same
// source also builds a scalar version for browsers without WebAssembly SIMD.
@inline
function expand(tex: u32): v128 {
  const bytes = i32x4.splat(tex)
  return f32x4.convert_i32x4_s(i32x4.extend_low_i16x8_u(i16x8.extend_low_i8x16_u(bytes)))
}

@inline
function compact(rgb: v128): u32 {
  const a = i32x4.trunc_sat_f32x4_s(rgb)
  const b = i16x8.narrow_i32x4_s(a, a)
  return i32x4.extract_lane(i8x16.narrow_i16x8_u(b, b), 0) | 0xff000000
}
@inline
function lerp4(a: usize, b: usize, c: usize, idx: usize, u0: v128, u1: v128, u2: v128): v128 {
  return f32x4.add(
    f32x4.add(f32x4.mul(v128.load(a + idx), u0), f32x4.mul(v128.load(b + idx), u1)),
    f32x4.mul(v128.load(c + idx), u2),
  )
}

function raster(a: usize, b: usize, c: usize): void {
  let ax = F(a, 0),
    ay = F(a, 1),
    bx = F(b, 0),
    by = F(b, 1),
    cx = F(c, 0),
    cy = F(c, 1)
  const xmax = shadowPass ? SIZE : width,
    ymax = shadowPass ? SIZE : height
  if (
    (ax < 0 && bx < 0 && cx < 0) ||
    (ay < 0 && by < 0 && cy < 0) ||
    (ax >= f32(xmax) && bx >= f32(xmax) && cx >= f32(xmax)) ||
    (ay >= f32(ymax) && by >= f32(ymax) && cy >= f32(ymax))
  )
    return
  let area: f32 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
  if (!shadowPass && !twoSided && area >= 0) return
  if (Mathf.abs(area) < 0.001) return
  // Sort by screen y, then intersect a horizontal span with the two edges.
  if (ay > by) {
    const v = a
    a = b
    b = v
    const x = ax
    ax = bx
    bx = x
    const y = ay
    ay = by
    by = y
  }
  if (by > cy) {
    const v = b
    b = c
    c = v
    const x = bx
    bx = cx
    cx = x
    const y = by
    by = cy
    cy = y
  }
  if (ay > by) {
    const v = a
    a = b
    b = v
    const x = ax
    ax = bx
    bx = x
    const y = ay
    ay = by
    by = y
  }
  const start = max<i32>(0, i32(Mathf.ceil(ay - 0.5)))
  const end = min<i32>(ymax, i32(Mathf.ceil(cy - 0.5)))
  if (start >= end) return
  area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
  const inv = f32(1) / area
  const s1 = (bx - ax) / (by - ay),
    s2 = (cx - ax) / (cy - ay),
    s3 = (cx - bx) / (cy - by)
  const dx1 = (cy - ay) * inv,
    dy1 = (ax - cx) * inv
  const dx2 = (ay - by) * inv,
    dy2 = (bx - ax) * inv
  let texture = texels,
    tw = texW,
    th = texH
  if (!shadowPass && texture && level > 0) {
    const u = F(a, 3) / F(a, 2),
      v = F(a, 4) / F(a, 2)
    let ratio =
      Mathf.abs(
        ((F(b, 3) / F(b, 2) - u) * (F(c, 4) / F(c, 2) - v) -
          (F(c, 3) / F(c, 2) - u) * (F(b, 4) / F(b, 2) - v)) *
          inv,
      ) * f32(tw * th)
    for (let j = 0; j < level && ratio > 3.1; j++) {
      texture += tw * th * 4
      tw >>= 1
      th >>= 1
      ratio *= 0.25
    }
  }
  const zstart = shadowPass ? depth : zbuf
  drawn++
  for (let y = start; y < end; y++) {
    const sy = f32(y) + 0.5
    const x1 = sy < by ? ax + s1 * (sy - ay) : bx + s3 * (sy - by)
    const x2 = ax + s2 * (sy - ay)
    const lo = max<i32>(0, i32(Mathf.ceil((x1 < x2 ? x1 : x2) - 0.5)))
    const hi = min<i32>(xmax, i32(Mathf.ceil((x1 > x2 ? x1 : x2) - 0.5)))
    if (lo >= hi) continue
    let wb = dx1 * (f32(lo) + 0.5 - ax) + dy1 * (sy - ay)
    let wc = dx2 * (f32(lo) + 0.5 - ax) + dy2 * (sy - ay)
    let id: usize = (y * xmax + lo) << 2
    for (let x = lo; x < hi; x++, id += 4, wb += dx1, wc += dx2) {
      const wa = f32(1) - wb - wc
      const iw = wa * F(a, 2) + wb * F(b, 2) + wc * F(c, 2)
      if (iw <= load<f32>(zstart + id)) continue
      if (shadowPass) {
        store<f32>(zstart + id, iw)
        continue
      }
      const w = f32(1) / iw
      const u0 = wa * w,
        u1 = wb * w,
        u2 = wc * w
      let tex: u32 = 0xffffffff
      if (texture) {
        const xtex = i32(Mathf.floor((F(a, 3) * u0 + F(b, 3) * u1 + F(c, 3) * u2) * f32(tw))) & (tw - 1)
        const ytex = i32(Mathf.floor((F(a, 4) * u0 + F(b, 4) * u1 + F(c, 4) * u2) * f32(th))) & (th - 1)
        tex = load<u32>(texture + ((ytex * tw + xtex) << 2))
        if (f32(tex >> 24) < cutoff) continue
      }
      const alpha = opacity * f32(tex >> 24) * 0.003921569
      if (alpha < 0.012) continue
      if (ASC_FEATURE_SIMD) {
        const l0 = f32x4.splat(u0),
          l1 = f32x4.splat(u1),
          l2 = f32x4.splat(u2)
        const diffuse = lerp4(a, b, c, 32, l0, l1, l2)
        let lighting = f32x4.extract_lane(diffuse, 3)
        let shine = F(a, 12) * u0 + F(b, 12) * u1 + F(c, 12) * u2
        if ((lighting > 0.001 || shine > 0.01) && w < 57) {
          const pos = lerp4(a, b, c, 20, l0, l1, l2)
          const sx = i32(f32x4.extract_lane(pos, 0))
          const syi = i32(f32x4.extract_lane(pos, 1))
          const top = f32x4.extract_lane(pos, 2)
          if (
            u32(sx) < u32(SIZE) &&
            u32(syi) < u32(SIZE) &&
            load<f32>(depth + ((sx + syi * SIZE) << 2)) > top + 0.035
          ) {
            lighting *= 0.053
            shine *= 0.022
          }
        }
        const energy = f32x4.add(
          f32x4(1, 0.984, 0.98, 0),
          f32x4.mul(f32x4.splat(lighting), f32x4(1.23, 0.77, 0.27, 0)),
        )
        let rgb = f32x4.add(
          f32x4.mul(f32x4.mul(expand(tex), diffuse), energy),
          f32x4.mul(f32x4.splat(shine), f32x4(1, 0.74, 0.44, 0)),
        )
        const haze = norm((w * w * 0.000156) / (1 + w * w * 0.000128))
        rgb = f32x4.add(rgb, f32x4.mul(f32x4.sub(f32x4(255, 211, 167, 0), rgb), f32x4.splat(haze)))
        if (alpha < 0.994) {
          const prior = expand(load<u32>(rgba + id))
          rgb = f32x4.add(f32x4.mul(rgb, f32x4.splat(alpha)), f32x4.mul(prior, f32x4.splat(f32(1) - alpha)))
        } else store<f32>(zstart + id, iw)
        store<u32>(rgba + id, compact(rgb))
        continue
      }
      let lighting = F(a, 11) * u0 + F(b, 11) * u1 + F(c, 11) * u2
      let shine = F(a, 12) * u0 + F(b, 12) * u1 + F(c, 12) * u2
      if ((lighting > 0.001 || shine > 0.01) && w < 57) {
        const sx = i32(F(a, 5) * u0 + F(b, 5) * u1 + F(c, 5) * u2)
        const syi = i32(F(a, 6) * u0 + F(b, 6) * u1 + F(c, 6) * u2)
        const top = F(a, 7) * u0 + F(b, 7) * u1 + F(c, 7) * u2
        if (
          u32(sx) < u32(SIZE) &&
          u32(syi) < u32(SIZE) &&
          load<f32>(depth + ((sx + syi * SIZE) << 2)) > top + 0.035
        ) {
          lighting *= 0.053
          shine *= 0.022
        }
      }
      let r =
        f32(tex & 255) * (F(a, 8) * u0 + F(b, 8) * u1 + F(c, 8) * u2) * (f32(1) + lighting * 1.23) + shine
      let g =
        f32((tex >> 8) & 255) * (F(a, 9) * u0 + F(b, 9) * u1 + F(c, 9) * u2) * (0.984 + lighting * 0.77) +
        shine * 0.74
      let blue =
        f32((tex >> 16) & 255) * (F(a, 10) * u0 + F(b, 10) * u1 + F(c, 10) * u2) * (0.98 + lighting * 0.27) +
        shine * 0.44
      const haze = norm((w * w * 0.000156) / (1 + w * w * 0.000128))
      r += (f32(255) - r) * haze
      g += (f32(211) - g) * haze
      blue += (f32(167) - blue) * haze
      if (alpha < 0.994) {
        const prior = load<u32>(rgba + id)
        r = r * alpha + f32(prior & 255) * (f32(1) - alpha)
        g = g * alpha + f32((prior >> 8) & 255) * (f32(1) - alpha)
        blue = blue * alpha + f32((prior >> 16) & 255) * (f32(1) - alpha)
      } else store<f32>(zstart + id, iw)
      store<u32>(rgba + id, packed(r, g, blue))
    }
  }
}

function clipped(a: usize, b: usize, c: usize, extra: usize): void {
  const ca = F(a, 13) > 0,
    cb = F(b, 13) > 0,
    cc = F(c, 13) > 0
  if (!ca && !cb && !cc) return
  if (ca && cb && cc) {
    raster(a, b, c)
    return
  }
  // Restore raw homogeneous values for an intersection with a clipped point.
  let count: i32 = 0
  for (let i = 0; i < 3; i++) {
    const p = i == 0 ? a : i == 1 ? b : c
    const q = i == 0 ? b : i == 1 ? c : a
    const inP = i == 0 ? ca : i == 1 ? cb : cc
    const inQ = i == 0 ? cb : i == 1 ? cc : ca
    if (inP) {
      memory.copy(extra + usize(count) * STRIDE, p, STRIDE)
      count++
    }
    if (inP != inQ) {
      const tmp = extra + 4 * STRIDE
      const front = inP ? p : q
      const back = inP ? q : p
      const w = f32(1) / F(front, 2)
      for (let k: usize = 0; k <= 12; k++) W(tmp, k, k == 2 ? w : F(front, k) * w)
      const pt = clip(tmp, back, extra + usize(count) * STRIDE)
      project(pt)
      count++
    }
  }
  raster(extra, extra + STRIDE, extra + 2 * STRIDE)
  if (count == 4) raster(extra, extra + 2 * STRIDE, extra + 3 * STRIDE)
}

export function mesh(
  v: usize,
  vertexCount: i32,
  indices: usize,
  indexCount: i32,
  texture: usize,
  tw: i32,
  th: i32,
  mip: i32,
  shader: i32,
  flags: i32,
  r: f32,
  g: f32,
  b: f32,
  alpha: f32,
  cut: f32,
  m: f32,
): void {
  verts = v
  texels = texture
  texW = tw
  texH = th
  level = mip
  mode = shader
  opacity = alpha
  cutoff = cut
  metal = m
  tintR = r
  tintG = g
  tintB = b
  twoSided = (flags & 1) != 0
  const skin = (flags & 2) != 0,
    step: usize = skin ? 76 : 44
  let needsClip = false
  for (let i = 0; i < vertexCount; i++) {
    const p = scratch + usize(i) * STRIDE
    if (transform(verts + usize(i) * step, p, skin)) needsClip = true
  }
  const extra = scratch + usize(vertexCount) * STRIDE
  for (let j = 0; j < indexCount; j += 3) {
    const ix = indices + (j << 2)
    const a = scratch + load<usize>(ix) * STRIDE
    const b1 = scratch + load<usize>(ix + 4) * STRIDE
    const c = scratch + load<usize>(ix + 8) * STRIDE
    if (!needsClip) raster(a, b1, c)
    else clipped(a, b1, c, extra)
  }
}

export function sky(sunX: f32, sunY: f32, horizon: f32, intensity: f32): void {
  for (let y = 0; y < height; y++) {
    const h = norm(((horizon - f32(y)) * 1.39) / f32(height))
    const dy = (f32(y) - sunY) / f32(height)
    for (let x = 0; x < width; x++) {
      const id: usize = (y * width + x) << 2
      if (load<f32>(zbuf + id) > 0) continue
      const dx = (f32(x) - sunX) / f32(height)
      const d = dx * dx + dy * dy
      const glow = intensity * (1 / (1 + d * 37) + (d < 0.00043 ? 1.8 : 0))
      store<u32>(
        rgba + id,
        packed(255 - 146 * h + 104 * glow, 217 - 67 * h + 54 * glow, 163 + 56 * h + 32 * glow),
      )
    }
  }
}
