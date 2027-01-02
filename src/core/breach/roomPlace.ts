/**
 * Unit `breach-core`: where things are under and round the zones' rooms (src/contract/room.ts): which pen a pair or a large animal
 * keeps and where it is in it (09 rule 3), and the ground below, the rooms and their tunnels. Apart from rooms.ts so the animals'
 * spawn and the player's walk read it without the rooms' rules.
 */
import type { PackId, PenId, SiteCell } from '../../contract/ids.ts'
import type { BreachState, PlayerState } from '../../contract/breach.ts'
import { cellX, cellY } from '../ids.ts'
import type { LandTunnelMouth } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { HallWay, PenNight, RoomLevel, RoomsNight, ZoneRoom } from '../../contract/room.ts'
import { floorAtDoor } from '../land/place/below.ts'
import { ARCH, HOLDER, KEEPER_GATE, PEN_WAYS, ROOM } from '../data/room.ts'
import type { Kind } from '../data/areas.ts'
import { hallOf, type HallPlan } from '../data/halls.ts'
import { LATER } from '../data/laterHalls.ts'
import { LIFT } from '../data/chair.ts'
import * as exact from '../geom/exactMath.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { furnitureBoxes } from './roomFurniture.ts'
import { townSide } from './townWall.ts'
import { below, groundAt, worldOf } from '../ground/world.ts'
import { collidersIn } from '../geom/colliders.ts'
import { gapTo, raySpan, type Collider } from '../geom/shapes.ts'
import { aloft, offTheGround, inATunnel } from './aloft.ts'
import { add, distance, dot, forward, length, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'

/** The pen of a zone `pack` holds, if it holds one. */
export function holderOf(level: Pick<BreachLevel, 'rooms'>, pack: PackId | null): PenNight | undefined {
  if (pack === null || level.rooms === undefined) return undefined
  for (const r of level.rooms) for (const h of r.pens) if (h.holder?.pack === pack) return h
  return undefined
}

/** The zone of a pen and its place among that zone's pens, or null. */
export function penOf(level: Pick<BreachLevel, 'rooms'>, pen: PenId | null): { readonly zone: number; readonly n: number; readonly at: PenNight } | null {
  if (pen === null || level.rooms === undefined) return null
  for (const [zone, r] of level.rooms.entries()) { const n = r.pens.findIndex((h) => h.pen === pen); if (n >= 0) return { zone, n, at: r.pens[n]! } }
  return null
}
/** The zone of a way down by its name (`PlayerState.underground`), and its place among that zone's ways; null: he is not below. */
export function wayOf(level: Pick<BreachLevel, 'rooms'>, id: PenId | null): { readonly zone: number; readonly n: number; readonly at: HallWay } | null {
  if (id === null || level.rooms === undefined) return null
  for (const [zone, r] of level.rooms.entries()) { const n = r.ways.findIndex((w) => w.id === id); if (n >= 0) return { zone, n, at: r.ways[n]! } }
  return null
}

/** home/rooms: the pen an animal spends the night in as its zone has it (PenKept): a pair's by its pack, a large animal's by its own. Null for any other. */
export function keptPenOf(level: Pick<BreachLevel, 'rooms'>, a: { readonly pack: PackId | null; readonly pen: PenId | null }): { readonly zone: number; readonly n: number; readonly at: PenNight } | null {
  if (level.rooms === undefined) return null
  const found = penOf(level, a.pack === null ? a.pen : (holderOf(level, a.pack)?.pen ?? null))
  return found === null || found.at.keeps === undefined || found.at.keeps.pack !== a.pack ? null : found
}

/** The zone below whose ground you are, by the way you came down. */
export const zoneBelow = (level: Pick<BreachLevel, 'rooms'>, player: Pick<PlayerState, 'underground'>): ZoneRoom | undefined => {
  const at = wayOf(level, player.underground)
  return at === null ? undefined : level.rooms![at.zone]
}

/** The ground of a pen as its zone has it: the stall in a heart it stands in, else its pen's square. */
export const penGround = (level: Pick<BreachLevel, 'animals' | 'cellWorldMetres'>, h: Pick<PenNight, 'pen' | 'stall'>): Bounds => h.stall ?? penSquare(level.animals.find((a) => a.pen === h.pen)!.cells, level.cellWorldMetres)

/** Whether a sleeping or feeding pen's animals are up (or it was held from the start). */
export const isUp = (rooms: RoomsNight | undefined, at: { readonly zone: number; readonly n: number }): boolean => rooms?.zones[at.zone]?.risen[at.n] != null

/** The length of a closed ring of points. */
export const ringLength = (ring: readonly Vec2[]): number => ring.reduce((t, p, i) => t + distance(p, ring[(i + 1) % ring.length]!), 0)

/** Where the point `s` metres along a closed ring of points lies (any `s`, either way round). */
export function alongRing(ring: readonly Vec2[], s: number): Vec2 {
  const total = ringLength(ring)
  let left = ((s % total) + total) % total
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!
    const b = ring[(i + 1) % ring.length]!
    const d = distance(a, b)
    if (left <= d) return add(a, scale(sub(b, a), d === 0 ? 0 : left / d))
    left -= d
  }
  return ring[0]!
}

/** 09 rule 3: where the i-th of a pen's pair spends the night: on its round at `tick`, or lying or eating. Null for any other pack. */
export function holderSpot(level: Pick<BreachLevel, 'rooms'>, pack: PackId, i: number, tick: number): Vec2 | null {
  const h = holderOf(level, pack)?.holder
  if (h === undefined) return null
  const kept = keptPenOf(level, { pack, pen: null })
  return kept === null ? null : kept.at.hold === 'held' ? onRound(kept.at, i, tick).at : layAt(kept.at, i)
}

/**
 * 09 rule 3, a hunter's sight (HUNTER_SIGHT.tetherMetres): a held pen's ground is its round, so the place a warned holder
 * holds to is the point of its round nearest you, not its pen's corner cell. Null for any other pack.
 */
export function holderHome(level: Pick<BreachLevel, 'rooms'>, pack: PackId, player: Vec2): Vec2 | null {
  const ring = holderOf(level, pack)?.holder?.ring
  if (ring === undefined) return null
  const near = ring.map((a, i) => nearestOnSegment(player, a, ring[(i + 1) % ring.length]!))
  return near.reduce((best, q) => (distance(q, player) < distance(best, player) ? q : best))
}

/** home/rooms: where the i-th of a pen's animals is on its round at `tick`: along its ring at its pace, stopping at each corner to listen. The second of a pair is HOLDER.gapMetres behind. */
export function onRound(h: PenNight, i: number, tick: number): { readonly at: Vec2; readonly listens: boolean } {
  const keeps = h.keeps!
  const W = keeps.pack === null ? PEN_WAYS.large : PEN_WAYS.pair, pace = keeps.pace ?? W.pace
  const n = keeps.ring.length
  let t = (tick * TICK_SECONDS) % keeps.roundSeconds
  let along = 0
  for (let k = 0; k < n; k++) {
    const side = distance(keeps.ring[k]!, keeps.ring[(k + 1) % n]!)
    if (t < side / pace) return { at: alongRing(keeps.ring, along + t * pace - i * HOLDER.gapMetres), listens: false }
    t -= side / pace
    along += side
    // Over a grate a pair goes on, and a large one halts for a moment.
    const stops = keeps.over?.includes((k + 1) % n) !== true ? W.stopSeconds : keeps.pack === null ? PEN_WAYS.large.gratesSeconds : 0
    if (t < stops) return { at: alongRing(keeps.ring, along - i * HOLDER.gapMetres), listens: true }
    t -= stops
  }
  return { at: alongRing(keeps.ring, along - i * HOLDER.gapMetres), listens: true }
}

/** home/rooms: where the i-th of a sleeping or feeding pen's animals lies or eats: side by side across the way to its door. */
export function layAt(h: PenNight, i: number): Vec2 {
  const { at, pack } = h.keeps!
  if (pack === null) return at
  const to = sub(h.gate.inside, at)
  const long = Math.max(1e-6, length(to))
  return add(at, scale({ x: -to.z / long, z: to.x / long }, (i - 0.5) * PEN_WAYS.apartMetres))
}

// ---------------------------------------------------------------- below ground

/** How high the floor lies before a way's door: in his tunnel, in a house, or on the ground; undefined on a night without heights. */
export function beforeDoor(level: BreachLevel, w: HallWay): number | undefined {
  if (level.heights === undefined) return undefined
  return floorAtDoor(level.land?.below, w.door) ?? groundAt(level, w.door.before)
}
/** Whether a way's door stands in the wall of one of his tunnels. */
export const inHisTunnel = (level: Pick<BreachLevel, 'land'>, { door }: HallWay): boolean => floorAtDoor(level.land?.below, door) !== undefined
const deeper = new WeakMap<RoomLevel, number>()
/** How much lower than ROOM.floorDepthMetres a hall and its passages lie: as far as the lowest of its doors. */
export function depthUnder(level: BreachLevel, room: RoomLevel): number {
  let d = deeper.get(room)
  if (d === undefined) deeper.set(room, (d = Math.max(0, ...room.ways.map((w) => -(beforeDoor(level, w) ?? 0)))))
  // R402: a hall one is let down into from the cable lies deeper, so that the shaft is a shaft.
  return d + (level.own?.lines?.some((c) => c.lift !== undefined) === true ? LIFT.deeper : 0)
}

/** The point of the segment a-b nearest `p`. */
export function nearestOnSegment(p: Vec2, a: Vec2, b: Vec2): Vec2 {
  const ab = sub(b, a)
  const l2 = dot(ab, ab)
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2))
  return add(a, scale(ab, t))
}

/** The distance from `p` to the segment a-b. */
const toSegment = (p: Vec2, a: Vec2, b: Vec2): number => distance(p, nearestOnSegment(p, a, b))

/** R354: what a hall is that is a room of its own, its kind's or a later zone's small one; undefined: the keepers' room as every park has it. */
export const planOf = (room: Pick<RoomLevel, 'hall' | 'plan'>): HallPlan | undefined => (room.plan === undefined ? hallOf(room.hall) : LATER[room.plan])
/** Whose whole hall it is, with all that is in it and happens in it; undefined: nobody's: a later zone's small room, or a night of one park. */
export const hallKind = (room: Pick<RoomLevel, 'hall' | 'plan'>): Kind | undefined => (room.plan === undefined ? room.hall : undefined)

/** The facing (an entity's: local +Z turned) of a hall's own frame, whose +Z goes to its terminal. */
export const hallFacing = (room: Pick<RoomLevel, 'lever'>): number => { const f = forward(room.lever.facing); return exact.atan2(f.x, f.z) }

/** A place of a hall's own frame (data/halls.ts) in the world, and the way back. */
export function hallPoint(room: Pick<RoomLevel, 'lever' | 'room'>, { x, z }: Vec2): Vec2 {
  const f = forward(room.lever.facing)
  return { x: room.room.at.x + x * f.z + z * f.x, z: room.room.at.z - x * f.x + z * f.z }
}
export function inHallFrame(room: Pick<RoomLevel, 'lever' | 'room'>, p: Vec2): Vec2 {
  const f = forward(room.lever.facing), d = sub(p, room.room.at)
  return { x: d.x * f.z - d.z * f.x, z: d.x * f.x + d.z * f.z }
}

/** The ways whose doors nobody goes through as they stand, and how far off its leaf each holds him, metres: 0 as near as its bulkhead lets him (roomDoors.ts barredBy). */
export type Barred = ReadonlyMap<PenId, number>

/** Whether a body of PLAYER.radius stands clear below ground at `p`: in the room, or in a passage from its mouth to the foot of its stair, and not in the doorway of one that is `barred`. */
export function clearBelow(room: RoomLevel, p: Vec2, barred?: Barred): boolean {
  const r = PLAYER.radius
  // At its plate he stands an arm's length off it.
  if (barred !== undefined) for (const h of room.ways) {
    const off = barred.get(h.id) ?? 0
    if (off === 0) continue
    const { along, side } = byDoor(h, p), [mouth, on] = tunnelLegs(h)[0]!
    if (side < ROOM.tunnelWidthMetres / 2 && Math.abs(along - ROOM_ART.door.plate.hub[1]) < off && along < distance(mouth, on) - 0.02) return false
  }
  const box = { min: sub(room.room.at, room.room.half), max: add(room.room.at, room.room.half) }
  if (within(p, shrink(box, r))) return !within(p, grow(panelBox(room), r)) && !furnitureBoxes(room).some((f) => within(p, grow(f, r))) && !hallBoxes(room).some((f) => within(p, grow(f, r)))
  const half = ROOM.tunnelWidthMetres / 2 - r
  // A tunnel's floor runs on a step into the room: ended at the wall, a body coming out of its mouth close to one side stood in
  // neither, and one who pressed on aslant stuck there (a scripted player, exposed seed 2, for forty minutes; a hand's step-mode walk, home/room-art).
  return room.ways.some((h) => {
    const { along, side } = byDoor(h, p)
    // Its bulkhead stands in from both walls, as it is drawn: by its middle one goes through. And no farther aside than those walls: where the tunnel turns close behind its door this
    // was so down the whole of what lies beyond the corner (belowClear.test.ts).
    // Nor does it reach over the middle line of what lies beyond a corner so close: he who walks down that straight at the door comes to it.
    const [mouth, on] = tunnelLegs(h)[0]!, deep = Math.min(ROOM_ART.door.deep + r, distance(mouth, on) - 0.02)
    if (along > -r && along < deep && side < ROOM.tunnelWidthMetres / 2 && (side > ROOM_ART.door.half - r || barred?.has(h.id) === true)) return false
    // Nor through the rungs at its other end (2027-01-02: so it was from 2026-12-29 on; he stood in the blind end behind them, in the dark, and E was for the other side).
    const back = sub(h.at, p), to = tunnelWay(h)
    if (back.x * to.x + back.z * to.z > ROOM.rungsMetres - r && toSegment(p, h.at, stairAt(h)) < ROOM.tunnelWidthMetres / 2) return false
    return tunnelLegs(h).some(([a, b], k) => toSegment(p, k === 0 ? intoTheRoom(a, b) : a, b) <= half)
  })
}

/** Where `p` is by a tunnel's door: metres into the tunnel from its mouth, and off its middle; `toward`, the step to its middle. */
function byDoor(h: HallWay, p: Vec2): { readonly along: number; readonly side: number; readonly in: Vec2; readonly toward: Vec2 } {
  const [a, b] = tunnelLegs(h)[0]!
  const metres = Math.max(1e-6, distance(a, b))
  const u = { x: (b.x - a.x) / metres, z: (b.z - a.z) / metres }
  const [dx, dz] = [p.x - a.x, p.z - a.z]
  const left = dx * u.z - dz * u.x
  return { along: dx * u.x + dz * u.z, side: Math.abs(left), in: u, toward: left > 0 ? { x: -u.z, z: u.x } : { x: u.z, z: -u.x } }
}

/** Pushed against a door's frame by one who goes for the tunnel or comes out of it, the step along it to its way (two-3 slid from side to side of one for 35 seconds). */
function toTheWay(room: RoomLevel, from: Vec2, delta: Vec2): Vec2 | null {
  const D = ROOM_ART.door
  for (const h of room.ways) {
    const d = byDoor(h, from)
    if (d.side > D.half + 0.75 || d.side <= D.half - PLAYER.radius || d.along < -1.2 || d.along > D.deep + 0.8) continue
    const ahead = (delta.x * d.in.x + delta.z * d.in.z) * (d.along < D.deep / 2 ? 1 : -1)
    if (ahead > 0.5 * length(delta)) return scale(d.toward, length(delta))
  }
  return null
}

/** The point MOUTH_STEP inside the room from a tunnel's mouth `a`, on the line of its first piece to `b`. */
const intoTheRoom = (a: Vec2, b: Vec2): Vec2 => add(a, scale(sub(a, b), MOUTH_STEP / Math.max(1e-6, distance(a, b))))
const MOUTH_STEP = 1

/** A passage's straight pieces, from the hall's wall to the foot of its stair: one, or two about its bend. */
export const tunnelLegs = (h: Pick<HallWay, 'mouth' | 'at' | 'bend'>): readonly (readonly [Vec2, Vec2])[] => (h.bend === undefined ? [[h.mouth, h.at]] : [[h.mouth, h.bend], [h.bend, h.at]])

/** The way from the foot of its stair along a passage toward the hall, one metre of it. */
export function tunnelWay(h: Pick<HallWay, 'mouth' | 'at' | 'bend'>): Vec2 {
  const [from, foot] = tunnelLegs(h).at(-1)!
  const run = sub(from, foot)
  const metres = length(run)
  return metres < 1e-6 ? { x: 0, z: 1 } : scale(run, 1 / metres)
}

/** Where the first step of its stair is: behind you as you face the passage (the art's keeper.shaft). */
export const stairAt = (h: Pick<HallWay, 'mouth' | 'at' | 'bend'>): Vec2 => add(h.at, scale(tunnelWay(h), -ROOM.rungsMetres))

/** Whether he is by a thing below ground that has a name on it: the foot of a stair, or the door of its passage. */
export const byAName = (level: Pick<BreachLevel, 'rooms'>, player: Pick<PlayerState, 'at' | 'underground'>): boolean =>
  zoneBelow(level, player)?.ways.some((h) => distance(stairAt(h), player.at) <= ROOM.namedMetres || distance(h.mouth, player.at) <= ROOM.namedMetres) === true

/** The floor the terminal stands on, with what is beside it: against its wall, ROOM.panel across and out from it. */
export function panelBox(room: RoomLevel): Bounds {
  const toWall = forward(room.lever.facing)
  const middle = add(room.lever.at, scale(toWall, ROOM.leverOffWallMetres - ROOM.panel.deepMetres / 2))
  const half = Math.abs(toWall.x) > 0.5 ? { x: ROOM.panel.deepMetres / 2, z: ROOM.panel.acrossMetres / 2 } : { x: ROOM.panel.acrossMetres / 2, z: ROOM.panel.deepMetres / 2 }
  return { min: sub(middle, half), max: add(middle, half) }
}

const known = new WeakMap<RoomLevel, readonly Bounds[]>()
/** What stands free in a hall of its own, and the thing in it that is done by hand, as the ground each takes. */
export function hallBoxes(room: RoomLevel): readonly Bounds[] {
  let all = known.get(room)
  if (all === undefined) {
    const plan = planOf(room), w = plan?.work
    // The brooding lamp hangs over its tub.
    const solids = plan === undefined ? [] : [...plan.solids, ...(w === undefined || w.what === 'lamp' ? [] : [{ ...w.at, w: 0.7, d: 0.7 }])]
    known.set(room, (all = solids.map(({ x, z, w, d }) => {
      const [a, b] = [hallPoint(room, { x: x - w / 2, z: z - d / 2 }), hallPoint(room, { x: x + w / 2, z: z + d / 2 })]
      return { min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) } }
    })))
  }
  return all
}

/** Whether `p` is in the room itself (not a tunnel). */
export function inTheRoom(room: RoomLevel, p: Vec2): boolean {
  return within(p, { min: sub(room.room.at, room.room.half), max: add(room.room.at, room.room.half) })
}

/**
 * Where he is stood in a room when he begins again there: its middle, where that is open floor; else where he `came` in; else the open floor nearest the middle. In four of the seven areas' own halls
 * something stands in the middle (a net, a tree of saddles, the basin, the trunk), and until 2026-12-25 whoever died in an area whose hall he had been in woke inside it and could never take a step.
 */
export function stoodIn(room: RoomLevel, came: Vec2): Vec2 {
  const middle = room.room.at
  for (const p of [middle, came]) if (clearBelow(room, p)) return p
  for (const from of [came, middle]) for (let r = 0.25; r < length(room.room.half); r += 0.25) for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8, p = add(from, { x: exact.cos(a) * r, z: exact.sin(a) * r })
    if (inTheRoom(room, p) && clearBelow(room, p)) return p
  }
  return middle
}

/** One step below ground: taken where it ends clear, else along x or z alone, else a little to either side of where you push, else not at all. */
export function walkBelow(room: RoomLevel, from: Vec2, delta: Vec2, barred?: Barred): Vec2 {
  if (length(delta) > 0 && clearBelow(room, add(from, delta), barred)) return add(from, delta)
  for (const step of [toTheWay(room, from, delta), { x: delta.x, z: 0 }, { x: 0, z: delta.z }, aslant(delta, 1), aslant(delta, -1)]) {
    if (step !== null && length(step) > 1e-9 && clearBelow(room, add(from, step), barred)) return add(from, step)
  }
  const round = roundIt(room, from, delta, barred)
  if (round !== null) return round
  // Put by something to where nobody can stand, and pressing a key of his feet: to the nearest place where one can, at his own pace. Without this he is there for the rest of the night, for below
  // nothing even ends it.
  if (length(delta) > 1e-9 && !clearBelow(room, from, barred)) {
    const out = nearestClear(room, from, barred), far = out === null ? 0 : distance(from, out)
    if (out !== null) return far <= length(delta) ? out : add(from, scale(sub(out, from), length(delta) / far))
  }
  return from
}

/** So far to the side he is led round something, metres, to where he has so much of his way before him free; and at so much of his pace. */
const ROUND = { aside: 1.1, ahead: 1.6, pace: 0.55, step: 0.05 } as const
/**
 * 601 (playtest far-11, 2026-12-27: "stuck 5 s on the locker's side in the dark"): whoever walks square at the narrow side of something in a hall feels his way along it to its nearer end and goes on past it, as above ground
 * (HEIGHTS.past.roundMetres). Before a wall, a crank or a cupboard's front he stands, for there is no way on beside it.
 */
function roundIt(room: RoomLevel, from: Vec2, delta: Vec2, barred?: Barred): Vec2 | null {
  const long = length(delta)
  if (long < 1e-6 || !inTheRoom(room, from)) return null
  const u = scale(delta, 1 / long), side = { x: -u.z, z: u.x }
  for (let s: number = ROUND.step; s <= ROUND.aside; s += ROUND.step) for (const hand of [1, -1]) {
    const at = (aside: number, on: number): Vec2 => add(from, add(scale(side, hand * aside), scale(u, on)))
    // Free all the way along it to there, and on from there.
    if (![0.25, 0.5, 0.75, 1].every((k) => clearBelow(room, at(s * k, 0), barred)) || ![0.25, 0.5, 0.75, 1].every((k) => clearBelow(room, at(s, ROUND.ahead * k), barred))) continue
    const step = add(from, scale(side, hand * Math.min(s, long * ROUND.pace)))
    return clearBelow(room, step, barred) ? step : null
  }
  return null
}

/** The nearest place to `p` where a body stands clear below; null: none within two metres. */
function nearestClear(room: RoomLevel, p: Vec2, barred?: Barred): Vec2 | null {
  for (let r = 0.05; r <= 2; r += 0.05) for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 12, q = add(p, { x: exact.cos(a) * r, z: exact.sin(a) * r })
    if (clearBelow(room, q, barred)) return q
  }
  return null
}


/** A step turned 34 degrees to one side. */
const aslant = (d: Vec2, side: number): Vec2 => ({ x: 0.83 * d.x - side * 0.56 * d.z, z: 0.83 * d.z + side * 0.56 * d.x })

export const within = (p: Vec2, b: Bounds): boolean => p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z
const shrink = (b: Bounds, by: number): Bounds => ({ min: { x: b.min.x + by, z: b.min.z + by }, max: { x: b.max.x - by, z: b.max.z - by } })
const grow = (b: Bounds, by: number): Bounds => shrink(b, -by)

/** The square of the pen a held pen's pair walks, if `pack` holds one. */
export function holderPen(level: BreachLevel, pack: PackId | null): Bounds | null {
  const h = holderOf(level, pack)
  if (h === undefined) return null
  return penGround(level, h)
}

/** Whether the player stands in the pen `pack` holds (above ground): only there does its pair turn on you. */
export function inHeldPen(level: BreachLevel, pack: PackId | null, player: Pick<PlayerState, 'at' | 'feet' | 'underground'>): boolean {
  const sq = holderPen(level, pack)
  return sq !== null && player.underground === null && within(player.at, sq) && !offTheGround(level, player)
}


/** A pen's square in world metres, from its cells. */
export function penSquare(cells: readonly SiteCell[], m: number): Bounds {
  const xs = cells.map(cellX)
  const ys = cells.map(cellY)
  return { min: { x: Math.min(...xs) * m, z: Math.min(...ys) * m }, max: { x: (Math.max(...xs) + 1) * m, z: (Math.max(...ys) + 1) * m } }
}

// ---------------------------------------------------------------- what is in reach of a hand (usable.ts, rooms.ts)

export interface PenAt { readonly zone: number; readonly n: number; readonly h: PenNight; /** It is the small door in its big gate he is at. */ readonly front?: true }
/** The gate or the door of a pen that he is at. */
export const gateOf = (x: Pick<PenAt, 'h' | 'front'>): PenNight['gate'] => (x.front === true ? x.h.front! : x.h.gate)
/** By which one on foot above ground goes into a pen that stands whole: the gate in its fence, or the small door in its big one. */
export const onFoot = (h: PenNight): PenNight['gate'] => h.front ?? h.gate
export interface WayAt { readonly zone: number; readonly n: number; readonly w: HallWay }

const pensOf = new WeakMap<readonly ZoneRoom[], PenAt[]>()
/** Whether one who stands at `p` stands against the leaf of a keepers' gate. */
export function atLeaf(gate: PenNight['gate'], p: Vec2): boolean {
  const d = sub(p, gate.at), out = forward(gate.facing)
  return Math.abs(dot(d, out)) < KEEPER_GATE.gives.reachMetres && Math.abs(d.x * out.z - d.z * out.x) < KEEPER_GATE.widthMetres / 2
}

/** Every pen of the night's zones. */
export function pensIn(level: Pick<BreachLevel, 'rooms'>): readonly PenAt[] {
  if (level.rooms === undefined) return []
  let all = pensOf.get(level.rooms)
  if (all === undefined) pensOf.set(level.rooms, (all = level.rooms.flatMap((r, zone) => r.pens.map((h, n) => ({ zone, n, h })))))
  return all
}
/** Every way down of them. */
export const waysIn = (level: Pick<BreachLevel, 'rooms'>): readonly WayAt[] => (level.rooms ?? []).flatMap((r, zone) => r.ways.map((w, n) => ({ zone, n, w })))

type You = Pick<PlayerState, 'at' | 'feet' | 'underground'>
/** Whether his feet are about as high as a sill. */
const onSill = (level: BreachLevel, you: You, sill: number): boolean => level.heights === undefined || Math.abs((you.feet ?? groundAt(level, you.at)) - sill) < SILL
const SILL = 1.6

/**
 * Whether something solid stands between him and a door, up to a hand before that. Till 2027-01-01 a hand went out through the concrete of a tunnel to a round door behind it ("my hand reaching at a bare wall"); and later that day still through the back wall of a hut and the steel of its door
 * from behind, for the walls of tunnels alone were asked. All that stops a body is asked now, at the height a hand goes out at; not a post or a stem, which it goes round. `inIt`: the door lies in a body of its own (the nest, the trough, the nets of a zone's own way), and there the walls of
 * tunnels alone are asked as before.
 */
function walledOff(level: BreachLevel, you: You, door: Vec2, inIt = false): boolean {
  const far = distance(you.at, door)
  if (level.heights === undefined || far < 0.35) return false
  const feet = you.feet ?? groundAt(level, you.at), under = below(level, { ...you.at, y: feet }) !== null, y = feet + PLAYER.eyeHeight * 0.7, d = scale(sub(door, you.at), 1 - 0.3 / far), to = add(you.at, d)
  const slim = (c: Collider): boolean => c.shape.kind === 'circle' && c.shape.radius < 0.3
  return collidersIn(worldOf(level).set, { min: { x: Math.min(you.at.x, to.x), z: Math.min(you.at.z, to.z) }, max: { x: Math.max(you.at.x, to.x), z: Math.max(you.at.z, to.z) } }, (c) => c.blocksMove && ((!under && !inIt) || c.id.startsWith('below:')) && !slim(c) && gapTo(c.shape, door.x, door.z) > ITS_FRAME && !c.id.startsWith('edge:') && (c.band === undefined || (c.band.from < y && c.band.to > y)))
    .some((c) => raySpan(c.shape, you.at, d) !== null)
}

/** What comes nearer to a door than this is its own leaf and frame, metres: a small door stands in a great gate half a metre thick. */
const ITS_FRAME = 0.35
/** Whether he stands before a hall's door, and not behind its leaf. */
const beforeLeaf = ({ door: { at, before } }: HallWay, p: Vec2): boolean => dot(sub(p, at), sub(before, at)) > 0

/** The hall's door you stand at, or whose stair you stand at the foot of; null with none. */
export function wayAt(level: BreachLevel, player: You): WayAt | null {
  if (aloft(level, player)) return null
  const below = wayOf(level, player.underground)
  const near = waysIn(level).filter((x) => (below === null ? player.underground === null && distance(player.at, x.w.door.at) <= ROOM.wheelReachMetres && onSill(level, player, beforeDoor(level, x.w) ?? 0) && (x.w.own !== undefined || beforeLeaf(x.w, player.at)) && !walledOff(level, player, x.w.door.at, x.w.own !== undefined) : x.zone === below.zone && distance(player.at, x.w.at) <= ROOM.reachMetres))
  const off = (x: WayAt): number => distance(player.at, below === null ? x.w.door.at : x.w.at)
  return near.sort((a, b) => off(a) - off(b))[0] ?? null
}

/** The sill of a pen's round door, or the ground at its gate. */
export const sillOf = (level: BreachLevel, h: PenNight): number => level.land?.below?.doors.find((d) => d.pen === h.pen)?.y ?? groundAt(level, h.gate.inside)

/** Whether the round door of a pen whose animal is out stands open: as the alarm left it, till he shuts it from below. */
export const standsOpen = (h: Pick<PenNight, 'pen' | 'hold' | 'comesUp'>, rooms: Pick<RoomsNight, 'closed'> | undefined): boolean => h.comesUp === true && h.hold === 'out' && rooms?.closed?.includes(h.pen) !== true

/** The open round door of an empty pen that he stands at in his tunnel, or on its stair: he can shut it. Null: at none, or he is out by it. */
export function openDoorAt(level: BreachLevel, player: You, rooms: Pick<RoomsNight, 'closed'> | undefined): PenAt | null {
  if (player.underground !== null || !inATunnel(level, player)) return null
  return pensIn(level).find(({ h }) => standsOpen(h, rooms) && distance(player.at, h.gate.at) <= KEEPER_GATE.reachMetres && !walledOff(level, player, h.gate.at) && onSill(level, player, sillOf(level, h)) && dot(sub(player.at, h.gate.at), forward(h.gate.facing)) * dot(sub(h.gate.outside, h.gate.at), forward(h.gate.facing)) > 0) ?? null
}

/** The pen's gate or round door you stand at, either side of it; null with none (an empty pen's stand open, the small door too; a broken fence has no gate). */
export function gateAt(level: BreachLevel, player: You, rooms?: Pick<RoomsNight, 'closed'>): PenAt | null {
  if (player.underground !== null || aloft(level, player)) return null
  const under = inATunnel(level, player)
  for (const x of pensIn(level)) {
    const { h } = x, near = (g: PenNight['gate']): boolean => distance(player.at, g.at) <= KEEPER_GATE.reachMetres && !walledOff(level, player, g.at)
    // From over the ground a round door is come to by its front: on the turf behind it his hand went down through that to its wheel (2027-01-01). Where no stair of his lies behind it there is none.
    const before = under || dot(sub(player.at, h.gate.at), sub(h.gate.inside, h.gate.at)) > 0 || level.land?.below?.doors.some((d) => d.pen === h.pen) !== true
    if (h.comesUp === true ? (h.hold !== 'out' || (rooms !== undefined && !standsOpen(h, rooms))) && before && near(h.gate) && onSill(level, player, sillOf(level, h)) : !under && h.fence === 'whole' && h.hold !== 'out' && near(h.gate)) return x
    if (h.front !== undefined && h.hold !== 'out' && near(h.front) && !under) return { ...x, front: true }
  }
  return null
}

/** The arch of a yard whose bars you stand at, either side of them: its place among the land's; null with none. */
export function archAt(level: BreachLevel, player: You): number | null {
  if (player.underground !== null) return null
  const n = level.land?.below?.mouths.findIndex((m) => distance(player.at, m.at) <= ARCH.reachMetres + m.half && Math.abs(dot(sub(player.at, m.at), m.out)) <= ARCH.reachMetres && onSill(level, player, m.y)) ?? -1
  return n < 0 ? null : n
}

/**
 * Whether the bars of a yard's ramp give under his hand from inside: those that lead out past the zone's shut gate are held by the sensors that hold that, and go up when it does. Till 2027-01-01 they were wound up at once (island 10's landing), and who came out there stood behind
 * the locked gate and looked for a winch for it.
 */
export const opensToHim = (level: BreachLevel, b: Pick<BreachState, 'mapNight'>, m: LandTunnelMouth): boolean =>
  b.mapNight?.gateOpens !== undefined || b.mapNight?.gateUnlocked !== undefined || !townSide(level, add(m.at, scale(m.out, m.long + 1)))

/** The front of a hall's terminal, where his hand goes round its casing. */
export const casingAt = (room: Pick<RoomLevel, 'lever'>): Vec2 => add(room.lever.at, scale(forward(room.lever.facing), ROOM.leverOffWallMetres - ROOM.panel.deepMetres))

/** The zone whose terminal you can put your hand behind from where you stand: in its room, before it or to either side, its wires not out yet. */
export function terminalAt(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms'>): number | null {
  if (level.rooms === undefined || b.rooms === undefined) return null
  const z = wayOf(level, b.player.underground)?.zone
  const at = b.player.at
  return z !== undefined && distance(at, nearestOnSegment(at, level.rooms[z]!.lever.at, casingAt(level.rooms[z]!))) <= ROOM.machineReachMetres && b.rooms.zones[z]!.thrownAt === undefined ? z : null
}
