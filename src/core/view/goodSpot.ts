/**
 * Where an animal in hand would do best now: its food brought, a clear view, most guests for the money. The plan marks it in
 * gold, and what it costs is said, so that nobody hunts for it (zoo-1: "about twenty places" for a dilophosaurus, days 5 to 7).
 */
import type { SpeciesId } from '../../contract/park.ts'
import { LINE as GONDOLA } from '../data/gondola.ts'
import { lifted, withLanesToCome, type Action } from '../frontback/actions.ts'
import { stationBy } from '../frontback/lineAct.ts'
import { isStirred } from '../frontback/coasterRead.ts'
import { preview, reading } from '../frontback/hand.ts'
import { viewsLost, worksBy } from '../frontback/laneOff.ts'
import { chalkGround } from '../frontback/coasterWay.ts'
import { foodSteps } from '../frontback/facing.ts'
import { waysOffered } from '../frontback/staffWay.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { TURNS, cellOf, endsOf, openTo, penById, sideOf, squareCells, xOf, yOf, type FbPark, type Turn } from '../frontback/park.ts'
import { hasKeepers, keeperSteps, mindsWorks } from '../frontback/rules.ts'
import { FAR_WALK, drawsOf, walkTo } from '../running/sights.ts'
import { richOf } from './bestTurn.ts'
import { fitCorners, heldAction, heldThere, viewsSpoiled, type Held } from './fbView.ts'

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
  /** The click there, served as the hand has it: all the way round, over a tunnel or a staff path. */
  readonly act: SetDown
}

type SetDown = Extract<Action, { type: 'pen' }>
/**
 * What setting one down there comes to: beside the above how many standing views it costs, the guests a day it brings for each $M, and how much the hint would say of it in red (runView.ts `handSays`)
 * that other ground might spare him (H 1, 2026-12-29). Null where the rules refuse it.
 */
function comesTo(rich: FbPark, a: SetDown): (Omit<GoodSpot, 'act'> & { readonly lost: number; readonly rate: number; readonly stirred: boolean; readonly reds: number }) | null {
  const pr = preview(rich, a)
  if (!pr.ok) return null
  const id = rich.nextId, mine = pr.reading.pens.find((p) => p.pen.id === id)!, soon = withLanesToCome(pr.after), brings = drawsOf(pr.after) - drawsOf(rich)
  const clear = !worksBy(soon).get(id)!.length, whole = soon.decor === rich.decor, lost = viewsLost(withLanesToCome(rich), soon).length, spoils = lost > 0 || (mindsWorks(rich) && viewsSpoiled(rich, pr).length > 0)
  const stirred = isStirred(pr.after, id)
  return {
    stirred, corner: a.corner, turn: a.turn, priceM: pr.priceM, fed: !hasKeepers(rich) || mine.kept, clear, whole, lost, rate: brings / Math.max(pr.priceM, 1),
    reds: Number(!clear) + Number(stirred) + Number(!whole) + Number(spoils) + Number(walkTo(pr.after, id) < FAR_WALK) + Number(Math.round(brings) < 0),
  }
}

/** What one brings at each place where it is fed, guests a day for all its price, as the hand would serve it there (serves.ts); the likeliest best first. */
interface Tried { readonly act: SetDown; readonly guests: number; readonly priceM: number; readonly fed: boolean }
/** Every place a new one can stand where keepers could feed it, over a staff path or from below; where there is none, every place. */
function placesFor(rich: FbPark, species: SpeciesId, drawn: ReadonlySet<number> | null): Tried[] {
  const held: Held = { kind: 'part', part: { type: 'pen', species, fence: 'wire' }, hand: true }, side = sideOf(species), { reach } = FB_SPECIES[species], was = drawsOf(rich)
  // Not under a coaster he has drawn (day-2, 2026-12-24).
  const all = TURNS.flatMap((turn) => fitCorners(rich, held, turn).filter((corner) => !drawn || !squareCells(corner, side)!.some((c) => drawn.has(c))).map((corner) => ({ corner, turn })))
  // The cheapest staff path to a spot as it lies may run over squares the pen itself will cover; the one that is laid then comes another way, and can be shorter: +90 guests for $7.5M stood there, and +66 for $7.6M was gold (2027-01-02).
  const steps = hasKeepers(rich) ? keeperSteps(rich) : null, doors = steps ? [...steps.keys()].filter((c) => steps[c] === 0) : []
  const could = (corner: number, turn: Turn): boolean => { const { back } = endsOf(corner, side, turn); return back >= 0 && doors.some((c) => Math.abs(xOf(c) - xOf(back)) + Math.abs(yOf(c) - yOf(back)) <= reach) }
  const near = steps ? all.filter(({ corner, turn }) => could(corner, turn) || waysOffered().some((way) => { const n = foodSteps(rich, corner, side, turn, way); return n >= 0 && n <= reach })) : all
  return (near.length ? near : all).flatMap(({ corner, turn }): Tried[] => {
    const there = heldThere(rich, held, corner, turn), pr = there.preview
    return pr.ok ? [{ act: heldAction(there.held, corner, turn) as SetDown, guests: drawsOf(pr.after) - was, priceM: pr.priceM, fed: !hasKeepers(rich) || pr.reading.pens.find((p) => p.pen.id === rich.nextId)!.kept }] : []
  }).sort((a, b) => Number(b.fed) - Number(a.fed) || rateOf(b) - rateOf(a) || a.act.corner - b.act.corner)
}
const rateOf = ({ guests, priceM }: Pick<Tried, 'guests' | 'priceM'>): number => guests / Math.max(priceM, 1)
/** It brings no fewer and costs no more, and one of the two is better. */
const beats = (a: Tried, b: Tried): boolean => { const g = Math.round(a.guests) - Math.round(b.guests), m = b.priceM - a.priceM; return g >= 0 && m > -0.05 && (g > 0 || m > 0.05) }

interface Found { readonly spot: GoodSpot | null; /** At each corner, the most it brings there where it is fed as well as on the spot. */ readonly brings: ReadonlyMap<number, number> }
const kept = new WeakMap<FbPark, Map<SpeciesId, Found>>()
function foundFor(park: FbPark, species: SpeciesId): Found {
  const rich = richOf(park)
  let of = kept.get(rich)
  if (!of) kept.set(rich, (of = new Map()))
  const was = of.get(species)
  if (was) return was
  const all = placesFor(rich, species, park.chalk ? chalkGround(park.chalk) : null)
  // The first there is nothing to say against; where each has something, one that leaves his own garden, and then the one with the least.
  const against = (to: { readonly whole: boolean; readonly stirred: boolean; readonly reds: number }): number => (to.whole ? 0 : 100) + (to.stirred ? 10 : 0) + to.reds
  let top: { readonly t: Tried; readonly to: NonNullable<ReturnType<typeof comesTo>> } | null = null
  const dearer: { readonly t: Tried; readonly to: NonNullable<ReturnType<typeof comesTo>> }[] = []
  for (const t of all) {
    if (top && top.t.fed && !t.fed) break
    const to = comesTo(rich, t.act)
    if (!to) continue
    if (!top || against(to) < against(top.to)) { if (top) dearer.push(top); top = { t, to } } else dearer.push({ t, to })
    if (to.reds === 0) break
  }
  // But never one that another beats outright, unless that is his own garden: +190 guests for $12.2M was marked, and +241 for as much was free (a newcomer, 2027-01-01).
  // Nor one where a ride drives it to its fence, for any number of guests.
  const over = (than: NonNullable<typeof top>) => dearer.find((o) => o.t.fed === than.t.fed && (o.to.whole || !than.to.whole) && (!o.to.stirred || than.to.stirred) && beats(o.t, than.t))
  let best = top
  for (let o = best && over(best); o; o = over(o)) best = o
  const brings = new Map<number, number>()
  for (const t of all) if (!best?.t.fed || t.fed) brings.set(t.act.corner, Math.max(brings.get(t.act.corner) ?? -Infinity, Math.round(t.guests)))
  const found: Found = { spot: best && { corner: best.to.corner, turn: best.to.turn, priceM: best.to.priceM, fed: best.to.fed, clear: best.to.clear, whole: best.to.whole, act: best.t.act }, brings }
  of.set(species, found)
  return found
}
/** The best place for a new one of this kind, whatever the purse holds; null where it fits nowhere. Of those where it is fed, one that costs him nothing of his own while there is one (day-5: "third time that the good place lies on my garden"). */
export const goodSpot = (park: FbPark, species: SpeciesId): GoodSpot | null => foundFor(park, species).spot

const bestMs = new WeakMap<FbPark, Map<string, number | null>>()
/** What the click on the best place costs, served as he has chosen or as his purse has it: the hand says the same there. */
export function bestPlaceM(park: FbPark, held: Held): number | null {
  const spot = held.kind === 'part' && held.part.type === 'pen' ? goodSpot(park, held.part.species) : null
  if (!spot) return null
  let of = bestMs.get(park)
  if (!of) bestMs.set(park, (of = new Map()))
  const key = JSON.stringify(held)
  let m = of.get(key)
  if (m === undefined) { const { preview: p } = heldThere(park, held, spot.corner, spot.turn); of.set(key, (m = p.ok ? p.priceM : p.refusal.code === 'cash' ? p.refusal.priceM : spot.priceM)) }
  return m
}

/** Other ground for a pen that stands; `priceM`: what the move there costs, with the ways to it. */
export interface MoveSpot { readonly corner: number; readonly turn: Turn; readonly priceM: number }
const moves = new WeakMap<FbPark, Map<number, MoveSpot | null>>()
/**
 * Where a standing pen that is taken up would do best, by what it is told to move for: fed, and with no staff areas before its guests (2026-12-31: it hung in the hand, and nothing said where to); one that is not fed, where it is; and one
 * that a ride disturbs, where none does. Null where no other ground gives it that, and then no button says "Move": of one by a coaster it had said so from $1.0M with no place to be seen, he tried four, and the one that
 * would have ended it, a row away for $4.1M, was not shown (2027-01-02).
 */
export function moveSpot(park: FbPark, id: number): MoveSpot | null {
  let of = moves.get(park)
  if (!of) moves.set(park, (of = new Map()))
  let out = of.get(id)
  if (out === undefined) of.set(id, (out = penById(park, id) ? isStirred(park, id) ? calmSpot(park, id) : bestSpot(park, id) : null))
  return out
}
const movedTo = (park: FbPark, id: number, corner: number, turn: Turn) => heldThere(richOf(park), { kind: 'moving', id, hand: true }, corner, turn).preview
function bestSpot(park: FbPark, id: number): MoveSpot | null {
  const pen = penById(park, id)!, spot = goodSpot(lifted(park, id), pen.species), { broken, kept: fed } = reading(park).pens.find((p) => p.pen.id === id)!
  if (!spot?.fed || spot.corner === pen.corner || (!spot.clear && (fed || broken))) return null
  const there = movedTo(park, id, spot.corner, spot.turn)
  return there.ok ? { corner: spot.corner, turn: spot.turn, priceM: there.priceM } : null
}
/** Of the ground where no ride disturbs it and its food comes the one with the clearest view, and of those the cheapest. */
function calmSpot(park: FbPark, id: number): MoveSpot | null {
  const rich = richOf(park), { species, corner: own } = penById(park, id)!, { reach } = FB_SPECIES[species], side = sideOf(species)
  let best: (MoveSpot & { readonly faults: number }) | null = null
  for (const turn of TURNS) for (const corner of fitCorners(rich, { kind: 'moving', id, hand: true }, turn)) {
    if (corner === own || (hasKeepers(rich) && !waysOffered().some((way) => { const n = foodSteps(rich, corner, side, turn, way); return n >= 0 && n <= reach }))) continue
    const there = movedTo(park, id, corner, turn), mine = there.ok ? there.reading.pens.find((p) => p.pen.id === id) : undefined
    if (!there.ok || !mine || (hasKeepers(rich) && !mine.kept) || isStirred(there.after, id)) continue
    const faults = Number(mine.spoiledBy.length > 0) + Number(walkTo(there.after, id) < FAR_WALK)
    if (!best || faults < best.faults || (faults === best.faults && there.priceM < best.priceM - 1e-9)) best = { corner, turn, priceM: there.priceM, faults }
  }
  return best && { corner: best.corner, turn: best.turn, priceM: best.priceM }
}

const spares = new WeakMap<FbPark, Map<number, 'gondola' | 'move' | null>>()
/** From so much larger a share of its guests the walk to a pen counts as shorter. */
const NEARER = 0.05
/**
 * Whether the walk to a pen's front is too far for anybody: only then a gondola's station by it spares them something. Whoever is sent on round the pen turns back as well, and for him nothing stands nearer: "Too far to walk: Otto" led to a
 * gondola for $12.5M, and as many turned back (2027-01-02).
 */
export const tooFarFor = (share: number): boolean => share <= 1 - NEARER
/**
 * What spares a pen's guests a walk that is too far for many: a gondola's station by it where one fits, else other ground for it that more of them can walk to; null: neither, and it is said and is no button. The best ground for a pen is where
 * it is fed and sees no staff areas, and may be as far off: one in zoo 3 was to be moved for the walk, and as many turned back (2027-01-01).
 */
export function farEnds(park: FbPark, id: number): 'gondola' | 'move' | null {
  const of = spares.get(park) ?? new Map<number, 'gondola' | 'move' | null>()
  spares.set(park, of)
  if (!of.has(id)) of.set(id, openTo(park) >= GONDOLA.round && tooFarFor(walkTo(park, id)) && stationBy(park, id) ? 'gondola' : movedNearer(park, id) ? 'move' : null)
  return of.get(id)!
}
function movedNearer(park: FbPark, id: number): boolean {
  const at = moveSpot(park, id), there = at && movedTo(park, id, at.corner, at.turn)
  return there?.ok === true && walkTo(there.after, id) > walkTo(park, id) + NEARER
}

/**
 * Whether that place brings more than the ground beside it: only then is it gold. On the first day every place in the field brought the same +49, nine squares of it were gold, and the hint said there what it said
 * beside them (2026-12-30). Asked are the places that touch it, each the best way round.
 */
export function bringsMore(park: FbPark, species: SpeciesId, spot: GoodSpot): boolean {
  const { brings } = foundFor(park, species), side = sideOf(species), x = xOf(spot.corner), y = yOf(spot.corner), its = brings.get(spot.corner) ?? -Infinity, round: number[] = []
  for (let k = -side; k <= side; k++) round.push(cellOf(x + k, y - side), cellOf(x + k, y + side), cellOf(x - side, y + k), cellOf(x + side, y + k))
  return round.every((c) => (brings.get(c) ?? -Infinity) < its)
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
  const his = comesTo(rich, a), best = comesTo(rich, { ...gold.act, fence: a.fence })
  if (!his || !best) return null
  return his.fed >= best.fed && his.clear >= best.clear && his.lost <= best.lost && his.rate >= AS_GOOD * best.rate ? 'own' : 'worse'
}
