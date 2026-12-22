/**
 * Unit `breach-core`. What a keeper room is made of, for every zone that has one (zones.ts lays them, rooms.ts is what the hands do in
 * them): where its machine stands, its pens' fences with their keeper's gates, and its state as the night begins. Made as
 * lane/room's prototype of one zone, 2026-12-20; the prototype itself went on 2026-12-22, every zone having its room.
 */
import type { PlayerState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { SiteCell, Tick } from '../../contract/ids.ts'
import type { RoomHatch, RoomLevel, RoomNight } from '../../contract/room.ts'
import type { Collider } from '../geom/shapes.ts'
import { KEEPER_GATE, ROOM } from '../data/room.ts'
import { add, distance, dot, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'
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
 * The keeper's gate: on the side of the pen's square nearest the hatch, at the hatch's foot on it, moved along the fence
 * clear of the big gate when it stands on the same side (KEEPER_GATE.clearOfGateMetres).
 */
function keeperGate(sq: Bounds, hatch: Vec2, big: { readonly at: Vec2; readonly out: Vec2 }, m: number): RoomHatch['gate'] {
  const sides = [
    { out: { x: 0, z: -1 }, d: hatch.z - sq.min.z },
    { out: { x: 0, z: 1 }, d: sq.max.z - hatch.z },
    { out: { x: -1, z: 0 }, d: hatch.x - sq.min.x },
    { out: { x: 1, z: 0 }, d: sq.max.x - hatch.x },
  ].sort((a, b) => a.d - b.d)
  const side = sides[0]!.out
  const alongX = side.z !== 0
  const fixed = alongX ? (side.z < 0 ? sq.min.z : sq.max.z) : side.x < 0 ? sq.min.x : sq.max.x
  const lo = (alongX ? sq.min.x : sq.min.z) + KEEPER_GATE.widthMetres
  const hi = (alongX ? sq.max.x : sq.max.z) - KEEPER_GATE.widthMetres
  let along = Math.min(hi, Math.max(lo, alongX ? hatch.x : hatch.z))
  if (big.out.x === side.x && big.out.z === side.z) {
    const g = alongX ? big.at.x : big.at.z
    if (Math.abs(along - g) < KEEPER_GATE.clearOfGateMetres) {
      const up = g + KEEPER_GATE.clearOfGateMetres
      const down = g - KEEPER_GATE.clearOfGateMetres
      along = up <= hi && (Math.abs(up - along) <= Math.abs(down - along) || down < lo) ? up : down
    }
  }
  // The whole gate in one cell's edge of the fence, so one edge holds its gap.
  const k = Math.floor(along / m)
  along = Math.min((k + 1) * m - KEEPER_GATE.widthMetres, Math.max(k * m + KEEPER_GATE.widthMetres, along))
  const at = alongX ? { x: along, z: fixed } : { x: fixed, z: along }
  return { at, facing: yawTo(at, add(at, side)), inside: add(at, scale(side, -KEEPER_GATE.stepMetres)), outside: add(at, scale(side, KEEPER_GATE.stepMetres)) }
}

/**
 * The zone's pens fenced whole as a held pen's is (src/level/geometry.ts), whatever their animal did: the big gate shut
 * (`gate:<pen>:shut`), the keeper's gate a gap in the fence, shut (`fence:<pen>:keeper`) unless the pen is out. 09 rule 10:
 * "Fences and gates stand in every state". Whatever the level stood at the pen's fence before (an open gate's piers and
 * leaves) goes.
 */
export function zoneFences(act: Pick<BreachAct, 'park' | 'level'>, room: Pick<RoomLevel, 'hatches'>): Collider[] {
  const { park, level } = act
  const m = level.cellWorldMetres
  const T = 0.3
  const out: Collider[] = []
  const wall = (id: string, a: Vec2, b: Vec2): void => {
    out.push({ id, shape: { kind: 'wall', a, b, thickness: T }, blocksMove: true, blocksSight: false })
  }
  const glass = (c: SiteCell | null): boolean => c !== null && level.grid[c] === 'glass'
  for (const h of room.hatches) {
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
          wall(`gate:${h.pen}:shut`, sub(mid, scale(u, half)), add(mid, scale(u, half)))
          continue
        }
        // The keeper's gate's gap, where its middle lies on this edge.
        const g = h.gate.at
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

/** The room's state at the start: every wheel unturned, every hatch shut, the lever up. */
export function startRoom(room: RoomLevel, tick: Tick): RoomNight {
  return { wheels: room.hatches.map(() => 0), hatches: room.hatches.map(() => ({ state: 'shut' as const, since: tick })), lever: 0, gates: room.hatches.map(() => null) }
}

// ---------------------------------------------------------------- the held pen (09 rule 3)

// ---------------------------------------------------------------- one tick

/** Whether you can work the lever from where you stand (in the room, before its panel). */
export const atLever = (room: RoomLevel, player: PlayerState): boolean => player.underground !== null && distance(player.at, room.lever.at) <= ROOM.machineReachMetres

/** 09 rule 7's window, from below: whether a living animal stands at a hatch (within ROOM.windowMetres of it, above). */
export const watched = (hatch: Vec2, actors: readonly { readonly mode: string; readonly at: Vec2 }[]): boolean => actors.some((a) => a.mode !== 'dead' && distance(a.at, hatch) <= ROOM.windowMetres)
