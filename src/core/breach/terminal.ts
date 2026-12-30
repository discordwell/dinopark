/**
 * R447: at the terminal of a keepers' hall (data/terminal.ts). One press of E puts his arm behind it; from there on it goes by itself: the hand feels about and pulls three times, his head goes round over his
 * shoulder in between, and at the third pull the wires are out: this zone's sensor holds nothing any more. What lives over it hears its horns bark and then stop.
 */
import type { BreachState, FirstPersonInput } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RoomLevel } from '../../contract/room.ts'
import { ROOM } from '../data/room.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { SILENCE } from '../data/silences.ts'
import { TERMINAL } from '../data/terminal.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, forward, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { tickOf } from '../ids.ts'
import { doneIn, hallWorkOf, hallOwnOf } from './hallAt.ts'
import { packsInEarshot, socketsDone, socketsOf } from './power.ts'
import { wrapAngle } from './player.ts'
import { casingAt, penOf } from './roomPlace.ts'
import { calledUp, roomsOn, withZone } from './rooms.ts'
import { nobodyComes } from './silences.ts'
import { usableOf } from './usable.ts'

const seconds = (from: number, tick: number): number => (tick - from) / TICK_HZ

/** Where he stands to a hall's terminal with his arm behind it. */
export const standsAt = (room: Pick<RoomLevel, 'lever'>): Vec2 => {
  const { at, facing } = room.lever, S = TERMINAL.stands
  return add(add(at, scale(forward(facing), ROOM.leverOffWallMetres - S.offWall)), scale(right(facing), S.aside))
}

/** Whether the rain runs down behind it: in the high land's hall, till its louvres are shut (R354: until R447 the wind in them turned a siren's crank). */
export const isWet = (level: BreachLevel, b: Pick<BreachState, 'rooms'>, z: number): boolean => hallWorkOf(level, z)?.what === 'damper' && !doneIn(level, b, z, 'damper')

/** Faster than this the mouse is meant, radians a tick: a hand that only rests on it leaves his head its own way. */
const MEANT = 0.012
/** How fast his head gets under way and stops, radians a second each second. */
const GETS_UNDER_WAY = 10

/**
 * With his arm behind a terminal: his feet are led to where he stands to it and are then still, his gun is down, and his head goes round over his shoulder and back by itself (TERMINAL.looks), unless he moves the mouse. `pressed`:
 * E went down this tick. By that, a step back or aside, or the map, he lets go.
 */
export function atTheWires(level: BreachLevel, b: BreachState, input: FirstPersonInput, pressed: boolean, events: GameEvent[]): readonly [BreachState, FirstPersonInput] {
  const arm = b.rooms?.arm
  if (arm === undefined || !roomsOn(level)) return [b, input]
  const T = TERMINAL, room = level.rooms[arm.zone]!, night = b.rooms!.zones[arm.zone]!, { arm: _out, ...rooms } = b.rooms!
  const there = penOf(level, b.player.underground)?.zone === arm.zone
  if (!there) return [{ ...b, rooms }, input]
  const { player } = b, moved = Math.abs(input.yawDelta) > MEANT || Math.abs(input.pitchDelta) > MEANT
  // They are out: his eyes go to the little gate, where the slat falls, and he is free: whatever he does is his.
  if (night.thrownAt !== undefined) {
    const G = T.looks.gate, since = seconds(night.thrownAt, b.tick)
    if (since > G.till || moved || pressed || input.moveX !== 0 || input.moveZ !== 0 || input.fire || input.aim === true || input.map === true || input.open === true || input.swap === true) return [{ ...b, rooms }, input]
    if (since < G.from) return [b, input]
    const [turns, yaw, pitch] = headGoes(player, wrapAngle(room.lever.facing + G.aside), G.down, arm.turns ?? 0)
    return [{ ...b, rooms: { ...rooms, arm: { zone: arm.zone, since: arm.since, turns } } }, { ...input, yawDelta: yaw, pitchDelta: pitch }]
  }
  if (pressed || input.moveZ < 0 || input.map === true || (input.moveX !== 0 && seconds(arm.since, b.tick) > T.asideAfter)) {
    const bids = night.lever >= T.pulls[0]! && (night.bidAt === undefined || seconds(night.bidAt, b.tick) >= T.bidEvery)
    events.push({ kind: 'wires', what: 'letsGo', zone: arm.zone, at: casingAt(room), mast: room.mast.at, ...(bids ? { bids: true as const } : {}) })
    const let_: BreachState = { ...b, rooms: bids ? withZone(rooms, arm.zone, { bidAt: b.tick }) : rooms }
    // The same press does nothing else, nor does it begin again.
    return pressed ? [{ ...let_, useDone: true }, { ...input, use: false }] : [let_, input]
  }
  const L = T.looks, back = L.back.some(([from, till]) => night.lever >= from && night.lever < till), his = moved ? b.tick : arm.his
  const off = sub(standsAt(room), player.at), metres = exact.hypot2(off.x, off.z), [ahead, side] = [forward(player.yaw), right(player.yaw)]
  const pace = metres < T.stands.near / 3 ? 0 : (T.stands.pace * Math.min(1, metres / T.stands.near)) / metres
  const feet = { moveX: (off.x * side.x + off.z * side.z) * pace, moveZ: (off.x * ahead.x + off.z * ahead.z) * pace }
  const [turns, yawDelta, pitchDelta] = his !== undefined && seconds(his, b.tick) < T.looks.his ? [0, 0, 0] : headGoes(player, wrapAngle(room.lever.facing + (back ? -L.turn : L.aside)), back ? -0.04 : L.down, arm.turns ?? 0)
  const { his: _h, turns: _t, ...still } = arm
  return [
    { ...b, rooms: { ...rooms, arm: { ...still, ...(his === undefined ? {} : { his }), ...(turns === 0 ? {} : { turns }) } } },
    { ...input, ...feet, sprint: false, fire: false, aim: false, swap: false, open: false, yawDelta: input.yawDelta + yawDelta, pitchDelta: input.pitchDelta + pitchDelta },
  ]
}

/** One tick of his head by itself toward a yaw and a pitch: how fast it goes round now, and by how much it goes round and up. */
function headGoes(player: Pick<BreachState['player'], 'yaw' | 'pitch'>, yaw: number, pitch: number, turning: number): readonly [turns: number, yaw: number, pitch: number] {
  const L = TERMINAL.looks, to = wrapAngle(yaw - player.yaw), wants = Math.max(-L.most, Math.min(L.most, to * L.quick)), by = GETS_UNDER_WAY * TICK_SECONDS
  const turns = turning + Math.max(-by, Math.min(by, wants - turning))
  return [turns, turns * TICK_SECONDS, (pitch - player.pitch) * (1 - exact.dies(L.quick * TICK_SECONDS))]
}

/**
 * One tick at the terminals (acts/breach.ts). `pressed`: E went down this tick, and his hand is free for it: at one of them it goes in. In, it goes on by itself (TERMINAL.seconds); let go of, what he had drawn
 * out slides back. At its first pull what lives in the pens over it gets up and comes to stand over their hatches; at each the horns on the mast bark and the pairs that walk near come to see. Out, the
 * zone's job is done.
 */
export function stepTerminal(level: BreachLevel, given: BreachState, pressed: boolean, events: GameEvent[]): BreachState {
  if (!roomsOn(level) || given.rooms === undefined) return given
  let s = given
  const T = TERMINAL, works = pressed && s.rooms!.arm === undefined ? usableOf(level, s) : null
  if (works?.kind === 'terminal') {
    s = { ...s, rooms: { ...s.rooms!, arm: { zone: works.zone, since: s.tick } } }
    events.push({ kind: 'wires', what: 'in', zone: works.zone, at: casingAt(level.rooms[works.zone]!), mast: level.rooms[works.zone]!.mast.at })
  }
  given.rooms.zones.forEach((zone, z) => {
    const room = level.rooms[z]!, { silence } = room, at = casingAt(room), mast = room.mast.at, arm = s.rooms!.arm
    const barks = (): void => { s = { ...s, horn: { at: mast, left: 1, next: tickOf(s.tick + 1), metres: T.earshotMetres } } }
    // R371: the third's answers over, what lives there comes, as to any other.
    if (silence === 'answered' && zone.thrownAt !== undefined && s.tick === zone.thrownAt + Math.round(SILENCE.answered.last * TICK_HZ)) { s = calledUp(level, s, z); barks() }
    if (zone.thrownAt !== undefined) return
    if (arm?.zone !== z || !(distance(s.player.at, standsAt(room)) <= T.stands.near || seconds(arm.since, s.tick) > T.stands.within)) {
      if (arm?.zone !== z && zone.lever > 0) s = { ...s, rooms: withZone(s.rooms!, z, { lever: Math.max(0, zone.lever - TICK_SECONDS * T.slides) }) }
      return
    }
    const was = zone.lever, on = was + TICK_SECONDS, now = on >= T.seconds - TICK_SECONDS / 2 ? T.seconds : on, passes = (t: number): boolean => was < t && now >= t
    const n = T.pulls.findIndex(passes) + 1
    if (T.feels.some(passes)) events.push({ kind: 'wires', what: 'feels', zone: z, at, mast })
    if (n === 1 && isWet(level, s, z)) {
      // It gave, and bit: his hand is out, and what he had drawn of it slides back.
      const { arm: _out, ...rooms } = s.rooms!
      s = { ...s, rooms: withZone(rooms, z, { lever: now }) }
      events.push({ kind: 'wires', what: 'stings', zone: z, at, mast })
      return
    }
    if (hallOwnOf(room) === 'lamps' && passes(SILENCE.lamps.sinks[0] * T.seconds)) events.push({ kind: 'lampsSink', at: room.room.at })
    s = { ...s, rooms: withZone(s.rooms!, z, { lever: now }) }
    if (n > 0) {
      if (now < T.seconds) events.push({ kind: 'wires', what: 'gives', zone: z, n, at, mast })
      // R371: by its place in his night. To the last one nobody comes; to the one that is answered, not before it is.
      if (silence === 'nobody') { if (n === 1) s = nobodyComes(level, s, z) } else if (silence !== 'answered') { s = calledUp(level, s, z); barks() }
    }
    if (now === T.seconds) s = out(level, s, z, events)
  })
  return s
}

/** The wires out of the terminal of the `z`th zone's hall: its job is done, and the door he came by, which hung on the same wires, is bolted. */
function out(level: BreachLevel, s: BreachState, z: number, events: GameEvent[]): BreachState {
  const room = level.rooms![z]!, at = casingAt(room), mast = room.mast.at
  const packs = packsInEarshot(s, { kind: 'moment', box: mast }).length, relaysOn = s.relaysOn.map((is, id) => is || id === room.job), done = socketsDone(level, relaysOn), needed = socketsOf(level)
  events.push(
    { kind: 'sensorOut', zone: z, at, mast, gate: level.way?.town.gate.at ?? mast, done, needed },
    { kind: 'jobPulled', job: room.job, at: mast, packs, done, needed, zone: z },
  )
  // R371: the lock of the round door he came by hangs on the wires he tears out, and its bolt goes home for the night: he leaves by another, or by the arch, which he can always wind up from below. Whoever came by none keeps them all.
  const came = room.hall === undefined || (level.land?.below?.mouths.length ?? 0) === 0 ? undefined : s.rooms!.zones[z]!.cameBy
  if (came !== undefined) events.push({ kind: 'doorBolts', zone: z, n: came, of: 'pen', at: room.pens[came]!.gate.at })
  return { ...s, relaysOn, rooms: withZone(s.rooms!, z, { thrownAt: s.tick, ...(came === undefined ? {} : { shut: came }) }), pulls: [...(s.pulls ?? []), { job: room.job, packs }] }
}
