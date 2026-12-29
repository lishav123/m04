// Inspector functions adapted from threejs-game-skills, commit def2d5b.
// Copyright (c) 2026 Majid Manzarpour, MIT. See docs/licenses/threejs-game-skills-MIT.txt.
// The game owns the Playwright session, input, camera and state checks.
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { PNG } from 'pngjs'

const RENDER_BUDGETS = {
  desktop: { calls: 300, triangles: 750_000, geometries: 300, textures: 60 },
  mobile: { calls: 150, triangles: 300_000, geometries: 200, textures: 40 },
}

const round = (value, digits) => Number(value.toFixed(digits))

// Objective pixel statistics used as "Measured Evidence" in the visual
// scorecard. Computed on a coarse luminance grid so cost stays trivial.
function computePixelMetrics(png) {
  const stepX = Math.max(1, Math.floor(png.width / 160))
  const stepY = Math.max(1, Math.floor(png.height / 90))
  const cols = Math.floor(png.width / stepX)
  const rows = Math.floor(png.height / stepY)
  const luminance = new Float64Array(cols * rows)
  const bucketCounts = new Map()
  let samples = 0

  for (let gy = 0; gy < rows; gy += 1) {
    for (let gx = 0; gx < cols; gx += 1) {
      const offset = (gy * stepY * png.width + gx * stepX) * 4
      const r = png.data[offset]
      const g = png.data[offset + 1]
      const b = png.data[offset + 2]
      luminance[gy * cols + gx] = 0.2126 * r + 0.7152 * g + 0.0722 * b
      const key = `${r >> 4},${g >> 4},${b >> 4}`
      bucketCounts.set(key, (bucketCounts.get(key) ?? 0) + 1)
      samples += 1
    }
  }

  const sorted = Array.from(luminance).sort((a, b) => a - b)
  const mean = sorted.reduce((sum, v) => sum + v, 0) / sorted.length
  const p5 = sorted[Math.floor(sorted.length * 0.05)]
  const p95 = sorted[Math.floor(sorted.length * 0.95)]

  let entropy = 0
  let dominant = 0
  for (const count of bucketCounts.values()) {
    const p = count / samples
    entropy -= p * Math.log2(p)
    dominant = Math.max(dominant, count)
  }

  let edges = 0
  let checked = 0
  for (let gy = 0; gy < rows - 1; gy += 1) {
    for (let gx = 0; gx < cols - 1; gx += 1) {
      const i = gy * cols + gx
      const dx = Math.abs(luminance[i] - luminance[i + 1])
      const dy = Math.abs(luminance[i] - luminance[i + cols])
      if (Math.max(dx, dy) > 12) edges += 1
      checked += 1
    }
  }

  return {
    colorBuckets: bucketCounts.size,
    colorEntropyBits: round(entropy, 2),
    edgeDensity: round(edges / checked, 3),
    luminance: {
      mean: round(mean, 1),
      p5: round(p5, 1),
      p95: round(p95, 1),
      contrast: round(p95 - p5, 1),
    },
    dominantColorShare: round(dominant / samples, 3),
    nonBackgroundShare: round(1 - dominant / samples, 3),
  }
}

async function readGpuInfo(page) {
  const info = await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    if (!canvas) return null
    let gl = null
    try {
      gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    } catch {
      gl = null
    }
    if (!gl) return null
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      vendor: debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
    }
  })

  if (!info?.renderer) {
    return { renderer: null, vendor: null, softwareRendered: null }
  }

  return {
    ...info,
    softwareRendered: /swiftshader|llvmpipe|software|basic render/i.test(info.renderer),
  }
}

function checkRenderBudget(renderer, mode) {
  if (!renderer) return null
  const budget = RENDER_BUDGETS[mode]
  const rows = Object.entries(budget).map(([metric, limit]) => {
    const actual = renderer[metric]
    return {
      metric,
      actual: typeof actual === 'number' ? actual : null,
      limit,
      ok: typeof actual === 'number' ? actual <= limit : null,
    }
  })
  return {
    tier: mode,
    note: 'starting-point budget; adjust per game and document overrides',
    rows,
    withinBudget: rows.every((row) => row.ok !== false),
  }
}

function cropImage(png, rect) {
  const clamp = (value, max) => Math.min(max, Math.max(0, Math.round(value)))
  const x0 = clamp(rect.x, png.width)
  const y0 = clamp(rect.y, png.height)
  const width = clamp(rect.x + rect.width, png.width) - x0
  const height = clamp(rect.y + rect.height, png.height) - y0
  const data = Buffer.alloc(Math.max(0, width * height * 4))
  for (let y = 0; y < height; y += 1) {
    const from = ((y0 + y) * png.width + x0) * 4
    png.data.copy(data, y * width * 4, from, from + width * 4)
  }
  return { width, height, data }
}

// One CSS-scale full-page screenshot serves as both the review image and the
// canvas sample: a device-pixel mobile capture costs several times the image
// tokens and screenshot time for no extra evidence at this sampling density.
async function captureCanvas(page, mode, screenshotPath) {
  const layout = await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const box = canvas?.getBoundingClientRect()
    return {
      rect: box
        ? { x: box.left + window.scrollX, y: box.top + window.scrollY, width: box.width, height: box.height }
        : null,
      drawingBuffer: canvas ? { width: canvas.width, height: canvas.height } : null,
      game: window.__THREE_GAME_DIAGNOSTICS__ ?? null,
    }
  })
  await mkdir(path.dirname(screenshotPath), { recursive: true })
  const buffer = await page.screenshot({ path: screenshotPath, fullPage: true, scale: 'css', timeout: 90000 })
  const { rect } = layout
  if (!rect || rect.width < 32 || rect.height < 32) {
    return { ok: false, reason: 'canvas-too-small', rect }
  }

  const png = cropImage(PNG.sync.read(buffer), rect)
  if (png.width < 32 || png.height < 32) return { ok: false, reason: 'canvas-too-small', rect }
  let min = 255
  let max = 0
  let alphaPixels = 0
  const colors = new Set()
  const stride = Math.max(1, Math.floor((png.width * png.height) / 4096))

  for (let pixel = 0; pixel < png.width * png.height; pixel += stride) {
    const offset = pixel * 4
    const r = png.data[offset]
    const g = png.data[offset + 1]
    const b = png.data[offset + 2]
    const a = png.data[offset + 3]
    min = Math.min(min, r, g, b)
    max = Math.max(max, r, g, b)
    if (a > 0) alphaPixels += 1
    colors.add(`${r >> 4},${g >> 4},${b >> 4},${a >> 6}`)
  }

  const variance = max - min
  const ok = alphaPixels > 256 && (variance > 8 || colors.size > 3)
  return {
    ok,
    reason: ok ? 'nonblank' : 'low-variance',
    rect,
    drawingBuffer: layout.drawingBuffer,
    alphaPixels,
    variance,
    colorBuckets: colors.size,
    metrics: computePixelMetrics(png),
    renderBudget: checkRenderBudget(layout.game?.renderer ?? null, mode),
    diagnostics: layout.game,
  }
}

export { checkRenderBudget, computePixelMetrics, captureCanvas, readGpuInfo }
