// Usage: node tools/island-shots-3.ts [--seed=6] [--out=docs/play/island-screen-3]
// Round three, step 1's eight mends photographed at 1280 by 800 on the built page, each frame named by its letter:
// (a) the months a person counts, (b) land held with what it feeds, (c) the chip's band, (d) Hunt's pay and the keep's
// forecast before the click, (e) the far map's signs, (f) a roaming herd beside its resort, (g) the zoo's coats on the
// island's pens, (h) the next crate under the pointer. The page's clock moves only by its hooks (`headless=1`); every act
// is a real mouse click where the screen draws the thing clicked. Each frame's line says what the screen read.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Page } from 'playwright'
import { ISLAND_LOOK } from '../src/core/data/islandLook.ts'
import type { IslandHooks } from '../src/game/island/islandScreen.ts'
import { encodeIsland } from '../src/core/island/save.ts'
import { islandMorningAfter } from '../src/core/island/morning.ts'
import { islandNight } from '../src/core/island/night.ts'
import { islandStart } from '../src/core/island/start.ts'
import { islandGameAtTheCut } from '../src/core/testing/islands.ts'
import { landingZoo } from '../src/game/island/islandStart.ts'
import { driveBuild, root } from './drive.ts'

declare global {
  interface Window { __island?: IslandHooks }
}

const arg = (name: string, fallback: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback
const seed = Number(arg('seed', '6'))
const out = join(root, arg('out', 'docs/play/island-screen-3'))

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
  const letterNow = () => page.evaluate(() => document.querySelector('.il .letter')?.textContent ?? '')

  await page.goto(url(`?island=1&seed=${seed}&headless=1`))
  await page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })
  const layout = await page.evaluate(() => {
    const v = window.__island!.view()
    return { landing: v.landing.zone, town: v.town, zones: v.zones.map((z) => ({ zone: z.zone, x: z.x, y: z.y, land: z.land, priceM: z.priceM })) }
  })
  const L = layout.zones[layout.landing]!
  const touching = (z: { x: number; y: number }, o: { x: number; y: number }) => Math.abs(z.x - o.x) + Math.abs(z.y - o.y) === 1
  const near = layout.zones.filter((z) => z.land === 'wild' && touching(z, L)).sort((a, b) => a.priceM - b.priceM)

  // (a) The first picture: the corner says Month 1 and the letter "by month 5".
  await away()
  await shot('1a-month-one')
  // (h) The crates: after each one opened, the next stands where the last was pressed; the pointer goes back there.
  await clockOn(page, 13)
  let pressedAt: { x: number; y: number } | null = null
  let n = 0
  for (;;) {
    const crate = await page.$('.il .crates button:not(.gone)')
    if (!crate) break
    const b = (await crate.boundingBox())!
    pressedAt = pressedAt ?? { x: b.x + b.width / 2, y: b.y + b.height / 2 }
    await page.mouse.click(pressedAt.x, pressedAt.y)
    await settle()
    await clickZone(layout.landing)
    if (++n === 2) {
      await page.mouse.move(pressedAt.x, pressedAt.y)
      await shot('1h-next-crate')
    }
  }
  await clockOn(page, 0.2)
  await page.keyboard.press('Escape')
  await settle()
  for (let m = 0; m < 6; m++) {
    if (/^Tourist Board/.test(await letterNow())) break
    await clockOn(page, ISLAND_LOOK.monthSeconds - (await page.evaluate(() => window.__island!.inMonth())))
    if (/Done/.test(await letterNow())) {
      await shot('1a-letter-met')
      await clockOn(page, ISLAND_LOOK.metSeconds)
    }
  }

  // (b) Land held by the first click: its price, what it feeds, how to buy it.
  const pick = near[0]!
  await clickZone(pick.zone)
  await shot('1b-land-held')
  await clickZone(pick.zone)
  await settle()
  await page.click('.il .lots [data-lot="gallimimus"]')
  await clickZone(pick.zone)
  await page.click('.il .zg.sel [data-set="tours"]')
  await away()
  await clockOn(page, ISLAND_LOOK.monthSeconds)
  // (c) The chip with its band, close.
  await shot('1c-chip-band')
  await page.click('.il .lots [data-lot="velociraptor"]')
  await clickZone(pick.zone)
  await away()
  await clockOn(page, ISLAND_LOOK.monthSeconds)
  // (d) Hunt's pay at the keep it sets, its hover showing the pack cut to it; the keep's − hovered, the sign at that keep.
  await page.hover('.il .zg.sel [data-set="hunt"]')
  await shot('1d-hunt-hover')
  if (await page.$('.il .zg.sel [data-keep="minus"]')) {
    await page.hover('.il .zg.sel [data-keep="minus"]')
    await shot('1d-keep-lower')
  } else if (await page.$('.il .zg.sel [data-keep="suggest"]')) {
    await page.hover('.il .zg.sel [data-keep="suggest"]')
    await shot('1d-keep-suggested')
  }
  await away()

  // (f) A second zone on Roam with triceratops and the resort Roam builds: the herd beside it, not through it.
  const second = layout.zones.filter((z) => z.land === 'wild' && z.zone !== pick.zone && (touching(z, L) || touching(z, pick))).sort((a, b) => a.priceM - b.priceM)[0]!
  await page.keyboard.press('Escape')
  await settle()
  await clickZone(second.zone)
  await clickZone(second.zone)
  await settle()
  await page.click('.il .lots [data-lot="triceratops"]')
  await clickZone(second.zone)
  await page.click('.il .zg.sel [data-set="roam"]')
  await away()
  await clockOn(page, ISLAND_LOOK.monthSeconds)
  await shot('1f-roam-beside-resort')
  // (e) The map from far: every zone's sign read without hovering.
  await page.keyboard.press('Escape')
  await settle()
  await away()
  await shot('1e-far-signs')

  // (g) A painted zoo landing: its crates carry coats (R150), opened into pens that wear them.
  const coats = ['rust', 'moss', 'slate', 'ochre', 'ash', 'sand']
  const zoo = landingZoo(seed)
  const painted = islandStart(seed, { ...zoo, crates: zoo.crates.map((c, i) => ({ ...c, coat: coats[i % coats.length] })) })
  await page.evaluate((t) => window.__island!.load(t), encodeIsland(painted, 0))
  for (;;) {
    const crate = await page.$('.il .crates button:not(.gone)')
    if (!crate) break
    await crate.click()
    await settle()
    await clickZone(layout.landing)
  }
  await clockOn(page, 2)
  await away()
  await shot('1g-coats')
  // 8. The Tourist Board's date: months run until it is met (the seal) or passed (the bridge's line).
  for (let m = 0; m < 12; m++) {
    await clockOn(page, ISLAND_LOOK.monthSeconds - (await page.evaluate(() => window.__island!.inMonth())))
    const line = await page.evaluate(() => window.__island!.line() ?? '')
    if (/Done/.test(await letterNow()) || /more months|Missed/.test(line)) {
      await shot('1a-tourist-board-date')
      break
    }
  }

  // Step 4: the morning after, both ways. The follower's island at the cut, its night laid (core's islandNight), a night
  // that took two of a pack and one penned animal, then the rules' morning after the plane and after the town.
  const g = islandGameAtTheCut(1, 'follower')
  const night = islandNight(g.island)
  const pack = night.placed.find((p) => p.from === 'pack')
  const pen = night.placed.find((p) => p.from === 'pen')
  const dead = [...(pack ? [{ home: pack.id, count: 2 }] : []), ...(pen ? [{ home: pen.id, count: 1 }] : [])]
  const report = { ending: 'escape' as const, broken: [], dead, fallen: [{ name: 'Ruiz', building: -1 }] }
  for (const way of ['plane', 'town'] as const) {
    const after = islandMorningAfter(g.island, night, way === 'plane' ? { ...report, ending: 'contain' } : report, way)
    await page.evaluate((t) => window.__island!.load(t, true), encodeIsland(after, 0))
    await settle()
    await away()
    await shot(`4-morning-${way}`)
  }
})
