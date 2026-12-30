/**
 * Unit `breach-core`. What a keeper room is made of, for every zone that has one (zones.ts lays them, rooms.ts is what the hands do in
 * them): where its machine stands, its pens' fences with their keeper's gates, and its state as the night begins. Made as
 * lane/room's prototype of one zone, 2026-12-20; the prototype itself went on 2026-12-22, every zone having its room.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { RoomLevel, RoomNight, ZoneRoom } from '../../contract/room.ts'
import type { Collider } from '../geom/shapes.ts'
import { KEEPER_GATE, ROOM } from '../data/room.ts'
import { add, distance, dot, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../ids.ts'
import { gateInside, type Door } from '../../level/geometry.ts'
import * as exact from '../geom/exactMath.ts'

/** The yaw that looks from `from` toward `to` (PlayerState.yaw: 0 faces north, -z; positive turns left). */
export const yawTo = (from: Vec2, to: Vec2): number => exact.atan2(-(to.x - from.x), -(to.z - from.z))

/**
 * The lever's panel stands against the middle of one of the room's walls, the one whose middle is farthest from every
 * tunnel's mouth (the hand's walk, 2026-12-20: against the north wall it stood in the mouth of pen 2's tunnel); you stand
 * ROOM.leverOffWallMetres before it, facing it. Ties go north, south, west, east.
 */
export function leverOf(at: Vec2, mouths: readonly Vec2[]): RoomLevel['lever'] {
  const { x: hx, z: hz } = ROOM.half
  const off = ROOM.leverOffWallMetres
  const walls = [
    { wall: { x: at.x, z: at.z - hz }, at: { x: at.x, z: at.z - hz + off }, facing: 0 },
    { wall: { x: at.x, z: at.z + hz }, at: { x: at.x, z: at.z + hz - off }, facing: Math.PI },
    { wall: { x: at.x - hx, z: at.z }, at: { x: at.x - hx + off, z: at.z }, facing: Math.PI / 2 },
    { wall: { x: at.x + hx, z: at.z }, at: { x: at.x + hx - off, z: at.z }, facing: -Math.PI / 2 },
  ]
  const clear = (p: Vec2): number => Math.min(Infinity, ...mouths.map((m) => distance(m, p)))
  const best = walls.reduce((a, b) => (clear(b.wall) > clear(a.wall) + 1e-9 ? b : a))
  return { at: best.at, facing: best.facing }
}

/** The middle of a pen's big gate on its fence line, and the fence's outward direction there. */
export function mainGate(door: Door, m: number): { readonly at: Vec2; readonly out: Vec2 } {
  const a = cellCentreWorld(door.inside, m)
  const b = cellCentreWorld(door.outside, m)
  return { at: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, out: { x: Math.sign(b.x - a.x), z: Math.sign(b.z - a.z) } }
}

/**
 * The zone's pens fenced whole as a held pen's is (src/level/geometry.ts), whatever their animal did: the big gate shut
 * (`gate:<pen>:shut`), the keeper's gate a gap in the fence, shut (`fence:<pen>:keeper`) unless the pen is out. 09 rule 10:
 * "Fences and gates stand in every state". Whatever the level stood at the pen's fence before (an open gate's piers and
 * leaves) goes.
 */
export function zoneFences(act: Pick<BreachAct, 'park' | 'level'>, room: Pick<ZoneRoom, 'pens'>): Collider[] {
  const { park, level } = act
  const m = level.cellWorldMetres
  const T = 0.3
  const out: Collider[] = []
  const wall = (id: string, a: Vec2, b: Vec2): void => {
    out.push({ id, shape: { kind: 'wall', a, b, thickness: T }, blocksMove: true, blocksSight: false })
  }
  const glass = (c: SiteCell | null): boolean => c !== null && level.grid[c] === 'glass'
  for (const h of room.pens) {
    const cells = level.animals.find((a) => a.pen === h.pen)!.cells
    const own = new Set(cells)
    const door = gateInside(park, park.pens.find((p) => p.id === h.pen)!)
    for (const c of cells) {
      if (glass(c)) continue
      const x = cellX(c)
      const y = cellY(c)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const n = cellAt(x + dx, y + dy)
        if ((n !== null && own.has(n)) || glass(n)) continue
        const ex = dx > 0 ? (x + 1) * m : x * m
        const ez = dy > 0 ? (y + 1) * m : y * m
        const [a, b] = dx !== 0 ? [{ x: ex, z: y * m }, { x: ex, z: (y + 1) * m }] : [{ x: x * m, z: ez }, { x: (x + 1) * m, z: ez }]
        const id = `fence:${h.pen}:${c}:${n ?? 'edge'}`
        if (c === door.inside && n === door.outside) {
          // The big gate, shut, in its gap (as geometry.ts lays a held pen's).
          const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }
          const u = scale(sub(b, a), 1 / distance(a, b))
          const half = 3
          wall(`fence:${h.pen}:gate:a`, a, sub(mid, scale(u, half)))
          wall(`fence:${h.pen}:gate:b`, add(mid, scale(u, half)), b)
          // The small door in it (`PenNight.front`), where the pen is empty, stands open; any other is gone through by the hand's own move (rooms.ts).
          const [from, to] = [sub(mid, scale(u, half)), add(mid, scale(u, half))], open = h.front !== undefined && h.hold === 'out' ? h.front.at : null, by = open === null ? 0 : KEEPER_GATE.widthMetres / 2, along = open === null ? 0 : dot(sub(open, from), u)
          if (open === null) wall(`gate:${h.pen}:shut`, from, to)
          else {
            if (along > by) wall(`gate:${h.pen}:shut:a`, from, add(from, scale(u, along - by)))
            if (along + by < 2 * half) wall(`gate:${h.pen}:shut:b`, add(from, scale(u, along + by)), to)
          }
          continue
        }
        // The keeper's gate's gap, where its middle lies on this edge; or the small door's, where that is not in the big gate.
        const g = (h.front ?? h.gate).at
        const onEdge = Math.abs(dot(sub(g, a), { x: -(b.z - a.z), z: b.x - a.x })) / distance(a, b) < 1e-6
        const t = dot(sub(g, a), sub(b, a)) / exact.square(distance(a, b))
        if (onEdge && t > 0 && t < 1) {
          const u = scale(sub(b, a), 1 / distance(a, b))
          const half = KEEPER_GATE.widthMetres / 2
          if (distance(a, g) > half) wall(`${id}:a`, a, sub(g, scale(u, half)))
          if (distance(b, g) > half) wall(`${id}:b`, add(g, scale(u, half)), b)
          if (h.hold !== 'out') wall(`fence:${h.pen}:keeper`, sub(g, scale(u, half)), add(g, scale(u, half)))
          continue
        }
        wall(id, a, b)
      }
    }
  }
  return out
}

/** The room's state at the start: the lever up, and nobody through any gate. */
export function startRoom(room: Pick<ZoneRoom, 'pens'>): RoomNight {
  return { lever: 0, gates: room.pens.map(() => null) }
}
