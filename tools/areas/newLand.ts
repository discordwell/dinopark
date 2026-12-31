/**
 * New land and what he holds, on the page with the mouse, as a player has it (2026-12-29: some 20 clicks to find land just bought; a hotel gone from the hand as he zoomed out; a riding trail that could not be pulled):
 *   OUT=shots node tools/areas/newLand.ts buy hand pull --seed=5 --days=11      builds the page first; with DRIVE_NO_BUILD=1 it takes the dist/ that is there
 *   buy   a plot pointed at, drawn over and bought: where the view is then, what lies over it and what it says
 *   yard  a keeper yard for each who is hungry, taken from the Threat list and chosen from over the whole island (--seed=37 --days=11 has some)
 *   tower a viewing tower where no platform has its three kinds in view: the animal its button names moved to its place, and the tower in the hand again (--seed=7 has one)
 *   hand  every thing of his trays in the hand, zoomed out to the whole island, over a zone and over land that is not his, and down again into another zone: it is in his hand all the while
 *   pull  the riding trail pulled with the button down from the red arch to a place and on to the blue one, and a press beside it, which moves the map
 *   keys  every window open in turn (--only=land: that one) and one press on a key of the bar, which does what it says; letters typed into the handbook's search
 *   tray  a tray opens where it began, no heading lies under a button, and a piece taken away says what it brought
 *   sell  the card of one that somebody asks for, sold to him from there; and the board of buyers under the dinosaur
 *   move  an animal of his to another zone from its card, and what is said of where it is
 *   lab   the laboratory opened from a design, for that design and with an egg chosen, and back again
 * A line for each: `ok` or `FAILS` with what the page said.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { penSellsM, tryAct } from '../../src/core/areas/acts.ts'
import { bestBuyer } from '../../src/core/areas/buyers.ts'
import { landSays, forSaleNow } from '../../src/core/areas/landActs.ts'
import { readIsle } from '../../src/core/areas/reading.ts'
import { rideGates, rideOn } from '../../src/core/areas/ride.ts'
import { areaUnder, zonesOn, type Isle } from '../../src/core/areas/state.ts'
import { SQUARE_M, areaSpec, kindOf, type HeartId } from '../../src/core/data/areas.ts'
import { colOf, rowOf } from '../../src/core/data/squares.ts'
import { H, W, xOf, yOf } from '../../src/core/frontback/park.ts'
import { besides } from '../../src/core/squares/zones.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { WORD_SIZES } from '../../src/game/front/settings.ts'
import { driveBuild } from '../drive.ts'
import { openList } from '../onBar.ts'

type Hooked = Window & { __areas?: AreasHooks }
const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const things = args.filter((a) => !a.startsWith('--')), wants = (t: string): boolean => things.length === 0 || things.includes(t), out = process.env.OUT ?? 'shots', M = 24
mkdirSync(out, { recursive: true })
let failed = 0, whole = false
const says = (ok: boolean, what: string): void => { if (!ok) failed++; console.log(`${ok ? 'ok   ' : 'FAILS'} ${what}`) }

await driveBuild(3000, async (page, url) => {
  // --large: the largest words in a small window.
  const large = args.includes('--large')
  await page.setViewportSize(large ? { width: 1100, height: 700 } : { width: 1280, height: 800 })
  // A headless page reads no settings: in the largest words it runs by its own clock, as a player's does.
  if (large) await page.addInitScript((words) => { localStorage.setItem('dinopark.settings', JSON.stringify({ words })) }, WORD_SIZES.at(-1)!)
  page.on('pageerror', (e) => says(false, `the page threw: ${e.message}`))
  const step = (s: number): Promise<void> => page.evaluate((n) => { const g = (window as Hooked).__areas!; for (let left = n; left > 0.001;) { const d = Math.min(left, left > 0.4 ? 0.2 : 0.1); g.step(d); left -= d } }, s)
  const words = (q: string): Promise<string> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.trim().replace(/\s*\n\s*/g, ' / ')).join(' || ').slice(0, 400), q)
  const shot = async (n: string): Promise<void> => { await page.screenshot({ path: join(out, `${n}.jpg`), type: 'jpeg', quality: 80 }); console.log(`      picture ${n}.jpg`) }
  const isle = async (): Promise<Isle> => JSON.parse(await page.evaluate(() => JSON.stringify((window as Hooked).__areas!.isle(), (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v))), (_, v) => (v?.cells && v.$ ? (v.$ === 'Uint8Array' ? Uint8Array : Int16Array).from(v.cells as number[]) : v)) as Isle
  const view = (): Promise<{ x: number; z: number; half: number }> => page.evaluate(() => { const { x, z, half } = (window as Hooked).__areas!.view(); return { x, z, half } })
  const pageOf = (x: number, z: number): Promise<{ x: number; y: number }> => page.evaluate(([a, b]) => (window as Hooked).__areas!.pageOf(a!, b!), [x, z])
  const over = async (p: { x: number; y: number }): Promise<void> => { await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.3) }
  const click = async (p: { x: number; y: number }): Promise<void> => { await over(p); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.2) }
  /** Where a button is, and what scrolls it, if it lies beyond that one's edge. */
  const find = (sel: string): Promise<{ x: number; y: number; by: { x: number; y: number; down: number } | null } | null> => page.evaluate((s) => {
    const e = [...document.querySelectorAll<HTMLElement>(s)].find((o) => o.getBoundingClientRect().width > 0), b = e?.getBoundingClientRect()
    if (!e || !b) return null
    const x = b.left + b.width / 2, y = b.top + b.height / 2
    for (let o = e.parentElement; o; o = o.parentElement) { const r = o.getBoundingClientRect(); if (/auto|scroll/.test(getComputedStyle(o).overflowY) && o.scrollHeight > o.clientHeight + 1 && (y > r.bottom - 4 || y < r.top + 4)) return { x, y, by: { x: r.left + r.width / 2, y: r.top + r.height / 2, down: y > r.bottom - 4 ? 60 : -60 } } }
    return { x, y, by: null }
  }, sel)
  /** Pressed where it is; one further down a card after the wheel over that card, as a player comes to it. */
  const press = async (sel: string): Promise<boolean> => {
    let at = await find(sel)
    for (let n = 0; n < 30 && at?.by; n++) {
      await page.mouse.move(at.by.x, at.by.y)
      await page.mouse.wheel(0, at.by.down)
      // Till it stands: a slow machine draws the card some pictures later.
      for (let was = NaN, k = 0; k < 20 && at && at.y !== was; k++) { was = at.y; await page.waitForTimeout(250); at = await find(sel) }
    }
    if (at) await click(at)
    return at !== null
  }
  const plot = (q: number): Promise<{ x: number; y: number }> => pageOf((colOf(q) + 0.5) * SQUARE_M, (rowOf(q) + 0.5) * SQUARE_M)
  const spot = (id: HeartId, c: number): Promise<{ x: number; y: number }> => pageOf(areaSpec(id).x + (xOf(c) + 0.5) * M, areaSpec(id).z + (yOf(c) + 0.5) * M)
  const inHand = (): Promise<string> => words('.ar .tip')
  const open = async (): Promise<void> => {
    await page.goto(url(`index.html?areas=1${large ? '' : '&headless=1'}&seed=${flag('seed', '5')}&days=${flag('days', '11')}`))
    await page.waitForFunction(() => (window as Hooked).__areas !== undefined, undefined, { timeout: 300_000 })
    // A tray and a window stand at once: they come up in the browser's own time, and on a slow machine a press went where one was not yet.
    await page.addStyleTag({ content: '*,*::before,*::after{animation-duration:0s!important;transition-duration:0s!important;scroll-behavior:auto!important}' })
    await step(3)
    await page.keyboard.press('Space')
    if (large) {
      const is = await page.evaluate(() => getComputedStyle(document.querySelector('.overlay')!).getPropertyValue('--words').trim())
      if (is !== String(WORD_SIZES.at(-1))) says(false, `the words are ${is || 'as ever'}, not ${WORD_SIZES.at(-1)} times as large`)
    }
  }

  const shown = (sel: string): Promise<boolean> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].some((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden'), sel)
  const free = async (): Promise<void> => { for (let n = 0; n < 5; n++) { await page.keyboard.press('Escape'); await step(0.1) } }
  const farOut = async (): Promise<void> => { await over({ x: 640, y: 380 }); for (let n = 0; n < 9; n++) { await page.mouse.wheel(0, 300); await step(0.1) } await step(1.2) }
  /** The best place, as it is named beside the list. It is looked for while the page draws: as many pictures as that takes. */
  const bestOne = async (): Promise<string> => { for (let n = 0; n < 80 && !/Best place in|Go to|No room/.test(await words('.ar .just')); n++) await step(0.6); return words('.ar .just') }
  /** To the best place with what he holds, and set down there: what the sign on it says. */
  const builds = async (): Promise<string> => {
    await press('.ar .just [data-a="showRoom"]')
    // The sign on the place itself: that of a zone, seen from over the island, is another, and gone by then.
    for (let n = 0; n < 40 && !/Build here/.test(await words('.chip.does')); n++) await step(0.4)
    await step(1.6)
    const says_ = await words('.chip.does')
    await press('.chip.does')
    await step(0.4)
    return says_
  }

  /** Whether the one key of a window can be pressed as the window opens, before any wheel. */
  const atHand = async (sel: string, what: string): Promise<void> => {
    const is = await page.evaluate((s) => {
      const b = [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getBoundingClientRect().width > 0), r = b?.getBoundingClientRect()
      return !b || !r ? null : { says: b.innerText.replace(/\s+/g, ' ').slice(0, 40), foot: Math.round(r.bottom), high: innerHeight, on: b.contains(document.elementFromPoint(r.left + r.width / 2, r.bottom - 4)) && b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + 4)) }
    }, sel)
    if (is) says(is.on, `${what}: "${is.says}" ${is.on ? 'is at hand' : 'is NOT at hand'}, its foot at ${is.foot} of ${is.high}`)
    else console.log(`      ${what}: no such key now`)
  }

  buy: if (wants('buy')) {
    await open()
    // A plot beside his land, once he can pay a hotel on it.
    const plotFor = (i: Isle): number | undefined => { const his = new Set(zonesOn(i).flatMap((z) => z.squares)); return forSaleNow(i).filter((x) => besides(x).some((n) => his.has(n))).find((x) => { const s = landSays(i, [x]); return s.no === null && s.uses.some((u) => u.use === 'resort' && u.priceM <= i.cashM) }) }
    let was = await isle()
    for (let n = 0; n < 20 && plotFor(was) === undefined; n++) { await page.evaluate(() => { const g = (window as Hooked).__areas!; g.skip(300); if (g.run().escape) g.answer() }); was = await isle() }
    const q = plotFor(was)
    if (q === undefined) { says(false, `no plot he can pay ($${was.cashM.toFixed(1)}M)`); break buy }
    await step(1)
    await press('.b-sign[data-sign="land"]')
    console.log(`      on the bar: ${await words('.b-tile')}`)
    await press('[data-b="tile:squares"]')
    await step(1.4)
    await over(await plot(q))
    console.log(`      pointed at: ${await words('.land-card')}`)
    await shot('buy-1-pointed')
    await click(await plot(q))
    await press('.land-card [data-v="resort"]')
    console.log(`      picked: ${await words('.land-card .use.on, .land-card .buy')}`)
    await shot('buy-2-picked')
    await atHand('.land-card .buy', 'the land')
    await press('.land-card .buy')
    await step(1.3)
    const now = await isle(), zone = now.areas.at(-1)!, v = await view()
    says(now.areas.length === was.areas.length + 1, `bought: ${zone.id}`)
    says(areaUnder(now, v)?.id === zone.id, `the middle of the view is on it (${areaUnder(now, v)?.id ?? 'nobody’s land'}), half the height ${Math.round(v.half)} m`)
    const sign = await words('.chip.here')
    says(/Resort/.test(sign) && /hotel/.test(sign), `over it: "${sign}"`)
    await shot('buy-3-bought')
    await step(4)
    says((await words('.chip.here')) === sign, 'and four seconds later')
    await step(6)
    says((await words('.chip.here')) === '', 'gone after ten')
    // The houses he can build there, under their own name; and, once the hotel manager has asked him, no heading under a button.
    for (let n = 0; n < 24 && !(await isle()).host; n++) { await page.evaluate(() => { const g = (window as Hooked).__areas!; g.skip(300); if (g.run().escape) g.answer(); g.act({ do: 'host', says: 'no' }) }) }
    await step(1)
    await press('.b-sign[data-sign="houses"]')
    await step(1.4)
    says(/^Hotel/.test(await words('.ar .tools .tile')) && !/Resort/.test(await words('.ar .tools .tile')), `among the buildings: ${(await words('.ar .tools .tile')).slice(0, 60)}`)
    const over_ = await page.evaluate(() => { const l = document.querySelector<HTMLElement>('.ar .tools')!, sub = [...l.querySelectorAll<HTMLElement>('.sub')].at(-1), b = l.querySelector<HTMLElement>('.beds button'); if (!sub || !b) return null; const r = document.createRange(); r.selectNodeContents(sub); return { says: sub.innerText, foot: r.getBoundingClientRect().bottom, top: b.getBoundingClientRect().top } })
    if (over_) says(over_.foot <= over_.top + 1, `"${over_.says}" ends at ${Math.round(over_.foot)}, and the button under it begins at ${Math.round(over_.top)}`)
    else console.log('      nobody has asked him about the rooms here')
    await shot('buy-4-houses')
    // With the new zone among them, once he has the money: the best place for a hotel, from over the whole island, and for one of his on its way.
    for (let n = 0; n < 40 && (await isle()).cashM < 34; n++) await page.evaluate(() => { const g = (window as Hooked).__areas!; g.skip(300); if (g.run().escape) g.answer() })
    await step(1)
    await free()
    await openList(page, 'build', () => step(0.3))
    await page.evaluate(() => document.querySelector<HTMLElement>(`.ar .tools [data-v='{"kind":"resort"}']`)?.click())
    await step(0.2)
    await farOut()
    says(/Best place in/.test(await bestOne()), `a hotel from over the island, with ${zone.id} his: "${await bestOne()}", signs "${await words('.chip.here')}"`)
    await shot('buy-5-hotel')
    const at = await builds(), then = await isle(), more = then.areas.find((x) => x.resorts.length > (now.areas.find((y) => y.id === x.id)?.resorts.length ?? 0))
    console.log(`      "${at}": the hotel stands in ${more?.id ?? 'no zone'}`)
    await free()
    const from = then.areas.find((x) => x.id !== zone.id && x.site.pens.length > 1)!, pen = from.site.pens[0]!
    await page.evaluate(([i, v]) => { const g = (window as Hooked).__areas!; g.enter(i as HeartId); g.look(v as never) }, [from.id, { x: areaSpec(from.id).x + (xOf(pen.corner) + 2) * M, z: areaSpec(from.id).z + (yOf(pen.corner) + 2) * M, half: 120 }] as const)
    await step(0.4)
    await click(await spot(from.id, pen.corner + W + 1))
    await step(0.6)
    await press('.run-animal [data-action="crate"]')
    says(/Best place in|Go to/.test(await bestOne()), `${pen.name} of ${from.id} on its way to another zone: "${await bestOne()}"`)
    await shot('buy-6-moves')
    await free()
  }

  tower: if (wants('tower')) {
    await open()
    // Where no platform has its three kinds in view: the way to one, by its own button; and the tower is in the hand again after it.
    let button = '', zone: HeartId | null = null
    for (const a of (await isle()).areas) {
      await free()
      await page.evaluate((id) => (window as Hooked).__areas!.enter(id as HeartId), a.id)
      await step(1.3)
      await openList(page, 'build', () => step(0.3))
      if (!(await page.evaluate(() => { const b = document.querySelector<HTMLElement>(`.ar .tools [data-v='{"kind":"tower"}']`); b?.click(); return b !== null }))) continue
      for (let n = 0; n < 60 && !(await shown('.ar .just [data-a="makeRoom"]')); n++) await step(0.5)
      button = await words('.ar .just [data-a="makeRoom"], .ar .just [data-a="showRoom"]')
      zone = a.id
      if (/^(Move|Buy) /.test(button)) break
    }
    if (!/^(Move|Buy) /.test(button)) { console.log(`      no animal of his makes a place for a tower here: "${button}"`); break tower }
    const was = await isle()
    await press('.ar .just [data-a="makeRoom"]')
    for (let n = 0; n < 40 && !(await shown('.chip.does')); n++) await step(0.4)
    await step(1.6)
    const at = await words('.chip.does')
    await press('.chip.does')
    await step(0.6)
    const held = await page.evaluate(() => document.querySelector('.ar .tools .on:not([data-a="tab"])')?.textContent?.trim() ?? ''), rings = await words('.ar .chips .chip')
    says(/tower/i.test(held) && /3\/3/.test(rings) && (await isle()).cashM < was.cashM, `a tower in ${zone}: "${button}", "${at}", and then "${held.slice(0, 30)}" is in the hand; over the platforms ${rings.slice(0, 120)}`)
    await shot('tower-1-moved')
  }

  yard: if (wants('yard')) {
    await open()
    // Somebody who is hungry: a keeper yard for him from the Threat list, chosen from over the whole island.
    const hungry = (i: Isle) => readIsle(i).areas.flatMap((a) => a.site.pens.filter((p) => !p.kept).map((p) => ({ area: a.area.id, pen: p.pen })))
    let now = await isle()
    for (let n = 0; n < 30 && (!hungry(now).length || now.cashM < 9); n++) { await page.evaluate(() => { const g = (window as Hooked).__areas!; g.skip(300); if (g.run().escape) g.answer() }); now = await isle() }
    if (!hungry(now).length) { says(false, 'nobody is hungry here'); break yard }
    for (const { area, pen } of hungry(now)) {
      await free()
      await press('.b-bar [data-b="do:threat"]')
      const key = await page.evaluate((name) => { const key = [...document.querySelectorAll<HTMLElement>('.run-threatens [data-action="open"]')].find((b) => b.textContent === name)?.dataset.key; return key && document.querySelector(`.run-threatens [data-how="feed"][data-key="${key}"]`) ? key : null }, pen.name)
      if (key === null) { says(false, `${pen.name} of ${area} is hungry, and the Threat list does not say so: ${(await words('.run-threatens')).slice(0, 200)}`); await shot('yard-0-threat'); continue }
      await press(`.run-threatens [data-how="feed"][data-key="${key}"]`)
      await step(1.4)
      const near = await words('.ar .just')
      await farOut()
      const far = await bestOne(), signs = await words('.chip.here')
      await shot(`yard-1-${pen.name}`)
      const yards = (i: Isle): number => i.areas.find((x) => x.id === area)!.site.buildings.length, was = yards(now)
      if (!/Best place in/.test(far)) { console.log(`      ${pen.name} of ${area}: no yard feeds him; near it said "${near}", from over the island "${far}", signs "${signs}"`); continue }
      const at = await builds(), then = await isle()
      says(yards(then) === was + 1 && !hungry(then).some((h) => h.area === area && h.pen.id === pen.id), `${pen.name} of ${area}: "${far}", signs "${signs}", then "${at}", and he is ${hungry(then).some((h) => h.pen.name === pen.name) ? 'hungry yet' : 'fed'} (near it said "${near}")`)
      await shot(`yard-2-${pen.name}`)
      now = then
    }
  }

  if (wants('hand')) {
    await open()
    const now = await isle(), first = now.areas[0]!.id, other = now.areas.find((a) => a.id !== first && kindOf(a.id) !== 'landing')!.id
    const free = forSaleNow(now), his = new Set(zonesOn(now).flatMap((z) => z.squares)), wild = free.find((x) => besides(x).filter((n) => his.has(n)).length === 0 && x > 20) ?? free[0]!
    const TILES: readonly (readonly [list: 'build' | 'garden' | 'rides' | 'animals' | 'range', sel: string, name: RegExp])[] = [
      ['build', `.ar .tools [data-v='{"kind":"resort"}']`, /Hotel/], ['build', `.ar .tools [data-v='{"kind":"nursery"}']`, /Nursery/], ['build', `.ar .tools [data-v='{"kind":"building","what":"yard"}']`, /yard/], ['build', `.ar .tools [data-v='{"kind":"tower"}']`, /tower/i],
      ['animals', `.ar .tools [data-v*='"kind":"pen"']`, /./], ['range', `.ar .tools [data-v*='"kind":"range"']`, /field/i], ['garden', '.ar .tools [data-id="bench"]', /Bench/], ['garden', '.ar .tools [data-id="hedge"]', /Hedge/], ['rides', '.ar .tools [data-id="line"], .ar .tools .dp-tile', /Gondola/],
    ]
    const zone = zonesOn(now).find((z) => z.id === other)!, middle = zone.squares[0]!
    for (const [i, [list, sel, name]] of TILES.entries()) {
      if (i >= Number(flag('first', '99'))) break
      await page.evaluate((id) => { (window as Hooked).__areas!.enter(id as HeartId) }, first)
      await step(1.2)
      await openList(page, list, () => step(0.3))
      const there = await page.evaluate((s) => { const b = document.querySelector<HTMLElement>(s); b?.click(); return b?.innerText.replace(/\s+/g, ' ') ?? null }, sel)
      if (there === null) { console.log(`      ${list}: no such tile (${sel})`); continue }
      await over({ x: 640, y: 380 })
      const near = await inHand()
      for (let n = 0; n < 9; n++) { await page.mouse.wheel(0, 300); await step(0.1) }
      await step(1.5)
      await over(await plot(middle))
      const far = await inHand(), lit = await words('.chip.here'), room = i === 0 ? await bestOne() : await words('.ar .just')
      says(name.test(far), `${there}: from over the island "${far}", signs "${lit}", beside the list "${room}" (near it said "${near.slice(0, 90)}")`)
      await over(await plot(wild))
      const wilds = await inHand()
      says(/Not your land/.test(wilds), `  over land that is not his: "${wilds}"`)
      if (i < 1 || i === 6) await shot(`hand-${i}-far`)
      await click(await plot(middle))
      await step(1.3)
      await over({ x: 640, y: 420 })
      const down = await inHand(), held = await page.evaluate(() => document.querySelector('.ar .tools .on:not([data-a="tab"])')?.textContent?.trim() ?? '')
      says(held !== '', `  down in ${other}: "${held.slice(0, 60)}" is in the hand, "${down.slice(0, 90)}"`)
      if (i === 0) {
        // Over the nearest land that is not his, from near.
        const v = await view(), near_ = free.map((x) => ({ x, d: Math.hypot((colOf(x) + 0.5) * SQUARE_M - v.x, (rowOf(x) + 0.5) * SQUARE_M - v.z) })).sort((a, b) => a.d - b.d)[0]!.x
        await page.evaluate((to) => { (window as Hooked).__areas!.look(to) }, { x: (colOf(near_) + 0.5) * SQUARE_M, z: (rowOf(near_) + 0.5) * SQUARE_M, half: 260 })
        await step(0.3)
        await over({ x: 640, y: 400 })
        says(/Not your land/.test(await inHand()), `  over the plot beside it, from near: "${await inHand()}"`)
        await shot('hand-0-near')
      }
      await page.keyboard.press('Escape')
      await step(0.3)
      await page.keyboard.press('Escape')
      await step(0.3)
    }
  }

  /** The page of a design, from the babies' list where they are bred. */
  const design = async (): Promise<void> => {
    const brood = (await isle()).areas.find((a) => a.brood)
    if (brood) await page.evaluate((id) => (window as Hooked).__areas!.enter(id as HeartId), brood.id)
    await step(1.2)
    await openList(page, 'young', () => step(0.3))
    await press('.ar .tools [data-b="want"]')
    await step(0.2)
  }

  if (wants('keys')) {
    await open()
    // Each window that can stand open, and the keys of the bar: one press does what the key says, whatever stands open.
    const WINDOWS: readonly (readonly [name: string, open: () => Promise<unknown>, sel: string])[] = [
      ['the handbook', async () => { await press('[data-b="book:menu"]'); await press('.b-win [data-b="handbook"]'); await page.waitForSelector('.hb', { timeout: 20_000 }) }, '.hb'],
      ['the inbox', () => press('.b-bar [data-b="book:inbox"]'), '.b-win'],
      ['the menu', () => press('.b-bar [data-b="book:menu"]'), '.b-win'],
      ['the land', async () => { await press('.b-sign[data-sign="land"]'); await press('[data-b="tile:squares"]'); await step(1) }, '.land-card'],
      ['the garden', async () => { await press('.b-sign[data-sign="garden"]'); await step(1.4) }, '.ar .tools'],
      ['the threats', () => press('.b-bar [data-b="do:threat"]'), '.run-threatens'],
      ['a design', design, '.breed.book'],
      ['an animal', async () => { await openList(page, 'animals', () => step(0.2)); await page.evaluate(() => document.querySelector<HTMLElement>('.ar .tools [data-a="find"]')?.click()); await step(1.3) }, '.run-animal'],
    ]
    const KEYS: readonly (readonly [name: string, sel: string, does: () => Promise<boolean>])[] = [
      ['the money', '.b-bar [data-b="book:money"]', async () => (await words('.b-win h2')) === 'Money'],
      ['Buildings', '.b-sign[data-sign="houses"]', async () => { await step(1.2); return /Hotel/.test(await words('.ar .tools .tile')) }],
    ]
    for (const [name, opens, sel] of WINDOWS.filter(([w]) => w.includes(flag('only', '')))) for (const [key, at, does] of KEYS) {
      await free()
      await opens()
      await step(0.2)
      if (!(await shown(sel))) { says(false, `${name} did not open`); await shot(`keys-${name.replaceAll(' ', '-')}`); break }
      if (large && key === KEYS[0]![0]) await shot(`large-${name.replaceAll(' ', '-')}`)
      if (key === KEYS[0]![0] && name === 'the threats') await atHand('.run-threatens .buy', name)
      if (key === KEYS[0]![0] && name === 'the inbox') {
        await press('.b-letter:not(.open) .b-key')
        await step(0.2)
        if (large) await shot('large-a-letter')
        await atHand('.b-letter.open .acts button', 'a letter')
      }
      // In the largest words a window may lie over the bar as well: then there is no key to press.
      if (await page.evaluate(([s, w]) => { const b = document.querySelector<HTMLElement>(s!)!.getBoundingClientRect(), on = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !on?.closest('.b-bar') && !!on?.closest(w!) }, [at, sel])) { says(large, `${name} lies over ${key}`); continue }
      await press(at)
      await step(0.2)
      const done = await does(), stays = (sel === '.b-win' ? false : sel === '.ar .tools' ? key !== 'Buildings' && (await shown(sel)) : await shown(sel))
      if (name === 'the handbook') await shot(`keys-after-${key.replaceAll(' ', '-')}`)
      says(done && !stays, `with ${name} open one press on ${key} ${done ? 'does it' : 'does not do it'}${stays ? `, and ${name} is still there` : ''}`)
    }
    // What he had drawn of land is there again after a look at the money.
    await free()
    const free_ = forSaleNow(await isle())[3]!
    await WINDOWS[3]![1]()
    await click(await plot(free_))
    await press('.b-bar [data-b="book:money"]')
    await press('.b-bar [data-b="book:money"]')
    await WINDOWS[3]![1]()
    says(/1 plot/.test(await words('.land-card')), `the plot he had drawn is drawn yet after a look at the money: "${(await words('.land-card')).slice(0, 40)}"`)
    await free()
    await WINDOWS[0]![1]()
    await press('.hb input')
    await page.keyboard.type('fence')
    says((await page.evaluate(() => document.querySelector<HTMLInputElement>('.hb input')?.value)) === 'fence', `letters typed into the handbook's search stand there; it lists ${(await words('.hb .list')).slice(0, 90)}`)
    await shot('keys-search')
    await page.keyboard.press('Escape')
  }

  if (wants('tray')) {
    await open()
    const firstShown = (): Promise<string> => page.evaluate(() => { const l = document.querySelector<HTMLElement>('.ar .tools')!, from = l.getBoundingClientRect().left; return `${Math.round(l.scrollLeft)} ${[...l.querySelectorAll<HTMLElement>('.tile,.dp-tile')].find((t) => t.getBoundingClientRect().left >= from - 1 && !t.classList.contains('half'))?.innerText.split('\n')[0] ?? ''}` })
    await press('.b-sign[data-sign="garden"]')
    await step(1.2)
    const at = await firstShown()
    await press('.b-more:not(.back)')
    // It goes along in the browser's own time.
    for (let n = 0; n < 12 && (await firstShown()) === at; n++) await page.waitForTimeout(600)
    await page.waitForTimeout(900)
    await step(0.2)
    const along = await firstShown()
    const feeder = await page.evaluate(() => { const b = document.querySelector<HTMLElement>('.ar .tools [data-id="rack"]'); b?.scrollIntoView({ inline: 'center' }); const c = b?.getBoundingClientRect(); return c ? { x: c.left + c.width / 2, y: c.top + c.height / 2 } : null })
    if (feeder) { await step(0.2); await over(feeder); says((await words('.b-tip')) === 'Hay and leaves', `pointed at, the feeder's tile says "${await words('.b-tip')}"`); await shot('tray-1-feeder') }
    await press('.b-sign[data-sign="garden"]')
    await step(0.3)
    await press('.b-sign[data-sign="garden"]')
    await step(0.4)
    await shot('tray-2-again')
    says(along !== at && (await firstShown()) === at, `the garden's tray opened at "${at}", went along to "${along}", and opens again at "${await firstShown()}"`)
    // A topiary set down and taken away again, which costs money here as few of the garden's things do: what the hand says, and what rises.
    await free()
    const here = (await isle()).areas[0]!, bare = here.site.kind.findIndex((k, c) => k === 0 && here.site.terrain[c] === 'open' && xOf(c) > 6 && xOf(c) < 24 && yOf(c) > 6 && yOf(c) < 16)
    await page.evaluate(([i, v]) => { const g = (window as Hooked).__areas!; g.enter(i as HeartId); g.look(v as never) }, [here.id, { x: areaSpec(here.id).x + (xOf(bare) + 0.5) * M, z: areaSpec(here.id).z + (yOf(bare) + 0.5) * M, half: 110 }] as const)
    await step(0.3)
    await openList(page, 'garden', () => step(0.2))
    const takes = async (id: string): Promise<void> => { await page.evaluate((x) => document.querySelector<HTMLElement>(`.ar .tools [data-id="${x}"]`)?.click(), id); await step(0.2) }
    await takes('topiary')
    const p = await spot(here.id, bare), before = (await isle()).areas[0]!.site.decor?.length ?? 0
    await click(p)
    const stood = (await isle()).areas[0]!.site.decor?.length ?? 0
    const cash = (await isle()).cashM
    await takes('take')
    await click(p)
    // One that came along with an animal was free, and nothing comes back for it.
    const now = (await isle()).areas[0]!.site.decor?.length ?? 0, rises = await words('.ar .float'), paid = (await isle()).cashM > cash + 0.01
    says(stood === before + 1 && now === before && !/Nothing/.test(await inHand()) && /\+\$/.test(rises) === paid, `a piece taken away where it was set down (${before}, ${stood}, ${now}): the hand says "${await inHand()}", ${paid ? `and "${rises}" rises` : `it was free, and "${rises}" rises`}`)
    await shot('tray-3-taken')
    await over({ x: p.x + 160, y: p.y + 60 })
    says(/Nothing/.test(await inHand()), `farther on it says "${await inHand()}"`)
  }

  sell: if (wants('sell')) {
    await open()
    let now = await isle()
    const pays = (i: Isle) => i.areas.flatMap((a) => a.site.pens.flatMap((pen) => { const b = bestBuyer(i, a.id, pen.id), ownM = penSellsM(a.site, pen); return b && b.paysM > ownM + 0.05 ? [{ a, pen, b, ownM }] : [] }))
    // Whoever is breaking out just then has no card to sell him from: somebody else, or a while later (seed 5, 2026-12-31).
    const calm = async (): Promise<ReturnType<typeof pays>> => { const alarm = await words('.b-news.alarm p'); return pays(now).filter(({ a, pen }) => !alarm.includes(pen.name) && !a.site.broken.includes(pen.id)) }
    let asked = await calm()
    for (let n = 0; n < 12 && !asked.length; n++) { await page.evaluate(() => { const g = (window as Hooked).__areas!; g.skip(300); if (g.run().escape) g.answer() }); await step(0.3); now = await isle(); asked = await calm() }
    const [one] = asked
    if (!one) { says(false, 'nobody asks for any of his'); break sell }
    await page.evaluate(([i, v]) => { const g = (window as Hooked).__areas!; g.enter(i as HeartId); g.look(v as never) }, [one.a.id, { x: areaSpec(one.a.id).x + (xOf(one.pen.corner) + 2) * M, z: areaSpec(one.a.id).z + (yOf(one.pen.corner) + 2) * M, half: 120 }] as const)
    await step(0.4)
    await click(await spot(one.a.id, one.pen.corner + W + 1))
    await step(0.6)
    const card = await words('.run-animal')
    says(new RegExp(`Sell to .*\\$${one.b.paysM.toFixed(1)}M.*Sell `).test(card), `${one.pen.name}: his card says "${card.slice(card.indexOf('Move to another'), card.indexOf('Move to another') + 170)}"`)
    says(/Move to another zone\W+from \$1\.0M/.test(card), 'and "from $1.0M" on the way to another zone')
    await shot('sell-1-card')
    await press('.run-animal [data-b="send"]')
    const asks = await words('.run-animal [data-b="send"]')
    if (!asks.includes('?')) {
      const at = await find('.run-animal [data-b="send"]')
      console.log(`      the first press asked nothing; the button at ${JSON.stringify(at)}, there lies ${await page.evaluate((p) => { const e = p && document.elementFromPoint(p.x, p.y); return e ? `${e.tagName}.${e.className}` : 'nothing' }, at)}`)
      await shot('sell-1-asks')
    }
    await press('.run-animal [data-b="send"]')
    await step(0.3)
    const gone = await isle()
    says(!gone.areas.some((a) => a.site.pens.some((x) => x.name === one.pen.name)) && gone.cashM > now.cashM + one.ownM, `two presses ("${asks}") sold him: ${now.cashM.toFixed(1)} to ${gone.cashM.toFixed(1)}; "${await words('.b-news p')}"`)
    await openList(page, 'animals', () => step(0.2))
    console.log(`      under the dinosaur: ${await words('.b-pages button')}`)
    await press('.b-pages [data-b="page:orders"]')
    await step(0.3)
    says(/Pays \$/.test(await words('.breed.book')), 'and the buyers open from there')
    await shot('sell-2-buyers')
    await atHand('.breed .note .go button', 'the buyers')
  }

  if (wants('move')) {
    await open()
    const now = await isle(), out_ = await words('.b-news.alarm p'), calm = (x: Isle['areas'][number]) => x.site.pens.filter((p) => !out_.includes(p.name) && !x.site.broken.includes(p.id))
    const a = now.areas.find((x) => x.site.pens.length > 1 && calm(x).length > 0)!, pen = calm(a)[0]!
    // Whoever is about to break out has his fence first, and then whoever is next: the news has room for nobody else meanwhile.
    for (let n = 0; n < 6; n++) {
      const alarm = await words('.b-news.alarm p')
      if (alarm === '') break
      for (const x of now.areas) for (const p of x.site.pens) if (alarm.includes(p.name)) await page.evaluate(([area, id]) => { (window as Hooked).__areas!.act({ do: 'site', area: area as HeartId, action: { type: 'fence', id: id as number, fence: 'electric' } }) }, [x.id, p.id] as const)
      await step(0.3)
    }
    await page.evaluate(([i, v]) => { const g = (window as Hooked).__areas!; g.enter(i as HeartId); g.look(v as never) }, [a.id, { x: areaSpec(a.id).x + (xOf(pen.corner) + 2) * M, z: areaSpec(a.id).z + (yOf(pen.corner) + 2) * M, half: 120 }] as const)
    await step(0.4)
    await click(await spot(a.id, pen.corner + W + 1))
    await step(0.6)
    await press('.run-animal [data-action="crate"]')
    // The place is looked for while the page draws: as many pictures as that takes.
    for (let n = 0; n < 60 && !/Best place in|Go to/.test(await words('.ar .just')); n++) await step(0.6)
    const best = await words('.ar .just')
    await press('.ar .just [data-a="showRoom"]')
    for (let n = 0; n < 40 && !(await shown('.chip.does')); n++) await step(0.4)
    const signs = await words('.chip.here')
    // Once the map stands.
    await step(1.6)
    await press('.chip.does')
    await step(0.4)
    const there = (await isle()).areas.find((x) => x.id !== a.id && x.site.pens.some((p) => p.name === pen.name))
    says(there !== undefined, `${pen.name} from ${a.id}: "${best}", then "${signs}", and he is in ${there?.id ?? 'no other zone'}`)
    // While somebody is about to break out the news has that alone.
    if ((await words('.b-news.alarm p')) === '') says(new RegExp(`${pen.name} is in `).test(await words('.b-news p')), `the news: "${await words('.b-news p')}"`)
    else console.log(`      the news has the alarm: "${await words('.b-news p')}"`)
    await shot('move-1-there')
  }

  lab: if (wants('lab')) {
    await open()
    await design()
    const now = await isle(), kind = now.areas.flatMap((a) => a.brood?.clutches ?? []).find((c) => c.eggs.some((e) => !e.wrote))?.species
    if (!kind) { says(false, 'no eggs to add to'); break lab }
    await press(`[data-b="kind"][data-v="${kind}"]`)
    // A color nobody of the kind has, so that the way to it goes through the lab.
    for (const c of await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.breed [data-b="tin"][data-side="1"]')].flatMap((b) => b.dataset.v || []))) { await press(`.breed [data-b="tin"][data-side="1"][data-v="${c}"]`); if (await page.locator('.breed [data-b="toLab"]').count()) break }
    const name = await page.evaluate(() => document.querySelector<HTMLInputElement>('.breed [data-b="wantName"]')?.value ?? '')
    await shot('lab-1-design')
    if (!(await press('.breed [data-b="toLab"]'))) { says(false, `the design of a ${kind} leads to no lab: ${(await words('.breed')).slice(0, 200)}`); break lab }
    await step(0.2)
    says((await words('.breed .for')).includes(name) && (await page.locator('.breed .lab2 .e.on').count()) === 1, `the lab says for which design ("${await words('.breed .for')}") and has chosen an egg: ${(await words('.breed .turn')).slice(0, 120)}`)
    await shot('lab-2-lab')
    await atHand('.breed .turn button', 'the lab')
    await press('.breed .tabs [data-v="want"]')
    await step(0.2)
    says((await page.evaluate(() => document.querySelector<HTMLInputElement>('.breed [data-b="wantName"]')?.value ?? '')) === name && (await page.locator('.breed [data-b="toLab"]').count()) > 0, `back on its page it is the design he left, ${name}`)
  }

  pull: if (wants('pull')) {
    await open()
    const now = await isle(), a = now.areas.find((x) => kindOf(x.id) === 'stables')
    if (!a) { says(false, 'he has no stables'); break pull }
    const { id } = a, gates = rideGates(a)!, all = Array.from({ length: W * H }, (_, c) => c)
    if (a.ride) await page.evaluate((x) => (window as Hooked).__areas!.act({ do: 'ride', area: x as HeartId, line: null }), id)
    const bare = (await isle()).areas.find((x) => x.id === id)!
    const via = all.map((_, k) => all[(k * 137 + 61) % all.length]!).find((c) => {
      const one = rideOn(bare, [gates.out], c), line = one && [gates.out, ...one], two = line && rideOn(bare, line, gates.home)
      return two !== null && two !== undefined && line!.length > 7 && line!.length + two.length < 40 && tryAct(now, { do: 'ride', area: id, line: [...line!, ...two] }).ok
    })
    if (via === undefined) { says(false, `${id}: the rules know no trail here`); break pull }
    await page.evaluate(([i, v]) => { const g = (window as Hooked).__areas!; g.enter(i as HeartId); g.look(v as never) }, [id, { x: areaSpec(id).x + xOf(gates.out) * M, z: areaSpec(id).z + (yOf(gates.out) + 2) * M, half: 170 }] as const)
    await step(0.4)
    await openList(page, 'rides', () => step(0.3))
    await page.evaluate(() => document.querySelector<HTMLElement>(`.ar .tools [data-v='{"kind":"loop"}']`)?.click())
    await step(1)
    await over({ x: 400, y: 300 })
    const before = await view()
    await page.mouse.down()
    await page.mouse.move(440, 330, { steps: 4 })
    await step(0.1)
    await page.mouse.up()
    await step(0.2)
    const slid = await view()
    says(Math.hypot(slid.x - before.x, slid.z - before.z) > 10, 'a press beside it moves the map')
    const out_ = [gates.out, ...rideOn(bare, [gates.out], via)!], home = rideOn(bare, out_, gates.home)!
    const still = await view(), pull = async (cells: readonly number[]): Promise<void> => { for (const c of cells) { const p = await spot(id, c); await page.mouse.move(p.x, p.y, { steps: 2 }); await step(0.04) } }
    await over(await spot(id, gates.out))
    await page.mouse.down()
    await pull(out_.slice(1))
    const half = await inHand()
    await shot('pull-1-half')
    await page.mouse.up()
    await step(0.2)
    const after = await view()
    says(Math.hypot(after.x - still.x, after.z - still.z) < 1, `pulled from the red arch to ${xOf(via)},${yOf(via)}: the map stands, and it says "${half}"`)
    await over(await spot(id, via))
    await page.mouse.down()
    await pull(home.slice(0, 3))
    await pull([...home.slice(0, 2)].reverse())
    await pull(home)
    await shot('pull-2-home')
    await page.mouse.up()
    await step(0.3)
    const laid = (await isle()).areas.find((x) => x.id === id)!.ride
    says(laid !== null && laid !== undefined && laid[0] === gates.out && laid.at(-1) === gates.home, `pulled on to the blue arch and let go: a trail of ${laid?.length ?? 0} squares; ${await words('.b-news p')}`)
    await shot('pull-3-laid')
  }
  whole = true
})
if (!whole) says(false, 'the run broke off')
console.log(failed ? `${failed} FAILED` : 'all ok')
if (failed) process.exitCode = 1
