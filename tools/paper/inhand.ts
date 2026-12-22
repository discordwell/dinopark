// The printed map in the hands, on the real screen, at any window's size:
//
//   node tools/paper/inhand.ts [--park=compact] [--paper=2] [--size=1280x720] [--looks=far_near:8,5_0.5:15,10] [--ticks=600] [--moment=out|told|later] [--more=&room=1]
//
// The full browser (HAND_CHANNEL), since the headless shell will not hold the pointer. Serves dist/ (made if it is not there). Opens the night at the door, plays its opening to the guard post on
// the step clock, raises the map with M and saves a picture for each look under $OUT: `far` at arm's length, `near:x,y` at
// the face over a site cell, `0.5:x,y` part way. Also prints how long the sheet took to print and draw.
import { existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { TICK_SECONDS } from '../../src/core/data/scale.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { installStepClock } from '../proof/stepClock.ts'
import { momentOf, type Moment } from './moments.ts'

const flag = (name: string, otherwise: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? otherwise
const [width, height] = flag('size', '1280x720').split('x').map(Number) as [number, number]
const [park, paper, more] = [flag('park', 'compact'), flag('paper', '2'), flag('more', '')]
const moment = flag('moment', '')
const looks = flag('looks', 'far_near:8,5').split('_')
const out = resolve(process.env.OUT ?? '.audit/paper')
mkdirSync(out, { recursive: true })
const root = resolve(import.meta.dirname, '../..')
if (!existsSync(join(root, 'dist/index.html'))) await build({ root, logLevel: 'warn' })
const server = await preview({ root, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' })
const base = server.resolvedUrls!.local[0]!
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width, height } })
page.setDefaultTimeout(600_000)
await page.addInitScript(keepPointerInPage)
await page.addInitScript(installStepClock, TICK_SECONDS * 1000)
page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
if (moment !== '') await page.route('**/paper-moment.json', (route) => route.fulfill({ json: momentOf(park, paper === '2b' ? 'b' : 'a', moment as Moment) }))
await page.goto(moment === '' ? `${base}?park=${park}&attack=door&way=map&paper=${paper}${more}` : `${base}?state=paper-moment.json`)
await page.waitForLoadState('networkidle')
// The night is made after its page has loaded, and a click before that meets nothing: click until the view has the pointer.
for (let i = 0; !(await page.evaluate(() => document.pointerLockElement !== null)); i++) {
  if (i > 60) throw new Error('the view did not take the pointer')
  await page.waitForTimeout(500)
  await page.mouse.click(width / 2, height / 2, { delay: 60 })
  await page.evaluate(() => window.__handClock!.settle())
}
const run = (ticks: number): Promise<void> => page.evaluate(([n, unseen]) => window.__handClock!.run(n!, unseen), [ticks, ticks - 1])
await run(Number(flag('ticks', moment === '' ? '600' : '30')))
// The sheet is printed between frames, and the step clock holds the page's frames: asked from here, not by the page's own polling.
for (let i = 0; !(await page.evaluate(() => (window as unknown as { __paperLook?: unknown }).__paperLook !== undefined)); i++) {
  if (i > 600) throw new Error('the sheet was not printed')
  await page.waitForTimeout(500)
}
await page.keyboard.down('m')
await run(2)
await page.keyboard.up('m')
const name = (look: string): string => `${park.replace('+', '-')}-${paper}${moment === '' ? '' : `-${moment}`}-${width}-${look.replace(/[:,]/g, '-')}.png`
let ran = 2
for (const look of looks.filter((l) => l.startsWith('rise:'))) {
  const n = Number(look.split(':')[1])
  await run(n - ran)
  ran = n
  await page.screenshot({ path: join(out, name(look)) })
}
await run(40)
for (const look of looks.filter((l) => !l.startsWith('rise:'))) {
  const [how, where] = look.split(':')
  const [x, y] = (where ?? '15,10').split(',').map(Number) as [number, number]
  await page.evaluate((cell) => (window as unknown as { __paperLook(c: unknown): void }).__paperLook(cell), how === 'far' ? null : { x, y, lean: how === 'near' ? 1 : Number(how) })
  await run(2)
  await page.screenshot({ path: join(out, name(look)) })
  console.log(name(look))
}
await browser.close()
await server.close()
