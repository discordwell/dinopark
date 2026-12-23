/**
 * What the player built for pleasure, as the night has it (R287; docs/design/11-something-to-build.md section 6): his scenery
 * (R299) and his gondolas (R288), carried from the builder's park as data (`ParkState.own`, src/core/frontback/ownPark.ts), and
 * laid on the one night (`BreachLevel.own`, src/core/breach/ownScenery.ts). Absent, every night is as it was.
 */
import type { SceneryKind } from '../core/data/scenery.ts'
import type { Spot } from '../core/geom/vec2.ts'
import type { PenId } from './ids.ts'
import type { SpeciesId } from './park.ts'

/** The side a piece's front faces (src/core/frontback/park.ts Turn). */
export type OwnTurn = 'north' | 'east' | 'south' | 'west'

/** One piece of his scenery, where he set it. */
export interface OwnPiece {
  readonly id: number
  readonly kind: SceneryKind
  /** The middle of its ground, world metres. */
  readonly x: number
  readonly z: number
  readonly turn: OwnTurn
  /** The sides it joins another of its kind at (pieces.ts JOIN), for what runs. */
  readonly joins: number
  readonly look: number
  readonly ink: number
  /** A statue's animal. */
  readonly of?: { readonly species: SpeciesId; readonly name: string; readonly coat?: string }
  /** The pen it stands in. */
  readonly pen?: PenId
}

export interface OwnPark {
  readonly pieces: readonly OwnPiece[]
}

/** A piece as it stands tonight. */
export interface NightPiece extends OwnPiece {
  /** The height of the ground it stands on. */
  readonly y: number
  /** Torn down where it stood across the only way to somewhere: a gap in a hedge or a wall, a heap of anything else. It is there, and stops nobody. */
  readonly broken?: true
  /** A fountain the water still runs in. */
  readonly runs?: true
}

/** What of his stands on the one night. */
export interface OwnLevel {
  readonly pieces: readonly NightPiece[]
  /** Where water still falls loudly enough to cover a step (FOUNTAIN_COVERS). */
  readonly water: readonly Spot[]
}
