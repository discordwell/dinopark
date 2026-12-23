/**
 * Small escapes on the island (R273): one comes as in the zoo (running/escapes.ts), by the player's own minutes and the
 * THREAT needle, from the area where the pen is; it is played on that area's own site, by the men of the stations that
 * stand there. An area with none is helped by the nearest that has, over the road, and that takes its time: so where a
 * station stands matters by day. The first on the island is harder than the last of the zoo.
 */
import { ISLE_ESCAPE, areaSpec, type HeartId } from '../data/areas.ts'
import { RUN_CLOCK, RUN_ESCAPE } from '../data/running.ts'
import { ORDER, caseOf, nextCase, type Weigh } from '../control/cases.ts'
import type { EscapeResult } from '../control/result.ts'
import type { Case, CaseKind } from '../control/state.ts'
import { bornCoat, bornWith, copiesOf, penLess, withCopies } from '../data/genes.ts'
import { buildingsOf, penById, type FbPark, type FbPen } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { ofDay, tickAt } from '../running/clock.ts'
import { breakOut, endEscape, likelies, type Likely } from '../running/escapes.ts'
import { enrolled } from './bred.ts'
import { fieldOf } from './night.ts'
import { namesWorn, parted } from './names.ts'
import { roadHops, underNet } from './reading.ts'
import type { IsleRun } from './run.ts'
import { moves, tell, walkOf } from './run.ts'
import { freeName } from './site.ts'
import { withArea, areaOf, type Area, type Isle } from './state.ts'

/** What people say of the last escape, on the island as in the zoo: 1 when nobody speaks of it. */
export const talkOf = (isle: Isle, tick: number): number => (isle.talk ? 1 + isle.talk.share * Math.max(0, 1 - (tick - isle.talk.from) / isle.talk.ticks) : 1)

/** The pens of an area that can be got out of, the likeliest first: nothing gets out from under the cliffs' net (R275). */
const outsOf = (a: Area): readonly Likely[] => likelies(a.site).filter((p) => !underNet(a, penById(a.site, p.pen)!))

const chanceOf = (a: Area): number => outsOf(a).reduce((n, p) => n + p.chance, 0)
/** The THREAT needle, 0 to 1: every pen's chance on the island, and nothing just after an escape. */
export const threatOn = (isle: Isle, quiet: number): number =>
  Math.min(1, isle.areas.reduce((n, a) => n + chanceOf(a), 0) / ISLE_ESCAPE.fullThreat) * Math.min(1, quiet / RUN_ESCAPE.restSeconds)

/** Whether an animal gets out at this tick, `quiet` seconds of play after the last was over; asked at every tick, answered on the half hours. */
export function dueOut(r: IsleRun, quiet: number): { readonly area: HeartId; readonly case: Case } | null {
  const { isle } = r, t = ofDay(r.tick)
  if (r.escape || r.cut || t % (RUN_CLOCK.hourTicks / 2) !== 0 || t < tickAt(RUN_ESCAPE.from) || t > tickAt(RUN_ESCAPE.to)) return null
  if (quiet < (isle.outs === 0 ? ISLE_ESCAPE.firstSeconds : RUN_ESCAPE.restSeconds)) return null
  const chance = isle.outs === 0 ? 1 : (RUN_ESCAPE.anHour + RUN_ESCAPE.threatAdds * threatOn(isle, quiet)) / 2
  return createRng(isle.seed).fork(`out:${r.tick}`).next() < chance ? nextOut(isle, r.tick) : null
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
  const rng = createRng(isle.seed).fork(`case:${isle.outs}`), seed = rng.int(2147483648)
  const left = isle.areas.map((a) => ({ a, w: chanceOf(a) * (0.4 + rng.next()) })).filter((x) => x.w > 0).sort((x, y) => y.w - x.w).map((x) => x.a)
  const weigh = (area: HeartId, park: FbPark): Weigh => {
    const chances = new Map(outsOf(areaOf(isle, area)!).map((p) => [p.pen, p.chance]))
    const shut = new Set(isle.shut.filter((s) => s.area === area && s.until > tick).map((s) => s.pen))
    return (pen) => (shut.has(pen) ? 0 : chances.get(pen) ?? 0) * (isle.lastOut?.area === area && isle.lastOut.pen === pen ? RUN_ESCAPE.again : 1)
  }
  // Asked of the ground it will be played on: a house of the heart's can shut a pen's gate off from everybody.
  const found = (area: HeartId, c: Case | null): { area: HeartId; case: Case } | null => (c ? { area, case: { ...c, road: roadTo(isle, area) } } : null)
  if (isle.outs === 0) {
    const past = Math.max(0, ...isle.met.map((k) => ORDER.indexOf(k)))
    for (const kind of [...ORDER.slice(past + 1), ...ORDER.slice(1, past + 1).reverse()]) for (const a of left) {
      const c = found(a.id, caseOf(fieldOf(a), kind, seed, weigh(a.id, a.site)))
      if (c) return c
    }
  }
  const met: readonly CaseKind[] = ['first', ...isle.met]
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

/** It is over: the zoo's own account of it (running/escapes.ts endEscape) on the area's site, and the island's purse and talk. */
export function escapeOver(r: IsleRun, result: EscapeResult): boolean {
  const { escape } = r, run = escape && walkOf(r, escape.area)
  if (!escape || !run || !endEscape(run, result)) return false
  r.escape = null
  // The site's purse is the island's: the bill is all that was in it.
  moves(r, run.park.cashM)
  // In a lost one's pen stands somebody else: with its own name, its own look, and no past here. The lost one's name rests a while (names.ts).
  const lost = result.animals.filter((a) => a.fate === 'dead' || a.fate === 'gone').map((a) => a.pen)
  const before = areaOf(r.isle, escape.area)!
  r.isle = parted(r.isle, withArea(r.isle, { ...before, site: { ...run.park, cashM: 0, pens: run.park.pens.filter((p) => !lost.includes(p.id)) } }))
  let { bred } = r.isle
  const worn = namesWorn(r.isle)
  const pens = run.park.pens.map((p): FbPen => {
    if (!lost.includes(p.id)) return p
    const old = before.site.pens.find((q) => q.id === p.id)!, name = freeName(worn, r.isle.seed + r.isle.outs * 11 + p.id), own = bornWith(r.isle.seed, `after:${r.tick}:${p.id}`, p.species, true)
    // A pen built for one that is small all over holds no larger one.
    const genes = penLess(old.genes) ? withCopies(own, 'size', copiesOf(old.genes!, 'size')) : own, coat = bornCoat(genes)
    const k = enrolled(bred, { name, species: p.species, genes, of: null, born: r.isle.day + 1 })
    worn.add(name)
    bred = k.bred
    return { ...p, name, genes, who: k.who, ...(coat ? { coat } : {}) }
  })
  const site = { ...run.park, cashM: 0, pens }
  const brood = before.brood && { ...before.brood, courting: before.brood.courting.filter((c) => !lost.includes(c.a) && !lost.includes(c.b)) }
  r.isle = {
    ...withArea(r.isle, { ...before, site, ...(brood ? { brood } : {}) }), bred, talk: run.talk, lastOver: r.tick,
    shut: [...r.isle.shut.filter((s) => s.area !== escape.area), ...[...run.shut].map(([pen, until]) => ({ area: escape.area, pen, until }))],
  }
  run.park = site
  tell(r, { kind: 'back', area: escape.area, result })
  return true
}
