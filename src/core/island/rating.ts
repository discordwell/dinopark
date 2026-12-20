/**
 * The security rating (07 rule 10, section 10), 0 to 10 a zone. The owner, 2026-12-19: "your advisor will tell you that
 * people want their dinosaur experiences to be safe and provide a 0-10 Security Rating for each zone; he'll say that
 * people will be most comfortable between 3 and 7 (this is accurate and has gameplay consequences)."
 * The setting's base, less what runs loose, plus what is built; the card shows each term (`ratingParts`).
 */
import { ISLAND_COSTS, SECURITY, type BudgetKind } from '../data/island.ts'
import { budgetShare } from './costs.ts'
import { cheb, indexOf } from './map.ts'
import type { Island, OurZone } from './state.ts'

export type RatingPart = 'base' | 'loose' | 'bigPack' | 'rex' | 'station' | 'secondStation' | 'fence' | 'moat' | 'armoury' | 'guestShelter' | 'guestEscape' | 'control'

/** Meat-eaters run loose: a pack in a zone that is not locked. */
export const hasLooseHunters = (z: Pick<OurZone, 'pack' | 'use'>): boolean => !!z.pack && z.use.setting !== 'locked'

/** Each term of the zone's rating, in the card's order, the ones that count only. */
export function ratingParts(island: Pick<Island, 'zones' | 'landing'>, z: OurZone): readonly { readonly part: RatingPart; readonly points: number }[] {
  const S = SECURITY
  const parts: { part: RatingPart; points: number }[] = [{ part: 'base', points: S.base[z.use.setting] }]
  if (hasLooseHunters(z)) {
    parts.push({ part: 'loose', points: S.loose })
    if (z.pack!.n > S.bigPackOver) parts.push({ part: 'bigPack', points: S.bigPack })
  }
  if (z.pens.some((p) => p.species === 'tyrannosaurus') || z.pack?.kind === 'tyrannosaurus') parts.push({ part: 'rex', points: S.rex })
  // R187 (ISLAND_COSTS): a piece on half its budget is worth that share of its points, shut nothing (1 with costs off).
  const at = (k: BudgetKind, points: number): number => points * budgetShare(z, k)
  if (z.buildings.stations >= 1) parts.push({ part: 'station', points: at('station', S.station[0]) })
  if (z.buildings.stations >= 2) parts.push({ part: 'secondStation', points: at('station', S.station[1]) })
  if (z.buildings.fence) parts.push({ part: 'fence', points: at('fence', S.fence) })
  if (z.buildings.moat) parts.push({ part: 'moat', points: at('moat', S.moat) })
  const armoury = island.zones.reduce((m, o) => (o.land === 'ours' && o.buildings.armoury && cheb(o, z) <= 1 ? Math.max(m, budgetShare(o, 'armoury')) : m), -1)
  if (armoury >= 0) parts.push({ part: 'armoury', points: S.armoury * armoury })
  if (z.buildings.guestShelter) parts.push({ part: 'guestShelter', points: at('guestShelter', S.guestShelter) })
  if (z.buildings.guestEscape) parts.push({ part: 'guestEscape', points: at('guestEscape', S.guestEscape) })
  if (indexOf(z.x, z.y) === island.landing) parts.push({ part: 'control', points: S.control })
  return parts
}

export function ratingOf(island: Pick<Island, 'zones' | 'landing'>, z: OurZone): number {
  // Whole points (R187: a half-staffed piece's half point is lost); with every budget full the sum is whole already.
  const sum = Math.floor(ratingParts(island, z).reduce((s, p) => s + p.points, 0))
  return Math.max(0, Math.min(10, sum))
}

/** The share of the draw that comes, by rating (07 section 18, decision 6: the band of 3 to 7 is this curve). */
export const comfortOf = (rating: number): number => ((ISLAND_COSTS.on && ISLAND_COSTS.comfort) || SECURITY.comfort)[rating]!

/** The breakout bill a month where meat-eaters run loose, halved with a guest shelter; 0 elsewhere. */
export function billOf(z: OurZone, rating: number): number {
  if (!hasLooseHunters(z)) return 0
  return SECURITY.bill[rating]! * (z.buildings.guestShelter ? SECURITY.shelterBillShare : 1)
}
