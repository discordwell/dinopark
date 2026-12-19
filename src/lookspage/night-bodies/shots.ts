import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { filename, views } from './views.ts'

const [pass, ...filter] = process.argv.slice(2)
if (pass !== 'first' && pass !== 'final') throw Error('Use first or final, then optional filename filters')
const dir = 'docs/art/looks/brochure/night-bodies/' + pass
await mkdir(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5496, hmr: false }, logLevel: 'error' })
await server.listen()
try {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage()
    page.on('pageerror', e => { console.error(e); process.exitCode = 1 })
    page.on('console', m => { if (m.type() === 'error') console.error(m.text()) })
    await page.goto(server.resolvedUrls!.local[0] + 'look-night-bodies.html?shoot')
    await page.waitForFunction(() => 'nightStrip' in window, null, { timeout: 90000 })
    for (const v of views) {
      const file = filename(v)
      if (filter.length && !filter.some(f => file.includes(f))) continue
      const data = await page.evaluate(v => window.nightStrip(v), v)
      await writeFile(dir + '/' + file, Buffer.from(data.split(',')[1]!, 'base64'))
      console.log(file)
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
