/**
 * The scripted builders (frontback/players.ts) on the running clock at a person's pace: they read a letter before
 * they build to it, take their time over each click, and wait for the money while the zoo earns it. What a player
 * meets on the clock is measured with them (tools/play/running.ts); the same seed, builder and pace give the same game.
 */
import { RUN_CLOCK } from '../data/running.ts'
import { createRng } from '../rng.ts'
import type { Action } from '../frontback/actions.ts'
import type { FbPark } from '../frontback/park.ts'
import { PLAYER, TOUCH, newMemo, type PlayerName } from '../frontback/players.ts'
import { moreDraw } from './advice.ts'
import { answersNow, askOf, resultOf } from './rounds.ts'
import { drawsOf } from './sights.ts'
import { enter, runs, startRun, tickRun, type Entry } from './step.ts'
import { cashOf, type Run } from './state.ts'

export interface Pace {
  /** Seconds a person takes over a click, at least and at most; the choice is made when they are up. */
  readonly click: readonly [number, number]
  /** Seconds a letter is read before the first click it asks for. */
  readonly letter: number
  /** Seconds between looks at whether the money is there yet, when there was nothing to do. */
  readonly look: number
}
/** Strangers on the day by the button took 10 to 30 seconds over a click (docs/play); on a clock a person is quicker. [guess] */
export const PERSON: Pace = { click: [9, 24], letter: 8, look: 4 }

export interface Played {
  readonly run: Run
  readonly entries: readonly Entry[]
  /** Seconds at the first speed at which each click was made. */
  readonly clicks: readonly { readonly at: number; readonly action: Action }[]
}

export interface PlayRunning {
  readonly endsAt?: number | null
  readonly pace?: Pace
  /** Stop at the news of the closure, or after this many days. */
  readonly days?: number
  /** Hears each tick, for the measures. */
  readonly onTick?: (run: Run) => void
}

export function playRunning(seed: number, player: PlayerName, options: PlayRunning = {}): Played {
  const { endsAt = 3, pace = PERSON, days = 30, onTick } = options
  const run = startRun({ seed, endsAt })
  const entries: Entry[] = []
  const clicks: { at: number; action: Action }[] = []
  const memo = newMemo()
  const rng = createRng(seed).fork(`pace:${player}`)
  const S = RUN_CLOCK.ticksASecond
  const decide = PLAYER[player]
  let due = pace.letter * S
  let letters = 0
  const enterNow = (e: Entry): boolean => {
    const ok = enter(run, e)
    if (ok) entries.push(e)
    return ok
  }
  while (run.park.day < days && run.stage === 'rounds' && !run.cut) {
    if (run.escape) {
      enterNow({ tick: run.tick, kind: 'result', result: resultOf(run.escape.pen, answersNow(run)[0]!) })
      continue
    }
    if (run.park.round !== letters) {
      letters = run.park.round
      due = Math.max(due, run.tick + pace.letter * S)
    }
    if (run.tick >= due) {
      const park: FbPark = { ...run.park, cashM: cashOf(run) }
      // Nothing he would do, and the day still short of the ask: what the walk kept away is made up for.
      const ask = askOf(run)
      const action = decide(park, memo) ?? (ask !== null && drawsOf(park) < ask ? moreDraw(park)?.action ?? null : null)
      if (action && enterNow({ tick: run.tick, kind: 'act', action })) {
        clicks.push({ at: run.tick / S, action })
        for (const touch of TOUCH[player](park, action, run.park)) enterNow({ tick: run.tick, kind: 'act', action: touch })
        due = run.tick + Math.round((pace.click[0] + rng.next() * (pace.click[1] - pace.click[0])) * S)
      } else due = run.tick + pace.look * S
    }
    if (!runs(run)) break
    tickRun(run)
    onTick?.(run)
  }
  return { run, entries, clicks }
}
