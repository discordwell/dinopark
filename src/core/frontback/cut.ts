/**
 * The park at the cut, as plain data: what the night's generator needs from a front-and-back park
 * (gameplay's ask, 07:50Z: guest-path cells, keeper-lane cells, viewing spots, yards, stations,
 * armouries and the two doors, without an ordered walk). JSON-safe, so a scripted player's park can
 * be written out and read back by the test door.
 */
import type { SpeciesId, Terrain } from '../../contract/park.ts'
import { BUILDING_SIDE, type BuildingKind, type FenceKind, type Tag } from '../data/frontBack.ts'
import { reading } from './hand.ts'
import { H, W, doorOf, isLane, isPath, penEnds, sideOf, squareCells, type FbPark, type Turn } from './park.ts'

export interface CutPen {
  readonly id: number
  readonly species: SpeciesId
  readonly name: string
  readonly fence: FenceKind
  readonly turn: Turn
  readonly cells: readonly number[]
  /** The viewing spot: where guests stand, on the path (04 3.1). */
  readonly front: number
  /** The keeper gate, on the lane. */
  readonly back: number
  readonly stars: 0 | 1 | 2 | 3
  readonly kept: boolean
  readonly scenes: readonly Tag[]
  readonly guests: number
}

export interface CutBuilding {
  readonly id: number
  readonly kind: BuildingKind
  readonly cells: readonly number[]
  readonly door: number
  readonly armoury: boolean
  readonly weapons: number
}

export interface CutPark {
  readonly mapSeed: number
  readonly width: number
  readonly height: number
  readonly terrain: readonly Terrain[]
  /** Cells of the guest path, the visitor center's door first; an underpass is in both lists. */
  readonly path: readonly number[]
  readonly lane: readonly number[]
  readonly pens: readonly CutPen[]
  readonly buildings: readonly CutBuilding[]
  readonly visitorCenterDoor: number
  readonly labDoor: number
  readonly guests: number
  readonly cashM: number
  readonly day: number
  readonly round: number
}

export function cutOf(park: FbPark): CutPark {
  const r = reading(park)
  const vc = park.buildings.find((b) => b.kind === 'visitorCenter')!
  const lab = park.buildings.find((b) => b.kind === 'lab')!
  const path: number[] = [], lane: number[] = []
  for (let c = 0; c < park.kind.length; c++) {
    if (isPath(park.kind[c]!)) path.push(c)
    if (isLane(park.kind[c]!)) lane.push(c)
  }
  const vcDoor = doorOf(vc)
  path.sort((a, b) => (a === vcDoor ? -1 : b === vcDoor ? 1 : a - b))
  return {
    mapSeed: park.mapSeed,
    width: W,
    height: H,
    terrain: [...park.terrain],
    path,
    lane,
    pens: r.pens.map((p) => ({
      id: p.pen.id,
      species: p.pen.species,
      name: p.pen.name,
      fence: p.pen.fence,
      turn: p.pen.turn,
      cells: squareCells(p.pen.corner, sideOf(p.pen.species))!,
      ...penEnds(p.pen),
      stars: p.stars,
      kept: p.kept,
      scenes: p.scenes,
      guests: p.guests,
    })),
    buildings: park.buildings.map((b) => ({
      id: b.id, kind: b.kind, cells: squareCells(b.corner, BUILDING_SIDE)!, door: doorOf(b), armoury: b.armoury, weapons: b.weapons,
    })),
    visitorCenterDoor: vcDoor,
    labDoor: doorOf(lab),
    guests: r.guests,
    cashM: park.cashM,
    day: park.day,
    round: park.round,
  }
}
