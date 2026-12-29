// Shared by the visual, runtime and production smoke tests.
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer, preview } from 'vite'

export async function serve(production = false) {
  if (process.env.GAME_URL) return { url: process.env.GAME_URL.replace(/\/?$/, '/'), close: async () => {} }
  const local = { port: 0, host: '127.0.0.1' }
  const server = production
    ? await preview({ preview: local, logLevel: 'error' })
    : await createServer({
        server: { ...local, hmr: false, watch: null },
        cacheDir: '.generated/qa-vite',
        logLevel: 'error',
      })
  if (!production) await server.listen()
  const url = server.resolvedUrls.local[0]
  return { url, close: () => server.close() }
}

export async function launch(cpu = false) {
  const executablePath =
    process.env.CHROME_PATH ||
    ['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser'].find(existsSync)
  const flags = cpu ? ['--disable-webgl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  return chromium.launch({ executablePath, headless: true, args: [...flags, '--disable-dev-shm-usage'] })
}

export function watchPage(page, report) {
  page.setDefaultTimeout(60000)
  page.on('pageerror', (e) => report.errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') report.errors.push(m.text())
    if (m.type() === 'warning' && !report.warnings.includes(m.text())) report.warnings.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) report.errors.push(r.url() + ' ' + r.status())
  })
  page.on('requestfailed', (r) => {
    if (!r.url().startsWith('blob:')) report.errors.push(r.url() + ' ' + r.failure()?.errorText)
  })
}

export async function record(name, data) {
  await mkdir('test-results', { recursive: true })
  await writeFile('test-results/' + name + '.json', JSON.stringify(data, null, 2) + '\n')
}
