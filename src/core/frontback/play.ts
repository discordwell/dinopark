/**
 * One whole first half of the new core, played by one scripted player on one map seed: build
 * phases and days until the IPO round is decided. Deterministic: the same seed and player give the
 * same game on every machine.
 */
import { FB_SPECIES, ROUNDS } from '../data/frontBack.ts'
import { act, type Action } from './actions.ts'
import { runDay, type DayReport } from './day.ts'
import { mendedReading } from './hand.ts'
import { TURNS, W, newFbPark, xOf, type FbPark } from './park.ts'
import { nightAhead, pickUpCuts } from './iceAge.ts'
import { morningAfter, type NightReport } from './morning.ts'
import { PLAYER, PLAYERS, TOUCH, fitsAnywhere, newMemo, sensibleClick, unlockedSpecies, type PlayerName } from './players.ts'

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
  /** The park as it stood at the cut (04 8.3: the staked part included), or null when the game ended before it. */
  readonly cut: FbPark | null
}

export interface PlayOptions {
  /** Stop when this round (0 is Seed) opens, before its first click: the log's park is the park then. */
  readonly stopAtRound?: number
  /**
   * The share of placing clicks a person slips on (FB_PLAYERS.peopleSlipShare is the measured
   * guess): the same part turned another way or one cell off, wherever the rules take it. Seeded by
   * the map seed, the player and the click, so a game with slips is as repeatable as one without.
   */
  readonly slipShare?: number
  /**
   * What the night did, asked at the cut (04 8): the game goes on from the morning after to the bell.
   * Without it the game stops at the cut and the log's park is the park then, the night ahead.
   */
  readonly night?: (park: FbPark) => NightReport
  /** Hears each day as it runs: the park the day ran on (the build phase's end) and what the day did. */
  readonly onDay?: (park: FbPark, report: DayReport) => void
}

/** One game; the scripted players never slip unless `options.slipShare` says so. */
export function playGame(
  seed: number,
  player: PlayerName,
  onClick?: (park: FbPark, action: Action, after: FbPark) => void,
  options: PlayOptions = {},
): GameLog {
  const { stopAtRound, slipShare = 0, night, onDay } = options
  const roll = seeded(seed * 7919 + PLAYERS.indexOf(player) * 104729 + 1)
  let park = newFbPark(seed)
  const memo = newMemo()
  const phases: PhaseLog[] = []
  const days: DayReport[] = []
  const clicks: Action['type'][] = []
  let refused = 0
  let cut: FbPark | null = null
  const decide = PLAYER[player]
  /** The morning after, when the night is told; false when the game stops at the cut. */
  const morning = (): boolean => {
    if (!nightAhead(park)) return true
    cut ??= park
    if (!night) return false
    park = morningAfter(park, night(park))
    return true
  }
  for (let guard = 0; !park.over && guard < 80; guard++) {
    if (stopAtRound !== undefined && park.round >= stopAtRound) break
    let n = 0
    for (; n < MAX_CLICKS_PER_PHASE; n++) {
      const chosen = decide(park, memo)
      if (!chosen) break
      // 04 8.4: a part picked up on the project round's last day, with nothing staked, is the cut.
      if (PLACING.has(chosen.type) && pickUpCuts(park)) {
        park = (act(park, { type: 'pickUp' }) as { park: FbPark }).park
        clicks.push('pickUp')
        if (!morning()) break
        continue
      }
      const action = slipShare > 0 && roll() < slipShare ? slipOf(park, chosen, roll) : chosen
      const out = act(park, action)
      if (!out.ok) { refused++; break }
      onClick?.(park, action, out.park)
      clicks.push(action.type)
      const before = park
      park = out.park
      // R150: what he does with his animals beyond the rules; not a click of the phase's count.
      for (const touch of TOUCH[player](before, action, park)) {
        const done = act(park, touch)
        if (!done.ok) continue
        onClick?.(park, touch, done.park)
        clicks.push(touch.type)
        park = done.park
      }
      if (nightAhead(park) && !morning()) break
    }
    if (nightAhead(park)) break
    // A pen that mends by itself at the day's end is not a guest the player can still find (R128 (3)).
    const r = mendedReading(park)
    const unmet = r.counted < ROUNDS[park.round]!.guests
    const idle = unmet && n === 0
    const stuck = idle && sensibleClick(park) === null
    const noFit = stuck && !unlockedSpecies(park).some((s) => fitsAnywhere(park, s, false))
    const poor = stuck && !noFit
    phases.push({ round: park.round, day: park.day + 1, clicks: n, idle, stuck, noFit, poor, counted: r.counted, demand: ROUNDS[park.round]!.guests })
    const ran = runDay(park)
    onDay?.(park, ran.report)
    days.push(ran.report)
    park = ran.park
  }
  // A cut at the bell: the morning only records the night.
  morning()
  return { seed, player, park, phases, days, clicks, refused, cut }
}

/** The clicks that lift a part into the hand. */
const PLACING: ReadonlySet<Action['type']> = new Set(['pen', 'building', 'move', 'stake'])

/** The park when round `round` opens, before its first click (0 is Seed; 6 or more, the park at the cut, its night ahead). */
export const parkAtRound = (seed: number, player: PlayerName, round: number): FbPark => playGame(seed, player, undefined, { stopAtRound: round }).park

/** A small seeded generator (mulberry32): the same seed gives the same slips on every machine. */
function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * A person's slip on a placing click: the part turned one of the other three ways, or set down one
 * cell off, the first of those in a random order that the rules take. Other clicks, and a placing
 * click no slip of which the rules take, go as chosen.
 */
function slipOf(park: FbPark, action: Action, roll: () => number): Action {
  if (action.type !== 'pen' && action.type !== 'building' && action.type !== 'move') return action
  const turns = TURNS.filter((t) => t !== action.turn).map((turn) => ({ ...action, turn }))
  const x = xOf(action.corner)
  const nudged = [-1, 1, -W, W]
    .filter((d) => !(d === -1 && x === 0) && !(d === 1 && x === W - 1))
    .map((d) => ({ ...action, corner: action.corner + d }))
  const options: Action[] = [...turns, ...nudged]
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1))
    ;[options[i], options[j]] = [options[j]!, options[i]!]
  }
  return options.find((a) => act(park, a).ok) ?? action
}
