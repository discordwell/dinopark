/**
 * Unit `breach-core`, home/rooms, 2026-12-22 (R234 to R236; docs/design/round-11/rooms.md): what the hands do in the night of rooms
 * (`&night=one`), one tick at a time: through a pen's keeper's gate, at the hatch and its wheel, on the ladder, under the lid, and at
 * the all-clear; what of it is heard; what waits at a hatch because it saw you go down it; and where a lost night begins
 * again. The zones are laid in zones.ts; what the pens' animals do about it is animals/holders.ts.
 */
import { aloft } from './aloft.ts'
import { stoodStill } from './cableways.ts'
import { stoodAgain } from './train.ts'
import type { Actor, ActorAttention, BreachState, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { PenId, Tick } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RoomMove, RoomsNight, ZoneHatch, ZoneNight, ZoneRoom } from '../../contract/room.ts'
import { HUNTER_SIGHT } from '../data/animals.ts'
import { ALL_CLEAR, FIRST_DOWN, HATCH_PEEK, HATCH_WATCH, KEEPER_EARS, LADDER, ROOM, ROOM_MOVES } from '../data/room.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, forward, lerp, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { tickOf } from '../ids.ts'
import { binds } from './aid.ts'
import { mend } from './hits.ts'
import { wrapAngle } from './player.ts'
import { startRoom } from './room.ts'
import { doneIn, hallWorkOf, sirenOwnOf } from './hallAt.ts'
import { nobodyComes, swungIn } from './sirens.ts'
import { HALL_WORK } from '../data/halls.ts'
import { SIREN } from '../data/sirens.ts'
import { knowsStill } from './ownHands.ts'
import { barredBy, boltsBehind, doorsLeft, doorsMoved } from './roomDoors.ts'
import { clearBelow, type HatchAt, hatchesOf, hatchOfPen, holderOf, inTheRoom, keptPenOf, stoodIn, tunnelWay, zoneBelow } from './roomPlace.ts'
import { packsInEarshot, socketsDone, socketsOf } from './power.ts'
import { triedAs } from './locked.ts'
import { usableOf, type Usable, type UsableFrom } from './usable.ts'
import { IGNORING } from './animals/step.ts'
import { sprung, standGuard, startMinds } from './animals/prowl.ts'
import { PLAYER } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import { feetOf, fitsAt, groundAt, worldOf } from '../ground/world.ts'
import { netOf, PERSON, walksStraight } from '../ground/ways.ts'
import { hurtStill } from './animals/grazed.ts'
import { indexInPack, spawnActors, startHeadline } from './animals/spawn.ts'

type Zoned = BreachLevel & { readonly rooms: readonly ZoneRoom[] }
/** Whether the night has its zones' rooms: the one question every rule asks of it. */
export const roomsOn = (level: BreachLevel): level is Zoned => level.rooms !== undefined

const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)

/** Every wheel unturned, every hatch shut, no all-clear; a held pen's animals up, the rest lying or eating. */
export function startRooms(rooms: readonly ZoneRoom[], tick: Tick): RoomsNight {
  return { zones: rooms.map((r): ZoneNight => ({ ...startRoom(r, tick), stirred: r.hatches.map(() => 0), risen: r.hatches.map((h) => (h.hold === 'held' ? tick : null)) })) }
}

/** The pen whose door is bolted in the hall he is under, if one is (roomDoors.ts boltsBehind). */
export const boltedUnder = (level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms'>): PenId | undefined => { const z = hatchOfPen(level, b.player.underground)?.zone; return z === undefined ? undefined : b.rooms?.zones[z]?.bolted }

/** The pens whose doors hold him below as they stand (roomDoors.ts barredBy). */
export function barredUnder(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms'>): ReadonlyMap<PenId, number> | undefined {
  const z = b.player.underground === null ? undefined : hatchOfPen(level, b.player.underground)?.zone, room = z === undefined ? undefined : level.rooms?.[z], night = z === undefined ? undefined : b.rooms?.zones[z]
  return room === undefined || night === undefined ? undefined : barredBy(room, b.rooms, night.bolted, night.left)
}

const withZone = (n: RoomsNight, z: number, to: Partial<ZoneNight>): RoomsNight => ({ ...n, zones: n.zones.map((x, i) => (i === z ? { ...x, ...to } : x)) })
const at = <T>(list: readonly T[], i: number, to: T): readonly T[] => list.map((x, k) => (k === i ? to : x))

/** Whether use held this tick works something of a room, or a move is on: the hands are busy and the gun does not fire. */
export function roomsHold(level: BreachLevel, b: UsableFrom, use: boolean): boolean {
  if (b.rooms === undefined) return false
  if (b.rooms.move !== undefined || b.rooms.peek !== undefined) return true
  const works = use ? usableOf(level, b)?.kind : undefined
  return b.rooms.ride !== undefined || b.rooms.dinner?.held !== undefined || works === 'dinner' || works === 'gate' || works === 'wheel' || works === 'ladder' || works === 'crank' || works === 'own' || works === 'trolley' || works === 'unasked' || works === 'palm'
}

/**
 * E at a hatch's wheel, pressed or held, turns it: let go of at once, his hands go on by themselves till it is turned, and leave it for whatever else he does (a step, the gun, the map). Held for
 * longer and let go, they stop, as ever.
 */
export function turnsOn(b: BreachState, input: FirstPersonInput): readonly [BreachState, FirstPersonInput] {
  const turns = b.rooms?.turns
  if (turns === undefined || (input.use && turns.goes !== true)) return [b, input]
  const { turns: _t, ...rooms } = b.rooms!, with_ = (t: NonNullable<RoomsNight['turns']>): BreachState => ({ ...b, rooms: { ...rooms, turns: t } })
  // Pressed anew while they turn, it is held from here on.
  if (input.use) return [with_({ since: b.tick }), input]
  const else_ = input.moveX !== 0 || input.moveZ !== 0 || input.fire || input.aim === true || input.map === true || input.swap === true || input.open === true
  if (else_ || (turns.goes !== true && b.tick - turns.since > ROOM.tapSeconds * TICK_HZ)) return [{ ...b, rooms }, input]
  return [with_({ since: turns.since, goes: true }), { ...input, use: true }]
}

/** On a ladder, under a lid or in a gate your feet are not your own: the look is. */
export const roomsInput = (b: Pick<BreachState, 'rooms'>, input: FirstPersonInput): FirstPersonInput =>
  b.rooms?.move === undefined && b.rooms?.peek === undefined ? input : { ...input, moveX: 0, moveZ: 0, sprint: false }

/** Turning a wheel or the all-clear's crank you took hold of from a step off, you go up to it (ROOM.wheelStandMetres, machineStandMetres): your feet's own keys come first. */
export function stepsUp(level: BreachLevel, b: UsableFrom, input: FirstPersonInput): FirstPersonInput {
  if (!input.use || b.rooms === undefined || input.moveX !== 0 || input.moveZ !== 0) return input
  const works = usableOf(level, b)
  if (works === null || onlyShut(works)) return lastStep(level, b, input)
  if (works.kind !== 'wheel' && works.kind !== 'crank') return input
  const { at, yaw } = b.player
  // At the machine, to where it is wound from: from beside it or from against it too.
  const off = sub(works.kind === 'wheel' ? works.x.h.at : level.rooms![works.zone]!.lever.at, at)
  const metres = exact.hypot2(off.x, off.z)
  const stand = works.kind === 'wheel' ? ROOM.wheelStandMetres : ROOM.machineStandMetres
  // From right against a hatch, back from it as much as up to it: there the wheel and the hands on it are under a level look.
  const back = works.kind === 'wheel' && metres < stand - 0.12
  if (!back && metres <= stand) return input
  const [ahead, side] = [forward(yaw), right(yaw)]
  const pace = (back ? -0.7 : 0.7) / Math.max(metres, 0.1)
  return { ...input, sprint: false, moveX: (off.x * side.x + off.z * side.z) * pace, moveZ: (off.x * ahead.x + off.z * ahead.z) * pace }
}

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

/** How long a move takes, seconds (ROOM_MOVES, FIRST_DOWN). */
export const moveSeconds = (move: Pick<RoomMove, 'kind' | 'first'>): number => (move.kind === 'down' && move.first === true ? FIRST_DOWN.lid + FIRST_DOWN.rim + FIRST_DOWN.ladder : ROOM_MOVES[move.kind])
/** Between which shares of the way down he goes over the hatch's rim; what is left of it is the ladder. */
export const rimShares = (move: Pick<RoomMove, 'kind' | 'first'>): readonly [number, number] => (move.first === true ? [FIRST_DOWN.lid / moveSeconds(move), (FIRST_DOWN.lid + FIRST_DOWN.rim) / moveSeconds(move)] : [0, LADDER.rimShare])

/** How far a move has gone, 0 to 1. */
export const moveShare = (move: RoomMove, tick: number): number => {
  const of = ticks(moveSeconds(move))
  return of <= 0 ? 1 : Math.min(1, (tick - move.since) / of)
}

/** Where a move has you, `share` of the way through it (LADDER): in a shaft you go up and down and not across. */
function movedTo(move: RoomMove, h: ZoneHatch, share: number): Vec2 {
  if (move.kind === 'peek') return lerp(move.from, move.to, Math.min(1, share / LADDER.footShare))
  if (move.kind !== 'down') return lerp(move.from, move.to, share)
  const [from, to] = rimShares(move), t = Math.min(1, Math.max(0, share - from) / (to - from))
  const front = forward(h.facing)
  const off = { x: move.from.x - h.at.x, z: move.from.z - h.at.z }
  if (off.x * front.x + off.z * front.z >= -0.3) return lerp(move.from, move.to, t)
  const right = { x: -front.z, z: front.x }
  const side = add(h.at, scale(right, off.x * right.x + off.z * right.z < 0 ? -LADDER.sideMetres : LADDER.sideMetres))
  return t < 0.6 ? lerp(move.from, side, t / 0.6) : lerp(side, move.to, (t - 0.6) / 0.4)
}

// ---------------------------------------------------------------- one tick

/**
 * One tick after you moved (acts/breach.ts). `asked` is the input as you gave it (a move takes your feet out of the walk's).
 *
 * - A keeper's gate: E, either side, takes you through it (ROOM_MOVES.gate), pressed at it or held as you come to it; once for each time it goes down.
 * - A hatch from its pen: E held, or pressed once (turnsOn), turns its wheel, which keeps its turn; crouched it turns KEEPER_EARS.quietWheel as fast and is
 *   heard less far. Turned, the lid comes up a hand's width; E held on, or pressed, takes you down, and it shuts over you.
 * - From below: E takes you up the ladder to look out from under the lid (`peek`); E again, out; crouch, or a step back,
 *   down again. The lid shuts behind you either way, its wheel turned.
 * - Coming into a room mends a hurt, and is where a lost night begins again (acts/breach.ts keeps the night as it was).
 */
export function stepRooms(level: BreachLevel, before: Pick<BreachState, 'player' | 'useHeld'>, b: BreachState, asked: Pick<FirstPersonInput, 'use' | 'crouch' | 'moveX' | 'moveZ' | 'sprint'>, events: GameEvent[]): BreachState {
  if (!roomsOn(level) || b.rooms === undefined) return b
  const tick = b.tick
  const pressed = asked.use && !before.useHeld
  const { acts: _heard, turns: _turns, spent, ...rest } = b.rooms
  let n: RoomsNight = asked.use && spent === true ? { ...rest, spent } : rest
  let s: BreachState = b
  const acts: NonNullable<RoomsNight['acts']>[number][] = []
  // Put somewhere by the hands' own move, you stand on what is there.
  const go = ({ feet: _f, fell: _g, ...player }: Partial<PlayerState>): void => {
    const { feet: _feet, fell: _fell, ...was } = s.player
    s = { ...s, player: { ...was, ...player } }
  }
  const start = (kind: RoomMove['kind'], x: HatchAt, to: Vec2): void => {
    n = { ...n, spent: true, move: { kind, zone: x.zone, hatch: x.hatch, since: tick, from: s.player.at, to } }
  }
  const lid = (x: HatchAt, state: 'shut' | 'ajar'): void => {
    n = withZone(n, x.zone, { hatches: at(n.zones[x.zone]!.hatches, x.hatch, { state, since: tick }) })
  }
  const hatchOf = (m: { readonly zone: number; readonly hatch: number }): HatchAt => ({ zone: m.zone, hatch: m.hatch, h: level.rooms[m.zone]!.hatches[m.hatch]! })

  // ---- a move under way: it ends where it was going
  if (n.move !== undefined) {
    const move = n.move
    const x = hatchOf(move)
    const share = moveShare(move, tick)
    // Down a ladder you come off it facing the only way there is, along its tunnel; the mouse is yours all the while.
    const down = move.kind === 'down' || move.kind === 'back'
    const way = tunnelWay(x.h)
    const still = ticks(moveSeconds(move)) + 1 - (tick - move.since), looks = move.first === true && still > ticks(FIRST_DOWN.turns)
    const turn = down && !looks ? wrapAngle(exact.atan2(-way.x, -way.z) - s.player.yaw) / Math.max(1, still) : 0
    // 565: out of it his face is not left in the lid that stands open behind the hatch.
    const lids = move.kind === 'up' ? offTheLid(x.h, s.player.yaw) / Math.max(1, still) : 0
    go({ at: movedTo(move, x.h, share), ...(down || lids !== 0 ? { yaw: wrapAngle(s.player.yaw + turn + lids) } : {}), ...(move.kind === 'peek' ? { pitch: s.player.pitch * (1 - share) } : {}) })
    if (share >= 1) {
      const { move: _done, ...still } = n
      n = still
      if (move.kind === 'peek') n = { ...n, peek: { zone: move.zone, hatch: move.hatch, since: tick, ...(asked.crouch ? { low: true as const } : {}) } }
      if (down) lid(x, 'shut')
      if (move.kind === 'up') {
        lid(x, 'shut')
        const { lift: _down, ...out } = n
        n = { ...out, outs: (n.outs ?? 0) + 1 }
        go({ at: move.to, underground: null, inside: null })
        events.push({ kind: 'hatchUp', hatch: x.hatch, at: x.h.at })
        s = sprungOn(level, s, x, events)
      }
    }
    return { ...s, rooms: n }
  }

  // ---- under the lid: out, or down again
  if (n.peek !== undefined) {
    const x = hatchOf(n.peek)
    const { peek: _done, ...down } = n
    go({ pitch: levelled(s.player.pitch) })
    if (pressed) {
      n = down
      start('up', x, outTo(level, x.h, s.player.yaw))
    } else if (n.peek.low === true && asked.moveZ >= 0) {
      if (!asked.crouch) {
        const { low: _let, ...peek } = n.peek
        n = { ...n, peek }
      }
    } else if (asked.crouch || asked.moveZ < 0) {
      n = down
      start('back', x, x.h.at)
      events.push({ kind: 'hatchDown', hatch: x.hatch, at: x.h.at })
    }
    return { ...s, rooms: n }
  }

  // ---- a keeper's gate
  // The one thing your free hand is at (usable.ts): E works that and nothing else.
  const works = asked.use ? usableOf(level, { ...s, rooms: n }) : null
  const gate = works?.kind === 'gate' && n.spent !== true ? works.x : null
  if (pressed && works !== null && gate === null) n = { ...n, spent: true }
  if (gate !== null) {
    const g = gate.h.gate
    const inside = distance(s.player.at, g.inside) < distance(s.player.at, g.outside)
    start('gate', gate, inside ? g.outside : g.inside)
    n = withZone(n, gate.zone, { gates: at(n.zones[gate.zone]!.gates, gate.hatch, tick) })
    events.push({ kind: 'keeperGate', hatch: gate.hatch, at: g.at })
    acts.push({ what: 'gate', at: g.at })
    return { ...s, rooms: { ...n, acts } }
  }

  // ---- a hatch
  const x = works?.kind === 'wheel' || works?.kind === 'ladder' ? works.x : null
  if (x !== null) {
    const zone = n.zones[x.zone]!
    const hatch = zone.hatches[x.hatch]!
    const wheel = zone.wheels[x.hatch]!
    if (s.player.underground !== null) {
      if (pressed) {
        n = withZone(n, x.zone, { wheels: at(zone.wheels, x.hatch, ROOM.wheelSeconds) })
        lid(x, 'ajar')
        start('peek', x, x.h.at)
        events.push({ kind: 'hatchAjar', hatch: x.hatch, at: x.h.at })
        for (const a of s.actors) if (a.mode !== 'dead' && waitsAt(s, a, x) && distance(a.at, x.h.at) <= ROOM.windowMetres) events.push({ kind: 'watches', actor: a.id, at: a.at })
      }
    } else if (wheel < ROOM.wheelSeconds) {
      const quiet = asked.crouch
      const turned = upTo(ROOM.wheelSeconds, wheel, quiet ? KEEPER_EARS.quietWheel : 1)
      n = { ...withZone(n, x.zone, { wheels: at(zone.wheels, x.hatch, turned) }), ...(turned < ROOM.wheelSeconds && (pressed || b.rooms.turns !== undefined) ? { turns: b.rooms.turns ?? { since: tick } } : {}) }
      events.push({ kind: 'wheel', hatch: x.hatch, share: turned / ROOM.wheelSeconds, at: x.h.at })
      acts.push({ what: quiet ? 'wheelQuiet' : 'wheel', at: x.h.at })
      if (turned === ROOM.wheelSeconds) {
        lid(x, 'ajar')
        events.push({ kind: 'hatchAjar', hatch: x.hatch, at: x.h.at })
        acts.push({ what: 'lid', at: x.h.at })
      }
    } else if (hatch.state === 'shut') {
      if (pressed) {
        lid(x, 'ajar')
        events.push({ kind: 'hatchAjar', hatch: x.hatch, at: x.h.at })
        acts.push({ what: 'lid', at: x.h.at })
      }
    } else if (pressed || tick - hatch.since >= ticks(ROOM.ajarSeconds)) {
      // Down: safe from the first rung, and the lid falls shut over you (roomView.ts). What minds you now waits at this hatch.
      go({ underground: x.h.pen, inside: null })
      start('down', x, x.h.at)
      // 540: what an area's own way has hanging in it is no ladder.
      const first = FIRST_DOWN.on && n.went !== true && x.h.own === undefined
      if (first) n = { ...n, went: true, move: { ...n.move!, first } }
      events.push({ kind: 'hatchDown', hatch: x.hatch, at: x.h.at, ...(first ? { first } : {}) })
      s = sawYouGo(level, s, x, events)
    }
  } else {
    // Left part open and walked away from, a lid falls shut.
    for (const h of hatchesOf(level)) if (n.zones[h.zone]!.hatches[h.hatch]!.state === 'ajar' && distance(s.player.at, h.h.at) > ROOM.wheelReachMetres) lid(h, 'shut')
  }

  // ---- the room
  const room = zoneBelow(level, s.player)
  if (room === undefined) n = shutBehind(n)
  else {
    const z = level.rooms.indexOf(room), bolted = boltedUnder(level, b), night = n.zones[z]!, swung = swungIn(room, night, tick, s.player.underground, s.player.at), was = before.player.underground === null ? undefined : n, left = doorsLeft(room, night.left, bolted, was)
    const goes = n.move === undefined ? add(scale(right(s.player.yaw), asked.moveX), scale(forward(s.player.yaw), asked.moveZ)) : undefined
    n = { ...n, ...doorsMoved(room, was, s.player.at, TICK_SECONDS, events, { ...(goes === undefined ? {} : { goes }), runs: asked.sprint, bolted, swung, left }) }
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

/** Above ground every door below is shut. */
function shutBehind(n: RoomsNight): RoomsNight {
  const { doors: _doors, dogs: _dogs, ...rest } = n
  return rest
}

/** Under the lid, where your head comes up level, you look up or down no more than HATCH_PEEK.pitchMost. */
const levelled = (pitch: number): number => Math.max(-HATCH_PEEK.pitchMost, Math.min(HATCH_PEEK.pitchMost, pitch))

/** Where you come up: past the hatch toward its keeper's gate, clear of its block. */
const outAt = (h: ZoneHatch): Vec2 => add(h.at, scale(forward(h.facing), ROOM.hatchBodyMetres + ROOM.upStepMetres / 2))
/** How far round from the hatch's front he may look as he comes out: farther, he faces its lid and the block behind it, radians. */
const FREE_LOOK = 1.75
/** The turn that takes his look off the lid, by the nearer side; 0: he looks clear of it. */
function offTheLid(h: ZoneHatch, yaw: number): number {
  const off = wrapAngle(yaw - h.facing)
  return Math.abs(off) <= FREE_LOOK ? 0 : Math.sign(off) * FREE_LOOK - off
}
/**
 * Where he comes out: before the hatch; or, where he looks back over its lid, beside it on the side he looks to, if there is room (565; playtest day-6, 2026-12-27: "after the hatch my way was blocked by the open lid itself
 * and I walked into it in the dark", a triceratops at his back: he had turned from her and climbed out, and came out on her side with his face to the lid).
 */
function outTo(level: BreachLevel, h: ZoneHatch, yaw: number): Vec2 {
  const before = outAt(h), off = wrapAngle(yaw - h.facing)
  if (Math.abs(off) <= FREE_LOOK || level.heights === undefined) return before
  const front = sub(before, h.at), beside = add(h.at, off > 0 ? { x: front.z, z: -front.x } : { x: -front.z, z: front.x }), w = worldOf(level), y = groundAt(level, before)
  return Math.abs(groundAt(level, beside) - y) <= HEIGHTS.step && [0.4, 0.7, 1].every((k) => fitsAt(w, lerp(before, beside, k), y, PLAYER.radius, HEIGHTS.you.stand)) ? beside : before
}

/** One tick more of a hold toward `full` seconds at `pace`, landing on `full` exactly (ticks of 1/30 s do not sum to it in floats). */
const upTo = (full: number, now: number, pace = 1): number => (now + TICK_SECONDS * pace >= full - (TICK_SECONDS * pace) / 2 ? full : now + TICK_SECONDS * pace)

// ---------------------------------------------------------------- the watched exit (09 rule 7)

/** Whether an animal waits at a hatch: a prowling pair guards it, any other has it to watch. */
export const waitsAt = (b: Pick<BreachState, 'prowl' | 'tick'>, a: Actor, x: { readonly zone: number; readonly hatch: number }): boolean => {
  const g = b.prowl?.find((m) => m.pack === a.pack)?.guards ?? a.watches
  return g?.zone === x.zone && g.hatch === x.hatch && g.eats !== true && g.until > b.tick
}

/** An animal left waiting: nothing else it was doing about you goes on. */
export function waits(a: Actor, watches: NonNullable<Actor['watches']>): Actor {
  const { toldAt: _t, toldSeen: _s, heldSince: _h, waits: _w, shown: _v, sensedAt: _p, searchAt: _a, sent: _n, struck: _k, standoff: _o, planted: _l, ...rest } = a
  return { ...rest, mode: a.pack === null ? 'home' : 'feeding', timer: 0, watches }
}

/** Where the k-th animal waiting at a hatch lies: round it in its pen; for one that cannot come in, round the keeper's gate outside. */
function waitingPlace(h: ZoneHatch, inside: boolean, k: number): Vec2 {
  const out = forward(h.gate.facing)
  const across = { x: -out.z, z: out.x }
  const side = (k % 2 === 0 ? 1 : -1) * (1 + Math.floor(k / 2)) * 1.4
  const base = inside ? add(h.at, scale(forward(h.facing + Math.PI), HATCH_WATCH.offMetres)) : add(h.gate.outside, scale(out, HATCH_WATCH.offMetres))
  return add(base, scale(across, side))
}

/** Set waiting at a hatch: its own pack with it. */
function setWaiting(level: Zoned, given: BreachState, x: HatchAt, all: readonly Actor[], until: Tick): BreachState {
  let s = given
  let who = all
  // A prowling pair goes by its own mind (R232).
  let { prowl } = s
  for (const pack of new Set(who.flatMap((a) => (a.pack !== null && prowl?.some((m) => m.pack === a.pack) === true ? [a.pack] : [])))) {
    const own = holderOf(level, pack)
    const inside = x.h.fence === 'broken' || own === x.h
    const lies = [0, 1].map((i) => waitingPlace(x.h, inside, i)).map((p) => ({ ...p, y: groundAt(level, p) }))
    prowl = standGuard(prowl!, pack, { zone: x.zone, hatch: x.hatch, at: lies, until }, s.tick)
  }
  if (prowl !== undefined) s = { ...s, prowl }
  who = who.filter((a) => a.pack === null || prowl?.some((m) => m.pack === a.pack) !== true)
  const ids = new Set(who.map((a) => a.id))
  const attention: ActorAttention[] = s.attention.map((a, id) => (ids.has(s.actors[id]!.id) ? IGNORING : a))
  let k = 0
  const actors = s.actors.map((a): Actor => {
    if (!ids.has(a.id)) return a
    const own = keptPenOf(level, a)
    const inside = x.h.fence === 'broken' || (own !== null && own.zone === x.zone && own.hatch === x.hatch)
    return waits(a, { zone: x.zone, hatch: x.hatch, at: waitingPlace(x.h, inside, a.pack === null ? k++ : (k++, indexInPack(level, a))), until })
  })
  return { ...s, actors, attention }
}

/** R384: `who` waits at a hatch till `until`: what ran over him in the tunnel and was there first. */
export const waitAt = (level: BreachLevel, b: BreachState, x: HatchAt, who: readonly Actor[], until: Tick): BreachState => (roomsOn(level) ? setWaiting(level, b, x, who, until) : b)

/** 09 rule 7: what was awake to you, or searching near, as you went down waits at that hatch, its whole pack with it. */
function sawYouGo(level: Zoned, s: BreachState, x: HatchAt, events: GameEvent[]): BreachState {
  const saw = (a: Actor): boolean => {
    if (a.mode === 'dead' || a.mode === 'stunned' || a.busy !== undefined) return false
    const mind = s.prowl?.find((m) => m.pack === a.pack)
    // R431: one alone does not lie down before the lid of a man who has shot one of them (`about`: a night on which the same ones come again).
    if (mind?.about !== undefined && s.hands?.hurtOne === true && s.actors.filter((x) => x.pack === a.pack && x.mode !== 'dead').length === 1) return false
    if (mind !== undefined) return mind.knows === 'coming' || (mind.knows === 'curious' && mind.hadYou !== undefined) || (mind.knows === 'searching' && mind.sensed !== undefined && distance(mind.sensed, x.h.at) <= HATCH_WATCH.searchMetres) || (mind.knows === 'shy' && distance(mind.gun!.at, x.h.at) <= HATCH_WATCH.searchMetres)
    const att = s.attention[a.id] ?? IGNORING
    return att.state !== 'ignoring' || att.noticed > HUNTER_SIGHT.warnSeconds / 2 || (a.mode === 'search' && a.searchAt !== undefined && distance(a.searchAt, x.h.at) <= HATCH_WATCH.searchMetres)
  }
  const packs = new Set(s.actors.filter((a) => a.pack !== null && saw(a)).map((a) => a.pack))
  const who = s.actors.filter((a) => a.mode !== 'dead' && a.busy === undefined && (a.pack === null ? saw(a) && keptPenOf(level, a) !== null : packs.has(a.pack)))
  if (who.length === 0) return s
  for (const a of who) events.push({ kind: 'watches', actor: a.id, at: a.at })
  return setWaiting(level, s, x, who, tickOf(s.tick + ticks(HATCH_WATCH.seconds)))
}

/** You came up beside one that waited there: it is awake to you at once, and gives its warning (R81) and no more. */
function sprungOn(level: Zoned, given: BreachState, x: HatchAt, events: GameEvent[]): BreachState {
  let s = given
  for (const m of given.prowl ?? []) {
    const pair = given.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead')
    if (m.knows !== 'guarding' || m.guards?.eats === true || m.guards?.zone !== x.zone || m.guards.hatch !== x.hatch || !pair.some((a) => distance(a.at, x.h.at) <= HUNTER_SIGHT.darkMetres / 2)) continue
    s = { ...s, prowl: sprung(level, s.prowl!, m.pack, s.player.at, pair, s.tick, events) }
  }
  const there = new Set(s.actors.filter((a) => a.mode !== 'dead' && a.watches?.zone === x.zone && a.watches.eats !== true && a.watches.hatch === x.hatch && distance(a.at, x.h.at) <= HUNTER_SIGHT.darkMetres / 2).map((a) => a.id))
  if (there.size === 0) return s
  const noticed = (HUNTER_SIGHT.warnSeconds + HUNTER_SIGHT.hostileSeconds) / 2
  return { ...s, attention: s.attention.map((a, id) => (there.has(s.actors[id]!.id) ? { state: 'warning' as const, seconds: 0, by: 'sight' as const, noticed } : a)) }
}

// ---------------------------------------------------------------- the all-clear (R236)

/**
 * One tick of the all-clear in place of a sensor's hold (acts/breach.ts): `use` held at the machine winds it, let go it runs down
 * (ALL_CLEAR). From `heardFromSeconds` on its siren calls the nearest pair to the mast every `callSeconds`, and the
 * zone's own pens' animals go to stand over their hatches. Wound whole it is signalled: the zone's job is done.
 */
export function windAllClear(level: BreachLevel, b: BreachState, use: boolean, events: GameEvent[]): BreachState {
  if (!roomsOn(level) || b.rooms === undefined) return b
  const works = use ? usableOf(level, b) : null
  const here = works?.kind === 'crank' ? works.zone : null
  let s = b
  b.rooms.zones.forEach((zone, z) => {
    const room = level.rooms[z]!
    // R371: the third siren's answers over, what lives there comes, as to any other.
    if (room.siren === 'answered' && zone.thrownAt !== undefined && s.tick === zone.thrownAt + ticks(SIREN.answered.last)) s = { ...calledUp(level, s, z), horn: { at: room.mast.at, left: 1, next: tickOf(s.tick + 1), metres: ALL_CLEAR.earshotMetres } }
    if (zone.thrownAt !== undefined || (z !== here && zone.lever === 0)) return
    const mast = room.mast.at
    if (z !== here) {
      const left = Math.max(0, zone.lever - TICK_SECONDS * ALL_CLEAR.fallsShare)
      events.push({ kind: 'clearFalls', zone: z, share: left / ALL_CLEAR.seconds, at: mast })
      const lets = zone.soundedAt === b.tick - 1 && (zone.bidAt === undefined || b.tick - zone.bidAt >= ticks(ALL_CLEAR.bidEvery))
      if (lets) events.push({ kind: 'clearLetGo', zone: z })
      s = { ...s, rooms: withZone(s.rooms!, z, { lever: left, ...(lets ? { bidAt: b.tick } : {}) }) }
      return
    }
    // R354: with the wind in it the siren goes no farther than that, and is torn out of his hand.
    const windy = hallWorkOf(level, z)?.what === 'damper' && !doneIn(level, b, z, 'damper'), most = ALL_CLEAR.seconds * HALL_WORK.wind.winds
    if (windy && zone.lever >= most) {
      events.push({ kind: 'crankTorn', at: room.lever.at })
      s = { ...s, rooms: withZone(s.rooms!, z, { lever: 0 }) }
      return
    }
    const wound = upTo(ALL_CLEAR.seconds, zone.lever)
    const share = wound / ALL_CLEAR.seconds, { siren } = room
    const loud = wound >= ALL_CLEAR.heardFromSeconds
    events.push(...(share < 1 ? [{ kind: 'leverHold' as const, share }] : []), { kind: 'clearSiren', zone: z, share, at: mast })
    if (sirenOwnOf(room) === 'lamps' && share >= SIREN.lamps.sinks[0] && zone.lever / ALL_CLEAR.seconds < SIREN.lamps.sinks[0]) events.push({ kind: 'lampsSink', at: room.room.at })
    s = { ...s, rooms: withZone(s.rooms!, z, { lever: wound, ...(loud ? { soundedAt: s.tick } : {}) }) }
    // R371: by its place in his night. The last one nobody comes to; the one that is answered, not before its note stands.
    const comes = siren !== 'nobody' && siren !== 'answered'
    if (loud && comes) s = calledUp(level, s, z)
    if (loud && siren === 'nobody' && zone.lever < ALL_CLEAR.heardFromSeconds) s = nobodyComes(level, s, z)
    // Every callSeconds of winding a call goes out over the ground.
    const call = Math.floor((wound - ALL_CLEAR.heardFromSeconds) / ALL_CLEAR.callSeconds)
    if (loud && comes && (zone.lever < ALL_CLEAR.heardFromSeconds || call > Math.floor((zone.lever - ALL_CLEAR.heardFromSeconds) / ALL_CLEAR.callSeconds))) {
      s = { ...s, horn: { at: mast, left: 1, next: tickOf(s.tick + 1), metres: ALL_CLEAR.earshotMetres } }
    }
    if (share < 1) return
    const packs = packsInEarshot(s, { kind: 'moment', box: mast }).length
    const relaysOn = s.relaysOn.map((on, id) => on || id === room.job)
    const done = socketsDone(level, relaysOn)
    const needed = socketsOf(level)
    events.push(
      { kind: 'leverThrown', at: room.lever.at },
      { kind: 'allClear', zone: z, at: mast, gate: level.way?.town.gate.at ?? mast, done, needed },
      { kind: 'jobPulled', job: room.job, at: mast, packs, done, needed, zone: z },
    )
    // R402: whoever was let down the shaft came by none of its doors.
    const bolted = b.rooms?.lift === true ? undefined : boltsBehind(level, room, s.player.underground!), hatch = room.hatches.findIndex((h) => h.pen === bolted)
    if (bolted !== undefined) events.push({ kind: 'doorBolts', zone: z, hatch, at: room.hatches[hatch]!.mouth })
    s = { ...s, relaysOn, rooms: withZone(s.rooms!, z, { thrownAt: s.tick, ...(bolted === undefined ? {} : { bolted }) }), pulls: [...(s.pulls ?? []), { job: room.job, packs }] }
  })
  return s
}

/** The siren over a zone: every animal of its pens is up, and goes to stand over the hatch it lives beside, each its own time of ALL_CLEAR.hatchSeconds after it. */
function calledUp(level: Zoned, s: BreachState, z: number): BreachState {
  const zone = s.rooms!.zones[z]!
  const [least, most] = ALL_CLEAR.hatchSeconds
  // The golden share: however many hatches a room has, no two of them are left at once.
  const untilAt = (hatch: number): Tick => tickOf(s.tick + ticks(least + (most - least) * (((z * 3 + hatch + 1) * 0.618034) % 1)))
  let out = s
  // R354: with its young one warm and quiet a large one of the hatchery stays where it is; and nothing leaves its feed for a siren.
  const quiet = doneIn(level, s, z, 'lamp')
  level.rooms[z]!.hatches.forEach((h, hatch) => {
    if (h.keeps === undefined || (quiet && h.keeps.pack === null)) return
    const until = untilAt(hatch)
    const own = out.actors.filter((a) => {
      if (a.mode === 'dead' || a.mode === 'stunned' || a.mode === 'rest' || a.busy !== undefined || keptPenOf(level, a)?.at !== h) return false
      const at = s.prowl?.find((m) => m.pack === a.pack)?.guards ?? a.watches
      return (at?.until ?? 0) < until && !(at?.eats === true && at.until > s.tick)
    })
    if (own.length > 0) out = setWaiting(level, out, { zone: z, hatch, h }, own, until)
  })
  if (zone.risen.every((r, i) => r !== null || level.rooms[z]!.hatches[i]!.keeps === undefined)) return out
  return { ...out, rooms: withZone(out.rooms!, z, { risen: zone.risen.map((r, i) => r ?? (level.rooms[z]!.hatches[i]!.keeps === undefined ? null : s.tick)), stirred: zone.stirred.map(() => 0) }) }
}

// ---------------------------------------------------------------- a lost night (09 rule 8)

/** Where a lost night begins again while a room has been reached: in that room, with the night as it was when you came into it, every watch over, every animal alive then back at its place, and every all-clear signalled still signalled. Null: at the checkpoint. */
export function atTheRoomAgain(b: BreachState, level: BreachLevel): BreachState | null {
  const last = b.rooms?.last
  if (!roomsOn(level) || last === undefined || b.rooms === undefined) return null
  const { containFrom: _from, containFailed: _failed, longerWindow: _longer, shotTrail: _trail, horn: _horn, hurt: _hurt, spell: _spell, tide: _tide, racksSeen: _seen, ...rest } = b
  const was = last.snapshot
  const places = spawnActors(level)
  const actors = places.map((a): Actor => {
    const then = was.actors[a.id]
    return then === undefined ? a : then.mode === 'dead' ? then : { ...a, ...(then.damaged === true ? { damaged: true as const } : {}), ...hurtStill(then) }
  })
  const room = level.rooms[last.zone]!
  const { move: _m, peek: _p, acts: _a, ride: _r, ...rooms } = b.rooms
  const zones = rooms.zones.map((z, i): ZoneNight => ({
    ...z, lever: z.thrownAt === undefined ? 0 : z.lever, stirred: z.stirred.map(() => 0),
    risen: level.rooms![i]!.hatches.map((h, k) => (h.keeps === undefined ? null : h.hold === 'held' || z.thrownAt !== undefined ? (z.risen[k] ?? b.tick) : null)),
  }))
  const night = b.mapNight
  const { holstered: _h, ...hands } = night ?? { holstered: undefined }
  return {
    ...rest, ...was,
    relaysOn: b.relaysOn,
    relayProgress: b.relayProgress,
    racksTaken: was.racksTaken, racksLeft: was.racksLeft,
    tick: b.tick,
    player: { ...was.player, at: stoodIn(room, was.player.at, rooms.zones[last.zone]!.bolted), inside: null },
    ...(level.prowl === undefined ? {} : { prowl: startMinds(level, b.tick, b.prowl)! }),
    actors,
    attention: actors.map(() => IGNORING),
    headline: startHeadline(level),
    phase: 'crossing', holding: null, party: [], trail: [], noises: [],
    ...(b.cables === undefined ? {} : { cables: stoodStill(level, b.cables, b.tick) }),
    ...(b.coasters === undefined ? {} : { coasters: stoodAgain(b.coasters, b.tick) }),
    map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null },
    doorSince: null,
    // R238: the gun lowered, with the rounds it and the coat had; what lay loose and was taken since lies there again.
    hands: knowsStill(b.hands, { ...last.hands, raised: 0, steady: 0, hammer: 0, open: 0, looked: 0 }),
    rooms: { ...rooms, zones },
    ...(night === undefined ? {} : { mapNight: { ...(hands as typeof night), gun: last.gun, ...(last.holstered === undefined ? {} : { holstered: last.holstered }) } }),
  }
}
