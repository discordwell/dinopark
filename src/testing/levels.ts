/**
 * A small hand-built BreachLevel, so the breach units can test their rules before the generator
 * (unit `level`) lands. It is not a park's level: one walk east along row 10 from the bunker to the
 * strongpoint, a station at (10, 10) with Dana waiting, one relay at (12, 10) with a compy pack on
 * it, the T. rex headline in a pen north of the walk, and no colliders.
 *
 *     x: 5 bunker, 6 door, 10 station, 12 relay, 15 strongpoint; row 10.
 *     The headline's pen is (8..12, 3..7), its gate (10, 7).
 */
import type { BreachSnapshot, BreachState } from '../contract/breach.ts'
import type { BreachLevel, CellKind } from '../contract/level.ts'
import type { SiteCell } from '../contract/ids.ts'
import type { SpeciesId } from '../contract/park.ts'
import { SITE, CELL_WORLD_METRES } from '../core/data/scale.ts'
import { RULES_VERSION } from '../core/data/rules.ts'
import { COMPANION, PLAYER } from '../core/data/breach.ts'
import { QUIET } from '../core/breach/party.ts'
import { cellAt, cellCentreWorld, memberId, packId, penId, relayId, riskActIndex, tickOf, viewId } from '../core/ids.ts'
import { groundSpeedOf } from '../level/geometry.ts'
import { cell } from './parks.ts'

export function corridorLevel(): BreachLevel {
  const grid: CellKind[] = Array.from({ length: SITE.width * SITE.height }, () => 'open')
  const row = (x: number): number => 10 * SITE.width + x
  for (let x = 6; x <= 14; x++) grid[row(x)] = 'path'
  grid[row(5)] = 'bunker'
  grid[row(10)] = 'station'
  grid[row(15)] = 'strongpoint'
  for (let x = 8; x <= 12; x++) for (let y = 3; y <= 7; y++) grid[y * SITE.width + x] = 'emptyPen'
  const station = cell(10, 10)
  const m = CELL_WORLD_METRES
  const stationCorner = { x: 10 * m, z: 10 * m }
  const tour = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((x) => cell(x, 10))
  const headlinePen = penId(0)
  const penSquare: SiteCell[] = []
  for (let y = 3; y <= 7; y++) for (let x = 8; x <= 12; x++) penSquare.push(cell(x, y))
  return {
    version: 1,
    rulesVersion: RULES_VERSION,
    seed: 1,
    cellWorldMetres: m,
    grid,
    door: cell(6, 10),
    bunker: cell(5, 10),
    strongpoint: cell(15, 10),
    strongpointStep: cell(14, 10),
    lab: cell(20, 15),
    headline: { pen: headlinePen, species: 'tyrannosaurus', alpha: false, strength: 3 },
    animals: [{ pen: headlinePen, species: 'tyrannosaurus', state: 'headline', cause: { kind: 'headline' }, cells: penSquare }],
    territories: [],
    tunnels: [],
    relays: [{ id: relayId(0), cell: cell(12, 10), view: viewId(0), pen: headlinePen, kind: 'exhibit', box: cellCentreWorld(cell(12, 10), m), lamps: tour }],
    tour: { waypoints: [{ station }, { relay: relayId(0) }], cells: tour },
    packs: [{ id: packId(0), cell: cell(12, 10), species: 'compy', behaviour: 'feeding', strength: 1, count: 3, cause: { kind: 'feeding', site: 'lab', view: null } }],
    strikeDistances: [12, 15, 17, 11, 16, 14, 10, 18, 13, 15, 10, 18],
    memberRolls: [0.81, 0.12],
    stations: [{ cell: station, waiting: [memberId(2)], dark: false }],
    detail: {
      injured: [memberId(1)],
      culled: [memberId(3), memberId(4), memberId(5)],
      inRoom: memberId(3),
      scattered: [{ member: memberId(2), station, act: riskActIndex(0) }],
    },
    rollCall: ['Okafor, with you.', 'Dana, at the east station, covering your inspection.', 'Reyes, injured.', 'Marsh, Abara, Lindqvist: no answer.'],
    start: { rounds: 0, flares: 0 },
    estimate: { minutes: 10, tourCells: tour.length, packs: 1, relays: 1 },
    coverage: { publicCells: tour.length, touredPublicCells: tour.length, share: 1 },
    ending: { containOffered: true, headlineGate: cell(10, 7) },
    geometry: {
      bounds: { min: { x: 0, z: 0 }, max: { x: SITE.width * m, z: SITE.height * m } },
      colliders: [],
      navCellSize: 1,
      agentRadius: 0.4,
      safeZones: [
        { kind: 'station', cell: station, bounds: { min: stationCorner, max: { x: stationCorner.x + m, z: stationCorner.z + m } } },
        { kind: 'strongpoint', cell: cell(15, 10), bounds: { min: { x: 15 * m, z: 10 * m }, max: { x: 16 * m, z: 11 * m } } },
      ],
      groundSpeed: groundSpeedOf({ views: [], stations: [station] }, grid),
    },
    // Facing the door, east: yaw 0 faces -z and a positive yaw turns left (vec2.forward).
    spawn: { at: cellCentreWorld(cell(5, 10), m), yaw: -Math.PI / 2 },
    // R51: the opening's door on the bunker's east edge, facing east; the pair three cells out.
    opening: { door: { x: 6 * m, z: 10.5 * m }, outward: -Math.PI / 2, pairCell: cell(9, 10), pair: { large: 'tyrannosaurus', small: 'compy' } },
  }
}

/** The corridor plus a 4x4 pen at (20..23, 12..15) holding one animal, loose with its territory or held. */
export function corridorWithAnimal(species: SpeciesId, state: 'loose' | 'held'): BreachLevel {
  const level = corridorLevel()
  const grid = [...level.grid]
  const pen = penId(7)
  const penSquare: SiteCell[] = []
  for (let x = 20; x <= 23; x++) for (let y = 12; y <= 15; y++) {
    grid[cell(x, y)] = state === 'loose' ? 'emptyPen' : 'heldPen'
    penSquare.push(cell(x, y))
  }
  const territory: SiteCell[] = []
  for (let x = 15; x <= 28; x++) for (let y = 7; y <= 19; y++) territory.push(cell(x, y))
  return {
    ...level,
    grid,
    packs: [],
    animals: [...level.animals, { pen, species, state, cause: { kind: 'fence', pen }, cells: penSquare }],
    territories: state === 'loose' ? [{ pen, cells: territory }] : [],
    relays: [...level.relays, { id: relayId(1), cell: cell(19, 13), view: viewId(1), pen, kind: 'exhibit', box: cellCentreWorld(cell(19, 13), CELL_WORLD_METRES), lamps: [] }],
  }
}

/** World point at a cell's centre in the corridor level. */
export const corridorPoint = (x: number, y: number) => {
  const c = cellAt(x, y)
  if (c === null) throw new Error(`(${x}, ${y}) is off the site`)
  return cellCentreWorld(c, CELL_WORLD_METRES)
}

/**
 * The corridor level's first tick built by hand (what `startBreach` should give, less the actors),
 * so rules that do not need the animals can be tested without them: no actors, the headline away.
 */
export function corridorBreachState(level: BreachLevel = corridorLevel()): BreachState {
  const snapshot: BreachSnapshot = {
    tick: tickOf(0),
    player: { at: level.spawn.at, yaw: level.spawn.yaw, pitch: 0, stance: 'walk', sprintLeft: PLAYER.sprintSeconds, underground: null, inside: null, walkedMetres: 0, cooldown: 0 },
    // Armed with 12 rounds and a flare, as if from a station: the corridor tests the rifle and flares (R53 starts you unarmed).
    armed: true,
    rounds: 12,
    flares: 1,
    // Okafor, as if met at a station: the corridor tests the detail as lives (R52 has you leave alone).
    withYou: [memberId(0)],
    waiting: level.stations.map((s) => ({ station: s.cell, members: s.waiting })),
    dead: [],
    relaysOn: level.relays.map(() => false),
    relayProgress: level.relays.map(() => 0),
    flaredStations: [],
    headline: { strikeIndex: 0, walkedCells: 0, phase: 'away', at: corridorPoint(10, 5), facing: 0, unseenFor: 0, lure: null },
    actors: [],
    attention: [],
    activeFlares: [],
  }
  // R55: Okafor walks the trail behind you, `followMetres` back.
  const behind = { x: snapshot.player.at.x + Math.sin(snapshot.player.yaw) * COMPANION.followMetres, z: snapshot.player.at.z + Math.cos(snapshot.player.yaw) * COMPANION.followMetres }
  const trail = [{ seq: 1, at: behind }, { seq: 2, at: snapshot.player.at }]
  const party = [{ member: memberId(0), at: behind, facing: snapshot.player.yaw, next: 2 }]
  return { ...snapshot, save: { at: 'door', snapshot }, hits: [], reloads: 0, phase: 'crossing', holding: null, ending: null, nextId: 1, noises: [], opening: null, party, trail, companion: QUIET, useHeld: false, map: { raisedSeconds: 0, circle: null, notes: [] } }
}
