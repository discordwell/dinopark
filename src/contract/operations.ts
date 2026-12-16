/**
 * The operations act: console days in real time at 30 Hz. The park opens, small breaches happen,
 * and the player sends teams from stations with stun or lethal rounds (R9: a small live map).
 * Between incidents the player may tune the park with builder commands and take the test ride.
 */
import type { BuilderCommand } from './builder.ts'
import type { IncidentId, MemberId, PenId, StationId, TeamId, Tick, ViewingPointId } from './ids.ts'
import type { Rounds } from './park.ts'

/** A point on the console map in site cells (fractional), x east and y south. */
export interface MapPoint {
  readonly x: number
  readonly y: number
}

export type IncidentPhase =
  /** Loose and waiting for a dispatch. Guests may be hurt every tick it waits. */
  | { readonly phase: 'loose' }
  | { readonly phase: 'responding'; readonly team: TeamId; readonly rounds: Rounds }
  | { readonly phase: 'resolved'; readonly killed: boolean; readonly stunned: boolean }

export interface Incident {
  readonly id: IncidentId
  readonly pen: PenId
  readonly startedTick: Tick
  readonly at: MapPoint
  readonly state: IncidentPhase
  readonly guestsHurt: number
  readonly hurtAt: ViewingPointId | null
}

export interface Team {
  readonly id: TeamId
  readonly station: StationId
  readonly members: readonly MemberId[]
  readonly rounds: Rounds
  readonly incident: IncidentId
  /** The cells the team drives, along the walk and service roads, and how far along it is. */
  readonly route: readonly MapPoint[]
  readonly progressCells: number
}

export type OpsSpeed = 0 | 1 | 2 | 4

export interface OperationsState {
  /** 1-based. The act runs OPERATIONS.days days, or OPERATIONS.bridgeDays after a bridge round. */
  readonly day: number
  readonly daysPlanned: number
  readonly tickInDay: Tick
  readonly speed: OpsSpeed
  readonly incidents: readonly Incident[]
  readonly teams: readonly Team[]
  /** Breaches rolled for today that have not started yet, by tick in the day. */
  readonly scheduled: readonly { readonly tick: Tick; readonly pen: PenId }[]
  readonly testRideTaken: boolean
}

/** What the player does at the console. One per tick at most; most ticks carry none. */
export type ConsoleCommand =
  | { readonly kind: 'dispatch'; readonly incident: IncidentId; readonly station: StationId; readonly rounds: Rounds }
  | { readonly kind: 'setSpeed'; readonly speed: OpsSpeed }
  /** A builder command between incidents (moving a viewing point, a fence upgrade). Refused while an incident is live. */
  | { readonly kind: 'tune'; readonly command: BuilderCommand }
  /** Stand on a feeding deck while the walk runs (a risky act). */
  | { readonly kind: 'testRide'; readonly deck: ViewingPointId; readonly member: MemberId }
  /** After the last day: ring the IPO bell. */
  | { readonly kind: 'ringBell' }

export interface OpsTickInput {
  readonly command: ConsoleCommand | null
}

/**
 * Standing orders for the scripted player only (R9): how it answers every incident without a
 * person. `ordersToCommands` turns them into this tick's console command.
 */
export interface StandingOrders {
  readonly rounds: Rounds | 'stunHerbivoresOnly'
  readonly station: 'nearest'
  readonly tune: readonly BuilderCommand[]
  readonly testRide: boolean
}

export type OpsRefusal =
  | { readonly code: 'noSuchIncident'; readonly incident: IncidentId }
  | { readonly code: 'alreadyResponding'; readonly incident: IncidentId }
  | { readonly code: 'stationBusy'; readonly station: StationId }
  | { readonly code: 'incidentLive' }
  | { readonly code: 'daysLeft'; readonly days: number }
  | { readonly code: 'testRideTaken' }
  | { readonly code: 'notADeck'; readonly view: ViewingPointId }
