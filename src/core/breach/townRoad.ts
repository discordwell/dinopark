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
import { add, distance, dot, length, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { groundAt, inTheWay, isEdge, worldOf } from '../ground/world.ts'
import { offLine, pointAlong } from '../journey/roadLine.ts'
import { fromGate, onHouse, pastGate } from '../journey/townEnd.ts'
import { breathingOf } from './breath.ts'
import { stride, wrapAngle } from './player.ts'
import { stooped } from './stoop.ts'

/** The town past this level's gate, where there is one. */
export const townOf = (level: Pick<BreachLevel, 'road'>): TownEnd | undefined => level.road?.town

/** How long he has been among them, seconds; below nothing: he is not. */
export const amongFor = (b: Pick<BreachState, 'tick' | 'leaving'>): number => since(b, b.leaving?.among)
const eased = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }
/** The one of them who goes on some steps when there is nothing more to come: the last by roster place, whose place is farthest down the street. */
const leader = (b: Pick<BreachState, 'withYou'>): MemberId => [...b.withYou].sort((p, q) => q - p)[0]!
/** R403: where one of his men stands now, and the way he goes, if he does: by the lamp; aside, as he comes among them; some steps on, when all is said; and down the street with him. */
export function manAt(town: TownEnd, b: Pick<BreachState, 'tick' | 'leaving' | 'withYou' | 'pipe' | 'men'>, m: MemberId): { readonly at: Vec2; readonly goes: Vec2 | null } {
  const is = b.leaving?.men?.find((x) => x.member === m)
  return is === undefined ? { at: town.stand[m]!, goes: null } : { at: is.at, goes: is.goes ?? null }
}
/** Where he means to be, were nobody in his way. */
function meansToBe(town: TownEnd, b: Pick<BreachState, 'tick' | 'leaving' | 'withYou' | 'pipe' | 'men'>, m: MemberId): Vec2 {
  const from = town.stand[m]!, t = amongFor(b), A = T.among
  if (t < 0) return from
  const to = town.among[m]!, at = add(from, scale(sub(to, from), eased(t / A.turns)))
  const leads = m === leader(b) && ahead(b) ? eased((t - leadsAt(b)) / A.leads.seconds) : 0
  if (leads > 0) return add(to, scale(sub(doorstep(town), to), leads))
  const with_ = since(b, b.leaving!.on)
  if (with_ <= 0) return at
  // He has gone on before all was said: the same one goes to that door.
  if (m === leader(b)) return doorstep(town)
  const line = town.way.at.map(([x, z]) => ({ x, z })), down = pointAlong(line, offLine(line, at).along).along
  return add(at, scale(down, Math.min(A.pace * with_, Math.max(0, A.to - fromGate(town.gate, at).s))))
}
/** 473: whether one of them has gone ahead to the door, everything said, before he went on himself. */
const ahead = (b: Pick<BreachState, 'tick' | 'leaving' | 'withYou' | 'pipe' | 'men'>): boolean => {
  const { among, on } = b.leaving ?? {}
  return among !== undefined && b.withYou.length > 0 && amongFor(b) >= leadsAt(b) && (on === undefined || (on - among) / TICK_HZ >= leadsAt(b))
}
/** Beside the last house's door, his back to its wall. */
function doorstep(town: TownEnd): Vec2 {
  const h = town.houses[T.door.house]!, { half, door } = TOWN_HOUSES[h.make]!
  return onHouse(h, door.x - T.among.leads.beside, half.z + T.among.leads.before)
}
/** Seconds since that door was opened, below nothing while it is shut: to him, with none of his men left; or to the one of them who has gone ahead. */
export function doorOpenFor(b: Pick<BreachState, 'tick' | 'leaving' | 'withYou' | 'pipe' | 'men'>): number {
  if (b.leaving?.calls === undefined) return -1
  if (b.withYou.length === 0) return since(b, b.leaving.calls)
  return ahead(b) ? amongFor(b) - leadsAt(b) - T.among.leads.seconds : b.leaving.on !== undefined ? since(b, b.leaving.on) - T.among.leads.joins : -1
}

/** From `from` toward `to`, `most` metres at most. */
const toward = (from: Vec2, to: Vec2, most: number): Vec2 => { const d = distance(from, to); return d <= most ? to : add(from, scale(sub(to, from), most / d)) }
/**
 * 471: one tick of theirs. Each goes to where he means to be, round him and round one another and through nobody; and one whom he walks at steps out of his way to the side he is on already.
 */
function theirStep(town: TownEnd, b: BreachState, l: GateLeave, was: Vec2): NonNullable<GateLeave['men']> {
  const S = T.among.steps, most = S.pace * TICK_SECONDS, him = b.player.at, went = distance(was, him), way = went > 0.2 * TICK_SECONDS ? scale(sub(him, was), 1 / went) : null, now = { ...b, leaving: l }
  const here = b.withYou.filter((m) => town.stand[m] !== undefined).map((member) => ({ member, at: manAt(town, now, member).at }))
  // Where each stands by now: those before him in the row have taken their step, the others have not.
  const stand = here.map((o) => o.at)
  return here.map(({ member, at: from }, i) => {
    const off = sub(from, him), before = way === null ? -1 : dot(off, way), beside = way === null ? off : sub(off, scale(way, before)), wide = length(beside)
    let to = meansToBe(town, now, member)
    if (way !== null && before > 0 && before < S.ahead && wide < S.clear) to = add(from, scale(wide < 1e-3 ? { x: -way.z, z: way.x } : scale(beside, 1 / wide), S.clear - wide))
    let at = toward(from, to, most)
    let last: { readonly p: Vec2; readonly r: number; readonly side: 1 | -1 } | null = null
    for (const [p, r] of [...here.flatMap((o): [Vec2, number][] => (o.member === member ? [] : [[o.at, S.apart]])), [him, S.clear] as [Vec2, number]]) {
      const d = distance(p, at)
      if (d >= r) continue
      // Round it, on the side his way lies; or, where he means to stand is taken, no nearer than that. Two with no room between them are gone round on one side: else he went into the gap, and stood in it for good (2026-12-31).
      const o = sub(from, p), u = length(o) < 1e-6 ? { x: 1, z: 0 } : scale(o, 1 / length(o)), g = sub(to, p), side: 1 | -1 = last !== null && distance(p, last.p) < r + last.r ? last.side : u.x * g.z - u.z * g.x < 0 ? -1 : 1, turn = distance(p, to) < r ? 0 : (side * most) / r
      last = { p, r, side }
      const spun = { x: u.x * exact.cos(turn) - u.z * exact.sin(turn), z: u.x * exact.sin(turn) + u.z * exact.cos(turn) }
      at = toward(from, add(p, scale(spun, r)), most)
    }
    // Out of his way, but not into one of the others: he stays where he is before he comes nearer to one than they keep. (Two of them stood 0.31 m apart, 2026-12-28.) A step round one goes straight, and so by a hair inside
    // the ring it goes round: held for that, two stood before each other for good and nobody went to the door (2026-12-31).
    if (stand.some((p, k) => k !== i && distance(p, at) < Math.min(S.apart - S.shaves, distance(p, from) - 1e-6))) at = from
    stand[i] = at
    const step = sub(at, from), d = length(step)
    return { member, at, ...(d > 0.3 * TICK_SECONDS ? { goes: scale(step, 1 / d) } : {}) }
  })
}

export interface Owed { readonly member: MemberId; readonly how: 'says' | 'knocks' | 'lamp' | 'gun'; /** Seconds after he came among them. */ readonly at: number }
/**
 * R403: what each of them still has for him, true of this night, in the order it comes: first the lamp is taken up, so that they see one another; then who knocked on the pipe knocks (breach/knocker.ts), and who was heard on
 * his radio says that again, each as he was heard; and last the one nearest his gun hand takes the gun. Nobody says a thing he did not say, and who was never heard says nothing.
 */
export function owedOf(b: Pick<BreachState, 'withYou' | 'pipe' | 'men'>): readonly Owed[] {
  const here = [...b.withYou].sort((p, q) => p - q), knocked = here.find((m) => (m as number) === b.pipe?.by), heard = (b.men?.heard ?? []).flatMap((n) => here.filter((m) => (m as number) === n && m !== knocked))
  if (here.length === 0) return []
  const list: Omit<Owed, 'at'>[] = [{ member: here.at(-1)!, how: 'lamp' }, ...(knocked === undefined ? [] : [{ member: knocked, how: 'knocks' as const }]), ...heard.map((member) => ({ member, how: 'says' as const })), { member: here[0]!, how: 'gun' }]
  return list.map((o, i) => ({ ...o, at: T.among.first + i * T.among.every }))
}
/** Whether one of them has the gun by now. */
export function gunGiven(b: Pick<BreachState, 'tick' | 'leaving' | 'withYou' | 'pipe' | 'men'>): boolean { const o = owedOf(b).find((x) => x.how === 'gun'); return o !== undefined && amongFor(b) >= o.at - 1e-6 }
/** When, everything said, one of them goes on some steps. */
const leadsAt = (b: Pick<BreachState, 'withYou' | 'pipe' | 'men'>): number => (owedOf(b).at(-1)?.at ?? 0) + T.among.waits

/** What stands in his way out there: the gate he came by, whose leaves are the step's own, and the ends of the ground the night is laid on do not. */
const stops = (feet: number) => (c: Collider): boolean => c.lets !== 'person' && !isEdge(c) && !/^(way:gate|seen:way:gate|site):/.test(c.id) && inTheWay(c, feet, HEIGHTS.you.stand)

/** One step of his on the way down, and in the street. */
export function downTheWay(level: BreachLevel, town: TownEnd, b: Pick<BreachState, 'player' | 'withYou' | 'tick' | 'leaving' | 'pipe' | 'men'>, input: FirstPersonInput): PlayerState {
  const before = b.player, go = stride(before, input, TICK_SECONDS)
  const { fireHeld: _held, stoppedMetres: _stopped, ...body } = { ...before, yaw: go.yaw, pitch: go.pitch, stance: go.stance, sprintLeft: go.sprintLeft }
  let at = moveCircle(worldOf(level).set, before.at, scale(go.dir, go.metres), PLAYER.radius, stops(groundAt(level, before.at))).position
  // His men, where they stand.
  for (const m of b.withYou) {
    if (town.stand[m] === undefined) continue
    const p = manAt(town, b, m).at, d = distance(p, at), room = PLAYER.radius + 0.3
    // One who steps aside past him does not shove him.
    if (d < room && d <= distance(p, before.at)) at = d < 1e-6 ? before.at : add(p, scale({ x: at.x - p.x, z: at.z - p.z }, room / d))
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
export function stepTown(level: BreachLevel, town: TownEnd, b: BreachState, l: GateLeave, events: GameEvent[], was: Vec2): GateLeave {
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
  // R403: with one of them left it is his to end it: he comes among them, stands there as long as he likes, and it grows dark as he goes on between them.
  if (call.length > 0) {
    const A = T.among, near = distance(b.player.at, pastGate(town.gate, A.middle.s, A.middle.side)) <= A.metres || b.withYou.some((m) => town.stand[m] !== undefined && distance(town.stand[m]!, b.player.at) <= A.one) || s > fromGate(town.gate, town.lamp).s
    if (out.among === undefined && out.calls !== undefined && near && called >= call.at(-1)!.to) out = { ...out, among: b.tick }
    const is = since(b, out.among)
    for (const o of owedOf(b)) if (out.goes === undefined && Math.abs(is - Math.round(o.at * TICK_HZ) / TICK_HZ) < 0.5 / TICK_HZ) events.push({ kind: 'townOwes', member: o.member, how: o.how, at: o.how === 'knocks' ? town.lamp : manAt(town, { ...b, leaving: out }, o.member).at })
    if (out.on === undefined && out.among !== undefined && s > A.on) out = { ...out, on: b.tick }
    if (out.goes === undefined && out.on !== undefined && s > A.past) out = { ...out, goes: b.tick }
    if (out.calls !== undefined) out = { ...out, men: theirStep(town, b, out, was) }
    if (Math.abs(doorOpenFor({ ...b, leaving: out })) < 0.5 / TICK_HZ) events.push({ kind: 'townDoor', at: doorAt(town) })
    return out
  }
  if (out.goes === undefined && out.calls !== undefined && ((away <= T.light.metres && offLine(town.way.at.map(([x, z]) => ({ x, z })), b.player.at).d <= T.light.aside) || s > fromGate(town.gate, town.lamp).s) && called >= T.light.sinceDoor) out = { ...out, goes: b.tick }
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
