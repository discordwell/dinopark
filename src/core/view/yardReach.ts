/**
 * D337: what a keepers' yard in the hand is worth where it is held: the ground on which animals would be fed that are not now, to be lit, and whom of the hungry it is still too far from. A player
 * put a second one, 6.7M, into the wrong corner, for "Feeds nobody new here" was true of every place: "that it is DISTANCE it found out by paying" (day-7, 2026-12-27).
 */
import { FB_SPECIES } from '../data/frontBack.ts'
import { stepsWithFood } from '../frontback/facing.ts'
import { N, doorOf, isPath, type FbPark } from '../frontback/park.ts'
import { fedFrom, hasKeepers, stepsTo, type PenReading } from '../frontback/rules.ts'
import { waysOffered } from '../frontback/staffWay.ts'
import { stepsDug } from '../frontback/ways.ts'
import type { HandFrame } from './fbView.ts'
import { HAND_SAYS } from './runWords.ts'

/** Squares of lane the feed is carried: a grazer's, and a raptor's. */
const CARRIED = { grazer: Math.max(...Object.values(FB_SPECIES).map((s) => s.reach)), hunter: FB_SPECIES.velociraptor.reach } as const
/** Of those nobody feeds the one it is least too far from: squares of lane from this yard to its pen, -1 with none, and how many its feed is carried. */
export interface Misses { readonly name: string; readonly steps: number; readonly reach: number }
export interface YardReach {
  /** Squares up to which a pen's food would be carried with it, over the ground or below, and is not without it: for whatever lives there; and for a grazer alone. */
  readonly all: readonly number[]
  readonly grazers: readonly number[]
  /** Null: nobody is hungry. */
  readonly misses: Misses | null
}
const NOTHING: YardReach = { all: [], grazers: [], misses: null }

/** `before`: the park without the yard, and `after` with it standing, its lane laid; `pens`: that one's reading. */
export function yardReach(before: FbPark, after: FbPark, yard: number, pens: readonly Pick<PenReading, 'pen' | 'kept'>[]): YardReach {
  const house = after.buildings.find((b) => b.id === yard)
  if (!house) return NOTHING
  const steps = (on: FbPark): readonly Int16Array[] => waysOffered().map((way) => (way === 'back' ? stepsWithFood(on) : stepsDug(on))), had = steps(before), has = steps(after), all: number[] = [], grazers: number[] = []
  const within = (by: readonly Int16Array[], c: number, reach: number): boolean => by.some((s) => s[c]! >= 0 && s[c]! <= reach)
  for (let c = 0; c < N; c++) if (!isPath(after.kind[c]!)) {
    if (within(has, c, CARRIED.hunter) && !within(had, c, CARRIED.hunter)) all.push(c)
    else if (within(has, c, CARRIED.grazer) && !within(had, c, CARRIED.grazer)) grazers.push(c)
  }
  // From this one alone: the others were too far already.
  const from = fedFrom(after, [doorOf(house)]), short = (m: Misses): number => (m.steps < 0 ? Infinity : m.steps - m.reach)
  const hungry = pens.filter((p) => !p.kept).map(({ pen }): Misses => ({ name: pen.name, steps: stepsTo(from, pen), reach: FB_SPECIES[pen.species].reach }))
  return { all, grazers, misses: hungry.length ? hungry.reduce((a, b) => (short(b) < short(a) ? b : a)) : null }
}
/** In words, for one that feeds nobody new. */
export const yardSays = ({ misses: m }: Pick<YardReach, 'misses'>): string => (!m ? HAND_SAYS.allFed : m.steps < 0 ? HAND_SAYS.noLane(m.name) : HAND_SAYS.short(m.name, m.steps, m.reach))

const heldKept = new WeakMap<object, YardReach | null>()
/** The same for the zoo's hand, where a yard is in it and can stand there. */
export function reachOfHeld(park: FbPark, { held, preview: pr }: HandFrame): YardReach | null {
  if (!pr.ok || held.kind === 'stake') return null
  const id = held.kind === 'moving' ? held.id : park.nextId
  let out = heldKept.get(pr)
  if (out === undefined) heldKept.set(pr, (out = pr.after.buildings.find((b) => b.id === id)?.kind === 'yard' && hasKeepers(park) ? yardReach(park, pr.after, id, pr.reading.pens) : null))
  return out
}
