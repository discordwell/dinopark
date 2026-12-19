import { mkdir, writeFile } from 'node:fs/promises'
import { views } from './views.ts'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const [pass, ...selected] = process.argv.slice(2)
const server = await createServer({ server: { host: '127.0.0.1', port: 5386, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: {width: 1280, height: 800} })
  page.on('pageerror', e => { console.error(e); process.exitCode = 1 })
  page.on('console', e => {
    if (e.type() === 'error') { console.error(e.text()); process.exitCode = 1 }
  })
  const url = server.resolvedUrls!.local[0] + 'look-night-far.html'
  if (pass === 'timer') {
    await page.addInitScript(() => {
      const original = CanvasRenderingContext2D.prototype.getImageData
      CanvasRenderingContext2D.prototype.getImageData = function (...args) {
        const start = performance.now()
        const data = original.apply(this, args)
        document.body.dataset.read = String(performance.now() - start)
        return data
      }
    })
    for (let i = 0; i < 7; i++) {
      await page.goto(url + '?timer')
      await page.waitForFunction(() => Number.isFinite(Number(document.title)))
      console.log(await page.evaluate(() => ({ shopMs: Number(document.title), readMs: document.body.dataset.read ?? 'none' })))
    }
  } else {
    if (!pass || !['control', 'first', 'final', 'test'].includes(pass)) throw Error('Choose timer, control, first, final or test')
    const dir = pass === 'test' ? '/tmp/night-far' : 'docs/art/looks/brochure/night-far/' + pass
    await mkdir(dir, { recursive: true })
    await page.goto(url + '?shoot')
    await page.waitForFunction(() => 'nightFar' in window)
    console.log('key,triangles,calls')
    for (const key of selected.length ? selected : views) {
      const { data, triangles, calls } = await page.evaluate(k => window.nightFar(k), key)
      await writeFile(dir + '/' + key + '.png', Buffer.from(data.split(',')[1]!, 'base64'))
      console.log([key, triangles, calls].join(','))
    }
  }
} finally {
  await browser.close()
  await server.close()
}
