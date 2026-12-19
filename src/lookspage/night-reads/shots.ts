import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { filename, views } from './views.ts'

const [pass, ...filter] = process.argv.slice(2)
if (pass !== 'first' && pass !== 'final') throw Error('Use first or final, then optional filename filters')
const dir = 'docs/art/looks/brochure/night-reads/' + pass
await mkdir(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5576, hmr: false }, logLevel: 'error' })
await server.listen()
try {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage()
    page.on('pageerror', e => { console.error(e); process.exitCode = 1 })
    page.on('console', m => { if (m.type() === 'error') console.error(m.text()) })
    await page.goto(server.resolvedUrls!.local[0] + 'look-night-reads.html?shoot')
    await page.waitForFunction(() => 'readStrip' in window, null, { timeout: 90000 })
    for (const v of views) {
      const file = filename(v)
      if (filter.length && !filter.some(f => file.includes(f))) continue
      const {data, distances} = await page.evaluate(v => window.readStrip(v), v)
      await writeFile(dir + '/' + file, Buffer.from(data.split(',')[1]!, 'base64'))
      if (distances.length) await writeFile(dir + '/' + file.replace('.png', '.json'), JSON.stringify(distances) + '\n')
      console.log(file)
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
