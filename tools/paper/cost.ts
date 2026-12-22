// What the printed map costs the night in frames a second and in the time its making takes, on the machine it runs on:
//
//   node tools/paper/cost.ts [--park=compact] [--size=1280x720] [--seconds=5]
//
// Opens the same night (tools/paper/moments.ts `out`) with today's map and with the printed one, in real time, and counts
// the frames drawn with the map down, up at arm's length, and (the printed one) at the face. Also the longest task the page
// had while the sheet was made. On a machine without a graphics card these are the software renderer's numbers: read the
// one against the other, not either alone.
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { momentOf } from './moments.ts'

const flag = (name: string, otherwise: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? otherwise
const [width, height] = flag('size', '1280x720').split('x').map(Number) as [number, number]
const seconds = Number(flag('seconds', '5'))
const root = resolve(import.meta.dirname, '../..')
if (!existsSync(join(root, 'dist/index.html'))) await build({ root, logLevel: 'warn' })
const server = await preview({ root, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' })
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
for (const printed of [false, true]) {
  const act = momentOf(flag('park', 'compact'), 'a', 'out')
  const { paper: _paper, ...level } = act.level
  const page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(300_000)
  await page.addInitScript(keepPointerInPage)
  await page.addInitScript(() => {
    const w = window as unknown as { __long: number[]; __frames: number }
    w.__long = []
    w.__frames = 0
    new PerformanceObserver((l) => l.getEntries().forEach((e) => w.__long.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] })
    const count = (): void => {
      w.__frames++
      requestAnimationFrame(count)
    }
    requestAnimationFrame(count)
  })
  await page.route('**/paper-moment.json', (route) => route.fulfill({ json: printed ? act : { ...act, level } }))
  await page.goto(`${server.resolvedUrls!.local[0]!}?state=paper-moment.json`)
  await page.waitForFunction(() => window.__dino?.ready === true)
  if (printed) await page.waitForFunction(() => (window as unknown as { __paperLook?: unknown }).__paperLook !== undefined)
  while (!(await page.evaluate(() => document.pointerLockElement !== null))) {
    await page.mouse.click(width / 2, height / 2, { delay: 60 })
    await page.waitForTimeout(500)
  }
  const long = await page.evaluate(() => (window as unknown as { __long: number[] }).__long.sort((a, b) => b - a).slice(0, 4))
  const rate = async (): Promise<string> => {
    await page.waitForTimeout(1500)
    const from = await page.evaluate(() => [(window as unknown as { __frames: number }).__frames, performance.now()])
    await page.waitForTimeout(seconds * 1000)
    const to = await page.evaluate(() => [(window as unknown as { __frames: number }).__frames, performance.now()])
    return ((1000 * (to[0]! - from[0]!)) / (to[1]! - from[1]!)).toFixed(1)
  }
  const down = await rate()
  await page.keyboard.press('m', { delay: 80 })
  const up = await rate()
  await page.mouse.wheel(0, -100)
  await page.mouse.wheel(0, -100)
  await page.mouse.wheel(0, -100)
  const near = printed ? `, at the face ${await rate()}` : ''
  console.log(`${printed ? 'the printed map' : "today's map"}: frames a second with it down ${down}, up ${up}${near}; longest tasks while loading ${long.join(', ')} ms`)
  await page.close()
}
await browser.close()
await server.close()
