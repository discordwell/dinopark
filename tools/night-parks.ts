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
import { nightOf, parkStateOf } from '../src/core/frontback/night.ts'
import { groundsAtCut } from '../src/core/frontback/grounds.ts'
import type { BuildAct } from '../src/contract/game.ts'
import type { ParkGround } from '../src/contract/park.ts'
import { newRisk } from '../src/core/park/newPark.ts'
import { cutAt } from '../src/core/testing/cut.ts'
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

/**
 * The night on a park with its own night seed, at the cut's first tick, with 05's held decisions set as `held` (as
 * published by default). `grounds` (core nine, Addendum 15) gives the night the park's grounds as the cut has them, as
 * src/level/ownedNight.test.ts builds it, until `parkStateOf` carries them itself (asked of core, asks/core.md 04:40Z);
 * a park with no grounds plays the same either way.
 */
export function nightOn(name: ParkName, nightSeed: number, held: Held05 = HELD_05, grounds = false): BreachAct {
  const park = parkOf(name)
  const state: BuildAct = { version: 1, act: 'build', seed: seedOf(nightSeed), park: { ...parkStateOf(park), ...(grounds ? { grounds: groundsOf(park) } : {}) }, risk: newRisk(), round: 'seriesA' }
  const cut = grounds ? cutAt(state) : nightOf(park, seedOf(nightSeed))
  if (cut.act.act !== 'breach') throw new Error(`${name} night ${nightSeed} gave no night`)
  return holding05(cut.act, held)
}

/** The park's grounds as the night reads them (src/level/ownedNight.test.ts's `groundsOf`, from the cut's `groundsAtCut`). */
function groundsOf(park: FbPark): ParkGround[] {
  return groundsAtCut(park).map((g) => ({ id: g.id, name: g.name, cells: g.cells as ParkGround['cells'], front: g.front as ParkGround['front'], back: (g.back >= 0 ? g.back : null) as ParkGround['back'], head: g.head, hunter: g.hunter, out: g.out === 'out' }))
}

/**
 * The night as published since the owner's rulings of 2026-12-19 (Addenda 14 and 15, R140): the rifle at the door,
 * every landed raptor hit kills the man, and the night adding no animal are rules now, not switches. What is left held
 * (decision 9, noFlares) is off as published: HELD_05.
 */
// The owner, 2026-12-19: "Agreed with giving you the rifle early and keeping a low ammo count"; "Both die".
export const PUBLISHED_05: Held05 = HELD_05

/** Every switch that is left off. */
const ALL_OFF = Object.fromEntries(Object.keys(HELD_05).map((k) => [k, false])) as unknown as Held05

/**
 * `--held` (Addendum 12): `published` (the default) plays the night as published since the owner's ruling
 * (PUBLISHED_05), `05` plays the held decisions left 05's way (ALL_05), `off` every switch off, a comma list
 * sets those named on over `off`.
 */
export function heldOfArg(arg: string | undefined): Held05 {
  if (arg === undefined || arg === 'published') return PUBLISHED_05
  if (arg === '05') return ALL_05
  if (arg === 'off') return ALL_OFF
  return { ...ALL_OFF, ...Object.fromEntries(arg.split(',').map((k) => [k, true])) }
}

/** The six-round parks of 05 section 8's order: five a builder, from the dumps' seeds on. */
export function orderParks(): readonly ParkName[] {
  return (Object.entries(ORDER_PARKS.firstSeed) as [PlayerName, number][]).flatMap(([player, first]) =>
    Array.from({ length: ORDER_PARKS.perBuilder }, (_, i): ParkName => `six-${player}-${first + i}`))
}

/** The table's rows' parks: the three reference parks and the dumps' three six-round parks. */
export const TABLE_PARKS: readonly ParkName[] = [...REFERENCE_PARK_NAMES, 'six-follower-1', 'six-optimiser-30', 'six-careful-60']
