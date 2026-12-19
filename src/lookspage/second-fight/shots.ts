import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { animals, views, filename, distances } from './views.ts'

const [pass, ...filter] = process.argv.slice(2)
if (pass !== 'first' && pass !== 'final' && pass !== 'test') throw Error('Use first, final or test, then optional filters')
const dir = pass === 'test' ? '/tmp/second-fight' : 'docs/art/looks/brochure/second-fight/' + pass
await mkdir(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5489, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', e => { console.error(e); process.exitCode = 1 })
  page.on('console', m => { if (m.type() === 'error') console.error(m.text()) })
  await page.goto(server.resolvedUrls!.local[0] + 'look-second-fight.html?shoot')
  await page.waitForFunction(() => 'fightStrip' in window, null, { timeout: 90000 })
  for (const a of animals) for (const v of views) for (const d of distances(v)) {
    const file = filename(a, v, d)
    if (filter.length && !filter.some(f => file.includes(f))) continue
    const data = await page.evaluate(([a,v,d]) => window.fightStrip(a,v,d), [a,v,d] as const)
    await writeFile(dir + '/' + file, Buffer.from(data.split(',')[1]!, 'base64'))
    console.log(file)
  }
} finally {
  await browser.close()
  await server.close()
}
