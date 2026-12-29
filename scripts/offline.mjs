import { build } from 'vite'
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

// Build a separate, single-module edition for browsers opened from disk.
// The Pages build and its cacheable asset files remain independent.
const mime = { glb: 'model/gltf-binary', webp: 'image/webp', wasm: 'application/wasm', svg: 'image/svg+xml' }
const data = async (p) =>
  'data:' + mime[p.split('.').at(-1)] + ';base64,' + (await readFile(p)).toString('base64')
const embedded = {}
for (const file of (await readdir('public/assets')).sort()) {
  if (Object.hasOwn(mime, file.split('.').at(-1)))
    embedded['/m04/assets/' + file] = await data('public/assets/' + file)
}
const entry = 'virtual:offline'
const setup = 'virtual:prepare'
const result = await build({
  configFile: false,
  publicDir: false,
  base: '/m04/',
  plugins: [
    {
      name: 'embedded-assets',
      resolveId(id) {
        if (id === entry || id === setup) return '\0' + id
      },
      load(id) {
        if (id === '\0' + entry) return `import "${setup}";import "/src/main.ts"`
        if (id === '\0' + setup)
          return `import {DefaultLoadingManager} from "three";DefaultLoadingManager.setURLModifier(url=>embedded[url]??url)`
      },
    },
  ],
  build: {
    target: 'es2022',
    write: false,
    assetsInlineLimit: 2500000,
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: { input: entry, output: { inlineDynamicImports: true } },
  },
})
const chunks = result.output.filter((item) => item.type === 'chunk')
const styles = result.output.filter((item) => item.fileName.endsWith('.css'))
assert.equal(chunks.length, 1)
assert.equal(styles.length, 1)
assert.equal(result.output.length, 2)
const notes = (
  await Promise.all(
    (await readdir('public/licenses'))
      .sort()
      .map(async (f) => f + '\n' + (await readFile('public/licenses/' + f, 'utf8'))),
  )
).join('\n\n')
const source = await readFile('index.html', 'utf8')
assert.ok(source.includes('<script type="module" src="/src/main.ts"></script>'))
// The bundle-scoped fetch resolves the CPU rasterizer while leaving Request
// objects and embedded data URLs used by the glTF loader unchanged.
const code = `const embedded=${JSON.stringify(embedded)};
const fetch=(input,options)=>globalThis.fetch(typeof input==='string' ? embedded[input]??input : input,options);
${chunks[0].code}`
const html = source
  .replace('%BASE_URL%auto.svg', await data('public/auto.svg'))
  .replace('</head>', () => '<style>' + styles[0].source + '</style>\n</head>')
  .replace(
    '<script type="module" src="/src/main.ts"></script>',
    () =>
      '<script type="text/plain" id="licenses">' +
      notes.replaceAll('</script', '<\\/script') +
      '</script>\n<script type="module">' +
      code.replaceAll('</script', '<\\/script') +
      '</script>',
  )
assert.ok(Buffer.byteLength(html) < 25_000_000)
await mkdir('test-results', { recursive: true })
await writeFile('test-results/m04.html', html)
console.log('Wrote', Buffer.byteLength(html), 'bytes to test-results/m04.html')
