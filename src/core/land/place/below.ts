/**
 * His keepers' tunnels as the night digs them (R465): a covered cut of the land, square by square under the squares he laid them on. Whoever is in one is in the same world as everybody, with his feet lower: what is
 * over him is `over` of the square, and the ground goes on above it as it is.
 *
 * Every square is level round its middle and slopes in its outer half to where the next one begins, down to the lower of the two: under a pen, which is sunk, it lies lower than under a lawn. In a pen's last square the way comes
 * up to its door: straight in where it comes from behind the pen, else past the door along its side and up a stair behind it. At a yard an open ramp goes down to its arch.
 */
import type { LandBelow, LandGrate, LandHallDoor, LandPit, LandPoint, LandRamp, LandTunnel, LandTunnelDoor, LandTunnelMouth, LandTunnelWall } from '../../../contract/land.ts'
import type { SiteCell } from '../../../contract/ids.ts'
import type { LaidByDay, Overhead, TunnelSquare } from '../../../contract/park.ts'
import { LAND } from '../../data/land.ts'
import { CELL_WORLD_METRES as M } from '../../data/scale.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../../ids.ts'
import type { Site, SitePen } from './site.ts'
import type { Surface } from '../../../level/built.ts'

const { min, max, abs } = Math
const T = LAND.tunnel

/** The four sides, by the bit each has in `joins`. */
const SIDES = [{ bit: 1, x: 0, z: -1 }, { bit: 2, x: 1, z: 0 }, { bit: 4, x: 0, z: 1 }, { bit: 8, x: -1, z: 0 }] as const
type Side = (typeof SIDES)[number]
const opposite = (s: Side): Side => SIDES.find((o) => o.x === -s.x && o.z === -s.z)!
/** Under a walk or a house the cover is thick. */
export const coverOver = (over: Overhead): number => (over === 'walk' || over === 'house' ? T.cover.thick : T.cover.thin)

/** So far past the bars of an arch its tunnel goes on, under the stones of its crown. Ended at the bars it left a hair of the ground above between itself and the ramp, and who stood just there did not come on (island 1018, 2026-12-30). */
const CROWN = 0.3
/** What is dug for his tunnels: `below` goes into the land as it is, a mouth's ramp is an open cut like any other. */
export interface Dug { readonly below: LandBelow; readonly pits: readonly LandPit[]; readonly ramps: readonly LandRamp[] }

/** A pen's floor by night. */
type FloorOf = (p: SitePen) => number

export function tunnelsBelow(site: Site, floorOf: FloorOf): Dug | null {
  const squares = site.day.tunnels ?? []
  if (squares.length === 0) return null
  const m = site.m, by = new Map<number, TunnelSquare>(squares.map((s) => [s.cell, s])), middle = (c: number): Vec2 => cellCentreWorld(c as SiteCell, m)
  const penAt = (c: number): SitePen | undefined => { const p = middle(c); return site.pens.find(({ box }) => p.x > box.min.x && p.x < box.max.x && p.z > box.min.z && p.z < box.max.z) }
  const next = (c: number, s: Side): number | null => cellAt(cellX(c as SiteCell) + s.x, cellY(c as SiteCell) + s.z)
  /** How deep a square lies round its middle: under what is over it, or under a pen's own floor. */
  const own = new Map<number, number>(squares.map((s) => { const p = penAt(s.cell); return [s.cell, (p === undefined ? 0 : min(0, floorOf(p))) - coverOver(s.over) - T.high] }))
  const doors = new Map((site.day.penDoors ?? []).flatMap((d) => { const p = site.pens.find((q) => q.id === d.pen); return d.lies !== 'in the pen' || d.on === null || p === undefined || !by.has(d.on) ? [] : [[d.on as number, { d, p }] as const] }))
  /** The side of a pen's last square that its fence is on. */
  const behind = (c: number): Side | undefined => { const o = doors.get(c)?.d.out; return o === undefined ? undefined : SIDES.find((s) => s.x === -o.x && s.z === -o.z) }
  /** The height at which two squares meet; where a way comes to a pen's door from behind it stays as high as it came. */
  const meets = (c: number, s: Side): number => {
    const n = next(c, s)!, a = own.get(c)!, b = own.get(n) ?? a
    return behind(c) === s ? b : behind(n) === opposite(s) ? a : min(a, b)
  }

  const tunnels: LandTunnel[] = [], walls: LandTunnelWall[] = [], up: LandTunnelDoor[] = [], mouths: LandTunnelMouth[] = [], grates: LandGrate[] = [], pits: LandPit[] = [], ramps: LandRamp[] = []
  for (const s of squares) {
    const at = middle(s.cell), y = own.get(s.cell)!, joins = SIDES.filter((o) => (s.joins & o.bit) !== 0 && by.has(next(s.cell, o) ?? -1)), pieces: LandTunnel[] = []
    /** A straight piece in the square's own frame: `out` metres toward a side and `aside` to its right. */
    const piece = (o: Side, name: string, half: number, [u0, v0, y0]: readonly [number, number, number], [u1, v1, y1]: readonly [number, number, number]): void => {
      const put = (u: number, v: number, h: number): LandPoint => [at.x + o.x * u - o.z * v, at.z + o.z * u + o.x * v, h]
      pieces.push({ id: `below:${s.cell}:${name}`, cell: s.cell, over: s.over, half, a: put(u0, v0, y0), b: put(u1, v1, y1) })
    }
    const back = behind(s.cell), edge = m / 2, straight = back !== undefined && joins.includes(back), arms = joins.filter((o) => o !== back)
    if (arms.length > 0 || back === undefined) piece(SIDES[1], 'middle', T.half, [-T.half, 0, y], [T.half, 0, y])
    for (const o of arms) piece(o, `to:${o.bit}`, T.half, [T.half, 0, y], [edge, 0, meets(s.cell, o)])
    if (back !== undefined) {
      const { d, p } = doors.get(s.cell)!, floor = floorOf(p), door = edge - T.door.in, turn = edge - 2 * T.door.half
      const lands = straight ? meets(s.cell, back) : max(y, floor - (turn - door) * T.door.stair)
      if (arms.length > 0) {
        const aside = 2 * T.door.half + T.door.wall, from = T.half - 2 * T.door.half, climbs = straight ? T.half : max(T.half, turn - abs(lands - y) / T.door.climb)
        piece(back, 'past', T.door.half, [from, aside, y], [climbs, aside, y])
        piece(back, 'climb', T.door.half, [climbs, aside, y], [turn, aside, lands])
        piece(back, 'turn', T.door.half, [turn + T.door.half, aside + T.door.half, lands], [turn + T.door.half, -T.door.half, lands])
        piece(back, 'stair', T.door.half, [turn, 0, lands], [door, 0, floor])
      } else piece(back, 'stair', T.door.half, [edge, 0, lands], [door, 0, floor])
      up.push({ pen: d.pen, cell: s.cell, at: { x: at.x + back.x * door, z: at.z + back.z * door }, out: d.out, half: T.door.half, y: floor })
    }
    if (s.mouth === true) {
      // Under a walk it goes on to that one's edge, and comes up the steeper.
      // Where every side of the square is shut past its edge it ends short of that, by as much ground as it is wide: he comes up on to it, and sees along the fence to either side (a metre and a half till 2026-12-30: he had the fence before his face).
      const { out: o, on, free } = rampOf(site.day, s, site.shut), mid = rampMiddle(at, on), its = on === null ? y : floorOfPiece(pieces.find((p) => p.id.endsWith(`:to:${on.bit}`))!, mid.x, mid.z)
      const from = s.over === 'walk' ? LAND.half.walk + 0.4 : T.half, to = min(edge - (free ? 0.2 : 2 * T.half), from + -its / T.ramp), put = (u: number, v: number): Vec2 => ({ x: mid.x + o.x * u - o.z * v, z: mid.z + o.z * u + o.x * v }), [p, q] = [put(from, -T.half), put(to, T.half)], id = `mouth:${s.cell}`
      const [head, foot, crown] = [put(to, 0), put(from, 0), put(from + CROWN, 0)], wall = put(T.half, 0)
      pieces.push({ id: `below:${s.cell}:to:arch`, cell: s.cell, over: s.over, half: T.half, a: [wall.x, wall.z, its], b: [crown.x, crown.z, its] })
      pits.push({ id, arch: true, box: { min: { x: min(p.x, q.x), z: min(p.z, q.z) }, max: { x: max(p.x, q.x), z: max(p.z, q.z) } }, y: its, round: 0 })
      ramps.push({ id: `${id}:ramp`, pit: id, head: [head.x, head.z, 0], foot: [foot.x, foot.z, its], half: T.half })
      mouths.push({ cell: s.cell, at: foot, out: { x: o.x, z: o.z }, half: T.half, y: its, long: to - from })
    }
    // Where a piece goes on: to the next square, out of a door, up a ramp.
    const open = [...joins.map((o) => ({ x: at.x + o.x * edge, z: at.z + o.z * edge })), ...up.filter((d) => d.cell === s.cell).map((d) => d.at), ...mouths.filter((q) => q.cell === s.cell).map((q) => ({ x: q.at.x + q.out.x * CROWN, z: q.at.z + q.out.z * CROWN }))]
    tunnels.push(...pieces)
    // Where it lies by day; and where no tunnel is under that, for a pen's last square has its way up at the back, over the nearest of its floor.
    if (s.grate !== undefined) {
      const g = s.grate, on = pieces.map((p) => { const b = boxOfPiece(p), q = { x: max(b.min.x, min(b.max.x, g.x)), z: max(b.min.z, min(b.max.z, g.z)) }; return { p, q, d: abs(q.x - g.x) + abs(q.z - g.z) } }).reduce((a, b) => (b.d < a.d - 1e-9 ? b : a)), pen = penAt(s.cell)
      grates.push({ cell: s.cell, at: on.q, northSouth: g.northSouth, top: pen === undefined ? 0 : floorOf(pen), floor: floorOfPiece(on.p, on.q.x, on.q.z) })
    }
    walls.push(...wallsOf(pieces, open))
    // A passage that comes straight in from behind a pen is as wide as any, and the stair to its round door is narrower: what of the one stands out to either side of the other is wall. Till 2027-01-01 there was none, and the turf that hung there hid that one saw out into the night.
    if (back !== undefined && straight) for (const v of [1, -1]) {
      const on = (q: number): Vec2 => ({ x: at.x + back.x * edge - back.z * q * v, z: at.z + back.z * edge + back.x * q * v }), floor = meets(s.cell, back)
      walls.push({ a: on(T.door.half), b: on(T.half), from: floor, to: floor + T.high })
    }
  }
  return { below: { tunnels, grates, walls, doors: up, mouths }, pits, ramps }
}

/** Where a yard's ramp comes down: the side of its square it comes from; the way whose wall its arch is in, null: it is in the wall of the square's middle; whether nothing shuts him in at its head. */
export interface RampAt { readonly out: Side; readonly on: Side | null; readonly free: boolean }
/** The middle of the ground a ramp starts at: the square's own, or a quarter of the square along the way it goes off from. */
const rampMiddle = (at: Vec2, on: Side | null): Vec2 => (on === null ? at : { x: at.x + (on.x * M) / 4, z: at.z + (on.z * M) / 4 })
/**
 * Where the ramp of a yard's square comes down: from the side the arch looks to by day, else the yard's own, else any that no tunnel goes on by; and of those
 * the first at whose head nothing shuts him in (island 1007's landing had a pen's fence there, 2026-12-30). Where something does on each of them it is the yard's own: he comes up before its doors, and not against a pen or the
 * end of the land. Where a tunnel goes on by all four it goes off from one of these, beside the next: such a square had no arch till 2026-12-31, and all the pens that yard feeds had no way out below (island 6's landing, seven pens and its hall).
 */
export function rampOf(laid: Pick<LaidByDay, 'houses'>, s: TunnelSquare, shut: Site['shut']): RampAt {
  const at = cellCentreWorld(s.cell, M), joins = SIDES.filter((o) => (s.joins & o.bit) !== 0), yard = laid.houses.find((h) => h.what === 'yard' && SIDES.some((o) => h.cells.includes(cellAt(cellX(s.cell) + o.x, cellY(s.cell) + o.z) as SiteCell)))
  const its = yard === undefined ? undefined : SIDES.reduce((a, b) => { const to = (o: Side): number => (yard.at.x - at.x) * o.x + (yard.at.z - at.z) * o.z; return to(b) > to(a) ? b : a })
  // By day it looks to the south or to the east, whichever its yard is not behind (game/builder/staffway.ts `mouthEntity`).
  const looks = its === undefined ? undefined : its.x !== 0 ? (its.x > 0 ? SIDES[1] : SIDES[2]) : its.z > 0 ? SIDES[2] : SIDES[1]
  const order = [looks, its, ...SIDES].filter((o): o is Side => o !== undefined), alone = order.filter((o) => !joins.includes(o))
  const may = alone.length > 0 ? alone.map((out) => ({ out, on: null })) : order.flatMap((out) => joins.filter((on) => on.x * out.x + on.z * out.z === 0).map((on) => ({ out, on })))
  const open = may.find(({ out, on }) => headFree(rampMiddle(at, on), out, shut))
  return open !== undefined ? { ...open, free: true } : { ...(may.find((p) => p.out === its) ?? may[0]!), free: false }
}
/** Whether he comes up a ramp that goes down on that side of a place in a square's middle row to its very edge, and on from there. */
const headFree = (at: Vec2, o: Side, shut: Site['shut']): boolean => [3, 6, 9, M / 2 + 0.4, M / 2 + 1.2].every((u) => !shut({ x: at.x + o.x * u, z: at.z + o.z * u }))

/** The box a piece takes on the plan. */
export const boxOfPiece = ({ a, b, half }: Pick<LandTunnel, 'a' | 'b' | 'half'>): { readonly min: Vec2; readonly max: Vec2 } => {
  const wide = a[0] === b[0] ? { x: half, z: 0 } : { x: 0, z: half }
  return { min: { x: min(a[0], b[0]) - wide.x, z: min(a[1], b[1]) - wide.z }, max: { x: max(a[0], b[0]) + wide.x, z: max(a[1], b[1]) + wide.z } }
}
/** A piece's floor at a place on it. */
export const floorOfPiece = ({ a, b }: Pick<LandTunnel, 'a' | 'b'>, x: number, z: number): number => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]], l2 = dx * dx + dz * dz, t = l2 === 0 ? 0 : max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2))
  return a[2] + (b[2] - a[2]) * t
}

/** The walls round the pieces of a square: every side of them that no other piece lies against, but where one goes on (`open`, the middle of each way out). */
function wallsOf(pieces: readonly LandTunnel[], open: readonly Vec2[]): LandTunnelWall[] {
  const boxes = pieces.map((p) => ({ p, box: boxOfPiece(p) })), lines = (k: 'x' | 'z'): number[] => [...new Set(boxes.flatMap(({ box }) => [box.min[k], box.max[k]]))].sort((a, b) => a - b)
  const xs = lines('x'), zs = lines('z'), on = (x: number, z: number): LandTunnel | undefined => boxes.find(({ box: b }) => x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z)?.p, out: LandTunnelWall[] = []
  const add = (a: Vec2, b: Vec2, away: Vec2, p: LandTunnel): void => {
    const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, along = a.x === b.x ? 'z' : 'x'
    if (open.some((o) => abs((o.x - mid.x) * away.x + (o.z - mid.z) * away.z) < 0.05 && abs(o[along] - mid[along]) < p.half)) return
    const y = min(floorOfPiece(p, a.x, a.z), floorOfPiece(p, b.x, b.z)), to = max(floorOfPiece(p, a.x, a.z), floorOfPiece(p, b.x, b.z)) + T.high, last = out.at(-1)
    // One wall goes on in the next, where both are as high.
    if (last !== undefined && last.b.x === a.x && last.b.z === a.z && last.from === y && last.to === to && (last.a.x === b.x || last.a.z === b.z)) out[out.length - 1] = { ...last, b }
    else out.push({ a, b, from: y, to })
  }
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
    const [x0, x1, z0, z1] = [xs[i]!, xs[i + 1]!, zs[j]!, zs[j + 1]!], [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2], p = on(x, z)
    if (p === undefined) continue
    for (const { x: ox, z: oz } of SIDES) {
      const beside: Vec2 = { x: ox === 0 ? x : ox > 0 ? x1 + 0.005 : x0 - 0.005, z: oz === 0 ? z : oz > 0 ? z1 + 0.005 : z0 - 0.005 }
      if (on(beside.x, beside.z) !== undefined) continue
      add(oz === 0 ? { x: ox > 0 ? x1 : x0, z: z0 } : { x: x0, z: oz > 0 ? z1 : z0 }, oz === 0 ? { x: ox > 0 ? x1 : x0, z: z1 } : { x: x1, z: oz > 0 ? z1 : z0 }, { x: ox, z: oz }, p)
    }
  }
  return out
}

/**
 * The tunnels with the doors of the halls in their walls (`doors`: each doorway's middle and where one stands before it): the wall opens there. Till 2027-01-01 it ran on through every one of them, and two of four players walked by and never knew: the hand lay on concrete.
 */
export function withHalls(below: LandBelow, doors: readonly { readonly at: Vec2; readonly before: Vec2 }[]): LandBelow {
  const halls = doors.flatMap(({ at, before }): LandHallDoor[] => { const y = floorAtDoor(below, { at, before }), d = distance(at, before); return y === undefined ? [] : [{ at, out: { x: (before.x - at.x) / d, z: (before.z - at.z) / d }, half: T.hall, y }] })
  return halls.length === 0 ? below : { ...below, halls, walls: below.walls.flatMap((w) => halls.reduce<LandTunnelWall[]>((all, h) => all.flatMap((x) => openFor(x, h)), [w])) }
}
/** A wall without what of it runs through a doorway. */
function openFor(w: LandTunnelWall, { at, out, half, y }: LandHallDoor): readonly LandTunnelWall[] {
  const off = (p: Vec2): number => (p.x - at.x) * out.x + (p.z - at.z) * out.z, along = (p: Vec2): number => (p.z - at.z) * out.x - (p.x - at.x) * out.z
  if (abs(off(w.a)) > 0.3 || abs(off(w.b)) > 0.3 || w.to < y || w.from > y + T.high) return [w]
  const [s, e] = [along(w.a), along(w.b)], long = abs(e - s), on = (u: number): Vec2 => { const t = (u - s) / (e - s); return { x: w.a.x + (w.b.x - w.a.x) * t, z: w.a.z + (w.b.z - w.a.z) * t } }
  if (long < 1e-6 || max(s, e) <= -half || min(s, e) >= half) return [w]
  const way = e > s ? 1 : -1, near = -half * way, far = half * way
  return [...((near - s) * way > 0.02 ? [{ ...w, b: on(near) }] : []), ...((e - far) * way > 0.02 ? [{ ...w, a: on(far) }] : [])]
}

/** Where the lamps hang, under the ceiling: in the middle of each square, or where an iron grate lies there some steps along one of its ways; and one where two squares meet (`joint`). */
export function lampsBelow(below: LandBelow): { readonly cell: SiteCell; readonly at: Vec2; readonly y: number; readonly joint?: true }[] {
  const joints = new Map(below.tunnels.filter((t) => /:to:\d/.test(t.id)).map((t) => [`${Math.round(t.b[0])},${Math.round(t.b[1])}`, { cell: t.cell, at: { x: t.b[0], z: t.b[1] }, y: t.b[2] + LAND.tunnel.high, joint: true as const }]))
  return [...joints.values(), ...below.tunnels.filter((t) => t.id.endsWith(':middle')).map((t) => {
    const mid = { x: (t.a[0] + t.b[0]) / 2, z: (t.a[1] + t.b[1]) / 2 }, holes = below.grates.filter((g) => g.cell === t.cell).map((g) => ({ at: g.at, half: halfOfGrate(g) })), clear = ({ at: p }: { readonly at: Vec2 }): boolean => holes.every((h) => abs(p.x - h.at.x) > h.half.x + 0.5 || abs(p.z - h.at.z) > h.half.z + 0.5)
    const along = below.tunnels.filter((q) => q.cell === t.cell && q.id.includes(':to:')).flatMap((q) => [0.15, 0.3, 0.45].map((s) => ({ at: { x: q.a[0] + (q.b[0] - q.a[0]) * s, z: q.a[1] + (q.b[1] - q.a[1]) * s }, y: q.a[2] + (q.b[2] - q.a[2]) * s })))
    const own = { at: mid, y: t.a[2] }, { at, y } = [own, ...along].find(clear) ?? own
    return { cell: t.cell, at, y: y + LAND.tunnel.high }
  })]
}

/** Half an iron grate's size, x and z: its long side along the tunnel. */
export const halfOfGrate = (g: Pick<LandGrate, 'northSouth'>): Vec2 => (g.northSouth ? { x: LAND.tunnel.grate.across, z: LAND.tunnel.grate.along } : { x: LAND.tunnel.grate.along, z: LAND.tunnel.grate.across })

/**
 * What stands up out of a pen's ground where a tunnel comes to its round door: the roof of the stair with its turf, low at its back and as high as the door before. It is stood on as any floor is, and so nobody is put,
 * nor comes, under it on the pen's own ground, which goes on through it.
 */
export function humpsBelow(below: LandBelow): Surface[] {
  const up = T.high + 0.05
  return below.doors.flatMap((d) => below.tunnels.filter((t) => t.cell === d.cell && /:(climb|turn|stair)$/.test(t.id)).flatMap((t): Surface[] => {
    const { min: lo, max: hi } = boxOfPiece(t), axis = t.a[0] !== t.b[0] ? 'x' : 'z', k = axis === 'x' ? 0 : 1, [p, q] = t.a[k] <= t.b[k] ? [t.a, t.b] : [t.b, t.a], y0 = p[2] + up, y1 = q[2] + up
    if (max(y0, y1) <= d.y) return []
    if (y0 === y1) return [{ box: { min: lo, max: hi }, axis: null, y0, y1 }]
    // Of one that comes up out of the ground, what is over it.
    const cut = p[k] + ((q[k] - p[k]) * (d.y - y0)) / (y1 - y0)
    if (y0 < d.y) return [{ box: { min: { ...lo, [axis]: cut }, max: hi }, axis, y0: d.y, y1 }]
    if (y1 < d.y) return [{ box: { min: lo, max: { ...hi, [axis]: cut } }, axis, y0, y1: d.y }]
    return [{ box: { min: lo, max: hi }, axis, y0, y1 }]
  }))
}

/**
 * Where the air of a passage that comes up to a round door lies in the ground above it, as boxes on the plan: the pen's floor, which goes on over and through it, is open there, and the hump stands over that. Until 2027-01-01 the pen's turf went across every such passage as a sheet, at
 * his knees or before his eyes ("turf across the tunnel", 87 s). `ground`: how high that is at a place.
 */
export function openOver(below: LandBelow, ground: (x: number, z: number) => number): { readonly at: Vec2; readonly half: Vec2 }[] {
  const doors = new Set(below.doors.map((d) => d.cell)), EVERY = 0.5
  return below.tunnels.filter((t) => doors.has(t.cell)).flatMap((t) => {
    const { min: lo, max: hi } = boxOfPiece(t), x = t.a[0] !== t.b[0], [from, to] = x ? [lo.x, hi.x] : [lo.z, hi.z], n = max(1, Math.round((to - from) / EVERY)), out: { at: Vec2; half: Vec2 }[] = []
    const box = (u0: number, u1: number): void => void out.push(x ? { at: { x: (u0 + u1) / 2, z: (lo.z + hi.z) / 2 }, half: { x: (u1 - u0) / 2, z: (hi.z - lo.z) / 2 } } : { at: { x: (lo.x + hi.x) / 2, z: (u0 + u1) / 2 }, half: { x: (hi.x - lo.x) / 2, z: (u1 - u0) / 2 } })
    let since: number | null = null
    for (let k = 0; k <= n; k++) {
      const u = from + ((to - from) * k) / n, mid = min(to - 0.01, u + EVERY / 2), p: Vec2 = x ? { x: mid, z: (lo.z + hi.z) / 2 } : { x: (lo.x + hi.x) / 2, z: mid }, floor = floorOfPiece(t, p.x, p.z), top = ground(p.x, p.z)
      const meets = k < n && top > floor + 0.04 && top < floor + T.high + 0.05
      if (meets && since === null) since = u
      if (!meets && since !== null) { box(since, u); since = null }
    }
    return out
  })
}

/** The highest ceiling of a tunnel that lies under any of a round thing, or -Infinity: what stands on the ground goes no deeper than that. */
export function roofUnder(below: LandBelow | undefined, at: Vec2, radius: number): number {
  if (below === undefined) return -Infinity
  let roof = -Infinity
  const [i0, i1, j0, j1] = [at.x - radius, at.x + radius, at.z - radius, at.z + radius].map((v) => Math.floor(v / M)) as [number, number, number, number]
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const c = cellAt(i, j)
    if (c !== null) for (const { tunnel, min: lo, max: hi } of piecesIn(below, c)) if (at.x + radius > lo.x && at.x - radius < hi.x && at.z + radius > lo.z && at.z - radius < hi.z) roof = max(roof, max(tunnel.a[2], tunnel.b[2]) + T.high)
  }
  return roof
}

/** The floor of the tunnel under a place, however high whoever asks for it stands; undefined: there is none. */
export function floorBelow(below: LandBelow | undefined, x: number, z: number): number | undefined {
  const c = below === undefined ? null : cellAt(Math.floor(x / M), Math.floor(z / M)), its = c === null ? undefined : piecesIn(below!, c).find(({ min: lo, max: hi }) => x >= lo.x && x <= hi.x && z >= lo.z && z <= hi.z)
  return its === undefined ? undefined : floorOfPiece(its.tunnel, x, z)
}
/**
 * The floor of his tunnel before a hall's door that stands in the wall of one; undefined for a door on the ground, also where a tunnel goes by under it: that goes on behind such a door. By the map alone the nest's own way down was taken for a door
 * of the tunnel under it: its leaf stood across that, shut, and he who stood before the nest had nothing under his hand (island 26, 2027-01-01).
 */
export function floorAtDoor(below: LandBelow | undefined, { at, before }: { readonly at: Vec2; readonly before: Vec2 }): number | undefined {
  const d = distance(at, before), y = d === 0 ? undefined : floorBelow(below, before.x, before.z), by = BEHIND / d
  return y === undefined || floorBelow(below, at.x + (at.x - before.x) * by, at.z + (at.z - before.z) * by) !== undefined ? undefined : y
}
/** So far behind a door in a tunnel's wall is the earth, metres. */
const BEHIND = 0.3
/** The piece of tunnel a place lies in at a height: its floor and its ceiling there. Null: none, or he is over it. */
export interface Within { readonly tunnel: LandTunnel; readonly floor: number; readonly roof: number }
const index = new WeakMap<LandBelow, ReadonlyMap<number, readonly { readonly tunnel: LandTunnel; readonly min: Vec2; readonly max: Vec2 }[]>>()
const piecesIn = (below: LandBelow, cell: number): readonly { readonly tunnel: LandTunnel; readonly min: Vec2; readonly max: Vec2 }[] => {
  let all = index.get(below)
  if (all === undefined) {
    const by = new Map<number, { tunnel: LandTunnel; min: Vec2; max: Vec2 }[]>()
    for (const tunnel of below.tunnels) { const of = by.get(tunnel.cell); if (of === undefined) by.set(tunnel.cell, [{ tunnel, ...boxOfPiece(tunnel) }]); else of.push({ tunnel, ...boxOfPiece(tunnel) }) }
    index.set(below, (all = by))
  }
  return all.get(cell) ?? []
}
export function tunnelAt(below: LandBelow | undefined, x: number, z: number, y: number): Within | null {
  if (below === undefined) return null
  const c = cellAt(Math.floor(x / M), Math.floor(z / M))
  if (c === null) return null
  for (const { tunnel, min: lo, max: hi } of piecesIn(below, c)) {
    if (x < lo.x || x > hi.x || z < lo.z || z > hi.z) continue
    const floor = floorOfPiece(tunnel, x, z), roof = floor + T.high
    if (y < roof && y > floor - T.under) return { tunnel, floor, roof }
  }
  return null
}
