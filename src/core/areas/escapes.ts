/**
 * Small breaks on the island (R273, R450): whose unrest is at its top goes, as in the zoo (running/unrest.ts), one at a time over all the
 * areas; it is played on that area's own site, by the men of the stations that stand there. An area with none is helped by the nearest that
 * has, over the road, and that takes its time: so where a station stands matters by day.
 */
import { ISLE_ESCAPE, areaSpec, type HeartId } from '../data/areas.ts'
import { MONTH_TICKS, UNREST } from '../data/breaks.ts'
import { createRng } from '../rng.ts'
import type { EscapeResult } from '../control/result.ts'
import { leadsOut } from '../control/cases.ts'
import type { Case, Fate } from '../control/state.ts'
import { buildingsOf, penById, type FbPen } from '../frontback/park.ts'
import { breakOut, endEscape } from '../running/escapes.ts'
import { talkShare } from '../running/weight.ts'
import { STEP_TICKS, breakOf, comingOf, isOwed, moment, namedOn, nextOf, owedOf, quieted, steppedOn, ticksTo, type Goes, type Herd, type Next, type Unrest } from '../running/unrest.ts'
import { withDeeds } from './deeds.ts'
import { leftEmpty } from './empty.ts'
import { gotAway } from './lost.ts'
import { huntOf } from './hunt.ts'
import { fieldOf } from './night.ts'
import { ownDayNow } from './ownDay.ts'
import { parted } from './names.ts'
import { underNet } from './reading.ts'
import type { IsleRun } from './run.ts'
import { moves, tell, walkOf } from './run.ts'
import { withArea, areaOf, isleDate, waysOn, type Area, type Isle } from './state.ts'

/** What people say of the last break, on the island as in the zoo: 1 when nobody speaks of it. */
export const talkOf = (isle: Isle, tick: number): number => talkShare(isle.talk, tick)

/** The unrest of an area's animals. */
export const unrestIn = (isle: Isle, area: HeartId): Unrest => new Map((isle.unrest ?? []).filter((u) => u.area === area).map((u) => [u.pen, u.at]))
/** Since which tick the Threat window has named each of them. */
const namedIn = (isle: Isle, area: HeartId): ReadonlyMap<number, number> => new Map((isle.unrest ?? []).flatMap((u) => (u.area === area && u.since !== undefined ? [[u.pen, u.since] as const] : [])))
/** The same with these for an area's. */
export const withUnrest = (isle: Isle, area: HeartId, unrest: Unrest, named = namedIn(isle, area)): Isle =>
  ({ ...isle, unrest: [...(isle.unrest ?? []).filter((u) => u.area !== area), ...[...unrest].flatMap(([pen, at]) => (at > 0 ? [{ area, pen, at, ...(named.has(pen) ? { since: named.get(pen)! } : {}) }] : []))] })

/** An area's animals: nothing gets out from under the cliffs' net (R275). It is asked of the ground a break is played on: a house of the heart's can shut a pen's gate off from everybody. */
function herdIn(isle: Isle, a: Area, tick: number): Herd {
  const shut = new Set(isle.shut.filter((s) => s.area === a.id && s.until > tick).map((s) => s.pen)), field = fieldOf(a)
  return { park: a.site, unrest: unrestIn(isle, a.id), named: new Map([...namedIn(isle, a.id)].map(([pen, since]) => [pen, (tick - since) / MONTH_TICKS])), only: false, owed: null, shut: (pen) => shut.has(pen) || underNet(a, penById(a.site, pen)!) || !leadsOut(field, pen) }
}
/**
 * All the areas'. Whoever has met none by the third month meets one, a quiet animal or a runner where there is one, so that nobody comes to
 * the great one without having sat at the screen (the coordinating session, 2026-12-27). It is chosen once (unrest.ts `owedOf`).
 */
function herdsOf(isle: Isle, tick: number): readonly { readonly area: HeartId; readonly herd: Herd }[] {
  const all = isle.areas.filter((a) => a.site.pens.length).map((a) => ({ area: a.id, herd: herdIn(isle, a, tick) }))
  if (isle.outs > 0 || tick < UNREST.islandFirst * MONTH_TICKS) return all
  const { first } = isle, owed = first ? all.flatMap(({ area, herd }) => (area === first.area && isOwed(herd, first.pen) ? [first] : []))[0]
    : all.flatMap(({ area, herd }) => { const o = owedOf(herd); return o ? [{ area, ...o }] : [] }).sort((p, q) => p.rank - q.rank)[0]
  return all.map((x) => (x.area === owed?.area ? { ...x, herd: { ...x.herd, owed: owed.pen } } : x))
}

export interface NextOut extends Next { readonly area: HeartId }
export interface GoesOut extends Goes { readonly area: HeartId }
interface Comes { readonly tick: number; readonly next: NextOut | null; /** Whom the Threat window names (unrest.ts `comingOf`), over all the areas. */ readonly all: readonly GoesOut[]; /** One is owed yet. */ readonly owed: boolean }
const comes = new WeakMap<Isle, Comes>()
function comesOn(isle: Isle, tick: number): Comes {
  const was = comes.get(isle)
  if (was?.tick === tick) return was
  const rest = isle.outs > 0 ? Math.max(0, UNREST.rests - (tick - isle.lastOver) / MONTH_TICKS) : 0
  const herds = herdsOf(isle, tick), soonest = (p: { readonly months: number; readonly near: number }, q: { readonly months: number; readonly near: number }): number => p.months - q.months || q.near - p.near
  const rested = <T extends { readonly months: number }>(g: T): T => (rest > 0 && g.months < rest ? { ...g, months: rest } : g)
  const first = herds.flatMap(({ area, herd }): NextOut[] => { const n = nextOf(herd); return n ? [{ ...n, area }] : [] }).sort(soonest)[0]
  const now: Comes = { tick, next: first ? rested(first) : null, all: herds.flatMap(({ area, herd }) => comingOf(herd).map((g): GoesOut => ({ ...g, area }))).sort(soonest).map(rested), owed: herds.some(({ herd }) => herd.owed !== null) }
  comes.set(isle, now)
  return now
}
/** Who is next on the island as it stands, where, and in how many months; null where nobody can go. */
export const nextOn = (isle: Isle, tick: number): NextOut | null => comesOn(isle, tick).next
/** Everybody the Threat window names, the soonest first. */
export const comingOn = (isle: Isle, tick: number): readonly GoesOut[] => comesOn(isle, tick).all
/** The break the island would have now, by its pens, its fences and how they are fed. */
export function nextOut(isle: Isle, tick: number): { readonly area: HeartId; readonly case: Case } | null {
  const next = nextOn(isle, tick)
  return next && { area: next.area, case: { ...breakOf(areaOf(isle, next.area)!.site, next.pens, createRng(isle.seed).fork(`case:${isle.outs}`).int(2147483648)), road: roadTo(isle, next.area) } }
}
/** Each step of the clock: every animal of the island grows more restless, or less. In the month of a day of his own none does. */
export function unrestOn(r: IsleRun): void {
  if (r.tick % STEP_TICKS !== 0 || ownDayNow(r.isle)) return
  const herds = herdsOf(r.isle, r.tick), owed = herds.find(({ herd }) => herd.owed !== null)
  r.isle = herds.reduce((isle, { area, herd }) => { const unrest = steppedOn(herd); return withUnrest(isle, area, unrest, namedOn({ ...herd, unrest }, namedIn(isle, area), r.tick)) }, r.isle)
  if (!r.isle.first && owed) r.isle = { ...r.isle, first: { area: owed.area, pen: owed.herd.owed! } }
}
/** Ticks until the next one goes, as the island stands; Infinity where nobody ever does. */
export function goesIn(r: Pick<IsleRun, 'isle' | 'tick' | 'escape' | 'cut'>): number {
  const { isle, tick } = r, next = r.escape || r.cut || ownDayNow(isle) ? null : nextOn(isle, tick)
  return next ? ticksTo(next, moment(isle.seed, isle.outs), isle.outs > 0 ? tick - isle.lastOver : null) : Infinity
}
/** The break that begins at this tick, or null; asked at every tick, answered as unrest is reckoned, and only while there are people there. */
export function dueOut(r: IsleRun): { readonly area: HeartId; readonly case: Case } | null {
  return r.tick % STEP_TICKS === 0 && goesIn(r) === 0 && walkOf(r, nextOn(r.isle, r.tick)!.area)?.parties.length ? nextOut(r.isle, r.tick) : null
}
/** Whether he is to meet a small one yet before the great one comes: none has been out on the island, and one is owed, or will be in the third month. */
export const owesOne = (isle: Isle, tick: number): boolean => isle.outs === 0 && (tick < UNREST.islandFirst * MONTH_TICKS ? isle.areas.some((a) => a.site.pens.length > 0) : comesOn(isle, tick).owed)

/**
 * Seconds before men are at an area's halt, where no station of its own stands: from the nearest area that has one, or from
 * the command center's guards. 0 where men stand in it.
 */
export function roadTo(isle: Isle, area: HeartId): number {
  const staffed = (id: HeartId): boolean => { const a = areaOf(isle, id)!; return buildingsOf(a.site, 'station').length > 0 || buildingsOf(a.site, 'control').length > 0 }
  if (staffed(area)) return 0
  const hops = Math.min(...isle.areas.filter((a) => a.id !== area && staffed(a.id)).map((a) => waysOn(isle).steps(a.id, area)))
  return (Number.isFinite(hops) ? hops : 2) * ISLE_ESCAPE.roadSeconds
}

/** It is out: people near its pen run, and the clock has a moment left (run.ts isleRuns). */
export function isOut(r: IsleRun, area: HeartId, c: Case): boolean {
  const run = walkOf(r, area)
  if (r.escape || r.cut || !run || !breakOut(run, c)) return false
  r.escape = { area, case: c, tick: r.tick }
  r.isle = { ...r.isle, met: [...r.isle.met, c.kind], outs: r.isle.outs + 1, lastOut: { area, pen: c.pens[0]! } }
  tell(r, { kind: 'out', area, pens: c.pens })
  return true
}

/** It is over: the zoo's own account of it (running/escapes.ts endEscape) on the area's site, and the island's purse and talk. */
export function escapeOver(r: IsleRun, result: EscapeResult): boolean {
  const { escape } = r, run = escape && walkOf(r, escape.area)
  // Asked of the island as it stood: one that died has left its pen after it.
  const hunt = escape && huntOf(r.isle, escape.area, result, r.tick)
  if (!escape || !run || !endEscape(run, result, { on: escape.area, when: isleDate(r.isle, r.isle.day) })) return false
  r.escape = null
  // The site's purse is the island's: the bill is all that was in it.
  moves(r, run.park.cashM)
  // A lost one's pen stands empty until the player has somebody move in, and one that got away is out on the island (R331).
  const before = areaOf(r.isle, escape.area)!, pensOf = (fate: Fate): FbPen[] => result.animals.flatMap((a) => (a.fate === fate ? before.site.pens.filter((p) => p.id === a.pen) : []))
  const gone = pensOf('gone'), left = [...gone, ...pensOf('dead')], ids = left.map((p) => p.id)
  const brood = before.brood && { ...before.brood, courting: before.brood.courting.filter((c) => !ids.includes(c.a) && !ids.includes(c.b)) }
  const area = left.reduce((a, p) => leftEmpty(a, p, r.isle.day), { ...before, site: { ...run.park, cashM: 0 }, ...(brood ? { brood } : {}) })
  r.isle = {
    ...parted(r.isle, gotAway(withArea(r.isle, area), before, gone)), talk: run.talk, lastOver: r.tick,
    shut: [...r.isle.shut.filter((s) => s.area !== escape.area), ...[...run.shut].map(([pen, until]) => ({ area: escape.area, pen, until }))],
  }
  r.isle = r.isle.areas.reduce((isle, a) => withUnrest(isle, a.id, quieted(unrestIn(isle, a.id), a.id === escape.area ? result.animals.map((x) => x.pen) : [])), r.isle)
  run.park = area.site
  // R399: the keeper it went home behind was there.
  if (result.killed === 0) r.isle = withDeeds(r.isle, result.animals.flatMap((a) => (a.led && a.at !== undefined ? [{ what: 'home' as const, area: escape.area, day: r.isle.day, pen: a.pen, at: a.at }] : [])))
  if (hunt) r.isle = { ...r.isle, crew: { ...r.isle.crew!, hunt } }
  tell(r, { kind: 'back', area: escape.area, result })
  return true
}
