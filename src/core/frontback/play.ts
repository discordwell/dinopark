/**
 * One whole first half of the new core, played by one scripted player on one map seed: build
 * phases and days until the IPO round is decided. Deterministic: the same seed and player give the
 * same game on every machine.
 */
import { ROUNDS } from '../data/frontBack.ts'
import { act, type Action } from './actions.ts'
import { runDay, type DayReport } from './day.ts'
import { reading } from './hand.ts'
import { newFbPark, type FbPark } from './park.ts'
import { PLAYER, fitsAnywhere, newMemo, unlockedSpecies, type PlayerName } from './players.ts'

/** Clicks one build phase may take before the day is opened anyway. */
const MAX_CLICKS_PER_PHASE = 40

export interface PhaseLog {
  readonly round: number
  readonly day: number
  readonly clicks: number
  /** The demand was not met and the player made no click. */
  readonly stuck: boolean
  /** Of those: no pen of any species on offer fits anywhere in the open parcels. */
  readonly noFit: boolean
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

export function playGame(seed: number, player: PlayerName, onClick?: (park: FbPark, action: Action, after: FbPark) => void): GameLog {
  let park = newFbPark(seed)
  const memo = newMemo()
  const phases: PhaseLog[] = []
  const days: DayReport[] = []
  const clicks: Action['type'][] = []
  let refused = 0
  const decide = PLAYER[player]
  for (let guard = 0; !park.over && guard < 80; guard++) {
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
    const stuck = unmet && n === 0
    phases.push({ round: park.round, day: park.day + 1, clicks: n, stuck, noFit: stuck && !unlockedSpecies(park).some((s) => fitsAnywhere(park, s)) })
    const ran = runDay(park)
    days.push(ran.report)
    park = ran.park
  }
  return { seed, player, park, phases, days, clicks, refused }
}
