import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { views } from './views.ts'

const [pass, ...choices] = process.argv.slice(2)
if (pass !== 'first' && pass !== 'final' && pass !== 'test') throw Error('Use first, final or test')
const dir = pass === 'test' ? '/tmp/art-rooms' : 'docs/art/looks/brochure/rooms/' + pass
await mkdir(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5629, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (err) => {
    console.error(err)
    process.exitCode = 1
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error(msg.text())
      process.exitCode = 1
    }
  })
  await page.goto(server.resolvedUrls!.local[0] + 'look-rooms.html?shoot')
  await page.waitForFunction(() => 'roomPrint' in window, null, { timeout: 90000 })
  for (const name of choices.length ? choices : Object.keys(views)) {
    const { data, costs } = await page.evaluate((v) => window.roomPrint(v), name)
    if (process.exitCode) throw Error('Check shader log')
    await writeFile(dir + '/' + name + '.png', Buffer.from(data.split(',')[1]!, 'base64'))
    console.log(name, costs.length)
  }
} finally {
  await browser.close()
  await server.close()
}
