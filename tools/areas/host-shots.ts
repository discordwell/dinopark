// The hotel manager on the real page (R422), by a mouse: his question, the switch under Build, the bill in the morning and what is said when it is paid, one more resort offered, gone to and
// taken. Every step says what stood on the page; the pictures are for the eye. On a machine with a build:
//   node tools/areas/host-shots.ts OUT [seed 3] [days 12]
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { SAID, answers, letters, openList } from '../onBar.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { MONTH_TICKS, months } from '../../src/core/running/clock.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

const [out = 'shots', seed = '3', days = '12'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const port = 5200 + Math.floor(process.pid % 700)
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
type Page = Window & { __areas: AreasHooks }
let bad = 0
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.addInitScript(keepPointerInPage)
  // Frames that nobody looks at are not drawn (tools/areas/after.ts): the calls that draw do nothing while the page is blind.
  await page.addInitScript(() => {
    const w = window as unknown as { __blind?: boolean }
    w.__blind = true
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'] as const) {
      const was = WebGL2RenderingContext.prototype[k] as (...a: unknown[]) => void
      ;(WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[k] = function (this: WebGL2RenderingContext, ...a: unknown[]) { if (!w.__blind) was.apply(this, a) }
    }
  })
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => { bad++; console.log(`PAGE ERROR ${e.message}`) })
  await page.goto(`http://127.0.0.1:${port}/?areas=1&headless=1&seed=${seed}&days=${days}`)
  await page.waitForFunction(() => '__areas' in window)
  // Whoever gets out meanwhile is brought home at once, or the clock would stand.
  const step = (n: number, s = 0.1): Promise<void> => page.evaluate(([k, each]) => { const g = (window as unknown as Page).__areas; for (let i = 0; i < k!; i++) { g.answer(); g.step(each!) } }, [n, s])
  const text = (sel: string): Promise<string> => page.evaluate((q) => [...document.querySelectorAll<HTMLElement>(q)].filter((e) => e.offsetParent !== null).map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | '), sel)
  const state = (): Promise<string> => page.evaluate(() => { const i = (window as unknown as Page).__areas.isle(); return JSON.stringify({ day: i.day + 1, cashM: Math.round(i.cashM), planes: i.planes, host: i.host, resorts: i.areas.map((a) => a.resorts.length).join() }) })
  const began = Date.now()
  const shot = async (name: string): Promise<void> => {
    await page.evaluate(() => { const w = window as unknown as Page & { __blind?: boolean }; w.__blind = false; w.__areas.step(0.02) })
    await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 70 })
    await page.evaluate(() => { (window as unknown as { __blind?: boolean }).__blind = true })
    console.log(`  [${name}.jpg, ${Math.round((Date.now() - began) / 1000)} s] ${await state()}`)
  }
  const press = async (sel: string): Promise<void> => { const b = (await page.locator(sel).count()) ? await page.locator(sel).first().boundingBox() : null; if (!b) { bad++; return console.log(`NOTHING TO PRESS: ${sel}`) } await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await step(3) }
  /** Steps on till this stands on the page, at most so many seconds of play. */
  const wait = async (sel: string, seconds: number): Promise<boolean> => { for (let i = 0; i < seconds; i++) { if (await text(sel)) return true; await step(5, 0.2) } bad++; console.log(`NEVER CAME: ${sel}`); return false }
  const set = (what: { readonly cashM?: number; readonly planes?: number }): Promise<void> => page.evaluate((w) => { const r = (window as unknown as Page).__areas.run(); const { party: _p, stone: _s, ...isle } = r.isle; r.isle = { ...isle, big: { on: 999, came: null }, ...w } }, what)
  /** To this share of the month, or of the next one. */
  const toShare = (share: number, next_: boolean): Promise<void> => page.evaluate(([to, day, next]) => { const g = (window as unknown as Page).__areas, t = g.run().tick, at = Math.floor(t / day!) * day! + to! + (next ? day! : 0); for (let i = 0; i < 40 && g.run().tick < at; i++) { g.answer(); g.skip(at - g.run().tick) } }, [months(share), MONTH_TICKS, next_ ? 1 : 0])

  await set({ cashM: 400, planes: 2 })
  await page.evaluate(() => (window as unknown as Page).__areas.enter('landing'))
  // What the nurse has to say comes first, each half a day after the last (core/areas/pace.ts).
  let asks = false
  for (let i = 0; i < 600 && !(asks = await page.evaluate(() => (window as unknown as Page).__areas.isle().host?.says === 'asks')); i++) await step(5, 0.2)
  if (asks) {
    console.log(`He asks: ${(await letters(page, () => step(2))).join(' | ')}`)
    await shot('1-asks')
    await answers(page, 'host', 'yes', () => step(2))
    await step(10)
    console.log(`He says: ${await text(SAID)}`)
  }
  await openList(page, 'build', () => step(2))
  console.log(`Under Build: ${await text('.beds')}; the tiles: ${await text('.tools .tile > span:first-of-type')}`)
  await shot('2-build')
  // Small planes, and the next morning.
  await set({ cashM: 400, planes: 0 })
  await toShare(0.12, true)
  await step(20)
  console.log(`Next morning: ${await text(SAID)}; the bills: ${await text('.isle-foot .bills')}`)
  await shot('3-bill')
  await toShare(0.26, false)
  await step(30)
  console.log(`After the bills: ${await text(SAID)}; the bills: ${await text('.isle-foot .bills')}`)
  await shot('4-landed')
  // Beds wanting: some of his resorts go.
  await page.evaluate(() => { const g = (window as unknown as Page).__areas; for (let left = 3; left > 0; left--) { const a = g.isle().areas.find((x) => x.resorts.some((q) => !q.given)); if (a) g.act({ do: 'pullDown', area: a.id, resort: a.resorts.find((q) => !q.given)!.id }) } })
  await set({ cashM: 400, planes: 1 })
  await step(20)
  let offers = false
  for (let i = 0; i < 60 && !offers; i++) { offers = (await letters(page, () => step(2))).some((l) => l.includes('resort')); await step(5, 0.2) }
  if (offers) {
    console.log(`He offers: ${(await letters(page, () => step(2))).join(' | ')}`)
    await shot('5-offers')
    await answers(page, 'resort', 'show', () => step(2))
    await step(25)
    console.log(`Gone there: ${await text('.ar .chip, .room')}`)
    await shot('6-there')
    // The middle of the window is where the view has gone.
    const gold = await page.evaluate(() => { const g = (window as unknown as Page).__areas, v = g.view(); return g.pageOf(v.x, v.z) })
    await page.mouse.move(gold.x + 6, gold.y + 6)
    await step(6)
    console.log(`In the hand: ${await text('.tip')}`)
    await shot('7-hand')
    const was = await state()
    await page.mouse.click(gold.x + 6, gold.y + 6)
    await step(10)
    console.log(`Taken: ${was} to ${await state()}`)
    await shot('8-taken')
  }
  await press('.beds [data-v="no"]')
  console.log(`Taken back: ${await state()}; ${await text(SAID)}; the tiles: ${await text('.tools .tile > span:first-of-type')}`)
  // The old hotel's card (D352), beside the runway.
  await page.evaluate(() => { const g = (window as unknown as Page).__areas; g.enter('landing') })
  await step(20)
  const hotel = await page.evaluate(() => { const g = (window as unknown as Page).__areas, r = g.isle().areas.find((a) => a.id === 'landing')!.resorts.find((q) => q.given)!; return g.pageOf(((r.corner % 30) + 1.5) * 24, 570 + (Math.floor(r.corner / 30) + 1.5) * 24) })
  await page.mouse.click(hotel.x, hotel.y)
  await step(4)
  console.log(`The hotel: ${await text('.ar .card')}`)
  await shot('9-hotel')
  await press('.ar .card [data-a="spotters"]')
  console.log(`Let to people who love planes: ${await text('.ar .card')}`)
  // The lands' names over the whole island (D348): over the whole of a name the press is the land's, and with more animals in it the name stands where it stood.
  await page.keyboard.press('Home')
  await step(30)
  await page.mouse.move(640, 790)
  await step(2)
  await shot('10-names')
  const names = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .chips .area.mine')].map((e) => {
    const b = e.querySelector('.nm')!.getBoundingClientRect(), id = e.dataset.v
    const at = [0.05, 0.5, 0.95].flatMap((x) => [0.06, 0.3, 0.5, 0.7, 0.94].map((y) => document.elementFromPoint(b.left + b.width * x, b.top + b.height * y)?.closest<HTMLElement>('[data-a]')?.dataset))
    return { id, bottom: Math.round(b.bottom), rows: Math.round(((e.querySelector('.ours') as HTMLElement | null)?.offsetHeight ?? 0) / 26), miss: at.filter((d) => d?.a !== 'enter' || d.v !== id).length }
  }))
  console.log(`Names: ${JSON.stringify(names)}`)
  if (names.some((n) => n.miss > 0)) { bad++; console.log('A PRESS ON A NAME IS NOT THE LAND\'S') }
} finally {
  await browser.close()
  server.kill()
}
process.exit(bad ? 1 : 0)
