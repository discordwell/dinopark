/**
 * What was set down since the clock last moved can be turned where it stands or taken back whole (R359: a resort turned the wrong way round cost a
 * player $22.4M and he had to live with it). While the clock stands nobody has seen it, so nothing of it is lost: the island is as it was
 * before that click, and what was done after it is done again, each thing under the number it has. Where that cannot be, it is not offered.
 */
import type { HeartId } from '../data/areas.ts'
import { TURNS, type Turn } from '../frontback/park.ts'
import { carried, nextBack, pressOf, type Did } from '../frontback/since.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { wishesMet } from './day.ts'
import { parted } from './names.ts'
import { areaOf, withArea, type Isle } from './state.ts'

/** A click of today, and the island before it. */
export type Done = Did<Isle, AreaAct>
/** What a click sets on the ground: where, under which number, and which way round. */
export interface Set { readonly area: HeartId; readonly id: number; readonly turn: Turn }
/** The island as it would be, and the clicks that make it so. */
export interface Undone { readonly isle: Isle; readonly done: readonly Done[] }

/** What was done while the clock stood: at which tick, the clicks, and the island after the last. */
export interface Stood { readonly tick: number; readonly clicks: readonly Done[]; readonly isle: Isle }
/**
 * The same clicks after the clock has gone on (day-4, D137), as far as the day began (D319): what the time brought and took lies under each of them as well (frontback/since.ts), and
 * where it has changed what a click changed there is no way back past that one. Null once another day has begun, or none is left.
 */
export function goneOn(s: Stood, isle: Isle, tick: number): Stood | null {
  if (isle === s.isle) return tick === s.tick ? s : { ...s, tick }
  const clicks = isle.day === s.isle.day ? carried(s.clicks, s.isle, isle) : []
  return clicks.length ? { tick, isle, clicks } : null
}
/** What else than an act on a site is a step for Z: what he sets on the ground of an area, or draws on it. */
const STEPS: ReadonlySet<AreaAct['do']> = new Set<AreaAct['do']>(['uncrate', 'rehouse', 'carry', 'found', 'crate', 'sellLoose', 'replant', 'resort', 'nursery', 'lookout', 'range', 'ride', 'mast', 'nameHouse', 'lot', 'flyer', 'planes', 'refill', 'swap', 'zone', 'moreLand', 'pullDown', 'twin', 'ask'])
/** The click Z takes back next; -1 with none. */
export const lastStep = (done: readonly Done[]): number => nextBack(done, ({ act }) => (act.do === 'site' ? act.action : STEPS.has(act.do)))

/** The thing a click sets down, or moves; null for one that sets nothing with a front. */
export function setBy({ act, before }: Done): Set | null {
  const next = (area: HeartId): number => areaOf(before, area)!.site.nextId
  switch (act.do) {
    case 'uncrate': case 'rehouse': return { area: act.area, id: next(act.area), turn: act.turn }
    case 'resort': case 'nursery': case 'lookout': return { area: act.area, id: act.moving ?? next(act.area), turn: act.turn }
    case 'site': return act.action.type === 'pen' || act.action.type === 'building' ? { area: act.area, id: next(act.area), turn: act.action.turn } : act.action.type === 'move' ? { area: act.area, id: act.action.id, turn: act.action.turn } : null
    default: return null
  }
}
/** Which of these clicks set a thing down where it stands now, the last that did; -1 with none. */
export const clickOf = (done: readonly Done[], area: HeartId, id: number): number => done.findLastIndex((d) => { const s = setBy(d); return s?.area === area && s.id === id })

const clickNos = new WeakMap<AreaAct, number>()
let numbers = 0
/** The number of a click for as long as it stands: what is clicked after it, a look at another animal among it, makes no other of it. */
export function numberOf({ act }: Pick<Done, 'act'>): number {
  const has = clickNos.get(act)
  if (has === undefined) clickNos.set(act, ++numbers)
  return has ?? numbers
}

const turnedTo = (act: AreaAct, turn: Turn): AreaAct => (act.do === 'site' ? { ...act, action: { ...act.action, turn } as typeof act.action } : ({ ...act, turn } as AreaAct))
/** A click that does something to that very thing: looked at, painted, named. It goes with it. */
const isAbout = (act: AreaAct, s: Set): boolean => (act.do === 'site' ? act.area === s.area && 'id' in act.action && act.action.id === s.id : (act.do === 'nameHouse' || act.do === 'spotters') && act.area === s.area && act.resort === s.id)

/** One click and what follows from it at once (run.ts actOn), at a tick; null where the rules refuse it. */
function step(isle: Isle, act: AreaAct, tick: number): Isle | null {
  const out = areaAct(isle, act)
  return out.ok ? wishesMet(parted(isle, out.isle), tick).isle : null
}
/** These clicks done one after another on an island; null where one of them is refused now. */
function again(isle: Isle, before: readonly Done[], acts: readonly Pick<Done, 'act' | 'with'>[], tick: number): Undone | null {
  const done = [...before]
  let now = isle
  for (const one of acts) {
    const next = step(now, one.act, tick)
    if (!next) return null
    done.push({ ...one, before: now })
    now = next
  }
  return { isle: now, done }
}
/** The numbers things are given go on from where they were: what was set down later keeps its own, and no new thing goes by the number of one that was taken back. */
export function numbered(isle: Isle, as: Isle): Isle {
  let out: Isle = { ...isle, nextCrate: Math.max(isle.nextCrate, as.nextCrate) }
  for (const a of as.areas) {
    const was = areaOf(out, a.id), piece = a.site.nextPiece
    if (was && (was.site.nextId < a.site.nextId || (was.site.nextPiece ?? 1) < (piece ?? 1))) out = withArea(out, { ...was, site: { ...was.site, nextId: Math.max(was.site.nextId, a.site.nextId), ...(piece === undefined ? {} : { nextPiece: Math.max(was.site.nextPiece ?? 1, piece) }) } })
  }
  return out
}

const paidBy = ({ clicks, isle }: Stood, i: number): number => { const d = clicks[i]!, out = areaAct(d.before, d.act); return out.ok ? Math.max(0, (clicks[i + 1]?.before ?? isle).cashM - out.isle.cashM) : 0 }
/** What came in with the press of click `i` besides its own price, $M: for a wish it met, or from somebody who had written. It goes back with the click, and is said there (day-7, D393: "Take it back, −$1.6M", of an animal of his own). */
export function paidWith(s: Stood, i: number): number {
  const { from, to } = pressOf(s.clicks, i)
  let m = 0
  for (let k = from; k <= to; k++) m += paidBy(s, k)
  return m
}

/** What the press of click `i` cost him, $M, whatever came in with it: a trail for $3.6M that met a goal of $6.0M left more in the purse than before. Less than nothing where it brought something itself. */
export const costOf = (s: Stood, i: number): number => s.clicks[pressOf(s.clicks, i).from]!.before.cashM - (s.clicks[pressOf(s.clicks, i).to + 1]?.before ?? s.isle).cashM + paidWith(s, i)

/** The island without the press of click `i`, whole: its money back, what was in a crate in its crate again. `tick`: now. */
export function takenBack(done: readonly Done[], i: number, tick: number): Undone | null {
  const { from, to } = pressOf(done, i), { before } = done[from]!, press = done.slice(from, to + 1), sets = press.flatMap((d) => setBy(d) ?? [])
  const after = press.reduce<Isle | null>((isle, d) => isle && step(isle, d.act, tick), before), later = done.slice(to + 1).filter(({ act }) => !sets.some((s) => isAbout(act, s)))
  return after && again(later.length ? numbered(before, after) : before, done.slice(0, from), later, tick)
}
/** The island with click `i` made another way round: the next way it can stand after the one it has. */
export function turnedRound(done: readonly Done[], i: number, tick: number): Undone | null {
  const d = done[i]!, now = setBy(d)?.turn, later = done.slice(i + 1)
  if (now === undefined) return null
  for (let k = 1; k < TURNS.length; k++) {
    const out = again(d.before, done.slice(0, i), [{ ...d, act: turnedTo(d.act, TURNS[(TURNS.indexOf(now) + k) % TURNS.length]!) }, ...later], tick)
    if (out) return out
  }
  return null
}
