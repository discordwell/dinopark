import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { views } from './views.ts'

const [pass, ...choices] = process.argv.slice(2)
if (pass !== 'first' && pass !== 'final' && pass !== 'test') throw Error('Use first, final or test')
const dir = pass === 'test' ? '/tmp/art-post-scene' : 'docs/art/looks/brochure/post-scene/' + pass
await mkdir(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5496, hmr: false }, logLevel: 'error' })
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
  await page.goto(server.resolvedUrls!.local[0] + 'look-post-scene.html?shoot')
  await page.waitForFunction(() => 'postScene' in window, null, { timeout: 90000 })
  for (const name of choices.length ? choices : Object.keys(views)) {
    const { data, costs } = await page.evaluate((v) => window.postScene(v), name)
    if (process.exitCode) throw Error('Check shader log')
    await writeFile(dir + '/' + name + '.png', Buffer.from(data.split(',')[1]!, 'base64'))
    const lines = costs.map(({ triangles, calls }, i) => [name, i, triangles, calls].join(','))
    await writeFile(dir + '/' + name + '.csv', ['view,index,triangles,calls', ...lines, ''].join('\n'))
    console.log(name, costs.length)
  }
} finally {
  await browser.close()
  await server.close()
}
