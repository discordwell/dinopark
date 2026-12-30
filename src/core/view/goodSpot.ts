/**
 * Where an animal in hand would do best now: its food brought, a clear view, most guests for the money. The plan marks it in
 * gold, and what it costs is said, so that nobody hunts for it (zoo-1: "about twenty places" for a dilophosaurus, days 5 to 7).
 */
import type { SpeciesId } from '../../contract/park.ts'
import { withLanesToCome, type Action } from '../frontback/actions.ts'
import { FAR_WALK } from '../areas/faults.ts'
import { preview } from '../frontback/hand.ts'
import { viewsLost, worksBy } from '../frontback/laneOff.ts'
import { chalkGround } from '../frontback/coasterWay.ts'
import { sideOf, squareCells, type FbPark, type Turn } from '../frontback/park.ts'
import { penOptions } from '../frontback/players.ts'
import { STAR_ROUND, hasKeepers } from '../frontback/rules.ts'
import { drawsOf, walkTo } from '../running/sights.ts'
import { richOf } from './bestTurn.ts'
import { viewsSpoiled } from './fbView.ts'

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

/** Places tried; and where the best of them has something to complain of, all the others, till one has nothing. */
const TRIES = 40

type SetDown = Extract<Action, { type: 'pen' }>
/**
 * What setting one down there comes to: beside the above how many standing views it costs, the guests a day it brings for each $M, and how much the hint would say of it in red (runView.ts `handSays`)
 * that other ground might spare him (H 1, 2026-12-29). Null where the rules refuse it.
 */
function comesTo(rich: FbPark, a: SetDown): (GoodSpot & { readonly lost: number; readonly rate: number; readonly reds: number }) | null {
  const pr = preview(rich, a)
  if (!pr.ok) return null
  const id = rich.nextId, mine = pr.reading.pens.find((p) => p.pen.id === id)!, soon = withLanesToCome(pr.after), brings = drawsOf(pr.after) - drawsOf(rich)
  const clear = !worksBy(soon).get(id)!.length, whole = soon.decor === rich.decor, lost = viewsLost(withLanesToCome(rich), soon).length, spoils = lost > 0 || (rich.round >= STAR_ROUND.unspoilt && viewsSpoiled(rich, pr).length > 0)
  return {
    corner: a.corner, turn: a.turn, priceM: pr.priceM, fed: !hasKeepers(rich) || mine.kept, clear, whole, lost, rate: brings / Math.max(pr.priceM, 1),
    reds: Number(!clear) + Number(!whole) + Number(spoils) + Number(walkTo(pr.after, id) < FAR_WALK) + Number(Math.round(brings) < 0),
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
  let top: GoodSpot | null = null, best = -Infinity, red = Infinity
  for (const [i, a] of (penOptions(rich, [species], () => 'wire', Infinity, false, false) as SetDown[]).entries()) {
    if (i >= TRIES && red === 0) break
    // Not under a coaster he has drawn (day-2, 2026-12-24).
    if (drawn && squareCells(a.corner, sideOf(species))!.some((c) => drawn.has(c))) continue
    const to = comesTo(rich, a)
    if (!to) continue
    const { corner, turn, priceM, fed, clear, whole, lost, rate, reds } = to
    const worth = (fed ? 1e8 : 0) - 1e7 * reds + (whole ? 4e5 : 0) + (clear ? 1e5 : 0) - 1e5 * lost + 1000 * rate
    if (worth > best) { best = worth; red = fed ? reds : Infinity; top = { corner, turn, priceM, fed, clear, whole } }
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
