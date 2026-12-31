/** Two questions of tools/areas/signsApart.ts: does a sign over the ground lie on another, on what it speaks of, under a panel or over the window's edge; and is a line of words cut through by the box it stands in. */
import { isleSet, setFor } from '../goesSoon.ts'
import { cellOf, sideOf } from '../../../src/core/frontback/park.ts'
import { type Asked, type Hooked } from './harness.ts'
import { LISTS, clear, isleOf, open, parkOf, press, text, type List } from './page.ts'
import { over, purse, spot } from './prices.ts'
import { isleGoes, zooGoes } from './waits.ts'

interface Seen { readonly kind: string; readonly says: string; readonly fault: string; readonly on: string }
/** Each sign on the page now, and what is wrong with where it stands. A sign that is all the same wrong in two ways is counted by the first of them. */
const signsNow = (page: Asked['page']): Promise<Seen[]> => page.evaluate(() => {
  type R = { left: number; top: number; right: number; bottom: number }
  const w = window as Hooked, about = (w.__areas ?? w.__run)!.onPage()
  const rect = (e: Element): R => { const { left, top, right, bottom } = e.getBoundingClientRect(); return { left, top, right, bottom } }
  const shown = (e: HTMLElement): boolean => { const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return false; for (let p: HTMLElement | null = e; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.05) return false } return true }
  const inWindow = (b: R): boolean => b.right > 0 && b.bottom > 0 && b.left < innerWidth && b.top < innerHeight
  const all = <T extends HTMLElement>(s: string): T[] => [...document.querySelectorAll<T>(s)].filter((e) => shown(e) && inWindow(rect(e)))
  const area = (a: R): number => Math.max(0, a.right - a.left) * Math.max(0, a.bottom - a.top), meets = (a: R, b: R): R => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) })
  const KINDS: readonly (readonly [string, string])[] = [['box in the hand', '.run-hand, .ar .tip'], ['what is said', '.run-said'], ['word at the pointer', '.run-tip'], ['mark of a ride', '.line-mark'], ['board of a ride', '.line-board'], ['price of land', '.fb-sale b'], ['who is about to go', '.b-alarm'], ['name of a zone', '.ar .area > .nm, .ar .area > button'], ['sign on the ground', '.ar .chip, .fb-lost, .ground-sign']]
  const signs = [
    ...KINDS.flatMap(([kind, sel]) => all(sel).map((e) => ({ kind, says: (e.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 40), box: rect(e), el: e as HTMLElement | null }))),
    ...about.drawn.filter((d) => inWindow(d.box)).map((d) => ({ kind: d.key.startsWith('ticket') ? 'sign on the ground' : 'board of a pen', says: d.key, box: d.box, el: null })),
  ]
  const panels = all('.b-bar, .b-tray, .ar .tools, .fb-pal, [data-win], .b-news, .ar .just, .b-pages').map(rect)
  return signs.map((s) => {
    const { box, kind } = s, is = (fault: string, on: string) => ({ kind, says: s.says, fault, on })
    const other = signs.find((o) => { if (o === s || (s.el && o.el && (s.el.contains(o.el) || o.el.contains(s.el)))) return false; const m = meets(box, o.box); return m.right - m.left > 2 && m.bottom - m.top > 2 })
    if (other) return is('on a sign', `${other.kind} "${other.says}"`)
    // What it is about: the ride that is drawn, for the box that asks and for its plate and marks; the hotel for its own line; the animals for everything.
    if (['box in the hand', 'board of a ride'].includes(kind)) { const n = about.track.filter((t) => { const x = (t.left + t.right) / 2, y = (t.top + t.bottom) / 2; return x > box.left && x < box.right && y > box.top && y < box.bottom }).length; if (n) return is('on its ride', `${n} of ${about.track.length} squares`) }
    const own = s.el?.dataset.kind === 'resort' ? about.hotels.find((h) => String(h.id) === s.el!.dataset.id) : undefined
    if (own && area(meets(box, own.box)) > 0.1 * area(own.box)) return is('on its hotel', '')
    const beast = about.animals.find((a) => area(meets(box, a.box)) > 0.25 * area(a.box))
    if (beast) return is('on an animal', `pen ${beast.pen}`)
    // The boards of the pens lie on the map, and go under a panel as the map does.
    if (s.el && panels.some((p) => { const m = meets(box, p); return m.right - m.left > 3 && m.bottom - m.top > 3 }) && !s.el.closest('[data-win],.b-tray')) return is('under a panel', '')
    if (s.el && (box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1)) return is('over the edge', '')
    return is('', '')
  })
})
const look = async (asked: Asked, moment: string): Promise<void> => { for (const s of await signsNow(asked.page)) asked.row(s.kind, `${moment}: ${s.says}`, s.fault, s.on) }
/** The words now about the place where the pointer is. */
const rest = async ({ page, step }: Asked, p: { x: number; y: number }): Promise<void> => { await page.mouse.move(p.x - 3, p.y - 2); await page.mouse.move(p.x, p.y); await step(0.3) }
const PLACES = [[420, 200], [640, 330], [860, 240], [980, 470], [330, 420]] as const
/** Every third tile of a list taken in the hand, and held over five places. */
async function handOver(asked: Asked, list: List, tiles: string, there: () => Promise<void>): Promise<void> {
  const { page, step, seed } = asked
  await clear(asked); await there(); await open(asked, list)
  const n = await page.evaluate((s) => document.querySelectorAll(s).length, tiles)
  for (let i = seed % 3; i < n; i += 3) {
    await clear(asked); await there(); await open(asked, list)
    const name = await page.evaluate(([s, k]) => { const b = [...document.querySelectorAll<HTMLElement>(s as string)][k as number]; if (!b || b.getAttribute('aria-disabled') === 'true') return null; b.click(); return b.innerText.split('\n')[0] ?? '' }, [tiles, i] as const)
    if (name === null) continue
    await step(0.4)
    for (const [x, y] of PLACES) { await rest(asked, { x, y }); await look(asked, `${name} in the hand`) }
  }
}
/** A coaster from its station to the question whether to build it, and put away as a plan: the station on a lit place, then piece after piece where the pointer finds one. */
async function coaster(asked: Asked, on: (c: number) => Promise<{ x: number; y: number } | null>): Promise<void> {
  const { page, step, seed } = asked, click = async (p: { x: number; y: number }): Promise<void> => { await rest(asked, p); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.5) }
  const lit = await page.evaluate(() => { const w = window as Hooked; return ((w.__areas ?? w.__run)!.washes() as readonly { cells?: readonly number[]; cell?: number }[]).flatMap((x) => x.cells ?? (x.cell === undefined ? [] : [x.cell])) }), track = (): Promise<number> => page.evaluate(() => { const w = window as Hooked; return (w.__areas ?? w.__run)!.onPage().track.length })
  let at: { x: number; y: number } | null = null
  for (let k = 0; k < 14 && !at && lit.length; k++) {
    const p = await on(lit[(seed * 7 + k * 11) % lit.length]!)
    if (!p || p.x < 340 || p.x > 1000 || p.y < 130 || p.y > 520) continue
    await click(p)
    if (await track()) at = p
  }
  if (!at) return
  await look(asked, 'coaster, its station')
  for (const [dx, dy] of [[90, 40], [190, 60], [120, -50], [-90, 50]] as const) { const p = { x: at.x + dx, y: at.y + dy }; await rest(asked, p); await look(asked, 'coaster, the next piece'); await click(p) }
  await look(asked, 'coaster, some pieces')
  const home = await page.evaluate(() => { const b = [...document.querySelectorAll<HTMLElement>('.fb-pal button, .ar .tools button')].find((e) => /finish the track/i.test(e.innerText)); b?.click(); return b !== undefined })
  if (home) { await step(1.4); await look(asked, 'coaster, asked to build it') }
  await page.keyboard.press('Escape'); await step(0.8); await look(asked, 'coaster, put away')
  await page.keyboard.press('Escape'); await step(0.8); await look(asked, 'coaster, a plan')
}
const TILES = '.ar .tools .tile, .ar .tools .dp-tile, .fb-pal .dp-tile'

export async function isleSigns(asked: Asked): Promise<void> {
  const { page, step, only, seed } = asked, isle = await isleOf(page), zones = isle.areas.filter((a) => a.site.pens.length || a.resorts.length)
  if (!only || only === 'view') {
    await page.evaluate(() => (window as Hooked).__areas!.look({ x: 1450, z: 900, half: 900 })); await step(0.4); await look(asked, 'the whole island')
    for (const a of zones) for (const half of [290, 190, 100]) { await over(asked, a.id, cellOf(14, 9), half); await look(asked, `zone at ${half} m`) }
  }
  await purse(asked, 900)
  if (!only || only === 'hand') for (const list of [LISTS.animals, LISTS.build, LISTS.garden]) { const a = zones[(seed + list[0].length) % zones.length]!; await handOver(asked, list, TILES, () => over(asked, a.id, cellOf(14, 9), 190)) }
  if (!only || only === 'half') {
    const a = zones.find((z) => z.site.pens.length > 1) ?? zones[0]!
    await clear(asked); await over(asked, a.id, cellOf(14, 9), 200); await open(asked, LISTS.rides)
    if (await press(asked, '.ar .tools [data-action="shelf"][data-id="coaster:lay"]')) await coaster(asked, (c) => spot(asked, a.id, c))
  }
  if (!only || only === 'card') for (const a of zones) {
    for (const p of a.site.pens.filter((_, i) => (i + seed) % 2 === 0)) { await clear(asked); await over(asked, a.id, p.corner, 170); const k = sideOf(p) / 2, at = await spot(asked, a.id, p.corner, k); await rest(asked, at); await look(asked, 'a pen pointed at'); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(1); await look(asked, 'a pen opened') }
    for (const c of a.site.coasters ?? []) { await clear(asked); await over(asked, a.id, c.station.corner, 200); const at = await spot(asked, a.id, c.station.corner, 1); await rest(asked, at); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(1); await look(asked, 'a coaster opened') }
  }
  if (!only || only === 'alarm') {
    const set = isleSet(isle, await page.evaluate(() => (window as Hooked).__areas!.run().tick))
    if (!set) return
    await clear(asked); await over(asked, set.area, set.set.pen.corner, 190); await isleGoes(page, set)
    for (let k = 0; k < 40 && !(await text(page, '.b-alarm')); k++) { await page.evaluate(() => (window as Hooked).__areas!.skip(8)); await step(0.1) }
    for (const half of [290, 190, 110]) { await over(asked, set.area, set.set.pen.corner, half); await look(asked, 'one at its fence') }
  }
}
export async function zooSigns(asked: Asked): Promise<void> {
  const { page, step, only, seed } = asked, park = await parkOf(page), on = (c: number, k = 0.5) => page.evaluate(([x, z]) => { const g = (window as Hooked).__run!; void x; void z; return g.screenAt(Number(x)) }, [c + Math.floor(k) + 30 * Math.floor(k), 0] as const)
  if (!only || only === 'view') for (const step_ of [150, 100, 60]) for (const [e, s] of [[0, 0], [150, -60], [-150, 60]] as const) { await page.evaluate(([x, z, n]) => (window as Hooked).__run!.look(x!, z!, n!), [e, s, step_]); await step(1.6); await look(asked, `the zoo at ${step_} m`) }
  await purse(asked, 900)
  if (!only || only === 'hand') for (const list of [LISTS.animals, LISTS.build, LISTS.garden]) await handOver(asked, list, TILES, async () => { await page.evaluate(() => (window as Hooked).__run!.look(0, 0, 120)); await step(1.2) })
  if (!only || only === 'half') { await clear(asked); await page.evaluate(() => (window as Hooked).__run!.look(60, 40, 130)); await step(1.4); await open(asked, LISTS.rides); if (await press(asked, '.fb-pal [data-id="coaster:lay"]')) await coaster(asked, on) }
  if (!only || only === 'card') for (const p of park.pens.filter((_, i) => (i + seed) % 2 === 0)) { await clear(asked); const at = await on(p.corner, sideOf(p) / 2); if (!at || at.y > 600) continue; await rest(asked, at); await look(asked, 'a pen pointed at'); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(1); await look(asked, 'a pen opened') }
  if (!only || only === 'alarm') {
    const run = await page.evaluate(() => (window as Hooked).__run!.run().seed), set = setFor(run, park, park)
    if (!set) return
    await clear(asked); await zooGoes(page, set, run)
    for (let k = 0; k < 40 && !(await text(page, '.b-alarm')); k++) { await page.evaluate(() => (window as Hooked).__run!.skip(8)); await step(0.1) }
    for (const near of [150, 90]) { await page.evaluate((n) => (window as Hooked).__run!.look(0, 0, n), near); await step(1.4); await look(asked, 'one at its fence') }
  }
}
