/**
 * home/world-enclosure, 2026-12-22 (docs/design/10-release-quality.md section 3, way B; R229): the ground the night is
 * played on as a real zoo is built, level and cut up: rockwork between the exhibits, hedges and bamboo over a person's
 * head, planting beds to crouch in, glass fronts, service yards, keepers' alleys. Laid beside the prototype's zone
 * (src/contract/room.ts) behind one switch, `BreachLevel.world`, which the test door's `&world=enclosure` lays (with
 * `&way=map&room=1`) and nothing else (`withWorld`, src/core/breach/world.ts). Absent, every night is as it was.
 *
 * A world is a region of the site and the pieces that stand in it. Inside the region nothing of the night's own dressing
 * stands (the walk's lamps, banners, kiosks, palms, trunks, the job's box and its sign); every piece here is something the
 * player places by day or that comes with it (`WORLD_PIECES[kind].byDay`, src/core/data/enclosure.ts). Its edge is closed
 * by its own walls: no message turns the player back.
 */
import type { Bounds, Vec2 } from '../core/geom/vec2.ts'
import type { PackId } from './ids.ts'

export type WorldKind = 'enclosure'

/** What a piece is. Runs are laid along a line from `a` to `b`; the rest stand at `at`, turned by `facing`. */
export type RunKind =
  /** Moulded rockwork, over a person's head: blocks the walk and every eye. */
  | 'rock'
  /** A low rock parapet, waist high: blocks the walk, and hides who crouches behind it. */
  | 'parapet'
  /** A clipped hedge, over a person's head. */
  | 'hedge'
  /** The staff side's boarded fence, over a person's head. */
  | 'board'
  /** An exhibit's glass front on a low plinth: blocks the walk and not the eye; hides who crouches against its plinth. */
  | 'glass'
  /** The same front, broken out: a gap over broken glass. */
  | 'glassOut'
  /** A keepers' slip: posts a person walks between and a hunter cannot. */
  | 'slip'
  /** A planting bed: walked through, slowly; hides who crouches in it or behind it. */
  | 'bed'
  /** A stand of bamboo: walked through, slowly; hides anyone in it or behind it. */
  | 'bamboo'
  /** The bridge's side panels: as a parapet. */
  | 'bridge'

export type PropKind =
  | 'skip'
  | 'pallets'
  | 'cart'
  | 'tank'
  | 'stall'
  | 'shed'
  | 'control'
  | 'egg'
  | 'boulder'
  | 'staffGate'
  | 'chute'
  | 'bales'
  | 'sail'
  | 'ribs'
  | 'bulb'
  | 'sign'
  | 'bench'
  | 'bin'
  | 'yardLamp'
  | 'wallLamp'
  | 'counter'
  | 'trace'
  | 'puddle'
  | 'palm'
  | 'tree'
  | 'meat'
  | 'log'

export interface WorldRun {
  readonly kind: RunKind
  readonly a: Vec2
  readonly b: Vec2
  /** The piece's thickness (its depth across the line), metres; a bed's and a bamboo stand's whole depth. */
  readonly thick: number
  /** Which of the piece's looks it wears. */
  readonly variant: number
  /** Whether its two ends are finished with their own piece (a joint drawn where two runs of rock or hedge meet). */
  readonly joint?: boolean
}

export interface WorldProp {
  readonly kind: PropKind
  readonly at: Vec2
  /** The way its front faces, as PlayerState.yaw: 0 north (-z), a quarter turn left (west). */
  readonly facing: number
  readonly variant: number
}

/** A lamp that burns: who stands within `radius` of it, with nothing between, stands in its light (HUNTER_SIGHT.litMetres). */
export interface WorldLamp {
  readonly at: Vec2
  readonly radius: number
}

/** A place on a prowling pair's round: it walks there, and stops `stop` seconds, listening, turned `face` (as PlayerState.yaw). */
export interface RoundStop {
  readonly at: Vec2
  readonly stop?: number
  readonly face?: number
}

/** A pair that prowls: its round, walked in order and begun again; `after`, the round it walks once the lever is thrown. */
export interface WorldRound {
  readonly pack: PackId
  readonly round: readonly RoundStop[]
  /** The stop it is found at as the night begins. */
  readonly begins: number
  readonly after?: readonly RoundStop[]
}

/** A patch of ground laid over the site's own: the public side's paving, the staff side's concrete, beaten earth. */
export interface WorldGround {
  readonly kind: 'paving' | 'concrete' | 'earth' | 'glass'
  readonly area: Bounds
}

export interface WorldLevel {
  readonly kind: WorldKind
  /** The ground the world lays itself, world metres: nothing of the night's own dressing stands in any of these. */
  readonly region: readonly Bounds[]
  readonly runs: readonly WorldRun[]
  readonly props: readonly WorldProp[]
  readonly ground: readonly WorldGround[]
  readonly lamps: readonly WorldLamp[]
  readonly rounds: readonly WorldRound[]
}

/** How a prowling animal stands on its round (Actor.onRound): the stop it makes for, and the ticks it has still to listen there. */
export interface RoundStep {
  readonly leg: number
  readonly wait: number
}
