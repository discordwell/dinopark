/**
 * How a scripted player buys land (R449): one who takes something of each, the cheapest ground near what he has; one who makes nothing but zoos, as many as there is room for; one who
 * wants to breed large animals, and so begins with six squares for it. What he does on the land is players.ts. Pure.
 */
import { SQUARES, colOf, rowOf, squareAt, squareIs, useOf, USE, BLOCK, SQUARES_MOST, type Use } from '../data/squares.ts'
import { kindOf } from '../data/areas.ts'
import { groundsOf } from '../squares/ground.ts'
import { gapOf, joined, lacksFor } from '../squares/zones.ts'
import type { LandAct } from './landActs.ts'
import { lacksOn, landIs, ownedBy } from './landActs.ts'
import { zonesOn, type Isle } from './state.ts'

export type LandPlayer = 'squares' | 'zoos' | 'breeder'
export const LAND_PLAYERS: readonly LandPlayer[] = ['squares', 'zoos', 'breeder']
export const isLandPlayer = (p: string): p is LandPlayer => (LAND_PLAYERS as readonly string[]).includes(p)

type Wish = readonly [use: Use, squares: number]
/** What each goes for, in order; past the end of it, the last two turn about. */
const ORDER: Readonly<Record<LandPlayer, readonly Wish[]>> = {
  squares: [['stables', 3], ['safari', 4], ['hatchery', 4], ['resort', 1], ['aviary', 4], ['zoo', 3], ['resort', 1]],
  zoos: [['zoo', 2]],
  breeder: [['hatchery', 6], ['zoo', 3], ['resort', 1], ['zoo', 4], ['hatchery', 6]],
}
/** The most zones one of them makes: twenty zoos beside the landing. */
const MOST: Readonly<Record<LandPlayer, number>> = { squares: 14, zoos: 21, breeder: 12 }
/** A step by road is worth so much of his money, $M: he builds near what he has. */
const NEAR_M = 5

/** Every set of `n` squares for sale that touch and fit in a block. */
export function* squareSets(isle: Pick<Isle, 'areas'>, n: number): Generator<readonly number[]> {
  const his = ownedBy(isle), free = (q: number): boolean => q >= 0 && squareIs(q) === 'land' && !his.has(q), seen = new Set<string>()
  for (const q of SQUARES) {
    const block = Array.from({ length: SQUARES_MOST }, (_, i) => squareAt(colOf(q) + (i % BLOCK.w), rowOf(q) + Math.floor(i / BLOCK.w)))
    for (let m = 1; m < 1 << SQUARES_MOST; m++) {
      const set = block.filter((_, i) => (m >> i) & 1)
      if (set.length !== n || !set.every(free) || !joined(set)) continue
      const key = set.join()
      if (seen.has(key)) continue
      seen.add(key)
      yield set
    }
  }
}

export interface Land { readonly act: LandAct; readonly priceM: number }
const known = new WeakMap<Isle['areas'], Map<string, Land | null>>()
/** What he buys next, and for how much, whether he has the money or not; null: he has enough. `bedsHome`: ground for hotels is as near the landing as there is any. */
export function nextLand(isle: Isle, player: LandPlayer, bedsHome = false): Land | null {
  let of = known.get(isle.areas)
  if (!of) known.set(isle.areas, (of = new Map()))
  const key = `${player}${bedsHome}`, had = of.get(key)
  if (had !== undefined) return had
  const n = isle.areas.length - 1, order = ORDER[player], [use, squares] = order[n < order.length ? n : order.length - 1 - ((n - order.length) % Math.min(2, order.length))]!
  const land = n + 1 < MOST[player] ? landFor(isle, use, squares, bedsHome && use === 'resort') : null
  of.set(key, land)
  return land
}
/** The best ground there is for a use, on so many squares or, where there is none of that size, on as few as it takes. `home`: whatever it costs, the nearest to the landing. */
export function landFor(isle: Isle, use: Use, squares: number, home = false): Land | null {
  let best: (Land & { readonly worth: number }) | null = null
  const landing = zonesOn(isle).find((z) => z.id === 'landing')!
  for (const least of [squares, USE[use].least]) {
    for (const set of squareSets(isle, least)) {
      const grounds = groundsOf(isle.seed, set)
      if (lacksFor(use, grounds) !== null) continue
      const { landM, no } = landIs(isle, set)
      if (no !== null) continue
      const gap = Math.min(...zonesOn(isle).map((z) => gapOf(z.squares, set)))
      // Open land for pens and ranges, rock for the net.
      const poor = use === 'aviary' ? -2 * grounds.filter((g) => g === 'high').length : grounds.filter((g) => g === 'high' || g === 'forest').length
      const worth = landM + NEAR_M * gap + poor * 2 + (home ? 100 * gapOf(landing.squares, set) : 0)
      if ((best === null || worth < best.worth - 1e-9) && lacksOn(isle, use, set, grounds, no) === null) best = { act: { do: 'zone', use, squares: set }, priceM: Math.round((landM + USE[use].houseM) * 10) / 10, worth }
    }
    if (best !== null) break
  }
  return best
}
/** How many zones of each use there are, for the tables. */
export const usesOn = (isle: Pick<Isle, 'areas'>): Readonly<Partial<Record<Use, number>>> => isle.areas.reduce<Partial<Record<Use, number>>>((n, a) => { const u = useOf(kindOf(a.id)); return u === null ? n : { ...n, [u]: (n[u] ?? 0) + 1 } }, {})
