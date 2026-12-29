/**
 * What would give a hotel one thing more to look out on, each as one thing that can be done, with its place and with what the island would earn more by it. The card had said "New animals, rides or
 * water in front: +$1.3M a month each": water cannot be made, no word of it led anywhere, and the pond he moved the house to in the end brought 0.7 (e20 to e37 of the fifteen jobs, 2026-12-29).
 * Worked out at once, in some hundredths of a second: it stands over the card's other keys, and what came later would push them from under the pointer.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { RESORT, type HeartId } from '../data/areas.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { TURNS, squareCells } from '../frontback/park.ts'
import { animalPriceM, type AreaAct } from './acts.ts'
import { forSale } from './bred.ts'
import { fitCorners, partSide, type Part } from './fits.ts'
import { bestOf, type InHand, type Place } from './places.ts'
import { viewCells, type IsleReading } from './reading.ts'
import { LENT_M } from './site.ts'
import { areaOf, type Isle } from './state.ts'

export interface ViewHelp {
  /** An animal of this kind before its windows; null: the house itself, to where it sees more. */
  readonly species: SpeciesId | null
  readonly area: HeartId
  readonly resort: number
  readonly place: Place
  readonly priceM: number
  /** $M a month the island earns more by it, all told. */
  readonly bringsM: number
}

/** Places tried for the house, and for an animal of each kind; and $M a month under which nobody needs to be told. */
const LOOKS = { house: 30, animal: 4 } as const, LEAST = 0.1
const KINDS = Object.keys(FB_SPECIES) as SpeciesId[]
const viewsOf = (r: IsleReading, area: HeartId, resort: number): number => r.areas.find((a) => a.area.id === area)?.resorts.find((h) => h.resort.id === resort)?.views.length ?? 0

function best(isle: Isle, id: HeartId, hand: InHand, looks: number, not: number | null = null): Place | null {
  const steps = bestOf(isle, id, hand, looks, not)
  for (;;) { const s = steps.next(); if (s.done) return s.value }
}
/** The best of each that he has the money for, the one that brings most first; none for a house that looks out on as much as counts. */
export function viewHelps(isle: Isle, id: HeartId, resort: number): readonly ViewHelp[] {
  const area = areaOf(isle, id), house = area?.resorts.find((r) => r.id === resort)
  if (!area || !house) return []
  const rich: Isle = { ...isle, cashM: LENT_M }, out: ViewHelp[] = []
  const help = (species: SpeciesId | null, place: Place | null): ViewHelp | null => {
    const t = place?.way.tried
    return !place || !t || t.priceM > isle.cashM || t.netM < LEAST || viewsOf(t.after, id, resort) <= viewsOf(t.before, id, resort) ? null : { species, area: id, resort, place, priceM: t.priceM, bringsM: t.netM }
  }
  if (!house.given) {
    const moved = help(null, best(rich, id, { part: { resort: true }, ignore: resort, act: (at, corner, turn): AreaAct => ({ do: 'resort', area: at, corner, turn, moving: resort }) }, LOOKS.house, house.corner))
    if (moved) out.push(moved)
  }
  const front = new Set(viewCells(house))
  let top: ViewHelp | null = null
  for (const species of KINDS) {
    if (animalPriceM(isle, species) > isle.cashM) continue
    const part: Part = { pen: species, genes: forSale(isle, species) }, side = partSide(part)
    const asks = (_: Isle, a: typeof area) => TURNS.flatMap((turn) => fitCorners(a, part, turn).filter((corner) => squareCells(corner, side)!.some((c) => front.has(c))).map((corner) => ({ corner, turn })))
    const hand: InHand = { part, ignore: -1, asks, act: (at, corner, turn): AreaAct => ({ do: 'site', area: at, action: { type: 'pen', species, corner, turn, fence: 'wire' } }) }
    const place = best(rich, id, hand, LOOKS.animal), one = place && place.way.fed > 0 ? help(species, place) : null
    if (one && (!top || one.bringsM > top.bringsM)) top = one
  }
  if (top) out.push(top)
  return out.sort((a, b) => b.bringsM - a.bringsM)
}
/** A house whose windows have room for one more thing. */
export const wantsView = (views: number): boolean => views < RESORT.viewsMost
