/** Rules 3 and 4 of tools/areas/knownBefore.ts: what he has in his hand he still has after an alarm, half laid as it was; and the line about an animal at its fence does what it says whatever he holds. */
import { breakOf } from '../../../src/core/running/unrest.ts'
import { fieldOf } from '../../../src/core/areas/night.ts'
import { rideGates, rideOn } from '../../../src/core/areas/ride.ts'
import type { Isle } from '../../../src/core/areas/state.ts'
import { leadsOut } from '../../../src/core/control/cases.ts'
import type { Case } from '../../../src/core/control/state.ts'
import { areaSpec, type HeartId } from '../../../src/core/data/areas.ts'
import { KIND, N, cellOf, isPath, sideOf, xOf, yOf, type FbPark } from '../../../src/core/frontback/park.ts'
import { AHEAD, isleSet, setFor, unrestFor } from '../goesSoon.ts'
import { MONTH_TICKS } from '../../../src/core/data/breaks.ts'
import { isleTaken, zooTaken, type Taken } from './back.ts'
import { itsShare, type Asked, type Hooked } from './harness.ts'
import { LISTS, TIP, again, clear, isleOf, keep, open, parkOf, press, stateOf, text } from './page.ts'
import { over, purse, reads, spot } from './prices.ts'

/** What is in his hand, by the page alone: the tray, the tile that is pressed in it, the box beside it, and of a thing half laid what stands beside it with the pointer where it was. */
interface Hand { readonly tray: string; readonly tile: string; readonly held: string; readonly laid: string }
const handOf = async (asked: Asked, at: { x: number; y: number }): Promise<Hand> => {
  const { page, step } = asked
  await page.mouse.move(at.x - 3, at.y - 2); await page.mouse.move(at.x, at.y); await step(0.5)
  const box = await page.evaluate(() => { const seen = (s: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => !e.hidden && e.getBoundingClientRect().width > 0); return { tray: document.querySelector<HTMLElement>('.b-sign.on[data-b^="sign:"]')?.dataset.sign ?? '', tile: seen('.ar .tools .tile.on, .ar .tools .dp-tile.on, .fb-pal .dp-tile.on').map((e) => (e.querySelector('b, span')?.textContent ?? '').trim()).join() } })
  // Of what is laid so far the count and the price: how many would ride and who would see it are the park's, and an alarm changes that.
  const says = (await text(page, TIP)).split(/ \/ | \|\| /), laid = says.filter((l) => /squares|Finished|^Path|^Tunnel|^Hedge|pylon|station|track/i.test(l)).join(' / ')
  return { ...box, held: (await stateOf(page)).held, laid }
}

/** One of the things he can have in his hand, and how far he has come with it; `at`: where the pointer rests then. `pulls`: the button is down. */
interface InHand { readonly kind: string; readonly what: string; take(): Promise<{ x: number; y: number } | null>; readonly pulls?: true }
const REST = { x: 700, y: 420 }
const plain = (asked: Asked, t: Taken): InHand => ({
  kind: t.kind.replace('from a tray', 'tray').replace('from a card', 'card'), what: t.what,
  async take() {
    await clear(asked)
    if (!(await t.first())) return null
    await asked.page.mouse.move(REST.x, REST.y); await asked.step(0.2)
    if (!(await t.take())) return null
    await asked.step(1.2)
    if (t.then && !(await t.then())) return null
    return (await stateOf(asked.page)).held ? REST : null
  },
})
/** The first two pieces of a coaster by what the page lights: a place for its station, and one of the rings its track can go on to; where it rests then, or null where nothing is lit. */
async function twoLit(asked: Asked, on: (c: number) => Promise<{ x: number; y: number } | null>): Promise<{ x: number; y: number } | null> {
  const { page, step, seed } = asked
  let at: { x: number; y: number } | null = null
  for (const which of ['station', 'piece'] as const) {
    await step(0.6)
    const lit = await page.evaluate(() => { const w = window as Hooked; return ((w.__areas ?? w.__run)!.washes() as readonly { cells?: readonly number[]; cell?: number }[]).flatMap((x) => x.cells ?? (x.cell === undefined ? [] : [x.cell])) }), was = await stateOf(page)
    let laid = false
    // Of a station not every lit place is taken, so a few are tried.
    for (let k = 0; k < 8 && !laid && lit.length; k++) {
      const p = await on(lit[(seed * 7 + k * 11) % lit.length]!)
      if (!p || p.x < 240 || p.x > 1200 || p.y < 70 || p.y > 610) continue
      await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.2); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.5)
      laid = which === 'station' ? /Keep editing|Finished|Cannot finish/i.test(`${await text(page, '.ar .tools .dp-tile.on, .fb-pal .dp-tile.on')} ${await text(page, TIP)}`) : (await stateOf(page)).ground !== was.ground
      if (laid) at = p
    }
    if (!laid) return null
  }
  return at
}
/** Those half laid: a trail, a coaster's track, a path and a hedge pulled with the button down, a field with one corner. */
function halfLaid(asked: Asked, isle: Isle): readonly InHand[] {
  const { page, step, seed } = asked, press_ = (sel: string): Promise<boolean> => press(asked, `.ar ${sel}`)
  const click = async (p: { x: number; y: number }): Promise<void> => { await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.2); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.3) }
  const row = (cells: number, from: (k: number, of: Isle['areas'][number]) => boolean): readonly [HeartId, number] | null => {
    for (const a of isle.areas) { const free = (c: number): boolean => a.site.kind[c] === KIND.free && a.site.terrain[c] === 'open', c = Array.from({ length: N }, (_, x) => x).find((x) => xOf(x) < 21 && from(x, a) && Array.from({ length: cells }, (_, k) => k + 1).every((k) => free(x + k))); if (c !== undefined) return [a.id, c] }
    return null
  }
  const pulled = (id: string, what: string, at: readonly [HeartId, number] | null): readonly InHand[] => (at === null ? [] : [{
    kind: 'half laid', what, pulls: true,
    async take() {
      await clear(asked); await over(asked, at[0], at[1] + 2, 120); await open(asked, LISTS.garden)
      if (!(await press_(`.tools [data-id="${id}"]`))) return null
      const from = await spot(asked, at[0], at[1]), to = await spot(asked, at[0], at[1] + 3)
      await page.mouse.move(from.x, from.y); await step(0.2); await page.mouse.down()
      for (let k = 1; k <= 4; k++) { await page.mouse.move(from.x + ((to.x - from.x) * k) / 4, from.y + ((to.y - from.y) * k) / 4); await step(0.1) }
      return to
    },
  }])
  const stables = isle.areas.find((a) => rideGates(a)), gate = stables && rideGates(stables)!.out, via = gate === undefined ? undefined : Array.from({ length: N }, (_, k) => (k * 137 + 61 + seed) % N).find((c) => { const one = rideOn(stables!, [gate], c); return one !== null && one.length > 5 && one.length < 12 })
  return [
    ...(stables && via !== undefined ? [{ kind: 'half laid', what: 'a trail', async take() { await clear(asked); await over(asked, stables.id, via, 230); await open(asked, LISTS.rides); if (!(await press_(`.tools [data-v='{"kind":"loop"}']`))) return null; await step(1.2); await over(asked, stables.id, via, 230); const p = await spot(asked, stables.id, via); await click(p); return p } } satisfies InHand] : []),
    { kind: 'half laid', what: 'a coaster', async take() {
      const zone = isle.areas.find((a) => a.site.pens.length > 1) ?? isle.areas[0]!
      await clear(asked); await over(asked, zone.id, cellOf(14, 9), 200); await open(asked, LISTS.rides)
      if (!(await press_('.tools [data-action="shelf"][data-id="coaster:lay"]'))) return null
      return twoLit(asked, (c) => spot(asked, zone.id, c))
    } },
    ...pulled('path', 'a path', row(4, (c, a) => isPath(a.site.kind[c]!))), ...pulled('hedge', 'a hedge', row(4, (c, a) => a.site.kind[c] === KIND.free && a.site.terrain[c] === 'open')),
  ]
}

/** How the hand differs from what it was; '' where it is the same. */
const lost = (was: Hand, now: Hand, pulls: boolean): readonly [fault: string, says: string] =>
  now.held !== was.held && !now.held && !now.tile ? ['hand empty', `held "${was.tile || was.held}"`] : now.tile !== was.tile ? ['other in hand', `"${was.tile}", and then "${now.tile}"`] : now.held !== was.held && !pulls ? ['hand empty', `held ${was.held}, and then ${now.held || 'nothing'}`]
    : now.tray !== was.tray ? ['tray shut', `"${was.tray}", and then "${now.tray}"`] : was.laid && now.laid !== was.laid ? ['not as laid', `"${was.laid}", and then "${now.laid}"`] : ['', '']

/** Whoever can get out, one zone after another; that of `not` last, so that the view goes off to another zone where there is one. */
function outs(isle: Isle): readonly { readonly area: HeartId; readonly case: Case }[] {
  return isle.areas.flatMap((a) => a.site.pens.filter((p) => leadsOut(fieldOf(a), p.id)).slice(0, 2).map((p) => ({ area: a.id, case: { ...breakOf(a.site, [p.id], 77, false, []), road: 20 } })))
}
/** Something breaks out over what he has in his hand, is brought home, and he goes back. */
async function overAlarm(asked: Asked, all: readonly InHand[], sets: (n: number) => Promise<boolean>): Promise<void> {
  const { page, step, row } = asked
  for (const [n, h] of all.entries()) {
    const at = await h.take()
    if (!at) { await page.mouse.up(); continue }
    const was = await handOf(asked, at)
    // Where this one does not get out, the next does.
    let out = false
    for (let k = 0; k < 6 && !out; k++) out = await sets(n + k)
    if (!out) { if (h.pulls) await page.mouse.up(); continue }
    // The button is let go of while the control screen is up.
    await step(0.6); if (h.pulls) await page.mouse.up()
    await page.evaluate(async () => { const w = window as Hooked; if (w.__areas) w.__areas.answer(); else await w.__run!.answer() })
    await step(1)
    const now = await handOf(asked, at), [fault, says] = lost(was, now, h.pulls === true)
    row(`alarm, ${h.kind}`, h.what, fault, says)
    await clear(asked); await again(page); await step(0.2)
  }
}
const NEWS = '.b-news [data-b="news"]', WINDOW = '.run-threatens'
/** An animal is about to go for its fence, and he presses the line that says "Click here" with something in his hand: the window is up and stays, and what he held is there as it shuts; the same for an animal opened from it. */
async function overLine(asked: Asked, all: readonly InHand[], sets: () => Promise<void>): Promise<void> {
  const { page, step, row } = asked, isUp = async (sel: string): Promise<boolean> => (await text(page, sel)) !== ''
  // It stands at its fence the whole time: the clock is stopped, and every thing is asked of the same moment.
  await sets(); await step(0.3)
  // How long before it goes the bar says so is the page's: the clock goes on by steps till it does.
  for (let k = 0; k < 30 && !/click here/i.test(await text(page, '.b-news')); k++) { await page.evaluate(() => { const w = window as Hooked; (w.__areas ?? w.__run)!.skip(5) }); await step(0.15) }
  await keep(page)
  for (const h of all) {
    if (h.pulls) continue
    const at = await h.take()
    if (!at) continue
    const was = await handOf(asked, at), line = await text(page, '.b-news')
    // Another line is up, or nobody goes there after all: nothing is asked.
    if (!/click here/i.test(line)) { await clear(asked); await again(page); continue }
    const box = await page.evaluate((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null }, NEWS)
    await page.mouse.move(box!.x, box!.y); await step(0.1); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.6)
    const up = await isUp(WINDOW)
    row(`line, ${h.kind}`, h.what, up ? '' : 'no window', up ? '' : `"${line}"`)
    if (up) {
      await page.keyboard.press('Escape'); await step(0.8)
      const [fault, says] = lost(was, await handOf(asked, at), false)
      row(`line, and what he held`, h.what, fault, says)
      // And one of the animals in it: its card, and back.
      await page.mouse.move(box!.x, box!.y); await step(0.1); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.3)
      // Its rows stand still once it knows how soon guards are where: one animal a picture.
      await reads(asked)
      if (await press(asked, `${WINDOW} [data-action="open"]`)) {
        await step(1.2)
        const card = await isUp('.run-animal')
        row('line, an animal in its window', h.what, card ? '' : 'no card', '')
        await page.keyboard.press('Escape'); await step(1.4)
        const [then, how] = lost(was, await handOf(asked, at), false)
        if (card) row('line, an animal, and what he held', h.what, then, how)
      }
    }
    await clear(asked); await again(page); await step(0.2)
  }
}

/** Which of them this part asks: "alarm half", "line card". */
const about = (asked: Asked): string => asked.only.split(' ').slice(1).join(' ')
const parted = <T extends { readonly kind: string }>(asked: Asked, all: readonly T[]): readonly T[] => itsShare(asked, all.filter((h) => h.kind.startsWith(about(asked))))
/** His islands start with nobody at a fence and money for anything. */
async function isleHands(asked: Asked): Promise<readonly InHand[]> { await purse(asked, 900); await asked.step(0.2); await keep(asked.page); const isle = await isleOf(asked.page); const half = 'half laid'.startsWith(about(asked)); return parted(asked, [...(about(asked) === 'half' ? [] : (await isleTaken(asked)).map((t) => plain(asked, t))), ...(half ? halfLaid(asked, isle) : [])]) }
async function zooHands(asked: Asked): Promise<readonly InHand[]> { await purse(asked, 900); await asked.step(0.2); await keep(asked.page); return parted(asked, about(asked) === 'half' ? zooHalf(asked, await parkOf(asked.page)) : (await zooTaken(asked)).map((t) => plain(asked, t))) }
/** The same of the zoo by the gate: a path and a hedge pulled with the button down, a coaster with its station and a piece. */
function zooHalf(asked: Asked, park: FbPark): readonly InHand[] {
  const { page, step, seed } = asked, at = (c: number): Promise<{ x: number; y: number } | null> => page.evaluate((x) => (window as Hooked).__run!.screenAt(x), c), free = (c: number): boolean => park.kind[c] === KIND.free && park.terrain[c] === 'open'
  // On the window clear of the trays at its foot.
  const seen = async (cells: readonly number[]): Promise<readonly { x: number; y: number }[] | null> => { const on = await Promise.all(cells.map(at)); return on.every((p) => p !== null && p.x > 240 && p.x < 1100 && p.y > 80 && p.y < 620) ? (on as { x: number; y: number }[]) : null }
  const pulled = (id: string, what: string, starts: (c: number) => boolean): InHand => ({ kind: 'half laid', what, pulls: true, async take() {
    await clear(asked); await open(asked, ['garden', 'garden'])
    if (!(await press(asked, `.fb-pal [data-id="${id}"]`))) return null
    for (let c = 0; c < N; c++) {
      if (xOf(c) > 25 || !starts(c) || ![1, 2, 3].every((k) => free(c + k))) continue
      const on = await seen([c, c + 3])
      if (!on) continue
      const [from, to] = on as readonly [{ x: number; y: number }, { x: number; y: number }]
      await page.mouse.move(from.x, from.y); await step(0.2); await page.mouse.down()
      for (let k = 1; k <= 4; k++) { await page.mouse.move(from.x + ((to.x - from.x) * k) / 4, from.y + ((to.y - from.y) * k) / 4); await step(0.1) }
      return to
    }
    return null
  } })
  return [pulled('path', 'a path', (c) => isPath(park.kind[c]!)), pulled('hedge', 'a hedge', free), { kind: 'half laid', what: 'a coaster', async take() {
    await clear(asked); await open(asked, ['rides', 'rides'])
    return (await press(asked, '.fb-pal [data-id="coaster:lay"]')) ? twoLit(asked, at) : null
  } }]
}

/** An animal of the page's own park goes for its fence in half a minute, as goesSoon.ts sets it. */
export function isleGoes(page: Asked['page'], set: NonNullable<ReturnType<typeof isleSet>>): Promise<void> {
  const { big, outs: n, lastOver, first, unrest, storms } = set.isle, strong = set.set.cause === 'storm' ? set.area : null
  return page.evaluate(([p, strong_, skip]) => { const g = (window as Hooked).__areas!, r = g.run() as { isle: Isle }; const { first: _, ...rest } = r.isle; r.isle = { ...rest, ...p, areas: r.isle.areas.map((a) => (a.id !== strong_ ? a : { ...a, site: { ...a.site, pens: a.site.pens.map((q) => ({ ...q, fence: 'electric' as const })) } })) } as Isle; g.skip(skip) }, [{ big, outs: n, lastOver, unrest, storms, ...(first ? { first } : {}) } as Partial<Isle>, strong, AHEAD - 60] as const)
}
export function zooGoes(page: Asked['page'], set: NonNullable<ReturnType<typeof setFor>>, seed: number): Promise<void> {
  const { cause, pen } = set, nth = cause === 'first' ? 0 : 1, at = unrestFor(set, seed, nth), half = Math.round(0.6 * MONTH_TICKS)
  return page.evaluate(({ pen, at, cause, half, skip }) => {
      const g = (window as Hooked).__run!, run = g.run()
      Object.assign(run, { unrest: new Map([[pen, at]]), named: new Map([[pen, run.tick - half]]), met: cause === 'first' ? [] : ['hunter'], lastOver: run.tick - half * 6, first: cause === 'first' ? pen : undefined, storms: cause === 'storm' ? { n: 0, since: 0, now: { pen, on: run.tick + 185, told: run.tick - half } } : undefined, firstEscapeOn: cause === 'first' ? 0 : run.firstEscapeOn })
      g.skip(skip)
    }, { pen: pen.id, at, cause, half, skip: AHEAD - 60 })
}
export async function isleWaits(asked: Asked): Promise<void> {
  const { page, only } = asked, all = await isleHands(asked)
  if (!only || only.startsWith('alarm')) {
    const isle = await isleOf(page), tick = await page.evaluate(() => (window as Hooked).__areas!.run().tick)
    await overAlarm(asked, all, async (n) => {
      const from = await page.evaluate(() => (window as Hooked).__areas!.zones().tray), who = outs(isle), far = who.filter((o) => o.area !== from), of = n % 3 && far.length ? far : who, o = of[n % Math.max(1, of.length)]
      return o !== undefined && page.evaluate(([e, t]) => (window as Hooked).__areas!.enterLog({ tick: t, kind: 'out', ...e }), [o, tick] as const)
    })
  }
  if (!only || only.startsWith('line')) {
    const { isle, tick } = { isle: await isleOf(page), tick: await page.evaluate(() => (window as Hooked).__areas!.run().tick) }, set = isleSet(isle, tick)
    if (!set) return
    await overLine(asked, all, () => isleGoes(page, set))
  }
}
export async function zooWaits(asked: Asked): Promise<void> {
  const { page, only } = asked, all = await zooHands(asked), park: FbPark = await parkOf(page)
  if (!only || only.startsWith('alarm')) {
    const who = park.pens.filter((p) => leadsOut(park, p.id))
    await overAlarm(asked, all, async (n) => { const p = who[n % Math.max(1, who.length)]; return p !== undefined && page.evaluate((c) => (window as Hooked).__run!.enter({ kind: 'out', case: c } as never), breakOf(park, [p.id], 77, false, [])) })
  }
  if (!only || only.startsWith('line')) {
    const seed = await page.evaluate(() => (window as Hooked).__run!.run().seed), set = setFor(seed, park, park)
    if (!set) return
    await overLine(asked, all, () => zooGoes(page, set, seed))
  }
}
