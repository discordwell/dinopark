import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { day, night } from './views.ts'

const [pass = 'test', ...only] = process.argv.slice(2)
// Preserve the historical builder controls and first passes.
if (!['test', 'final', 'control'].includes(pass)) throw Error('Use test, final or control (park lamps)')
const views = pass === 'control' ? night.filter(v => v !== 'turn') : [...day, ...night]
for (const key of only) if (!views.some(v => v === key)) throw Error('Unknown view ' + key)
const dir = pass === 'test' ? 'shots/gate-signs' : 'docs/art/looks/brochure/gate-signs'
await mkdir(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' })
await server.listen()
try {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    page.on('pageerror', error => { console.error(error); process.exitCode = 1 })
    page.on('console', msg => { if (msg.type() === 'error') console.error(msg.text()) })
    const url = server.resolvedUrls!.local[0] + 'look-gate-signs.html'
    for (const view of views) {
      if (only.length && !only.includes(view)) continue
      await page.goto(url + '?shoot=' + view + (pass === 'control' ? '&lamp' : ''))
      const png = await page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL().split(',')[1]!)
      const path = dir + '/' + view + '-' + pass + '.png'
      await writeFile(path, Buffer.from(png, 'base64'))
      console.log(path)
    }
    await page.goto(url)
    for (const pass of ['First pass', 'Final pass']) {
      await page.getByRole('button', { name: pass }).click()
      const count = await page.locator('main img').evaluateAll(async images => {
        await Promise.all(images.map(img => (img as HTMLImageElement).decode()))
        return images.length
      })
      if (count !== 16) throw Error('Incomplete proof for ' + pass)
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
