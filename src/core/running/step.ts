/** The zoo's clock (R245): one tick of everything, and the run's log, from which the same zoo is made again. */
import { RUN_EDITION, RUN_LETTERS, RUN_ROUNDS } from '../data/running.ts'
import * as RUNNING from '../data/running.ts'
import type { Action } from '../frontback/actions.ts'
import type { NightReport } from '../frontback/morning.ts'
import { N, newFbPark, type FbPark } from '../frontback/park.ts'
import { FB_RULES_STAMP, stampOf } from '../frontback/stamp.ts'
import { DAY_TICKS } from './clock.ts'
import { arrivals, drawTick, walkTick } from './guests.ts'
import { keepersTick } from './keepers.ts'
import { actNow, checkMet, datesTick, endEscape, escapesTick, moveAway, morningNow, payLobby } from './rounds.ts'
import { emptyDay, type Result, type Run } from './state.ts'

export interface RunStart {
  readonly seed: number
  /** The round whose letter is the closure's instead (the zoo, then the island); null: the six rounds and their night. */
  readonly endsAt: number | null
  /** A park built elsewhere, already in its round (the test door's). */
  readonly park?: FbPark
}

export function startRun(start: RunStart): Run {
  const park = start.park ?? { ...newFbPark(start.seed), cashM: RUN_ROUNDS[0]!.grantM, deadline: RUN_ROUNDS[0]!.days }
  // A park built elsewhere opens on the morning of its own day, with its round's days before it.
  const tick = park.day * DAY_TICKS
  return {
    seed: start.seed, endsAt: start.endsAt, tick,
    park: start.park ? { ...park, deadline: park.over ? park.deadline : Math.max(park.deadline, park.day + RUN_ROUNDS[Math.min(park.round, RUN_ROUNDS.length - 1)]!.days) } : park,
    flowM: 0, stage: 'rounds', move: null, parties: [], nextParty: 0, owed: 0, draw: new Map(), shut: new Map(), keepers: [], nextKeeper: 0,
    today: emptyDay(park.day + 1), past: [], passed: new Uint16Array(N), escape: null, escapes: 0, lastEscapeDay: -1,
    firstEscapeOn: null, letterAt: start.park ? null : RUN_LETTERS.postTicks, openedOn: park.day + 1, cut: false, events: [], told: 0,
  }
}
/** Whether the clock moves: not while an animal is out, nor once the night is ahead or the zoo is left. */
export const runs = (run: Run): boolean => run.escape === null && !run.cut && run.stage !== 'moved'

export function tickRun(run: Run): void {
  if (!runs(run)) return
  run.tick++
  datesTick(run)
  if (run.cut || run.stage === 'moved') return
  for (const [pen, until] of run.shut) if (run.tick >= until) run.shut.delete(pen)
  drawTick(run)
  arrivals(run)
  walkTick(run)
  keepersTick(run)
  checkMet(run)
  if (!run.cut) escapesTick(run)
}

// ---------------------------------------------------------------- the log

/** What the player did, at the tick it was done. Pausing and the speeds are not rules and are not kept. */
export type Entry = { readonly tick: number } & (
  | { readonly kind: 'act'; readonly action: Action }
  | { readonly kind: 'result'; readonly result: Result }
  | { readonly kind: 'lobby' }
  | { readonly kind: 'move' }
  | { readonly kind: 'night'; readonly report: NightReport }
)

export interface RunLog {
  readonly seed: number
  readonly endsAt: number | null
  readonly entries: readonly Entry[]
  /** The tick the run stood at. */
  readonly tick: number
}

/** Takes one entry at the run's tick; false when the rules refuse it. */
export function enter(run: Run, e: Entry): boolean {
  switch (e.kind) {
    case 'act': return actNow(run, e.action).ok
    case 'result': return endEscape(run, e.result)
    case 'lobby': return payLobby(run)
    case 'move': return moveAway(run)
    case 'night': return morningNow(run, e.report)
  }
}

/** The run a log leaves: every tick run again, each entry at its own. */
export function replay(log: RunLog, start: RunStart = { seed: log.seed, endsAt: log.endsAt }): Run {
  const run = startRun(start)
  for (const e of log.entries) {
    while (run.tick < e.tick && runs(run)) tickRun(run)
    enter(run, e)
  }
  while (run.tick < log.tick && runs(run)) tickRun(run)
  return run
}

/** The rules a log was made under: the builder's tables and this clock's. */
export const RUN_RULES_STAMP = `${FB_RULES_STAMP}.${RUN_EDITION}.${stampOf(RUNNING)}`
