/**
 * Small escapes on the island (R273): one comes as in the zoo (running/escapes.ts), by the player's own minutes and the
 * THREAT needle, from the area where the pen is; it is played on that area's own site, by the men of the stations that
 * stand there. An area with none is helped by the nearest that has, over the road, and that takes its time: so where a
 * station stands matters by day. The first on the island is harder than the last of the zoo.
 */
import { isleDay } from '../frontback/moments.ts'
import { ISLE_ESCAPE, areaSpec, type HeartId } from '../data/areas.ts'
import { RUN_CLOCK, RUN_ESCAPE } from '../data/running.ts'
import { ORDER, caseOf, nextCase, type Weigh } from '../control/cases.ts'
import type { EscapeResult } from '../control/result.ts'
import type { Case, CaseKind, Fate } from '../control/state.ts'
import { buildingsOf, penById, type FbPark, type FbPen } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { ofDay, tickAt } from '../running/clock.ts'
import { breakOut, endEscape, heldBy, heldTalk, likelies, spared, throwsOf, triedOf, untried, type Likely } from '../running/escapes.ts'
import { withDeeds } from './deeds.ts'
import { leftEmpty } from './empty.ts'
import { gotAway } from './lost.ts'
import { huntOf } from './hunt.ts'
import { fieldOf } from './night.ts'
import { ownDayNow } from './ownDay.ts'
import { parted } from './names.ts'
import { roadHops, underNet } from './reading.ts'
import type { IsleRun } from './run.ts'
import { moves, tell, walkOf } from './run.ts'
import { withArea, areaOf, type Area, type Isle } from './state.ts'

/** What people say of the last escape, on the island as in the zoo: 1 when nobody speaks of it. */
export const talkOf = (isle: Isle, tick: number): number => (isle.talk ? 1 + isle.talk.share * Math.max(0, 1 - (tick - isle.talk.from) / isle.talk.ticks) : 1)

/** The pens of an area that can be got out of, the likeliest first: nothing gets out from under the cliffs' net (R275). */
const outsOf = (a: Area): readonly Likely[] => likelies(a.site).filter((p) => !underNet(a, penById(a.site, p.pen)!))

const chanceOf = (a: Area, of: (p: Likely) => number): number => outsOf(a).reduce((n, p) => n + of(p), 0)
const needleOf = (isle: Isle, quiet: number, of: (p: Likely) => number): number =>
  Math.min(1, isle.areas.reduce((n, a) => n + chanceOf(a, of), 0) / ISLE_ESCAPE.fullThreat) * Math.min(1, quiet / RUN_ESCAPE.restSeconds)
/** The THREAT needle, 0 to 1: every pen's chance on the island, and nothing just after an escape. */
export const threatOn = (isle: Isle, quiet: number): number => needleOf(isle, quiet, (p) => p.chance)
/** Tries at a fence on the island so far: an escape, or one that a fence held. */
const triesOf = (isle: Isle): number => isle.outs + (isle.holds?.length ?? 0)

/** Whether an area's pen has had its fence hold a try on the island. */
export const hasHeldIn = (isle: Isle, area: HeartId) => (pen: number): boolean => isle.holds?.some((h) => h.area === area && h.pen === pen) === true
/** Seconds of play from the last one, or the landing, to when the next can come: a fence that held before the first is out puts it off by a moment only. */
export const restOn = (isle: Isle): number => (isle.outs > 0 ? (isle.holds?.at(-1)?.tick === isle.lastOver ? RUN_ESCAPE.heldSeconds : RUN_ESCAPE.restSeconds) : isle.holds?.length ? RUN_ESCAPE.nextSeconds : ISLE_ESCAPE.firstSeconds)

/** Whether an animal goes for its fence at this tick, and what comes of it (running/escapes.ts), `quiet` seconds of play after the last was over; asked at every tick, answered on the half hours. */
export function dueOut(r: IsleRun, quiet: number): { readonly area: HeartId; readonly case: Case; readonly held: number | null } | null {
  const { isle } = r, t = ofDay(r.tick)
  // On a day of his own none of them tries.
  if (r.escape || r.cut || ownDayNow(isle) || t % (RUN_CLOCK.hourTicks / 2) !== 0 || t < tickAt(RUN_ESCAPE.from) || t > tickAt(RUN_ESCAPE.to)) return null
  if (quiet < restOn(isle)) return null
  const chance = isle.outs === 0 ? 1 : (RUN_ESCAPE.anHour + RUN_ESCAPE.threatAdds * needleOf(isle, quiet, (p) => p.tries)) / 2
  if (createRng(isle.seed).fork(`out:${r.tick}`).next() >= chance) return null
  const next = nextOut(isle, r.tick)
  if (!next) return null
  // The first on the island comes: it is what the men and the stations are learned by. Only a fence nobody has tried holds before it.
  const { site } = areaOf(isle, next.area)!, held = hasHeldIn(isle, next.area)
  return { ...next, held: isle.outs === 0 ? untried(site, next.case.pens, held) : heldBy(site, next.case.pens, held, throwsOf(isle.seed, r.tick)) }
}

export interface Goes { readonly area: HeartId; readonly pen: number }
const follows = new WeakMap<Isle, readonly Goes[]>()
/** Who goes the same day after the one that nextOut names, in their order (running/escapes.ts thenNow): before the first is out on the island a new electric fence holds for certain. */
export function thenOut(isle: Isle, tick: number): readonly Goes[] {
  if (isle.outs > 0) return []
  let all = follows.get(isle)
  if (all) return all
  const named = nextOut(isle, tick), out: Goes[] = []
  let at = isle, next = named
  for (let i = 0; next && i <= RUN_ESCAPE.heldBefore; i++) {
    const { area, case: c } = next, held = untried(areaOf(isle, area)!.site, c.pens, hasHeldIn(at, area))
    if (held === null) break
    at = { ...at, holds: [...(at.holds ?? []), { area, pen: held, tick, kind: c.kind, met: isle.met.length }], lastOut: { area, pen: held } }
    next = drawn(at, tick)
    const already = (pen: number, on: HeartId): boolean => [...(named?.case.pens.map((p) => ({ area: named.area, pen: p })) ?? []), ...out].some((x) => x.area === on && x.pen === pen)
    for (const pen of next?.case.pens ?? []) if (!already(pen, next!.area)) out.push({ area: next!.area, pen })
  }
  follows.set(isle, (all = out))
  return all
}

const comes = new WeakMap<Isle, { readonly shut: number; readonly out: { readonly area: HeartId; readonly case: Case } | null }>()
/**
 * The escape the island would have now, by its pens, its fences and its hunger: an area by its pens' chances and a throw
 * that stands until the next is out, and there the next kind it has the animals for. The first on the island is of a kind
 * past the hardest met in the zoo, wherever there are animals for one. It does not turn on the hour, so the animal THREAT
 * names is the one that goes, as in the zoo (R283).
 */
export function nextOut(isle: Isle, tick: number): { readonly area: HeartId; readonly case: Case } | null {
  const shut = isle.shut.filter((s) => s.until > tick).length, kept = comes.get(isle)
  if (kept?.shut === shut) return kept.out
  const out = drawn(isle, tick)
  comes.set(isle, { shut, out })
  return out
}
function drawn(isle: Isle, tick: number): { readonly area: HeartId; readonly case: Case } | null {
  const rng = createRng(isle.seed).fork(`case:${triesOf(isle)}`), seed = rng.int(2147483648)
  const left = isle.areas.map((a) => ({ a, w: chanceOf(a, (p) => p.tries) * (0.4 + rng.next()) })).filter((x) => x.w > 0).sort((x, y) => y.w - x.w).map((x) => x.a)
  const weigh = (area: HeartId, park: FbPark, but: (pen: number) => boolean = () => false): Weigh => {
    const chances = new Map(outsOf(areaOf(isle, area)!).map((p) => [p.pen, p.tries]))
    const shut = new Set(isle.shut.filter((s) => s.area === area && s.until > tick).map((s) => s.pen))
    return (pen) => (shut.has(pen) || but(pen) ? 0 : chances.get(pen) ?? 0) * (isle.lastOut?.area === area && isle.lastOut.pen === pen ? RUN_ESCAPE.again : 1)
  }
  // Asked of the ground it will be played on: a house of the heart's can shut a pen's gate off from everybody.
  const found = (area: HeartId, c: Case | null): { area: HeartId; case: Case } | null => (c ? { area, case: { ...c, road: roadTo(isle, area) } } : null)
  if (isle.outs === 0) {
    const past = Math.max(0, ...isle.met.map((k) => ORDER.indexOf(k)))
    const holds = isle.holds?.length ?? 0
    for (let i = 0; i < (holds ? 3 : 1); i++) for (const kind of [...ORDER.slice(past + 1), ...ORDER.slice(1, past + 1).reverse()]) for (const a of left) {
      const c = found(a.id, caseOf(fieldOf(a), kind, seed, weigh(a.id, a.site, spared(a.site, holds, hasHeldIn(isle, a.id))[i])))
      if (c) return c
    }
  }
  const met: readonly CaseKind[] = ['first', ...triedOf(isle.met, isle.holds)]
  for (const a of left) {
    const c = found(a.id, nextCase(fieldOf(a), met, weigh(a.id, a.site), seed))
    if (c) return c
  }
  return null
}

/**
 * Seconds before men are at an area's halt, where no station of its own stands: from the nearest area that has one, or from
 * the command center's guards. 0 where men stand in it.
 */
export function roadTo(isle: Isle, area: HeartId): number {
  const staffed = (id: HeartId): boolean => { const a = areaOf(isle, id)!; return buildingsOf(a.site, 'station').length > 0 || buildingsOf(a.site, 'control').length > 0 }
  if (staffed(area)) return 0
  const hops = Math.min(...isle.areas.filter((a) => a.id !== area && staffed(a.id)).map((a) => roadHops(areaSpec(a.id).id, area)))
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

/** An electric fence held: everybody leaves theirs alone for a while. */
export function heldOn(r: IsleRun, area: HeartId, pen: number, kind: CaseKind): boolean {
  const one = r.escape || r.cut ? undefined : areaOf(r.isle, area)?.site.pens.find((p) => p.id === pen)
  if (!one) return false
  r.isle = { ...r.isle, talk: heldTalk(r.isle.talk, r.tick, pen, one.name), holds: [...(r.isle.holds ?? []), { area, pen, tick: r.tick, kind, met: r.isle.met.length }], lastOut: { area, pen }, lastOver: r.tick }
  tell(r, { kind: 'held', area, pen })
  return true
}

/** It is over: the zoo's own account of it (running/escapes.ts endEscape) on the area's site, and the island's purse and talk. */
export function escapeOver(r: IsleRun, result: EscapeResult): boolean {
  const { escape } = r, run = escape && walkOf(r, escape.area)
  // Asked of the island as it stood: one that died has left its pen after it.
  const hunt = escape && huntOf(r.isle, escape.area, result, r.tick)
  if (!escape || !run || !endEscape(run, result, { on: escape.area, when: isleDay(r.isle.day + 1) })) return false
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
  run.park = area.site
  // R399: the keeper it went home behind was there.
  if (result.killed === 0) r.isle = withDeeds(r.isle, result.animals.flatMap((a) => (a.led && a.at !== undefined ? [{ what: 'home' as const, area: escape.area, day: r.isle.day, pen: a.pen, at: a.at }] : [])))
  if (hunt) r.isle = { ...r.isle, crew: { ...r.isle.crew!, hunt } }
  tell(r, { kind: 'back', area: escape.area, result })
  return true
}
