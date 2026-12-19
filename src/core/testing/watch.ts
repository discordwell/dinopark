/**
 * The first half watched as a player sees it: one scripted player clicks through the six rounds, the Ice
 * Age project and, when the night is told, the morning after to the bell and the park left open; at every
 * beat and before every click the eye (src/core/view/shown.ts) takes the frame the screen would draw.
 * The words check reads these frames (src/game/app/words.test.ts).
 */
import type { Action } from '../frontback/actions.ts'
import { pickUpCuts, nightAhead } from '../frontback/iceAge.ts'
import type { NightReport } from '../frontback/morning.ts'
import type { FbPark } from '../frontback/park.ts'
import { PLAYER, newMemo, type PlayerName } from '../frontback/players.ts'
import { flowAct, flowAnswer, flowMorning, flowRead, flowRunDay, flowStart, flowTick, parkOpen, type Flow } from '../view/fbFlow.ts'
import { FRESH_EYE, glimpse, type Eye, type Glimpse } from '../view/shown.ts'

/** Seconds a watched day moves the clock each tick (as the follower's, src/core/testing/fbPlay.ts). */
const TICK = 0.25
/** Clicks one build may take before the day is run anyway (as play.ts's MAX_CLICKS_PER_PHASE). */
const CLICKS_A_BUILD = 40
/** Days the open park runs after the last card, so its strip and its days are seen. */
const OPEN_DAYS = 2

const PLACING: ReadonlySet<Action['type']> = new Set(['pen', 'building', 'move', 'stake'])

export interface Watched {
  readonly seed: number
  readonly player: PlayerName
  readonly frames: readonly Glimpse[]
  /** The run reached the cut, and (with a night given) the morning and the bell. */
  readonly cut: boolean
  readonly bell: boolean
}

/**
 * `player` plays seed `seed` from the first letter; `night` tells the morning what the night did (without
 * it the watch ends at the cut). Every frame the screen would show between beats is taken once: a letter,
 * a verdict and the last card when they come up, the build before each click, each breakout's card, the
 * day's line, the open park's days.
 */
export function watchPlayer(seed: number, player: PlayerName, night?: (park: FbPark) => NightReport): Watched {
  const decide = PLAYER[player]
  const memo = newMemo()
  const frames: Glimpse[] = []
  let eye: Eye = FRESH_EYE
  let f: Flow = flowStart(seed)
  let clicks = 0
  let cut = false
  let openDays = 0
  const look = (next: Action | null = null): void => {
    const g = glimpse(f, eye, next)
    frames.push(g.glimpse)
    eye = g.eye
  }
  for (let moves = 0; moves < 20_000; moves++) {
    const b = f.beat
    if (b.kind === 'end') {
      cut = true
      look()
      const after = night && nightAhead(f.park) ? flowMorning(f, night(f.park)) : null
      if (!after) break
      f = after
      continue
    }
    if (b.kind === 'letter' || b.kind === 'verdict' || b.kind === 'last' || b.kind === 'landed') {
      look()
      f = flowRead(f)
      clicks = 0
      continue
    }
    if (b.kind === 'closing') {
      f = flowTick(f, TICK)
      continue
    }
    if (b.kind === 'day') {
      if (b.waiting) {
        look()
        f = flowAnswer(f, b.waiting.answers[0]!)
      } else {
        const t = flowTick(f, TICK)
        // The day's line comes with the tick that ends the day: seen once.
        f = t
        if (t.said) look()
      }
      continue
    }
    // The build.
    if (parkOpen(f.park)) {
      if (openDays >= OPEN_DAYS) {
        look()
        break
      }
      openDays++
    }
    let chosen = clicks < CLICKS_A_BUILD && !parkOpen(f.park) ? decide(f.park, memo) : null
    // 04 8.4: a part picked up on the project round's last day, with nothing staked, is the cut.
    if (chosen && PLACING.has(chosen.type) && pickUpCuts(f.park)) chosen = { type: 'pickUp' }
    // The build as it stands, then the part in hand (or the card opened) for the click.
    look()
    if (chosen) look(chosen)
    const acted = chosen ? flowAct(f, chosen) : null
    if (acted) {
      f = acted
      clicks++
      continue
    }
    f = flowRunDay(f)
    clicks = 0
    if (f.beat.kind === 'build') break
  }
  return { seed, player, frames, cut, bell: f.park.over }
}
