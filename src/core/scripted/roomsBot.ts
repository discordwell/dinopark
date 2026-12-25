/**
 * Unit `scripted`, home/rooms, 2026-12-22 (docs/design/round-11/rooms.md): how a scripted player does a zone of the night of rooms: which
 * pen it goes in by, when, its hands at the gate, the wheel and the all-clear, and which hatch it comes out of. The walk to a
 * zone, the fights and the racks are the breach bot's own (breachBot.ts), which asks this first. It reads the whole state, as every scripted
 * player does: it is for how long a zone takes, what it costs and whether each way in works, not for what a person would see.
 */
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PenHold, ZoneHatch, ZoneRoom } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { ROOM } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { cellOfWorld } from '../ids.ts'
import { crankAt, gateAt, hatchAt, hatchOfPen, inTheRoom, isUp, ladderAt, machineAt, keptPenOf, onRound, penGround, tunnelLegs, within } from '../breach/roomPlace.ts'
import { waitsAt } from '../breach/rooms.ts'
import { roundLater } from '../breach/animals/prowl.ts'
import { costTo, onward } from './feet.ts'
import * as exact from '../geom/exactMath.ts'

/** The way in a player goes for where a zone has it: the pen's own night, or `shot`, a held pen's keepers put down from outside its fence. `any`: whichever costs it least. */
export type WayIn = 'any' | PenHold | 'shot'

/** What it keeps of a zone between ticks (BotMind.rooms). */
export interface RoomsMind {
  readonly zone: number
  /** The hatch it goes in by, then the one it comes out of. */
  readonly hatch: number
  /** Out by `hatch`, not in. */
  readonly leaving?: true
  /** Hatches it looked out of and went back down from, and until when it lets them be. */
  readonly shunned: readonly { readonly hatch: number; readonly until: number }[]
  /** Stopped by something its way would have it walk through, it walks this heading until then, as a person steps back and round. */
  readonly round?: { readonly yaw: number; readonly until: number }
  /** Where something solid stopped it, and since when. */
  readonly pressed?: { readonly at: Vec2; readonly since: number }
}

/** Stopped this far by something solid, in one place for so long, it goes round for `seconds` (compact seed 3: 33 minutes between a table and a lamp post). */
const ROUND = { stoppedMetres: 4, placeMetres: 4, afterSeconds: 30, seconds: 1.5 } as const

/** Below, how far off a room's walls it walks: its furniture stands along them. */
const OFF_WALL_METRES = 3

const FRESH: RoomsMind = { zone: -1, hatch: -1, shunned: [] }
const yawTo = (from: Vec2, to: Vec2): number => exact.atan2(-(to.x - from.x), -(to.z - from.z))
const turn = (from: number, to: number): number => {
  const d = (((to - from) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  return d > Math.PI ? d - 2 * Math.PI : d
}
const toward = (b: BreachState, to: Vec2, more: Partial<FirstPersonInput> = {}): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, yawTo(b.player.at, to)), ...more })
/** Above ground, round what stands in a pen and by the ways out of it. */
const walkIn = (level: BreachLevel, b: BreachState, to: Vec2, more: Partial<FirstPersonInput> = {}): FirstPersonInput => {
  const next = onward(level, b, to, 1)
  return toward(b, next.at, { ...more, ...(next.low ? { crouch: true } : {}) })
}
/** Turned to the thing at `at`, for the free hand goes only to what it looks at (usable.ts). */
const facing = (b: BreachState, at: Vec2): Pick<FirstPersonInput, 'yawDelta'> => ({ yawDelta: distance(b.player.at, at) < 0.3 ? 0 : turn(b.player.yaw, yawTo(b.player.at, at)) })
/** E pressed at the thing at `at`: one tick down, one up. */
const press = (b: BreachState, at: Vec2 | null): FirstPersonInput => ({ ...IDLE_INPUT, use: !b.useHeld, ...(at === null ? {} : facing(b, at)) })

/** The animals of a pen that live. */
const keepersOf = (level: BreachLevel, b: BreachState, h: ZoneHatch): Actor[] => b.actors.filter((a) => a.mode !== 'dead' && keptPenOf(level, a)?.at === h)

/** Whether a pen's walkers keep `metres` off its hatch for the next `seconds` of their round. */
function clearFor(level: BreachLevel, b: BreachState, h: ZoneHatch, metres: number, seconds: number): boolean {
  const keepers = keepersOf(level, b, h).filter((a) => a.mode !== 'stunned' && a.mode !== 'rest')
  if (keepers.length === 0) return true
  if (keepers.some((a) => distance(a.at, h.at) < metres || a.mode === 'search')) return false
  const mind = b.prowl?.find((m) => m.pack === h.keeps?.pack)
  for (let s = 0; s <= seconds; s += 0.5) {
    const at = mind === undefined ? onRound(h, 0, (b.tick as number) + s * TICK_HZ).at : roundLater(level, mind, s)
    // A pair that is not on its round is about something.
    if (at === null || distance(at, h.at) < metres) return false
  }
  return true
}

/** Seconds from a gate's outside to under the lid, and a little over: the gate, the walk in, the wheel, the lid. */
const IN_SECONDS = 9
const WALKER_METRES = 21
/** How long it lets a stall be whose pair it found up. */
const STALL_UP_SECONDS = 240

/** The hatch of a zone a player that goes in by `way` chooses from where it stands: one that way is, else the one that costs it least. */
function choose(level: BreachLevel, b: BreachState, zone: number, way: WayIn, shunned: RoomsMind['shunned']): number {
  const room = level.rooms![zone]!
  const costs: Readonly<Record<PenHold, number>> = { out: 0, kept: 6, asleep: 18, feeding: 24, held: 30 }
  const tick = b.tick as number
  const of = room.hatches.map((h, i) => {
    const goal = h.fence === 'broken' ? h.at : h.gate.outside
    const walk = costTo(level, b, b.player.at, goal, 1)
    const wanted = way === 'any' ? 0 : way === 'shot' ? (h.hold === 'held' ? 0 : 1000) : h.hold === way ? 0 : 1000
    return { i, cost: (Number.isFinite(walk) ? walk : 1e6) + costs[h.hold] + wanted + (shunned.some((s) => s.hatch === i && s.until > tick) ? 500 : 0) }
  })
  return of.reduce((a, c) => (c.cost < a.cost ? c : a)).i
}

/** The hatch it leaves a room by: not one something waits at or that it has just looked out of; an open pen's first, then the nearest. */
function exit(level: BreachLevel, b: BreachState, zone: number, mind: RoomsMind): number {
  const room = level.rooms![zone]!
  const tick = b.tick as number
  const of = room.hatches.map((h, i) => {
    const waits = b.actors.some((a) => a.mode !== 'dead' && waitsAt(b, a, { zone, hatch: i }))
    const long = tunnelLegs(h).reduce((s, [p, q]) => s + distance(p, q), 0)
    return { i, cost: long + (waits ? 400 : 0) + (h.hold === 'out' || h.hold === 'kept' ? 0 : 60) + (mind.shunned.some((s) => s.hatch === i && s.until > tick) ? 800 : 0) + (b.rooms!.zones[zone]!.bolted === h.pen ? 1e6 : 0) }
  })
  return of.reduce((a, c) => (c.cost < a.cost ? c : a)).i
}

/** The next point below ground on the way from `at` to `goal`: a hatch's ladder, or the room (null). */
function belowTo(level: BreachLevel, zone: number, at: Vec2, goal: number | null): Vec2 {
  const room = level.rooms![zone]!
  const inRoom = inTheRoom(room, at)
  if (goal === null) {
    if (inRoom) return offTheWalls(room, at) ?? room.lever.at
    // In the tunnel it is in: back along it toward its mouth, and into the room.
    const legs = room.hatches.flatMap((h, i) => tunnelLegs(h).map((l, k) => ({ i, k, l, d: offLeg(at, l) }))).sort((a, b) => a.d - b.d)[0]!
    const end = legs.l[0]
    if (distance(at, end) > 0.5) return end
    return legs.k === 0 ? room.room.at : tunnelLegs(room.hatches[legs.i]!)[0]![0]
  }
  const path = tunnelLegs(room.hatches[goal]!)
  const on = path.map((l, k) => ({ k, d: offLeg(at, l) })).filter((x) => x.d < 0.9).sort((a, b) => b.k - a.k)[0]
  if (on !== undefined && !(inRoom && distance(at, path[0]![0]) > 0.6)) return path[on.k]![1]
  if (inRoom) {
    // Its furniture stands along the walls: away from them, along the middle to before the tunnel, and straight in.
    const [mouth, next] = path[0]!
    const d = distance(mouth, next)
    const before = { x: mouth.x + ((mouth.x - next.x) / d) * OFF_WALL_METRES, z: mouth.z + ((mouth.z - next.z) / d) * OFF_WALL_METRES }
    return offLeg(at, [mouth, before]) < 0.6 ? mouth : (offTheWalls(room, at) ?? before)
  }
  // In another hatch's tunnel: back to the room first.
  return belowTo(level, zone, at, null)
}
/** The nearest point of the room's open middle, or null in it. */
function offTheWalls(room: ZoneRoom, at: Vec2): Vec2 | null {
  const { at: c, half } = room.room
  const near = (v: number, mid: number, h: number): number => Math.max(mid - h + OFF_WALL_METRES, Math.min(mid + h - OFF_WALL_METRES, v))
  const to = { x: near(at.x, c.x, half.x), z: near(at.z, c.z, half.z) }
  return distance(at, to) > 0.3 ? to : null
}
/** How far `p` is off a straight piece of tunnel. */
function offLeg(p: Vec2, [a, b]: readonly [Vec2, Vec2]): number {
  const l2 = (b.x - a.x) * (b.x - a.x) + (b.z - a.z) * (b.z - a.z)
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / l2))
  return distance(p, { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })
}

export interface RoomsStep {
  readonly mind: RoomsMind
  /** What it does now, or null: the breach bot walks, fights and reads the map. */
  readonly input: FirstPersonInput | null
  /** Where it walks to, in place of the map's ring. */
  readonly goal?: { readonly at: Vec2; readonly cell: SiteCell }
  /** It wants this animal shot before it goes in. */
  readonly shoots?: Actor
}

/**
 * One tick of a player in the night of rooms. `aim`: the job (zone) it makes for, or null when none is left; `threatened`: something
 * comes for it, which the breach bot answers unless it is a step from safety.
 */
export function roomsStep(level: BreachLevel, b: BreachState, given: RoomsMind | undefined, aim: number | null, way: WayIn, threatened: boolean): RoomsStep {
  let mind = given ?? FRESH
  const rooms = b.rooms!
  const tick = b.tick as number
  if (rooms.move !== undefined) return { mind, input: IDLE_INPUT }
  const below = hatchOfPen(level, b.player.underground)
  // ---- below ground
  if (below !== null) {
    const zone = below.zone
    const signalled = rooms.zones[zone]!.thrownAt !== undefined
    if (!signalled) {
      if (rooms.peek !== undefined) return { mind, input: { ...IDLE_INPUT, crouch: true } }
      if (machineAt(level, b) !== null) return { mind, input: { ...IDLE_INPUT, use: true, yawDelta: turn(b.player.yaw, yawTo(b.player.at, crankAt(level.rooms![zone]!))) } }
      return { mind, input: toward(b, belowTo(level, zone, b.player.at, null)) }
    }
    if (mind.leaving !== true || mind.zone !== zone) mind = { ...mind, zone, hatch: exit(level, b, zone, mind), leaving: true }
    const h = level.rooms![zone]!.hatches[mind.hatch]!
    if (rooms.peek !== undefined) {
      const by = b.actors.filter((a) => a.mode !== 'dead' && a.mode !== 'stunned' && (a.pack !== null || keptPenOf(level, a) !== null) && distance(a.at, h.at) < 26 && (h.fence === 'broken' || within(a.at, squareOf(level, h)) || waitsAt(b, a, { zone, hatch: mind.hatch }) || b.attention[a.id]?.state === 'hostile'))
      const waiting = by.some((a) => waitsAt(b, a, { zone, hatch: mind.hatch }))
      const free = by.length === 0 && (h.hold === 'out' || h.hold === 'kept' || clearFor(level, b, h, WALKER_METRES, 5))
      const long = tick - (rooms.peek.since as number)
      if (free && long > TICK_HZ) return { mind, input: press(b, null) }
      // Something lies there, or nothing has cleared in a minute: down again, and another.
      if ((waiting && long > 3 * TICK_HZ) || long > 60 * TICK_HZ) {
        mind = { zone, hatch: mind.hatch, shunned: [...mind.shunned.filter((s) => s.until > tick), { hatch: mind.hatch, until: tick + 45 * TICK_HZ }], leaving: true }
        return { mind: { ...mind, hatch: exit(level, b, zone, mind) }, input: { ...IDLE_INPUT, crouch: true } }
      }
      return { mind, input: IDLE_INPUT }
    }
    if (distance(b.player.at, h.at) < 0.8) return { mind, input: press(b, ladderAt(h)) }
    return { mind, input: toward(b, belowTo(level, zone, b.player.at, mind.hatch)) }
  }

  // ---- stopped by something solid for long, outside a pen or in one (the landing, seeds 7 and 14: the end of a drain's wall, a sleeper across its line)
  if ((b.player.stoppedMetres ?? 0) >= ROUND.stoppedMetres && mind.round === undefined) {
    // Reading the map again (mapReader.ts) puts most of it right. Stopped at one place still: back and to a side, another side each time.
    if (mind.pressed === undefined || distance(mind.pressed.at, b.player.at) > ROUND.placeMetres) mind = { ...mind, pressed: { at: b.player.at, since: tick } }
    else if (tick - mind.pressed.since > ROUND.afterSeconds * TICK_HZ) {
      const { pressed: _there, ...rest } = mind
      mind = { ...rest, round: { yaw: b.player.yaw + Math.PI + [0.6, -0.6, 1.3, -1.3][Math.floor(tick / 7) % 4]!, until: tick + ROUND.seconds * TICK_HZ } }
    }
  }
  if (mind.round !== undefined) {
    if (tick < mind.round.until) return { mind, input: { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, mind.round.yaw) } }
    const { round: _done, ...rest } = mind
    mind = rest
  }

  // ---- in a pen: out of it if it is done here, down its hatch if it came for it
  const pen = level.rooms!.flatMap((r, z) => r.hatches.map((h, i) => ({ h, z, i }))).find(({ h }) => within(b.player.at, squareOf(level, h)))
  const forIt = pen !== undefined && aim === pen.z && rooms.zones[pen.z]!.thrownAt === undefined
  if (pen !== undefined && forIt) {
    const { h } = pen
    const quiet = h.hold === 'asleep' || h.hold === 'feeding'
    const near = distance(b.player.at, h.at) <= ROOM.reachMetres - 0.4
    const x = hatchAt(level, b.player)
    // The hatch in reach: down, whatever comes, if it is nearly open; else it fights.
    if (near && x !== null) {
      const left = ROOM.wheelSeconds - rooms.zones[pen.z]!.wheels[pen.i]!
      if (!threatened || left < 1.2) return { mind, input: { ...IDLE_INPUT, ...facing(b, h.at), use: true, crouch: quiet && !threatened && !isUp(rooms, { zone: pen.z, hatch: pen.i }) } }
      return { mind, input: null }
    }
    if (threatened && distance(b.player.at, h.at) > 9) return { mind, input: null }
    return { mind, input: walkIn(level, b, h.at, { crouch: quiet && !threatened }) }
  }
  // Out of a pen whose gate hangs open it goes on as it goes anywhere, by the gate or by whatever else leads out.
  if (pen !== undefined && pen.h.fence === 'whole' && pen.h.hold !== 'out') {
    const g = pen.h.gate
    if (threatened && distance(b.player.at, g.inside) > 6) return { mind, input: null }
    if (gateAt(level, b.player) !== null && distance(b.player.at, g.inside) < 1.6) return { mind, input: press(b, g.at) }
    return { mind, input: walkIn(level, b, g.inside, { sprint: b.player.sprintLeft > PLAYER.sprintSeconds / 2 }) }
  }

  // ---- outside: choose the pen, walk to it, wait at its gate, go in
  if (aim === null) return { mind, input: null }
  if (mind.zone !== aim || mind.leaving === true || mind.hatch < 0) mind = { zone: aim, hatch: choose(level, b, aim, way, mind.zone === aim ? mind.shunned : []), shunned: mind.zone === aim ? mind.shunned : [] }
  const h = level.rooms![aim]!.hatches[mind.hatch]!
  if (h.fence === 'broken') return { mind, input: null, goal: { at: h.at, cell: cellOfWorld(h.at, level.cellWorldMetres)! } }
  const g = h.gate
  const goal = { at: g.outside, cell: cellOfWorld(g.outside, level.cellWorldMetres)! }
  if (distance(b.player.at, g.outside) > 2.2 || threatened) return { mind, input: null, goal }
  if (h.hold === 'out') return { mind, input: walkIn(level, b, h.at) }
  if (h.hold === 'held' && way === 'shot') {
    const standing = keepersOf(level, b, h).filter((a) => a.mode !== 'stunned' && a.mode !== 'rest').sort((p, q) => distance(p.at, b.player.at) - distance(q.at, b.player.at))[0]
    if (standing !== undefined && b.rounds > 0) return distance(standing.at, b.player.at) < (standing.pack === null ? 32 : 24) ? { mind, input: null, goal, shoots: standing } : { mind, input: { ...IDLE_INPUT, yawDelta: turn(b.player.yaw, yawTo(b.player.at, standing.at)) } }
  }
  const about = (h.hold === 'held' || isUp(rooms, { zone: aim, hatch: mind.hatch })) && !clearFor(level, b, h, WALKER_METRES, IN_SECONDS)
  if (about && h.stall !== undefined && level.rooms![aim]!.hatches.length > 1) {
    // No place in a stall is that far from its hatch, so its pair up and about never leaves it clear: another of the zone's ways in
    // (the cliffs, seed 6: half an hour crouched at a stall's gate).
    const shunned = [...mind.shunned.filter((s) => s.until > (b.tick as number)), { hatch: mind.hatch, until: (b.tick as number) + STALL_UP_SECONDS * TICK_HZ }]
    const hatch = choose(level, b, aim, way, shunned)
    const next = level.rooms![aim]!.hatches[hatch]!
    const at = next.fence === 'broken' ? next.at : next.gate.outside
    return { mind: { zone: aim, hatch, shunned }, input: null, goal: { at, cell: cellOfWorld(at, level.cellWorldMetres)! } }
  }
  if (about) return { mind, input: { ...IDLE_INPUT, crouch: true, yawDelta: turn(b.player.yaw, yawTo(b.player.at, h.at)) } }
  if (gateAt(level, b.player) !== null) return { mind, input: press(b, g.at) }
  return { mind, input: toward(b, g.at) }
}

const squareMemo = new WeakMap<ZoneHatch, ReturnType<typeof penGround>>()
function squareOf(level: BreachLevel, h: ZoneHatch): ReturnType<typeof penGround> {
  let sq = squareMemo.get(h)
  if (sq === undefined) squareMemo.set(h, (sq = penGround(level, h)))
  return sq
}
