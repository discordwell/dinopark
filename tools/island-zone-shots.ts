// Usage: node tools/island-zone-shots.ts [--seed=6] [--out=docs/play/island-screen-2]
// 07 section 21, "The zone, frame by frame", photographed at 1280 by 800 on the built page: a player at the Tourist
// Board's letter takes a zone, stocks it, sets it, drops raptors too soon, sets a keep, changes the setting, takes a second
// zone, and meets a letter. One frame for each of the section's eight, named by its number, and a few between. The page's
// clock moves only by its hooks (`headless=1`), so every run takes the same frames; every act is a real mouse click where
// the screen draws the thing clicked. Each frame's line says what the top bar, the line and the selected sign read.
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
const seed = Number(arg('seed', '6'))
const out = join(root, arg('out', 'docs/play/island-screen-2'))

const zoneAt = (page: Page, zone: number) => page.evaluate((z) => window.__island!.zoneAt(z), zone)
const clockOn = (page: Page, s: number) => page.evaluate((x) => window.__island!.seconds(x), s)

await driveBuild(60 * 15, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await mkdir(out, { recursive: true })
  const shot = async (name: string): Promise<void> => {
    // A picture of the island can take a second on w2: wait for the frames to draw what the hooks ran.
    await clockOn(page, 0.05)
    await page.waitForTimeout(1500)
    await writeFile(join(out, `${name}.jpg`), await page.screenshot({ type: 'jpeg', quality: 86 }))
    const read = await page.evaluate(() => ({
      letter: document.querySelector('.il .letter')?.textContent?.trim() ?? '',
      line: window.__island!.line() ?? '',
      bar: [...document.querySelectorAll('.il .bar-bottom button')].map((b) => b.textContent?.trim()).join(' | '),
      sw: [...document.querySelectorAll('.il .zg.sel .set')].map((b) => b.textContent?.trim()).join(' | '),
      tip: (document.querySelector('.il .tip') as HTMLElement | null)?.hidden ? '' : document.querySelector('.il .tip')?.textContent ?? '',
    }))
    console.log(`${name}: [${read.letter}] tip "${read.tip}" switch [${read.sw}] bar [${read.bar}] line "${read.line}"`)
  }
  // The glide's seconds, then a moment for the page to draw them, so they are not left for the next thing's frame.
  const settle = async () => {
    await clockOn(page, ISLAND_LOOK.glideSeconds + 0.1)
    await page.waitForTimeout(1500)
  }
  const clickZone = async (zone: number): Promise<void> => {
    const p = await zoneAt(page, zone)
    await page.mouse.move(p.x, p.y)
    await page.mouse.click(p.x, p.y)
  }
  const away = () => page.mouse.move(1270, 640)

  await page.goto(url(`?island=1&seed=${seed}&headless=1`))
  await page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })
  const layout = await page.evaluate(() => {
    const v = window.__island!.view()
    return { landing: v.landing.zone, town: v.town, zones: v.zones.map((z) => ({ zone: z.zone, x: z.x, y: z.y, land: z.land, priceM: z.priceM })) }
  })
  const L = layout.zones[layout.landing]!
  const touching = (z: { x: number; y: number }, o: { x: number; y: number }) => Math.abs(z.x - o.x) + Math.abs(z.y - o.y) === 1
  const near = layout.zones.filter((z) => z.land === 'wild' && touching(z, L)).sort((a, b) => a.priceM - b.priceM)
  const far = layout.zones.find((z) => z.land === 'wild' && Math.abs(z.x - L.x) + Math.abs(z.y - L.y) >= 3)!

  // The first picture (R163 (5)): at the landing, the hotel, the plane and the crates by name; the wheel shown once.
  await away()
  await shot('00-first-picture')
  // Before section 21: the crates into the first zone, and months run until the Tourist Board's letter is open.
  await clockOn(page, 13)
  for (;;) {
    const crate = await page.$('.il .crates button:not(.gone)')
    if (!crate) break
    await crate.click()
    await settle()
    await clickZone(layout.landing)
  }
  await clockOn(page, 0.2)
  await shot('00a-crate-opening')
  await page.keyboard.press('Escape')
  await settle()
  // The council's letter met at a month's end: the seal stamped with its line a moment, then the next letter (frame 8).
  const letterNow = () => page.evaluate(() => document.querySelector('.il .letter')?.textContent ?? '')
  for (let m = 0; m < 6; m++) {
    if (/^Tourist Board/.test(await letterNow())) break
    await clockOn(page, ISLAND_LOOK.monthSeconds - (await page.evaluate(() => window.__island!.inMonth())))
    if (/Done/.test(await letterNow())) {
      await shot('08-letter-met')
      await clockOn(page, ISLAND_LOOK.metSeconds)
      await shot('08b-next-letter')
    }
  }

  // 1. The map: hovering wild land, then the two refusals.
  const pick = near[0]!
  const p1 = await zoneAt(page, pick.zone)
  await page.mouse.move(p1.x, p1.y)
  await shot('01-the-map')
  await clickZone(far.zone)
  await shot('01b-not-next-to-ours')
  await clickZone(layout.town)
  await shot('01c-the-town')
  await clockOn(page, ISLAND_LOOK.ticketSeconds)

  // 2. Taking it: the first click holds the land with its price (R163 (1)); the second buys, and the switch opens beside
  // it, inside its own diamond.
  await clickZone(pick.zone)
  await shot('02a-land-held')
  await clickZone(pick.zone)
  await settle()
  await away()
  await shot('02-taking-it')

  // 3. Stocking: a dozen gallimimus from the animal bar onto the zone; the month's end brings the chip.
  await page.click('.il .lots [data-lot="gallimimus"]')
  await clickZone(pick.zone)
  await away()
  await shot('03-stocking')

  // 4. The switch: hovering Tours, then clicking it.
  await page.hover('.il .zg.sel [data-set="tours"]')
  await shot('04-switch-hover')
  await page.click('.il .zg.sel [data-set="tours"]')
  await away()
  await shot('04b-tours-set')
  await clockOn(page, ISLAND_LOOK.monthSeconds)
  await shot('04c-month-end-chip')

  // 5. Raptors too soon: six velociraptors, the month's end, the keep.
  await page.click('.il .lots [data-lot="velociraptor"]')
  await clickZone(pick.zone)
  await away()
  await shot('05a-raptors-dropped')
  await clockOn(page, ISLAND_LOOK.monthSeconds)
  await shot('05-raptors-too-soon')
  if (await page.$('.il .zg.sel [data-keep="suggest"]')) {
    await page.click('.il .zg.sel [data-keep="suggest"]')
    await away()
    await shot('05b-keep-set')
  }

  // 6. Changing the setting later: hovering Hunt, then Hunt.
  await page.hover('.il .zg.sel [data-set="hunt"]')
  await shot('06-hunt-hover')
  await page.click('.il .zg.sel [data-set="hunt"]')
  await away()
  await shot('06b-hunt-set')

  // 7. Two zones: a second taken beside the first, stocked, set to Roam; then the island zoomed out.
  const second = layout.zones.filter((z) => z.land === 'wild' && z.zone !== pick.zone && (touching(z, L) || touching(z, pick))).sort((a, b) => a.priceM - b.priceM)[0]!
  await clickZone(second.zone)
  await clickZone(second.zone)
  await settle()
  await page.click('.il .lots [data-lot="triceratops"]')
  await clickZone(second.zone)
  await page.click('.il .zg.sel [data-set="roam"]')
  await away()
  await shot('07-two-zones')
  await page.keyboard.press('Escape')
  await settle()
  const p7 = await zoneAt(page, pick.zone)
  await page.mouse.move(p7.x, p7.y)
  await shot('07b-two-zones-far')
  await away()
  await shot('07c-far-signs')

  // 8. The Tourist Board's date: months run until it is met (the seal) or passed (the bridge's line).
  for (let m = 0; m < 12; m++) {
    await clockOn(page, ISLAND_LOOK.monthSeconds - (await page.evaluate(() => window.__island!.inMonth())))
    const line = await page.evaluate(() => window.__island!.line() ?? '')
    if (/Done/.test(await letterNow()) || /more months|Missed/.test(line)) {
      await shot('08c-tourist-board-date')
      break
    }
  }
})
