/**
 * The whole run as one discriminated union over the acts. Each act has one advance function in
 * src/core/acts/; `advanceGame` in src/core/game.ts routes a GameInput to it by `act`.
 *
 *   seed --presentDemo--> demoDay --continue--> seed   (demo thrill below the gate: rebuild the demo)
 *                                 --continue--> build  (Series A paid)
 *   build --openPark--> operations --ringBell--> ipo
 *   ipo --continue--> breach        (the park went public, or was sold on the second miss)
 *   ipo --continue--> build         (first miss: the bridge round, then operations for the bridge days)
 *   breach --(over)--> ending       (terminal: no input is legal)
 *
 * The builder acts take discrete commands. Operations and the breach take one tick of input per
 * call, at 30 Hz. A pen walk (the demo walk or an inspection) is a real-time interlude inside the
 * seed and build acts: while one is active those acts take walk ticks and refuse commands.
 */
import type { Vec2 } from '../core/geom/vec2.ts'
import type { BreachDeath, BreachEvent, BreachState, EndingKind, FirstPersonInput, PlayerBody } from './breach.ts'
import type { BuilderCommand, Refusal } from './builder.ts'
import type { IncidentId, MemberId, PenId, Seed, StationId, Tick, ViewingPointId } from './ids.ts'
import type { BreachLevel } from './level.ts'
import type { OperationsState, OpsRefusal, OpsTickInput } from './operations.ts'
import type { OpenPark, ParkState } from './park.ts'
import type { GateReport, IpoValuation } from './ratings.ts'

// ---------------------------------------------------------------- the pen walk

/**
 * Walking into a pen in first person. Nothing in the first half can hurt the player; the screen
 * still warns that it is dangerous (R2). The walk ends when the player interacts at the gate.
 */
export interface PenWalk {
  readonly pen: PenId
  readonly purpose: 'demo' | 'inspect'
  readonly tick: Tick
  readonly player: PlayerBody
  readonly animal: { readonly at: Vec2; readonly facing: number; readonly moving: boolean }
  /** The gate, where the walk began and where interacting ends it. */
  readonly gate: Vec2
  readonly sweetSpot: { readonly at: Vec2; readonly found: boolean }
  /** Present only if the pen has a defect; found by walking to it. */
  readonly defect: { readonly at: Vec2; readonly found: boolean } | null
}

// ---------------------------------------------------------------- the acts

interface ActBase {
  readonly version: 1
  readonly seed: Seed
}

/** The seed round: the visitor center, the lab and one demo pen with a starter species, and one walk into it. */
export interface SeedAct extends ActBase {
  readonly act: 'seed'
  readonly park: ParkState
  readonly walk: PenWalk | null
  readonly demoAttempts: number
}

export interface DemoDayResult {
  readonly demoThrill: number
  readonly gate: number
  readonly passed: boolean
  /** Paid when `passed`; zero otherwise. */
  readonly seriesAM: number
}

export interface DemoDayAct extends ActBase {
  readonly act: 'demoDay'
  readonly park: ParkState
  readonly result: DemoDayResult
}

export interface BuildAct extends ActBase {
  readonly act: 'build'
  readonly park: ParkState
  readonly round: 'seriesA' | 'bridge'
  readonly walk: PenWalk | null
}

export interface OperationsAct extends ActBase {
  readonly act: 'operations'
  readonly park: OpenPark
  readonly round: 'seriesA' | 'bridge'
  readonly ops: OperationsState
}

export type IpoOutcome = 'public' | 'bridge' | 'sold'

export interface IpoAct extends ActBase {
  readonly act: 'ipo'
  readonly park: OpenPark
  readonly valuation: IpoValuation
  /** Against the IPO gate; its two gaps are the board's card (rule: the bridge round). */
  readonly report: GateReport
  readonly outcome: IpoOutcome
}

export interface BreachAct extends ActBase {
  readonly act: 'breach'
  readonly park: OpenPark
  readonly level: BreachLevel
  readonly breach: BreachState
}

/** The ending card. The founder share is only the score line (R1). */
export interface EndingCard {
  readonly ending: EndingKind
  readonly valuationM: number
  readonly sold: boolean
  readonly founderSharePercent: number
  readonly keptM: number
  readonly deaths: readonly BreachDeath[]
  readonly survivors: readonly MemberId[]
  readonly reloads: number
  readonly breachMinutes: number
  /** Share of deaths with a builder cause other than `none` (R14). */
  readonly causedShare: number
}

export interface EndingAct extends ActBase {
  readonly act: 'ending'
  readonly park: OpenPark
  readonly card: EndingCard
}

export type GameState = SeedAct | DemoDayAct | BuildAct | OperationsAct | IpoAct | BreachAct | EndingAct
export type ActName = GameState['act']

// ---------------------------------------------------------------- inputs

/** A builder act takes a command, or a walk tick while a pen walk is active. */
export type BuilderInput =
  | { readonly kind: 'command'; readonly command: BuilderCommand }
  | { readonly kind: 'walk'; readonly input: FirstPersonInput }

export type GameInput =
  | { readonly act: 'seed'; readonly input: BuilderInput }
  | { readonly act: 'demoDay'; readonly input: { readonly kind: 'continue' } }
  | { readonly act: 'build'; readonly input: BuilderInput }
  | { readonly act: 'operations'; readonly input: OpsTickInput }
  | { readonly act: 'ipo'; readonly input: { readonly kind: 'continue' } }
  | { readonly act: 'breach'; readonly input: FirstPersonInput }

/** The input type for one act. */
export type InputOf<A extends ActName> = Extract<GameInput, { readonly act: A }>['input']

// ---------------------------------------------------------------- results and events

export type BuilderEvent =
  | { readonly kind: 'placed'; readonly command: BuilderCommand['kind']; readonly costM: number }
  | { readonly kind: 'removed'; readonly refundM: number }
  | { readonly kind: 'walkStarted'; readonly pen: PenId }
  | { readonly kind: 'walkFound'; readonly what: 'sweetSpot' | 'defect' }
  | { readonly kind: 'walkEnded'; readonly pen: PenId }
  | { readonly kind: 'riskTaken'; readonly points: number }

export type OpsEvent =
  | { readonly kind: 'siren'; readonly incident: IncidentId; readonly pen: PenId }
  | { readonly kind: 'dispatched'; readonly incident: IncidentId; readonly station: StationId }
  | { readonly kind: 'arrived'; readonly incident: IncidentId }
  | { readonly kind: 'guestsHurt'; readonly incident: IncidentId; readonly count: number; readonly at: ViewingPointId | null }
  | { readonly kind: 'resolved'; readonly incident: IncidentId; readonly killed: boolean; readonly stunned: boolean }
  | { readonly kind: 'memberInjured'; readonly member: MemberId }
  | { readonly kind: 'dayEnded'; readonly day: number }
  | { readonly kind: 'tuned'; readonly command: BuilderCommand['kind'] }

export type GameEvent =
  | BuilderEvent
  | OpsEvent
  | BreachEvent
  | { readonly kind: 'actChanged'; readonly from: ActName; readonly to: ActName }

export type GameRefusal =
  | Refusal
  | OpsRefusal
  | { readonly code: 'wrongAct'; readonly expected: ActName; readonly got: ActName }
  | { readonly code: 'walkActive' }
  | { readonly code: 'noWalk' }
  | { readonly code: 'ended' }

/** What one advance returns. A refused input leaves the state as it was. */
export type Advance<S extends GameState = GameState> =
  | { readonly ok: true; readonly state: S | GameState; readonly events: readonly GameEvent[] }
  | { readonly ok: false; readonly state: S; readonly refusal: GameRefusal }

/** For the "no act lacks a legal input until the run ends" property. */
export type LegalInputs =
  | { readonly ended: true }
  | { readonly ended: false; readonly inputs: readonly [GameInput, ...GameInput[]] }
