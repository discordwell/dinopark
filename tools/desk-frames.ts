/**
 * The chair's move on the response screen (`?desk=1`, docs/design/09 section 7.4), frame by frame on a clock the
 * page steps (`&headless=1`): plays the follower in Node to the day of its first siren, feeds that run to the page,
 * runs the day, and shoots the move there, the response screen, the keepers sent at the animal, and the move back.
 *
 *   node tools/desk-frames.ts <seed> <outDir> [url=http://localhost:48771/] [frames=12]
 */
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { sirensOf } from '../src/core/frontback/day.ts'
import { transferSeconds } from '../src/assets/looks/brochure/response/transfer.ts'
import { playFollower } from '../src/core/testing/fbPlay.ts'
import { feedRun } from './fb-drive.ts'

const [seedArg = '16', out = '.audit/desk-frames', base = 'http://localhost:48771/', framesArg = '12'] = process.argv.slice(2)
const seed = Number(seedArg)
const frames = Number(framesArg)
mkdirSync(out, { recursive: true })
const at = playFollower(seed, (f) => f.beat.kind === 'day' && f.beat.t === 0 && sirensOf(f.park).length > 0)

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.on('pageerror', (e) => console.log('pageerror', e.message))
  await page.goto(`${base}?desk=1&headless=1&seed=${seed}`)
  await page.waitForFunction(() => window.__fb !== undefined, null, { timeout: 120_000 })
  await feedRun(page, { seed, steps: at.steps })
  await page.evaluate(() => window.__fb!.runDay())
  type Desk = { phase(): string; state(): { units: { kind: string }[]; tick: number; over: boolean }; order(o: unknown): void }
  const desk = () => (window as unknown as { __desk?: Desk }).__desk
  // The day runs to its siren; the step that sounds it opens the response screen.
  for (let i = 0; i < 400 && !(await page.evaluate(() => (window as unknown as { __desk?: unknown }).__desk !== undefined)); i++) await page.evaluate(() => window.__fb!.step(0.05))
  let n = 0
  const shot = async (label: string): Promise<void> => {
    const path = `${out}/${String(n++).padStart(3, '0')}-${label}.jpg`
    await page.screenshot({ path, type: 'jpeg', quality: 80, timeout: 180_000 })
    console.log(path)
  }
  const step = (s: number) => page.evaluate((x) => window.__fb!.step(x), s)
  // Twelve frames span the move's two seconds, its first and its last frame among them.
  const dt = transferSeconds / (frames - 1)
  for (let i = 0; i < frames; i++) {
    await shot(`there-${((i * dt) as number).toFixed(2)}s`)
    await step(dt)
  }
  for (let i = 0; i < 40 && (await page.evaluate(() => (window as unknown as { __desk: Desk }).__desk.phase())) === 'there'; i++) await step(0.05)
  await shot('response')
  void desk
  await page.evaluate(() => {
    const d = (window as unknown as { __desk: Desk }).__desk
    d.order({ kind: 'evacuate' })
    const keepers = d.state().units.findIndex((u) => u.kind === 'keepers')
    d.order({ kind: 'send', unit: keepers, aim: { animal: 0 } })
  })
  for (let i = 0; i < 600; i++) {
    const phase = await page.evaluate(() => (window as unknown as { __desk: Desk }).__desk.phase())
    if (phase === 'back') break
    if (phase === 'money') {
      await shot('money')
      await step(0.35)
      continue
    }
    await step(0.5)
    if (i % 20 === 0) await shot(`${phase}-${i / 2}s`)
  }
  // The first frame of the move back draws the builder with the answer given; its still is taken after that frame.
  await step(0.0001)
  for (let i = 0; i < frames; i++) {
    await shot(`back-${((i * dt) as number).toFixed(2)}s`)
    await step(dt)
  }
  await step(0.05)
  await shot('builder')
} finally {
  await browser.close()
}
