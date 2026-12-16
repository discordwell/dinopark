/**
 * The breach in first person: state, the per-tick input and the events a tick emits. Advanced by
 * `advanceBreach(act, input)` at 30 Hz. Positions are world metres (see level.ts).
 */
import type { Vec2 } from '../core/geom/vec2.ts'
import type { AnimalId, FlareId, MemberId, PackSiteId, RelayId, StationId, Tick } from './ids.ts'
import type { BuilderCause } from './level.ts'
import type { PackSpecies, SpeciesId } from './park.ts'

/** One tick of first-person input. Also the input of the builder's pen walks. */
export interface FirstPersonInput {
  /** Strafe: -1 left to 1 right. */
  readonly moveX: number
  /** -1 back to 1 forward. (moveX, moveZ) is never longer than 1. */
  readonly moveZ: number
  /** Radians to add to the yaw; positive turns left. */
  readonly yawDelta: number
  /** Radians to add to the pitch; positive looks up. */
  readonly pitchDelta: number
  readonly sprint: boolean
  readonly crouch: boolean
  /** Pressed since the previous tick. */
  readonly fire: boolean
  /** Pressed since the previous tick: throw a breaker, refill, open a hatch, call a member. */
  readonly interact: boolean
  /** Pressed since the previous tick: throw a flare. */
  readonly flare: boolean
  /** At the strongpoint when the choice is offered: contain or escape (R6). */
  readonly choose: 'contain' | 'escape' | null
}

export const IDLE_INPUT: FirstPersonInput = {
  moveX: 0,
  moveZ: 0,
  yawDelta: 0,
  pitchDelta: 0,
  sprint: false,
  crouch: false,
  fire: false,
  interact: false,
  flare: false,
  choose: null,
}

export interface PlayerBody {
  readonly at: Vec2
  readonly yaw: number
  readonly pitch: number
  readonly crouched: boolean
  /** Metres walked in total, for the head-bob and the headline's strike distance. */
  readonly walkedMetres: number
  /** Ticks left in the current hit stagger, fire cooldown or reload. */
  readonly busyTicks: number
}

export type MemberStatus =
  | { readonly kind: 'withYou' }
  | { readonly kind: 'waiting'; readonly station: StationId }
  | { readonly kind: 'dead'; readonly tick: Tick | null; readonly cause: BuilderCause }
  | { readonly kind: 'culled' }
  | { readonly kind: 'injured' }

export interface BreachMember {
  readonly id: MemberId
  readonly status: MemberStatus
  /** Where the member stands; followers trail the player. */
  readonly at: Vec2
}

/** What an animal is doing. Every animal is in exactly one of these. */
export type Behaviour =
  | { readonly mode: 'home' }
  | { readonly mode: 'roam'; readonly target: Vec2 }
  | { readonly mode: 'feed'; readonly site: PackSiteId }
  | { readonly mode: 'alert'; readonly ticks: number }
  | { readonly mode: 'hunt'; readonly unseenTicks: number }
  | { readonly mode: 'charge'; readonly toward: Vec2; readonly ticks: number }
  | { readonly mode: 'attack'; readonly ticks: number; readonly target: 'player' | MemberId }
  | { readonly mode: 'lured'; readonly flare: FlareId }
  | { readonly mode: 'withdrawn' }
  | { readonly mode: 'dead'; readonly tick: Tick }

export interface BreachAnimal {
  readonly id: AnimalId
  readonly species: SpeciesId | PackSpecies
  readonly kind: 'headline' | 'large' | 'flock' | 'pack'
  readonly at: Vec2
  readonly facing: number
  readonly health: number
  readonly behaviour: Behaviour
  readonly cause: BuilderCause
  /** The pack site this animal belongs to, if it is a pack member. */
  readonly site: PackSiteId | null
}

/** The headline between strikes and during one (R13). */
export type HeadlineState =
  | { readonly phase: 'away'; readonly walkedSinceStrikePaperM: number; readonly strikes: number }
  | { readonly phase: 'calling'; readonly walkedSinceStrikePaperM: number; readonly strikes: number }
  | { readonly phase: 'striking'; readonly strikes: number }

export interface ActiveFlare {
  readonly id: FlareId
  readonly at: Vec2
  readonly ticksLeft: number
}

/** Who died, when, to what, and the builder choice that put the threat there (R14). */
export interface BreachDeath {
  readonly tick: Tick
  readonly who: 'player' | MemberId
  readonly killer: AnimalId
  readonly cause: BuilderCause
}

export type EndingKind = 'contain' | 'escape'

export type BreachPhase =
  /** The cull: the headline is in the bunker and you get out with one member. */
  | { readonly kind: 'bunker' }
  /** The radio roll call at the bunker door (R5). Any input dismisses it. */
  | { readonly kind: 'rollCall' }
  | { readonly kind: 'roaming' }
  /** All relays on and you stand at the strongpoint door: contain or escape, if earned. */
  | { readonly kind: 'choice'; readonly containOffered: boolean }
  | { readonly kind: 'over'; readonly ending: EndingKind }

/** What a save point keeps (R12). A death returns the breach to this. */
export interface Checkpoint {
  readonly tick: Tick
  readonly station: StationId | null
  readonly player: PlayerBody
  readonly rounds: number
  readonly flares: number
  readonly members: readonly BreachMember[]
  readonly relaysOn: readonly RelayId[]
  readonly animals: readonly BreachAnimal[]
  readonly headline: HeadlineState
}

export interface BreachState {
  readonly tick: Tick
  readonly phase: BreachPhase
  readonly player: PlayerBody
  readonly rounds: number
  readonly flares: number
  readonly members: readonly BreachMember[]
  readonly animals: readonly BreachAnimal[]
  readonly headline: HeadlineState
  readonly relaysOn: readonly RelayId[]
  readonly activeFlares: readonly ActiveFlare[]
  /** The last save. Before the first station it is the bunker door with what you had there (R12). */
  readonly checkpoint: Checkpoint
  /** Every death in this breach, the player's included, in order. Never cleared by a reload. */
  readonly deaths: readonly BreachDeath[]
  readonly reloads: number
  readonly nextId: number
}

/** Things that happened during one tick, for sound, effects and the HUD. Not stored in state. */
export type BreachEvent =
  | { readonly kind: 'shot'; readonly from: Vec2; readonly to: Vec2; readonly hit: AnimalId | null }
  | { readonly kind: 'dryFire' }
  | { readonly kind: 'animalHurt'; readonly animal: AnimalId }
  | { readonly kind: 'animalDied'; readonly animal: AnimalId }
  | { readonly kind: 'memberSaved'; readonly member: MemberId; readonly from: AnimalId }
  | { readonly kind: 'memberDied'; readonly member: MemberId; readonly cause: BuilderCause }
  | { readonly kind: 'memberJoined'; readonly member: MemberId; readonly station: StationId }
  | { readonly kind: 'playerDied'; readonly cause: BuilderCause }
  | { readonly kind: 'reloaded'; readonly station: StationId | null }
  | { readonly kind: 'saved'; readonly station: StationId }
  | { readonly kind: 'refilled'; readonly rounds: number }
  | { readonly kind: 'relayOn'; readonly relay: RelayId }
  | { readonly kind: 'doorOpen' }
  | { readonly kind: 'headlineCall'; readonly from: Vec2 }
  | { readonly kind: 'strikeStart'; readonly from: Vec2 }
  | { readonly kind: 'strikeEnd'; readonly why: 'lostSight' | 'underground' | 'station' | 'flare' }
  | { readonly kind: 'flareThrown'; readonly flare: FlareId; readonly at: Vec2 }
  | { readonly kind: 'packAlerted'; readonly site: PackSiteId }
  | { readonly kind: 'charge'; readonly animal: AnimalId }
  | { readonly kind: 'footstep'; readonly sprint: boolean }
  | { readonly kind: 'ended'; readonly ending: EndingKind }
