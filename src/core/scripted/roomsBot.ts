/**
 * Unit `scripted`, home/rooms, 2026-12-22 (docs/design/round-11/rooms.md): how a scripted player does a zone of the night of rooms: which
 * pen it goes in by, when, its hands at the gate, the wheel and the terminal, and which hatch it comes out of. The walk to a
 * zone, the fights and the racks are the breach bot's own (breachBot.ts), which asks this first. It reads the whole state, as every scripted
 * player does: it is for how long a zone takes, what it costs and whether each way in works, not for what a person would see.
 */
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PenHold, ZoneHatch } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { ROOM } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellOfWorld } from '../ids.ts'
import { liftStep } from './liftBot.ts'
import { hallWorkAt, hallWorkOf, workPlace } from '../breach/hallAt.ts'
import { bodyOf } from '../breach/player.ts'
import { casingAt, gateAt, hatchAt, hatchOfPen, isUp, ladderAt, terminalAt, keptPenOf, nearestOnSegment, onRound, penGround, tunnelLegs, within } from '../breach/roomPlace.ts'
import { waitsAt } from '../breach/rooms.ts'
import { roundLater } from '../breach/animals/prowl.ts'
import { costTo, onward } from './feet.ts'
import { onwardBelow } from './roomFeet.ts'
import * as exact from '../geom/exactMath.ts'

/** The way in a player goes for where a zone has it: the pen's own night, or `shot`, a held pen's keepers put down from outside its fence. `any`: whichever costs it least. */
/** `own`: by the area's own way down where it has one (R402); `pens`: never by that. */
export type WayIn = 'any' | PenHold | 'shot' | 'own' | 'pens'

/** What it keeps of a zone between ticks (BotMind.rooms). */
export interface RoomsMind {
  readonly zone: number
  /** The hatch it goes in by, then the one it comes out of. */
  readonly hatch: number
  /** Out by `hatch`, not in. */
  readonly leaving?: true
  /** Hatches it looked out of and went back down from, and until when it lets them be. */
  readonly shunned: readonly { readonly hatch: number; readonly until: number }[]
  /** How many lids it has looked out of and gone down from again, on its way out. */
  readonly looks?: number
  /** Stopped by something its way would have it walk through, it walks this heading until then, as a person steps back and round. */
  readonly round?: { readonly yaw: number; readonly until: number }
  /** Where something solid stopped it, and since when. */
  readonly pressed?: { readonly at: Vec2; readonly since: number }
}

/** Stopped this far by something solid, in one place for so long, it goes round for `seconds` (compact seed 3: 33 minutes between a table and a lamp post). */
const ROUND = { stoppedMetres: 4, placeMetres: 4, afterSeconds: 30, seconds: 1.5 } as const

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

/**
 * Where to walk to on the way to `to` in a pen whose large one lies across the line there: by its head or its tail, whichever turns him less and has room. The walking net knows no bodies: he pushed at the
 * flank of the stables' sleeper for two minutes, whose way to the chute lies right behind it.
 */
function pastItsBody(level: BreachLevel, b: BreachState, h: ZoneHatch, to: Vec2): Vec2 {
  const at = b.player.at, straight = yawTo(at, to)
  for (const a of keepersOf(level, b, h)) {
    const body = a.pack === null ? bodyOf(a.kind) : null
    if (body === null) continue
    const wide = body.wide + PLAYER.radius, spine = [-1, 0, 1].map((k) => add(a.at, scale(forward(a.facing), k * body.half)))
    if (spine.every((p) => distance(p, nearestOnSegment(p, at, to)) > wide)) continue
    // Along the line that just touches a circle round each point of its back, the outermost of them to either hand.
    const clear = wide + 0.3
    const by = [1, -1].map((hand) => spine.map((p) => {
      const far = Math.sqrt(Math.max(0, exact.square(distance(at, p)) - exact.square(clear))), off = turn(straight, yawTo(at, p)) + hand * exact.atan2(clear, far)
      return { off, past: add(at, scale(forward(straight + off), Math.max(1.5, far))) }
    }).reduce((x, y) => (hand * y.off > hand * x.off ? y : x))).filter(({ past }) => within(past, squareOf(level, h)))
    if (by.length > 0) return by.reduce((x, y) => (Math.abs(y.off) < Math.abs(x.off) ? y : x)).past
  }
  return to
}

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
    const asked = way === 'any' || (way === 'own' ? h.own !== undefined || !room.hatches.some((x) => x.own !== undefined) : way === 'pens' ? h.own === undefined : h.hold === (way === 'shot' ? 'held' : way))
    // One it was turned from is not the one it asked for any more: at the stables' own way, whose sleeper had woken, it chose the same stall again each tick and stood there till the night was given up (islands 1002 and 1015, 2026-12-27).
    const shuns = shunned.some((s) => s.hatch === i && s.until > tick)
    return { i, cost: (Number.isFinite(walk) ? walk : 1e6) + costs[h.hold] + (way !== 'any' && (!asked || shuns) ? 1000 : 0) + (shuns ? 500 : 0) + (way === 'pens' && !asked ? 1e5 : 0) }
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

/** The next point below ground on the way from `at` to `goal`: a hatch's ladder, or the room's terminal (null). */
const belowTo = (level: BreachLevel, zone: number, at: Vec2, goal: number | null): Vec2 => {
  const room = level.rooms![zone]!
  return onwardBelow(room, at, goal === null ? room.lever.at : room.hatches[goal]!.at)
}

/** The thing of this hall that has to be done before his hand can go behind its terminal (R354: the damper in the high land's), where he works it; null: nothing. */
function firstBelow(level: BreachLevel, b: BreachState, zone: number): FirstPersonInput | null {
  const work = hallWorkOf(level, zone)
  if (work?.what !== 'damper' || b.rooms!.zones[zone]!.own?.done !== undefined) return null
  const room = level.rooms![zone]!, reach = hallWorkAt(level, b)
  if (reach !== null && distance(b.player.at, reach.hand) < 1.2) return { ...IDLE_INPUT, use: true, ...facing(b, reach.hand) }
  const { at, facing: front } = workPlace(room, work)
  return toward(b, onwardBelow(room, b.player.at, { x: at.x + exact.sin(front) * 1.1, z: at.z + exact.cos(front) * 1.1 }))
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
  // ---- to the high land's hall by its cable, and in it, whatever pen it hangs over (R402)
  if (b.player.up?.on === 'cabin' || (way === 'own' && aim !== null && rooms.zones[aim]!.thrownAt === undefined)) {
    const by = liftStep(level, b, threatened)
    if (by !== null) return { mind, ...by }
  }
  const below = hatchOfPen(level, b.player.underground)
  // ---- below ground
  if (below !== null) {
    const zone = below.zone
    const signalled = rooms.zones[zone]!.thrownAt !== undefined
    if (!signalled) {
      if (rooms.peek !== undefined) return { mind, input: { ...IDLE_INPUT, crouch: true } }
      const first = firstBelow(level, b, zone)
      if (first !== null) return { mind, input: first }
      // One press, and it goes on by itself.
      if (rooms.arm !== undefined) return { mind, input: IDLE_INPUT }
      if (terminalAt(level, b) !== null) return { mind, input: { ...IDLE_INPUT, use: !b.useHeld, yawDelta: turn(b.player.yaw, yawTo(b.player.at, casingAt(level.rooms![zone]!))) } }
      return { mind, input: toward(b, belowTo(level, zone, b.player.at, null)) }
    }
    if (mind.leaving !== true || mind.zone !== zone) { const { looks: _l, ...rest } = mind; mind = { ...rest, zone, hatch: exit(level, b, zone, mind), leaving: true } }
    const h = level.rooms![zone]!.hatches[mind.hatch]!
    if (rooms.peek !== undefined) {
      const by = b.actors.filter((a) => a.mode !== 'dead' && a.mode !== 'stunned' && (a.pack !== null || keptPenOf(level, a) !== null) && distance(a.at, h.at) < 26 && (h.fence === 'broken' || within(a.at, squareOf(level, h)) || waitsAt(b, a, { zone, hatch: mind.hatch }) || b.attention[a.id]?.state === 'hostile'))
      const waiting = by.some((a) => waitsAt(b, a, { zone, hatch: mind.hatch }))
      const free = by.length === 0 && (h.hold === 'out' || h.hold === 'kept' || clearFor(level, b, h, WALKER_METRES, 5))
      const long = tick - (rooms.peek.since as number)
      if (free && long > TICK_HZ) return { mind, input: press(b, null) }
      // Something lies there, or nothing has cleared in a minute: down again, and another. After four of them a person goes, once none of them is at the lid (safari, seed 18: from one lid to the other and back for half an hour).
      const looks = mind.looks ?? 0
      if (looks >= 4 && long > 6 * TICK_HZ && by.every((a) => distance(a.at, h.at) > 6)) return { mind, input: press(b, null) }
      if ((waiting && long > 3 * TICK_HZ) || long > 60 * TICK_HZ) {
        mind = { zone, hatch: mind.hatch, shunned: [...mind.shunned.filter((s) => s.until > tick), { hatch: mind.hatch, until: tick + 45 * TICK_HZ }], leaving: true, looks: looks + 1 }
        return { mind: { ...mind, hatch: exit(level, b, zone, mind) }, input: { ...IDLE_INPUT, crouch: true } }
      }
      return { mind, input: IDLE_INPUT }
    }
    if (distance(b.player.at, h.at) < 1.1) return { mind, input: press(b, ladderAt(h)) }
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
    // Behind its block is nothing but concrete (usable.ts): round to the front of it.
    const front = forward(h.facing), over = sub(b.player.at, h.at), near = distance(b.player.at, h.at) <= ROOM.reachMetres - 0.4
    if (near && over.x * front.x + over.z * front.z <= ROOM.hatchBlock.deepMetres / 2 - ROOM.hatchBlock.behindMetres) return { mind, input: walkIn(level, b, add(h.at, scale(front, 1.5)), { crouch: quiet && !threatened }) }
    const x = hatchAt(level, b.player)
    // The hatch in reach: down, whatever comes, if it is nearly open; else it fights.
    if (near && x !== null) {
      const left = ROOM.wheelSeconds - rooms.zones[pen.z]!.wheels[pen.i]!
      if (!threatened || left < 1.2) return { mind, input: { ...IDLE_INPUT, ...facing(b, h.at), use: true, crouch: quiet && !threatened && !isUp(rooms, { zone: pen.z, hatch: pen.i }) } }
      return { mind, input: null }
    }
    if (threatened && distance(b.player.at, h.at) > 9) return { mind, input: null }
    return { mind, input: walkIn(level, b, pastItsBody(level, b, h, h.at), { crouch: quiet && !threatened }) }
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
