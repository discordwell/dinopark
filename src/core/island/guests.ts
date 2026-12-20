/**
 * Guests (07 rules 6 and 7): sightseers a month from each zone, by its animals, its land, its distance from the town
 * and its rating; pens draw three quarters of the same animals loose; day visitors at pens near the town.
 */
import { FEES, HUNTER, ISLAND_MAMMOTHS, ISLAND_RIDING, PREY, SIGHTSEERS, TERRAIN, ZOO_STAR_SHARE, drawOfKind } from '../data/island.ts'
import { budgetShare } from './costs.ts'
import { comfortOf } from './rating.ts'
import type { Island, OurZone } from './state.ts'
import { zoneIndexOf } from './zones.ts'

/** Far-draw by zones from the town. */
export const farDrawOf = (fromTown: number): number => SIGHTSEERS.farDraw[Math.min(fromTown, SIGHTSEERS.farDraw.length - 1)]!

/** A zone with a resort and SIGHTSEERS.zooPens pens or more: its small zoo draws more. */
export const isSmallZoo = (z: OurZone): boolean => z.buildings.resorts > 0 && z.pens.length >= SIGHTSEERS.zooPens

/** Guests ride: a roam zone with a stable and FEES.rideHeads or more large plant-eaters (07 rule 7, section 5). */
export const ridden = (z: Pick<OurZone, 'use' | 'buildings' | 'herd'>): boolean =>
  z.use.setting === 'roam' && z.buildings.stable && !!z.herd && PREY[z.herd.kind].large && z.herd.n >= FEES.rideHeads

export interface Draw {
  /** Sightseers the zone sends to the beds, the rating's share and the small zoo's bonus applied. */
  readonly see: number
  /** Of them, those who come for the pens (rating applied, no bonus). */
  readonly pens: number
  /** Day visitors at its pens, near the town; they need no bed. */
  readonly gate: number
}

/** What a pen's draw is multiplied by besides its animals: the land's view and the far-draw (07), or the far-draw and the zoo's median star share (sim.mjs). */
export function penFactorOf(island: Pick<Island, 'readings' | 'crates'>, z: OurZone): number {
  const far = farDrawOf(z.fromTown)
  if (island.readings.pens === '07') return TERRAIN[z.terrain].view * far
  const s = island.crates.map((c) => ZOO_STAR_SHARE[c.stars] ?? 0).sort((a, b) => a - b)
  return far * (s.length ? (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 : 0)
}

/** A pen draws at the month's end unless it is broken and not yet mended (07 section 9, ISLAND_MEND). */
const whole = (p: OurZone['pens'][number], month: number): boolean => p.mendsAt === undefined || month >= p.mendsAt
/** The mammoths' heads in a zone: on the Ice Age's zone once they have landed (07 step 11). */
const mammothsIn = (island: Pick<Island, 'ice'>, z: OurZone): number =>
  island.ice.asked !== null && island.ice.landed != null && island.ice.zone === zoneIndexOf(z) ? ISLAND_MAMMOTHS.heads : 0

export function drawOf(island: Pick<Island, 'readings' | 'crates' | 'month' | 'ice'>, z: OurZone, rating: number): Draw {
  const V = TERRAIN[z.terrain].view * farDrawOf(z.fromTown)
  const M = SIGHTSEERS.countMost
  const penned = z.pens.reduce((s, p) => s + (whole(p, island.month) ? drawOfKind(p.species) * p.heads : 0), 0) + mammothsIn(island, z) * ISLAND_MAMMOTHS.draw
  // R187 (ISLAND_COSTS): pens on half their budget (half their keepers) show half their animals, shut none.
  const pens = penFactorOf(island, z) * SIGHTSEERS.penView * penned * budgetShare(z, 'pen')
  let loose = 0
  // Core seventeen (ISLAND_RIDING.draw): where guests ride, riders come for the large plant-eaters.
  const herd = z.herd ? PREY[z.herd.kind].draw * Math.min(M, z.herd.n) * (ridden(z) ? ISLAND_RIDING.draw : 1) : 0
  const pack = z.pack ? HUNTER[z.pack.kind].draw * Math.min(M, z.pack.n) : 0
  if (z.use.setting === 'tours' && z.use.track) loose = V * (herd + pack)
  if (z.use.setting === 'roam') loose = V * (herd + SIGHTSEERS.roamHunterShare * pack)
  const comfort = comfortOf(rating)
  const see = (loose + pens) * comfort * (isSmallZoo(z) ? SIGHTSEERS.zooBonus : 1)
  const gate = z.fromTown <= SIGHTSEERS.gateZones ? pens * comfort : 0
  return { see, pens: pens * comfort, gate }
}
