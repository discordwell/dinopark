/**
 * home/paper-map, 2026-12-22 (docs/design/round-12/paper-map.md; R240, R241): what the printed map in the player's hands
 * shows, made from this player's own park. The owner: "The map needs to be more detailed (the low-poly aesthetics are fine
 * but it absolutely *must* be readable and should be ultra-clear when you look closely." and "The map is of the park in a
 * pristine state."
 *
 * Laid behind one field, `BreachLevel.paper`, by the one night (`withFace`, src/core/breach/nightFace.ts). Absent, the night's
 * map is today's.
 *
 * Everything here is where the thing stands in the night's own ground, in world metres (x east, z south), as the park was
 * built: no fence is broken, nothing the night left is on it, and nothing on it says what the night holds.
 */
import type { OwnCoaster, OwnLine, OwnTunnel } from './ownPark.ts'
import type { Genes } from '../core/data/genes.ts'
import type { Vec2 } from '../core/geom/vec2.ts'
import type { WayIn } from '../core/data/waysIn.ts'
import type { FbPark } from '../core/frontback/park.ts'
import type { SpeciesId } from './park.ts'
import type { Area, Breed } from '../core/areas/state.ts'

/** What the map takes from the builder's park the night was cut from, plain enough to be saved with it: names and coats, what lies where, what each paved cell is. */
export type MapSource = Pick<FbPark, 'pens' | 'grounds' | 'terrain'> & { readonly kind: ArrayLike<number>; readonly asLeft?: PaperDay }

/** R445: the area as he left it, at the cut: what the sheet is a picture of, from the builder's own angle. `seed`: the island's, by which its ground lies. */
export interface PaperDay { readonly seed: number; readonly area: Area; readonly breeds: readonly Breed[] }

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

/** A run between the middles of two neighbouring cells of one kind of way. */
export interface PaperRun {
  readonly a: Vec2
  readonly b: Vec2
  /** Over water: a bridge. */
  readonly bridge: boolean
}

export type PaperBuildingKind = 'visitorCenter' | 'laboratory' | 'yard' | 'controlRoom' | 'station' | 'shelter' | 'heart'

export interface PaperBuilding {
  readonly key: string
  readonly kind: PaperBuildingKind
  /** The middle of its base, and its size on the ground, x and z. */
  readonly at: Vec2
  readonly size: Vec2
  /** The way its door opens, a unit step. */
  readonly door: Vec2
  /** A piece of an area's heart, or a resort (`ParkState.stands`): its picture as the day has it (building.heart's variant), what it is called, and whether it lies flat (a yard, the strip). */
  readonly heart?: { readonly variant: number; readonly name: string; readonly flat: boolean }
  /** A keepers' hatch comes up inside it (far-4, 95: he came up in the barn under the sleeper: "my mistake, but the map let me make it"). */
  readonly hatch?: Vec2
  /** R402: what lies there is no hatch but the area's own way down to its hall: which, and how it runs, from the house to the hall's wall. */
  readonly own?: { readonly way: WayIn; readonly runs: readonly Vec2[] }
  /** R333: a security hut with a first-aid box in it. */
  readonly aid?: boolean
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
  readonly areas: readonly { readonly id: string; readonly name: string; /** Its north-west corner. */ readonly at: Vec2; readonly land: 'shore' | 'meadow' | 'plain' | 'cliff' | 'high' | 'forest'; /** It is his. */ readonly own: boolean; /** A keepers' hall of the night's is in it. */ readonly hall: boolean; /** R414: and the way down to it is the area's own, no pen's hatch. */ readonly way?: WayIn }[]
  /** Every area's size. */
  readonly size: Vec2
  readonly roads: readonly (readonly Vec2[])[]
  readonly town: Vec2
}

/** What is drawn along a line of the ground: the park's own wall, and what the land brings (src/core/paper/ground.ts). */
export interface PaperLine {
  readonly kind: 'parkWall' | 'track' | 'hedge' | 'steps' | 'footbridge' | 'culvert'
  /** Steps go up from first to last. */
  readonly at: readonly Vec2[]
  /** Its width on the ground, metres. */
  readonly width: number
}

/** The ground with height (`BreachLevel.land`), and the houses of a ready-built heart, seen from above. */
export interface PaperGround {
  /** Closed rings round the ground that stands higher than a crouched person over the walks, its high side on the left; a hollow in a bank is a ring of its own. */
  readonly banks: readonly (readonly Vec2[])[]
  readonly streams: readonly { readonly at: readonly Vec2[]; readonly width: number }[]
  /** The keepers' roads, sunk between walls, and their yards. */
  readonly cuts: readonly { readonly at: readonly Vec2[]; readonly width: number }[]
  readonly yards: readonly (readonly Vec2[])[]
  /** Each roof of the houses, a closed ring, and the paved floors and halls between them. */
  readonly houses: readonly (readonly Vec2[])[]
  readonly courts: readonly (readonly Vec2[])[]
}

/** R294: a gondola of the player's, as part of his park: its name, its posts in order (a tower where it is no station), and its colours (src/core/data/gondola.ts LINE_INKS). */
export interface PaperRide {
  readonly name: string
  /** `way`: R402, the station from which it goes down to the area's hall. */
  readonly posts: readonly { readonly at: Vec2; readonly station: boolean; readonly way?: true }[]
  readonly ring: boolean
  readonly ink: OwnLine['ink']
}

/** One of his coasters (R326): its rails as they run, a place every few metres round to the first again, the middle of its station with the way its rails run through it, and its colours. */
export interface PaperTrack {
  readonly name: string
  readonly at: readonly Vec2[]
  readonly station: { readonly at: Vec2; readonly out: Vec2 }
  readonly ink: OwnCoaster['ink']
}

/** One of his glass tunnels (R351): its way through a pen from fence to fence, and its ribs' colour. */
export interface PaperGlass { readonly at: readonly Vec2[]; readonly ink: OwnTunnel['ink'] }

export interface ParkPaper {
  /** Absent: the zoo's own night, which no player comes to; its sheet lies in plan. */
  readonly asLeft?: PaperDay
  /** The site's size, metres, and a cell's side. */
  readonly site: { readonly width: number; readonly height: number; readonly cell: number }
  readonly pens: readonly PaperPen[]
  /** Where guests walk, and the keepers' own lanes. */
  readonly paths: readonly PaperRun[]
  readonly lanes: readonly PaperRun[]
  /** Cells of water, trees and rock, the top-left corner of each, metres. */
  readonly water: readonly Vec2[]
  readonly trees: readonly Vec2[]
  readonly rock: readonly Vec2[]
  readonly buildings: readonly PaperBuilding[]
  readonly places: readonly PaperPlace[]
  readonly lines: readonly PaperLine[]
  readonly ground: PaperGround
  /** Absent: he built no gondola. */
  readonly rides?: readonly PaperRide[]
  /** Absent: he built no coaster. */
  readonly tracks?: readonly PaperTrack[]
  /** Absent: no ride of his goes through a pen. */
  readonly glass?: readonly PaperGlass[]
}
