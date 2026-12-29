// Assemble the original frame pairs without retouching or reframing them.
// The comparison page reads the same sheet, so it also works over file://.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const angles = [
  ['hero', 'Chase camera'],
  ['cockpit', 'Driver’s view'],
  ['vista', 'Minaret and market'],
  ['wave', 'Passenger and chai stall'],
  ['turn', 'Cornering'],
]
const noto = process.env.NOTO_DIR || '/usr/share/fonts/truetype/noto'
const first = process.argv[2] || 'test-results/pass-1'
const last = process.argv[3] || 'docs/qa/final'
const files = [first, last]
const meta = files.map((f) => JSON.parse(readFileSync(join(f, 'run.json'))).captures)
const args = [
  '-size',
  '2608x4100',
  'xc:#0f1b1b',
  '-gravity',
  'NorthWest',
  '-font',
  join(noto, 'NotoSansDisplay-Bold.ttf'),
]
function label(text, x, y, pt, color) {
  args.push('-fill', color, '-pointsize', String(pt), '-annotate', '+' + x + '+' + y, text)
}
args.push('-fill', '#fdc039', '-draw', 'roundrectangle 16,17 185,87 13,13')
label('MP 04', 36, 20, 45, '#101e1c')
label('Bhopal Auto Wala', 208, 14, 51, '#fffcf3')
label('OLD BHOPAL    /    1280 × 720    /    WEBGL2', 1875, 30, 33, '#acf5d1')
for (const [i, [key, title]] of angles.entries()) {
  const y = 164 + 800 * i
  assert.equal(meta[0][key].stage, meta[1][key].stage, key)
  assert.ok(Math.abs(meta[0][key].s - meta[1][key].s) < 0.002, key)
  for (const col of [0, 1]) {
    const x = 16 + col * 1296
    const src = join(files[col], key + '.png')
    const img = readFileSync(src)
    assert.deepEqual([img.readUInt32BE(16), img.readUInt32BE(20)], [1280, 720])
    label(col ? 'PASS 5' : 'PASS 1', x, y - 53, 31, col ? '#73eebc' : '#ffc441')
    label('0' + (i + 1) + '   /   ' + title, x + 160, y - 57, 35, '#f3f3eb')
    label(meta[col][key].calls + ' draws', x + 1095, y - 51, 27, '#afc7c2')
    args.push(src, '-geometry', '+' + x + '+' + y, '-composite')
  }
}
execFileSync('convert', [...args, '-sampling-factor', '4:4:4', '-quality', '88', 'docs/qa/compare.jpg'])
