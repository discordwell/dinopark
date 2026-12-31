/** Rules 1 and 2 of tools/areas/knownBefore.ts: whatever goes with a click was named before it; and whatever one press bought, one Undo gives back, money, ground and things. */
import { rideGates, rideHomeM, rideOn } from '../../../src/core/areas/ride.ts'
import type { Area, Isle } from '../../../src/core/areas/state.ts'
import type { HeartId } from '../../../src/core/data/areas.ts'
import { N, cellOf, sideOf, xOf, yOf, type FbPark } from '../../../src/core/frontback/park.ts'
import { itsShare, type Asked, type Hooked } from './harness.ts'
import { LISTS, TIP, again, clear, differ, isleOf, keep, open, parkOf, press, says$, stateOf, text, type List } from './page.ts'
import { over, purse, spot } from './prices.ts'

/** Everything of his that stands on a ground, by what it is called in a sentence, and what it is known by. */
type Things = ReadonlyMap<string, string>
const thingsOn = (id: string, site: FbPark): [string, string][] => [
  ...site.pens.map((p): [string, string] => [`${id}:pen:${p.id}`, p.name]), ...site.buildings.map((b): [string, string] => [`${id}:house:${b.id}`, b.kind]),
  ...(site.decor ?? []).map((d): [string, string] => [`${id}:piece:${d.id}`, d.kind]), ...(site.lines ?? []).map((l): [string, string] => [`${id}:line:${l.id}`, l.name]), ...(site.coasters ?? []).map((c): [string, string] => [`${id}:coaster:${c.id}`, c.name]),
  // Of what he laid himself each square is his.
  ...(site.byHand?.walk ?? []).map((c): [string, string] => [`${id}:walk:${c}`, 'path']), ...(site.byHand?.tunnel ?? []).map((c): [string, string] => [`${id}:tunnel:${c}`, 'tunnel']),
]
const things = (at: Isle | FbPark): Things => new Map('areas' in at ? at.areas.flatMap((a: Area) => [
  ...thingsOn(a.id, a.site as FbPark), ...a.resorts.map((r): [string, string] => [`${a.id}:hotel:${r.id}`, 'hotel']), ...a.ranges.map((r): [string, string] => [`${a.id}:field:${r.id}`, 'field']), ...(a.nursery ? [[`${a.id}:nursery`, 'nursery'] as [string, string]] : []),
  ...(a.sky?.masts ?? []).map((m): [string, string] => [`${a.id}:mast:${m}`, 'mast']), ...(a.sky?.lookouts ?? []).map((l): [string, string] => [`${a.id}:lookout:${l.id}`, 'lookout']), ...(a.ride ? [[`${a.id}:trail:${a.ride.join()}`, 'trail'] as [string, string]] : []),
]) : thingsOn('zoo', at))
/** The words for a piece, as his plants are called where something takes them (core/view/runWords.ts CUTS). */
const WORDS: Readonly<Record<string, RegExp>> = { trees: /tree|wood/i, flowers: /flower/i, hedge: /hedge/i, path: /path|walk/i, trail: /replaces the old trail/i, yard: /yard/i, station: /station/i }
const isNamed = (what: string, says: string): boolean => (WORDS[what] ?? new RegExp(what, 'i')).test(says) || /your (garden|plants)|take(s|n)? (up )?your/i.test(says)

/** What stood beside the thing he presses, or on it, as something he would lose: the hint's lines in red and amber, and the button with what the pointer is told of it. Its own name ("Keeper yard $8.0M") says nothing of another that goes. */
const saidOf = async ({ page }: Asked, button = ''): Promise<string> => `${await page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 0).flatMap((e) => [...e.querySelectorAll<HTMLElement>('.bad, .warn')]).map((e) => e.innerText).join(' / '), TIP)} | ${button}`
const parkNow = async (asked: Asked, isle: boolean): Promise<Isle | FbPark> => (isle ? isleOf(asked.page) : parkOf(asked.page))
/** After a press: what is gone of what was there, and whether all of it had been named; then one Undo by its key, and whether all is as it was. */
async function after(asked: Asked, isle: boolean, kind: string, what: string, says: string, was: { readonly at: Isle | FbPark; readonly state: Awaited<ReturnType<typeof stateOf>> }): Promise<void> {
  const { page, step, row, only } = asked, now = await stateOf(page), at = await parkNow(asked, isle), there = things(at), had = things(was.at)
  if (now.ground === was.state.ground && Math.abs(now.cashM - was.state.cashM) < 0.0005) return
  const gone = [...had].filter(([k]) => !there.has(k)), kinds = [...new Set(gone.map(([, n]) => n))], unsaid = kinds.filter((k) => !isNamed(k, says))
  if (!only || !only.startsWith('undo')) row(`gone: ${kind}`, what, unsaid.length ? 'not named' : '', unsaid.length ? `${unsaid.map((k) => `${gone.filter(([, n]) => n === k).length} ${k}`).join(', ')}; said was "${says.slice(0, 200)}"` : '')
  if (only.startsWith('gone')) return
  const paid = was.state.cashM - now.cashM
  if (paid < 0.0005) return
  await page.keyboard.press('z'); await step(0.4)
  const back = await stateOf(page), missing = was.state.cashM - back.cashM, whole = back.ground === was.state.ground
  row(`undo: ${kind}`, what, Math.abs(missing) < 0.0005 && whole ? '' : Math.abs(missing) >= 0.0005 ? 'money' : 'ground', whole && Math.abs(missing) < 0.0005 ? '' : `paid ${says$(paid)}, ${says$(missing)} not come back${whole ? '' : `: ${differ(was.state.ground, back.ground)}`}`)
}
interface Pressed { readonly kind: string; readonly what: string; /** Up to the press: what had been said by then; null where there is nothing to press. */ ready(): Promise<string | null>; press(): Promise<boolean> }
async function each(asked: Asked, isle: boolean, all: readonly Pressed[]): Promise<void> {
  const { page, step } = asked
  await purse(asked, 900); await step(0.2); await keep(page)
  for (const p of itsShare(asked, all)) {
    await clear(asked)
    const at = await parkNow(asked, isle), state = await stateOf(page), says = await p.ready()
    if (says !== null && (await p.press())) { await step(0.4); await after(asked, isle, p.kind, p.what, says, { at, state }) }
    await clear(asked); await again(page); await step(0.2)
  }
}
const CLICK = async ({ page, step }: Asked, p: { x: number; y: number }): Promise<void> => { await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.3) }
const DOWN = async ({ page, step }: Asked): Promise<boolean> => { await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.2); return true }

/** Every button with a price in a window of the bar, and on the line that is up. */
async function windows(asked: Asked, opens: readonly (readonly [what: string, sel: string, within: string])[]): Promise<readonly Pressed[]> {
  const { page, step } = asked, out: Pressed[] = []
  await purse(asked, 900); await step(0.3)
  for (const [what, sel, within] of opens) {
    await clear(asked); await press(asked, sel); await step(0.6)
    const keys = await page.evaluate((w) => [...document.querySelectorAll<HTMLElement>(`${w} button`)].filter((b) => b.getBoundingClientRect().width > 0 && b.getAttribute('aria-disabled') !== 'true' && !(b as HTMLButtonElement).disabled && /\$[\d.]+[MK]/.test(b.innerText)).map((b) => ({ key: JSON.stringify({ ...b.dataset }), says: b.innerText.replace(/\s+/g, ' ').trim() })), within)
    for (const { key, says } of keys.slice(0, 8)) out.push({ kind: `window ${what}`, what: says, async ready() { await press(asked, sel); await step(0.6); return saidOf(asked, says) }, press: async () => { const did = await press(asked, `${within} button`, key); await step(0.3); return did } })
  }
  return out
}

/** An animal sold from its card, to whoever wrote for one and to a park: a word of it, and the sum, stands on the page a second later, also while the bar warns of another at its fence. */
async function sales(asked: Asked, zones: readonly Area[]): Promise<void> {
  const { page, step, row } = asked
  await purse(asked, 900); await step(0.2); await keep(page)
  for (const how of ['a buyer', 'a park'] as const) {
    let n = 0
    for (const a of zones) for (const p of a.site.pens) {
      if (n > 1) break
      await clear(asked)
      const c = cellOf(xOf(p.corner) + (sideOf(p) >> 1), yOf(p.corner) + (sideOf(p) >> 1))
      await over(asked, a.id, c, 130); await CLICK(asked, await spot(asked, a.id, c)); await DOWN(asked); await step(0.4)
      const mark = (): Promise<string> => page.evaluate((to) => { const b = [...document.querySelectorAll<HTMLElement>('.run-animal button')].find((e) => e.getBoundingClientRect().width > 0 && (to ? e.dataset.order !== undefined : e.dataset.action === 'sell')); b?.setAttribute('data-sells', '1'); return b?.innerText.replace(/\s+/g, ' ') ?? '' }, how === 'a buyer'), says = await mark(), had = (await stateOf(page)).cashM
      if (!says) continue
      n++
      await press(asked, '.run-animal [data-sells]'); await page.waitForTimeout(700); await step(0.2)
      if ((await stateOf(page)).cashM === had) { await mark(); await press(asked, '.run-animal [data-sells]') }
      await step(1)
      const got = (await stateOf(page)).cashM - had, said = await text(page, '.b-news, .run-sold, .ar .just')
      if (got > 0.01) row(`said: sold to ${how}`, p.name, /sold/i.test(said) && said.includes(`$${got.toFixed(1)}M`) ? '' : 'no word', `"${says}", came ${says$(got)}; the page says "${said.slice(0, 120)}"`)
      await clear(asked); await again(page); await step(0.2)
    }
  }
}
export async function isleKnown(asked: Asked): Promise<void> {
  const { page, step, seed, only } = asked, part = only.split(' ')[1] ?? '', isle = await isleOf(page), zones = isle.areas.filter((a) => a.site.pens.length), all: Pressed[] = []
  const home = zones[seed % zones.length]!, mid = (corner: number, side: number): number => cellOf(xOf(corner) + (side >> 1), yOf(corner) + (side >> 1))
  if (!part || part === 'hand') {
    // Each thing of the lists at its best place, and at three places that nobody has chosen.
    const list: readonly (readonly [List, string])[] = [[LISTS.animals, '{"kind":"pen","species":"gallimimus"}'], [LISTS.animals, '{"kind":"pen","species":"stegosaurus"}'], [LISTS.build, '{"kind":"resort"}'], [LISTS.build, '{"kind":"building","what":"yard"}'], [LISTS.build, '{"kind":"building","what":"station"}'], [LISTS.build, '{"kind":"nursery"}']]
    const some = [0, 1, 2].map((k) => (seed * 271 + k * 337 + 95) % N)
    for (const [tray, v] of list) for (const at of ['best', ...some] as const) all.push({
      kind: at === 'best' ? 'hand, at its best place' : 'hand, anywhere', what: `${/"(species|what)":"(\w+)"/.exec(v)?.[2] ?? /"kind":"(\w+)"/.exec(v)![1]!}${at === 'best' ? '' : ` at ${at}`}`,
      async ready() {
        await over(asked, home.id, at === 'best' ? home.site.pens[0]!.corner : at, 200); await open(asked, tray)
        if (!(await press(asked, `.ar .tools [data-a="hold"][data-v='${v}']`))) return null
        await step(0.6)
        if (at !== 'best') { await CLICK(asked, await spot(asked, home.id, at)); return saidOf(asked) }
        for (let k = 0; k < 20 && !(await text(page, '.ar .just .room')); k++) await step(0.4)
        if (await press(asked, '.ar .just [data-a="showRoom"]')) await step(1.4)
        const gold = await page.evaluate(() => { const g = (window as Hooked).__areas!, w = g.washes().find((x) => x.colour === '#ffb928' && x.opacity > 0.8 && x.cells.length > 3); return w ? { on: g.zones().hand, cells: [...w.cells] } : null })
        if (!gold) return null
        await CLICK(asked, await spot(asked, gold.on, gold.cells[gold.cells.length >> 1]!))
        return saidOf(asked)
      },
      press: () => DOWN(asked),
    })
  }
  if (!part || part === 'trail') for (const a of isle.areas.filter((x) => rideGates(x)).slice(0, 2)) {
    // A new trail where one runs, and where none does.
    const g = rideGates(a)!, via = Array.from({ length: N }, (_, k) => (k * 137 + 61 + seed * 13) % N).filter((c) => { const one = rideOn(a, [g.out], c); return one !== null && one.length > 7 && rideHomeM(a, [g.out, ...one]) !== null }).slice(0, 2)
    for (const c of via) all.push({
      kind: a.ride ? 'a trail over the old one' : 'a trail', what: `${a.id} by ${c}`,
      async ready() {
        await over(asked, a.id, c, 230); await open(asked, LISTS.rides); await press(asked, `.ar .tools [data-v='{"kind":"loop"}']`); await step(1.2); await over(asked, a.id, c, 230)
        await CLICK(asked, await spot(asked, a.id, c)); await DOWN(asked)
        await over(asked, a.id, g.home, 170); await CLICK(asked, await spot(asked, a.id, g.home)); await DOWN(asked); await step(0.8); await CLICK(asked, await spot(asked, a.id, g.home))
        return saidOf(asked)
      },
      press: () => DOWN(asked),
    })
  }
  if (!part || part === 'card') for (const a of zones) for (const p of a.site.pens.slice(0, 2)) {
    // Every button with a price on an animal's card.
    const c = mid(p.corner, sideOf(p)), card = async (): Promise<void> => { await over(asked, a.id, c, 130); await CLICK(asked, await spot(asked, a.id, c)); await DOWN(asked); await step(0.4) }
    // Of one island some twenty of them.
    if (all.filter((x) => x.kind === 'card of an animal').length > 20) break
    await purse(asked, 900); await clear(asked); await card()
    const keys = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.run-animal button')].filter((b) => b.getBoundingClientRect().width > 0 && b.getAttribute('aria-disabled') !== 'true' && !(b as HTMLButtonElement).disabled && /\$[\d.]+[MK]/.test(b.innerText) && !/sell|crate|from/i.test(`${b.dataset.action} ${b.innerText}`)).map((b) => ({ key: JSON.stringify({ ...b.dataset }), says: `${b.innerText.replace(/\s+/g, ' ').trim()} ${b.dataset.tip ?? ''}` })))
    for (const { key, says } of keys) all.push({ kind: 'card of an animal', what: `${p.name}: ${says}`, async ready() { await card(); const lit = await page.evaluate((k) => { const b = [...document.querySelectorAll<HTMLElement>('.run-animal button')].find((e) => JSON.stringify({ ...e.dataset }) === k), r = b?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null }, key); if (!lit) return null; await page.mouse.move(lit.x, lit.y); await step(0.4); return `${await saidOf(asked, says)} | ${await text(page, '.b-tip, .run-animal')}` }, press: () => press(asked, '.run-animal button', key) })
  }
  if (!part || part === 'sale') await sales(asked, zones)
  if (!part || part === 'window') all.push(...await windows(asked, [['threat', '.b-shield', '.run-threatens'], ['guests', '.b-bar [data-b="book:guests"]', '.b-win'], ['inbox', '.b-bar [data-b="book:inbox"]', '.b-win'], ['line', '.b-none', '.b-news']]))
  await each(asked, true, all)
}

export async function zooKnown(asked: Asked): Promise<void> {
  const { page, step, only } = asked, part = only.split(' ')[1] ?? '', park = await parkOf(page), all: Pressed[] = [], at = (c: number): Promise<{ x: number; y: number } | null> => page.evaluate((x) => (window as Hooked).__run!.screenAt(x), c)
  if (!part || part === 'hand') for (const [sign, id] of [['animals', 'pen.gallimimus.wire'], ['animals', 'pen.stegosaurus.wire'], ['houses', 'building.yard'], ['houses', 'building.station']] as const) for (const k of [0, 1, 2]) all.push({
    kind: 'hand', what: `${id} ${k}`,
    async ready() {
      await open(asked, [sign, sign])
      if (!(await press(asked, `.fb-pal [data-action="hold"][data-id="${id}"]`))) return null
      await step(0.6)
      const lit = await page.evaluate(() => (window as Hooked).__run!.washes().map((w) => (w as { cell?: number }).cell ?? -1).filter((c) => c >= 0)), c = lit[Math.floor(((k + 1) * lit.length) / 4)], p = c === undefined ? null : await at(c)
      if (!p || p.x < 0 || p.y < 60 || p.x > 1280 || p.y > 640) return null
      await CLICK(asked, p)
      return `${await saidOf(asked)} ${await text(page, '.fb-ticket, .fb-tip')}`
    },
    press: () => DOWN(asked),
  })
  if (!part || part === 'card') for (const p of park.pens.slice(0, 4)) {
    const card = async (): Promise<boolean> => { const q = await at(cellOf(xOf(p.corner) + 1, yOf(p.corner) + 1)); if (!q) return false; await CLICK(asked, q); await DOWN(asked); await step(0.4); return true }
    await purse(asked, 900); await clear(asked); if (!(await card())) continue
    const keys = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.run-animal button')].filter((b) => b.getBoundingClientRect().width > 0 && b.getAttribute('aria-disabled') !== 'true' && !(b as HTMLButtonElement).disabled && /\$[\d.]+[MK]/.test(b.innerText) && !/sell/i.test(b.innerText)).map((b) => ({ key: JSON.stringify({ ...b.dataset }), says: b.innerText.replace(/\s+/g, ' ').trim() })))
    for (const { key, says } of keys) all.push({ kind: 'card of an animal', what: `${p.name}: ${says}`, async ready() { if (!(await card())) return null; const r = await page.evaluate((k) => { const e = [...document.querySelectorAll<HTMLElement>('.run-animal button')].find((x) => JSON.stringify({ ...x.dataset }) === k)?.getBoundingClientRect(); return e ? { x: e.left + e.width / 2, y: e.top + e.height / 2 } : null }, key); if (!r) return null; await page.mouse.move(r.x, r.y); await step(0.4); return `${await saidOf(asked, says)} | ${await text(page, '.b-tip, .run-animal')}` }, press: () => press(asked, '.run-animal button', key) })
  }
  if (!part || part === 'window') all.push(...await windows(asked, [['threat', '.b-shield', '.run-threatens'], ['guests', '.b-bar [data-b="book:guests"]', '.b-win']]))
  await each(asked, false, all)
}
