// Check the actual document and every published asset against this build.
// No credentials or cookies are sent to the public site.
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const base = new URL(process.argv[2])
assert.equal(base.pathname, '/m04/')
assert.equal(base.username + base.password + base.search + base.hash, '')
if (base.hostname !== '127.0.0.1') assert.equal(base.protocol, 'https:')
const dist = resolve(process.argv[3] || 'dist')
const files = (await readdir(dist, { recursive: true, withFileTypes: true })).filter((e) => e.isFile())
const entries = files.map((file) => resolve(file.parentPath, file.name).slice(dist.length + 1))
assert.ok(entries.includes('index.html') && entries.includes('assets/auto.glb'))

async function check(name) {
  const url = new URL(name === 'index.html' ? './' : name, base)
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
    cache: 'no-store',
  })
  if (!response.ok) throw new Error(name + ' returned HTTP ' + response.status)
  const expected = await readFile(resolve(dist, name))
  const bytes = Buffer.from(await response.arrayBuffer())
  if (!expected.equals(bytes)) throw new Error(name + ' differs from the tested build')
  if (name.endsWith('.js')) assert.match(response.headers.get('content-type') || '', /javascript/)
  if (name.endsWith('.wasm')) assert.match(response.headers.get('content-type') || '', /application\/wasm/)
  if (name === 'index.html') assert.match(response.headers.get('content-type') || '', /text\/html/)
}

for (let attempt = 1; ; attempt++) {
  try {
    await check('index.html')
    const assets = entries.filter((name) => name !== 'index.html')
    for (let i = 0; i < assets.length; i += 6) await Promise.all(assets.slice(i, i + 6).map(check))
    console.log('Verified ' + entries.length + ' files at ' + base.href)
    break
  } catch (error) {
    if (attempt === 10) throw error
    console.log('Waiting for Pages to serve this build.', error.message, error.cause?.code || '')
    await delay(12000)
  }
}
