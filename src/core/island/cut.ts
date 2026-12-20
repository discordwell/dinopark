/**
 * The island at the cut, as the night reads it (07 rules 16 and 17, sections 11 to 13): who leads, each pen's state,
 * the wild raptors and the penned, and the repairs. No screen shows any of it (07 section 12: "None of this is shown in
 * words"); the names here are the rules' own and never reach a string a player reads.
 */
import { ISLAND_NIGHT, drawOfKind, isHunterKind, type Setting } from '../data/island.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { budgetShare } from './costs.ts'
import { cheb } from './map.ts'
import { ratingOf } from './rating.ts'
import type { Island, OurZone, ZoneIndex } from './state.ts'
import { oursOf, zoneIndexOf } from './zones.ts'

/** An exhibit animal (07 section 12): a pen's animal, or the eldest of an open zone's herd or pack. */
export interface Exhibit {
  readonly species: SpeciesId
  readonly zone: ZoneIndex
  /** The pen's place in its zone's pens, or null for a herd's or a pack's eldest. */
  readonly pen: number | null
  readonly eldestOf: 'herd' | 'pack' | null
  readonly name: string
  readonly attention: number
  readonly fromZoo: boolean
}

export type PenNight = 'out' | 'den' | 'held'

/** How a station is manned at the cut, read from its zone's station budget (R187's full, half, shut). */
export type Manning = 'manned' | 'half' | 'shut'
export interface StationAtTheCut {
  readonly zone: ZoneIndex
  /** Its place among the zone's stations (0, then 1). */
  readonly station: number
  readonly manning: Manning
}

/** A zone's stations and their manning (core twenty, step 4): the budget covers every station of the zone alike. */
export const stationsAtTheCut = (z: OurZone): StationAtTheCut[] => {
  const share = budgetShare(z, 'station')
  const manning: Manning = share === 0 ? 'shut' : share < 1 ? 'half' : 'manned'
  return Array.from({ length: z.buildings.stations }, (_, station) => ({ zone: zoneIndexOf(z), station, manning }))
}

export interface CutReading {
  /** The three the day counted most: the first leads, the other two patrol (rule 17). */
  readonly leaders: readonly Exhibit[]
  /** Wild raptors that walk with a plant-eater that leads (his "you can always give them a posse"). */
  readonly posse: number
  /** Each pen's night state, by zone and pen, in the order of the day's count. */
  readonly pens: readonly { readonly exhibit: Exhibit; readonly state: PenNight }[]
  /** Velociraptors loose in open zones, and in pens. */
  readonly wildRaptors: number
  readonly penRaptors: number
  /** The zones the player built (animals, resorts, stations, a stable, or the landing's own). */
  readonly built: readonly ZoneIndex[]
  /**
   * Core twenty, step 4 (06 section 10: "at night it is a post with nobody at it"): each station the player built, by
   * zone and by its place among the zone's stations, and how it is manned at the cut, as its budget is set (R187): full
   * is manned, half is half-manned, shut is a post with nobody at it. With running costs off every station is manned.
   * What the night does with a post so manned is the night's rules (gameplay's).
   */
  readonly stations: readonly StationAtTheCut[]
  /** The repairs (rule 16): the zones offered, the leader's first when it lives away from the door, then wild zones for a bare island's spilled cargo; K of them. */
  readonly repairs: { readonly zones: readonly ZoneIndex[]; readonly wild: readonly ZoneIndex[]; readonly k: number; readonly must: ZoneIndex | null }
}

const byCount = (a: Exhibit, b: Exhibit): number => b.attention - a.attention || drawOfKind(b.species) - drawOfKind(a.species)

/** Every pen's animal and the eldest of each open zone's herd and pack, with their counts. */
export function exhibitsOf(island: Island): { readonly pens: Exhibit[]; readonly eldest: Exhibit[] } {
  const o = oursOf(island)
  const pens = o.flatMap((z) => z.pens.map((p, i): Exhibit => ({ species: p.species, zone: zoneIndexOf(z), pen: i, eldestOf: null, name: p.name, attention: p.attention, fromZoo: p.fromZoo })))
  pens.sort(byCount)
  const eldest = o.filter((z) => z.use.setting !== 'locked').flatMap((z): Exhibit[] => [
    ...(z.herd ? [{ species: z.herd.kind, zone: zoneIndexOf(z), pen: null, eldestOf: 'herd' as const, name: '', attention: z.attention.herd, fromZoo: false }] : []),
    ...(z.pack ? [{ species: z.pack.kind, zone: zoneIndexOf(z), pen: null, eldestOf: 'pack' as const, name: '', attention: z.attention.pack, fromZoo: false }] : []),
  ])
  return { pens, eldest }
}

const isBuilt = (island: Island, z: OurZone): boolean =>
  !!(z.herd || z.pack || z.pens.length || z.buildings.resorts || z.buildings.stations || z.buildings.stable || zoneIndexOf(z) === island.landing)

const REPAIR_ORDER: readonly Setting[] = ['tours', 'roam', 'hunt', 'locked']

export function cutReading(island: Island): CutReading {
  const o = oursOf(island)
  const zoneOf = (i: ZoneIndex): OurZone => island.zones[i] as OurZone
  const { pens, eldest } = exhibitsOf(island)
  const leaders = [...pens, ...eldest].sort(byCount).slice(0, ISLAND_NIGHT.leaders)
  const packNear = (z: OurZone): boolean => o.some((x) => cheb(x, z) <= 1 && x.use.setting !== 'locked' && x.pack?.kind === 'velociraptor' && x.pack.n >= 2)
  // A pen at night (rule 17): out if its animal leads; held in a zone rated 7 or more; a den when it is prey in the
  // less-tended half with a pack within a zone; else out (breached from inside).
  const penStates = pens.map((p, i) => {
    const z = zoneOf(p.zone)
    const state: PenNight = leaders.includes(p) ? 'out' : ratingOf(island, z) >= ISLAND_NIGHT.heldAt ? 'held' : !isHunterKind(p.species) && i >= pens.length / 2 && packNear(z) ? 'den' : 'out'
    return { exhibit: p, state }
  })
  const leader = leaders[0] ?? null
  const posse = leader && !isHunterKind(leader.species) ? ISLAND_NIGHT.posse : 0
  const wildRaptors = o.filter((z) => z.use.setting !== 'locked' && z.pack?.kind === 'velociraptor').reduce((s, z) => s + z.pack!.n, 0)
  const penRaptors = o.flatMap((z) => z.pens).filter((p) => p.species === 'velociraptor').reduce((s, p) => s + p.heads, 0)
  // The repairs (rule 16): the leader's zone first unless it is where the player wakes, then the most-tended zone of
  // each setting, then the rest by the count; never a zone twice, at most ISLAND_NIGHT.repairsMost; with fewer than two,
  // the nearest wild zones hold the spilled cargo. K is 3 of 5, else M - 1, at least 2.
  const built = o.filter((z) => isBuilt(island, z))
  const wake = island.landing
  const ranked = built.filter((z) => zoneIndexOf(z) !== wake).sort((a, b) => b.attention.zone - a.attention.zone)
  const must = leader && leader.zone !== wake && built.some((z) => zoneIndexOf(z) === leader.zone) ? leader.zone : null
  const offered: ZoneIndex[] = must !== null ? [must] : []
  for (const set of REPAIR_ORDER) {
    const z = ranked.find((x) => x.use.setting === set)
    if (z && offered.length < ISLAND_NIGHT.repairsMost && !offered.includes(zoneIndexOf(z))) offered.push(zoneIndexOf(z))
  }
  for (const z of ranked) if (offered.length < ISLAND_NIGHT.repairsMost && !offered.includes(zoneIndexOf(z))) offered.push(zoneIndexOf(z))
  const w = island.zones[wake]!
  const wild = island.zones
    .map((z, i) => ({ z, i }))
    .filter(({ z }) => z.land === 'wild')
    .sort((p, q) => cheb(p.z, w) - cheb(q.z, w) || Math.hypot(p.z.x - w.x, p.z.y - w.y) - Math.hypot(q.z.x - w.x, q.z.y - w.y))
    .slice(0, Math.max(0, 2 - offered.length))
    .map(({ i }) => i)
  const m = offered.length + wild.length
  const k = Math.min(m, m >= 5 ? 3 : Math.max(2, m - 1))
  return { leaders, posse, pens: penStates, wildRaptors, penRaptors, built: built.map(zoneIndexOf), stations: o.flatMap(stationsAtTheCut), repairs: { zones: offered, wild, k, must } }
}

/** One zone's raptors at night, two to a pair (rule 17). */
export interface ZonePairs {
  readonly zone: ZoneIndex
  /** Its open pack's velociraptors two to a pair, and each of its pens of velociraptors that is out, likewise. */
  readonly pairs: number
  /** Rated homeAt or more: its pairs stay in it, and this many of them wait near its repair. */
  readonly home: boolean
  readonly nearRepair: number
  /** Pairs that range out of the zone, onto the legs between repairs (none when home). */
  readonly roaming: number
}

export interface NightPairs {
  /** Every zone of ours with a pair, in the island's order. */
  readonly zones: readonly ZonePairs[]
  /** The first zone (where the player wakes): one pair by the door, the rest round the plane (the airstrip overrun). */
  readonly first: { readonly zone: ZoneIndex; readonly pairs: number; readonly door: number; readonly plane: number }
}

/** The island's pairs at the cut (07 rule 17 as sim.mjs reads it: velociraptors only, an odd one a pair of its own). */
export function nightPairs(island: Island): NightPairs {
  const pens = cutReading(island).pens
  const pairsOf = (z: OurZone): number =>
    Math.ceil((z.use.setting !== 'locked' && z.pack?.kind === 'velociraptor' ? z.pack.n : 0) / 2) +
    pens.filter((p) => p.exhibit.zone === zoneIndexOf(z) && p.state === 'out' && p.exhibit.species === 'velociraptor')
      .reduce((s, p) => s + Math.ceil(z.pens[p.exhibit.pen!]!.heads / 2), 0)
  const zones = oursOf(island).map((z): ZonePairs => {
    const pairs = pairsOf(z)
    const home = ratingOf(island, z) >= ISLAND_NIGHT.homeAt
    return { zone: zoneIndexOf(z), pairs, home, nearRepair: home ? Math.round(pairs * ISLAND_NIGHT.homeNearRepair) : 0, roaming: home ? 0 : pairs }
  }).filter((z) => z.pairs > 0)
  const firstPairs = zones.find((z) => z.zone === island.landing)?.pairs ?? 0
  const door = Math.min(firstPairs, ISLAND_NIGHT.atTheDoor)
  return { zones, first: { zone: island.landing, pairs: firstPairs, door, plane: firstPairs - door } }
}
