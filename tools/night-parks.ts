/**
 * The oracle's parks (05 section 11 step 1): a park is built once and kept, and played on as many night
 * seeds as asked. A reference park is the test door's (src/core/testing/referenceParks.ts); a six-round
 * park is a scripted builder's at the cut of a whole game (`playGame(seed, player).park`, the park the
 * game stops at when no night is played, as research/parks/dump.ts dumps it). The night on a park is
 * `nightOf(park, nightSeed)`: the park's own seed builds the park, the night seed draws the night's dice
 * (the tie rolls, the cull, the strike distances, the member rolls, the animals' wander and the scripted
 * aim, all from the act's seed) and nothing else.
 */
import type { BreachAct } from '../src/contract/game.ts'
import type { Held05 } from '../src/contract/level.ts'
import { holding05 } from '../src/core/breach/held.ts'
import { ALL_05, HELD_05 } from '../src/core/data/held.ts'
import { ORDER_PARKS } from '../src/core/data/measure.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import type { FbPark } from '../src/core/frontback/park.ts'
import { playGame } from '../src/core/frontback/play.ts'
import type { PlayerName } from '../src/core/frontback/players.ts'
import { seedOf } from '../src/core/ids.ts'
import { REFERENCE_PARK_NAMES, referencePark, type ReferenceParkName } from '../src/core/testing/referenceParks.ts'

/** A park's name: a reference park's, or `six-<player>-<seed>` as the dumps name theirs. */
export type ParkName = ReferenceParkName | `six-${PlayerName}-${number}`

export const isReference = (name: string): name is ReferenceParkName => (REFERENCE_PARK_NAMES as readonly string[]).includes(name)

const SIX = /^six-([a-z]+)-(\d+)$/

const built = new Map<string, FbPark>()

/** The park, built the first time it is asked for in this process and kept. */
export function parkOf(name: ParkName): FbPark {
  const kept = built.get(name)
  if (kept) return kept
  let park: FbPark
  if (isReference(name)) park = referencePark(name).park
  else {
    const six = SIX.exec(name)
    if (!six) throw new Error(`no park called ${name}`)
    park = playGame(Number(six[2]), six[1] as PlayerName).park
  }
  built.set(name, park)
  return park
}

/** The night on a park with its own night seed, at the cut's first tick, with 05's held decisions set as `held` (as published by default). */
export function nightOn(name: ParkName, nightSeed: number, held: Held05 = HELD_05): BreachAct {
  const cut = nightOf(parkOf(name), seedOf(nightSeed))
  if (cut.act.act !== 'breach') throw new Error(`${name} night ${nightSeed} gave no night`)
  return holding05(cut.act, held)
}

/**
 * `--held` as gameplay's tools/night-rows.ts reads it (Addendum 12): `05` plays the four held decisions 05's
 * way (ALL_05), `published` (the default) as published, a comma list sets those named.
 */
export function heldOfArg(arg: string | undefined): Held05 {
  if (arg === undefined || arg === 'published') return HELD_05
  if (arg === '05') return ALL_05
  return { ...HELD_05, ...Object.fromEntries(arg.split(',').map((k) => [k, true])) }
}

/** The six-round parks of 05 section 8's order: five a builder, from the dumps' seeds on. */
export function orderParks(): readonly ParkName[] {
  return (Object.entries(ORDER_PARKS.firstSeed) as [PlayerName, number][]).flatMap(([player, first]) =>
    Array.from({ length: ORDER_PARKS.perBuilder }, (_, i): ParkName => `six-${player}-${first + i}`))
}

/** The table's rows' parks: the three reference parks and the dumps' three six-round parks. */
export const TABLE_PARKS: readonly ParkName[] = [...REFERENCE_PARK_NAMES, 'six-follower-1', 'six-optimiser-30', 'six-careful-60']
