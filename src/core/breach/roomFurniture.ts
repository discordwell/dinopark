/**
 * Branch home/room-art, 2026-12-22: what stands in a keeper room (src/contract/room.ts RoomLevel): the treatment bay behind
 * its glass, the dart rack, the lockers, the bench with the kettle, the board of the zone's pens, a trolley, the stores.
 * One layout, from the room alone, read by the walk below ground (`clearBelow`: you do not walk through a locker) and by
 * the frame (src/core/view/roomPieces.ts). Everything stands against a wall, clear of every tunnel's mouth, of the
 * all-clear and of the ground before it; the middle of the room is left open, so the way from any door to the all-clear is.
 */
import type { RoomLevel } from '../../contract/room.ts'
import { FURNITURE, type FurnitureKind, type StandsBy } from '../data/roomArt.ts'
import { CHEST } from '../data/keeperChest.ts'
import { ROOM } from '../data/room.ts'
import { distance, forward, type Bounds, type Vec2 } from '../geom/vec2.ts'
import { hallBoxes, panelBox, planOf, tunnelLegs } from './roomPlace.ts'

export interface Furniture {
  readonly kind: FurnitureKind | 'own' | 'chest'
  /** R354, `own`: which of the hall's own pieces. */
  readonly own?: number
  /** The middle of its back, on the wall's line. */
  readonly at: Vec2
  /** Into the room. */
  readonly front: Vec2
  /** The floor it stands on inside the room; null for what hangs on the wall or lies behind it. */
  readonly box: Bounds | null
  /** The part of its wall it takes, along `right` from the wall's middle. */
  readonly wall: string
  readonly from: number
  readonly to: number
}

/** The room's four sides: which way each lies from its middle, how far, and half its length. */
export function sidesOf(room: Pick<RoomLevel, 'room'>) {
  const { half } = room.room
  return [
    { name: 'north', o: { x: 0, z: -1 }, reach: half.z, long: half.x },
    { name: 'south', o: { x: 0, z: 1 }, reach: half.z, long: half.x },
    { name: 'west', o: { x: -1, z: 0 }, reach: half.x, long: half.z },
    { name: 'east', o: { x: 1, z: 0 }, reach: half.x, long: half.z },
  ] as const
}
/** Along a side to its right as you face it from inside. */
export const rightOf = (o: Vec2): Vec2 => ({ x: -o.z, z: o.x })

const known = new WeakMap<RoomLevel, readonly Furniture[]>()

/** The room's furniture. */
export function furnitureOf(room: RoomLevel): readonly Furniture[] {
  let all = known.get(room)
  if (all === undefined) known.set(room, (all = lay(room)))
  return all
}

const on = (p: Vec2, dir: Vec2, d: number): Vec2 => ({ x: p.x + dir.x * d, z: p.z + dir.z * d })
const boundsOf = (a: Vec2, b: Vec2): Bounds => ({ min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) } })
/** How far apart two boxes lie, along the axis that parts them most (0 where they meet). */
const apart = (a: Bounds, b: Bounds): number => Math.max(0, a.min.x - b.max.x, b.min.x - a.max.x, a.min.z - b.max.z, b.min.z - a.max.z)

/** How wide and how deep a piece is, how far it lies behind its wall, and what it stands near. */
interface Spec { readonly wide: number; readonly deep: number; readonly behind: number; readonly by: StandsBy }

function lay(room: RoomLevel): Furniture[] {
  const F = FURNITURE
  const out: Furniture[] = []
  const c = room.room.at
  const legs = room.hatches.flatMap((h) => tunnelLegs(h))
  const machine = panelBox(room)
  // The ground kept open: before the all-clear, and where you come in at each mouth.
  const lever = on(room.lever.at, forward(room.lever.facing), -F.clear.lever)
  const open: Bounds[] = [boundsOf(on(lever, rightOf(forward(room.lever.facing)), -1.2), on(on(room.lever.at, rightOf(forward(room.lever.facing)), 1.2), forward(room.lever.facing), 0.6))]
  for (const h of room.hatches) {
    const [a, b] = tunnelLegs(h)[0]!
    const d = distance(a, b)
    const inward = { x: (a.x - b.x) / d, z: (a.z - b.z) / d }
    const side = rightOf(inward)
    open.push(boundsOf(on(a, side, -F.clear.mouth), on(on(a, side, F.clear.mouth), inward, 2.4)))
  }
  const anchors: Record<'lever' | 'bay' | 'mouth' | 'bench' | 'far', () => readonly Vec2[]> = {
    lever: () => [room.lever.at],
    bay: () => out.filter((f) => f.kind === 'bay').map((f) => f.at),
    bench: () => out.filter((f) => f.kind === 'bench').map((f) => f.at),
    mouth: () => room.hatches.map((h) => h.mouth),
    far: () => [],
  }
  const toTerminal = forward(room.lever.facing)
  const turn: Readonly<Partial<Record<FurnitureKind, StandsBy>>> = F.turns[Math.abs(Math.round(c.x / 12) + 2 * Math.round(c.z / 12)) % F.turns.length]!
  // R354: a hall of its own has the board of its pens, and then what is its own; a later zone's room what of the keepers' it keeps besides, the bay before all, which takes a third of its walls.
  const plan = planOf(room), stands = hallBoxes(room), own = plan?.pieces, keeps = plan?.keeps ?? []
  type Laid = readonly [Furniture['kind'], Spec, number?]
  const kinds: readonly Laid[] = own === undefined ? (Object.entries(F.kinds) as [FurnitureKind, Spec][]) : [...(keeps.includes('bay') ? [['bay', F.kinds.bay] as const] : []), ['board', F.kinds.board], ...own.map((p) => ['own', { wide: p.wide, deep: p.deep, behind: 0, by: p.by }, p.own] as const), ...keeps.filter((k) => k !== 'bay').map((k) => [k, F.kinds[k]] as const)]
  // On the island's night the keepers' cupboard after all of it, where there is room left, so that nothing stands elsewhere for it.
  const chest: readonly Laid[] = room.hall === undefined || !CHEST.on ? [] : [['chest', { wide: CHEST.wide, deep: CHEST.deep, behind: 0, by: 'lever' }]]
  for (const [kind, spec, which] of [...kinds, ...chest]) {
    let best: { piece: Furniture; cost: number } | null = null
    // The cupboard, the last to be laid, finds its gap to a hand's breadth, close by what stands there and by a mouth's own frame.
    const last = kind === 'chest', between = last ? CHEST.clear.between : F.clear.between, corner = last ? CHEST.clear.corner : F.clear.corner, by = last ? CHEST.clear.mouth : 0
    const free = open.map((o, i) => (i === 0 ? o : { min: { x: o.min.x + by, z: o.min.z + by }, max: { x: o.max.x - by, z: o.max.z - by } }))
    for (const s of sidesOf(room)) {
      // The wall a hall's terminal stands against is the hall's own from corner to corner.
      if (own !== undefined && s.o.x * toTerminal.x + s.o.z * toTerminal.z > 0.5) continue
      const middle = on(c, s.o, s.reach)
      const u = rightOf(s.o)
      const front = { x: -s.o.x, z: -s.o.z }
      const reach = s.long - corner - spec.wide / 2
      for (let t = -reach; t <= reach + 1e-9; t += last ? 0.1 : 0.5) {
        const at = on(middle, u, t)
        const [from, to] = [t - spec.wide / 2, t + spec.wide / 2]
        // Its floor, in the room or behind the wall (the bay).
        const box = boundsOf(on(at, u, -spec.wide / 2), on(on(at, u, spec.wide / 2), front, spec.deep > 0 ? spec.deep : 0.1))
        const behind = spec.behind > 0 ? boundsOf(on(at, u, -spec.wide / 2), on(on(at, u, spec.wide / 2), front, -spec.behind)) : null
        if (free.some((o) => apart(o, box) <= 0) || apart(machine, box) < F.clear.machine) continue
        if (stands.some((o) => apart(o, box) < F.clear.stands)) continue
        if (out.some((f) => (f.wall === s.name && from < f.to + between && to > f.from - between) || (f.box !== null && spec.deep > 0 && apart(f.box, box) < between))) continue
        if (behind !== null && legs.some(([a, b]) => apart(behind, boundsOf(a, b)) < F.clear.tunnel)) continue
        const near = anchors[(kind === 'own' || kind === 'chest' ? undefined : turn[kind]) ?? spec.by]()
        const cost = near.length === 0 ? -distance(at, room.lever.at) : Math.min(...near.map((p) => distance(at, p)))
        if (best === null || cost < best.cost - 1e-9) best = { piece: { kind, at, front, box: spec.deep > 0 ? box : null, wall: s.name, from, to, ...(which === undefined ? {} : { own: which }) }, cost }
      }
    }
    if (best !== null) out.push(best.piece)
  }
  return out
}

/** The boxes in a room you cannot walk through, beside the all-clear's own (`panelBox`). */
export const furnitureBoxes = (room: RoomLevel): readonly Bounds[] => (ROOM.furnished ? furnitureOf(room).flatMap((f) => (f.box === null ? [] : [f.box])) : [])
