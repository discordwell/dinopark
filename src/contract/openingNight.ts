/**
 * How the one night begins (R446; src/core/data/openingNight.ts has the owner's ruling): the shutters of the control room torn open by the player's own animal, the two
 * who run out before him, and the man who is eaten before the tunnel's door.
 */
import type { Vec2 } from '../core/geom/vec2.ts'
import type { MemberId, PenId } from './ids.ts'
import type { SpeciesId } from './park.ts'
import type { TakenView } from './view.ts'

/** In the room (src/core/breach/shutters.ts). Seconds are `OpeningState.sinceCut` unless they say otherwise. */
export interface ShutterNight {
  /** How far it is with the shutters, seconds of its tearing (TEARS). */
  readonly torn: number
  /** How fast it goes on, seconds of tearing a second. */
  readonly pace: number
  /** When the two ran, and how fast each. Absent: they are in the room. */
  readonly ran?: { readonly at: number; readonly pace: readonly [number, number] }
  /** When it was through, into the room. */
  readonly through?: number
}

/** Outside (src/core/breach/outThere.ts). */
export interface OutNight {
  /** The scene's own clock: it stands while the animal has its head up at him. Below nothing: the dark after he died is not over. */
  readonly seconds: number
  /** When on it the animal has the man. */
  readonly has: number
  /** How sure it is that somebody runs there, 0 to 1. */
  readonly sure: number
  /** Its head is up at him: so many seconds it has heard nothing since. */
  readonly still?: number
  /** It comes for him: where it is, the way it goes (a yaw), and since how many seconds. */
  readonly comes?: { readonly at: Vec2; readonly facing: number; readonly seconds: number }
  /** How often it has had him. */
  readonly deaths: number
}

/** How he died last in the opening, for the screen (view/takenView.ts), set on the tick the scene begins again. */
export type OpeningDeath = TakenView

/** Where the man is eaten, laid with the night's ground, which is open there (BreachLevel.opening.out). Absent: a night from before 2026-12-27, whose bite is the small animal's under the lamp. */
export interface OpeningOut {
  /** Whose it is. `round`: it is the one that tore the shutters, come round the house. */
  readonly eater: { readonly species: SpeciesId; readonly pen: PenId; readonly round?: true }
  /** The man: one of the detail, who did not come in from his round; null, all of them are at home hurt: a visitor who missed the last boat. */
  readonly man: MemberId | null
  /** Where it has him; where he stands till then; out of the dark there, and off into it there. */
  readonly mark: Vec2
  readonly stands: Vec2
  readonly from: Vec2
  readonly off: Vec2
  /** The walk lamp over it, and the way its arm looks, as an entity's facing. */
  readonly lamp: { readonly at: Vec2; readonly facing: number }
}
