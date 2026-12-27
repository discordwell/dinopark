/**
 * 287, 316, 322, 325, 331 (playtest day-4, five times in one night: "Walked round THREE closed sides again before the open one"): a hut's open side looks to the way that leads by it, by quarter turns
 * (`ParkState.hutTurns`): on the island it stands as it does by day, its door to the walk; by a road, to the road. The night drew every one of them looking south. Its walls, its door, its box, its case and its lamp
 * are all told in its own frame (station.security: its front +Z) and laid here.
 */
import type { SiteCell } from '../contract/ids.ts'
import type { HutTurn } from '../contract/park.ts'
import type { Bounds, Vec2 } from '../core/geom/vec2.ts'
import { cellCentreWorld } from '../core/ids.ts'

/** A step of its own frame as it lies on the ground: 0 its front to the south (+Z), 1 to the east, 2 to the north, 3 to the west. */
export const hutStep = (turn: HutTurn | undefined, x: number, z: number): Vec2 => (turn === 1 ? { x: z, z: -x } : turn === 2 ? { x: -x, z: -z } : turn === 3 ? { x: -z, z: x } : { x, z })
/** The facing an entity in it is drawn with. */
export const hutFacing = (turn: HutTurn | undefined): number => ((turn ?? 0) * Math.PI) / 2
/** The quarter whose front looks most along a step. */
export const hutTurnTo = (to: Vec2): HutTurn => (Math.abs(to.x) > Math.abs(to.z) ? (to.x > 0 ? 1 : 3) : to.z > 0 ? 0 : 2)

export const onHut = (c: Vec2, turn: HutTurn | undefined, x: number, z: number): Vec2 => { const p = hutStep(turn, x, z); return { x: c.x + p.x, z: c.z + p.z } }
export function hutBox(c: Vec2, turn: HutTurn | undefined, x0: number, x1: number, z0: number, z1: number): Bounds {
  const a = onHut(c, turn, x0, z0), b = onHut(c, turn, x1, z1)
  return { min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) } }
}

interface Huts { readonly cellWorldMetres: number; readonly stations: readonly { readonly cell: SiteCell; readonly turn?: HutTurn }[] }
export const turnOfHut = (level: Pick<Huts, 'stations'>, station: SiteCell): HutTurn | undefined => level.stations.find((s) => s.cell === station)?.turn
/** A place of a hut's own frame in the world. */
export const inHut = (level: Huts, station: SiteCell, x: number, z: number): Vec2 => onHut(cellCentreWorld(station, level.cellWorldMetres), turnOfHut(level, station), x, z)
