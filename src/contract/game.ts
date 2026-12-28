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
 * call, at 30 Hz. Until the breach the player has no body (R31): the risky acts are choices that
 * resolve at once (R33).
 */
import type { BreachEvent, BreachState, FirstPersonInput, Hit } from './breach.ts'
import type { BuilderCommand, Refusal } from './builder.ts'
import type { AlarmId, MemberId, PenId, Seed, SiteCell, Tick, ViewId } from './ids.ts'
import type { BreachLevel, Cause } from './level.ts'
import type { OperationsState, OpsRefusal, OpsTickInput } from './operations.ts'
import type { OpenPark, ParkState, PublicPark, RiskActKind, Rounds, RiskRecord, SpeciesId } from './park.ts'
import type { GateReport, IpoValuation } from './ratings.ts'
import type { MapSource } from './paper.ts'
import type { Journey, Laying, RoadSpec } from './journey.ts'

// ---------------------------------------------------------------- the acts

interface ActBase {
  readonly version: 1
  readonly seed: Seed
}

export interface SeedAct extends ActBase {
  readonly act: 'seed'
  readonly park: ParkState
  readonly risk: RiskRecord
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
}

export interface OperationsAct extends ActBase {
  readonly act: 'operations'
  readonly park: OpenPark
  readonly risk: RiskRecord
  readonly ops: OperationsState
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
  /**
   * The one night (src/core/breach/oneNight.ts): a print of its `level`. A save keeps this in place of the ground, which is laid again from the
   * island (src/core/keep/nightKeep.ts), and knows by it whether it is the same. Absent: the level is as the cut made it.
   */
  readonly ground?: string
  /** The night across the island (R339, src/contract/journey.ts): which leg of it this level is. Absent: a night of one level. */
  readonly journey?: Journey
  /**
   * R444: he is only visiting his own park at night (src/core/visit): there is nothing to do here and nowhere to get to, and he goes back to building when he likes. `calm`: nobody hunts;
   * `hunted`: his hunters are out as on the great night's first area. Absent: a night of the game's.
   */
  readonly visit?: 'calm' | 'hunted'
  /** On the calm one, its keeper: so many seconds he has been on his round, less those he stood by the visitor; and since when he greets him, or when he last did. Absent: he sets out. */
  readonly keeper?: { readonly seconds: number; readonly greets?: Tick }
}

/** The ending card (r94). The founder share is only its score line (R1). */
export interface EndingCard {
  readonly ending: 'contain' | 'escape'
  readonly valuationM: number
  readonly sold: boolean
  readonly sharePercent: number
  /**
   * `shown` (round sixteen, Addendum 21 (g): "Okafor and Marsh 'died at the control room'. I saw nothing of this."): for
   * the dead, whether the night showed his fall: the member the claw took in the room, or a man's scene played to its
   * fall. The card names those and counts the rest.
   */
  readonly fates: readonly { readonly member: MemberId; readonly name: string; readonly fate: 'survived' | 'died' | 'culled' | 'injured'; readonly shown?: boolean }[]
  readonly hits: readonly Hit[]
  readonly reloads: number
  readonly breachSeconds: number
  /** Share of lethal hits with a cause (R14 target: over 0.8). */
  readonly causedShare: number
  /**
   * Core round nine's ask 8: the animals of packs that lie dead at the end, counted by their pack's cause (its home: a
   * ground's, a pen's), for the morning's `NightReport.dead`. A night begun again at the door brings its dead back (R129).
   */
  readonly killed?: readonly { readonly cause: Cause; readonly count: number }[]
  /** lane/way, 2026-12-20: `town`, an escape under the map's night, out by the town's gate (no helicopter). Absent: today's night. */
  readonly out?: 'town'
  /** R446: what took the man before the tunnel's door. Absent: a night on which the claw took him in the room. */
  readonly outside?: SpeciesId
  /** R355: who of them stood by the town's first lamp as he came down to it. Absent: a night that does not end there. */
  readonly there?: readonly MemberId[]
  /** 420: the guests on the island as the night began, and how many of them had got out before the gates shut (Journey.guests). Absent: not known, or there were none. */
  readonly guests?: { readonly on: number; readonly out: number }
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

/** A builder act takes one command. */
export type BuilderInput = { readonly kind: 'command'; readonly command: BuilderCommand }

/** Operations takes one console tick. */
export type OperationsInput = { readonly kind: 'tick'; readonly input: OpsTickInput }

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
  | { readonly kind: 'riskTaken'; readonly risk: RiskActKind; readonly points: number; readonly member: MemberId }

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
