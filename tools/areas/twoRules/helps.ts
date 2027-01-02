/**
 * `helps` of tools/areas/threeRules.ts (2026-12-31: seven newcomers read that something was wrong, pressed what stood there, and it was as wrong as before): every trouble the page names, its press pressed, and what that
 * offers done with money enough. Is that trouble gone, or smaller by what was said? The state is put back after each, so that all are asked of the same park.
 *   card     the lines of an animal's card: not fed, what keeps guests away, that it may escape
 *   sign     a press on an animal's sign in the park opens its card
 *   threat   the rows of the Threat window: why it goes, and how soon guards are there
 *   guests   the reasons in the Guests window
 *   line     what the bar says of a hungry one, of one whose guests see staff areas, and of one no road leads to
 *   best     an animal of each kind on its best place: staff areas that its guests would see there are told in the hint (`mute`)
 *   house    a hotel's empty rooms, a trail's crossings, what loses money in the money's table
 * How it is wrong: `mute` nothing is there to press; `leads` it leads to a place where nothing does it; `stuck` what came into the hand could not be set down; `same` it was done, and the trouble is as it was;
 * `less` it is smaller, but by much less than was said; `dear` it cost more than he had, and no price was said before the press.
 */
import { act } from '../../../src/core/frontback/actions.ts'
import { stirredBy } from '../../../src/core/frontback/coasterRead.ts'
import { postAt } from '../../../src/core/frontback/line.ts'
import { stationBy, stationSpots } from '../../../src/core/frontback/lineAct.ts'
import { tryAct, type AreaAct } from '../../../src/core/areas/acts.ts'
import { lent } from '../../../src/core/areas/site.ts'
import { stationsTaken } from '../../../src/core/frontback/lineWay.ts'
import { reading } from '../../../src/core/frontback/hand.ts'
import { sideOf, xOf, yOf, type FbPark, type LinePost } from '../../../src/core/frontback/park.ts'
import { drawsOf, walkTo } from '../../../src/core/running/sights.ts'
import { comingOn, laterOn } from '../../../src/core/areas/escapes.ts'
import { comesOf, stationHelps } from '../../../src/core/areas/soonOn.ts'
import { guardSpot } from '../../../src/core/view/guardSpot.ts'
import { fieldOf } from '../../../src/core/areas/night.ts'
import { readIsle } from '../../../src/core/areas/reading.ts'
import { areaOf, type Isle } from '../../../src/core/areas/state.ts'
import { guardsIn, type Comes } from '../../../src/core/control/soon.ts'
import { caseSeed } from '../../../src/core/running/unrest.ts'
import { areaSpec, type HeartId } from '../../../src/core/data/areas.ts'
import { comingNow, laterNow } from '../../../src/core/running/escapes.ts'
import type { Run } from '../../../src/core/running/state.ts'
import type { Asked, Hooked } from './harness.ts'
import { again, clear, differ, isleOf, keep, parkOf, press, stateOf, sumIn, text } from './page.ts'
import { atBest, setsDown } from './numbers.ts'
import { purse } from './prices.ts'
import { betweenFor } from '../../../src/core/frontback/screen.ts'
import { moveSpot } from '../../../src/core/view/goodSpot.ts'
import { yardToFeed } from '../../../src/core/view/yardSpot.ts'
import { FB_SPECIES } from '../../../src/core/data/frontBack.ts'
import type { SpeciesId } from '../../../src/contract/park.ts'
import { THREAT_ALOUD } from '../../../src/core/view/runWords.ts'
import { threatView } from '../../../src/core/view/runView.ts'
import { LACK_FIRST, LANES_LAID, SEES_STAFF, animalName } from '../../../src/core/view/fbWords.ts'
import { HEDGE_FIRST } from '../../../src/core/view/gardenWords.ts'

/** The ground as it is, whichever of the two games it is of. */
export interface Ground { readonly isle: Isle | null; readonly tick: number; readonly run: Run | null; readonly park: (area: HeartId | null) => FbPark }
export async function groundOf({ page }: Asked, isle: boolean): Promise<Ground> {
  if (isle) { const i = await isleOf(page), tick = await page.evaluate(() => (window as Hooked).__areas!.run().tick); return { isle: i, tick, run: null, park: (area) => areaOf(i, area!)!.site } }
  const park = await parkOf(page), rest = JSON.parse(await page.evaluate(() => { const { park: _, parties: __, ...r } = (window as Hooked).__run!.run() as unknown as Record<string, unknown>; return JSON.stringify(r, (_k, v) => (v instanceof Map ? { $map: [...(v as Map<unknown, unknown>)] } : v instanceof Set ? { $set: [...(v as Set<unknown>)] } : ArrayBuffer.isView(v) ? { $: 1 } : v)) }), (_k, v) => ((x) => (x?.$map ? new Map(x.$map) : x?.$set ? new Set(x.$set) : v))(v as { $map?: [unknown, unknown][]; $set?: unknown[] } | null)) as object
  const run = { ...rest, park, parties: [] } as unknown as Run
  return { isle: null, tick: run.tick, run, park: () => park }
}
/** How bad a trouble is, in its own measure: 0 and less, it is gone. */
type Bad = (g: Ground) => number
interface Of { readonly area: HeartId | null; readonly pen: number }
const row = (g: Ground, { area, pen }: Of): { readonly kept: boolean; readonly seen: boolean; readonly works: number } | null => { const p = reading(g.park(area)).pens.find((x) => x.pen.id === pen); return p ? { kept: p.kept, seen: p.seen, works: p.lack === 'eye' && !p.broken ? p.spoiledBy.length : 0 } : null }
const drawn = (g: Ground, { area, pen }: Of): number => (g.isle ? readIsle(g.isle).areas.find((a) => a.area.id === area)?.pens.find((p) => p.pen === pen)?.guests ?? 0 : reading(g.park(null)).pens.find((p) => p.pen.id === pen)?.guests ?? 0)
const come = (g: Ground): number => (g.isle ? readIsle(g.isle).wanted : drawsOf(g.park(null)))
const stays = (g: Ground): number => (g.isle ? readIsle(g.isle).guests : drawsOf(g.park(null)))
const net = (g: Ground): number => { const r = readIsle(g.isle!); return r.takesM - r.costsM }
/** The next alarm in the zoo, as the page asks of it. */
const zooComes = (g: Ground): Comes => ({ seed: caseSeed(g.run!.seed, g.run!.met.length), rain: false })
/** Seconds till guards are there; no road counts as ten minutes. */
const seconds = (of: Of): Bad => (g) => Math.min(600, g.isle ? guardsIn(fieldOf(areaOf(g.isle, of.area!)!), of.pen, comesOf(g.isle, of.area!, of.pen)).seconds : guardsIn(g.park(null), of.pen, zooComes(g)).seconds)
/** Whether a station somewhere would have guards at one sooner, asked of the rules. */
const stationWould = (g: Ground, of: Of): boolean => { if (!Number.isFinite(seconds(of)(g))) return true; return g.isle ? stationHelps(g.isle, areaOf(g.isle, of.area!)!, of.pen) : guardSpot(g.park(null), of.pen, zooComes(g)) !== null }
const named = (of: Of): Bad => (g) => Number(g.isle ? comingOn(g.isle, g.tick).some((c) => c.area === of.area && c.pen === of.pen) : comingNow(g.run!).some((c) => c.pen === of.pen))
const HUNGRY = (of: Of): Bad => (g) => { const p = row(g, of); return p && !p.kept ? 1 : 0 }
const WORKS = (of: Of): Bad => (g) => row(g, of)?.works ?? 0
const FEWER = (of: Of): Bad => (g) => -drawn(g, of)
/** Months until it goes, as it is kept; two years where nothing lets it out. */
const GOES = (of: Of): Bad => (g) => -Math.min(24, (g.isle ? [...comingOn(g.isle, g.tick), ...laterOn(g.isle, g.tick)].find((c) => c.area === of.area && c.pen === of.pen) : [...comingNow(g.run!), ...laterNow(g.run!)].find((c) => c.pen === of.pen))?.months ?? 24)
const STIRRED = (of: Of): Bad => (g) => { const s = stirredBy(g.park(of.area), of.pen); return s >= 0.4 ? s : 0 }

/** One trouble that the page names: where, its words, how bad it is, and what about it would be pressed. `said`: by how much it would be smaller, where that stands there. */
interface Trouble {
  readonly at: string
  readonly says: string
  readonly bad: Bad
  /** Brings the page to where it stands. */
  readonly open: () => Promise<void>
  /** What is pressed there; null: there is nothing. */
  readonly sel: string | null
  readonly said?: number
  readonly pen?: Of
  /** What helps cannot be had yet, and it says when it can. */
  readonly later?: string
  /** By how much it has to be smaller at the least; for what is never quite gone: seconds, guests, money. */
  readonly least?: number
}
/** Names, sums and numbers left out, so that the same trouble of another animal is the same row of the table. */
export const alike = (t: string, names: readonly string[]): string => names.reduce((s, n) => s.replace(new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g'), 'NAME'), t).replace(/\$?\d[\d,.]*\s?[MK%]?/g, '#').replace(/\s+/g, ' ').trim().slice(0, 90)

const shown = (page: Asked['page'], sel: string): Promise<boolean> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].some((e) => e.getBoundingClientRect().width > 0), sel)
const KINDS = Object.keys(FB_SPECIES) as SpeciesId[]
/** What is in the hand, or lies open with one thing on it that is meant. */
const HELD = '.ar .just.held, .fb-pal .turn, .fb-line-next'
/** Where a press has led and nothing is done yet: the line of the card that opened, the tile that is lit. */
const NEXT = ['.run-animal .paper [data-action].helps', '.run-animal .paper [data-action].no', '.run-animal .paper [data-action].run-hides', '.run-animal .paper .wanted[data-action]', '.ar .card [data-a].helps', '.ar .card [data-a="viewHelp"]', '.b-win button.b-short']

/** A tile that has had its first press. */
const ASKS = '.ar .tools [data-asks].on'

/** What is built, whatever the date is: that it was looked at, or opened, writes a date in it. */
const built = async (page: Asked['page']): Promise<string> => (await stateOf(page)).ground.replace(/"day":-?\d+|"\d+":\{"named":\d+,"painted":\d+,"moved":\d+,"tower":\d+\},?/g, '')
/** So many pictures at sixty a second, as his page draws them. */
const frames = (page: Asked['page'], n: number): Promise<void> => page.evaluate((k) => { const w = window as Hooked, g = (w.__areas ?? w.__run)!; for (let i = 0; i < k; i++) g.step(0.017) }, n)
/** Till nothing more has come to what stands there for two seconds, twenty at the most: what helps is worked out while the page draws. */
const settles = async (page: Asked['page'], sel: string): Promise<void> => { for (let k = 0, was = '', still = 0; k < 20 && still < 2; k++) { await frames(page, 60); const now = await page.evaluate((q) => [...document.querySelectorAll<HTMLElement>(q)].map((e) => `${e.innerText}${e.dataset.tip ?? ''}`).join('|').replace(/[\d.,]+/g, '#'), sel); still = now === was ? still + 1 : 0; was = now } }
/** Whether a press on this takes a thing up that stands. */
const lifts = (page: Asked['page'], sel: string): Promise<boolean> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].some((e) => e.getBoundingClientRect().width > 0 && (e.dataset.action === 'move' || e.dataset.does === 'move')), sel)
/** Whether a gondola's first station is in the hand: its tile is lit. */
const holdsGondola = (page: Asked['page']): Promise<boolean> => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.tile.on, .dp-tile.on')].some((e) => e.getBoundingClientRect().width > 0 && /^\s*Gondola\b/.test(e.innerText)))
/** Metres to a square. */
const M = 24
/** With a gondola's station in the hand, led to the ground by a pen: a line from there to where more can walk to that pen, as the hand would lay it, by the rules; false where none can be laid. */
async function laysGondola({ page, step }: Asked, pen?: number): Promise<boolean> {
  const park: FbPark = { ...(await parkOf(page)), cashM: 1e4 }, at = await page.evaluate(() => (window as Hooked).__run!.viewNow()), middle = (p: LinePost): { readonly x: number; readonly y: number } => postAt(p)
  const from = (pen === undefined ? null : stationBy(park, pen)?.post) ?? stationSpots(park).map((s) => ({ s, off: Math.hypot(middle(s.post).x * M - at.x, middle(s.post).y * M - at.z) })).sort((a, b) => a.off - b.off)[0]?.s.post
  if (!from) return false
  // For one animal's line by how many can walk to it, and for the window's by all who come.
  const of = (on: FbPark): number => (pen === undefined ? drawsOf(on) : walkTo(on, pen) + drawsOf(on) * 1e-6)
  let best: { readonly posts: readonly LinePost[]; readonly draws: number } | null = null
  for (const t of stationsTaken(park, [from], false, -1)) { const posts = [from, ...t.way, t.post], out = act(park, { type: 'line', do: 'lay', id: null, posts, ring: false, set: { open: true } }), draws = out.ok ? of(out.park) : 0; if (draws > (best?.draws ?? of(park))) best = { posts, draws } }
  if (!best) return false
  await purse({ page, step } as Asked, 900)
  await page.keyboard.press('Escape'); await step(0.3)
  await page.evaluate((posts) => (window as Hooked).__run!.act({ type: 'line', do: 'lay', id: null, posts, ring: false, set: { open: true } } as never), best.posts)
  await step(0.6)
  return true
}
/** The same over a zone of the island, which the view has gone to: of the pens there that are too far for some, the station by one, and the line from it after which most would come. */
async function laysGondolaOn(asked: Asked): Promise<boolean> {
  const { page, step } = asked, isle: Isle = { ...(await isleOf(page)), cashM: 1e4 }, id = await page.evaluate(() => (window as Hooked).__areas!.zones().hand), a = readIsle(isle).areas.find((x) => x.area.id === id)
  let best: { readonly act: AreaAct; readonly wanted: number } | null = null
  for (const p of a?.pens.filter((x) => x.walk <= 0.95) ?? []) {
    const park = { ...lent(a!.area), cashM: 1e4 }, from = stationBy(park, p.pen)
    for (const t of from ? stationsTaken(park, [from.post], false, -1).filter((_, i, all) => i % Math.ceil(all.length / 60) === 0) : []) {
      const act_ = { do: 'site', area: id, action: { type: 'line', do: 'lay', id: null, posts: [from!.post, ...t.way, t.post], ring: false, set: { open: true } } } as AreaAct, out = tryAct(isle, act_), wanted = out.ok ? readIsle(out.isle).wanted : 0
      if (wanted > (best?.wanted ?? readIsle(isle).wanted)) best = { act: act_, wanted }
    }
  }
  if (!best) return false
  await purse(asked, 900)
  await page.keyboard.press('Escape'); await step(0.3)
  await page.evaluate((x) => (window as Hooked).__areas!.act(x), best.act)
  await step(0.6)
  return true
}
/** Whether a place on the ground is gold: something is in the hand for it. */
const goldOn = (page: Asked['page']): Promise<boolean> => page.evaluate(() => { const w = window as Hooked; return ((w.__areas ?? w.__run)!.washes() as readonly { colour: string | number; opacity: number }[]).some((x) => String(x.colour) === '#ffb928' && x.opacity > 0.5) })
/** Does all that the press offers. How far it came. `lifted`: that press took a thing up. */
async function does(asked: Asked, isle: boolean, was: string, lifted: boolean, says: string, pen?: number): Promise<{ readonly how: 'done' | 'leads' | 'stuck'; readonly via: string }> {
  const { page, step } = asked, via: string[] = []
  let up = lifted
  for (let k = 0; k < 4; k++) {
    await step(0.6)
    if ((await built(page)) !== was) return { how: 'done', via: via.join(' > ') + (process.env.PROF ? ` [${differ(was, await built(page)).slice(0, 170)}]` : '') }
    // A tile that is bought where it lies, and asks for its price: with money enough the next press buys it.
    if (await shown(page, ASKS)) {
      via.push(`asks: ${(await text(page, ASKS)).slice(0, 40)}`)
      await purse(asked, 900); await step(0.3)
      await press(asked, ASKS)
      continue
    }
    if (up || await shown(page, HELD) || await garden(page) || (k === 0 && /^Too far/.test(says) && await goldOn(page))) {
      via.push('hand')
      if ((await holdsGondola(page)) && (await (isle ? laysGondolaOn(asked) : laysGondola(asked, pen)))) continue
      // Another tool of the garden's row, or the plate of a way: the gold is where it goes.
      await atBest(asked, isle, isle ? undefined : KINDS.find((s) => / yet\b|^One more/.test(says) && says.toLowerCase().includes(animalName(s).toLowerCase())))
      // To another zone the map glides a while before the sign that sets it down stands there.
      for (let k = 0; k < 5 && isle && await shown(page, '.ar .just.held') && !(await shown(page, '.ar [data-a="buildHere"]')); k++) await step(0.6)
      if (/you have/i.test(await text(page, '.ar .tip, .run-hand, .fb-hand'))) { await purse(asked, 900); await step(0.3) }
      // Where something is in its way, what makes room for it is done first.
      if (isle && !(await shown(page, '.ar [data-a="buildHere"], .ar .just [data-a="buildBest"]')) && await press(asked, '.ar .just [data-a="makeRoom"]')) { await step(1.2); if (await press(asked, '.ar .just [data-a="showRoom"]')) await step(1.4) }
      await setsDown(asked)
      await step(0.6)
      // That it costs more than he has is said only once the hand is on its place.
      if ((await built(page)) === was && /you have/i.test(await text(page, '.ar .tip, .run-hand, .fb-hand'))) { await purse(asked, 900); await step(0.3); await setsDown(asked); await step(0.6) }
      const now = await built(page)
      return now !== was ? { how: 'done', via: via.join(' > ') } : { how: 'stuck', via: `${via.join(' > ')}: ${(await text(page, '.ar .tip, .run-hand, .fb-hand, .ar .just')).slice(0, 90)}` }
    }
    // What helps is worked out while the page draws, a few thousandths of a second a picture: as long as it takes to read a card.
    let on = ''
    for (let wait = 0; wait < 6 && !on; wait++) { if (wait) await frames(page, 45); for (const s of NEXT) if (!on && await shown(page, s)) on = s }
    // In the window of the shield the row of the one it is about has what helps it; with money enough, for a dear one waits there unpaid.
    if (!on && await shown(page, '.run-threatens .rows .who')) {
      await purse(asked, 900); await step(0.3)
      on = await page.evaluate((t) => { const row = [...document.querySelectorAll<HTMLElement>('.run-threatens .rows .who')].find((r) => r.getBoundingClientRect().width > 0 && [...r.querySelectorAll<HTMLElement>('.name')].some((n) => t.includes(n.innerText.trim()))), e = row?.querySelector<HTMLElement>('.pay:not([disabled])'); return e ? `.run-threatens [data-action="${e.dataset.action}"][data-key="${e.dataset.key}"]` : '' }, says)
    }
    if (!on) return { how: 'leads', via: via.join(' > ') || (await stateOf(page)).card || (await text(page, '.run-threatens')).replace(/\s+/g, ' ').slice(0, 160) || 'nothing' }
    // Of more than one, the line that says what was pressed.
    if (await page.evaluate(([q, t]) => { for (const e of document.querySelectorAll('[data-meant]')) e.removeAttribute('data-meant'); const e = [...document.querySelectorAll<HTMLElement>(q!)].find((x) => x.getBoundingClientRect().width > 0 && t!.includes(x.innerText.trim().slice(0, 24))); e?.setAttribute('data-meant', '1'); return e !== undefined }, [NEXT.join(), says] as const)) on = '[data-meant]'
    via.push(`card: ${(await text(page, on)).slice(0, 40)}`)
    await purse(asked, 900); await step(0.2)
    up = await lifts(page, on)
    await press(asked, on)
  }
  return { how: 'leads', via: via.join(' > ') }
}
/** The garden's hand holds something: its tile is lit. */
const garden = (page: Asked['page']): Promise<boolean> => shown(page, '.fb-pal .dp-tile.on, .ar .tools .dp-tile.on, .ar .tools .tile.on')

const T: Record<string, number> = {}
async function timed<X>(k: string, f: () => Promise<X>): Promise<X> { const t0 = performance.now(); const x = await f(); T[k] = (T[k] ?? 0) + performance.now() - t0; return x }
process.on('exit', () => { if (process.env.PROF) console.error('PROF', JSON.stringify(T)) })
async function ask(asked: Asked, isle: boolean, t: Trouble, names: readonly string[]): Promise<void> {
  const { page, step } = asked, what = alike(t.says, names), tell = (fault: string, says: string): void => asked.row(t.at, what, fault, `${t.says.slice(0, 110)} | ${says}`)
  await clear(asked); await again(page); await step(0.1)
  const before = await timed('ground', () => groundOf(asked, isle)), bad = await timed('measure', async () => t.bad(before))
  if (bad <= 0 && t.least === undefined) return tell('', 'nothing is wrong by the count')
  // Nothing takes them out of sight, and a press shows which they are: lit, on the ground.
  if (t.sel && /^Staff areas in view\.( |$)/.test(t.says)) {
    await t.open()
    for (let wait = 0; wait < 6 && !(await shown(page, t.sel)); wait++) await frames(page, 45)
    const pressed = await press(asked, t.sel); await step(0.6)
    return tell(pressed ? '' : 'mute', pressed ? 'shows which they are' : 'no press')
  }
  // Nothing on the ground has guards there sooner: it says how soon they are, and there is no more to be done.
  if (!t.sel && t.least === 0.5 && t.pen && /first escape/.test(t.says) && !stationWould(before, t.pen)) return tell('', `guards in ${bad.toFixed(0)} s, and no station would be sooner`)
  if (!t.sel && !isle && /first escape/.test(t.says)) return tell('', 'nothing is to be had against the first in the zoo, and nothing is promised')
  if (!t.sel && t.later) return tell('', `nothing to be had yet, and it says when: ${t.later}`)
  if (!t.sel) return tell('mute', 'no press')
  await timed('open', t.open)
  // To whom a row leads is worked out while he reads it: three seconds.
  if (t.at === 'guests window' && isle) await frames(page, 180)
  // Its line changes a moment after the card opens: till these words stand there, for it is found by its place.
  const stands = (): Promise<boolean> => page.evaluate(([q, says]) => { const e = document.querySelector<HTMLElement>(q!); return e !== null && e.getBoundingClientRect().width > 0 && (e.closest('.run-fed') === null || e.innerText.replace(/\s+/g, ' ').includes(says!)) }, [t.sel!, t.says.slice(0, 24)] as const)
  for (let wait = 0; wait < 6 && !(await stands()); wait++) await frames(page, 45)
  const was = { ...(await stateOf(page)), ground: await built(page) }, dear = await page.evaluate((s) => document.querySelector<HTMLElement>(s)?.dataset.needs !== undefined, t.sel)
  if (dear) { await purse(asked, 900); await step(0.3) }
  const lifted = await lifts(page, t.sel)
  if (!(await press(asked, t.sel))) return tell('mute', 'the press is not there any more')
  // The card that asks whether he goes to the island: that is where a zoo that closes leads.
  if (await shown(page, '.run-leave')) return tell('', 'asks whether he goes to the island')
  // A ride's own card has its trains and cabins, and how many people wait: one more of them is the help.
  if (/^Too crowded/.test(t.says) && await shown(page, '.run-ride')) { const more = await shown(page, '.run-ride [data-action="trains"][data-by="1"]:not([disabled]), .run-ride [data-action="cabins"][data-by="1"]:not([disabled])'); return tell(more ? '' : 'leads', more ? 'one more train or cabin' : 'no room for one more') }
  // A ride that loses money is sold by its card.
  if (t.at === 'money table' && /Sell/.test(t.says) && await shown(page, '.run-ride [data-action="sell"]:not([disabled])')) return tell('', 'its card sells it')
  const { how, via } = await timed('does', () => does(asked, isle, was.ground, lifted, t.says, t.at === 'card' ? t.pen?.pen : undefined)), now = await stateOf(page), paid = (dear ? 900 : was.cashM) - now.cashM
  if (how !== 'done') return /^Paths cross/.test(t.says) && /path crossings/.test(via) ? tell('', 'the card of the trail shows where they are') : /Staff areas in view\. ▸/.test(via) ? tell('', 'its card shows which they are') : how === 'leads' && !isle && /No fence stops the first escape/.test(via) ? tell('', 'nothing is to be had against the first in the zoo, and the window it leads to says so') : tell(how, via)
  const after = await groundOf(asked, isle), left = t.bad(after), better = bad - left
  const much = `${bad.toFixed(1)} -> ${left.toFixed(1)}${t.said === undefined ? '' : `, said ${t.said}`}; ${via || 'at once'}`
  if (better <= (t.least ?? 0.001)) return tell('same', much)
  if (t.said !== undefined && left > 0 && better < t.said * 0.5) return tell('less', much)
  // Paid out of the 900 of a purse that was filled for it: more than he had, and nobody had said so.
  if (paid > 600) return tell('', much)
  if (!dear && sumIn(t.says) === null && now.cashM > 600 && 900 - now.cashM > was.cashM && was.cashM < 600 && t.at === 'guests window') return tell('dear', `${much}; cost $${(900 - now.cashM).toFixed(1)}M of $${was.cashM.toFixed(1)}M`)
  tell('', much)
}

/** The rows and lines of a window with their press, those of one kind at most twice. */
interface Seen { readonly says: string; readonly sel: string | null; readonly key: string }
const some = <T extends { readonly says: string }>(all: readonly T[], names: readonly string[], most = 2): T[] => { const n = new Map<string, number>(); return all.filter((x) => { const k = alike(x.says, names), had = n.get(k) ?? 0; n.set(k, had + 1); return had < most }) }

async function guests(asked: Asked): Promise<void> { await clear(asked); await press(asked, '.b-bar [data-b="book:guests"]:not(.on)'); await asked.step(0.15) }
const cardOf = (asked: Asked, isle: boolean, { area, pen }: Of) => async (): Promise<void> => { await guests(asked); await press(asked, `.b-win .b-pen[data-b="to:${isle ? `pen|${pen}|${area}` : pen}"]`); await asked.step(0.3) }

async function cards(asked: Asked, isle: boolean, pens: readonly Of[], names: readonly string[]): Promise<Trouble[]> {
  const { page, seed } = asked, out: Trouble[] = [], turned = [...pens.slice(seed % pens.length), ...pens.slice(0, seed % pens.length)]
  for (const of of turned.slice(0, 14)) {
    const open = cardOf(asked, isle, of)
    await open()
    await settles(page, '.run-animal .run-fed, .run-animal .run-out')
    const lines = await page.evaluate(() => { const c = document.querySelector<HTMLElement>('.run-animal'); return !c || !c.getBoundingClientRect().width ? [] : [...c.querySelectorAll<HTMLElement>('.run-fed .no,.run-fed .run-hides,.run-fed p:not(.mere),.run-out.mayGo,.run-helps')].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden').map((e) => ({ says: (e.querySelector<HTMLElement>(':scope > span') ?? e).innerText.replace(/\s+/g, ' ').trim(), kind: e.matches('.no') ? 'fed' : e.matches('.mayGo') ? 'goes' : 'held', does: [...e.querySelectorAll<HTMLElement>('[data-does]:not([disabled])')].map((b) => b.dataset.does!), sel: e.dataset.action ? `.run-animal .paper ${e.matches('.no') ? '.run-fed .no' : '.run-fed .run-hides'}[data-action]` : null, waits: e.matches('.waits') })) })
    for (const l of lines) {
      // A pen that is closed for a visit or after an escape has nothing wrong with it.
      if (!l.says || /^★|private visit|^Closed/.test(l.says) || l.waits) continue
      const works = WORKS(of), hungry = HUNGRY(of), rooms = /hotel rooms|plane seats|rooms for/i.test(l.says) && !/too far/i.test(l.says)
      const g: Bad = isle && /a month/.test(l.says) ? (x) => -net(x) : /Staff areas/.test(l.says) ? works : /Not fed/.test(l.says) ? hungry : rooms ? (x) => -stays(x) : !isle && /turned back/.test(l.says) ? (x) => -100 * walkTo(x.park(null), of.pen) : FEWER(of)
      if (l.kind === 'goes') {
        // Each of the things it names, by its own button; hunger has its line over this one.
        const first = /first escape/.test(l.says), road = /no road/i.test(l.says), hungry_ = /hungry/.test(l.says), by = (all: readonly string[]): string | null => { const d = l.does.find((x) => all.includes(x)); return d ? `.run-animal .run-out.mayGo [data-does="${d}"]` : null }
        if (/in the storm/.test(l.says) && ['closes', 'station'].some((x) => l.does.includes(x))) continue
        if (!/^No road/.test(l.says)) out.push({ at: 'card', says: l.says.replace(/ No road for guards\./, ''), bad: hungry_ ? HUNGRY(of) : first ? seconds(of) : GOES(of), open, sel: hungry_ ? lines.find((x) => x.kind === 'fed')?.sel ?? null : by(first ? ['station'] : ['fence', 'move']), pen: of, ...(first ? { least: 0.5 } : hungry_ ? {} : { least: 0.2 }) })
        if (road) out.push({ at: 'card', says: 'No road for guards.', bad: seconds(of), open, sel: by(['station', 'move']), pen: of, least: 0.5 })
      } else out.push({ at: 'card', says: l.says, bad: g, open, sel: l.sel, pen: of, ...(g === hungry || g === works ? {} : { least: /a month/.test(l.says) ? 0.04 : rooms ? 0.5 : 0.1 }) })
    }
  }
  return some(out, names)
}
/** What a hungry one is offered: its food, or ground where it comes. */
const FEEDS = ['feed', 'feeds', 'digs', 'move'] as const
async function threat(asked: Asked, names: readonly string[]): Promise<Trouble[]> {
  const { page, step } = asked, open = async (): Promise<void> => { await clear(asked); await press(asked, '.b-shield:not(.none):not(.on)'); await step(0.8) }
  await open()
  // How soon guards are at each is worked out a piece a picture, and the button for a station comes with it.
  await settles(page, '.run-threatens .rows')
  const rows = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.run-threatens .rows .who')].filter((e) => !e.matches('.storm') && e.querySelector('.when')).map((e) => ({ key: e.querySelector<HTMLElement>('.name[data-key]')!.dataset.key!, says: e.innerText.replace(/\s+/g, ' ').trim(), why: e.querySelector<HTMLElement>('.lacks,.because,.eater')?.innerText ?? '', guards: e.querySelector<HTMLElement>('.guards')?.innerText ?? '', later: e.querySelector<HTMLElement>('.pay[disabled] small')?.innerText ?? '', press: [...e.querySelectorAll<HTMLElement>('button:not(.name):not([disabled])')].map((b) => ({ action: b.dataset.action!, does: b.dataset.does ?? b.dataset.how ?? '', key: b.dataset.key! })) })))
  return some(rows.flatMap((r): Trouble[] => {
    // Of two that go together each has its own button in the one row.
    const whose = (key: string): Of => { const [area, pen] = key.includes(':') ? key.split(':') as [HeartId, string] : [null, key] as const; return { area, pen: Number(pen) } }, of = whose(r.key), road = /No road/.test(r.guards)
    const hers = (action: string, does_: readonly string[]): Of => { const b = r.press.find((p) => p.action === action && does_.includes(p.does)); return b ? whose(b.key) : of }
    const sel = (action: string, does_: readonly string[] = ['']): string | null => { const b = r.press.find((p) => p.action === action && does_.includes(p.does)); return b ? `.run-threatens [data-action="${action}"][data-key="${b.key}"]${b.does ? `:is([data-does="${b.does}"],[data-how="${b.does}"])` : ''}` : null }
    const any = sel('helps', ['station', 'move', 'feed', 'feeds', 'digs']) ?? sel('fence') ?? sel('both')
    // One that the storm lets out has its help in the storm's own row.
    if (/in the storm/i.test(r.says)) return []
    const why: Trouble = /first escape/.test(r.why) ? { at: 'threat', says: `Threat: ${r.why}`, bad: seconds(of), open, sel: any, pen: of, least: 0.5, ...(r.later ? { later: r.later } : {}) }
      : { at: 'threat', says: `Threat: ${r.why || 'may escape'}`, bad: /hungry/i.test(r.why) ? HUNGRY(hers('helps', FEEDS)) : /near a/i.test(r.why) && sel('helps', ['move']) ? STIRRED(hers('helps', ['move'])) : GOES(hers('fence', [''])), open, sel: /hungry/i.test(r.why) ? sel('helps', FEEDS) : (/near a/i.test(r.why) ? sel('helps', ['move']) : null) ?? sel('fence') ?? sel('both'), pen: of, ...(r.later ? { later: r.later } : {}) }
    return [why, ...(road ? [{ at: 'threat', says: `Threat: ${r.guards}`, bad: seconds(of), open, sel: sel('helps', ['station', 'move']), pen: of, least: 0.5 }] : [])]
  }), names)
}
async function few(asked: Asked, isle: boolean): Promise<Trouble[]> {
  const open = (): Promise<void> => guests(asked)
  await open()
  // To whom a row leads is worked out while he reads it, one zone a picture: a row that led to one was called mute.
  if (isle) await asked.step(2)
  const rows = await asked.page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.b-win .b-short')].map((e) => ({ key: e.dataset.b ?? null, says: e.innerText.replace(/\s+/g, ' ').trim(), n: Number((e.querySelector('.brings')?.textContent ?? '').replace(/\D/g, '')) })))
  // Of a gate that was shut for a while the rating says what it cost: that has passed.
  return rows.filter((r) => !/^Closed: /.test(r.says)).map((r) => ({ at: 'guests window', says: r.says, bad: (g) => -(/room|seat/i.test(r.says) ? stays(g) : come(g)), open, sel: r.key ? `.b-win .b-short[data-b="${r.key}"]` : null, ...(r.n ? { said: /room|seat/i.test(r.says) || !isle ? Math.min(r.n, 20) : r.n } : {}), least: 0.5 }))
}
/** The bar's own lines that name an animal and something wrong with it, each said of one it is true of. */
async function lines(asked: Asked, isle: boolean, pens: readonly (Of & { readonly name: string })[], names: readonly string[]): Promise<void> {
  const { page, step } = asked, g = await groundOf(asked, isle), are = (bad: (of: Of) => Bad): (Of & { readonly name: string })[] => pens.filter((p) => bad(p)(g) > 0), fed = pens.find((p) => HUNGRY(p)(g) === 0)
  const all: { readonly says: string; readonly of: Of; readonly bad: Bad }[] = [
    ...are(HUNGRY).slice(0, 2).flatMap((p) => [LANES_LAID(fed ? [fed.name] : [], [p.name]), LACK_FIRST.bowl(p.name, isle || yardToFeed(g.park(p.area), p.pen) !== null)].map((says) => ({ says, of: p, bad: HUNGRY(p) }))),
    ...are(WORKS).slice(0, 2).flatMap((p) => { const by = betweenFor(g.park(p.area), p.pen); return [by ? HEDGE_FIRST(p.name, by.kind, by.n) : SEES_STAFF(p.name, isle || moveSpot(g.park(p.area), p.pen) !== null)].map((says) => ({ says, of: p, bad: WORKS(p) })) }),
    // The page's own words of who may go, whole: in the zoo as it says them now, on the island of whoever stands behind wire. (Till 2026-12-31 a shorter line was asked, of whoever no road leads to.)
    ...(g.run ? [threatView(g.run)].flatMap((v) => (v?.warns && v.pen !== null ? [{ says: v.warns, of: { area: null, pen: v.pen }, bad: /hungry/.test(v.warns) ? HUNGRY({ area: null, pen: v.pen }) : GOES({ area: null, pen: v.pen }) }] : []))
      : are(named).slice(0, 2).flatMap((p) => (HUNGRY(p)(g) > 0 ? [{ says: THREAT_ALOUD.hungry([p.name]), of: p, bad: HUNGRY(p) }] : g.park(p.area).pens.find((x) => x.id === p.pen)?.fence === 'wire' ? [{ says: THREAT_ALOUD.fence([p.name]), of: p, bad: named(p) }] : []))),
  ]
  for (const { says, of, bad } of all) {
    const open = async (): Promise<void> => { await page.evaluate((t) => { const w = window as Hooked; (w.__areas ?? w.__run)!.said(t) }, says); await step(0.4) }
    await clear(asked); await again(page); await open()
    if (!(await text(page, '.b-news')).includes(says.slice(0, 20))) continue
    await ask(asked, isle, { at: 'line', says, bad, open, sel: '.b-news button.goes[data-b="news"]', pen: of, ...(/may escape soon/.test(says) ? { least: 0.2 } : {}) }, names)
  }
}
/** A press on an animal's sign, on its name and on what it lacks: its card, always. */
async function signs(asked: Asked, isle: boolean, pens: readonly (Of & { readonly name: string })[]): Promise<void> {
  const { page, step, row: tell, seed } = asked
  // Those that lack something first: their signs have a badge that says so.
  const less = (p: Of): number => { const r = reading(before.park(p.area)).pens.find((x) => x.pen.id === p.pen); return r ? r.stars : 3 }, before = await groundOf(asked, isle)
  for (const of of [...pens].sort((a, b) => less(a) - less(b) || (a.pen + seed) % 7 - (b.pen + seed) % 7).slice(0, 5)) for (const on of ['name', 'badge'] as const) {
    await clear(asked)
    const p = before.park(of.area).pens.find((x) => x.id === of.pen)!, mid = [xOf(p.corner) + sideOf(p) / 2, yOf(p.corner) + sideOf(p) / 2] as const
    if (isle) { await page.evaluate(([id, x, z]) => { const g = (window as Hooked).__areas!; g.enter(id as HeartId); g.look({ x: x as number, z: z as number, half: 170 }) }, [of.area!, areaSpec(of.area!).x + mid[0] * 24, areaSpec(of.area!).z + mid[1] * 24] as const); await step(0.3) }
    else { await cardOf(asked, isle, of)(); await clear(asked); await step(1) }
    const box = await page.evaluate((id) => {
      const g = (window as Hooked).__areas, dom = document.querySelector<HTMLElement>(`.fb-name[data-pen="${id}"]`)?.getBoundingClientRect(), s = g ? g.signs().find((x) => x.pen === id) : dom
      return s && s.width > 0 && s.left > 0 && s.top > 0 && s.left + s.width < innerWidth && s.top + s.height < innerHeight - 60 ? { left: s.left, top: s.top, width: s.width, height: s.height } : null
    }, of.pen)
    if (!box) continue
    const at = on === 'name' ? { x: box.left + box.width * 0.35, y: box.top + box.height * 0.4 } : { x: box.left + box.width * 0.95, y: box.top + box.height * 0.5 }
    await page.mouse.move(at.x - 4, at.y - 2); await page.mouse.move(at.x, at.y); await step(0.2)
    await page.mouse.down(); await step(0.1); await page.mouse.up(); await step(0.4)
    const card = await page.evaluate(() => { const c = document.querySelector<HTMLElement>('.run-animal'); return c && c.getBoundingClientRect().width > 0 ? c.querySelector('input')?.value ?? '' : '' })
    tell('sign', `a press on its ${on}`, card === of.name ? '' : 'leads', `${of.name}: ${card ? `the card of ${card}` : `no card; ${(await stateOf(page)).held || 'nothing in the hand'}`}`)
  }
}
/** What loses money, by its row in the money's table: its card, and what helps on it. */
async function losers(asked: Asked, names: readonly string[]): Promise<Trouble[]> {
  const { page, step } = asked
  await purse(asked, 900); await step(0.2)
  const open = async (): Promise<void> => { await clear(asked); await press(asked, '.b-bar [data-b="book:money"]:not(.on)'); await step(0.3); await press(asked, '.b-win [data-do="acct"]'); await step(1.2) }
  await open()
  await settles(page, '.ar .acct .thing.loses')
  const rows = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .acct .thing.loses[data-tip]')].map((e) => ({ sel: `.ar .acct .thing[data-area="${e.dataset.area}"][data-kind="${e.dataset.kind}"][data-id="${e.dataset.id}"]`, says: `${e.dataset.kind}: ${e.dataset.tip}` })))
  return some(rows.map((r) => ({ at: 'money table', says: r.says, bad: (g) => -net(g), open, sel: r.sel, least: 0.04 })), names)
}

/** Of each kind he can hold, the best place and what is said there; on the island, where a button leads to it. */
async function bests(asked: Asked): Promise<void> {
  const { page, step, row: tell } = asked
  await purse(asked, 900)
  const pick = async (): Promise<string[]> => { await clear(asked); await press(asked, '.b-sign[data-sign="animals"]:not(.on)'); await step(0.3); return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .tools .tile[data-a="hold"]')].filter((b) => /"kind":"pen"/.test(b.dataset.v ?? '')).map((b) => b.dataset.v!)) }
  for (const v of await pick()) {
    await pick()
    await page.evaluate((k) => [...document.querySelectorAll<HTMLElement>('.ar .tools .tile[data-a="hold"]')].find((b) => b.dataset.v === k)?.click(), v); await step(0.4)
    const tip = await atBest(asked, true), was = await isleOf(page), had = new Set(was.areas.flatMap((a) => a.site.pens.map((p) => `${a.id}:${p.id}`)))
    if (!tip) continue
    await setsDown(asked)
    const now = await isleOf(page), fresh = now.areas.flatMap((a) => a.site.pens.map((p) => ({ area: a.id as HeartId | null, pen: p.id }))).find((p) => !had.has(`${p.area}:${p.pen}`))
    if (fresh) { const r = row({ isle: now, tick: 0, run: null, park: (area) => areaOf(now, area!)!.site }, fresh); tell('best place', r && r.works ? 'staff areas in view' : 'none in view', r && r.works && !/staff areas/i.test(tip) ? 'mute' : '', `${v.slice(0, 60)} | "${tip.slice(0, 140)}"`) }
    await clear(asked); await again(page); await purse(asked, 900)
  }
}

async function helps(asked: Asked, isle: boolean): Promise<void> {
  const { page, only, seed } = asked, wants = (k: string): boolean => !only || only.split('+').includes(k)
  // A window that slides in is not yet where it is pressed: the money's table was never opened for it.
  await page.addStyleTag({ content: '*,*::before,*::after{animation-duration:0s!important;transition-duration:0s!important;scroll-behavior:auto!important}' })
  const first = isle ? await isleOf(page) : null, zoo = isle ? null : await parkOf(page)
  const pens = first ? first.areas.flatMap((a) => a.site.pens.map((p) => ({ area: a.id as HeartId | null, pen: p.id, name: p.name }))) : zoo!.pens.map((p) => ({ area: null, pen: p.id, name: p.name })), names = pens.map((p) => p.name)
  await keep(page)
  const all: Trouble[] = [...(wants('card') ? await cards(asked, isle, pens, names) : []), ...(wants('threat') ? await threat(asked, names) : []), ...(wants('guests') ? await few(asked, isle) : [])]
  for (const t of all) await ask(asked, isle, t, names)
  await clear(asked); await again(page)
  if (wants('sign')) await signs(asked, isle, pens)
  if (wants('house') && isle) for (const t of (await losers(asked, names)).slice(0, 5 + (seed % 2))) await ask(asked, isle, t, names)
  await clear(asked); await again(page)
  if (wants('best') && isle) await bests(asked)
  await clear(asked); await again(page)
  if (wants('line')) await lines(asked, isle, pens, names)
}
export const isleHelps = (asked: Asked): Promise<void> => helps(asked, true)
export const zooHelps = (asked: Asked): Promise<void> => helps(asked, false)
