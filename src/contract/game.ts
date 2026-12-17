/**
 * The whole run as one discriminated union over the acts (rule 1). Each act has one advance
 * function in src/core/acts/; `advanceGame` in src/core/game.ts routes a GameInput to it by `act`.
 *
 *   seed --presentDemo--> demoDay --continue--> seed    (demo thrill below 3: rebuild the demo, r7)
 *                                 --continue--> build   (Series A paid)
 *   build --openPark--> operations --ringBell--> ipo
 *   ipo --continue--> breach   (public, or sold on the second miss, r59)
 *   ipo --continue--> build    (a miss: the bridge round, then three more operating days)
 *   breach --(ended)--> ending (terminal: no input is legal)
 *
 * The builder acts take discrete commands. Operations and the breach take one tick of input per
 * call, at 30 Hz. A pen walk (the demo walk, an inspection, the test ride) is a first-person
 * interlude inside the seed, build and operations acts: while one is active the act takes walk
 * ticks and refuses everything else.
 */
import type { Vec2 } from '../core/geom/vec2.ts'
import type { BreachEvent, BreachState, FirstPersonInput, Hit, PlayerState } from './breach.ts'
import type { BuilderCommand, Refusal } from './builder.ts'
import type { AlarmId, MemberId, PenId, Seed, SiteCell, Tick, ViewId } from './ids.ts'
import type { BreachLevel } from './level.ts'
import type { OperationsState, OpsRefusal, OpsTickInput } from './operations.ts'
import type { OpenPark, ParkState, PublicPark, Rounds, RiskRecord } from './park.ts'
import type { GateReport, IpoValuation } from './ratings.ts'

// ---------------------------------------------------------------- the pen walk

/**
 * The player in first person in the first half: walking into a pen, or standing on a deck for the
 * test ride. Nothing can hurt the player (r6, design only); the screen still warns (r5, r44).
 * An inspection ends when the player holds use at the gate after reaching the sweet spot.
 */
export interface PenWalk {
  readonly pen: PenId
  readonly purpose: 'demo' | 'inspect' | 'testRide'
  readonly tick: Tick
  readonly player: PlayerState
  readonly animal: { readonly at: Vec2; readonly facing: number; readonly moving: boolean }
  readonly gate: Vec2
  readonly sweetSpot: { readonly at: Vec2; readonly found: boolean }
  /** Present only when the pen has a defect; an inspection finds and fixes it (r42). */
  readonly defect: { readonly at: Vec2; readonly found: boolean } | null
}

// ---------------------------------------------------------------- the acts

interface ActBase {
  readonly version: 1
  readonly seed: Seed
}

export interface SeedAct extends ActBase {
  readonly act: 'seed'
  readonly park: ParkState
  readonly risk: RiskRecord
  readonly walk: PenWalk | null
  readonly demoWalked: boolean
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
  readonly risk: RiskRecord
  readonly result: DemoDayResult
}

export interface BuildAct extends ActBase {
  readonly act: 'build'
  readonly park: ParkState
  readonly risk: RiskRecord
  readonly round: 'seriesA' | 'bridge'
  readonly walk: PenWalk | null
}

export interface OperationsAct extends ActBase {
  readonly act: 'operations'
  readonly park: OpenPark
  readonly risk: RiskRecord
  readonly ops: OperationsState
  /** The test ride's first-person view while its day runs. */
  readonly walk: PenWalk | null
}

export type IpoOutcome = 'public' | 'bridge' | 'sold'

export interface IpoAct extends ActBase {
  readonly act: 'ipo'
  readonly park: PublicPark
  readonly risk: RiskRecord
  readonly valuation: IpoValuation
  /** Against the IPO gate; on a miss its two gaps are the board card (r59). */
  readonly report: GateReport
  readonly outcome: IpoOutcome
}

export interface BreachAct extends ActBase {
  readonly act: 'breach'
  readonly park: PublicPark
  readonly risk: RiskRecord
  readonly level: BreachLevel
  readonly breach: BreachState
}

/** The ending card (r94). The founder share is only its score line (R1). */
export interface EndingCard {
  readonly ending: 'contain' | 'escape'
  readonly valuationM: number
  readonly sold: boolean
  readonly sharePercent: number
  readonly fates: readonly { readonly member: MemberId; readonly name: string; readonly fate: 'survived' | 'died' | 'culled' | 'injured' }[]
  readonly hits: readonly Hit[]
  readonly reloads: number
  readonly breachSeconds: number
  /** Share of lethal hits with a cause (R14 target: over 0.8). */
  readonly causedShare: number
}

export interface EndingAct extends ActBase {
  readonly act: 'ending'
  readonly park: PublicPark
  readonly risk: RiskRecord
  readonly card: EndingCard
}

export type GameState = SeedAct | DemoDayAct | BuildAct | OperationsAct | IpoAct | BreachAct | EndingAct
export type ActName = GameState['act']

// ---------------------------------------------------------------- inputs

/** A builder act takes a command, or a walk tick while a pen walk is active. */
export type BuilderInput =
  | { readonly kind: 'command'; readonly command: BuilderCommand }
  | { readonly kind: 'walk'; readonly input: FirstPersonInput }

/** Operations takes a console tick, or a walk tick during the test ride (the day still runs). */
export type OperationsInput =
  | { readonly kind: 'tick'; readonly input: OpsTickInput }
  | { readonly kind: 'walk'; readonly input: FirstPersonInput }

export type GameInput =
  | { readonly act: 'seed'; readonly input: BuilderInput }
  | { readonly act: 'demoDay'; readonly input: { readonly kind: 'continue' } }
  | { readonly act: 'build'; readonly input: BuilderInput }
  | { readonly act: 'operations'; readonly input: OperationsInput }
  | { readonly act: 'ipo'; readonly input: { readonly kind: 'continue' } }
  | { readonly act: 'breach'; readonly input: FirstPersonInput }

/** The input type for one act. */
export type InputOf<A extends ActName> = Extract<GameInput, { readonly act: A }>['input']

// ---------------------------------------------------------------- results and events

export type BuilderEvent =
  | { readonly kind: 'placed'; readonly command: BuilderCommand['kind']; readonly costM: number }
  | { readonly kind: 'removed'; readonly refundM: number }
  | { readonly kind: 'walkStarted'; readonly pen: PenId; readonly purpose: PenWalk['purpose'] }
  | { readonly kind: 'walkFound'; readonly what: 'sweetSpot' | 'defect' }
  | { readonly kind: 'walkEnded'; readonly pen: PenId }
  | { readonly kind: 'riskTaken'; readonly points: number; readonly member: MemberId }

export type OpsEvent =
  | { readonly kind: 'siren'; readonly alarm: AlarmId; readonly pen: PenId }
  | { readonly kind: 'dispatched'; readonly alarm: AlarmId; readonly station: SiteCell; readonly rounds: Rounds }
  | { readonly kind: 'arrived'; readonly alarm: AlarmId }
  | { readonly kind: 'guestsHurt'; readonly alarm: AlarmId; readonly at: ViewId }
  | { readonly kind: 'resolved'; readonly alarm: AlarmId; readonly rounds: Rounds }
  | { readonly kind: 'keepersCaught'; readonly pen: PenId }
  | { readonly kind: 'memberInjured'; readonly member: MemberId }
  | { readonly kind: 'dayStarted'; readonly day: number }
  | { readonly kind: 'dayEnded'; readonly day: number }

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
export type Advance =
  | { readonly ok: true; readonly state: GameState; readonly events: readonly GameEvent[] }
  | { readonly ok: false; readonly state: GameState; readonly refusal: GameRefusal }

/** For the property "no act lacks a legal input until the run ends". */
export type LegalInputs =
  | { readonly ended: true }
  | { readonly ended: false; readonly inputs: readonly [GameInput, ...GameInput[]] }

export type { BreachState, BreachLevel }
