/**
 * What sets off a small break (R450; docs/design/round-15/small-break.md): each animal's unrest. It climbs by its temper and by what it lacks,
 * and sinks where it lacks nothing; its fence says how high it can climb, and at the top it goes. No throw decides whether one gets out, only
 * the moment within the last half month. The zoo keeps its animals' in `Run.unrest`, the island its areas' in `Isle.unrest`; both step by the
 * rules here. All numbers are data/breaks.ts's, in months.
 */
import { MONTH_TICKS, UNREST } from '../data/breaks.ts'
import { WILD } from '../data/control.ts'
import { BUILDING_SIDE, DAY } from '../data/frontBack.ts'
import { statsOf } from '../data/genes.ts'
import { createRng } from '../rng.ts'
import type { Case, CaseKind } from '../control/state.ts'
import { stirredBy, trainStirs } from '../frontback/coasterRead.ts'
import { reading } from '../frontback/hand.ts'
import { buildingsOf, penById, penEnds, sideOf, squareGap, type FbPark, type FbPen } from '../frontback/park.ts'

/** Why an animal's unrest climbs: hunger, a ride's trains or its cabins, that it has killed, or its temper alone, behind wire or behind more. */
export type Restless = 'hungry' | 'stirred' | 'cabins' | 'maneater' | 'wire' | 'strong'
/** An animal as it is kept now. */
export interface Stirs {
  readonly pen: number
  /** How much its unrest climbs in a month, or sinks. */
  readonly rise: number
  /** How high its fence lets it climb. */
  readonly top: number
  readonly why: Restless
}
/** How much a ride has to stir one for it to count. */
const STIRRED = 0.4

const kept = new WeakMap<FbPark, readonly Stirs[]>()
/** Every animal of a park that is in its pen, as it is kept. */
export function stirsOf(park: FbPark): readonly Stirs[] {
  let out = kept.get(park)
  if (!out) kept.set(park, (out = reading(park).pens.filter((p) => !p.broken && penEnds(p.pen).back >= 0).map((p) => stirsAt(park, p.pen, p.lack === 'bowl'))))
  return out
}
function stirsAt(park: FbPark, pen: FbPen, hungry: boolean): Stirs {
  const watched = buildingsOf(park, 'control').some((b) => squareGap(b.corner, BUILDING_SIDE, pen.corner, sideOf(pen)) <= DAY.controlWatchCells)
  const stirred = stirredBy(park, pen.id) >= STIRRED, ate = isManeater(pen)
  const temper = UNREST.temper[pen.species] * (pen.genes ? statsOf(pen.species, pen.genes, true).out : 1) * (ate ? UNREST.maneater : 1) * (watched ? UNREST.watched : 1)
  return {
    pen: pen.id, top: UNREST.height[pen.fence], rise: temper * (hungry ? UNREST.hungry : 1) * (stirred ? UNREST.stirred : 1) - (hungry || stirred ? 0 : UNREST.calms),
    why: hungry ? 'hungry' : stirred ? (trainStirs(park, pen.id) ? 'stirred' : 'cabins') : ate ? 'maneater' : pen.fence === 'wire' ? 'wire' : 'strong',
  }
}

/** Unrest by pen; none of whoever is not in it. */
export type Unrest = ReadonlyMap<number, number>
/** Ticks from one reckoning to the next. */
export const STEP_TICKS = Math.round(MONTH_TICKS / UNREST.steps)

/** One ground's animals, and what holds for all of them. */
export interface Herd {
  readonly park: FbPark
  readonly unrest: Unrest
  /** The one that goes since a first break is owed; and whether nobody but that one can. */
  readonly owed: number | null
  readonly only: boolean
  /** Pens that stand shut for the moment, that nothing gets out of, or from whose gate no way leads to people (control/cases.ts leadsOut). */
  shut(pen: number): boolean
}
/** Those that can go, as they are kept: the one that is owed climbs from nothing to its top in half a month. */
const climbs = (h: Herd): readonly Stirs[] => stirsOf(h.park).filter((s) => !h.shut(s.pen)).map((s) => (s.pen === h.owed ? { ...s, rise: Math.max(s.rise, s.top / UNREST.owed) } : s))

/** The unrest of a ground's animals a step on, or `months`. Of one whose pen stands open it is as it was. */
export function steppedOn(h: Herd, months = 1 / UNREST.steps): Map<number, number> {
  const now = new Map(climbs(h).map((s) => [s.pen, s]))
  return new Map(h.park.pens.map((p) => { const was = h.unrest.get(p.id) ?? 0, s = now.get(p.id); return [p.id, s ? Math.max(0, Math.min(s.top + Math.max(0, s.rise) * UNREST.within, was + s.rise * months)) : was] }))
}

/** Who is next, as they are kept now. */
export interface Next {
  /** Its pen, and that of another that goes with it. */
  readonly pens: readonly number[]
  /** Months until it is at its top, less than nothing once it is past it; Infinity where nobody's unrest climbs. */
  readonly months: number
  /** How near it is, 0 to 1. */
  readonly near: number
  /** Why, as far as it is so of every one of them. */
  readonly why: Restless | null
}
/** Who is next: the very one that will go (R283), as long as they are kept as they are. Null where nobody can. */
export function nextOf(h: Herd): Next | null {
  const at = (s: Stirs): number => h.unrest.get(s.pen) ?? 0
  const months = (s: Stirs): number => (at(s) >= s.top ? -(at(s) - s.top) / Math.max(0.05, s.rise) : s.rise <= 0 ? Infinity : (s.top - at(s)) / s.rise)
  const all = [...climbs(h)].sort((a, b) => { const p = months(a), q = months(b); return (p === q ? at(b) / b.top - at(a) / a.top || b.rise - a.rise : p - q) || a.pen - b.pen })
  const first = h.only ? all.find((s) => s.pen === h.owed) : all[0]
  if (!first) return null
  const till = months(first), then = Math.max(0, till)
  // Another that is at its top as the first goes is out with it; the first of all comes alone.
  const other = first.pen === h.owed || till === Infinity ? undefined : all.find((s) => s !== first && (at(s) + Math.max(0, s.rise) * then) / s.top >= UNREST.with)
  return { pens: other ? [first.pen, other.pen] : [first.pen], months: till, near: Math.min(1, at(first) / first.top), why: !other || other.why === first.why ? first.why : null }
}
/** The moment of the `nth` break: so many months after its animal was at the top, and after the rest was over, 0 to `UNREST.within`. */
export const moment = (seed: number, nth: number): number => createRng(seed).fork(`goes:${nth}`).next() * UNREST.within

/** Ticks until these go, as they are kept: once they are past the top by their moment, and the rest since the last one, `since` ticks ago (null: there was none), is over by as much. */
export const ticksTo = (next: Next, late: number, since: number | null): number => Math.max(0, MONTH_TICKS * Math.max(next.months + late, since === null ? 0 : UNREST.rests + late - since / MONTH_TICKS))

/** The break that these pens give (control/cases.ts), and its weather by the seed. */
export function breakOf(park: FbPark, pens: readonly number[], seed: number): Case {
  const natures = pens.map((id) => WILD[penById(park, id)!.species].nature), hunters = natures.filter((n) => n === 'hunter').length
  const rain = createRng(seed).fork('rain').next() < UNREST.rain
  const kind: CaseKind = natures.includes('tyrant') ? 'large' : pens.length > 1 ? (hunters > 1 ? 'pair' : 'two') : hunters ? (rain ? 'rain' : 'hunter') : natures[0] === 'runner' ? 'runner' : 'first'
  return { kind, pens, rain, seed }
}
/** The one that goes where a first is owed, and how well it does for one: a quiet animal, else a runner, else whoever there is; none behind a strong fence while there is another; of those the most restless. */
export function owedOf(h: Pick<Herd, 'park' | 'unrest' | 'shut'>): { readonly pen: number; readonly rank: number } | null {
  const of = stirsOf(h.park).filter((s) => !h.shut(s.pen)).map((s) => {
    const { species } = penById(h.park, s.pen)!
    return { pen: s.pen, rank: { grazer: species === 'diplodocus' ? 1 : 0, runner: 2, hunter: 4, tyrant: 6 }[WILD[species].nature] + (s.top > 1 ? 1.5 : 0), at: h.unrest.get(s.pen) ?? 0, rise: s.rise }
  })
  return of.sort((a, b) => a.rank - b.rank || b.at - a.at || b.rise - a.rise || a.pen - b.pen)[0] ?? null
}

/** After a break: whoever was out begins anew, and the others have been frightened quiet. */
export const quieted = (unrest: Unrest, out: readonly number[]): Map<number, number> => new Map([...unrest].map(([pen, u]) => [pen, out.includes(pen) ? 0 : u * UNREST.quieter]))
/** Whether an animal has killed somebody (R451). */
export const isManeater = (p: Pick<FbPen, 'killed'>): boolean => (p.killed?.people ?? 0) > 0
/** Why the animal of a pen is restless. */
export const restless = (park: FbPark, pen: number): Restless => stirsOf(park).find((s) => s.pen === pen)?.why ?? 'wire'
