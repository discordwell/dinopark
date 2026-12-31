/** The zoo's clock (R245): one tick of everything, and the run's log, from which the same zoo is made again. */
import { RUN_EDITION, RUN_ESCAPE, RUN_LETTERS, RUN_ROUNDS, RUN_START_M } from '../data/running.ts'
import * as RUNNING from '../data/running.ts'
import * as SCENERY_TABLES from '../data/scenery.ts'
import { SHED } from '../data/scenery.ts'
import type { Action } from '../frontback/actions.ts'
import type { Fight } from '../control/escape.ts'
import type { EscapeResult } from '../control/result.ts'
import type { Case, CaseKind } from '../control/state.ts'
import { nightAhead } from '../frontback/iceAge.ts'
import type { NightReport } from '../frontback/morning.ts'
import { N, newFbPark, type FbPark } from '../frontback/park.ts'
import { FB_RULES_STAMP, stampOf } from '../frontback/stamp.ts'
import { takeBack } from './back.ts'
import { MONTH_TICKS } from './clock.ts'
import { arrivals, drawTick, walkTick } from './guests.ts'
import { keepersTick } from './keepers.ts'
import { rideTick } from './ride.ts'
import { breakOut, closesForStorm, endEscape, unrestTick } from './escapes.ts'
import { pageOf } from './firstPage.ts'
import { answerFurther } from './further.ts'
import { answerOffer, answerWaiting, sayGoodbye } from './offers.ts'
import { actNow, checkMet, datesTick, moveAway, morningNow, openLetter, payLobby, turnBack } from './rounds.ts'
import { putOn, type EveningAsked } from './evening.ts'
import { callOffLastDay, nameLastDay, type LastDayAsked } from './lastDay.ts'
import { emptyDay, type Run } from './state.ts'

export interface RunStart {
  readonly seed: number
  /** The round whose letter is the closure's instead (the zoo, then the island); null: the six rounds and their night. */
  readonly endsAt: number | null
  /** A park built elsewhere, already in its round, or at its cut with its night ahead (the test door's). */
  readonly park?: FbPark
}

export function startRun(start: RunStart): Run {
  const park: FbPark = { ...(start.park ?? { ...newFbPark(start.seed), cashM: RUN_START_M, deadline: RUN_ROUNDS[0]!.months, shed: SHED.first }), sightlines: true }
  // A park built elsewhere opens as its own month begins, with its round's months before it.
  const tick = park.day * MONTH_TICKS
  return {
    seed: start.seed, endsAt: start.endsAt, tick, offers: null,
    park: start.park ? { ...park, deadline: park.over ? park.deadline : Math.max(park.deadline, park.day + RUN_ROUNDS[Math.min(park.round, RUN_ROUNDS.length - 1)]!.months) } : park,
    flowM: 0, stage: 'rounds', move: null, parties: [], nextParty: 0, owed: 0, thrills: 0, draw: new Map(), shut: new Map(), keepers: [], nextKeeper: 0,
    came: 0, cameAt: new Uint16Array(MONTH_TICKS), today: emptyDay(park.day + 1), past: [], passed: new Uint16Array(N), used: new Map(), escape: null, met: [], unrest: new Map(), lastOut: -1, lastOver: tick,
    firstEscapeOn: null, talk: null, offer: null, offered: [], sales: [], fame: new Map(), campers: -1, goodbye: null, letterAt: start.park ? null : RUN_LETTERS.firstTicks, sealed: null, openedOn: park.day + 1, cut: nightAhead(park), events: [], told: 0,
  }
}
/** Whether the clock moves: not while an animal is out (but for the moment people run from it), nor once the night is ahead or the zoo is left. */
export const runs = (run: Run): boolean => (run.escape === null || run.tick < run.escape.tick + RUN_ESCAPE.beforeTicks) && !run.cut && run.stage !== 'moved'

export function tickRun(run: Run): void {
  if (!runs(run)) return
  run.tick++
  datesTick(run)
  if (run.cut || run.stage === 'moved') return
  for (const [pen, until] of run.shut) if (run.tick >= until) run.shut.delete(pen)
  unrestTick(run)
  drawTick(run)
  arrivals(run)
  rideTick(run)
  walkTick(run)
  keepersTick(run)
  checkMet(run)
}

// ---------------------------------------------------------------- the log

/** What the player did, at the tick it was done. Pausing and the speeds are not rules and are not kept. */
export type Entry = { readonly tick: number } & (
  /** `with`: done at the same press as the act before: they are taken back together (back.ts). */
  | { readonly kind: 'act'; readonly action: Action; readonly with?: true }
  /** The last thing he did today taken back (back.ts, D319). */
  | { readonly kind: 'back' }
  /** An animal got out (escapes.ts dueEscape: when it does is asked in the player's own seconds, so it is kept here). */
  | { readonly kind: 'out'; readonly case: Case }
  /** One tried its electric fence, and it held (escapes.ts). */
  | { readonly kind: 'held'; readonly pen: number; readonly case: CaseKind }
  /** What it came to on the control screen: never the orders, so a rule of that screen changed later never changes a day already played (R250). */
  | { readonly kind: 'result'; readonly result: EscapeResult }
  /** The letter that lies there, opened (R308). */
  | { readonly kind: 'open' }
  /** The party whose ask he met before its day asked to come and look, or its money taken after all (further.ts, R406). */
  | { readonly kind: 'further'; readonly go: boolean }
  /** Whom the town's paper has on its first page tomorrow, and his line under it (firstPage.ts, R411). */
  | { readonly kind: 'page'; readonly pen: number; readonly line: string }
  | { readonly kind: 'lobby' }
  /** The zoo closed for the storm that is told, or open again (storm.ts). */
  | { readonly kind: 'storm'; readonly shut: boolean }
  /** The closing year's month: its offer taken or let go, and the town told goodbye (offers.ts). */
  /** `waits`: not this month's, but the one of that month, which waits yet. */
  | { readonly kind: 'offer'; readonly take: boolean; readonly waits?: number }
  | { readonly kind: 'goodbye' }
  /** A night by lamplight put on (evening.ts). */
  | ({ readonly kind: 'evening' } & EveningAsked)
  /** The town's last day named, or named anew; and called off (lastDay.ts). */
  | ({ readonly kind: 'lastDay' } & LastDayAsked)
  | { readonly kind: 'noLastDay' }
  | { readonly kind: 'move' }
  /** Turned round on the farewell page (D80). */
  | { readonly kind: 'stay' }
  | { readonly kind: 'night'; readonly report: NightReport }
)

export interface RunLog {
  readonly seed: number
  readonly endsAt: number | null
  readonly entries: readonly Entry[]
  /** The tick the run stood at. */
  readonly tick: number
  /** The escape on the control screen, left in the middle of it. */
  readonly fight?: Fight
}

/** Takes one entry at the run's tick; false when the rules refuse it. */
export function enter(run: Run, e: Entry): boolean {
  switch (e.kind) {
    case 'act': return actNow(run, e.action, e.with).ok
    case 'back': return takeBack(run)
    case 'out': return breakOut(run, e.case)
    case 'held': return true
    case 'result': return endEscape(run, e.result)
    case 'open': return openLetter(run)
    case 'further': return answerFurther(run, e.go)
    case 'page': return pageOf(run, e.pen, e.line)
    case 'lobby': return payLobby(run)
    case 'storm': return closesForStorm(run, e.shut)
    case 'offer': return e.waits === undefined ? answerOffer(run, e.take) : answerWaiting(run, e.waits, e.take)
    case 'goodbye': return sayGoodbye(run)
    case 'evening': return putOn(run, { pen: e.pen, ride: e.ride, ahead: e.ahead })
    case 'lastDay': return nameLastDay(run, e)
    case 'noLastDay': return callOffLastDay(run)
    case 'move': return moveAway(run)
    case 'stay': return turnBack(run)
    case 'night': return morningNow(run, e.report)
  }
}

/** The run a log leaves: every tick run again, each entry at its own. `refused` hears of each the rules do not take: under those it was made by there is none. */
export function replay(log: RunLog, start: RunStart = { seed: log.seed, endsAt: log.endsAt }, refused?: (e: Entry, run: Run) => void): Run {
  const run = startRun(start)
  for (const e of log.entries) {
    while (run.tick < e.tick && runs(run)) tickRun(run)
    if (!enter(run, e)) refused?.(e, run)
  }
  while (run.tick < log.tick && runs(run)) tickRun(run)
  return run
}

/** The rules a log was made under: the builder's tables, this clock's and the scenery's. */
export const RUN_RULES_STAMP = `${FB_RULES_STAMP}.${RUN_EDITION}.${stampOf(RUNNING)}.${stampOf(SCENERY_TABLES)}`
