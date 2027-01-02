/**
 * Unit `breach-core`, home/rooms, 2026-12-22 (R234 to R236, R465; notes/design/round-11/rooms.md): what the hands do in the night of rooms, one tick at a time: through a pen's gate or its round door, under the bars of a yard's arch, in at the
 * door of a hall and down its stair; what of it is heard; what waits at a pen's door because it saw you go in by it; and where a lost night begins again. The zones are laid in zones.ts; what the pens' animals do about it is
 * animals/holders.ts; the hall's terminal is terminal.ts.
 */
import { aloft } from './aloft.ts'
import { againFrom } from './begunAgain.ts'
import type { Actor, ActorAttention, BreachState, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { PenId, Tick } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PenNight, RoomMove, RoomsNight, ZoneNight, ZoneRoom } from '../../contract/room.ts'
import { HUNTER_SIGHT } from '../data/animals.ts'
import { PLAYER } from '../data/breach.ts'
import { LAND } from '../data/land.ts'
import { ARCH, DOOR_WATCH, ROOM, ROOM_MOVES, WELL } from '../data/room.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { TERMINAL } from '../data/terminal.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, forward, lerp, right, scale, type Vec2, sub } from '../geom/vec2.ts'
import { tickOf } from '../ids.ts'
import { binds } from './aid.ts'
import { mend } from './hits.ts'
import { wrapAngle } from './player.ts'
import { startRoom } from './room.ts'
import { doneIn } from './hallAt.ts'
import { swungIn } from './silences.ts'
import { barredBy, doorsLeft, doorsMoved } from './roomDoors.ts'
import { beforeDoor, clearBelow, gateOf, holderOf, inTheRoom, keptPenOf, sillOf, stoodIn, tunnelWay, wayOf, zoneBelow, type PenAt } from './roomPlace.ts'
import { triedAs } from './locked.ts'
import { usableOf, type Usable, type UsableFrom } from './usable.ts'
import { IGNORING } from './animals/step.ts'
import { sprung, standGuard } from './animals/prowl.ts'
import { feetOf, floorAt, groundAt, worldOf } from '../ground/world.ts'
import { netOf, PERSON, walksStraight } from '../ground/ways.ts'
import { indexInPack } from './animals/spawn.ts'

type Zoned = BreachLevel & { readonly rooms: readonly ZoneRoom[] }
/** Whether the night has its zones' rooms: the one question every rule asks of it. */
export const roomsOn = (level: BreachLevel): level is Zoned => level.rooms !== undefined

const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)

/** Every door shut, every sensor at its wires; a held pen's animals up, the rest lying or eating. */
export function startRooms(rooms: readonly ZoneRoom[], tick: Tick): RoomsNight {
  return { zones: rooms.map((r): ZoneNight => ({ ...startRoom(r), stirred: r.pens.map(() => 0), risen: r.pens.map((h) => (h.hold === 'held' ? tick : null)) })) }
}

/** The ways whose doors hold him below as they stand (roomDoors.ts barredBy). */
export function barredUnder(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms'>): ReadonlyMap<PenId, number> | undefined {
  const z = b.player.underground === null ? undefined : wayOf(level, b.player.underground)?.zone, room = z === undefined ? undefined : level.rooms?.[z], night = z === undefined ? undefined : b.rooms?.zones[z]
  return room === undefined || night === undefined ? undefined : barredBy(room, b.rooms, night.left)
}

export const withZone = (n: RoomsNight, z: number, to: Partial<ZoneNight>): RoomsNight => ({ ...n, zones: n.zones.map((x, i) => (i === z ? { ...x, ...to } : x)) })
const at = <T>(list: readonly T[], i: number, to: T): readonly T[] => list.map((x, k) => (k === i ? to : x))

/** Whether use held this tick works something of a room, or a move is on: the hands are busy and the gun does not fire. */
export function roomsHold(level: BreachLevel, b: UsableFrom, use: boolean): boolean {
  if (b.rooms === undefined) return false
  if (b.rooms.move !== undefined || (b.rooms.arm !== undefined && b.rooms.zones[b.rooms.arm.zone]!.thrownAt === undefined)) return true
  const works = use ? usableOf(level, b)?.kind : undefined
  return b.rooms.ride !== undefined || b.rooms.dinner?.held !== undefined || works === 'dinner' || works === 'gate' || works === 'openDoor' || works === 'arch' || works === 'hole' || works === 'way' || works === 'terminal' || works === 'own' || works === 'trolley' || works === 'unasked' || works === 'palm'
}

/** On a stair or in a gate your feet are not your own: the look is. */
export const roomsInput = (b: Pick<BreachState, 'rooms'>, input: FirstPersonInput): FirstPersonInput =>
  b.rooms?.move === undefined ? input : { ...input, moveX: 0, moveZ: 0, sprint: false }

/** E held with nothing in reach of his hands: the last step to what would be. */
export function stepsUp(level: BreachLevel, b: UsableFrom, input: FirstPersonInput): FirstPersonInput {
  if (!input.use || b.rooms === undefined || input.moveX !== 0 || input.moveZ !== 0) return input
  const works = usableOf(level, b)
  // Up to a ramp's bars, which he has in reach of his look from farther off than of his arm.
  if (works?.kind === 'arch' && !windsAt(level, b.player, works.n)) {
    const to = sub(level.land!.below!.mouths[works.n]!.at, b.player.at), long = exact.hypot2(to.x, to.z), [ahead, side] = [forward(b.player.yaw), right(b.player.yaw)]
    return { ...input, sprint: false, moveX: (to.x * side.x + to.z * side.z) / long, moveZ: (to.x * ahead.x + to.z * ahead.z) / long }
  }
  return works === null || onlyShut(works) ? lastStep(level, b, input) : input
}

/** Whether he stands near enough to a ramp's bars to wind them. */
const windsAt = (level: BreachLevel, you: Pick<PlayerState, 'at'>, n: number): boolean => { const m = level.land!.below!.mouths[n]!; return Math.abs((you.at.x - m.at.x) * m.out.x + (you.at.z - m.at.z) * m.out.z) <= ARCH.windsMetres }

/** Nothing his hands can work: what is only shut (shutThings.ts) neither draws him a step nor keeps him from one to what is not. */
const onlyShut = (u: Usable): boolean => u.kind === 'locked' && triedAs(u.thing) !== u.thing.id

/** Nothing in reach of his hands and E held: the last step to what would be, ahead of him or a little to one side: a hatch, a jeep's door, a box (ROOM.stepToUse). */
function lastStep(level: BreachLevel, b: UsableFrom, input: FirstPersonInput): FirstPersonInput {
  const { at, yaw, underground, up } = b.player
  if (up !== undefined || (underground === null && aloft(level, b.player))) return input
  const [ahead, side] = [forward(yaw), right(yaw)], S = ROOM.stepToUse, below = underground === null ? undefined : zoneBelow(level, b.player)
  const from = { ...at, y: feetOf(level, b.player) }
  for (const metres of S.metres) for (const off of S.aside) {
    const by = add(at, add(scale(ahead, metres), scale(side, off))), y = below === undefined ? groundAt(level, by) : from.y
    // By open ground: not at what lies behind a fence.
    if (below === undefined ? !walksStraight(netOf(level), PERSON, from, { ...by, y }) : !clearBelow(below, by)) continue
    const there = usableOf(level, { ...b, player: { ...b.player, at: by, ...(below === undefined ? { feet: y } : {}) } })
    if (there === null || onlyShut(there)) continue
    const long = exact.hypot2(metres, off)
    return { ...input, sprint: false, moveX: off / long, moveZ: metres / long }
  }
  return input
}

/** How long a move takes, seconds (ROOM_MOVES). */
export const moveSeconds = (move: Pick<RoomMove, 'kind' | 'first'>): number => (move.kind === 'down' && move.first === true ? ROOM_MOVES.firstDown : ROOM_MOVES[move.kind])

/** Whether it is down a well, straight, or up it: a zone's own way (a chute, a net) goes as it lies. */
const byWell = (level: BreachLevel, move: RoomMove): boolean => (move.kind === 'down' || move.kind === 'up') && level.rooms![move.zone]!.ways[move.n]!.own === undefined
/** How far he has come over the ground, and how far down the well he is, of a move that has gone `share`: over it first, and then down. */
export function wellShares(level: BreachLevel, move: RoomMove, share: number): { readonly over: number; readonly fallen: number } {
  if (!byWell(level, move)) return { over: share, fallen: move.kind === 'up' ? 1 - share : share }
  const s = WELL.steps, up = move.kind === 'up'
  return { over: up ? Math.max(0, (share - 1 + s) / s) : Math.min(1, share / s), fallen: up ? Math.max(0, 1 - share / (1 - s)) : Math.max(0, (share - s) / (1 - s)) }
}

/** How far a move has gone, 0 to 1. */
export const moveShare = (move: RoomMove, tick: number): number => {
  const of = ticks(moveSeconds(move))
  return of <= 0 ? 1 : Math.min(1, (tick - move.since) / of)
}

// ---------------------------------------------------------------- one tick

/** How high one stands at a place just by a pen's gate or its round door, whose sill it is near: on the ground there, or on the stair behind the door. */
const standsAt = (level: BreachLevel, p: Vec2, near: number): number => floorAt(worldOf(level), p, near)

/**
 * One tick after you moved (acts/breach.ts). `asked` is the input as you gave it (a move takes your feet out of the walk's).
 *
 * - A pen's gate, or its round door: E, either side, takes you through it (ROOM_MOVES.gate), pressed at it or held as you come to it; once for each time it goes down. What was awake to you as you went in by a round door waits there.
 * - The bars in a yard's arch, which the alarm let down: from inside alone E held winds them up (ARCH.seconds), and they stay up for the night: whoever comes there, from either side, walks through under them.
 * - The door of a hall: E takes you in by it and down its stair; from the foot of the stair, up and out.
 * - Coming into a room mends a hurt, and is where a lost night begins again (acts/breach.ts keeps the night as it was).
 */
export function stepRooms(level: BreachLevel, before: Pick<BreachState, 'player' | 'useHeld'>, b: BreachState, asked: Pick<FirstPersonInput, 'use' | 'crouch' | 'moveX' | 'moveZ' | 'sprint'>, events: GameEvent[]): BreachState {
  if (!roomsOn(level) || b.rooms === undefined) return b
  const tick = b.tick
  const pressed = asked.use && !before.useHeld
  const { acts: _heard, spent, ...rest } = b.rooms
  let n: RoomsNight = asked.use && spent === true ? { ...rest, spent } : rest
  let s: BreachState = b
  const acts: NonNullable<RoomsNight['acts']>[number][] = []
  // Put somewhere by the hands' own move, you stand on what is there, or as high as the move has you.
  const go = ({ fell: _g, feet, ...player }: Partial<PlayerState>): void => {
    const { feet: _feet, fell: _fell, ...was } = s.player
    s = { ...s, player: { ...was, ...player, ...(feet === undefined ? {} : { feet }) } }
  }
  const start = (kind: RoomMove['kind'], zone: number, which: number, to: Vec2, feet?: RoomMove['feet'], front?: true): void => {
    n = { ...n, spent: true, move: { kind, zone, n: which, since: tick, from: s.player.at, to, ...(front === undefined ? {} : { front }), ...(feet === undefined ? {} : { feet }) } }
  }

  // ---- a move under way: it ends where it was going
  if (n.move !== undefined) {
    const move = n.move, share = moveShare(move, tick), way = move.kind === 'down' || move.kind === 'up' ? level.rooms[move.zone]!.ways[move.n]! : undefined
    // Down a stair you come off it facing the only way there is, and up it the way out of its door; the mouse is yours all the while.
    const on = way === undefined ? undefined : tunnelWay(way), looks = on === undefined ? undefined : move.kind === 'down' ? exact.atan2(-on.x, -on.z) : way!.door.facing + Math.PI
    const still = ticks(moveSeconds(move) * (move.kind === 'down' && way !== undefined && byWell(level, move) ? WELL.turned : 1)) + 1 - (tick - move.since), turn = looks === undefined ? 0 : wrapAngle(looks - s.player.yaw) / Math.max(1, still)
    go({ at: lerp(move.from, move.to, wellShares(level, move, share).over), ...(turn === 0 ? {} : { yaw: wrapAngle(s.player.yaw + turn) }), ...(move.feet === undefined ? {} : { feet: move.feet[0] + (move.feet[1] - move.feet[0]) * share }) })
    if (share >= 1) {
      const { move: _done, ...after } = n
      n = after
      if (move.kind === 'up') {
        const { lift: _down, ...out } = n
        n = { ...out, outs: (n.outs ?? 0) + 1, upBy: { ...n.upBy, [move.zone]: move.n } }
        const feet = beforeDoor(level, way!)
        go({ at: move.to, underground: null, inside: null, ...(feet === undefined ? {} : { feet }) })
        events.push({ kind: 'cameUp', way: move.n, at: way!.door.at })
      }
      if (move.kind === 'gate' && move.front !== true) {
        const x: PenAt = { zone: move.zone, n: move.n, h: level.rooms[move.zone]!.pens[move.n]! }
        if (x.h.comesUp === true && distance(move.to, x.h.gate.inside) < 0.1) s = sprungOn(level, s, x, events)
      }
    }
    return { ...s, rooms: n }
  }

  // The one thing your free hand is at (usable.ts): E works that and nothing else.
  const works = asked.use ? usableOf(level, { ...s, rooms: n }) : null

  // ---- a pen's gate, or its round door
  const gate = works?.kind === 'gate' && n.spent !== true ? works.x : null
  // ---- the bars of an arch that are not up yet
  const arch = works?.kind === 'arch' && windsAt(level, s.player, works.n) ? works : null
  if (pressed && works !== null && gate === null && works.kind !== 'arch' && works.kind !== 'hole') n = { ...n, spent: true }
  if (gate !== null) {
    const g = gateOf(gate), comesUp = gate.front === true ? undefined : gate.h.comesUp, inside = distance(s.player.at, g.inside) < distance(s.player.at, g.outside), to = inside ? g.outside : g.inside, sill = sillOf(level, gate.h)
    start('gate', gate.zone, gate.n, to, level.heights === undefined ? undefined : [feetOf(level, s.player), standsAt(level, to, comesUp === true ? sill : feetOf(level, s.player))], gate.front)
    n = withZone(n, gate.zone, { gates: at(n.zones[gate.zone]!.gates, gate.n, tick), ...(comesUp === true && inside ? { cameBy: gate.n } : {}) })
    events.push({ kind: 'keeperGate', pen: gate.n, at: g.at, ...(comesUp === true ? { below: true as const } : {}) })
    acts.push({ what: 'gate', at: g.at })
    // Down by its door: safe from what is in there, and what minds you now waits at it.
    if (comesUp === true && inside) s = sawYouGo(level, s, gate, events)
    return { ...s, rooms: { ...n, acts } }
  }
  if (arch !== null) {
    const share = upTo(1, n.arches?.[arch.n] ?? 0, 1 / ARCH.seconds), at = level.land!.below!.mouths[arch.n]!.at, arches = level.land!.below!.mouths.map((_, i) => (i === arch.n ? share : (n.arches?.[i] ?? 0)))
    events.push({ kind: 'arch', n: arch.n, share, at })
    acts.push({ what: 'arch', at })
    return { ...s, rooms: { ...n, arches, ...(share >= 1 ? { spent: true as const } : {}), acts } }
  }

  // ---- the open round door of an empty pen: shut behind him, and from then on one like any other
  if (works?.kind === 'openDoor' && pressed) {
    const { zone: _z, n: which, h } = works.x
    n = { ...n, spent: true, closed: [...(n.closed ?? []), h.pen] }
    events.push({ kind: 'keeperGate', pen: which, at: h.gate.at, below: true, shuts: true })
    acts.push({ what: 'gate', at: h.gate.at })
    return { ...s, rooms: { ...n, acts } }
  }
  // ---- a hole in the ceiling: up over its earth, or down
  if (works?.kind === 'hole' && pressed) {
    const { hole, up, to } = works.climb
    start('climb', 0, hole.n, { x: to.x, z: to.z }, [feetOf(level, s.player), to.y])
    events.push({ kind: 'climbsHole', at: hole.g.at, up })
    acts.push({ what: 'gate', at: hole.g.at })
    return { ...s, rooms: { ...n, acts } }
  }

  // ---- the door of a hall
  if (works?.kind === 'way' && pressed) {
    const { zone, n: which, w } = works.x
    if (s.player.underground !== null) start('up', zone, which, w.door.before)
    else {
      go({ underground: w.id, inside: null })
      start('down', zone, which, w.at)
      const first = n.went !== true && w.own === undefined
      if (first) n = { ...n, went: true, move: { ...n.move!, first } }
      events.push({ kind: 'wentDown', way: which, at: w.door.at, ...(first ? { first } : {}) })
    }
  }

  // ---- the room
  const room = zoneBelow(level, s.player)
  if (room === undefined) n = shutBehind(n)
  else {
    const z = level.rooms.indexOf(room), night = n.zones[z]!, swung = swungIn(room, night, tick, s.player.underground, s.player.at), was = before.player.underground === null ? undefined : n, left = doorsLeft(room, night.left, was)
    const goes = n.move === undefined ? add(scale(right(s.player.yaw), asked.moveX), scale(forward(s.player.yaw), asked.moveZ)) : undefined
    n = { ...n, ...doorsMoved(room, was, s.player.at, TICK_SECONDS, events, { ...(goes === undefined ? {} : { goes }), runs: asked.sprint, swung, left }) }
    if (left !== night.left) n = withZone(n, z, { left })
  }
  // R402: let down its shaft he is in it once he has stepped off.
  const isIn = room !== undefined && s.player.up === undefined && inTheRoom(room, s.player.at)
  if (isIn) {
    const z = level.rooms.indexOf(room)
    if (before.player.underground === null || before.player.up !== undefined || !inTheRoom(room, before.player.at)) {
      n = withZone(n, z, { enteredAt: tick })
      events.push({ kind: 'roomEntered' })
    }
    // Safe there; with hands of his own he sees to his wound himself (R372, aid.ts), here as anywhere.
    if (s.hands === undefined) {
      const mended = mend(s, true)
      s = mended.state
      events.push(...mended.events)
    }
  }
  return { ...s, rooms: acts.length > 0 ? { ...n, acts } : n }
}

/** He stays on his side of a round door he has shut: the ground was laid with that one open, and has nothing there that would stop him. */
export function shortOfShut(level: BreachLevel, rooms: RoomsNight | undefined, was: Vec2, player: PlayerState): PlayerState {
  if (rooms?.closed === undefined || player.underground !== null || rooms.move !== undefined) return player
  for (const d of level.land?.below?.doors ?? []) {
    if (!rooms.closed.includes(d.pen) || distance(player.at, d.at) > 2 || Math.abs(feetOf(level, player) - d.y) > LAND.tunnel.high) continue
    const off = (p: Vec2): number => (p.x - d.at.x) * d.out.x + (p.z - d.at.z) * d.out.z, side = off(was) >= 0 ? 1 : -1, short = PLAYER.radius + LAND.tunnel.door.wall / 2 - side * off(player.at)
    if (short > 0 && Math.abs((player.at.x - d.at.x) * d.out.z - (player.at.z - d.at.z) * d.out.x) < d.half + PLAYER.radius) return { ...player, at: add(player.at, scale(d.out, side * short)) }
  }
  return player
}

/** Above ground every door below is shut. */
function shutBehind(n: RoomsNight): RoomsNight {
  const { doors: _doors, plates: _plates, ...rest } = n
  return rest
}

/** One tick more of a hold toward `full` seconds at `pace`, landing on `full` exactly (ticks of 1/30 s do not sum to it in floats). */
const upTo = (full: number, now: number, pace = 1): number => (now + TICK_SECONDS * pace >= full - (TICK_SECONDS * pace) / 2 ? full : now + TICK_SECONDS * pace)

// ---------------------------------------------------------------- the watched exit (09 rule 7)

/** Whether an animal waits at a pen's door: a prowling pair guards it, any other has it to watch. */
export const waitsAt = (b: Pick<BreachState, 'prowl' | 'tick'>, a: Actor, x: { readonly zone: number; readonly n: number }): boolean => {
  const g = b.prowl?.find((m) => m.pack === a.pack)?.guards ?? a.watches
  return g?.zone === x.zone && g.n === x.n && g.eats !== true && g.until > b.tick
}

/** An animal left waiting: nothing else it was doing about you goes on. */
export function waits(a: Actor, watches: NonNullable<Actor['watches']>): Actor {
  const { toldAt: _t, toldSeen: _s, heldSince: _h, waits: _w, shown: _v, sensedAt: _p, searchAt: _a, sent: _n, struck: _k, standoff: _o, planted: _l, ...rest } = a
  return { ...rest, mode: a.pack === null ? 'home' : 'feeding', timer: 0, watches }
}

/** Where the k-th animal waiting at a pen's door lies: before it in the pen; for one that cannot come in, round the gate outside, or at the fence nearest a round door. */
function waitingPlace(h: PenNight, inside: boolean, k: number): Vec2 {
  const out = forward(h.gate.facing), across = { x: -out.z, z: out.x }, side = (k % 2 === 0 ? 1 : -1) * (1 + Math.floor(k / 2)) * 1.4
  return add(add(h.gate[inside ? 'inside' : 'outside'], scale(out, inside ? -DOOR_WATCH.offMetres : DOOR_WATCH.offMetres + (h.comesUp === true ? LAND.tunnel.door.in : 0))), scale(across, side))
}

/** Set waiting at a pen's door: its own pack with it. */
function setWaiting(level: Zoned, given: BreachState, x: PenAt, all: readonly Actor[], until: Tick): BreachState {
  let s = given
  let who = all
  // A prowling pair goes by its own mind (R232).
  let { prowl } = s
  for (const pack of new Set(who.flatMap((a) => (a.pack !== null && prowl?.some((m) => m.pack === a.pack) === true ? [a.pack] : [])))) {
    const own = holderOf(level, pack)
    const inside = x.h.fence === 'broken' || own === x.h
    const lies = [0, 1].map((i) => waitingPlace(x.h, inside, i)).map((p) => ({ ...p, y: groundAt(level, p) }))
    prowl = standGuard(prowl!, pack, { zone: x.zone, n: x.n, at: lies, until }, s.tick)
  }
  if (prowl !== undefined) s = { ...s, prowl }
  who = who.filter((a) => a.pack === null || prowl?.some((m) => m.pack === a.pack) !== true)
  const ids = new Set(who.map((a) => a.id))
  const attention: ActorAttention[] = s.attention.map((a, id) => (ids.has(s.actors[id]!.id) ? IGNORING : a))
  let k = 0
  const actors = s.actors.map((a): Actor => {
    if (!ids.has(a.id)) return a
    const own = keptPenOf(level, a)
    const inside = x.h.fence === 'broken' || (own !== null && own.zone === x.zone && own.n === x.n)
    return waits(a, { zone: x.zone, n: x.n, at: waitingPlace(x.h, inside, a.pack === null ? k++ : (k++, indexInPack(level, a))), until })
  })
  return { ...s, actors, attention }
}

/** R384: `who` waits at a pen's door till `until`: what ran over him in the tunnel and was there first. */
export const waitAt = (level: BreachLevel, b: BreachState, x: PenAt, who: readonly Actor[], until: Tick): BreachState => (roomsOn(level) ? setWaiting(level, b, x, who, until) : b)

/** 09 rule 7: what was awake to you, or searching near, as you went in by a round door waits at it, its whole pack with it. */
function sawYouGo(level: Zoned, s: BreachState, x: PenAt, events: GameEvent[]): BreachState {
  const saw = (a: Actor): boolean => {
    if (a.mode === 'dead' || a.mode === 'stunned' || a.busy !== undefined) return false
    const mind = s.prowl?.find((m) => m.pack === a.pack)
    // R431: one alone does not lie down before the lid of a man who has shot one of them (`about`: a night on which the same ones come again).
    if (mind?.about !== undefined && s.hands?.hurtOne === true && s.actors.filter((x) => x.pack === a.pack && x.mode !== 'dead').length === 1) return false
    if (mind !== undefined) return mind.knows === 'coming' || (mind.knows === 'curious' && mind.hadYou !== undefined) || (mind.knows === 'searching' && mind.sensed !== undefined && distance(mind.sensed, x.h.gate.at) <= DOOR_WATCH.searchMetres) || (mind.knows === 'shy' && distance(mind.gun!.at, x.h.gate.at) <= DOOR_WATCH.searchMetres)
    const att = s.attention[a.id] ?? IGNORING
    return att.state !== 'ignoring' || att.noticed > HUNTER_SIGHT.warnSeconds / 2 || (a.mode === 'search' && a.searchAt !== undefined && distance(a.searchAt, x.h.gate.at) <= DOOR_WATCH.searchMetres)
  }
  const packs = new Set(s.actors.filter((a) => a.pack !== null && saw(a)).map((a) => a.pack))
  const who = s.actors.filter((a) => a.mode !== 'dead' && a.busy === undefined && (a.pack === null ? saw(a) && keptPenOf(level, a) !== null : packs.has(a.pack)))
  if (who.length === 0) return s
  for (const a of who) events.push({ kind: 'watches', actor: a.id, at: a.at })
  return setWaiting(level, s, x, who, tickOf(s.tick + ticks(DOOR_WATCH.seconds)))
}

/** You came up beside one that waited there: it is awake to you at once, and gives its warning (R81) and no more. */
function sprungOn(level: Zoned, given: BreachState, x: PenAt, events: GameEvent[]): BreachState {
  let s = given
  for (const m of given.prowl ?? []) {
    const pair = given.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead')
    if (m.knows !== 'guarding' || m.guards?.eats === true || m.guards?.zone !== x.zone || m.guards.n !== x.n || !pair.some((a) => distance(a.at, x.h.gate.at) <= HUNTER_SIGHT.darkMetres / 2)) continue
    s = { ...s, prowl: sprung(level, s.prowl!, m.pack, s.player.at, pair, s.tick, events) }
  }
  const there = new Set(s.actors.filter((a) => a.mode !== 'dead' && a.watches?.zone === x.zone && a.watches.eats !== true && a.watches.n === x.n && distance(a.at, x.h.gate.at) <= HUNTER_SIGHT.darkMetres / 2).map((a) => a.id))
  if (there.size === 0) return s
  const noticed = (HUNTER_SIGHT.warnSeconds + HUNTER_SIGHT.hostileSeconds) / 2
  return { ...s, attention: s.attention.map((a, id) => (there.has(s.actors[id]!.id) ? { state: 'warning' as const, seconds: 0, by: 'sight' as const, noticed } : a)) }
}

// ---------------------------------------------------------------- what comes to a hall (terminal.ts)

/** The horns of a zone's mast bark, or are still: every animal of its pens is up, and goes to stand before the door it lives beside, each its own time of TERMINAL.doorSeconds after it. */
export function calledUp(level: Zoned, s: BreachState, z: number): BreachState {
  const zone = s.rooms!.zones[z]!
  const [least, most] = TERMINAL.doorSeconds
  // The golden share: however many pens a zone has, no two of them are left at once.
  const untilAt = (k: number): Tick => tickOf(s.tick + ticks(least + (most - least) * (((z * 3 + k + 1) * 0.618034) % 1)))
  let out = s
  // R354: with its young one warm and quiet a large one of the hatchery stays where it is; and nothing leaves its feed for that.
  const quiet = doneIn(level, s, z, 'lamp')
  level.rooms[z]!.pens.forEach((h, k) => {
    if (h.keeps === undefined || (quiet && h.keeps.pack === null)) return
    const until = untilAt(k)
    const own = out.actors.filter((a) => {
      if (a.mode === 'dead' || a.mode === 'stunned' || a.mode === 'rest' || a.busy !== undefined || keptPenOf(level, a)?.at !== h) return false
      const at = s.prowl?.find((m) => m.pack === a.pack)?.guards ?? a.watches
      return (at?.until ?? 0) < until && !(at?.eats === true && at.until > s.tick)
    })
    if (own.length > 0) out = setWaiting(level, out, { zone: z, n: k, h }, own, until)
  })
  if (zone.risen.every((r, i) => r !== null || level.rooms[z]!.pens[i]!.keeps === undefined)) return out
  return { ...out, rooms: withZone(out.rooms!, z, { risen: zone.risen.map((r, i) => r ?? (level.rooms[z]!.pens[i]!.keeps === undefined ? null : s.tick)), stirred: zone.stirred.map(() => 0) }) }
}

// ---------------------------------------------------------------- a lost night (09 rule 8)

/** Where a lost night begins again while a room has been reached: in that room, with the night as it was when you came into it, every watch over, every animal alive then back at its place, and every sensor whose wires are out still dumb. Null: at the checkpoint. */
export function atTheRoomAgain(b: BreachState, level: BreachLevel): BreachState | null {
  const last = b.rooms?.last
  if (!roomsOn(level) || last === undefined || b.rooms === undefined) return null
  const { player } = last.snapshot
  return againFrom(level, b, last, { ...player, at: stoodIn(level.rooms[last.zone]!, player.at), inside: null })
}
