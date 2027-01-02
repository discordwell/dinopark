/**
 * What sets off a small break (R450; notes/design/round-15/small-break.md): each animal's unrest. It climbs by its temper and by what it lacks,
 * and sinks where it lacks nothing; its fence says how high it can climb, and at the top it goes. A strong fence holds whoever lacks nothing.
 * No throw decides whether one gets out, only the moment within the last half month; and nobody goes who has not stood in the Threat window
 * for half a month (`comingOf`). The zoo keeps its animals' in `Run.unrest`, the island its areas' in `Isle.unrest`; both step by the
 * rules here. All numbers are data/breaks.ts's, in months.
 */
import { MONTH_TICKS, UNREST, type Cause } from '../data/breaks.ts'
import { WILD } from '../data/control.ts'
import { BUILDING_SIDE, DAY } from '../data/frontBack.ts'
import { statsOf } from '../data/genes.ts'
import { createRng } from '../rng.ts'
import type { Case, CaseKind } from '../control/state.ts'
import { isStirred, trainStirs } from '../frontback/coasterRead.ts'
import { reading } from '../frontback/hand.ts'
import { buildingsOf, keepersAt, penById, sideOf, squareGap, type FbPark, type FbPen } from '../frontback/park.ts'
import { lastSold } from '../frontback/sold.ts'

/** Why an animal's unrest climbs: hunger, a ride's trains or its cabins, that it has killed, or its temper alone, behind wire or behind more; or only that a first escape is owed, and it is the one. */
export type Restless = Exclude<Cause, 'storm'> | 'strong'
/** An animal as it is kept now. */
export interface Stirs {
  readonly pen: number
  /** How much its unrest climbs in a month, or sinks. */
  readonly rise: number
  /** How high its fence lets it climb. */
  readonly top: number
  readonly why: Restless
  /** Its temper alone, whatever it lacks and whatever is round it. */
  readonly temper: number
  /** Wire alone holds it for good as long as it is fed: a strong fence would do nothing for it, in a storm either. Not so of the one that is owed the first escape, whom the ground knows. */
  readonly wireDoes: boolean
}

const kept = new WeakMap<FbPark, readonly Stirs[]>()
/** Every animal of a park that is in its pen, as it is kept. */
export function stirsOf(park: FbPark): readonly Stirs[] {
  let out = kept.get(park)
  if (!out) kept.set(park, (out = reading(park).pens.filter((p) => !p.broken && keepersAt(p.pen) >= 0).map((p) => stirsAt(park, p.pen, p.lack === 'bowl'))))
  return out
}
/**
 * What he pays for ends the danger (the coordinating session, 2026-12-29: a stranger's stegosaurus stood "any time now. Electric fence already." with nothing left to do about it):
 * behind more than wire only one that is hungry or has a ride about it climbs, and against both of these he can do something.
 */
function stirsAt(park: FbPark, pen: FbPen, hungry: boolean, stirred = isStirred(park, pen.id)): Stirs {
  const watched = buildingsOf(park, 'control').some((b) => squareGap(b.corner, BUILDING_SIDE, pen.corner, sideOf(pen)) <= DAY.controlWatchCells)
  const ate = isManeater(pen), lacks = hungry || stirred
  const { nature } = WILD[pen.species], calms = nature === 'hunter' || nature === 'tyrant' ? 0 : UNREST.calms
  const temper = UNREST.temper[pen.species] * (pen.genes ? statsOf(pen.species, pen.genes, true).out : 1) * (ate ? UNREST.maneater : 1) * (watched ? UNREST.watched : 1)
  return {
    pen: pen.id, temper, wireDoes: !stirred && temper <= calms, top: UNREST.height[pen.fence], rise: lacks ? temper * (hungry ? UNREST.hungry : 1) * (stirred ? UNREST.stirred : 1) : pen.fence === 'wire' ? temper - calms : -UNREST.calms,
    why: hungry ? 'hungry' : stirred ? (trainStirs(park, pen.id) ? 'stirred' : 'cabins') : ate ? 'maneater' : pen.fence === 'wire' ? 'wire' : 'strong',
  }
}

/** Months from calm until its fence holds it no longer; Infinity where it does for good. */
const holdsFor = ({ rise, top }: Pick<Stirs, 'rise' | 'top'>): number => (rise > 0 ? top / rise : Infinity)
/**
 * What the trains near a pen cost in months: how long its fence holds the animal there from calm, and how long it would without them; null where none stir it. Asked of a pen in the hand: one set down inside a
 * coaster's loop was out in 2.5 months, and not a word had been said (a player of 2027-01-01).
 */
export function disturbedAt(park: FbPark, pen: FbPen, hungry: boolean): { readonly months: number; readonly calm: number } | null {
  return !isStirred(park, pen.id) ? null : { months: holdsFor(stirsAt(park, pen, hungry)), calm: holdsFor(stirsAt(park, pen, hungry, false)) }
}

/** Unrest by pen; none of whoever is not in it. */
export type Unrest = ReadonlyMap<number, number>
/** Ticks from one reckoning to the next. */
export const STEP_TICKS = Math.round(MONTH_TICKS / UNREST.steps)
/** The tick unrest was last reckoned at: how long somebody has been named is counted to there as well, or between two of them the one ran ahead of the other. */
export const lastStep = (tick: number): number => tick - (tick % STEP_TICKS)

/** One ground's animals, and what holds for all of them. */
export interface Herd {
  readonly park: FbPark
  readonly unrest: Unrest
  /** For how many months each has stood in the Threat window; one that is not here comes into it now. */
  readonly named: ReadonlyMap<number, number>
  /** The one that goes since a first break is owed; and whether nobody but that one can. */
  readonly owed: number | null
  readonly only: boolean
  /** Pens that stand shut for the moment, that nothing gets out of, or from whose gate no way leads to people (control/cases.ts leadsOut). */
  shut(pen: number): boolean
}
/** Those that can go, as they are kept: the one that is owed climbs from nothing to its top in half a month. */
const climbs = (h: Pick<Herd, 'park' | 'owed' | 'shut'>): readonly Stirs[] => stirsOf(h.park).filter((s) => !h.shut(s.pen)).map((s) => (s.pen === h.owed ? { ...s, rise: Math.max(s.rise, s.top / UNREST.owed), why: s.wireDoes && s.why === 'wire' ? 'first' as const : s.why } : s))

/**
 * The unrest of a ground's animals a step on, or `months`. Of one whose pen stands open it is as it was. One that has nothing to climb for any more is
 * no higher than a wire fence, however far it had got: the one that was owed stood past the top of the electric fence as well.
 */
export function steppedOn(h: Pick<Herd, 'park' | 'unrest' | 'owed' | 'shut'>, months = 1 / UNREST.steps): Map<number, number> {
  const now = new Map(climbs(h).map((s) => [s.pen, s])), sold = lastSold(h.park)?.pen
  // One that was sold today and can be had back is no calmer for it.
  return new Map([...h.park.pens, ...(sold ? [sold] : [])].map((p) => { const was = h.unrest.get(p.id) ?? 0, s = now.get(p.id); return [p.id, s ? Math.max(0, Math.min(s.rise > 0 ? s.top + s.rise * UNREST.within : UNREST.height.wire, was + s.rise * months)) : was] }))
}

/** One that will go, as it is kept now. */
export interface Goes {
  readonly pen: number
  /** Months until it can: until it is at its top, less than nothing once it is past it, and never before it has been named for long enough. */
  readonly months: number
  /** How near it is, 0 to 1. */
  readonly near: number
  readonly why: Restless
  /** In a storm, whatever its fence (storm.ts). */
  readonly storm?: true
}
type Goer = Goes & Stirs & { /** Months until it has been named for long enough. */ readonly waits: number }
/** Everybody whose unrest climbs, the soonest first. */
function goers(h: Herd): readonly Goer[] {
  return climbs(h).filter((s) => s.rise > 0).map((s): Goer => {
    const at = h.unrest.get(s.pen) ?? 0, waits = UNREST.named - (h.named.get(s.pen) ?? 0)
    return { ...s, months: Math.max((s.top - at) / s.rise, waits), near: at / s.top, waits }
  }).sort((a, b) => alike(a.months) - alike(b.months) || b.near - a.near || b.rise - a.rise || a.pen - b.pen)
}
/** Months to the millionth: all that have waited out the rest after a break stand at the very same number, and the last digit of a sum had said who is next, one name in one step and another in the next (2 of 30 breaks, 2026-12-31). */
const alike = (months: number): number => (Number.isFinite(months) ? Math.round(months * 1e6) : months)
/** What is done for one that lacks something: an electric fence round it, its food, or other ground, where it is fed and no ride is about it. */
export type Done = 'fence' | 'feed' | 'move'
/**
 * In how many months it goes all the same once that is done; Infinity where it is held for good then. Behind wire neither food nor ground holds one of a kind that wire does not hold: "Move $3.9M" stood first for Ranger by a coaster, and from calm
 * ground he was out in the same month (2027-01-02).
 */
export function heldWith({ park, unrest, named, owed }: Pick<Herd, 'park' | 'unrest' | 'named' | 'owed'>, pen: number, done: Done): number {
  const was = stirsOf(park).find((x) => x.pen === pen), p = penById(park, pen)
  if (!was || !p) return Infinity
  const s = done === 'fence' ? { ...was, top: UNREST.height.electric } : stirsAt(park, p, false, done === 'move' ? false : undefined), rise = pen === owed && done !== 'fence' ? Math.max(s.rise, s.top / UNREST.owed) : s.rise
  return rise > 0 ? Math.max((s.top - (unrest.get(pen) ?? 0)) / rise, UNREST.named - (named.get(pen) ?? 0)) : Infinity
}
/** Everybody that will go as they are kept now, however far off, the soonest first. Each as if it were alone; after a break the others wait. */
export const goingOf = (h: Herd): readonly Goes[] => goers(h).map(({ pen, months, near, why }) => ({ pen, months, near: Math.min(1, near), why }))
/** Whom the Threat window names: those of them that may go within `UNREST.tells` months. */
export const comingOf = (h: Herd): readonly Goes[] => goingOf(h).filter(named)
export const named = (g: Pick<Goes, 'months'>): boolean => g.months <= UNREST.tells
/** A ground's pens by their fences, the weakest first: how many months each holds as they are kept now, those that hold for good after them, and wire before what is stronger. */
/** Whether wire holds one that is as it is now: fed, and nothing stirring it. */
export const wireDoes = (park: Parameters<typeof stirsOf>[0], pen: number): boolean => stirsOf(park).find((s) => s.pen === pen)?.wireDoes === true
export interface Holds { readonly pen: number; readonly months: number; readonly strong: boolean; readonly wireDoes: boolean }
export const holdsOf = ({ park, unrest }: Pick<Herd, 'park' | 'unrest'>): readonly Holds[] => stirsOf(park).map((s) => ({ pen: s.pen, months: s.rise > 0 ? Math.max(0, s.top - (unrest.get(s.pen) ?? 0)) / s.rise : Infinity, strong: penById(park, s.pen)!.fence !== 'wire', wireDoes: s.wireDoes }))
export const weaker = (a: Holds, b: Holds): number => (a.months === b.months ? 0 : a.months - b.months) || Number(a.strong) - Number(b.strong) || Number(a.wireDoes) - Number(b.wireDoes)
/**
 * As it is said of one: a first escape is owed, and it is owed by whoever goes first. "The first escape always comes" had stood at Daisy with Penny before her in the same window: Penny went in the storm, and that was it, and
 * the guards it had him build beside Daisy had cost $8.0M (2027-01-02). While another goes sooner, or a storm comes, it is the wire she stands behind: a fence round her ends it.
 */
export const saidOf = <G extends Goes>(g: G, next: Pick<Next, 'pens' | 'storm'> | null): G => (g.why === 'first' && next !== null && (next.storm === true || !next.pens.includes(g.pen)) ? { ...g, why: 'wire' } : g)
/** Since when each of them has been named, a step on. */
export const namedOn = (h: Herd, since: ReadonlyMap<number, number>, tick: number): Map<number, number> => new Map(comingOf(h).map(({ pen }) => [pen, since.get(pen) ?? tick]))

/** Who is next, as they are kept now. */
export interface Next {
  /** Its pen, and that of another that goes with it. */
  readonly pens: readonly number[]
  /** `Goes.months` of the first of them. */
  readonly months: number
  readonly near: number
  /** Why, as far as it is so of every one of them; and of each. */
  readonly why: Restless | null
  readonly whys: readonly Restless[]
  readonly storm?: true
}
/** Who is next: the very one that will go (R283), as long as they are kept as they are. Null where nobody's unrest climbs. */
export function nextOf(h: Herd): Next | null {
  const all = goers(h), first = h.only ? all.find((s) => s.pen === h.owed) : all[0]
  if (!first) return null
  const then = Math.max(0, first.months)
  // Another that is at its top as the first goes is out with it, if the window has named it as long; the first of all comes alone.
  const other = first.pen === h.owed ? undefined : all.find((s) => s !== first && s.months <= UNREST.tells && s.waits <= then && s.near + (s.rise * then) / s.top >= UNREST.with)
  return { pens: other ? [first.pen, other.pen] : [first.pen], months: first.months, near: Math.min(1, first.near), why: !other || other.why === first.why ? first.why : null, whys: other ? [first.why, other.why] : [first.why] }
}
/**
 * The ground as it will be in so many months, if they are kept as they are: unrest climbs in straight lines, so the one that goes, and who goes with it, can be asked of the very moment. Asked of the
 * ground as it stood, the second of two was at the top only in the step in which the first went, and "next" was one name till then (13 of 103 breaks on 20 islands, 2026-12-29).
 * `months`: from the last reckoning, for the unrest is as it was at that, and so is for how long each has been named (`lastStep`). What had gone by since was taken off that once more: for 35 ticks of 36 the
 * window said that the one named last would stay, and then he went in the other's place (2027-01-01).
 */
export function foretold(h: Herd, months: number): Herd {
  if (months <= 0) return h
  const named = new Map(climbs(h).flatMap((s) => {
    const had = h.named.get(s.pen), comes = s.rise > 0 ? Math.max(0, (s.top - (h.unrest.get(s.pen) ?? 0)) / s.rise - UNREST.tells) : Infinity
    return had !== undefined ? [[s.pen, had + months] as const] : comes < months ? [[s.pen, months - comes] as const] : []
  }))
  return { ...h, unrest: steppedOn(h, months), named }
}
/** Months from the last reckoning to the one at which the next goes (`ticksTo`): its unrest is as it was at the last one, the rest runs on with the clock. */
export function reckoned(next: Pick<Next, 'months'>, late: number, since: number | null, tick: number): number {
  const climbs = Math.ceil((next.months + late) * UNREST.steps - 1e-6), rests = since === null ? 0 : Math.ceil((tick - since + (UNREST.rests + late) * MONTH_TICKS) / STEP_TICKS - 1e-6) - Math.floor(tick / STEP_TICKS)
  return Math.max(climbs, rests, tick % STEP_TICKS === 0 ? 0 : 1) / UNREST.steps
}
/** The moment of the `nth` break: so many months after its animal was at the top, and after the rest was over, 0 to `UNREST.within`. */
export const moment = (seed: number, nth: number): number => createRng(seed).fork(`goes:${nth}`).next() * UNREST.within

/** Ticks until these go, as they are kept: once they are past the top by their moment, and the rest since the last one, `since` ticks ago (null: there was none), is over by as much. */
export const ticksTo = (next: Pick<Next, 'months'>, late: number, since: number | null): number => Math.max(0, MONTH_TICKS * Math.max(next.months + late, since === null ? 0 : UNREST.rests + late - since / MONTH_TICKS))

/** Why each of those that go next does: in a storm it is that, whatever else there is; behind a strong fence nothing but a storm lets one out that lacks nothing. */
export const causesOf = (next: Pick<Next, 'pens' | 'whys' | 'storm'>): readonly Cause[] => next.pens.map((_, i) => { const why = next.whys[i]; return next.storm || why === undefined || why === 'strong' ? 'storm' : why })
/** The number the next escape is played by, of so many there have been: known beforehand, so that how soon guards are there is as well (control/soon.ts). */
export const caseSeed = (seed: number, outs: number): number => createRng(seed).fork(`case:${outs}`).int(2147483648)
/** The break that these pens give (control/cases.ts); `rain`: it is a storm's (storm.ts), and there is no other rain by day; `whys`: why each of them goes. */
export function breakOf(park: FbPark, pens: readonly number[], seed: number, rain = false, whys?: readonly Cause[]): Case {
  const natures = pens.map((id) => WILD[penById(park, id)!.species].nature), hunters = natures.filter((n) => n === 'hunter').length
  const kind: CaseKind = natures.includes('tyrant') ? 'large' : pens.length > 1 ? (hunters > 1 ? 'pair' : 'two') : hunters ? (rain ? 'rain' : 'hunter') : natures[0] === 'runner' ? 'runner' : 'first'
  return { kind, pens, rain, seed, ...(whys ? { whys } : {}) }
}
/**
 * The one that goes where a first is owed, and how well it does for one: a quiet animal, else a runner, else whoever there is; of those the most restless. Nobody behind a strong fence, but in a storm (`any`).
 * It is chosen once and kept (`Run.first`, `Isle.first`): with a strong fence round it nobody goes for it any more, or each fence he bought would send the next one to its own; in the zoo a storm comes instead (storm.ts).
 */
export function owedOf(h: Pick<Herd, 'park' | 'unrest' | 'shut'>, any = false): { readonly pen: number; readonly rank: number } | null {
  const of = stirsOf(h.park).filter((s) => !h.shut(s.pen) && (any || penById(h.park, s.pen)!.fence === 'wire')).map((s) => {
    const { species } = penById(h.park, s.pen)!
    return { pen: s.pen, rank: { grazer: species === 'diplodocus' ? 1 : 0, runner: 2, hunter: 4, tyrant: 6 }[WILD[species].nature], at: h.unrest.get(s.pen) ?? 0, rise: s.rise }
  })
  return of.sort((a, b) => a.rank - b.rank || b.at - a.at || b.rise - a.rise || a.pen - b.pen)[0] ?? null
}
/** Whether the one that was chosen is still owed. */
export const isOwed = (h: Pick<Herd, 'park' | 'shut'>, pen: number): boolean => penById(h.park, pen)?.fence === 'wire' && !h.shut(pen)

/** After a break: whoever was out begins anew, and the others have been frightened quiet. */
export const quieted = (unrest: Unrest, out: readonly number[]): Map<number, number> => new Map([...unrest].map(([pen, u]) => [pen, out.includes(pen) ? 0 : u * UNREST.quieter]))
/** Whether an animal has killed somebody (R451). */
export const isManeater = (p: Pick<FbPen, 'killed'>): boolean => (p.killed?.people ?? 0) > 0
/** Why the animal of a pen is restless. */
export const restless = (park: FbPark, pen: number): Restless => stirsOf(park).find((s) => s.pen === pen)?.why ?? 'wire'
