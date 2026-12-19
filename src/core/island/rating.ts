/**
 * The security rating (07 rule 10, section 10), 0 to 10 a zone. The owner, 2026-12-19: "your advisor will tell you that
 * people want their dinosaur experiences to be safe and provide a 0-10 Security Rating for each zone; he'll say that
 * people will be most comfortable between 3 and 7 (this is accurate and has gameplay consequences)."
 * The setting's base, less what runs loose, plus what is built; the card shows each term (`ratingParts`).
 */
import { SECURITY } from '../data/island.ts'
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
  if (z.buildings.stations >= 1) parts.push({ part: 'station', points: S.station[0] })
  if (z.buildings.stations >= 2) parts.push({ part: 'secondStation', points: S.station[1] })
  if (z.buildings.fence) parts.push({ part: 'fence', points: S.fence })
  if (z.buildings.moat) parts.push({ part: 'moat', points: S.moat })
  if (island.zones.some((o) => o.land === 'ours' && o.buildings.armoury && cheb(o, z) <= 1)) parts.push({ part: 'armoury', points: S.armoury })
  if (z.buildings.guestShelter) parts.push({ part: 'guestShelter', points: S.guestShelter })
  if (z.buildings.guestEscape) parts.push({ part: 'guestEscape', points: S.guestEscape })
  if (indexOf(z.x, z.y) === island.landing) parts.push({ part: 'control', points: S.control })
  return parts
}

export function ratingOf(island: Pick<Island, 'zones' | 'landing'>, z: OurZone): number {
  const sum = ratingParts(island, z).reduce((s, p) => s + p.points, 0)
  return Math.max(0, Math.min(10, sum))
}

/** The share of the draw that comes, by rating (07 section 18, decision 6: the band of 3 to 7 is this curve). */
export const comfortOf = (rating: number): number => SECURITY.comfort[rating]!

/** The breakout bill a month where meat-eaters run loose, halved with a guest shelter; 0 elsewhere. */
export function billOf(z: OurZone, rating: number): number {
  if (!hasLooseHunters(z)) return 0
  return SECURITY.bill[rating]! * (z.buildings.guestShelter ? SECURITY.shelterBillShare : 1)
}
