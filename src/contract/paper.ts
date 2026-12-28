/**
 * R445 (the owner, 2026-12-27: "the map *must* match the park"): the printed map in the player's hands. What is on it is the park as he left it,
 * drawn by the day's own scene from the builder's own angle (`PaperDay`, src/game/paper/dayPicture.ts), so nothing of the night is on it and nothing
 * he built is missing. Beside that the names on it, and where the night's ground has what they name, in world metres (x east, z south).
 *
 * Laid behind one field, `BreachLevel.paper`, by the one night (`withFace`, src/core/breach/nightFace.ts). Absent, the night's map is the first builder's.
 */
import type { Genes } from '../core/data/genes.ts'
import type { Vec2 } from '../core/geom/vec2.ts'
import type { WayIn } from '../core/data/waysIn.ts'
import type { Area, Breed } from '../core/areas/state.ts'
import type { FbPark } from '../core/frontback/park.ts'
import type { SpeciesId } from './park.ts'

/** What the map takes from the builder's park the night was cut from, plain enough to be sent and saved: names and coats, what lies where, what each paved cell is; and the park itself, for its picture. */
export type MapSource = Pick<FbPark, 'pens' | 'grounds' | 'terrain'> & { readonly kind: ArrayLike<number>; readonly asLeft?: PaperDay }

/** An area of the island as he left it. `seed`: the island's, by which its ground lies; `breeds`: those he has named. */
export interface AreaDay { readonly seed: number; readonly area: Area; readonly breeds: readonly Breed[] }
/** The place a sheet is a picture of, at the cut: an area, or the zoo of a night that is played in it (the test pages). */
export type PaperDay = AreaDay | { readonly zoo: FbPark }

export type PaperFence = 'wire' | 'electric' | 'moat'

/** One pen, or one of the open grounds with animals on it. */
export interface PaperPen {
  readonly id: number
  readonly kind: 'pen' | 'ground'
  /** Its fence line as built, a closed ring of corners. */
  readonly outline: readonly Vec2[]
  /** The site cells it stands on, top-left corner of each, metres (a ground is not a square). */
  readonly cells: readonly Vec2[]
  readonly species: SpeciesId
  /** The name on its gate, the one the player gave where the player gave one; null where the park keeps none. */
  readonly name: string | null
  /** Animals on an open ground. */
  readonly head?: number
  /** R425: those among them that have a name: the boards along its fence are theirs, one after another. */
  readonly named?: readonly { readonly name: string; readonly species: SpeciesId }[]
  /** The coat the player painted it by day; absent: as it came. */
  readonly coat?: string
  /** What it was born with; absent: a plain one. */
  readonly genes?: Genes
  /** The breed it is one of, by the name the player gave that. */
  readonly breed?: string
  readonly fence: PaperFence
  /** Its public front: the viewing deck's middle, and the way from it to the pen. `tower`: raised to a themed tower. Null: nobody built it. */
  readonly front: { readonly at: Vec2; readonly to: Vec2; readonly tower: boolean } | null
  /** The gates in its fence, each its middle on the fence line and the way out of the pen (a unit step). */
  readonly gates: readonly { readonly at: Vec2; readonly out: Vec2; readonly for: 'keepers' | 'guests' | 'animals' }[]
  /** The keepers' hatch inside it, down to their tunnels; null where the park has none. */
  readonly hatch: Vec2 | null
}

/** A house of an area's heart, or a resort (`ParkState.stands`): what it is called, for the doors and boards of the night. */
export interface PaperHouse {
  readonly key: string
  readonly name: string
  /** The middle of its base, and its size on the ground, x and z. */
  readonly at: Vec2
  readonly size: Vec2
  /** A keepers' hatch comes up inside it (far-4, 95: he came up in the barn under the sleeper: "my mistake, but the map let me make it"). */
  readonly hatch?: Vec2
  /** R402: what lies there is no hatch but the area's own way down to its hall. */
  readonly own?: WayIn
}

/** A place that is more than a building: where it stands and the way its front looks (a unit step). */
export interface PaperPlace {
  readonly kind: 'townGate' | 'airfield' | 'guardPost'
  /** Its name, where that is not the kind's own (WaySign.name). */
  readonly name?: string
  readonly at: Vec2
  readonly front: Vec2
}

/** The second sheet (R342): the island as it is printed on the back of the first. Metres of the island. */
export interface IslePaper {
  readonly areas: readonly { readonly id: string; /** What it is (data/areas.ts Kind), or the lake. */ readonly kind: string; readonly name: string; /** Its north-west corner. */ readonly at: Vec2; readonly land: 'shore' | 'meadow' | 'plain' | 'cliff' | 'high' | 'forest'; /** It is his. */ readonly own: boolean; /** A keepers' hall of the night's is in it. */ readonly hall: boolean; /** R414: and the way down to it is the area's own, no pen's hatch. */ readonly way?: WayIn; /** R449: the north-west corner of each of its squares, and where its road comes in. Absent: the whole of its block. */ readonly on?: { readonly squares: readonly Vec2[]; readonly halt: Vec2 } }[]
  /** Every area's size. */
  readonly size: Vec2
  readonly roads: readonly (readonly Vec2[])[]
  /** Where two of his touch and no road is printed: the way his pen goes from the one to the other. */
  readonly between: readonly (readonly Vec2[])[]
  readonly town: Vec2
  /** Every area of his as he left it, for the picture. Absent: only the plan is known (the tests of the pen). */
  readonly asLeft?: readonly AreaDay[]
}

export interface ParkPaper {
  /** Absent: it was cut from no builder's park, and there is nothing to print. */
  readonly asLeft?: PaperDay
  /** The site's size, metres, and a cell's side. */
  readonly site: { readonly width: number; readonly height: number; readonly cell: number }
  readonly pens: readonly PaperPen[]
  readonly houses: readonly PaperHouse[]
  readonly places: readonly PaperPlace[]
}
