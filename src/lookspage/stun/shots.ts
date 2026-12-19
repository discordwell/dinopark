import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { views } from './views.ts'

const [pass, ...selected] = process.argv.slice(2)
if (pass !== 'test' && pass !== 'final' && pass !== 'first') throw Error('Choose test, first or final and optional view names')
const dir = pass === 'test' ? '/tmp/stun' : 'docs/art/looks/brochure/stun/' + pass
await mkdir(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5369, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.on('pageerror', e => { console.error(e); process.exitCode = 1 })
  await page.goto(server.resolvedUrls!.local[0] + 'look-stun.html?shoot')
  await page.waitForFunction(() => 'stunSheet' in window, null, { timeout: 90000 })
  for (const [name, view] of Object.entries(views)) {
    if (selected.length && !selected.includes(name)) continue
    for (const far of name === 'hands' ? [false] : [false, true]) {
      const data = await page.evaluate(([v, d]) => window.stunSheet(v, d), [view, far] as const)
      await writeFile(dir + '/' + name + (far ? '-rest' : '') + '.png', Buffer.from(data.split(',')[1]!, 'base64'))
    }
    console.log(name)
  }
} finally {
  await browser.close()
  await server.close()
}
