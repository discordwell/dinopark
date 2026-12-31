// Pictures of what the ground and the lists say before a press: the places for a coaster's station, a hotel in the hand, the planes a line about seats leads to, the staff areas a card shows.
//   OUT=DIR node tools/areas/litShots.ts station|hotel isles 2    planes isles 6    staff isles 4    [--dist=DIR: another build beside it]
// Each picture is OUT/<what>-<seed>.jpg. The page is the built one, painted this time (twoRules/harness.ts leaves the painting out).
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { HeartId } from '../../src/core/data/areas.ts'
import { kindOf } from '../../src/core/data/areas.ts'
import { H, W, cellOf } from '../../src/core/frontback/park.ts'
import { runRules, type Asked, type Hooked } from './twoRules/harness.ts'
import { LISTS, clear, isleOf, open, press } from './twoRules/page.ts'
import { over, purse } from './twoRules/prices.ts'

const OUT = process.env.OUT ?? 'shots'
async function shot({ page, step, seed, row }: Asked, name: string): Promise<void> {
  mkdirSync(OUT, { recursive: true })
  await page.evaluate(() => { (window as Hooked).__blind = false })
  for (let k = 0; k < 4; k++) await step(0.05)
  await page.waitForTimeout(400)
  await page.screenshot({ path: join(OUT, `${name}-${seed}.jpg`), type: 'jpeg', quality: 84, timeout: 300_000 })
  await page.evaluate(() => { (window as Hooked).__blind = true })
  row('picture', name, '', join(OUT, `${name}-${seed}.jpg`))
}
/** The first tile of a list with these words on it into the hand, and the pointer over the middle of the page. */
async function held(asked: Asked, list: (typeof LISTS)[keyof typeof LISTS], says: RegExp): Promise<void> {
  const { page, step } = asked
  await open(asked, list); await step(0.3)
  await page.evaluate((s) => { [...document.querySelectorAll<HTMLElement>('.ar .tools button')].find((e) => e.getBoundingClientRect().width > 0 && new RegExp(s, 'i').test(e.innerText))?.click() }, says.source)
  await step(0.3)
  await page.mouse.move(980, 330)
  // Where a coaster's station may stand is worked out a little a picture.
  for (let k = 0; k < 60; k++) { await page.mouse.move(980 + (k % 2), 330); await step(0.03) }
}
const inZone = (kind: string, half: number) => async (asked: Asked): Promise<void> => {
  const isle = await isleOf(asked.page), zone = isle.areas.find((a) => kindOf(a.id) === kind)!, id: HeartId = zone.id
  await purse(asked, 900); await over(asked, id, cellOf(W >> 1, H >> 1), half)
}
async function station(asked: Asked): Promise<void> { await clear(asked); await inZone('stables', 250)(asked); await held(asked, LISTS.rides, /coaster/); await shot(asked, 'station') }
async function hotel(asked: Asked): Promise<void> { await clear(asked); await inZone('safari', 250)(asked); await held(asked, LISTS.build, /hotel/); await shot(asked, 'hotel') }
/** Each animal's card in turn, till one has a line with these words that can be pressed; and it is pressed. */
async function pressed(asked: Asked, says: RegExp): Promise<boolean> {
  const { page, step } = asked, isle = await isleOf(page)
  for (const { id, site } of isle.areas) for (const p of site.pens) {
    await clear(asked); await press(asked, '.b-bar [data-b="book:guests"]:not(.on)'); await step(0.15)
    if (!await press(asked, `.b-win .b-pen[data-b="to:pen|${p.id}|${id}"]`)) continue
    // What helps comes to the card a moment after it opens.
    for (let k = 0; k < 60; k++) await step(0.05)
    const sel = await page.evaluate((s) => { for (const e of document.querySelectorAll('[data-shot]')) e.removeAttribute('data-shot'); const e = [...document.querySelectorAll<HTMLElement>('.run-animal .run-fed button')].find((x) => new RegExp(s).test(x.innerText)); return e?.dataset.action ?? null }, says.source)
    if (sel && await press(asked, `.run-animal .run-fed [data-action="${sel}"]`)) { for (let k = 0; k < 30; k++) await step(0.05); return true }
  }
  return false
}
async function planes(asked: Asked): Promise<void> { if (await pressed(asked, /plane seats/)) await shot(asked, 'planes'); else asked.row('picture', 'planes', 'mute', 'no card says it') }
async function staff(asked: Asked): Promise<void> { if (await pressed(asked, /^Staff areas in view\./)) await shot(asked, 'staff'); else asked.row('picture', 'staff', 'mute', 'no card says it') }
const none = async (): Promise<void> => {}, parts = { isles: [''], zoos: [''] }
await runRules(import.meta.filename, { station: { isles: station, zoos: none, parts }, hotel: { isles: hotel, zoos: none, parts }, planes: { isles: planes, zoos: none, parts }, staff: { isles: staff, zoos: none, parts } })
