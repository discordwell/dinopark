/**
 * One whole first half of the new core, played by one scripted player on one map seed: build
 * phases and days until the IPO round is decided. Deterministic: the same seed and player give the
 * same game on every machine.
 */
import { FB_SPECIES, ROUNDS } from '../data/frontBack.ts'
import { act, type Action } from './actions.ts'
import { runDay, type DayReport } from './day.ts'
import { reading } from './hand.ts'
import { newFbPark, type FbPark } from './park.ts'
import { PLAYER, fitsAnywhere, newMemo, sensibleClick, unlockedSpecies, type PlayerName } from './players.ts'

/** Clicks one build phase may take before the day is opened anyway. */
const MAX_CLICKS_PER_PHASE = 40

export interface PhaseLog {
  readonly round: number
  readonly day: number
  readonly clicks: number
  /** The demand was not met and the player made no click. */
  readonly idle: boolean
  /**
   * 04 9: of those, no click the cash can pay would add guests a day, or the Act is breached and
   * the player found no way to meet it (sensibleClick).
   */
  readonly stuck: boolean
  /** Of the stuck: no pen of any species on offer fits anywhere in the open parcels. */
  readonly noFit: boolean
  /** Of the stuck: something fits, but no animal on offer is within the cash. */
  readonly poor: boolean
  /** Guests counted at the day's end, and the round's demand. */
  readonly counted: number
  readonly demand: number
}

export interface GameLog {
  readonly seed: number
  readonly player: PlayerName
  readonly park: FbPark
  readonly phases: readonly PhaseLog[]
  readonly days: readonly DayReport[]
  readonly clicks: readonly Action['type'][]
  /** Clicks the rules refused; a scripted player that clicks blind is a bug in the player. */
  readonly refused: number
}

/**
 * One game. With `stopAtRound`, it stops when that round (0 is Seed) opens, before its first click,
 * and the log's park is the park then: the cut after two rounds is `stopAtRound: 2`.
 */
export function playGame(
  seed: number,
  player: PlayerName,
  onClick?: (park: FbPark, action: Action, after: FbPark) => void,
  stopAtRound?: number,
): GameLog {
  let park = newFbPark(seed)
  const memo = newMemo()
  const phases: PhaseLog[] = []
  const days: DayReport[] = []
  const clicks: Action['type'][] = []
  let refused = 0
  const decide = PLAYER[player]
  for (let guard = 0; !park.over && guard < 80; guard++) {
    if (stopAtRound !== undefined && park.round >= stopAtRound) break
    let n = 0
    for (; n < MAX_CLICKS_PER_PHASE; n++) {
      const action = decide(park, memo)
      if (!action) break
      const out = act(park, action)
      if (!out.ok) { refused++; break }
      onClick?.(park, action, out.park)
      clicks.push(action.type)
      park = out.park
    }
    const r = reading(park)
    const unmet = r.counted < ROUNDS[park.round]!.guests
    const idle = unmet && n === 0
    const stuck = idle && sensibleClick(park) === null
    const noFit = stuck && !unlockedSpecies(park).some((s) => fitsAnywhere(park, s))
    const poor = stuck && !noFit
    phases.push({ round: park.round, day: park.day + 1, clicks: n, idle, stuck, noFit, poor, counted: r.counted, demand: ROUNDS[park.round]!.guests })
    const ran = runDay(park)
    days.push(ran.report)
    park = ran.park
  }
  return { seed, player, park, phases, days, clicks, refused }
}

/** The park when round `round` opens, before its first click (0 is Seed; 6 or more, the park at the end). */
export const parkAtRound = (seed: number, player: PlayerName, round: number): FbPark => playGame(seed, player, undefined, round).park
