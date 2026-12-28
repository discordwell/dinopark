/**
 * Where a pen's hatch, its keepers' gate and its animal's bed stand by night, for the day to show (R429): asked of the night's own laying, on the area as it stands
 * or as it would with what is in his hand. A pen has none where the night digs no tunnel to it. Only an island whose night has been asks (frontSeat.ts `hasSeat`).
 */
import { kindOf } from '../data/areas.ts'
import type { ZoneHatch } from '../../contract/room.ts'
import { hatchesUnder } from '../breach/oneNight.ts'
import { penSquare } from '../breach/roomPlace.ts'
import { bedIn } from '../breach/zones.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { NO_BRED } from './bred.ts'
import { cutArea } from './night.ts'
import type { GroundOf } from './relief.ts'
import type { Isle } from './state.ts'

/** A pen's places by night, in its area's metres. */
export interface PenWays {
  readonly pen: number
  readonly hatch: Vec2
  /** The middle of the keepers' gate on the fence's line, and the way out through it. */
  readonly gate: Vec2
  readonly out: Vec2
  readonly bed: Vec2
}

/** An area with who of the island is out and gone: the pen one has left stands there by night too, and the keepers' hall lies among them all. */
export interface HatchesOf extends GroundOf { readonly lost?: Isle['lost'] }

export function hatchesOf({ seed, area, lost }: HatchesOf): readonly PenWays[] {
  const cut = cutArea({ seed, areas: [area], bred: NO_BRED, ...(lost ? { lost } : {}) }, area.id)
  if (!cut) return []
  const { park, level } = cut.act, how = { halls: 1, hall: kindOf(area.id), late: 0 } as const, his = new Set(area.site.pens.map((p) => p.id))
  const inPens = (all: readonly ZoneHatch[]): readonly ZoneHatch[] => all.filter((h) => h.stall === undefined && his.has(h.pen))
  const night = hatchesUnder(cut.act, how), found = inPens(night), brought = new Set(night.flatMap((h) => (h.stall !== undefined && his.has(h.pen) ? [h.pen] : [])))
  // One the night brings to a stall has a hatch in its own pen on any night that leaves it there, as the day does.
  const home = brought.size > 0 ? inPens(hatchesUnder(cut.act, how, false)).filter((h) => brought.has(h.pen)) : []
  return [...found, ...home].map(({ pen, at, gate, bed }): PenWays => ({
    pen, hatch: at, gate: gate.at, out: scale(sub(gate.outside, gate.inside), 1 / distance(gate.outside, gate.inside)),
    // One that breaks out by night leaves none; by day it has its own.
    bed: bed ?? bedIn(penSquare(level.animals.find((a) => a.pen === pen)!.cells, M), at, gate.at, park.own?.tunnels?.find((t) => t.pen === pen)?.path),
  }))
}
