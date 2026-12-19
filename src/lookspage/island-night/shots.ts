import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { views } from './views.ts'

const [pass, ...choices] = process.argv.slice(2)
if (pass !== 'first' && pass !== 'final' && pass !== 'test') throw Error('Use first, final or test')
const dir = pass === 'test' ? '/tmp/island-night' : 'docs/art/looks/brochure/island-night/' + pass
await mkdir(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5417, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text())
      process.exitCode = 1
    }
  })
  await page.goto(server.resolvedUrls!.local[0] + 'look-island-night.html?shoot')
  await page.waitForFunction(() => 'islandShot' in window, null, { timeout: 90000 })
  const csv = ['view,triangles,calls,lamps']
  for (const name of choices.length ? choices : views) {
    if (!views.includes(name)) throw Error(name)
    const { data, triangles, calls, lamps } = await page.evaluate((id) => window.islandShot(id), name)
    if (process.exitCode) throw Error('Check WebGL')
    await writeFile(dir + '/' + name + '.png', Buffer.from(data.split(',')[1]!, 'base64'))
    csv.push([name, triangles, calls, lamps].join(','))
    console.log(csv.at(-1))
  }
  if (!choices.length) await writeFile(dir + '/costs.csv', csv.join('\n') + '\n')
} finally {
  await browser.close()
  await server.close()
}
