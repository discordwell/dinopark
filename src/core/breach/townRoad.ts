/**
 * Past the town's gate (R355; data/townEnd.ts): his own way down into the town, and when each thing of it comes. After the slam there is nothing for
 * some seconds but himself. Then, once he looks that way, somebody opens a shutter, and another; the first lamp is lit; whoever of his men lives
 * stands by it and says his name as he comes, as on the radio in the first minutes, and where one died for him there is a silence as long. In that
 * light it grows dark. He walks it as he likes, or turns back to the gate; nothing hurries him and nothing can reach him.
 */
import type { BreachState, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { MemberId, Tick } from '../../contract/ids.ts'
import type { TownEnd } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { GateLeave } from '../../contract/way.ts'
import type { Breathing } from '../../contract/view.ts'
import { PLAYER } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import { GATE_LEAVE } from '../data/mapNight.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { secondsOf } from '../data/speech.ts'
import { TOWN_END as T, TOWN_HOUSES } from '../data/townEnd.ts'
import * as exact from '../geom/exactMath.ts'
import { moveCircle } from '../geom/move.ts'
import type { Collider } from '../geom/shapes.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { groundAt, inTheWay, isEdge, worldOf } from '../ground/world.ts'
import { offLine, pointAlong } from '../journey/roadLine.ts'
import { fromGate, onHouse, pastGate } from '../journey/townEnd.ts'
import { breathingOf } from './breath.ts'
import { stride, wrapAngle } from './player.ts'
import { stooped } from './stoop.ts'

/** The town past this level's gate, where there is one. */
export const townOf = (level: Pick<BreachLevel, 'road'>): TownEnd | undefined => level.road?.town

/** What stands in his way out there: the gate he came by, whose leaves are the step's own, and the ends of the ground the night is laid on do not. */
const stops = (feet: number) => (c: Collider): boolean => c.lets !== 'person' && !isEdge(c) && !/^(way:gate|seen:way:gate|site):/.test(c.id) && inTheWay(c, feet, HEIGHTS.you.stand)

/** One step of his on the way down, and in the street. */
export function downTheWay(level: BreachLevel, town: TownEnd, b: Pick<BreachState, 'player' | 'withYou'>, input: FirstPersonInput): PlayerState {
  const before = b.player, go = stride(before, input, TICK_SECONDS)
  const { fireHeld: _held, stoppedMetres: _stopped, ...body } = { ...before, yaw: go.yaw, pitch: go.pitch, stance: go.stance, sprintLeft: go.sprintLeft }
  let at = moveCircle(worldOf(level).set, before.at, scale(go.dir, go.metres), PLAYER.radius, stops(groundAt(level, before.at))).position
  // His men, where they stand.
  for (const m of b.withYou) {
    const p = town.stand[m]
    if (p === undefined) continue
    const d = distance(p, at), room = PLAYER.radius + 0.3
    if (d < room) at = d < 1e-6 ? before.at : add(p, scale({ x: at.x - p.x, z: at.z - p.z }, room / d))
  }
  // Not back between the shut leaves, not past the last of the street, nor away from it over the open ground.
  const { s, side } = fromGate(town.gate, at), kept = Math.max(GATE_LEAVE.free.step, Math.min(T.most.s, s))
  if (kept !== s) at = pastGate(town.gate, kept, side)
  const line = town.way.at.map(([x, z]) => ({ x, z })), off = offLine(line, at)
  if (off.d > T.most.side) { const q = pointAlong(line, off.along).at; at = add(q, scale({ x: at.x - q.x, z: at.z - q.z }, T.most.side / off.d)) }
  return { ...body, at, inside: null, underground: null, ...(level.heights === undefined ? {} : { feet: groundAt(level, at) }), ...stooped(before, go.stance), walkedMetres: before.walkedMetres + distance(before.at, at), cooldown: Math.max(0, before.cooldown - 1) }
}

const since = (b: Pick<BreachState, 'tick'>, tick: Tick | undefined): number => (tick === undefined ? -Infinity : (b.tick - tick) / TICK_HZ)

/** How long after he passed there is nothing. */
export const darkFor = (l: Pick<GateLeave, 'after'>): number => (l.after === undefined ? GATE_LEAVE.free.leaves.to + T.dark.quiet : GATE_LEAVE.free.hits.at(-1)! + T.dark.struck)

/** Whether he looks down at where the town is. */
function looksThere(town: TownEnd, player: PlayerState): boolean {
  const to = town.lamp, yaw = exact.atan2(-(to.x - player.at.x), -(to.z - player.at.z))
  return Math.abs(wrapAngle(player.yaw - yaw)) <= T.looks.within
}

export interface Called { readonly member: MemberId; readonly lost: boolean; /** Seconds after the first is called: his line begins; for one who is dead, his silence; and it is over. */ readonly from: number; readonly to: number }
/** The roll call as they stand there, by roster place: whoever answered in the first minutes and lives, and a silence for each who died for him since. */
export function callOf(level: Pick<BreachLevel, 'detail'>, b: Pick<BreachState, 'withYou' | 'dead'>): readonly Called[] {
  const gone = b.dead.filter((m) => !level.detail.culled.includes(m) && !level.detail.injured.includes(m) && !b.withYou.includes(m))
  if (b.withYou.length === 0) return []
  let at = 0
  return [...new Set([...b.withYou, ...gone])].sort((p, q) => p - q).map((member): Called => {
    const lost = !b.withYou.includes(member), from = at, to = from + (lost ? nameAfter(member) + secondsOf(`gone.${member}`) : secondsOf(`there.${member}`))
    at = to + T.call.gap
    return { member, lost, from, to }
  })
}
/** Of the silence for one who is dead, so long before he says the name himself: as long as that man took to say it. */
export const nameAfter = (member: MemberId): number => secondsOf(`there.${member}`)

/** Where the lit pane `k` of T.windows is, its middle, world metres (`y` over the ground at its house's foot). */
export function paneAt(town: TownEnd, house: number, window: number): Vec2 & { readonly y: number } {
  const h = town.houses[house]!, { half, windows } = TOWN_HOUSES[h.make]!, w = windows[window]!
  return { ...onHouse(h, w.x, half.z + 0.05), y: w.y }
}
export const doorAt = (town: TownEnd): Vec2 => { const h = town.houses[T.door.house]!, { half, door } = TOWN_HOUSES[h.make]!; return onHouse(h, door.x, half.z + 0.05) }

/** One tick past the gate, once what was behind him is quiet: what of the town comes now. `leaving` with it, and what is seen and heard of it. */
export function stepTown(level: BreachLevel, town: TownEnd, b: BreachState, l: GateLeave, events: GameEvent[]): GateLeave {
  const t = since(b, l.since), { s } = fromGate(town.gate, b.player.at), away = distance(b.player.at, town.lamp)
  let out = l
  if (out.wakes === undefined) {
    if (t < darkFor(l) || (!looksThere(town, b.player) && s < T.looks.orPast)) return out
    out = { ...out, wakes: b.tick }
  }
  const woke = since(b, out.wakes), now = (at: number): boolean => Math.abs(woke - at) < 0.5 / TICK_HZ
  T.windows.forEach(([house, window, at], nth) => { if (now(Math.round(at * TICK_HZ) / TICK_HZ)) events.push({ kind: 'townWindow', at: paneAt(town, house, window), nth }) })
  if (now(Math.round(T.lampAt * TICK_HZ) / TICK_HZ)) events.push({ kind: 'townLamp', at: town.lamp })
  const call = callOf(level, b)
  if (out.calls === undefined && woke >= T.lampAt + T.call.after && away <= (call.length > 0 ? T.call.metres : T.door.metres)) {
    out = { ...out, calls: b.tick }
    if (call.length === 0) events.push({ kind: 'townDoor', at: doorAt(town) })
  }
  const called = since(b, out.calls)
  for (const c of call) if (Math.abs(called - Math.round(c.from * TICK_HZ) / TICK_HZ) < 0.5 / TICK_HZ) events.push({ kind: 'townName', member: c.member, at: town.stand[c.member] ?? town.lamp, ...(c.lost ? { lost: true as const } : {}) })
  if (out.goes === undefined && out.calls !== undefined && ((away <= T.light.metres && offLine(town.way.at.map(([x, z]) => ({ x, z })), b.player.at).d <= T.light.aside) || s > fromGate(town.gate, town.lamp).s)) {
    const till = call.length === 0 ? T.light.sinceDoor : call[Math.max(0, call.length - T.light.left)]!.from
    if (called >= till) out = { ...out, goes: b.tick }
  }
  return out
}

/** How far the picture is black, and whether the night is over. */
export const townBlack = (b: Pick<BreachState, 'tick'>, l: GateLeave): number => Math.max(0, Math.min(1, since(b, l.goes) / T.fade.black))
export const townOver = (b: Pick<BreachState, 'tick'>, l: GateLeave): boolean => since(b, l.goes) >= T.fade.card - 1e-9

/** Seconds since the town woke, or below nothing before it. */
export const wokeFor = (b: Pick<BreachState, 'tick' | 'leaving'>): number => since(b, b.leaving?.wakes)
/** How far the air over the hollow has opened, 0 to TOWN_END.opens.over. */
export function airOver(b: Pick<BreachState, 'tick' | 'leaving'>): number {
  const { from, to, over } = T.opens, k = Math.max(0, Math.min(1, (wokeFor(b) - from) / (to - from)))
  return over * k * k * (3 - 2 * k)
}
/** Whether its first lamp burns. */
export function townLampOn(b: Pick<BreachState, 'tick' | 'leaving'>): boolean {
  const t = wokeFor(b) - T.lampAt
  return t >= 0 && !T.lampStutters.some(([from, to]) => t >= from && t < to)
}

/** His own breath, however he came: he hears it from the slam on, while there is nothing else to hear, and less as the windows are lit. */
export function townBreath(level: Pick<BreachLevel, 'road'>, b: BreachState): Breathing | undefined {
  const own = breathingOf(b)
  if (townOf(level) === undefined || b.leaving === undefined) return own
  const B = T.breath, heavy = B.heavy * (1 - Math.max(0, Math.min(1, (wokeFor(b) - B.till) / B.fades)))
  return heavy <= (own?.heavy ?? 0) ? own : { heavy, spent: own?.spent === true, clock: b.tick / TICK_HZ }
}
