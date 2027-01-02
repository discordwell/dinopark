// Usage: node tools/look/built-frames.ts <url> <outDir> [seconds] < eyes.txt
// Round eleven, the built world (notes/design/round-11/world-levels.md): opens a night at the test door, lets it run
// `seconds` (default 16: past the guard's post's scene), and photographs it from each eye given on stdin, one a line:
// `name x z yaw [y] [pitch] [wait seconds first]` (yaw 0 faces north, a quarter turn left is 1.571; y 1.65 standing).
// Hands and gun are left out unless BUILT_HELD=1. Prints each frame's draw calls and triangles; with BUILT_TIME=20 also the milliseconds a
// frame takes to draw, over that many, so two nights drawn on one machine compare.
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import type {} from '../../src/contract/hooks.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { installStepClock } from '../proof/stepClock.ts'
import { TICK_HZ, TICK_SECONDS } from '../../src/core/data/scale.ts'

const [url, out = '.audit/built', first = '16'] = process.argv.slice(2)
if (!url) throw new Error('usage: node tools/look/built-frames.ts <url> <outDir> [seconds] < eyes.txt')
mkdirSync(out, { recursive: true })
const eyes = readFileSync(0, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('#')).map((l) => {
  const [name, x, z, yaw, y = '1.65', pitch = '0', wait = '0'] = l.split(/\s+/)
  return { name: name!, eye: { x: Number(x), z: Number(z), y: Number(y), yaw: Number(yaw), pitch: Number(pitch) }, wait: Number(wait) }
})
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
page.setDefaultTimeout(600_000)
await page.addInitScript(keepPointerInPage)
await page.addInitScript(installStepClock, TICK_SECONDS * 1000)
page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
page.on('console', (m) => { if (m.type() === 'error') console.log(`console ${m.text()}`) })
await page.goto(url)
await page.waitForLoadState('networkidle')
await page.evaluate(() => new Promise<void>((done) => requestIdleCallback(() => done())))
const run = (ticks: number) => page.evaluate(([n, unseen]) => window.__handClock!.run(n!, unseen), [ticks, ticks - 1])
// A click before the page has made its view is lost: clicked again until the view holds the pointer.
await run(2)
for (let i = 0; i < 20 && !(await page.evaluate(() => document.pointerLockElement !== null)); i++) {
  await page.waitForTimeout(500)
  await page.mouse.click(640, 400)
  await page.evaluate(() => window.__handClock!.settle())
  await run(2)
}
await run(Math.round(Number(first) * TICK_HZ))
// The map is opened and folded away once, as the night's first line asks, so that line is not in the pictures.
for (const wait of [75, 30]) {
  await page.keyboard.down('m')
  await run(10)
  await page.keyboard.up('m')
  await run(wait)
}
for (const { name, eye, wait } of eyes) {
  await page.evaluate(({ eye: e, held }) => {
    const w = window as unknown as { __fpEye?: unknown; __fpNoHeld?: boolean }
    w.__fpEye = e
    w.__fpNoHeld = !held
  }, { eye, held: process.env.BUILT_HELD === '1' })
  await run(Math.max(2, Math.round(wait * TICK_HZ)))
  await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 86 })
  const cost = await page.evaluate(() => (window as unknown as { __fpCost?: () => { calls: number; triangles: number } }).__fpCost?.() ?? null)
  const frames = Number(process.env.BUILT_TIME ?? 0)
  let ms = ''
  if (frames > 0) {
    const began = performance.now()
    await page.evaluate((n) => window.__handClock!.run(n, 0), frames)
    ms = ` ${((performance.now() - began) / frames).toFixed(0)} ms a frame`
  }
  console.log(`${name} ${cost?.calls} draws ${cost?.triangles} triangles${ms}`)
}
await browser.close()
