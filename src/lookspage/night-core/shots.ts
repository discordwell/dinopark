import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { views } from './views.ts'

const [pass, ...selected] = process.argv.slice(2)
if (pass !== 'test' && pass !== 'final') throw Error('Choose test or final, then optional view prefixes')
const server = await createServer({ server: { host: '127.0.0.1', port: 5357, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  page.on('console', (e) => {
    if (e.type() === 'error') {
      console.error(e.text())
      process.exitCode = 1
    }
  })
  await page.goto(server.resolvedUrls!.local[0] + 'look-night-core.html?shoot')
  await page.waitForFunction(() => 'nightCore' in window)
  const dir = pass === 'final' ? 'docs/art/looks/brochure/night-core/final' : '/tmp/core-shot'
  await mkdir(dir, { recursive: true })
  console.log('view,triangles,calls')
  for (const view of views) {
    if (selected.length && !selected.some((s) => view.key.startsWith(s))) continue
    for (const wide of [false, true]) {
      const { data, triangles, calls } = await page.evaluate(([s, w]) => window.nightCore(s, w), [view, wide] as const)
      const key = view.key + (wide ? '-1440' : '-320')
      await writeFile(dir + '/' + key + '.png', Buffer.from(data.split(',')[1]!, 'base64'))
      console.log([key, triangles, calls].join(','))
    }
  }
} finally {
  await browser.close()
  await server.close()
}
