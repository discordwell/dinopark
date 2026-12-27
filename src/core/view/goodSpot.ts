/**
 * Where an animal in hand would do best now: its food brought, a clear view, most guests for the money. The plan marks it in
 * gold, and what it costs is said, so that nobody hunts for it (zoo-1: "about twenty places" for a dilophosaurus, days 5 to 7).
 */
import type { SpeciesId } from '../../contract/park.ts'
import { act, withLanesToCome, type Action } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import { viewsLost, worksBy } from '../frontback/laneOff.ts'
import { chalkGround } from '../frontback/coasterWay.ts'
import { sideOf, squareCells, type FbPark, type Turn } from '../frontback/park.ts'
import { penOptions } from '../frontback/players.ts'
import { STAR_ROUND } from '../frontback/rules.ts'
import { drawsOf } from '../running/sights.ts'
import { richOf } from './bestTurn.ts'

export interface GoodSpot {
  readonly corner: number
  readonly turn: Turn
  /** $M with the way to it; the purse may hold less. */
  readonly priceM: number
  /** Keepers bring its food there, or none are needed yet. */
  readonly fed: boolean
  /** Its guests see no works, nor will when the keepers' lanes come. */
  readonly clear: boolean
  /** It takes up nothing he has planted. */
  readonly whole: boolean
}

/** Places tried. */
const TRIES = 40

type SetDown = Extract<Action, { type: 'pen' }>
/** What setting one down there comes to: beside the above how many standing views it costs, and the guests a day it brings for each $M. Null where the rules refuse it. */
function comesTo(rich: FbPark, a: SetDown): (GoodSpot & { readonly lost: number; readonly rate: number }) | null {
  const out = act(rich, a)
  if (!out.ok) return null
  const mine = reading(out.park).pens.find((p) => p.pen.id === rich.nextId)!, soon = withLanesToCome(out.park)
  return {
    corner: a.corner, turn: a.turn, priceM: out.priceM, fed: rich.round < STAR_ROUND.kept || mine.kept, clear: !worksBy(soon).get(rich.nextId)!.length, whole: soon.decor === rich.decor,
    lost: viewsLost(withLanesToCome(rich), soon).length, rate: (drawsOf(out.park) - drawsOf(rich)) / Math.max(out.priceM, 1),
  }
}

const kept = new WeakMap<FbPark, Map<SpeciesId, GoodSpot | null>>()
/** The best place for a new one of this kind, whatever the purse holds; null where it fits nowhere. Of those where it is fed, one that costs him nothing of his own while there is one (day-5: "third time that the good place lies on my garden"). */
export function goodSpot(park: FbPark, species: SpeciesId): GoodSpot | null {
  const rich = richOf(park)
  let of = kept.get(rich)
  if (!of) kept.set(rich, (of = new Map()))
  const was = of.get(species)
  if (was !== undefined) return was
  const drawn = park.chalk ? chalkGround(park.chalk) : null
  let top: GoodSpot | null = null, best = -Infinity
  for (const a of penOptions(rich, [species], () => 'wire', TRIES, false, false) as SetDown[]) {
    // Not under a coaster he has drawn (day-2, 2026-12-24).
    if (drawn && squareCells(a.corner, sideOf(species))!.some((c) => drawn.has(c))) continue
    const to = comesTo(rich, a)
    if (!to) continue
    const { corner, turn, priceM, fed, clear, whole, lost, rate } = to
    const worth = (fed ? 1e6 : 0) + (whole ? 4e5 : 0) + (clear ? 1e5 : 0) - 1e5 * lost + 1000 * rate
    if (worth > best) { best = worth; top = { corner, turn, priceM, fed, clear, whole } }
  }
  of.set(species, top)
  return top
}

/** How he set an animal down (R407): on the gold, or elsewhere and no worse off for it, or elsewhere and worse off. Null where there was no gold for it. */
export type Judged = 'gold' | 'own' | 'worse'
/** Of the gold's guests for the money at least this share. */
const AS_GOOD = 0.9
/** `park`: as it was before. What his own garden lost by it is his affair. */
export function judged(park: FbPark, a: SetDown): Judged | null {
  const gold = goodSpot(park, a.species), rich = richOf(park)
  if (!gold) return null
  const its = new Set(squareCells(gold.corner, sideOf(a.species)) ?? []), mine = squareCells(a.corner, sideOf(a.species)) ?? []
  // Half on it is on it: he went there, and set it down a square off.
  if (mine.filter((c) => its.has(c)).length * 2 >= its.size) return 'gold'
  const his = comesTo(rich, a), best = comesTo(rich, { ...a, corner: gold.corner, turn: gold.turn })
  if (!his || !best) return null
  return his.fed >= best.fed && his.clear >= best.clear && his.lost <= best.lost && his.rate >= AS_GOOD * best.rate ? 'own' : 'worse'
}
