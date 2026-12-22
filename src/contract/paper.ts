/**
 * home/paper-map, 2026-12-22 (docs/design/round-12/paper-map.md; R240, R241): what the printed map in the player's hands
 * shows, made from this player's own park. The owner: "The map needs to be more detailed (the low-poly aesthetics are fine
 * but it absolutely *must* be readable and should be ultra-clear when you look closely." and "The map is of the park in a
 * pristine state."
 *
 * Laid beside the map's night behind one field, `BreachLevel.paper`, by the test door's `&face=one` (with `&way=map`) and
 * nothing else (`withPaper`, src/core/paper/survey.ts). Absent, the night's map is today's.
 *
 * Everything here is where the thing stands in the night's own ground, in world metres (x east, z south), as the park was
 * built: no fence is broken, nothing the night left is on it, and nothing on it says what the night holds.
 */
import type { Vec2 } from '../core/geom/vec2.ts'
import type { SpeciesId } from './park.ts'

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
  /** The coat the player painted it by day; absent: as it came. */
  readonly coat?: string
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

export type PaperBuildingKind = 'visitorCenter' | 'laboratory' | 'controlRoom' | 'station' | 'shelter' | 'heart'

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
}

/** A place that is more than a building: where it stands and the way its front looks (a unit step). */
export interface PaperPlace {
  readonly kind: 'townGate' | 'airfield' | 'guardPost'
  readonly at: Vec2
  readonly front: Vec2
}

/**
 * What shapes the ground. On main today only the park's own wall and the water's edge; the night worlds under trial
 * (`BreachLevel.land`, `world`, `levels`) bring banks, hedges, steps and bridges, and a line of theirs added here is drawn.
 */
export interface PaperLine {
  readonly kind: 'parkWall' | 'wall' | 'hedge' | 'bank' | 'steps' | 'footbridge' | 'culvert'
  /** A bank's high side is on the left of its line, walked from the first point to the last; steps go up from first to last. */
  readonly at: readonly Vec2[]
  /** Its width on the ground, metres. */
  readonly width: number
}

export interface ParkPaper {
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
}
