/**
 * The park at the cut, as plain data: what the night's generator reads of a front-and-back park
 * (with the Ice Age's staked plots and the attack's moment, round three)
 * (gameplay's asks of 07:50Z and 09:06Z, its `nightSiteOfFb` reads this and nothing else of an
 * FbPark): the guest path and keeper lane as cells and where they bridge water, each pen with what it
 * has and lacks, every building with its door (stations with their armoury, the control room the
 * player sits in), the run's breakouts with their answers, and the round's demand. No ordered walk.
 * JSON-safe, so a scripted player's park can be written out and read back by the test door.
 *
 * The new core keeps no roster and hurts nobody by day: a breakout's answer is a team's steps and a
 * bill (04 3.10). The night's detail and their names stay the night's.
 */
import type { SpeciesId, Terrain } from '../../contract/park.ts'
import { BUILDING_SIDE, FB_SPECIES, ROUNDS, type BuildingKind, type FenceKind, type Tag } from '../data/frontBack.ts'
import { reading } from './hand.ts'
import { H, W, doorOf, isLane, isPath, occupiedRoom, penEnds, sideOf, squareCells, type Attack, type FbPark, type PastBreakout, type Turn } from './park.ts'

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
  /** Its viewing spot is on the guest path (the first star). */
  readonly seen: boolean
  /** A keeper with food reaches its back from a yard (the second star; needs it seen). */
  readonly kept: boolean
  /** No keeper with food reaches its back, seen or not: the animal is hungry. */
  readonly hungry: boolean
  readonly scenes: readonly Tag[]
  readonly guests: number
  /** Broken in an earlier night and not yet mended (04 8.5): no stars. */
  readonly broken: boolean
}

/** A staked part of the Ice Age project (04 8.3: it stays in the night as a staked plot). */
export interface CutPlot {
  readonly id: number
  /** Which part of the project it is, from 0. */
  readonly part: number
  readonly cells: readonly number[]
}

export interface CutBuilding {
  readonly id: number
  readonly kind: BuildingKind
  readonly cells: readonly number[]
  readonly door: number
  readonly armoury: boolean
  readonly weapons: number
  /** The room the player sits in (a control room, or the lab before there is one): where the claw comes. */
  readonly occupied: boolean
  /** The detail lost in an earlier night, named here (04 8.5). */
  readonly fallen: readonly string[]
}

export interface CutPark {
  readonly mapSeed: number
  readonly width: number
  readonly height: number
  readonly terrain: readonly Terrain[]
  /** Cells of the guest path, the visitor center's door first; an underpass is in both lists. */
  readonly path: readonly number[]
  readonly lane: readonly number[]
  /** Path and lane cells laid over water: bridges. */
  readonly bridges: readonly number[]
  readonly pens: readonly CutPen[]
  readonly buildings: readonly CutBuilding[]
  readonly visitorCenterDoor: number
  readonly labDoor: number
  readonly guests: number
  /** The round's demand in guests a day. */
  readonly demand: number
  readonly cashM: number
  readonly day: number
  readonly round: number
  /** Every breakout of the run, with its answer, in the order the days sounded them. */
  readonly breakouts: readonly PastBreakout[]
  /** The Ice Age's staked parts, the cutting part included (04 8). */
  readonly plots: readonly CutPlot[]
  /** When the cut came and the N the animals waited, or null for a cut the test door made (B) before it. */
  readonly attack: Attack | null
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
  const occupied = occupiedRoom(park)
  path.sort((a, b) => (a === vcDoor ? -1 : b === vcDoor ? 1 : a - b))
  return {
    mapSeed: park.mapSeed,
    width: W,
    height: H,
    terrain: [...park.terrain],
    path,
    lane,
    bridges: [...new Set([...path, ...lane])].filter((c) => park.terrain[c] === 'water').sort((a, b) => a - b),
    pens: r.pens.map((p) => ({
      id: p.pen.id,
      species: p.pen.species,
      name: p.pen.name,
      fence: p.pen.fence,
      turn: p.pen.turn,
      cells: squareCells(p.pen.corner, sideOf(p.pen.species))!,
      ...penEnds(p.pen),
      stars: p.stars,
      seen: p.seen,
      kept: p.kept,
      hungry: !(p.keeperSteps >= 0 && p.keeperSteps <= FB_SPECIES[p.pen.species].reach),
      scenes: p.scenes,
      guests: p.guests,
      broken: p.broken,
    })),
    buildings: park.buildings.map((b) => ({
      id: b.id, kind: b.kind, cells: squareCells(b.corner, BUILDING_SIDE)!, door: doorOf(b), armoury: b.armoury, weapons: b.weapons, occupied: b === occupied,
      fallen: park.fallen.filter((f) => f.building === b.id).map((f) => f.name),
    })),
    visitorCenterDoor: vcDoor,
    labDoor: doorOf(lab),
    guests: r.guests,
    demand: ROUNDS[park.round]!.guests,
    cashM: park.cashM,
    day: park.day,
    round: park.round,
    breakouts: park.breakouts,
    plots: park.plots.map((p) => ({ id: p.id, part: p.part, cells: squareCells(p.corner, p.side)! })),
    attack: park.attack,
  }
}
