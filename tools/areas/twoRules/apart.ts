/** Two questions of tools/areas/signsApart.ts: does a sign over the ground lie on another, on what it speaks of, under a panel or over the window's edge; and is a line of words cut through by the box it stands in. */
import { isleSet, setFor } from '../goesSoon.ts'
import { cellOf, sideOf } from '../../../src/core/frontback/park.ts'
import { type Asked, type Hooked } from './harness.ts'
import { LISTS, clear, isleOf, open, parkOf, press, text, type List } from './page.ts'
import { over, purse, spot } from './prices.ts'
import { isleGoes, zooGoes } from './waits.ts'

interface Seen { readonly kind: string; readonly says: string; readonly fault: string; readonly on: string }
/** Each sign on the page now, and what is wrong with where it stands. A sign that is all the same wrong in two ways is counted by the first of them. */
const signsNow = (page: Asked['page'], pointer: { x: number; y: number } | null): Promise<Seen[]> => page.evaluate((pointer_) => {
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
    if (pointer_ && kind === 'box in the hand' && pointer_.x > box.left && pointer_.x < box.right && pointer_.y > box.top && pointer_.y < box.bottom) return is('under the pointer', '')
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
}, pointer)
const look = async (asked: Asked, moment: string, pointer: { x: number; y: number } | null = null): Promise<void> => { for (const s of await signsNow(asked.page, pointer)) asked.row(s.kind, `${moment}: ${s.says}`, s.fault, s.on) }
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
    for (const [x, y] of PLACES) { await rest(asked, { x, y }); await look(asked, `${name} in the hand`, { x, y }) }
  }
}
/** A coaster from its station to the question whether to build it, and put away as a plan: the station on a lit place, then piece after piece where the pointer finds one. */
async function coaster(asked: Asked, on: (c: number) => Promise<{ x: number; y: number } | null>): Promise<void> {
  const { page, step, seed } = asked, click = async (p: { x: number; y: number }): Promise<void> => { await rest(asked, p); await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.5) }
  const lit = await page.evaluate(() => { const w = window as Hooked; return ((w.__areas ?? w.__run)!.washes() as readonly { cells?: readonly number[]; cell?: number }[]).flatMap((x) => x.cells ?? (x.cell === undefined ? [] : [x.cell])) }), track = (): Promise<number> => page.evaluate(() => { const w = window as Hooked; return (w.__areas ?? w.__run)!.onPage().track.length })
  for (const [x, y] of PLACES) { await rest(asked, { x, y }); await look(asked, 'coaster, its station held', { x, y }) }
  let at: { x: number; y: number } | null = null
  for (let k = 0; k < 14 && !at && lit.length; k++) {
    const p = await on(lit[(seed * 7 + k * 11) % lit.length]!)
    if (!p || p.x < 340 || p.x > 1000 || p.y < 130 || p.y > 520) continue
    await click(p)
    if (await track()) at = p
  }
  if (!at) return
  await look(asked, 'coaster, its station')
  for (const [dx, dy] of [[90, 40], [190, 60], [120, -50], [-90, 50]] as const) { const p = { x: at.x + dx, y: at.y + dy }; await rest(asked, p); await look(asked, 'coaster, the next piece', p); await click(p) }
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

/** Lines of words that the edge of a tray, a window or a list cuts through, and tiles of one tray that are not of one size. */
const cutsNow = (page: Asked['page']): Promise<{ readonly lines: number; readonly cut: readonly string[]; readonly sizes: readonly string[] }> => page.evaluate(() => {
  const shown = (e: Element): boolean => { const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return false; for (let p: Element | null = e; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.05) return false } return true }
  const boxes = [...document.querySelectorAll('.b-win, [data-win], .fb-pal, .ar .tools, .b-tray, .ar .card, .breed:not(.wantstrip), .land-card, .town-card')].filter((e, i, all) => shown(e) && !all.some((o, k) => k !== i && o !== e && o.contains(e) && shown(o))), cut: string[] = []
  let lines = 0
  const range = document.createRange()
  for (const box of boxes) {
    const texts = document.createTreeWalker(box, NodeFilter.SHOW_TEXT)
    for (let n = texts.nextNode(); n; n = texts.nextNode()) {
      const says = n.textContent!.trim(), own = n.parentElement!
      if (!says || !shown(own)) continue
      range.selectNodeContents(n)
      for (const r of range.getClientRects()) {
        if (r.width < 2 || r.height < 2) continue
        // Every edge over it that cuts, and whatever lies on it there.
        let { left, right, top, bottom } = r
        for (let p: Element | null = own; p; p = p.parentElement) { const s = getComputedStyle(p), b = p.getBoundingClientRect(); if (s.textOverflow === 'ellipsis' && s.overflowX !== 'visible') { left = r.left; right = r.right; break } if (s.overflowX !== 'visible') { left = Math.max(left, b.left); right = Math.min(right, b.right) } if (s.overflowY !== 'visible') { top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom) } if (p === box) break }
        if (right - left < 1 || bottom - top < 1) continue
        const over = [...box.querySelectorAll('.b-end, .foot, .b-more')].filter((e) => !e.contains(own) && shown(e)).map((e) => e.getBoundingClientRect()).filter((b) => b.left < right && b.right > left && b.top < bottom && b.bottom > top)
        for (const b of over) { if (b.top <= top && b.bottom < bottom) top = b.bottom; else if (b.bottom >= bottom) bottom = Math.min(bottom, b.top) }
        if (bottom - top < 1) continue
        lines++
        // The letters are the middle of a line's box: a sixth of it over them and under them is empty.
        if (top > r.top + r.height / 6 || bottom < r.bottom - r.height / 6 || left > r.left + 3 || right < r.right - 3) cut.push(says.slice(0, 40))
      }
    }
  }
  const tiles = [...document.querySelectorAll('.fb-pal .dp-tile, .ar .tools .dp-tile, .ar .tools .tile:not(.do,.gone)')].filter(shown).map((t) => { const b = t.getBoundingClientRect(), i = (t.querySelector(':scope > svg, :scope > .ic') ?? t).getBoundingClientRect(); return `${Math.round(b.width)} wide, picture ${Math.round(i.height)}` })
  return { lines, cut, sizes: [...new Set(tiles)] }
})
const lookCut = async (asked: Asked, moment: string): Promise<void> => {
  const { lines, cut, sizes } = await cutsNow(asked.page)
  for (const says of cut) asked.row('line of words', `${moment}: ${says}`, 'cut through')
  for (let i = cut.length; i < lines; i++) asked.row('line of words', moment, '')
  if (sizes.length) asked.row('tray', moment, sizes.length > 1 ? `${sizes.length} sizes of tile` : '', sizes.join('; '))
}
/** Every tray and page of one, along its length; every window, and the card of every third animal, from its top to its end. */
async function allBoxes(asked: Asked, zones: readonly (() => Promise<void>)[], cards: readonly (() => Promise<boolean>)[]): Promise<void> {
  const { page, step, only } = asked, along = async (moment: string, sel: string, way: 'scrollTop' | 'scrollLeft'): Promise<void> => {
    await lookCut(asked, moment)
    for (const by of [31, 77, 140, 390]) { const goes = await page.evaluate(([s, w, n]) => { const all = [...document.querySelectorAll<HTMLElement>(s as string)].filter((e) => e.getBoundingClientRect().height > 0), e = all.find((x) => w === 'scrollTop' ? x.scrollHeight > x.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(x).overflowY) : x.scrollWidth > x.clientWidth + 2); if (!e) return false; const was = e[w as 'scrollTop']; e[w as 'scrollTop'] = was + (n as number); return e[w as 'scrollTop'] !== was }, [sel, way, by] as const); if (!goes) break; await step(0.5); await lookCut(asked, `${moment}, further on`) }
  }
  if (!only || only === 'trays') for (const there of zones) for (const sign of ['animals', 'houses', 'rides', 'garden', 'evenings']) {
    await clear(asked); await there()
    await page.evaluate((s) => document.querySelector<HTMLElement>(`.b-sign[data-sign="${s}"]:not(.on)`)?.click(), sign); await step(0.5)
    const pages = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.b-pages [data-b^="page:"]')].map((b) => b.dataset.b!))
    for (const p of pages.length ? pages : ['']) { if (p) { await page.evaluate((b) => document.querySelector<HTMLElement>(`.b-pages [data-b="${b}"]:not(.on)`)?.click(), p); await step(0.5) } await along(`${sign} ${p}`, '.ar .tools, .fb-pal, .b-tray', 'scrollLeft') }
    const tiles = await page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 0 && e.getAttribute('aria-disabled') !== 'true').length, TILES)
    for (let i = asked.seed % 3; i < tiles; i += 3) { const name = await page.evaluate(([s, k]) => { const b = [...document.querySelectorAll<HTMLElement>(s as string)].filter((e) => e.getBoundingClientRect().width > 0 && e.getAttribute('aria-disabled') !== 'true')[k as number]; b?.click(); return b?.innerText.split('\n')[0] ?? null }, [TILES, i] as const); if (name === null) break; await step(0.5); await rest(asked, { x: 640, y: 300 }); await along(`${sign}, ${name} in the hand`, '.ar .tools, .fb-pal, .b-tray', 'scrollLeft') }
  }
  if (!only || only === 'windows') {
    for (const b of ['book:inbox', 'book:goals', 'book:money', 'book:guests', 'do:threat', 'book:menu']) { await clear(asked); if (!(await press(asked, `[data-b="${b}"]`))) continue; await step(0.7); await along(b.slice(b.indexOf(':') + 1), '.b-win .in, [data-win], [data-win] *', 'scrollTop') }
    for (const card of cards) { await clear(asked); if (!(await card())) continue; await step(1); await along('a card', '[data-win], [data-win] *, .ar .card', 'scrollTop') }
  }
}
export async function isleCuts(asked: Asked): Promise<void> {
  const isle = await isleOf(asked.page), zones = isle.areas.filter((a) => a.site.pens.length), click = async (at: { x: number; y: number }): Promise<boolean> => { await rest(asked, at); await asked.page.mouse.down(); await asked.step(0.1); await asked.page.mouse.up(); return true }
  await allBoxes(asked, zones.slice(0, 2).map((a) => () => over(asked, a.id, cellOf(14, 9), 200)), zones.flatMap((a) => [...a.site.pens.filter((_, i) => (i + asked.seed) % 3 === 0).map((p) => async () => { await over(asked, a.id, p.corner, 190); return click(await spot(asked, a.id, p.corner, sideOf(p) / 2)) }), ...a.resorts.slice(0, 1).map((h) => async () => { await over(asked, a.id, h.corner, 190); return click(await spot(asked, a.id, h.corner, h.side / 2)) })]))
}
export async function zooCuts(asked: Asked): Promise<void> {
  const { page } = asked, park = await parkOf(page)
  await allBoxes(asked, [async () => {}], [...park.pens.filter((_, i) => (i + asked.seed) % 2 === 0).map((p) => async () => { const at = await page.evaluate((c) => (window as Hooked).__run!.screenAt(c), p.corner + (sideOf(p) >> 1) * 31); if (!at || at.y > 600) return false; await rest(asked, at); await page.mouse.down(); await asked.step(0.1); await page.mouse.up(); return true }), ...(park.coasters ?? []).map((c) => async () => { await page.evaluate(() => document.querySelector<HTMLElement>('.b-sign[data-sign="rides"]:not(.on)')?.click()); await asked.step(0.4); return page.evaluate((id) => { const b = document.querySelector<HTMLElement>(`.fb-pal [data-id="coaster:${id}"]`); b?.click(); return b !== null }, c.id) })])
}
