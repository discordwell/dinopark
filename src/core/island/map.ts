/**
 * The island's ground (07 rules 1 to 3, section 4): an 8 by 6 grid of zones, the town on the east edge, the landing in
 * the second column, two zones of high land in the middle, a grass zone beside the landing. Drawn from the seed by the
 * same stream and in the same order as sim.mjs's `makeIsland`, so an island of seed N here is sim.mjs's island N and
 * the two can be compared seed by seed.
 */
import { ISLAND_MAP, LAND_PRICE, type IslandTerrain } from '../data/island.ts'
import type { TownZone, WildZone, ZoneIndex } from './state.ts'

/** mulberry32, sim.mjs's stream: a float in [0, 1) each call. */
export function islandRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface XY { readonly x: number; readonly y: number }
export const cheb = (a: XY, b: XY): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
export const indexOf = (x: number, y: number): ZoneIndex => y * ISLAND_MAP.w + x

/** Rule 2: $4M and $1.5M for each person bought out. */
export const priceOfLand = (people: number): number => LAND_PRICE.takeM + people * LAND_PRICE.perPersonM

/** sim.mjs's `best`, draws and all: the first of the highest, f called on the running best again at each step. */
function bestDrawing<T>(xs: readonly T[], f: (x: T) => number): T | null {
  return xs.reduce<T | null>((a, x) => (a === null || f(x) > f(a) ? x : a), null)
}

export interface IslandGround {
  readonly zones: readonly (WildZone | TownZone)[]
  readonly town: ZoneIndex
  readonly landing: ZoneIndex
}

export function islandGround(seed: number): IslandGround {
  const rnd = islandRng(seed * 7919 + 13)
  const { w, h } = ISLAND_MAP
  const town = { x: ISLAND_MAP.townX, y: 2 + (rnd() < 0.5 ? 0 : 1) }
  const landing = { x: ISLAND_MAP.landingX, y: 1 + Math.floor(rnd() * 4) }
  const zones: { x: number; y: number; terrain: IslandTerrain; fromTown: number; people: number; priceM: number; land: 'wild' | 'town' }[] = []
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = cheb({ x, y }, town)
      const r = rnd()
      const band = ISLAND_MAP.terrainByDistance.find((b) => d >= b.from)!
      let terrain = band.kinds.find(([, upTo]) => r < upTo)?.[0] ?? band.kinds[band.kinds.length - 1]![0]
      const rim = x === 0 || y === 0 || x === w - 1 || y === h - 1
      if (rim && rnd() < ISLAND_MAP.rimBeach) terrain = 'beach'
      const people = LAND_PRICE.people[Math.min(d, LAND_PRICE.people.length - 1)]!
      zones.push({ x, y, terrain, fromTown: d, people, priceM: priceOfLand(people), land: d === 0 ? 'town' : 'wild' })
    }
  }
  const mids = zones.filter((z) => z.x >= ISLAND_MAP.highColumns[0] && z.x <= ISLAND_MAP.highColumns[1] && z.land !== 'town')
  for (let i = 0; i < ISLAND_MAP.highZones; i++) mids.splice(Math.floor(rnd() * mids.length), 1)[0]!.terrain = 'high'
  // The first zone can hold a herd: never high land or beach.
  const first = zones[indexOf(landing.x, landing.y)]!
  if (first.terrain === 'high' || first.terrain === 'beach') first.terrain = 'scrub'
  // A fair start: a grass zone touching the landing.
  const near = zones.filter((z) => cheb(z, landing) === 1 && z.terrain !== 'high')
  if (!near.some((z) => z.terrain === 'grass')) bestDrawing(near, (z) => (z.terrain === 'beach' ? -1 : rnd()))!.terrain = 'grass'
  return { zones, town: indexOf(town.x, town.y), landing: indexOf(landing.x, landing.y) }
}
