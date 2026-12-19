import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { hurtSvg } from '../../game/fp/hurt.ts'
import { HURT_EDGE } from '../../core/data/look.ts'
import { views } from './views.ts'

const dir = 'docs/art/looks/brochure/blood'
const server = await createServer({ server: { host: '127.0.0.1', port: 5394, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  page.on('pageerror', e => { console.error(e); process.exitCode = 1 })
  page.on('console', m => { if (m.type() === 'error') console.error(m.text()) })
  await mkdir(dir, { recursive: true })
  const url = server.resolvedUrls!.local[0] + 'look-blood.html'
  if (process.argv.includes('--night')) {
    const rim = await page.evaluate(async svg => {
      const image = new Image()
      image.src = 'data:image/svg+xml,' + encodeURIComponent(svg)
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 320
      canvas.height = 180
      canvas.getContext('2d')!.drawImage(image, 0, 0, 320, 180)
      return canvas.toDataURL()
    }, hurtSvg(320, 180, HURT_EDGE.wetSeconds))
    await writeFile(dir + '/rim.png', Buffer.from(rim.split(',')[1]!, 'base64'))
    await page.goto(url + '?shoot')
    await page.waitForFunction(() => 'bloodPhoto' in window)
    const exposures = []
    for (const id of views) {
      const scene = await page.evaluate(id => window.bloodPhoto(id), id)
      const hud = await page.screenshot({ omitBackground: true })
      exposures.push([scene, 'data:image/png;base64,' + hud.toString('base64')])
      console.log(id)
    }
    const png = await page.evaluate(async frames => {
      const canvas = document.createElement('canvas')
      canvas.width = 640
      canvas.height = 180 * frames.length
      const ctx = canvas.getContext('2d')!
      ctx.imageSmoothingQuality = 'high'
      for (const [y, pair] of frames.entries()) {
        for (const [x, src] of pair.entries()) {
          const image = new Image()
          image.src = src
          await image.decode()
          ctx.drawImage(image, x * 320, y * 180, 320, 180)
        }
      }
      return canvas.toDataURL()
    }, exposures)
    await writeFile(dir + '/frames.png', Buffer.from(png.split(',')[1]!, 'base64'))
  }
  await page.goto(url + '?print')
  await page.waitForFunction(() => 'bloodPrint' in window)
  const shots = await page.evaluate(() => window.bloodPrint())
  const out = dir + (process.argv.includes('--first') ? '/first' : '/final')
  await mkdir(out, { recursive: true })
  for (const [name, picture] of Object.entries(shots)) {
    await writeFile(out + '/' + name + '.png', Buffer.from(picture.split(',')[1]!, 'base64'))
  }
} finally {
  await browser.close()
  await server.close()
}
