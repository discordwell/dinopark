// Usage: node tools/island-latency.ts [--seed=6] [--runs=3] [--frames]
// How long the island's screen takes to answer the hand, on this machine's GL: for each change a player makes (a crate
// taken and dropped, a zone taken, a switch set, animals dropped, a zoom in and out), the time from the hand's event to
// the page's answer (the first frame after it, which paints the page before the canvas), to the first new picture of the
// island, waited out (a pixel read back), and to the last picture of the change (a glide draws several); and the longest
// single frame's work, the most the page stands still. The page runs on the wall clock as a player's does (a glide moves
// only with it). Prints one line a change and run, then each change's worst over the runs.
import type { Page } from 'playwright'
import type { IslandHooks } from '../src/game/island/islandScreen.ts'
import { driveBuild } from './drive.ts'

declare global {
  interface Window { __island?: IslandHooks; __t0?: number }
}

const arg = (name: string, fallback: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback
const seed = Number(arg('seed', '6'))
const runs = Number(arg('runs', '3'))

interface Took {
  readonly change: string
  /** The first frame's end after the event: the screen's own answer (an edge, a number, a ticket) is up. */
  readonly answered: number
  /** The first new picture of the island after it, or null when the change needed none. */
  readonly first: number | null
  /** The last new picture of the change (a glide or a crate opening draws several). */
  readonly settled: number | null
  /** The longest frame's work after it: the most the page stood still. */
  readonly frame: number
  readonly pictures: number
}

/** Does `act`, then reads the frames after the hand's event until the island has been still for a while. */
async function timed(page: Page, change: string, act: () => Promise<void>): Promise<Took> {
  await page.evaluate(() => {
    window.__t0 = Infinity
    window.__island!.timeDraws().length = 0
  })
  await act()
  await page.waitForTimeout(2500)
  const r = await page.evaluate(() => ({ t0: window.__t0!, draws: window.__island!.timeDraws() }))
  const after = r.draws.filter((d) => d.at >= r.t0)
  if (!Number.isFinite(r.t0) || after.length === 0) throw new Error(`${change}: no event or no frame after it`)
  const drew = after.filter((d) => d.drew)
  if (process.argv.includes('--frames')) console.log(`${change}: ${after.filter((d) => d.ms > 30).map((d) => `${(d.at - r.t0).toFixed(0)}: ${d.ms.toFixed(0)} ms (pieces ${d.buildMs.toFixed(0)})`).join('; ')}`)
  return {
    change,
    answered: after[0]!.at - r.t0,
    first: drew.length > 0 ? drew[0]!.at - r.t0 : null,
    settled: drew.length > 0 ? drew[drew.length - 1]!.at - r.t0 : null,
    frame: Math.max(...after.map((d) => d.ms)),
    pictures: drew.length,
  }
}
async function timedInto(all: Took[], page: Page, change: string, act: () => Promise<void>): Promise<void> {
  all.push(await timed(page, change, act))
}
const ms = (n: number | null): string => (n === null ? 'none' : `${n.toFixed(0)} ms`)
const line = (t: Took): string =>
  `answered ${ms(t.answered)}, first picture ${ms(t.first)}, last picture ${ms(t.settled)}, longest frame ${ms(t.frame)}, ${t.pictures} pictures`

await driveBuild(60 * 10, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const all: Took[] = []
  for (let run = 0; run < runs; run++) {
    const from = all.length
    await page.goto(url(`?island=1&seed=${seed}`))
    await page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })
    await page.evaluate(() => {
      window.__island!.timeDraws()
      for (const type of ['pointerdown', 'pointerup', 'wheel', 'keydown']) addEventListener(type, () => void (window.__t0 = Math.min(window.__t0 ?? Infinity, performance.now())), { capture: true })
    })
    await page.waitForTimeout(2000)
    const f = await page.evaluate(() => {
      const v = window.__island!.view()
      const L = v.zones[v.landing.zone]!
      const next = v.zones.find((z) => z.land === 'wild' && Math.abs(z.x - L.x) + Math.abs(z.y - L.y) === 1)!
      return { landing: v.landing.zone, next: next.zone }
    })
    const at = (zone: number) => page.evaluate((z) => window.__island!.zoneAt(z), zone)
    const click = async (zone: number) => {
      const p = await at(zone)
      await page.mouse.click(p.x, p.y)
    }
    const dropCrate = async () => {
      await (await page.$('.il .crates button:not(.gone)'))!.click()
      await click(f.landing)
    }
    const dropCrateZoomed = async () => {
      // A crate taken in hand sends the view to the landing (the brief's step 3); the drop is timed once it is there.
      await (await page.$('.il .crates button:not(.gone)'))!.click()
      await page.waitForTimeout(1500)
      await timedInto(all, page, 'crate dropped (zoomed in at the landing)', () => click(f.landing))
    }
    all.push(await timed(page, 'crate taken in hand (the view goes to the landing)', async () => void (await (await page.$('.il .crates button:not(.gone)'))!.click())))
    all.push(await timed(page, 'crate dropped (zoomed in at the landing)', () => click(f.landing)))
    await dropCrateZoomed()
    all.push(await timed(page, 'zoom out (Escape)', () => page.keyboard.press('Escape')))
    all.push(await timed(page, 'land held (the first click: its price where it was)', () => click(f.next)))
    all.push(await timed(page, 'zone taken (the second click: selected, the view goes to it)', () => click(f.next)))
    all.push(await timed(page, 'switch set to Tours', async () => void (await page.click('.il .zg.sel [data-set="tours"]'))))
    await (await page.$('.il .lots [data-lot="gallimimus"]'))!.click()
    all.push(await timed(page, 'gallimimus dropped', () => click(f.next)))
    all.push(await timed(page, 'zoom out (Escape), again', () => page.keyboard.press('Escape')))
    all.push(await timed(page, 'zoom in (wheel)', async () => {
      const p = await at(f.landing)
      await page.mouse.move(p.x, p.y)
      await page.mouse.wheel(0, -200)
    }))
    for (const t of all.slice(from)) console.log(`run ${run + 1} ${t.change}: ${line(t)}`)
  }
  console.log('worst of the runs:')
  for (const change of [...new Set(all.map((t) => t.change))]) {
    const of = all.filter((t) => t.change === change)
    const most = (k: 'answered' | 'first' | 'settled' | 'frame'): number | null => {
      const xs = of.map((t) => t[k]).filter((x): x is number => x !== null)
      return xs.length > 0 ? Math.max(...xs) : null
    }
    console.log(`  ${change}: ${line({ change, answered: most('answered')!, first: most('first'), settled: most('settled'), frame: most('frame')!, pictures: Math.max(...of.map((t) => t.pictures)) })}`)
  }
})
