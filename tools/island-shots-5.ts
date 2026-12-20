// Usage: node tools/island-shots-5.ts [--seed=6] [--out=docs/play/island-screen-5] [--only=open,play,later,cut]
// Round five's frames at 1280 by 800 on the built page (`?island=1&nonight=1&seed=6`): a stranger's way from the landing
// to the cut, each frame the moment a person would next decide something. The landing as a new island opens and as it
// eases in; the crates; land held and taken; the switch with the setting's own pay; the build bar; the letter with what
// holds the guests; an animal dropped; then islands from the follower's own play on the same seed, put on the screen as
// a reload opens them, for what comes later (the hunter, the Ice Age's letter, its part past the month's three refused,
// the cut). Each frame's line says what the screen read.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ISLAND_LOOK } from '../src/core/data/islandLook.ts'
import { ISLAND_STYLE, PLAYER_RULES } from '../src/core/data/islandPlayers.ts'
import { endMonth } from '../src/core/island/month.ts'
import { planMonth } from '../src/core/island/players.ts'
import { encodeIsland } from '../src/core/island/save.ts'
import type { Island, IslandAct } from '../src/core/island/state.ts'
import { islandClick, islandView, type IslandView } from '../src/core/island/view.ts'
import { islandGameAtTheCut } from '../src/core/testing/islands.ts'
import type { IslandHooks } from '../src/game/island/islandScreen.ts'
import { driveBuild, root } from './drive.ts'

declare global {
  interface Window { __island?: IslandHooks }
}

const arg = (name: string, fallback: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback
const seed = Number(arg('seed', '6'))
const out = join(root, arg('out', 'docs/play/island-screen-5'))
const only = arg('only', '').split(',').filter((x) => x !== '')
const doing = (part: string): boolean => only.length === 0 || only.includes(part)

/** The follower's island on this seed at the first point where `want` holds (its clicks of that month made or not), with the act that comes next. */
function followerWhen(want: (v: IslandView, i: Island, next: IslandAct | null) => boolean): { island: Island; next: IslandAct | null } | null {
  let isl = islandGameAtTheCut(seed, 'follower').landed
  while (!isl.cut && isl.month < PLAYER_RULES.monthsMost) {
    for (const a of planMonth('follower', isl)) {
      if (want(islandView(isl), isl, a)) return { island: isl, next: a }
      const r = islandClick(isl, a)
      if (!r.ok) {
        if (ISLAND_STYLE.follower.waits && r.refusal.code === 'cash') break
        continue
      }
      if (r.island.cut) return want(islandView(isl), isl, a) ? { island: isl, next: a } : null
      isl = r.island
    }
    isl = endMonth(isl).island
    if (want(islandView(isl), isl, null)) return { island: isl, next: null }
  }
  return null
}

await driveBuild(60 * 20, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await mkdir(out, { recursive: true })
  const clockOn = (s: number) => page.evaluate((x) => window.__island!.seconds(x), s)
  const shot = async (name: string, note = ''): Promise<void> => {
    await clockOn(0.05)
    await page.waitForTimeout(1200)
    await writeFile(join(out, `${name}.jpg`), await page.screenshot({ type: 'jpeg', quality: 84 }))
    const read = await page.evaluate(() => ({
      letter: document.querySelector('.il .letter')?.textContent?.trim() ?? '',
      line: window.__island!.line() ?? '',
      bar: [...document.querySelectorAll('.il .bar-bottom > span:not([hidden]) button')].filter((b) => !b.classList.contains('gone')).map((b) => `${b.textContent?.trim()}${b.classList.contains('lit') ? '*' : ''}`).join(' | '),
      tip: (document.querySelector('.il .tip') as HTMLElement | null)?.hidden ? '' : document.querySelector('.il .tip')?.textContent ?? '',
      tickets: [...document.querySelectorAll('.il .ticket')].map((t) => t.textContent).join(' | '),
      sw: [...document.querySelectorAll('.il .zg.sel [data-set]')].map((b) => `${b.textContent?.trim()}${b.classList.contains('lit') ? '*' : ''}`).join(' | '),
      zoomed: window.__island!.zoomed(),
    }))
    console.log(`${name}${note ? ` (${note})` : ''}: [${read.letter}] zoomed ${read.zoomed} tip "${read.tip}" tickets "${read.tickets}" switch [${read.sw}] bar [${read.bar}] line "${read.line}"`)
  }
  const settle = async () => {
    await clockOn(ISLAND_LOOK.glideSeconds + 0.1)
    await page.waitForTimeout(800)
  }
  const spot = (zone: number) => page.evaluate((z) => {
    const poly = document.querySelector<SVGPolygonElement>(`.il svg.zones polygon[data-zone="${z}"]`)!
    const b = poly.getBoundingClientRect()
    const c = window.__island!.zoneAt(z)
    const spots = [[0, 0], [0, 0.22], [0, -0.22], [0.2, 0], [-0.2, 0], [0.12, 0.18], [-0.12, 0.18]].map(([fx, fy]) => ({ x: c.x + fx! * b.width, y: c.y + fy! * b.height }))
    return spots.find((q) => document.elementFromPoint(q.x, q.y) === poly) ?? c
  }, zone)
  const clickZone = async (zone: number) => {
    const p = await spot(zone)
    await page.mouse.move(p.x, p.y)
    await page.mouse.click(p.x, p.y)
  }
  const away = () => page.mouse.move(1270, 420)
  const month = async () => clockOn(ISLAND_LOOK.monthSeconds - (await page.evaluate(() => window.__island!.inMonth())) + 0.1)
  const load = async (isl: Island) => {
    await page.evaluate((t) => window.__island!.load(t), encodeIsland(isl, 0))
    await settle()
  }
  const press = async (sel: string): Promise<boolean> => {
    const b = await page.$(sel)
    if (!b) return false
    const r = (await b.boundingBox())!
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2, { steps: 2 })
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2)
    return true
  }
  const view = () => page.evaluate(() => window.__island!.view())

  await page.goto(url(`?island=1&nonight=1&seed=${seed}&headless=1`))
  await page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })
  const v0 = await view()
  const landing = v0.landing.zone

  if (doing('open') || doing('play')) {
    await away()
    await shot('01-landing-opens', 'a new island, as it opens')
    await clockOn(ISLAND_LOOK.openFarSeconds + 0.1)
    await settle()
    await shot('02-landing-eased-in', `${ISLAND_LOOK.openFarSeconds} s on, nothing pressed`)
  }

  if (doing('play')) {
    await press('.il .crates button:not(.gone)')
    await settle()
    await page.mouse.move(640, 380)
    await shot('03-crate-in-hand')
    await clickZone(landing)
    for (;;) {
      if (!(await press('.il .crates button:not(.gone)'))) break
      await settle()
      await clickZone(landing)
    }
    await settle()
    await away()
    await shot('04-crates-down')
    // Land held: the cheapest grass touching ours, else the cheapest wild land touching ours.
    const v = await view()
    const L = v.zones[landing]!
    const near = v.zones.filter((z) => z.land === 'wild' && z.take.ok && Math.abs(z.x - L.x) + Math.abs(z.y - L.y) === 1).sort((a, b) => a.priceM - b.priceM)
    const grass = near.find((z) => z.terrain === 'grass') ?? near[0]!
    await page.keyboard.press('Escape')
    await settle()
    await clickZone(grass.zone)
    await shot('05-land-held', `${grass.terrain} zone ${grass.zone}`)
    await clickZone(grass.zone)
    await settle()
    await shot('06-zone-taken', 'the switch opens')
    // The animal bar: a dozen gallimimus in hand and dropped on the new zone.
    await press('.il .lots button[data-lot="gallimimus"]')
    await clickZone(grass.zone)
    await settle()
    await shot('07-gallimimus-dropped')
    // Tours on the new zone, its hover first.
    // The switch is drawn again on a hover (its preview), so it is pressed where it stands, not by a handle.
    const tours = await page.evaluate(() => {
      const r = document.querySelector('.il .zg.sel [data-set="tours"]')?.getBoundingClientRect()
      return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null
    })
    if (tours) {
      await page.mouse.move(tours.x, tours.y, { steps: 3 })
      await shot('08-tours-hover')
      await page.mouse.click(tours.x, tours.y)
      await settle()
      await shot('09-tours-set')
    }
    // The build bar's middle button hovered, as a stranger reads it.
    const n = await page.$$eval('.il .build button[data-piece]', (bs) => bs.length)
    if (n) {
      await page.hover(`.il .build button[data-piece]:nth-child(${Math.ceil(n / 2)})`)
      await shot('10-build-bar-hover')
    }
    // A stegosaurus dropped where the gallimimus live: refused, with who lives there.
    await press('.il .lots button[data-lot="stegosaurus"]')
    await clickZone(grass.zone)
    await clockOn(0.2)
    await shot('11-stegosaurus-refused')
    await page.keyboard.press('Escape')
    await month()
    await settle()
    await away()
    await shot('12-month-two', 'a month on')
  }

  if (doing('later')) {
    const hunter = followerWhen((v) => v.hunter !== null)
    if (hunter) {
      await load(hunter.island)
      await page.keyboard.press('Escape')
      await settle()
      await away()
      await shot('13-hunter-came', `the follower, month ${hunter.island.month + 1}`)
    }
    const ice = followerWhen((v) => v.ice !== null && v.ice.zone === null)
    if (ice) {
      await load(ice.island)
      await page.keyboard.press('Escape')
      await settle()
      await away()
      await shot('14-ice-letter', `month ${ice.island.month + 1}`)
    }
    // The fourth part in one month: refused with when.
    const full = followerWhen((v) => v.ice !== null && v.ice.zone !== null && v.ice.stakesLeft === 0)
    if (full) {
      await load(full.island)
      await page.keyboard.press('Escape')
      await settle()
      await press('.il .build button[data-ice="stake"]')
      await clockOn(0.2)
      await shot('15-part-past-three-refused', `month ${full.island.month + 1}`)
    }
  }

  if (doing('cut')) {
    const before = followerWhen((_v, i, next) => next !== null && islandClick(i, next).ok && (islandClick(i, next) as { island: Island }).island.cut !== null)
    if (before) {
      await load(before.island)
      await page.keyboard.press('Escape')
      await settle()
      await shot('16-before-the-cut', `month ${before.island.month + 1}, the next act cuts`)
      await page.evaluate((c) => window.__island!.act(c as never), before.next!)
      await clockOn(5)
      await away()
      await shot('17-day-over', 'the test page, nothing after it')
    }
  }
})
