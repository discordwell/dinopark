/**
 * What was set down since the clock last moved can be turned where it stands or taken back whole (R359: a resort turned the wrong way round cost a
 * player $22.4M and he had to live with it). While the clock stands nobody has seen it, so nothing of it is lost: the island is as it was
 * before that click, and what was done after it is done again, each thing under the number it has. Where that cannot be, it is not offered.
 */
import type { HeartId } from '../data/areas.ts'
import { TURNS, type Turn } from '../frontback/park.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { wishesMet } from './day.ts'
import { parted } from './names.ts'
import { areaOf, withArea, type Area, type Isle } from './state.ts'

/** A click made while the clock stood, and the island before it. */
export interface Done { readonly act: AreaAct; readonly before: Isle }
/** What a click sets on the ground: where, under which number, and which way round. */
export interface Set { readonly area: HeartId; readonly id: number; readonly turn: Turn }
/** The island as it would be, and the clicks that make it so. */
export interface Undone { readonly isle: Isle; readonly done: readonly Done[] }

/** What was done while the clock stood: at which tick, the clicks, and the island after the last. */
export interface Stood { readonly tick: number; readonly clicks: readonly Done[]; readonly isle: Isle }
/** What a moment of the clock may do to the island with a click of a moment ago still to be taken back: money, and who is here. */
const GOES_ON: readonly (keyof Isle)[] = ['cashM', 'guests', 'most']
/**
 * The same clicks after the clock has gone on a little, for as long as a ride just built can be taken back (day-4, D137): what the time brought and took lies under each of them
 * as well. Null where more has happened than that: a dawn, a letter, an animal out.
 */
export function goneOn(s: Stood, isle: Isle, tick: number): Stood | null {
  if (isle === s.isle) return tick === s.tick ? s : { ...s, tick }
  if ((Object.keys({ ...s.isle, ...isle }) as (keyof Isle)[]).some((k) => isle[k] !== s.isle[k] && !GOES_ON.includes(k) && k !== 'areas')) return null
  // In an area only what lies on the lamps and grows in the yard goes on by the hour.
  const grown = new Map<HeartId, Area['brood']>()
  if (isle.areas !== s.isle.areas) for (const [i, a] of isle.areas.entries()) {
    const was = s.isle.areas[i]
    if (a === was) continue
    if (was?.id !== a.id || !a.brood || !was.brood || (Object.keys({ ...was, ...a }) as (keyof Area)[]).some((k) => a[k] !== was[k] && k !== 'brood')) return null
    grown.set(a.id, a.brood)
  }
  const m = isle.cashM - s.isle.cashM, under = (x: Isle): Isle => ({
    ...x, cashM: x.cashM + m, guests: isle.guests, ...(isle.most === undefined ? {} : { most: isle.most }),
    ...(grown.size ? { areas: x.areas.map((a) => (a.brood && grown.has(a.id) ? { ...a, brood: grown.get(a.id)! } : a)) } : {}),
  })
  return { tick, isle, clicks: s.clicks.map((d) => ({ act: d.act, before: under(d.before) })) }
}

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
const isAbout = (act: AreaAct, s: Set): boolean => act.do === 'site' && act.area === s.area && 'id' in act.action && act.action.id === s.id

/** One click and what follows from it at once (run.ts actOn); null where the rules refuse it. */
function step(isle: Isle, act: AreaAct): Isle | null {
  const out = areaAct(isle, act)
  return out.ok ? wishesMet(parted(isle, out.isle)).isle : null
}
/** These clicks done one after another on an island; null where one of them is refused now. */
function again(isle: Isle, before: readonly Done[], acts: readonly AreaAct[]): Undone | null {
  const done = [...before]
  let now = isle
  for (const act of acts) {
    const next = step(now, act)
    if (!next) return null
    done.push({ act, before: now })
    now = next
  }
  return { isle: now, done }
}
/** The numbers things are given go on from where they were: what was set down later keeps its own. */
function numbered(isle: Isle, as: Isle): Isle {
  let out: Isle = { ...isle, nextCrate: Math.max(isle.nextCrate, as.nextCrate) }
  for (const a of as.areas) { const was = areaOf(out, a.id); if (was && was.site.nextId < a.site.nextId) out = withArea(out, { ...was, site: { ...was.site, nextId: a.site.nextId } }) }
  return out
}

/** The island without click `i`, whole: its money back, what was in a crate in its crate again. */
export function takenBack(done: readonly Done[], i: number): Undone | null {
  const d = done[i]!, s = setBy(d), after = step(d.before, d.act), later = done.slice(i + 1).map((x) => x.act).filter((act) => !s || !isAbout(act, s))
  return after && again(later.length ? numbered(d.before, after) : d.before, done.slice(0, i), later)
}
/** The island with click `i` made another way round: the next way it can stand after the one it has. */
export function turnedRound(done: readonly Done[], i: number): Undone | null {
  const d = done[i]!, now = setBy(d)?.turn, later = done.slice(i + 1).map((x) => x.act)
  if (now === undefined) return null
  for (let k = 1; k < TURNS.length; k++) {
    const out = again(d.before, done.slice(0, i), [turnedTo(d.act, TURNS[(TURNS.indexOf(now) + k) % TURNS.length]!), ...later])
    if (out) return out
  }
  return null
}
