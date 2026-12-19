// Usage: node tools/island-shots.ts [--seed=2] [--out=docs/play/island-screen-1]
// The island's first screen photographed at 1280 by 800 on the built page, one frame for each moment the brief names:
// the landing, a hover on wild land, the first crate opening, a zone taken, a refusal, the council met, and zoomed in on
// the first zone. The page's clock moves only by its hooks (`headless=1`), so every run takes the same frames; the hand's
// clicks are real mouse clicks where the screen draws each thing.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Page } from 'playwright'
import { ISLAND_LOOK } from '../src/core/data/islandLook.ts'
import type { IslandHooks } from '../src/game/island/islandScreen.ts'
import { driveBuild, root } from './drive.ts'

declare global {
  interface Window { __island?: IslandHooks }
}

const arg = (name: string, fallback: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback
const seed = Number(arg('seed', '2'))
const out = join(root, arg('out', 'docs/play/island-screen-1'))

const zoneAt = (page: Page, zone: number) => page.evaluate((z) => window.__island!.zoneAt(z), zone)
const clockOn = (page: Page, s: number) => page.evaluate((x) => window.__island!.seconds(x), s)

await driveBuild(60 * 10, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await mkdir(out, { recursive: true })
  const shot = async (name: string): Promise<void> => {
    await page.waitForTimeout(400)
    await writeFile(join(out, `${name}.jpg`), await page.screenshot({ type: 'jpeg', quality: 86 }))
    console.log(`${name}: ${(await page.evaluate(() => document.querySelector('.il .letter')?.textContent ?? '')).trim()} | ${await page.evaluate(() => window.__island!.line() ?? '')}`)
  }
  await page.goto(url(`?island=1&seed=${seed}&headless=1`))
  await page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })
  const layout = await page.evaluate(() => {
    const f = window.__island!.view()
    return { landing: f.landing.zone, town: f.town, zones: f.zones.map((z) => ({ index: z.zone, x: z.x, y: z.y, land: z.land })) }
  })
  const L = layout.zones[layout.landing]!
  const near = layout.zones.filter((z) => z.land === 'wild' && Math.max(Math.abs(z.x - L.x), Math.abs(z.y - L.y)) === 1)
  const far = layout.zones.filter((z) => z.land === 'wild' && Math.abs(z.x - L.x) >= 3)
  const mouseTo = async (zone: number) => {
    const p = await zoneAt(page, zone)
    await page.mouse.move(p.x, p.y)
    return p
  }

  await page.mouse.move(1270, 790)
  await shot('01-landing')

  // The landing's line read, the hand looks round: wild land next to ours.
  await clockOn(page, 13)
  const pick = near[0]!
  await mouseTo(pick.index)
  await clockOn(page, 0.5)
  await shot('02-hover-wild')

  // The first crate, taken in hand and dropped in our zone.
  await (await page.$('.il .crates button:not(.gone)'))!.click()
  await mouseTo(layout.landing)
  await clockOn(page, 4)
  await shot('03a-crate-in-hand')
  const p = await zoneAt(page, layout.landing)
  await page.mouse.click(p.x, p.y)
  await clockOn(page, 0.3)
  await shot('03-first-crate')
  // The rest of the crates in.
  for (;;) {
    const crate = await page.$('.il .crates button:not(.gone)')
    if (!crate) break
    await crate.click()
    await page.mouse.click(p.x, p.y)
  }

  // A zone taken: one click on the land beside ours.
  const q = await mouseTo(pick.index)
  await page.mouse.click(q.x, q.y)
  await clockOn(page, 0.3)
  await shot('04-zone-taken')

  // A refusal: land not next to ours, and the town.
  const r = await mouseTo(far[0]!.index)
  await page.mouse.click(r.x, r.y)
  await clockOn(page, 0.2)
  await shot('05-refusal')
  const t = await mouseTo(layout.town)
  await page.mouse.click(t.x, t.y)
  await clockOn(page, 0.2)
  await shot('05b-refusal-town')

  // The month's end: the council met (on a seed where the crates draw 30), the next letter at once.
  await page.mouse.move(1270, 790)
  await clockOn(page, ISLAND_LOOK.monthSeconds)
  await shot('06-council-met')

  // Zoomed in on the first zone.
  await mouseTo(layout.landing)
  await page.mouse.wheel(0, -100)
  await clockOn(page, ISLAND_LOOK.glideSeconds + 0.1)
  await page.mouse.move(1270, 790)
  await shot('07-zoomed-in')

  // The letter's date passed short: the bridge (a seed whose crates draw under 30), and the beds full (one whose draw fills them).
  const openAll = async (s: number): Promise<number> => {
    await page.goto(url(`?island=1&seed=${s}&headless=1`))
    await page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })
    const landing = await page.evaluate(() => window.__island!.view().landing.zone)
    // The landing's line read first, as a person would.
    await clockOn(page, 13)
    const at = await zoneAt(page, landing)
    for (;;) {
      const crate = await page.$('.il .crates button:not(.gone)')
      if (!crate) break
      await crate.click()
      await page.mouse.click(at.x, at.y)
    }
    await page.mouse.move(1270, 790)
    return landing
  }
  await openAll(Number(arg('short', '1')))
  for (let m = 0; m < 5; m++) await clockOn(page, ISLAND_LOOK.monthSeconds)
  await shot('08-bridge')
  const full = await openAll(Number(arg('full', '6')))
  await clockOn(page, ISLAND_LOOK.monthSeconds)
  await clockOn(page, 1)
  await shot('09-beds-full')
  await (await page.$('.il .build button'))!.click()
  const f = await zoneAt(page, full)
  await page.mouse.click(f.x, f.y)
  await clockOn(page, 0.3)
  await shot('10-resort-built')
})
