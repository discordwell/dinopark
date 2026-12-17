/**
 * The operations act (rules 46 to 56, R8, R9): console days in real time at 30 Hz. Each day is
 * 30 seconds of sped-up guests; small breaches sound an alarm, and the player sends a station's
 * team with stun or lethal rounds and watches it walk there on a small live map. Between days the
 * player may rebuild at full price and choose the test ride for the next day.
 */
import type { BuilderCommand, Refusal } from './builder.ts'
import type { AlarmId, MemberId, PenId, SiteCell, Tick, ViewId } from './ids.ts'
import type { Rounds } from './park.ts'

export interface Team {
  readonly station: SiteCell
  readonly rounds: Rounds
  /** r55: the detail member who goes along to stun a strength-3 animal, or null. */
  readonly member: MemberId | null
  /** The cells the team walks along paths and service roads, station first, at one cell a second (r49). */
  readonly route: readonly SiteCell[]
  readonly progressCells: number
}

export type AlarmState =
  /** Waiting for a dispatch. */
  | { readonly phase: 'loose' }
  | { readonly phase: 'responding'; readonly team: Team }
  | { readonly phase: 'resolved'; readonly guestsHurt: boolean }

/** One small breach on the console. Resolved alarms are written to `park.operations.events`. */
export interface Alarm {
  readonly id: AlarmId
  readonly pen: PenId
  readonly day: number
  readonly startedTick: Tick
  readonly state: AlarmState
}

export type OpsPhase =
  | { readonly phase: 'day'; readonly tickInDay: Tick }
  /** The day ended. Rebuild, pick the test ride, then start the next day or ring the bell. */
  | { readonly phase: 'betweenDays' }

export type OpsSpeed = 0 | 1 | 2

export interface OperationsState {
  /** The current or last day: 1 to 6, or 7 to 9 after a bridge round. */
  readonly day: number
  readonly lastDay: number
  readonly phase: OpsPhase
  readonly speed: OpsSpeed
  readonly alarms: readonly Alarm[]
  /** Today's breaches, rolled at the start of the day (r47, r48), by tick in the day. */
  readonly schedule: readonly { readonly tick: Tick; readonly pen: PenId }[]
  /** Breaches that reached the console so far; after the fourth, keepers catch the rest (r48). */
  readonly consoleBreaches: number
  /** Pens killed by a lethal response wait for a replacement the next day (r52). */
  readonly replacing: readonly PenId[]
  /** The test ride chosen for a day (r43). */
  readonly testRide: { readonly deck: ViewId; readonly spotter: MemberId; readonly day: number } | null
  /** R68: what the last day came to, from its end until the next day starts; null before the first. */
  readonly report?: DayReport | null
}

/**
 * R68: a day's one line and one number, tied to a cell: guests hurt, a breach the team answered, a
 * pen that nearly got out, or the moment guests loved and what the gate took in.
 */
export interface DayReport {
  readonly day: number
  readonly kind: 'hurt' | 'caught' | 'nearMiss' | 'loved'
  readonly line: string
  /** Where it happened: the viewing point, or the pen's gate. */
  readonly cell: SiteCell
  readonly moved: { readonly label: string; readonly value: number; readonly unit: 'percent' | 'seconds' | 'dollars' }
}

/** What the player does at the console. One per tick at most; most ticks carry none. */
export type ConsoleCommand =
  | { readonly kind: 'dispatch'; readonly alarm: AlarmId; readonly station: SiteCell; readonly rounds: Rounds }
  | { readonly kind: 'setSpeed'; readonly speed: OpsSpeed }
  /** r56: between days only. */
  | { readonly kind: 'rebuild'; readonly command: BuilderCommand }
  /** r43, r44: between days, for the next day; once per run. A risky act naming its spotter. */
  | { readonly kind: 'testRide'; readonly deck: ViewId; readonly spotter: MemberId }
  | { readonly kind: 'startDay' }
  /** After the last day: ring the IPO bell. */
  | { readonly kind: 'ringBell' }

export interface OpsTickInput {
  readonly command: ConsoleCommand | null
}

/**
 * Standing orders, for the scripted player only (R9): how it answers every alarm without a person.
 * `ordersToCommand(act, orders)` turns them into this tick's console command.
 */
export interface StandingOrders {
  readonly rounds: Rounds | 'stunUnlessStrength3'
  readonly station: 'nearest'
  readonly rebuild: readonly BuilderCommand[]
  readonly testRide: { readonly day: number; readonly spotter: MemberId } | null
}

export type OpsRefusal =
  | { readonly code: 'noSuchAlarm'; readonly alarm: AlarmId }
  | { readonly code: 'alreadyAnswered'; readonly alarm: AlarmId }
  | { readonly code: 'notAStation'; readonly cell: SiteCell }
  | { readonly code: 'stationBusy'; readonly station: SiteCell }
  | { readonly code: 'dayRunning' }
  | { readonly code: 'notBetweenDays' }
  | { readonly code: 'daysLeft'; readonly days: number }
  | { readonly code: 'noDaysLeft' }
  | { readonly code: 'testRideTaken' }
  | { readonly code: 'notADeck'; readonly view: ViewId }
  | { readonly code: 'rebuild'; readonly refusal: Refusal }
