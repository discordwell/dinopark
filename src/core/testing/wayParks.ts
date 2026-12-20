/**
 * lane/way, 2026-12-19 (Addendum 30, R182 (2) and (5)): the parks the map's night's checks run over: the three reference
 * parks and WAY_PARKS.built built parks (from seed 1 up, each seed's scripted player's park at the IPO's cut as a late
 * park, the optimiser on odd seeds and the careful player on even, as the reference parks were picked from; a seed whose
 * park has no land for the late grounds is passed over), each cut to its night and laid for the map's night (`withWay`).
 * Memoised: a park takes about a second to build.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { withWay } from '../breach/mapNight.ts'
import { WAY_PARKS } from '../data/mapNight.ts'
import { nightOf } from '../frontback/night.ts'
import { latePark, parkAtTheCut, referencePark, REFERENCE_PARK_NAMES } from './referenceParks.ts'

export interface WayPark {
  /** 'compact', 'sprawling', 'exposed', or `optimiser 7` / `careful 8`. */
  readonly name: string
  /** The night at its cut, laid for the map's night. */
  readonly act: BreachAct
  /** The same night at its cut as today's night has it (no `withWay`). */
  readonly today: BreachAct
}

const memo = new Map<string, WayPark | null>()

/** One reference park's night under the map's night. */
export function referenceWayPark(name: (typeof REFERENCE_PARK_NAMES)[number]): WayPark {
  const hit = memo.get(name)
  if (hit) return hit
  const { seed, park } = referencePark(name)
  const today = nightOf(park, seed as Seed).act
  const out = { name, act: withWay(today, 'map'), today }
  memo.set(name, out)
  return out
}

/** One built park's night under the map's night, or null where the seed's park takes no late grounds. */
export function builtWayPark(seed: number): WayPark | null {
  const player = seed % 2 === 1 ? 'optimiser' : 'careful'
  const name = `${player} ${seed}`
  const hit = memo.get(name)
  if (hit !== undefined) return hit
  let late
  try {
    late = latePark(parkAtTheCut(seed, player))
  } catch (e) {
    if (!(e instanceof Error) || !e.message.startsWith('latePark:')) throw e
    late = null
  }
  const today = late === null ? null : nightOf(late, seed as Seed).act
  const out = today === null ? null : { name, act: withWay(today, 'map'), today }
  memo.set(name, out)
  return out
}

/** The three reference parks, then the first `count` built parks from seed 1 up. */
export function wayParks(count: number = WAY_PARKS.built): readonly WayPark[] {
  const built: WayPark[] = []
  for (let s = 1; built.length < count; s++) {
    if (s > 4 * count) throw new Error(`wayParks: only ${built.length} of ${count} parks in seeds 1 to ${s - 1}`)
    const p = builtWayPark(s)
    if (p !== null) built.push(p)
  }
  return [...REFERENCE_PARK_NAMES.map(referenceWayPark), ...built]
}
